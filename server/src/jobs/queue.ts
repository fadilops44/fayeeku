import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env';
import { runBillingCycle } from '../services/billing';

// File de tâches BullMQ (stockée dans Redis) : le cycle de facturation tourne au début de chaque heure.
// Redis garantit qu'une seule exécution a lieu même si plusieurs instances du serveur tournent,
// et une exécution en échec est retentée automatiquement.

const QUEUE = 'fayeeku-billing';

export async function startScheduler() {
  if (!env.REDIS_URL) {
    console.warn('[tâches] REDIS_URL absent : cycle automatique désactivé (déclenchement manuel par l’admin seulement)');
    return null;
  }
  const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });
  const queue = new Queue(QUEUE, { connection });
  await queue.upsertJobScheduler(
    'cycle-horaire',
    { pattern: '0 * * * *' },
    { name: 'billing-cycle', opts: { attempts: 3, backoff: { type: 'exponential', delay: 60_000 }, removeOnComplete: 100, removeOnFail: 500 } },
  );

  const worker = new Worker(
    QUEUE,
    async () => {
      const report = await runBillingCycle(new Date());
      console.log('[tâches] cycle de facturation', JSON.stringify(report));
      return report;
    },
    { connection, concurrency: 1 },
  );
  worker.on('failed', (job, err) => console.error(`[tâches] échec du cycle (tentative ${job?.attemptsMade})`, err));
  console.log('[tâches] cycle de facturation planifié toutes les heures');

  return async () => {
    await worker.close();
    await queue.close();
    connection.disconnect();
  };
}
