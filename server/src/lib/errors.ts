// Erreur métier avec un code HTTP et un message affichable à l'utilisateur
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Ressource') => new HttpError(404, `${what} introuvable`, 'not_found');
export const forbidden = (message = 'Accès refusé') => new HttpError(403, message, 'forbidden');
export const badRequest = (message: string) => new HttpError(400, message, 'bad_request');
