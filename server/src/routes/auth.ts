import { Router, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { isProd } from '../config/env';
import { HttpError } from '../lib/errors';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middlewares/auth';
import { audit } from '../services/audit';
import {
  REFRESH_TTL_DAYS,
  checkPassword,
  hashPassword,
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
} from '../services/auth';

export const authRouter = Router();

const COOKIE = 'fayeeku_refresh';

// Limite les essais de mot de passe : 10 échecs par quart d'heure et par adresse IP
// (les connexions réussies ne sont pas comptées)
const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.', code: 'rate_limited' },
});

const setRefreshCookie = (res: Response, token: string) =>
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/api/auth',
    maxAge: REFRESH_TTL_DAYS * 86_400_000,
  });

const publicUser = (u: { id: string; name: string; email: string; role: string; merchantId: string | null }, businessName?: string) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  merchantId: u.merchantId,
  businessName,
});

const password = z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères').max(128);

const registerSchema = z.object({
  businessName: z.string().trim().min(2, 'Nom de l’entreprise requis').max(120),
  name: z.string().trim().min(2, 'Votre nom est requis').max(120),
  email: z.email('Adresse email invalide').transform((e) => e.toLowerCase()),
  password,
});

authRouter.post('/register', loginLimiter, async (req, res) => {
  const body = registerSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: body.email } })) {
    throw new HttpError(409, 'Un compte existe déjà avec cette adresse email', 'email_taken');
  }
  const user = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      role: 'MERCHANT',
      passwordHash: await hashPassword(body.password),
      merchant: { create: { businessName: body.businessName, email: body.email } },
    },
  });
  await audit({ merchantId: user.merchantId, userId: user.id, actor: user.name, action: 'ACCOUNT_CREATED', entity: 'Merchant', entityId: user.merchantId });
  setRefreshCookie(res, await issueRefreshToken(user.id));
  res.status(201).json({ accessToken: signAccessToken(user), user: publicUser(user, body.businessName) });
});

const loginSchema = z.object({
  email: z.email('Adresse email invalide').transform((e) => e.toLowerCase()),
  password: z.string().min(1, 'Mot de passe requis'),
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email }, include: { merchant: true } });
  // Même message que le compte existe ou non, pour ne pas révéler les adresses inscrites
  if (!user || !(await checkPassword(body.password, user.passwordHash))) {
    throw new HttpError(401, 'Email ou mot de passe incorrect', 'invalid_credentials');
  }
  if (user.merchant?.status === 'SUSPENDED') throw new HttpError(403, 'Ce compte marchand est suspendu. Contactez le support.', 'merchant_suspended');
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ merchantId: user.merchantId, userId: user.id, actor: user.name, action: 'LOGIN', entity: 'User', entityId: user.id });
  setRefreshCookie(res, await issueRefreshToken(user.id));
  res.json({ accessToken: signAccessToken(user), user: publicUser(user, user.merchant?.businessName) });
});

authRouter.post('/refresh', async (req, res) => {
  const token = req.cookies?.[COOKIE];
  const rotated = token ? await rotateRefreshToken(token) : null;
  if (!rotated || rotated.user.merchant?.status === 'SUSPENDED') {
    res.clearCookie(COOKIE, { path: '/api/auth' });
    throw new HttpError(401, 'Session expirée', 'session_expired');
  }
  setRefreshCookie(res, rotated.refreshToken);
  res.json({ accessToken: signAccessToken(rotated.user), user: publicUser(rotated.user, rotated.user.merchant?.businessName) });
});

authRouter.post('/logout', async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) await revokeRefreshToken(token);
  res.clearCookie(COOKIE, { path: '/api/auth' });
  res.status(204).end();
});

authRouter.post('/password', requireAuth, loginLimiter, async (req, res) => {
  const body = z.object({ currentPassword: z.string().min(1, 'Ancien mot de passe requis'), newPassword: password }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
  if (!user || !(await checkPassword(body.currentPassword, user.passwordHash))) {
    throw new HttpError(400, 'Ancien mot de passe incorrect', 'invalid_credentials');
  }
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword) } });
  // Déconnecte les autres appareils ; la session courante reçoit un nouveau jeton
  await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  setRefreshCookie(res, await issueRefreshToken(user.id));
  await audit({ merchantId: user.merchantId, userId: user.id, actor: user.name, action: 'PASSWORD_CHANGED', entity: 'User', entityId: user.id });
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.sub }, include: { merchant: true } });
  if (!user) throw new HttpError(401, 'Compte introuvable', 'unauthenticated');
  res.json({ user: publicUser(user, user.merchant?.businessName) });
});
