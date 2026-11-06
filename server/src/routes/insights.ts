import { GoogleGenAI } from '@google/genai';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import { merchantIdOf, requireAuth, requireRole } from '../middlewares/auth';

// Analyse du tableau de bord par Gemini, exécutée côté serveur : la clé d'API n'est jamais
// envoyée au navigateur. Seuls des agrégats anonymes sont transmis (aucun nom ni numéro).
export const insightsRouter = Router();
insightsRouter.use(requireAuth, requireRole('MERCHANT'), rateLimit({ windowMs: 60 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }));

const MODEL = 'gemini-2.5-flash';

insightsRouter.post('/', async (req, res) => {
  if (!env.GEMINI_API_KEY) return res.json({ available: false, text: null });

  const merchantId = merchantIdOf(req);
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [byStatus, byChannel, members] = await Promise.all([
    prisma.invoice.groupBy({ by: ['status'], where: { merchantId, dueAt: { gte: since } }, _count: true, _sum: { amount: true } }),
    prisma.transaction.groupBy({ by: ['channel', 'status'], where: { merchantId, createdAt: { gte: since } }, _count: true }),
    prisma.customer.count({ where: { merchantId, status: 'active' } }),
  ]);
  const aggregates = {
    periode: '30 derniers jours',
    membresActifs: members,
    echeances: byStatus.map((s) => ({ statut: s.status, nombre: s._count, montantFCFA: s._sum.amount ?? 0 })),
    tentativesParCanal: byChannel.map((c) => ({ canal: c.channel, statut: c.status, nombre: c._count })),
  };

  const prompt = `Tu aides un petit marchand sénégalais qui encaisse des paiements récurrents par Wave et Orange Money.
Voici ses chiffres agrégés : ${JSON.stringify(aggregates)}.
Rédige en français une analyse de 300 caractères maximum : une tendance observée dans ces chiffres, puis un conseil concret pour réduire les impayés.
N'invente aucun chiffre absent des données. Si les données sont trop maigres, dis-le simplement.`;

  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({ model: MODEL, contents: prompt });
    res.json({ available: true, text: response.text?.trim() ?? null, model: MODEL });
  } catch (e) {
    console.error('[gemini]', e);
    res.json({ available: false, text: null });
  }
});
