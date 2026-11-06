import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { isSimulated } from '../payments';
import { MIN_INSTALLMENT, openInvoiceFor, startCheckout } from '../services/payments';

// Page de paiement publique /pay/<jeton>. Aucune connexion : le jeton aléatoire fait office de clé.
// Seules les informations utiles au paiement sont renvoyées (prénom, motif, montant) :
// ni téléphone, ni email, ni historique.
export const payRouter = Router();

payRouter.use(rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false }));

payRouter.get('/:token', async (req, res) => {
  const sub = await prisma.subscription.findUnique({
    where: { payToken: req.params.token },
    include: { customer: true, plan: { include: { merchant: true } } },
  });
  if (!sub) throw notFound('Lien de paiement');
  const merchant = sub.plan.merchant;
  const invoice = await openInvoiceFor(sub.id);
  res.json({
    merchant: { businessName: merchant.businessName, logo: merchant.logo },
    customer: { firstName: sub.customer.name.split(' ')[0] },
    plan: { title: sub.plan.title, frequency: sub.plan.frequency, allowInstallments: sub.plan.allowInstallments, minInstallment: MIN_INSTALLMENT },
    subscriptionStatus: sub.status,
    active: merchant.status === 'ACTIVE' && sub.status !== 'CANCELLED',
    invoice: invoice && { reference: invoice.reference, amount: invoice.amount, amountPaid: invoice.amountPaid, remaining: invoice.amount - invoice.amountPaid, dueAt: invoice.dueAt, status: invoice.status },
    providers: (['wave', 'om'] as const).map((channel) => ({ channel, simulated: isSimulated(merchant, channel) })),
  });
});

payRouter.post('/:token/checkout', async (req, res) => {
  const { channel, amount } = z
    .object({ channel: z.enum(['wave', 'om']), amount: z.coerce.number().int('Montant entier en FCFA').min(1, 'Montant requis').max(10_000_000, 'Montant trop élevé').optional() })
    .parse(req.body);
  res.json(await startCheckout(req.params.token, channel, amount));
});

// Suivi d'une tentative au retour du fournisseur (la page interroge jusqu'à recevoir la notification)
payRouter.get('/:token/transactions/:id', async (req, res) => {
  const tx = await prisma.transaction.findFirst({
    where: { id: req.params.id, invoice: { subscription: { payToken: req.params.token } } },
    select: { status: true, reference: true, amount: true, channel: true, failureReason: true, completedAt: true, receiptToken: true },
  });
  if (!tx) throw notFound('Paiement');
  res.json(tx);
});
