import { Prisma } from '@prisma/client';
import { humanReference } from '../lib/crypto';
import { prisma } from '../lib/prisma';
import { nextBillingDate } from '../lib/schedule';
import { audit, notify } from './audit';
import { buildMessage, contextFromInvoice, invoiceContextInclude, waLink } from './messages';
import { GENERATION_HORIZON_HOURS, dueReminder, shouldSuspend } from './reminders';

// Cycle de facturation, exécuté toutes les heures par la file BullMQ (voir jobs/queue.ts).
// Chaque étape est idempotente : relancer le cycle deux fois de suite ne crée rien en double.

const MAX_INVOICES_PER_SUBSCRIPTION = 12; // garde-fou si le cycle n'a pas tourné depuis longtemps

export interface CycleReport {
  now: string;
  invoicesCreated: number;
  remindersPrepared: number;
  subscriptionsSuspended: number;
}

// 1. Crée les échéances qui tombent dans les 48 prochaines heures
export async function generateInvoices(now: Date): Promise<number> {
  const horizon = new Date(now.getTime() + GENERATION_HORIZON_HOURS * 3_600_000);
  const subs = await prisma.subscription.findMany({
    where: {
      status: 'ACTIVE',
      nextBillingAt: { lte: horizon },
      plan: { status: 'active' },
      customer: { status: 'active' },
    },
    include: { plan: true },
  });

  let created = 0;
  for (const sub of subs) {
    let periods = sub.periodsBilled;
    let next = sub.nextBillingAt;
    let count = 0;
    while (next && next.getTime() <= horizon.getTime() && count < MAX_INVOICES_PER_SUBSCRIPTION) {
      try {
        await prisma.invoice.create({
          data: {
            reference: humanReference('ECH', next),
            merchantId: sub.plan.merchantId,
            subscriptionId: sub.id,
            customerId: sub.customerId,
            amount: sub.plan.amount,
            dueAt: next,
          },
        });
        created++;
      } catch (e) {
        // Échéance déjà existante (contrainte unique subscriptionId + dueAt) : on passe à la suivante
        if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e;
      }
      periods++;
      count++;
      next = nextBillingDate(sub.anchorAt, sub.plan, periods, sub.plan.endDate);
    }
    await prisma.subscription.update({ where: { id: sub.id }, data: { periodsBilled: periods, nextBillingAt: next } });
  }
  return created;
}

// 2. Prépare les relances échues et suspend les inscriptions en défaut de paiement
export async function processReminders(now: Date): Promise<{ reminders: number; suspended: number }> {
  const invoices = await prisma.invoice.findMany({
    where: { status: 'PENDING', subscription: { status: 'ACTIVE' } },
    include: invoiceContextInclude,
  });

  let reminders = 0;
  let suspended = 0;
  const preparedByMerchant = new Map<string, number>();
  for (const inv of invoices) {
    const ctx = contextFromInvoice(inv);

    if (shouldSuspend(inv.dueAt, inv.reminderStep, inv.lastReminderSentAt, now)) {
      const body = buildMessage('SUSPENSION', ctx);
      const done = await prisma.$transaction(async (tx) => {
        // Mise à jour conditionnelle : si un autre cycle simultané a déjà suspendu, rien n'est fait
        const updated = await tx.invoice.updateMany({ where: { id: inv.id, status: 'PENDING' }, data: { status: 'FAILED' } });
        if (updated.count === 0) return false;
        await tx.subscription.update({ where: { id: inv.subscriptionId }, data: { status: 'SUSPENDED' } });
        await tx.outboundMessage.create({
          data: { merchantId: inv.merchantId, customerId: inv.customerId, invoiceId: inv.id, kind: 'SUSPENSION', body, waLink: waLink(inv.customer.phone, body) },
        });
        await notify(inv.merchantId, {
          type: 'suspension',
          title: 'Inscription suspendue',
          message: `${inv.customer.name} n'a pas réglé « ${ctx.planTitle} » plus de 24 h après la dernière relance envoyée. Inscription suspendue.`,
        }, tx);
        await audit({ merchantId: inv.merchantId, actor: 'SYSTEM', action: 'SUBSCRIPTION_SUSPENDED', entity: 'Subscription', entityId: inv.subscriptionId, metadata: { invoice: inv.reference } }, tx);
        return true;
      });
      if (done) suspended++;
      continue;
    }

    const step = dueReminder(inv.dueAt, inv.reminderStep, now);
    if (!step) continue;
    const body = buildMessage(step.kind, ctx);
    await prisma.$transaction(async (tx) => {
      // Mise à jour conditionnelle : si un autre cycle a déjà avancé l'étape, rien n'est fait
      const updated = await tx.invoice.updateMany({
        where: { id: inv.id, reminderStep: inv.reminderStep },
        data: { reminderStep: step.newStep, lastReminderAt: now },
      });
      if (updated.count === 0) return;
      await tx.outboundMessage.create({
        data: { merchantId: inv.merchantId, customerId: inv.customerId, invoiceId: inv.id, kind: step.kind, body, waLink: waLink(inv.customer.phone, body) },
      });
      reminders++;
      preparedByMerchant.set(inv.merchantId, (preparedByMerchant.get(inv.merchantId) ?? 0) + 1);
    });
  }

  for (const [merchantId, count] of preparedByMerchant) {
    await notify(merchantId, { type: 'reminder', title: 'Relances prêtes', message: `${count} message(s) de relance à envoyer sur WhatsApp.` });
  }
  return { reminders, suspended };
}

export async function runBillingCycle(now = new Date()): Promise<CycleReport> {
  const invoicesCreated = await generateInvoices(now);
  const { reminders, suspended } = await processReminders(now);
  const report = { now: now.toISOString(), invoicesCreated, remindersPrepared: reminders, subscriptionsSuspended: suspended };
  if (invoicesCreated || reminders || suspended) await audit({ actor: 'SYSTEM', action: 'BILLING_CYCLE', entity: 'System', metadata: { ...report } });
  return report;
}
