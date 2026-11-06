import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors';

// Toutes les erreurs aboutissent ici : réponse JSON { error, code, details? } en français.
// Les erreurs inattendues sont journalisées, et le détail technique n'est jamais renvoyé au client.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Données invalides',
      code: 'validation',
      details: err.issues.map((i) => ({ champ: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
  console.error(`[erreur] ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: 'Erreur interne, veuillez réessayer', code: 'internal' });
}
