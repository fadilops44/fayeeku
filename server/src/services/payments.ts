import { Prisma, type Channel, type PaymentProviderKind } from '@prisma/client';
import { env } from '../config/env';
import { HttpError, badRequest, notFound } from '../lib/errors';
import { humanReference, randomToken } from '../lib/crypto';
import { prisma } from '../lib/prisma';
import { resolveProvider } from '../payments';
import type { PaymentEvent } from '../payments/provider';
import { audit, notify } from './audit';
import { buildMessage, contextFromInvoice, fcfa, invoiceContextInclude, receiptLink, waLink } from './messages';

// Une session Wave expire après 30 minutes : au-delà de 25, on en recrée une plutôt que de
// renvoyer le client vers une session sur le point d'expirer.
const REUSE_SESSION_MINUTES = 25;

// Plus petit versement accepté quand le plan autorise le paiement en plusieurs fois
export const MIN_INSTALLMENT = 1000;

type Db = Prisma.TransactionClient;

// Échéance à régler en priorité pour une inscription : la plus ancienne non payée
export const openInvoiceFor = (subscriptionId: string) =>
  prisma.invoice.findFirst({
    where: { subscriptionId, status: { in: ['PENDING', 'FAILED'] } },
    orderBy: { dueAt: 'asc' },
  });

