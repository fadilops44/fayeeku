import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { encryptSecret, randomToken } from '../lib/crypto';
import { badRequest, notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { merchantIdOf, requireAuth, requireRole } from '../middlewares/auth';
import { audit, notify } from '../services/audit';
import { generateInvoices } from '../services/billing';
import { cancelCashPayment, recordCashPayment } from '../services/payments';
import { nextBillingDate } from '../lib/schedule';
import { buildMessage, contextFromInvoice, invoiceContextInclude, payLink, waLink } from '../services/messages';
import { LATE_REMINDER_KINDS } from '../services/reminders';

// Routes de l'espace marchand. Chaque requête est filtrée par le marchand de l'utilisateur connecté.
export const merchantRouter = Router();
merchantRouter.use(requireAuth, requireRole('MERCHANT'));

const actor = (req: any) => ({ merchantId: merchantIdOf(req), userId: req.user.sub as string, actor: req.user.name as string });

// ---------- Vue d'ensemble : tout ce qu'affiche l'interface, en une requête ----------

const LEDGER_STATUS = { PAID: 'SUCCESS', PENDING: 'PENDING', FAILED: 'FAILED' } as const;
const NOTIF_STATUS: Record<string, string> = {
  payment_success: 'success',
  payment_failed: 'error',
  suspension: 'error',
  new_customer: 'info',
  reminder: 'info',
  system: 'neutral',
};

merchantRouter.get('/overview', async (req, res) => {
  const merchantId = merchantIdOf(req);
  const now = new Date();
  const [merchant, customers, plans, invoices, notifications, messages] = await Promise.all([
    prisma.merchant.findUniqueOrThrow({ where: { id: merchantId } }),
    prisma.customer.findMany({ where: { merchantId }, orderBy: { createdAt: 'desc' } }),
    prisma.plan.findMany({
      where: { merchantId, status: { not: 'cancelled' } },
      orderBy: { createdAt: 'desc' },
      include: { subscriptions: { select: { id: true, status: true, nextBillingAt: true } } },
    }),
    prisma.invoice.findMany({
      where: { merchantId, status: { in: ['PAID', 'PENDING', 'FAILED'] } },
      orderBy: { dueAt: 'desc' },
      take: 500,
      include: {
        customer: { select: { name: true } },
        subscription: { select: { plan: { select: { title: true, channel: true } } } },
        transactions: {
          where: { status: { in: ['SUCCESS', 'CANCELLED'] } },
          orderBy: { completedAt: 'desc' },
          select: { id: true, status: true, channel: true, reference: true, amount: true, receiptToken: true, completedAt: true, recordedBy: true, cancelledAt: true, cancelledBy: true, cancelReason: true },
        },
      },
    }),
    prisma.notification.findMany({ where: { merchantId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.outboundMessage.findMany({
      where: { merchantId, status: { in: ['TO_SEND', 'OPENED'] } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { customer: { select: { name: true } } },
    }),
  ]);

  // Taux de recouvrement par plan : part des échéances déjà dues qui sont payées
  const progressByPlan = new Map<string, number>();
  for (const plan of plans) {
    const stats = await prisma.invoice.groupBy({
      by: ['status'],
      where: { subscription: { planId: plan.id }, dueAt: { lte: now }, status: { in: ['PAID', 'PENDING', 'FAILED'] } },
      _count: true,
    });
    const total = stats.reduce((s, x) => s + x._count, 0);
    const paid = stats.find((x) => x.status === 'PAID')?._count ?? 0;
    progressByPlan.set(plan.id, total ? Math.round((paid / total) * 100) : 0);
  }

  res.json({
    settings: {
      businessName: merchant.businessName,
      email: merchant.email,
      phone: merchant.phone,
      address: merchant.address,
      website: merchant.website,
      logo: merchant.logo,
    },
    payment: {
      mode: env.PAYMENT_MODE,
      waveConfigured: !!merchant.waveApiKeyEnc && !!merchant.waveWebhookSecretEnc,
      webhookUrl: `${env.APP_URL}/api/webhooks/wave/${merchant.id}`,
    },
    members: customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone, email: c.email ?? undefined, status: c.status, merchantId: c.merchantId, createdAt: c.createdAt })),
    subscriptions: plans.map((p) => {
      const upcoming = p.subscriptions
        .filter((s) => s.status === 'ACTIVE' && s.nextBillingAt)
        .map((s) => s.nextBillingAt!.getTime())
        .sort((a, b) => a - b)[0];
      return {
        id: p.id,
        title: p.title,
        amount: p.amount,
        frequency: p.frequency,
        status: p.status,
        nextBillingDate: upcoming ? new Date(upcoming).toISOString() : '',
        channel: p.channel,
        allowInstallments: p.allowInstallments,
        progress: progressByPlan.get(p.id) ?? 0,
        customerCount: p.subscriptions.filter((s) => s.status !== 'CANCELLED').length,
        suspendedCount: p.subscriptions.filter((s) => s.status === 'SUSPENDED').length,
        startDate: p.startDate,
        endDate: p.endDate,
        intervalUnit: p.intervalUnit,
        intervalValue: p.intervalValue,
      };
    }),
    // Une ligne par échéance : c'est ce que le marchand suit (payée, à payer, impayée)
    transactions: invoices.map((inv) => {
      const succeeded = inv.transactions.filter((t) => t.status === 'SUCCESS');
      return {
      id: inv.id,
      reference: inv.reference,
      customerId: inv.customerId,
      customerName: inv.customer.name,
      amount: inv.amount,
      amountPaid: inv.amountPaid,
      currency: 'XOF',
      status: LEDGER_STATUS[inv.status as keyof typeof LEDGER_STATUS],
      provider: succeeded[0]?.channel ?? inv.subscription.plan.channel,
      createdAt: (inv.paidAt ?? inv.dueAt).toISOString(),
      dueAt: inv.dueAt.toISOString(),
      overdue: inv.status !== 'PAID' && inv.dueAt <= now,
      description: inv.subscription.plan.title,
      // Un reçu par versement (Wave, Orange Money ou espèces), du plus récent au plus ancien.
      // Les encaissements annulés restent dans la liste, marqués comme tels.
      receipts: inv.transactions.map((t) => ({
        id: t.id,
        reference: t.reference,
        amount: t.amount,
        channel: t.channel,
        token: t.receiptToken,
        paidAt: t.completedAt,
        recordedBy: t.recordedBy,
        cancelled: t.status === 'CANCELLED' ? { at: t.cancelledAt, by: t.cancelledBy, reason: t.cancelReason } : null,
      })),
      };
    }),
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      desc: n.message,
      time: n.createdAt.toISOString(),
      status: NOTIF_STATUS[n.type] ?? 'neutral',
      read: n.read,
    })),
    messages: messages.map((m) => ({ id: m.id, kind: m.kind, status: m.status, customerName: m.customer.name, body: m.body, waLink: m.waLink, createdAt: m.createdAt, openedAt: m.openedAt })),
  });
});

