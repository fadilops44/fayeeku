import { env } from './config/env';
import { createApp } from './app';
import { startScheduler } from './jobs/queue';
import { prisma } from './lib/prisma';

const app = createApp();
const server = app.listen(env.API_PORT, () => {
  console.log(`[api] Fayeeku écoute sur le port ${env.API_PORT} (${env.NODE_ENV}, paiements : ${env.PAYMENT_MODE})`);
});

const stopScheduler = await startScheduler();

// Arrêt propre : on termine les requêtes en cours avant de fermer la base
async function shutdown(signal: string) {
  console.log(`[api] ${signal} reçu, arrêt en cours…`);
  server.close();
  await stopScheduler?.();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
