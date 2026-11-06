import express, { Router, type Request, type Response } from 'express';
import type { PaymentProviderKind } from '@prisma/client';
import { env } from '../config/env';
import { decryptSecret } from '../lib/crypto';
import { prisma } from '../lib/prisma';
import { parseWaveEvent } from '../payments/provider';
import { SIGNATURE_HEADER, verifySignature } from '../payments/signature';
import { audit } from '../services/audit';
import { applyPaymentEvent } from '../services/payments';

// Notifications de paiement envoyées par les fournisseurs.
// Le corps est lu brut : la signature porte sur les octets exacts reçus, avant toute analyse JSON.
export const webhookRouter = Router();
webhookRouter.use(express.raw({ type: '*/*', limit: '100kb' }));

async function handle(req: Request, res: Response, provider: PaymentProviderKind, secret: string | null) {
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  const check = secret ? verifySignature(secret, req.header(SIGNATURE_HEADER), raw) : { ok: false as const, reason: 'missing' as const };
  if ('reason' in check) {
    console.warn(`[webhook:${provider}] signature refusée (${check.reason}) depuis ${req.ip}`);
    await audit({ actor: 'WEBHOOK', action: 'WEBHOOK_REJECTED', entity: 'Webhook', metadata: { provider, reason: check.reason, ip: req.ip ?? null } });
    return res.status(401).json({ error: 'Signature invalide' });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return res.status(400).json({ error: 'JSON invalide' });
  }
  const result = await applyPaymentEvent(provider, parseWaveEvent(body));
  // 200 aussi pour un doublon ou un événement ignoré : le fournisseur ne doit pas le renvoyer
  res.json({ received: true, result });
}

// Wave : un secret par marchand (chacun enregistre l'URL de notification dans son portail Wave)
webhookRouter.post('/wave/:merchantId', async (req, res) => {
  const merchant = await prisma.merchant.findUnique({ where: { id: req.params.merchantId } });
  const secret = merchant?.waveWebhookSecretEnc ? decryptSecret(merchant.waveWebhookSecretEnc, env.APP_ENCRYPTION_KEY) : null;
  await handle(req, res, 'wave', secret);
});

webhookRouter.post('/simulator', (req, res) => handle(req, res, 'simulator', env.SIMULATOR_WEBHOOK_SECRET));
