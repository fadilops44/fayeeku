-- Distingue relance préparée, ouverte dans WhatsApp et envoi déclaré (prélecture R04)
ALTER TYPE "MessageStatus" ADD VALUE 'OPENED';
ALTER TABLE "OutboundMessage" ADD COLUMN "openedAt" TIMESTAMP(3);
ALTER TABLE "Invoice" ADD COLUMN "lastReminderSentAt" TIMESTAMP(3);