// ---------- Membres ----------

const phone = z
  .string()
  .trim()
  .min(1, 'Numéro de téléphone requis')
  .refine((v) => v.replace(/\D/g, '').length >= 9, 'Numéro de téléphone invalide');
const customerSchema = z.object({
  name: z.string().trim().min(2, 'Nom requis').max(120),
  phone,
  email: z.union([z.email('Email invalide'), z.literal('')]).optional().transform((v) => v || null),
});

merchantRouter.post('/customers', async (req, res) => {
  const body = customerSchema.parse(req.body);
  const a = actor(req);
  const customer = await prisma.customer.create({ data: { ...body, merchantId: a.merchantId } });
  await notify(a.merchantId, { type: 'new_customer', title: 'Nouveau membre', message: `${customer.name} a été ajouté.` });
  await audit({ ...a, action: 'CUSTOMER_CREATED', entity: 'Customer', entityId: customer.id, metadata: { name: customer.name } });
  res.status(201).json(customer);
});

merchantRouter.post('/customers/bulk', async (req, res) => {
  const rows = z.array(customerSchema).min(1, 'Fichier vide').max(1000, '1000 membres au maximum par import').parse(req.body?.customers);
  const a = actor(req);
  const result = await prisma.customer.createMany({ data: rows.map((r) => ({ ...r, merchantId: a.merchantId })) });
  await notify(a.merchantId, { type: 'new_customer', title: 'Import terminé', message: `${result.count} membre(s) importé(s).` });
  await audit({ ...a, action: 'CUSTOMERS_IMPORTED', entity: 'Customer', metadata: { count: result.count } });
  res.status(201).json({ imported: result.count });
});

