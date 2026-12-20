import { publicName } from '../../src/routes/receipts';
import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from '../../src/lib/crypto';
import { computeSignature, signPayload, verifySignature } from '../../src/payments/signature';
import { normalizePhone, waLink } from '../../src/services/messages';

const SECRET = 'wave_sn_WHS_secret_de_test';
const body = JSON.stringify({ id: 'EV_1', type: 'checkout.session.completed', data: { amount: '5000' } });
const now = new Date('2026-11-06T10:00:00Z');

describe('Signature des notifications de paiement (ENF-SEC-03)', () => {
  it('accepte une signature valide', () => {
    expect(verifySignature(SECRET, signPayload(SECRET, body, now), body, now)).toEqual({ ok: true });
  });

  it('refuse un corps modifié', () => {
    const header = signPayload(SECRET, body, now);
    expect(verifySignature(SECRET, header, body.replace('5000', '1'), now)).toEqual({ ok: false, reason: 'mismatch' });
  });

  it('refuse une signature faite avec un autre secret', () => {
    expect(verifySignature(SECRET, signPayload('autre-secret', body, now), body, now)).toEqual({ ok: false, reason: 'mismatch' });
  });

  it('refuse une notification de plus de 5 minutes (rejeu)', () => {
    const old = new Date(now.getTime() - 6 * 60_000);
    expect(verifySignature(SECRET, signPayload(SECRET, body, old), body, now)).toEqual({ ok: false, reason: 'expired' });
  });

  it('accepte plusieurs v1 pendant un changement de secret', () => {
    const t = Math.floor(now.getTime() / 1000).toString();
    const header = `t=${t},v1=${computeSignature('ancien', t, body)},v1=${computeSignature(SECRET, t, body)}`;
    expect(verifySignature(SECRET, header, body, now)).toEqual({ ok: true });
  });

  it('refuse un en-tête absent ou mal formé', () => {
    expect(verifySignature(SECRET, undefined, body, now)).toEqual({ ok: false, reason: 'missing' });
    expect(verifySignature(SECRET, 'v1=abc', body, now)).toEqual({ ok: false, reason: 'malformed' });
    expect(verifySignature(SECRET, 't=abc,v1=00', body, now)).toEqual({ ok: false, reason: 'malformed' });
  });
});

describe('Chiffrement des clés Wave (ENF-SEC-04)', () => {
  const key = Buffer.alloc(32, 3).toString('base64');

  it('chiffre puis déchiffre', () => {
    const stored = encryptSecret('wave_sn_prod_abc', key);
    expect(stored).not.toContain('wave_sn_prod_abc');
    expect(decryptSecret(stored, key)).toBe('wave_sn_prod_abc');
  });

  it('deux chiffrements du même secret diffèrent (vecteur aléatoire)', () => {
    expect(encryptSecret('x', key)).not.toBe(encryptSecret('x', key));
  });

  it('détecte une donnée altérée', () => {
    const [iv, tag, data] = encryptSecret('wave_sn_prod_abc', key).split('.');
    const altered = [iv, tag, Buffer.from('autre-chose').toString('base64')].join('.');
    expect(() => decryptSecret(altered, key)).toThrow();
    expect(data).toBeTruthy();
  });
});

describe('Liens WhatsApp (EF-07)', () => {
  it('normalise les numéros sénégalais', () => {
    expect(normalizePhone('+221 77 000 01 01')).toBe('221770000101');
    expect(normalizePhone('77 000 01 01')).toBe('221770000101');
    expect(normalizePhone('00221 77 000 01 01')).toBe('221770000101');
  });

  it('encode le message dans le lien', () => {
    expect(waLink('77 000 01 01', 'Bonjour & merci')).toBe('https://wa.me/221770000101?text=Bonjour%20%26%20merci');
  });
});

describe('Nom affiché sur le reçu public et le PDF (R06, EF-15)', () => {
  it('prénom et initiale du dernier nom seulement', () => {
    expect(publicName('Mariama Cissé')).toBe('Mariama C.');
    expect(publicName('Ndèye Fatou  Diop')).toBe('Ndèye D.');
    expect(publicName('Awa')).toBe('Awa');
  });
});
