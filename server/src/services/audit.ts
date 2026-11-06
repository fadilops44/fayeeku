import type { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../lib/prisma';

type Db = PrismaClient | Prisma.TransactionClient;

export interface AuditEntry {
  merchantId?: string | null;
  userId?: string | null;
  actor: string;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export const audit = (entry: AuditEntry, db: Db = prisma) => db.auditLog.create({ data: entry });

export const notify = (
  merchantId: string,
  n: { type: string; title: string; message: string },
  db: Db = prisma,
) => db.notification.create({ data: { merchantId, ...n } });