async function ownCustomer(merchantId: string, id: string) {
  const c = await prisma.customer.findFirst({ where: { id, merchantId } });
  if (!c) throw notFound('Membre');
  return c;
}

merchantRouter.patch('/customers/:id', async (req, res) => {
  const a = actor(req);
  await ownCustomer(a.merchantId, req.params.id);
  const body = customerSchema.partial().parse(req.body);
  const customer = await prisma.customer.update({ where: { id: req.params.id }, data: body });
  await audit({ ...a, action: 'CUSTOMER_UPDATED', entity: 'Customer', entityId: customer.id });
  res.json(customer);
});

merchantRouter.post('/customers/:id/toggle', async (req, res) => {
  const a = actor(req);
  const c = await ownCustomer(a.merchantId, req.params.id);
  const customer = await prisma.customer.update({ where: { id: c.id }, data: { status: c.status === 'active' ? 'inactive' : 'active' } });
  await audit({ ...a, action: customer.status === 'active' ? 'CUSTOMER_ACTIVATED' : 'CUSTOMER_DEACTIVATED', entity: 'Customer', entityId: c.id });
  res.json(customer);
});

// ---------- Plans de paiement (« abonnements » dans l'interface) ----------

const planSchema = z
  .object({
    title: z.string().trim().min(2, 'Motif requis').max(120),
    amount: z.coerce.number().int('Montant entier en FCFA').min(100, 'Montant minimum : 100 FCFA').max(10_000_000),
    frequency: z.enum(['one_time', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'custom']),
    intervalUnit: z.enum(['day', 'week', 'month']).optional().nullable(),
    intervalValue: z.coerce.number().int().min(1).max(365).optional().nullable(),
    channel: z.enum(['wave', 'om']),
    allowInstallments: z.boolean().optional().default(false),
    startDate: z.union([z.iso.date(), z.literal('')]).optional(),
    endDate: z.union([z.iso.date(), z.literal('')]).optional(),
    customerIds: z.array(z.string()).optional().default([]),
  })
  .refine((p) => p.frequency !== 'custom' || (p.intervalUnit && p.intervalValue), 'Intervalle requis pour une fréquence personnalisée');

// Date de début : celle choisie, sinon aujourd'hui ; jamais dans le passé (pas d'arriérés rétroactifs)
function startOf(dateStr: string | undefined, now: Date): Date {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 9));
  if (!dateStr) return today;
  const d = new Date(`${dateStr}T09:00:00Z`);
  return d < today ? today : d;
}

async function enroll(merchantId: string, planId: string, customerIds: string[], anchorAt: Date) {
  const owned = await prisma.customer.findMany({ where: { merchantId, id: { in: customerIds } }, select: { id: true } });
  if (owned.length !== new Set(customerIds).size) throw badRequest('Membre inconnu dans la sélection');
  for (const { id } of owned) {
    await prisma.subscription.upsert({
      where: { planId_customerId: { planId, customerId: id } },
      create: { planId, customerId: id, payToken: randomToken(16), anchorAt, nextBillingAt: anchorAt },
      update: {},
    });
  }
}

