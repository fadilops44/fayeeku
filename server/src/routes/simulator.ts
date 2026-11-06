import { Router } from 'express';
import { z } from 'zod';
import { env, isProd } from '../config/env';
import { randomToken } from '../lib/crypto';
import { HttpError, notFound } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { signPayload } from '../payments/signature';

// Simulateur de fournisseur de paiement (démonstration et tests).
// La page /simulateur/<transaction> joue le rôle de l'application Wave : le « client » valide ou refuse,
// et le simulateur envoie une notification signée au format Wave à l'adresse de notification de Fayeeku,
// par une vraie requête HTTP. Le serveur la traite donc exactement comme une notification Wave réelle.
export const simulatorRouter = Router();

simulatorRouter.use((_req, _res, next) => {
  if (isProd && env.PAYMENT_MODE === 'live') return next(notFound());
  next();
});

const loadTx = async (id: string) => {
  const tx = await prisma.transaction.findUnique({
    where: { id },
    include: { merchant: { select: { businessName: true } }, invoice: { include: { subscription: { include: { plan: true } } } } },
  });
  if (!tx || tx.provider !== 'simulator') throw notFound('Paiement simulé');
  return tx;
};

simulatorRouter.get('/:id', async (req, res) => {
  const tx = await loadTx(req.params.id);
  res.json({
    reference: tx.reference,
    amount: tx.amount,
    channel: tx.channel,
    status: tx.status,
    merchant: tx.merchant.businessName,
    motif: tx.invoice.subscription.plan.title,
    returnUrl: `${env.APP_URL}/pay/${tx.invoice.subscription.payToken}?transaction=${tx.id}`,
  });
});

simulatorRouter.post('/:id/:outcome', async (req, res) => {
  const outcome = z.enum(['succeed', 'fail']).parse(req.params.outcome);
  const tx = await loadTx(req.params.id);
  if (tx.status === 'SUCCESS') throw new HttpError(409, 'Paiement déjà validé', 'already_paid');

  const event =
    outcome === 'succeed'
      ? {
          id: `EV_SIM_${randomToken(9)}`,
          type: 'checkout.session.completed',
          data: { id: tx.providerRef, amount: String(tx.amount), currency: 'XOF', payment_status: 'succeeded', checkout_status: 'complete', client_reference: tx.id, transaction_id: `SIM${randomToken(6)}`, when_completed: new Date().toISOString() },
        }
      : {
          id: `EV_SIM_${randomToken(9)}`,
          type: 'checkout.session.payment_failed',
          data: { id: tx.providerRef, payment_status: 'failed', checkout_status: 'failed', client_reference: tx.id, last_payment_error: { code: 'insufficient-funds', message: 'Solde insuffisant (simulation)' } },
        };

  const raw = JSON.stringify(event);
  const response = await fetch(`http://127.0.0.1:${env.API_PORT}/api/webhooks/simulator`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Wave-Signature': signPayload(env.SIMULATOR_WEBHOOK_SECRET, raw) },
    body: raw,
  });
  res.status(response.ok ? 200 : 502).json({ delivered: response.ok, ...(await response.json().catch(() => ({}))) });
});
