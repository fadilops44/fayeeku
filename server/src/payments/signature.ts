import crypto from 'node:crypto';

// Signature des notifications (webhooks) selon le schéma documenté par Wave :
//   en-tête  Wave-Signature: t=<horodatage unix>,v1=<hmac>[,v1=<hmac>…]
//   hmac     HMAC-SHA256(secret, horodatage + corps brut), en hexadécimal
// https://docs.wave.com/webhook — le simulateur de Fayeeku signe exactement de la même façon.

export const SIGNATURE_HEADER = 'wave-signature';
export const MAX_AGE_SECONDS = 5 * 60;

export function computeSignature(secret: string, timestamp: string, rawBody: string): string {
  return crypto.createHmac('sha256', secret).update(timestamp + rawBody).digest('hex');
}

export function signPayload(secret: string, rawBody: string, now = new Date()): string {
  const t = Math.floor(now.getTime() / 1000).toString();
  return `t=${t},v1=${computeSignature(secret, t, rawBody)}`;
}

export type SignatureCheck = { ok: true } | { ok: false; reason: 'missing' | 'malformed' | 'expired' | 'mismatch' };

export function verifySignature(secret: string, header: string | undefined, rawBody: string, now = new Date()): SignatureCheck {
  if (!header) return { ok: false, reason: 'missing' };
  const parts = header.split(',').map((p) => p.trim().split('='));
  const timestamp = parts.find(([k]) => k === 't')?.[1];
  const signatures = parts.filter(([k, v]) => k === 'v1' && v).map(([, v]) => v);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return { ok: false, reason: 'malformed' };

  // Rejette les notifications trop anciennes (rejeu)
  const age = Math.abs(now.getTime() / 1000 - Number(timestamp));
  if (age > MAX_AGE_SECONDS) return { ok: false, reason: 'expired' };

  const expected = Buffer.from(computeSignature(secret, timestamp, rawBody), 'hex');
  // Comparaison à temps constant ; plusieurs v1 possibles pendant un changement de secret
  const match = signatures.some((sig) => {
    const given = Buffer.from(sig, 'hex');
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
  });
  return match ? { ok: true } : { ok: false, reason: 'mismatch' };
}
