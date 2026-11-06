import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { HttpError, notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { requireAuth, requireRole } from '../middlewares/auth';
import { audit } from '../services/audit';
import { runBillingCycle } from '../services/billing';

// Console de l'administrateur de la plateforme
export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN'));

export const PLATFORM_FEE_RATE = 0.015; // commission prévue par le modèle économique (1,5 %)

adminRouter.get('/overview', async (_req, res) => {
  const since = new Date(Date.now() - 6 * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);

  const [merchants, paidTotal, txByStatus, recentPaid] = await Promise.all([
    prisma.merchant.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { customers: true, plans: true } } },
    }),
    // Volume = versements réussis (partiels et espèces compris), à la date où ils sont reçus
    prisma.transaction.aggregate({ where: { status: 'SUCCESS' }, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ['status'], _count: true }),
    prisma.transaction.findMany({ where: { status: 'SUCCESS', completedAt: { gte: since } }, select: { amount: true, completedAt: true } }),
  ]);
  // La commission ne porte que sur les paiements Wave / Orange Money : les espèces ne passent pas par Fayeeku
  const digital = await prisma.transaction.aggregate({ where: { status: 'SUCCESS', provider: { not: 'manual' } }, _sum: { amount: true } });
  const volumes = await prisma.transaction.groupBy({ by: ['merchantId'], where: { status: 'SUCCESS' }, _sum: { amount: true } });
  const volumeOf = new Map(volumes.map((v) => [v.merchantId, v._sum.amount ?? 0]));

  const succeeded = txByStatus.find((t) => t.status === 'SUCCESS')?._count ?? 0;
  const failed = txByStatus.find((t) => t.status === 'FAILED')?._count ?? 0;
  const gmv = paidTotal._sum.amount ?? 0;

  const days = [...Array(7)].map((_, i) => {
    const d = new Date(since.getTime() + i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    return {
      name: d.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: 'UTC' }),
      value: recentPaid.filter((p) => p.completedAt!.toISOString().slice(0, 10) === key).reduce((s, p) => s + p.amount, 0),
    };
  });

  res.json({
    stats: {
      gmv,
      activeMerchants: merchants.filter((m) => m.status === 'ACTIVE').length,
      totalMerchants: merchants.length,
      successRate: succeeded + failed ? Math.round((succeeded / (succeeded + failed)) * 1000) / 10 : null,
      platformRevenue: Math.round((digital._sum.amount ?? 0) * PLATFORM_FEE_RATE),
    },
    volume: days,
    merchants: merchants.map((m) => ({
      id: m.id,
      name: m.businessName,
      email: m.email,
      status: m.status === 'ACTIVE' ? 'verified' : 'suspended',
      volume: volumeOf.get(m.id) ?? 0,
      joinedAt: m.createdAt.toISOString().slice(0, 10),
      customers: m._count.customers,
      plans: m._count.plans,
      waveConfigured: !!m.waveApiKeyEnc,
    })),
    paymentMode: env.PAYMENT_MODE,
    timeTravel: env.ALLOW_TIME_TRAVEL,
  });
});

adminRouter.post('/merchants/:id/toggle', async (req, res) => {
  const m = await prisma.merchant.findUnique({ where: { id: req.params.id } });
  if (!m) throw notFound('Marchand');
  const status = m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  await prisma.merchant.update({ where: { id: m.id }, data: { status } });
  // Un marchand suspendu est déconnecté : ses jetons de renouvellement sont révoqués
  if (status === 'SUSPENDED') await prisma.refreshToken.updateMany({ where: { user: { merchantId: m.id }, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit({ merchantId: m.id, userId: req.user!.sub, actor: req.user!.name, action: status === 'SUSPENDED' ? 'MERCHANT_SUSPENDED' : 'MERCHANT_REACTIVATED', entity: 'Merchant', entityId: m.id });
  res.json({ status });
});

// Exécute le cycle de facturation immédiatement. En démonstration (ALLOW_TIME_TRAVEL), on peut
// fournir une date simulée pour montrer les relances J-2, J-1… et la suspension sans attendre.
adminRouter.post('/cycle', async (req, res) => {
  const { now } = z.object({ now: z.iso.datetime({ offset: true }).optional() }).parse(req.body ?? {});
  if (now && !env.ALLOW_TIME_TRAVEL) throw new HttpError(403, 'Date simulée désactivée sur cet environnement', 'time_travel_disabled');
  const report = await runBillingCycle(now ? new Date(now) : new Date());
  await audit({ userId: req.user!.sub, actor: req.user!.name, action: 'CYCLE_TRIGGERED', entity: 'System', metadata: { ...report, simulated: !!now } });
  res.json(report);
});