async function planLinks(merchantId: string, planId: string) {
  const plan = await prisma.plan.findFirst({
    where: { id: planId, merchantId },
    include: { merchant: true, subscriptions: { include: { customer: true }, orderBy: { createdAt: 'asc' } } },
  });
  if (!plan) throw notFound('Plan');
  return plan.subscriptions.map((s) => {
    const body = buildMessage('BIENVENUE', {
      firstName: s.customer.name.split(' ')[0],
      businessName: plan.merchant.businessName,
      planTitle: plan.title,
      amount: plan.amount,
      dueAt: s.nextBillingAt ?? s.anchorAt,
      payToken: s.payToken,
    });
    return { subscriptionId: s.id, customerName: s.customer.name, phone: s.customer.phone, status: s.status, link: payLink(s.payToken), message: body, waLink: waLink(s.customer.phone, body) };
  });
}

merchantRouter.post('/plans', async (req, res) => {
  const body = planSchema.parse(req.body);
  if (body.customerIds.length === 0) throw badRequest('Sélectionnez au moins un membre');
  const a = actor(req);
  const anchorAt = startOf(body.startDate, new Date());
  const plan = await prisma.plan.create({
    data: {
      merchantId: a.merchantId,
      title: body.title,
      amount: body.amount,
      frequency: body.frequency,
      intervalUnit: body.frequency === 'custom' ? body.intervalUnit : null,
      intervalValue: body.frequency === 'custom' ? body.intervalValue : null,
      channel: body.channel,
      allowInstallments: body.allowInstallments,
      startDate: anchorAt,
      endDate: body.endDate ? new Date(`${body.endDate}T23:59:59Z`) : null,
    },
  });
  await enroll(a.merchantId, plan.id, body.customerIds, anchorAt);
  // Les échéances proches sont créées tout de suite, sans attendre le prochain cycle horaire
  await generateInvoices(new Date());
  await audit({ ...a, action: 'PLAN_CREATED', entity: 'Plan', entityId: plan.id, metadata: { title: plan.title, amount: plan.amount, members: body.customerIds.length } });
  res.status(201).json({ plan, links: await planLinks(a.merchantId, plan.id) });
});

merchantRouter.get('/plans/:id/links', async (req, res) => {
  res.json({ links: await planLinks(merchantIdOf(req), req.params.id) });
});

merchantRouter.patch('/plans/:id', async (req, res) => {
  const a = actor(req);
  const existing = await prisma.plan.findFirst({ where: { id: req.params.id, merchantId: a.merchantId } });
  if (!existing) throw notFound('Plan');
  // Le montant et le motif changent pour les prochaines échéances ; le calendrier n'est pas modifié
  const body = z
    .object({ title: planSchema.shape.title, amount: planSchema.shape.amount, channel: planSchema.shape.channel, allowInstallments: z.boolean(), customerIds: z.array(z.string()).optional() })
    .partial()
    .parse(req.body);
  const { customerIds, ...data } = body;
  const plan = await prisma.plan.update({ where: { id: existing.id }, data });
  if (customerIds?.length) await enroll(a.merchantId, plan.id, customerIds, startOf(undefined, new Date()));
  await generateInvoices(new Date());
  await audit({ ...a, action: 'PLAN_UPDATED', entity: 'Plan', entityId: plan.id, metadata: data });
  res.json({ plan, links: await planLinks(a.merchantId, plan.id) });
});

