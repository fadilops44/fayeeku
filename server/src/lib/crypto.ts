import crypto from 'node:crypto';

// Chiffrement symétrique AES-256-GCM des secrets stockés en base (clés Wave des marchands).
// Format stocké : iv.tag.données, chaque partie en base64.
export function encryptSecret(plain: string, keyB64: string): string {
  const key = Buffer.from(keyB64, 'base64');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}

export function decryptSecret(stored: string, keyB64: string): string {
  const [iv, tag, data] = stored.split('.').map((p) => Buffer.from(p, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(keyB64, 'base64'), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

// Jeton aléatoire non devinable (128 bits par défaut), utilisable dans une URL
export const randomToken = (bytes = 16) => crypto.randomBytes(bytes).toString('base64url');

// Référence lisible : préfixe + date + suffixe aléatoire, ex. ECH-20261106-7KQ2
export function humanReference(prefix: string, date = new Date()): string {
  const day = date.toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${day}-${suffix}`;
}
