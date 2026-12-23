import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { isProd } from './config/env';
import { prisma } from './lib/prisma';
import { errorHandler } from './middlewares/error';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { insightsRouter } from './routes/insights';
import { merchantRouter } from './routes/merchant';
import { payRouter } from './routes/pay';
import { receiptsRouter } from './routes/receipts';
import { simulatorRouter } from './routes/simulator';
import { webhookRouter } from './routes/webhooks';

// Construit l'application Express sans la démarrer (réutilisée par les tests)
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Derrière un proxy (Nginx, Docker), pour que req.ip soit l'adresse réelle du client
  app.set('trust proxy', 1);
  app.use(
    helmet({
      // L'interface charge Tailwind et des polices depuis des CDN : politique adaptée en conséquence
      contentSecurityPolicy: {
        directives: {
          'script-src': ["'self'", "'unsafe-inline'", 'https://cdn.tailwindcss.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
          'img-src': ["'self'", 'data:'],
          'connect-src': ["'self'"],
        },
      },
    }),
  );

  // Les notifications de paiement doivent être lues brutes : montées avant le lecteur JSON
  app.use('/api/webhooks', webhookRouter);

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Version = identifiant du commit, fixé à la construction de l'image (APP_VERSION) : permet de vérifier
  // après un déploiement que c'est bien la nouvelle version qui répond.
  const version = process.env.APP_VERSION || 'dev';
  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'ok', version, time: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'degraded', database: 'unreachable' });
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/merchant', merchantRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/pay', payRouter);
  app.use('/api/receipts', receiptsRouter);
  app.use('/api/simulator', simulatorRouter);
  app.use('/api/insights', insightsRouter);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Route inconnue', code: 'not_found' }));

  // En production, le même serveur distribue l'interface construite par Vite (dossier dist)
  const dist = path.resolve(process.cwd(), 'dist');
  if (isProd && fs.existsSync(dist)) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