merchantRouter.post('/plans/:id/toggle', async (req, res) => {
  const a = actor(req);
  const existing = await prisma.plan.findFirst({ where: { id: req.params.id, merchantId: a.merchantId } });
  if (!existing) throw notFound('Plan');
  const status = existing.status === 'active' ? 'paused' : 'active';
  await prisma.$transaction(async (tx) => {
    await tx.plan.update({ where: { id: existing.id }, data: { status } });
    if (status === 'paused') {
      // Les inscriptions suspendues pour impayé restent suspendues
      await tx.subscription.updateMany({ where: { planId: existing.id, status: 'ACTIVE' }, data: { status: 'PAUSED' } });
      return;
    }
    // Reprise : les périodes écoulées pendant la pause ne sont pas facturées
    const today = startOf(undefined, new Date());
    const paused = await tx.subscription.findMany({ where: { planId: existing.id, status: 'PAUSED' } });
    for (const sub of paused) {
      let periods = sub.periodsBilled;
      let next = sub.nextBillingAt;
      while (next && next < today) next = nextBillingDate(sub.anchorAt, existing, ++periods, existing.endDate);
      await tx.subscription.update({ where: { id: sub.id }, data: { status: 'ACTIVE', periodsBilled: periods, nextBillingAt: next } });
    }
  });
  await audit({ ...a, action: status === 'paused' ? 'PLAN_PAUSED' : 'PLAN_RESUMED', entity: 'Plan', entityId: existing.id });
  res.json({ status });
});

// ---------- Relances ----------

async function prepareReminder(merchantId: string, invoiceId: string) {
  const inv = await prisma.invoice.findFirst({ where: { id: invoiceId, merchantId, status: { in: ['PENDING', 'FAILED'] } }, include: invoiceContextInclude });
  if (!inv) throw notFound('Échéance à relancer');
  const body = buildMessage(inv.status === 'FAILED' ? 'SUSPENSION' : inv.dueAt <= new Date() ? 'RELANCE_1' : 'J-1', contextFromInvoice(inv));
  const link = waLink(inv.customer.phone, body);
  // Relance manuelle : le marchand ouvre WhatsApp tout de suite ; l'envoi reste à confirmer
  const msg = await prisma.outboundMessage.create({
    data: { merchantId, customerId: inv.customerId, invoiceId: inv.id, kind: 'MANUEL', body, waLink: link, status: 'OPENED', openedAt: new Date() },
  });
  return { invoiceId: inv.id, customerName: inv.customer.name, amount: inv.amount, waLink: link, messageId: msg.id };
}

merchantRouter.post('/invoices/:id/remind', async (req, res) => {
  const a = actor(req);
  const r = await prepareReminder(a.merchantId, req.params.id);
  await audit({ ...a, action: 'REMINDER_MANUAL', entity: 'Invoice', entityId: r.invoiceId });
  res.json(r);
});

// Relance groupée : toutes les échéances en retard (dues et non payées)
merchantRouter.post('/invoices/remind-overdue', async (req, res) => {
  const a = actor(req);
  const overdue = await prisma.invoice.findMany({
    where: { merchantId: a.merchantId, status: { in: ['PENDING', 'FAILED'] }, dueAt: { lte: new Date() } },
    select: { id: true },
    take: 200,
  });
  const reminders = [];
  for (const { id } of overdue) reminders.push(await prepareReminder(a.merchantId, id));
  await audit({ ...a, action: 'REMINDER_BULK', entity: 'Invoice', metadata: { count: reminders.length } });
  res.json({ reminders });
});

// ---------- Paiement en espèces ----------

const cashSchema = z.object({
  amount: z.coerce.number().int('Montant entier en FCFA').min(1, 'Montant requis').max(10_000_000, 'Montant trop élevé'),
  note: z.string().trim().max(200).optional(),
});

merchantRouter.post('/invoices/:id/cash', async (req, res) => {
  const a = actor(req);
  const body = cashSchema.parse(req.body);
  res.status(201).json(await recordCashPayment(a.merchantId, req.params.id, body, { id: a.userId, name: a.actor }));
});

const cancelSchema = z.object({
  reason: z.string({ error: 'Motif requis' }).trim().min(3, 'Indiquez le motif de l’annulation (3 caractères minimum)').max(200, 'Motif trop long (200 caractères maximum)'),
});

merchantRouter.post('/payments/:id/cancel', async (req, res) => {
  const a = actor(req);
  const { reason } = cancelSchema.parse(req.body);
  res.json(await cancelCashPayment(a.merchantId, req.params.id, reason, { id: a.userId, name: a.actor }));
});