// Démarre un paiement depuis le lien public /pay/<payToken>.
// Sans montant, le membre règle tout le reste dû ; un montant inférieur n'est accepté
// que si le plan autorise le paiement en plusieurs fois.
export async function startCheckout(payToken: string, channel: Channel, requestedAmount?: number) {
  const sub = await prisma.subscription.findUnique({ where: { payToken }, include: { plan: { include: { merchant: true } } } });
  if (!sub) throw notFound('Lien de paiement');
  const merchant = sub.plan.merchant;
  if (merchant.status !== 'ACTIVE' || sub.status === 'CANCELLED') throw new HttpError(410, 'Ce lien de paiement n’est plus actif.', 'inactive');

  const invoice = await openInvoiceFor(sub.id);
  if (!invoice) throw new HttpError(409, 'Aucun paiement en attente : vous êtes à jour.', 'nothing_due');

  const remaining = invoice.amount - invoice.amountPaid;
  const amount = requestedAmount ?? remaining;
  if (amount > remaining) throw badRequest(`Le montant dépasse le reste à payer (${fcfa(remaining)}).`);
  if (amount < remaining) {
    if (!sub.plan.allowInstallments) throw badRequest('Ce paiement doit être réglé en une seule fois.');
    if (amount < MIN_INSTALLMENT) throw badRequest(`Versement minimum : ${fcfa(MIN_INSTALLMENT)}.`);
  }

  const recent = await prisma.transaction.findFirst({
    where: {
      invoiceId: invoice.id,
      channel,
      amount,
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
      amount,
      channel,
      provider: provider.kind,
      idempotencyKey: `${invoice.id}:${attempt}`,
    },
  });

  const back = `${env.APP_URL}/pay/${payToken}?transaction=${tx.id}`;
  try {
    const session = await provider.createCheckout({
      transactionId: tx.id,
      amount,
      currency: 'XOF',
      successUrl: back,
      errorUrl: `${back}&erreur=1`,
    });
    await prisma.transaction.update({ where: { id: tx.id }, data: { providerRef: session.providerRef, checkoutUrl: session.redirectUrl } });
    await audit({ merchantId: merchant.id, actor: 'CLIENT', action: 'PAYMENT_STARTED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, channel, provider: provider.kind, amount } });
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
      const done = await db.transaction.update({
        where: { id: tx.id },
        data: { status: 'SUCCESS', completedAt: now, providerRef: tx.providerRef ?? event.providerRef, receiptToken: randomToken(16) },
      });
      await settleInvoice(db, inv.id, done, now);
      await notify(tx.merchantId, { type: 'payment_success', title: 'Paiement reçu', message: `${inv.customer.name} a payé ${tx.amount.toLocaleString('fr-FR')} FCFA via ${tx.channel === 'wave' ? 'Wave' : 'Orange Money'}.` }, db);
      await audit({ merchantId: tx.merchantId, actor: 'WEBHOOK', action: 'PAYMENT_SUCCEEDED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, invoice: inv.reference, amount: tx.amount } }, db);
      return 'applied';
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return 'duplicate';
    throw e;
  }
}

// Ajoute un paiement réussi à son échéance (dans la transaction SQL `db`).
// La ligne de l'échéance est verrouillée : deux paiements simultanés ne peuvent pas lire le même
// « déjà payé ». Quand le total est atteint, l'échéance passe à PAID et une inscription suspendue
// est réactivée s'il ne lui reste aucun impayé. Un reçu WhatsApp est préparé à chaque versement.
export async function settleInvoice(
  db: Db,
  invoiceId: string,
  tx: { id: string; amount: number; merchantId: string; reference: string; receiptToken: string | null },
  now: Date,
) {
  await db.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${invoiceId} FOR UPDATE`;
  const inv = await db.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: invoiceContextInclude });
  const wasPaid = inv.status === 'PAID';
  const amountPaid = inv.amountPaid + tx.amount;
  const fullyPaid = amountPaid >= inv.amount;

  await db.invoice.update({
    where: { id: inv.id },
    data: { amountPaid, ...(fullyPaid && !wasPaid && { status: 'PAID', paidAt: now }) },
  });
  if (fullyPaid && !wasPaid && inv.subscription.status === 'SUSPENDED') {
    const stillUnpaid = await db.invoice.count({ where: { subscriptionId: inv.subscriptionId, status: 'FAILED', id: { not: inv.id } } });
    if (stillUnpaid === 0) await db.subscription.update({ where: { id: inv.subscriptionId }, data: { status: 'ACTIVE' } });
  }
  if (amountPaid > inv.amount) {
    // Deux sessions payées pour la même échéance, par exemple : le surplus est à rembourser
    await notify(tx.merchantId, { type: 'system', title: 'Trop-perçu', message: `${inv.customer.name} a versé ${fcfa(amountPaid - inv.amount)} de plus que l'échéance ${inv.reference}. Remboursement à prévoir (${tx.reference}).` }, db);
  }

  const remaining = Math.max(0, inv.amount - amountPaid);
  if (!wasPaid) {
    const body = buildMessage('RECU', {
      ...contextFromInvoice(inv),
      amount: tx.amount,
      remaining,
      receiptUrl: tx.receiptToken ? receiptLink(tx.receiptToken) : undefined,
    });
    await db.outboundMessage.create({
      data: { merchantId: tx.merchantId, customerId: inv.customerId, invoiceId: inv.id, kind: 'RECU', body, waLink: waLink(inv.customer.phone, body) },
    });
  }
  return { fullyPaid, remaining, customerName: inv.customer.name, planTitle: inv.subscription.plan.title };
}

// Paiement en espèces remis au guichet et saisi par le marchand. Le montant peut être partiel
// (c'est le marchand qui encaisse), mais jamais supérieur au reste à payer.
export async function recordCashPayment(
  merchantId: string,
  invoiceId: string,
  input: { amount: number; note?: string },
  user: { id: string; name: string },
) {
  return prisma.$transaction(async (db) => {
    await db.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${invoiceId} FOR UPDATE`;
    const inv = await db.invoice.findFirst({ where: { id: invoiceId, merchantId, status: { in: ['PENDING', 'FAILED'] } } });
    if (!inv) throw notFound('Échéance à encaisser');
    const remaining = inv.amount - inv.amountPaid;
    if (input.amount > remaining) throw badRequest(`Le montant dépasse le reste à payer (${fcfa(remaining)}).`);

    const now = new Date();
    const tx = await db.transaction.create({
      data: {
        reference: humanReference('CASH'),
        merchantId,
        invoiceId: inv.id,
        amount: input.amount,
        channel: 'cash',
        provider: 'manual',
        status: 'SUCCESS',
        completedAt: now,
        idempotencyKey: `${inv.id}:cash:${randomToken(8)}`,
        receiptToken: randomToken(16),
        recordedBy: user.name,
        note: input.note || null,
      },
    });
    const settled = await settleInvoice(db, inv.id, tx, now);
    await notify(merchantId, { type: 'payment_success', title: 'Paiement en espèces', message: `${settled.customerName} a payé ${fcfa(tx.amount)} en espèces (saisi par ${user.name}).` }, db);
    await audit({ merchantId, userId: user.id, actor: user.name, action: 'CASH_PAYMENT_RECORDED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, invoice: inv.reference, amount: tx.amount, remaining: settled.remaining } }, db);
    const receipt = await db.outboundMessage.findFirst({ where: { invoiceId: inv.id, kind: 'RECU' }, orderBy: { createdAt: 'desc' }, select: { id: true, waLink: true } });
    return { reference: tx.reference, receiptUrl: receiptLink(tx.receiptToken!), receiptMessage: receipt, remaining: settled.remaining, fullyPaid: settled.fullyPaid };
  });
}

// Annulation d'un encaissement en espèces saisi par erreur. Le paiement n'est jamais supprimé :
// il passe à CANCELLED avec son motif, son reçu affiche « annulé » et l'historique garde la trace.
// Seuls les paiements en espèces s'annulent ici : un paiement Wave se rembourse depuis Wave.
export async function cancelCashPayment(merchantId: string, transactionId: string, reason: string, user: { id: string; name: string }) {
  return prisma.$transaction(async (db) => {
    const found = await db.transaction.findFirst({ where: { id: transactionId, merchantId }, select: { invoiceId: true } });
    if (!found) throw notFound('Paiement');
    await db.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${found.invoiceId} FOR UPDATE`;
    // Relu après le verrou : deux annulations simultanées ne retirent le montant qu'une fois
    const tx = await db.transaction.findUniqueOrThrow({ where: { id: transactionId }, include: { invoice: { include: { customer: true } } } });
    if (tx.provider !== 'manual') throw badRequest('Seul un paiement en espèces peut être annulé ici. Un paiement Wave ou Orange Money se rembourse depuis le compte de l’opérateur.');
    if (tx.status !== 'SUCCESS') throw badRequest('Ce paiement est déjà annulé.');

    const now = new Date();
    const inv = tx.invoice;
    const amountPaid = Math.max(0, inv.amountPaid - tx.amount);
    const reopened = inv.status === 'PAID' && amountPaid < inv.amount;
    await db.transaction.update({ where: { id: tx.id }, data: { status: 'CANCELLED', cancelledAt: now, cancelledBy: user.name, cancelReason: reason } });
    // L'échéance redevient à payer ; le cycle de facturation reprend les relances et, si besoin, la suspension
    await db.invoice.update({ where: { id: inv.id }, data: { amountPaid, ...(reopened && { status: 'PENDING', paidAt: null }) } });
    // Le reçu de ce versement ne doit plus partir s'il était encore en attente d'envoi
    if (tx.receiptToken) {
      await db.outboundMessage.deleteMany({ where: { invoiceId: inv.id, kind: 'RECU', status: 'TO_SEND', body: { contains: tx.receiptToken } } });
    }

    const remaining = Math.max(0, inv.amount - amountPaid);
    await notify(merchantId, { type: 'system', title: 'Encaissement annulé', message: `Le paiement en espèces ${tx.reference} de ${inv.customer.name} (${fcfa(tx.amount)}) a été annulé par ${user.name} : ${reason}` }, db);
    await audit({ merchantId, userId: user.id, actor: user.name, action: 'CASH_PAYMENT_CANCELLED', entity: 'Transaction', entityId: tx.id, metadata: { reference: tx.reference, invoice: inv.reference, amount: tx.amount, reason, remaining } }, db);
    return { reference: tx.reference, remaining, reopened };
  });
}
