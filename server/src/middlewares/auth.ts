import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { HttpError, forbidden } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { type AccessClaims, verifyAccessToken } from '../services/auth';

declare global {
  namespace Express {
    interface Request {
      user?: AccessClaims;
    }
  }
}

// Vérifie le jeton « Authorization: Bearer … » et attache l'utilisateur à la requête.
// Le compte est relu en base : un utilisateur supprimé ou un marchand suspendu perd l'accès
// tout de suite, sans attendre l'expiration du jeton (15 min).
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new HttpError(401, 'Connexion requise', 'unauthenticated'));
  let claims: AccessClaims;
  try {
    claims = verifyAccessToken(header.slice(7));
  } catch {
    return next(new HttpError(401, 'Session expirée', 'token_expired'));
  }
  try {
    const user = await prisma.user.findUnique({ where: { id: claims.sub }, select: { merchant: { select: { status: true } } } });
    if (!user || user.merchant?.status === 'SUSPENDED') return next(new HttpError(401, 'Session révoquée', 'session_revoked'));
    req.user = claims;
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole = (role: Role) => (req: Request, _res: Response, next: NextFunction) =>
  req.user?.role === role ? next() : next(forbidden());

// Identifiant du marchand de l'utilisateur connecté : toutes les requêtes marchand sont filtrées par lui,
// un marchand ne peut donc jamais lire ou modifier les données d'un autre.
export function merchantIdOf(req: Request): string {
  const id = req.user?.merchantId;
  if (!id) throw forbidden('Réservé aux comptes marchands');
  return id;
}
