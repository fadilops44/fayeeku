
import express, { Request, Response } from 'express';
import crypto from 'crypto';

// Fix: Declare prisma as any to resolve "Cannot find name 'prisma'" errors.
// In a full implementation, this instance would typically be imported from a database configuration file.
declare const prisma: any;

const router = express.Router();

/**
 * Exemple d'implémentation sécurisée d'un Webhook Fintech
 * 1. Vérification de la signature
 * 2. Gestion de l'idempotence
 * 3. Logging extensif
 */
router.post('/webhooks/wave', async (req: Request, res: Response) => {
  const signature = req.headers['x-wave-signature'] as string;
  const payload = JSON.stringify(req.body);
  const secret = process.env.WAVE_WEBHOOK_SECRET!;

  // 1. Validation de la signature (HmacSHA256)
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  if (signature !== expectedSignature) {
    console.error(`[SECURITY] Invalid signature attempt from IP ${req.ip}`);
    return res.status(401).send('Unauthorized signature');
  }

  const { id: providerRef, status, metadata } = req.body;
  const idempotencyKey = req.headers['idempotency-key'] as string;

  try {
    // 2. Vérification idempotence (ne pas traiter deux fois le même événement)
    // Fix: Using the declared prisma instance to handle database lookups.
    const existingTransaction = await prisma.transaction.findUnique({
      where: { idempotencyKey }
    });

    if (existingTransaction && existingTransaction.status !== 'PENDING') {
      return res.status(200).json({ status: 'already_processed' });
    }

    // 3. Mise à jour atomique du statut
    // Fix: Using the declared prisma instance for database transactions and audit logging.
    await prisma.$transaction([
      prisma.transaction.update({
        where: { idempotencyKey },
        data: { 
          status: status === 'succeeded' ? 'SUCCESS' : 'FAILED',
          providerRef 
        }
      }),
      prisma.auditLog.create({
        data: {
          action: 'WEBHOOK_RECEIVED',
          entity: 'Transaction',
          entityId: providerRef,
          userId: 'SYSTEM',
          metadata: req.body
        }
      })
    ]);

    res.status(200).send('OK');
  } catch (error) {
    console.error('[WEBHOOK ERROR]', error);
    res.status(500).send('Internal Processing Error');
  }
});

export default router;