// Messages préparés par le cycle automatique, à envoyer depuis WhatsApp.
// Deux étapes distinctes : « ouvert dans WhatsApp » puis « envoi déclaré » par le marchand.
// Fayeeku ne peut pas savoir si le message est réellement parti ni s'il a été lu.
merchantRouter.post('/messages/:id/opened', async (req, res) => {
  const merchantId = merchantIdOf(req);
  const msg = await prisma.outboundMessage.findFirst({ where: { id: req.params.id, merchantId } });
  if (!msg) throw notFound('Message');
  if (msg.status === 'TO_SEND') await prisma.outboundMessage.update({ where: { id: msg.id }, data: { status: 'OPENED', openedAt: new Date() } });
  res.status(204).end();
});

merchantRouter.post('/messages/:id/sent', async (req, res) => {
  const a = actor(req);
  const msg = await prisma.outboundMessage.findFirst({ where: { id: req.params.id, merchantId: a.merchantId } });
  if (!msg) throw notFound('Message');
  if (msg.status !== 'SENT') {
    const now = new Date();
    await prisma.$transaction(async (tx) => {
      await tx.outboundMessage.update({ where: { id: msg.id }, data: { status: 'SENT', sentAt: now, openedAt: msg.openedAt ?? now } });
      // Une relance de retard déclarée envoyée : c'est elle qui autorise, 24 h plus tard, la suspension
      if (msg.invoiceId && LATE_REMINDER_KINDS.includes(msg.kind)) {
        await tx.invoice.update({ where: { id: msg.invoiceId }, data: { lastReminderSentAt: now } });
      }
      await audit({ merchantId: a.merchantId, userId: a.userId, actor: a.actor, action: 'MESSAGE_SENT_DECLARED', entity: 'OutboundMessage', entityId: msg.id, metadata: { kind: msg.kind } }, tx);
    });
  }
  res.status(204).end();
});

// ---------- Notifications ----------

merchantRouter.post('/notifications/read-all', async (req, res) => {
  await prisma.notification.updateMany({ where: { merchantId: merchantIdOf(req), read: false }, data: { read: true } });
  res.status(204).end();
});

// ---------- Paramètres ----------

const settingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  email: z.email('Email invalide'),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(200),
  website: z.string().trim().max(200),
  logo: z.string().max(300_000, 'Logo trop lourd (300 Ko maximum)'),
  // Clés Wave : envoyées seulement quand le marchand les change ; chaîne vide = suppression
  waveApiKey: z.string().trim().max(500),
  waveWebhookSecret: z.string().trim().max(500),
}).partial();

merchantRouter.patch('/settings', async (req, res) => {
  const a = actor(req);
  const { waveApiKey, waveWebhookSecret, ...profile } = settingsSchema.parse(req.body);
  const data: Record<string, unknown> = { ...profile };
  if (waveApiKey !== undefined) data.waveApiKeyEnc = waveApiKey ? encryptSecret(waveApiKey, env.APP_ENCRYPTION_KEY) : null;
  if (waveWebhookSecret !== undefined) data.waveWebhookSecretEnc = waveWebhookSecret ? encryptSecret(waveWebhookSecret, env.APP_ENCRYPTION_KEY) : null;
  await prisma.merchant.update({ where: { id: a.merchantId }, data });
  await audit({ ...a, action: 'SETTINGS_UPDATED', entity: 'Merchant', entityId: a.merchantId, metadata: { fields: Object.keys(profile), waveKeysChanged: waveApiKey !== undefined || waveWebhookSecret !== undefined } });
  res.status(204).end();
});

// ---------- Historique (journal d'audit) ----------

merchantRouter.get('/history', async (req, res) => {
  const logs = await prisma.auditLog.findMany({ where: { merchantId: merchantIdOf(req) }, orderBy: { createdAt: 'desc' }, take: 300 });
  res.json({ logs });
});
