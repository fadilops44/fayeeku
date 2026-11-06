import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { HttpError, forbidden } from '../lib/errors';
import { type AccessClaims, verifyAccessToken } from '../services/auth';

declare global {
  namespace Express {
    interface Request {
      user?: AccessClaims;
    }
  }
}

// Vérifie le jeton « Authorization: Bearer … » et attache l'utilisateur à la requête
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new HttpError(401, 'Connexion requise', 'unauthenticated'));
  try {
    req.user = verifyAccessToken(header.slice(7));
    next();
  } catch {
    next(new HttpError(401, 'Session expirée', 'token_expired'));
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
