import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Role, User } from '@prisma/client';
import { env } from '../config/env';
import { randomToken, sha256 } from '../lib/crypto';
import { prisma } from '../lib/prisma';

// Authentification :
//  - jeton d'accès JWT de 15 minutes, gardé en mémoire par l'interface (jamais dans localStorage) ;
//  - jeton de renouvellement aléatoire de 7 jours, dans un cookie httpOnly inaccessible au JavaScript,
//    stocké en base sous forme d'empreinte et remplacé à chaque utilisation (rotation).

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_DAYS = 7;
const BCRYPT_ROUNDS = 12;

export interface AccessClaims {
  sub: string;
  role: Role;
  merchantId: string | null;
  name: string;
}

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

export function signAccessToken(user: Pick<User, 'id' | 'role' | 'merchantId' | 'name'>): string {
  const claims: AccessClaims = { sub: user.id, role: user.role, merchantId: user.merchantId, name: user.name };
  return jwt.sign(claims, env.JWT_SECRET, { expiresIn: ACCESS_TTL_SECONDS, algorithm: 'HS256' });
}

export function verifyAccessToken(token: string): AccessClaims {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as unknown as AccessClaims;
}

export async function issueRefreshToken(userId: string): Promise<string> {
  const token = randomToken(32);
  await prisma.refreshToken.create({
    data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 86_400_000) },
  });
  return token;
}

// Renvoie l'utilisateur et un nouveau jeton si l'ancien est valide ; l'ancien est révoqué.
export async function rotateRefreshToken(token: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: { include: { merchant: true } } } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    // Réutilisation d'un jeton déjà révoqué : signe probable de vol, on coupe toutes les sessions
    if (stored?.revokedAt) await prisma.refreshToken.updateMany({ where: { userId: stored.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    return null;
  }
  // Révocation conditionnelle : si deux renouvellements arrivent en même temps avec le même jeton,
  // un seul obtient une nouvelle session (l'autre reçoit 401 et devra se reconnecter)
  const revoked = await prisma.refreshToken.updateMany({ where: { id: stored.id, revokedAt: null }, data: { revokedAt: new Date() } });
  if (revoked.count === 0) return null;
  return { user: stored.user, refreshToken: await issueRefreshToken(stored.userId) };
}

export const revokeRefreshToken = (token: string) =>
  prisma.refreshToken.updateMany({ where: { tokenHash: sha256(token), revokedAt: null }, data: { revokedAt: new Date() } });
