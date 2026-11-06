import { Prisma, type Channel, type PaymentProviderKind } from '@prisma/client';
import { env } from '../config/env';
import { HttpError, notFound } from '../lib/errors';
import { humanReference } from '../lib/crypto';
import { prisma } from '../lib/prisma';
import { resolveProvider } from '../payments';
import type { PaymentEvent } from '../payments/provider';
import { audit, notify } from './audit';
import { buildMessage, contextFromInvoice, invoiceContextInclude, waLink } from './messages';

// Une session Wave expire après 30 minutes : au-delà de 25, on en recrée une plutôt que de
// renvoyer le client vers une session sur le point d'expirer.
const REUSE_SESSION_MINUTES = 25;

// Échéance à régler en priorité pour une inscription : la plus ancienne non payée
export const openInvoiceFor = (subscriptionId: string) =>
  prisma.invoice.findFirst({
    where: { subscriptionId, status: { in: ['PENDING', 'FAILED'] } },
    orderBy: { dueAt: 'asc' },
  });

// Démarre un paiement depuis le lien public /pay/<payToken>
export async function startCheckout(payToken: string, channel: Channel) {
  const sub = await prisma.subscription.findUnique({ where: { payToken }, include: { plan: { include: { merchant: true } } } });
  if (!sub) throw notFound('Lien de paiement');
  const merchant = sub.plan.merchant;
  if (merchant.status !== 'ACTIVE' || sub.status === 'CANCELLED') throw new HttpError(410, 'Ce lien de paiement n’est plus actif.', 'inactive');

  const invoice = await openInvoiceFor(sub.id);
  if (!invoice) throw new HttpError(409, 'Aucun paiement en attente : vous êtes à jour.', 'nothing_due');

  const recent = await prisma.transaction.findFirst({
    where: {
      invoiceId: invoice.id,
      channel,
      status: 'PENDING',
      checkoutUrl: { not: null },
      createdAt: { gt: new Date(Date.now() - REUSE_SESSION_MINUTES * 60_000) },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (recent) return { transactionId: recent.id, redirectUrl: recent.checkoutUrl!, simulated: recent.provider === 'simulator' };

  const provider = resolveProvider(merchant, channel);
  const attempt = (await prisma.transaction.count({ where: { invoiceId: invoice.id } })) + 1;
  const tx = await prisma.transaction.create({
    data: {
      reference: humanReference('PAY'),
      merchantId: merchant.id,
      invoiceId: invoice.id,
      amount: invoice.amount,
      channel,
      provider: provider.kind,
      idempotencyKey: `${invoice.id}:${attempt}`,
    },
  });

  const back = `${env.APP_URL}/pay/${payToken}?transaction=${tx.id}`;
  try {
    const session = await provider.createCheckout({
      transactionId: tx.id,
      amount: invoice.amount,
      currency: 'XOF',
      successUrl: back,
      errorUrl: `${back}&erreur=1`,
    });
    await prisma.transaction.update({ where: { id: tx.id }, data: { providerRef: session.providerRef, checkoutUrl: session.redirectUrl } });
    await audit({ merchantId: merchant.id, actor: 'CLIENT', action: 'PAYMENT_STARTED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, channel, provider: provider.kind, amount: invoice.amount } });
    return { transactionId: tx.id, redirectUrl: session.redirectUrl, simulated: provider.kind === 'simulator' };
  } catch (e) {
    await prisma.transaction.update({ where: { id: tx.id }, data: { status: 'FAILED', failureReason: 'Création de la session refusée par le fournisseur' } });
    throw e;
  }
}

export type ApplyResult = 'applied' | 'duplicate' | 'ignored' | 'unknown_transaction' | 'provider_mismatch' | 'amount_mismatch';

// Applique une notification de paiement déjà authentifiée (signature vérifiée par la route).
// Tout se fait dans une transaction SQL : en cas d'erreur, rien n'est enregistré et le
// fournisseur pourra renvoyer la notification.
export async function applyPaymentEvent(providerKind: PaymentProviderKind, event: PaymentEvent): Promise<ApplyResult> {
  if (!event.eventId) return 'ignored';
  try {
    return await prisma.$transaction(async (db) => {
      await db.webhookEvent.create({
        data: { provider: providerKind, eventId: event.eventId, type: event.type, payload: event.raw as Prisma.InputJsonValue },
      });
      if (event.outcome === 'ignored') return 'ignored';

      const tx = await db.transaction.findFirst({
        where: event.clientReference ? { id: event.clientReference } : { providerRef: event.providerRef ?? '__aucune__' },
        include: { invoice: { include: invoiceContextInclude } },
      });
      if (!tx) return 'unknown_transaction';
      // Une notification du simulateur ne peut jamais valider un paiement Wave réel, et inversement
      if (tx.provider !== providerKind) return 'provider_mismatch';
      const notifiedAmount = (event.raw as any)?.data?.amount;
      if (notifiedAmount !== undefined && Number(notifiedAmount) !== tx.amount) return 'amount_mismatch';

      const inv = tx.invoice;
      const ctx = contextFromInvoice(inv);

      if (event.outcome === 'failed') {
        if (tx.status === 'SUCCESS') return 'ignored';
        await db.transaction.update({ where: { id: tx.id }, data: { status: 'FAILED', failureReason: event.failureReason } });
        await notify(tx.merchantId, { type: 'payment_failed', title: 'Échec de paiement', message: `Le paiement de ${inv.customer.name} (${ctx.planTitle}) a échoué : ${event.failureReason}.` }, db);
        await audit({ merchantId: tx.merchantId, actor: 'WEBHOOK', action: 'PAYMENT_FAILED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, reason: event.failureReason ?? null } }, db);
        return 'applied';
      }

      // Paiement réussi
      if (tx.status === 'SUCCESS') return 'ignored';
      const now = new Date();
      await db.transaction.update({ where: { id: tx.id }, data: { status: 'SUCCESS', completedAt: now, providerRef: tx.providerRef ?? event.providerRef } });

      if (inv.status === 'PAID') {
        // Le membre a payé deux fois la même échéance (deux sessions ouvertes) : à rembourser
        await notify(tx.merchantId, { type: 'system', title: 'Paiement en double', message: `${inv.customer.name} a payé deux fois l'échéance ${inv.reference}. Remboursement à prévoir (${tx.reference}).` }, db);
      } else {
        await db.invoice.update({ where: { id: inv.id }, data: { status: 'PAID', paidAt: now } });
        // Réactive une inscription suspendue s'il ne reste plus d'impayé
        if (inv.subscription.status === 'SUSPENDED') {
          const stillUnpaid = await db.invoice.count({ where: { subscriptionId: inv.subscriptionId, status: 'FAILED', id: { not: inv.id } } });
          if (stillUnpaid === 0) await db.subscription.update({ where: { id: inv.subscriptionId }, data: { status: 'ACTIVE' } });
        }
        const receipt = buildMessage('RECU', ctx);
        await db.outboundMessage.create({
          data: { merchantId: tx.merchantId, customerId: inv.customerId, invoiceId: inv.id, kind: 'RECU', body: receipt, waLink: waLink(inv.customer.phone, receipt) },
        });
      }
      await notify(tx.merchantId, { type: 'payment_success', title: 'Paiement reçu', message: `${inv.customer.name} a payé ${tx.amount.toLocaleString('fr-FR')} FCFA via ${tx.channel === 'wave' ? 'Wave' : 'Orange Money'}.` }, db);
      await audit({ merchantId: tx.merchantId, actor: 'WEBHOOK', action: 'PAYMENT_SUCCEEDED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, invoice: inv.reference, amount: tx.amount } }, db);
      return 'applied';
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return 'duplicate';
    throw e;
  }
}
