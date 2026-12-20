// Jeu de données de démonstration — entièrement fictif (noms, numéros, montants).
// Usage : npm run db:seed   (efface puis recrée les données de la base configurée dans .env)
import 'dotenv/config';
import { env } from './config/env';
import { humanReference, randomToken } from './lib/crypto';
import { prisma } from './lib/prisma';
import { periodDate } from './lib/schedule';
import { hashPassword } from './services/auth';

if (env.NODE_ENV === 'production') {
  console.error('Refusé : le jeu de démonstration efface la base, il ne doit pas tourner en production.');
  process.exit(1);
}

const required = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} manquant dans .env`);
  return v;
};

const DAY = 86_400_000;
const at9 = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 9));

// Membres fictifs ; les numéros utilisent le préfixe 77 000 réservé aux exemples
const MEMBERS = [
  ['Awa Ndiaye', '+221 77 000 01 01'],
  ['Moussa Diallo', '+221 77 000 01 02'],
  ['Fatou Sarr', '+221 77 000 01 03'],
  ['Ibrahima Fall', '+221 77 000 01 04'],
  ['Khady Ba', '+221 77 000 01 05'],
  ['Ousmane Sow', '+221 77 000 01 06'],
  ['Mariama Cissé', '+221 77 000 01 07'],
  ['Cheikh Mbaye', '+221 77 000 01 08'],
] as const;

async function main() {
  console.log('Suppression des données existantes…');
  await prisma.$transaction([
    prisma.webhookEvent.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.outboundMessage.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.plan.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.user.deleteMany(),
    prisma.merchant.deleteMany(),
  ]);

  await prisma.user.create({
    data: { email: required('SEED_ADMIN_EMAIL').toLowerCase(), name: 'Administrateur Fayeeku', role: 'ADMIN', passwordHash: await hashPassword(required('SEED_ADMIN_PASSWORD')) },
  });

  const merchant = await prisma.merchant.create({
    data: {
      businessName: 'Sunu Académie (démo)',
      email: required('SEED_DEMO_EMAIL').toLowerCase(),
      phone: '+221 33 000 00 00',
      address: 'Dakar, Sénégal',
      website: 'https://exemple.sn',
      users: { create: { email: required('SEED_DEMO_EMAIL').toLowerCase(), name: 'Aminata Gueye', role: 'MERCHANT', passwordHash: await hashPassword(required('SEED_DEMO_PASSWORD')) } },
    },
  });
  // Second marchand pour montrer la console d'administration avec plusieurs comptes
  await prisma.merchant.create({ data: { businessName: 'Galsen Fitness (démo)', email: 'contact@galsen.test' } });

  const customers = [];
  // SEED_TEST_PHONE (facultatif, dans .env) : un vrai numéro pour essayer les relances WhatsApp
  const testPhone = process.env.SEED_TEST_PHONE?.trim();
  for (const [name, fakePhone] of MEMBERS) {
    const phone = testPhone || fakePhone;
    customers.push(await prisma.customer.create({ data: { merchantId: merchant.id, name, phone, createdAt: new Date(Date.now() - 100 * DAY) } }));
  }

  // Plan mensuel commencé il y a 2 mois et 1 jour : deux mois payés, et une 3e échéance tombée hier.
  // Il autorise le paiement en plusieurs fois (frais de formation).
  const now = new Date();
  const anchor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, now.getUTCDate() - 1, 9));
  const plan = await prisma.plan.create({
    data: { merchantId: merchant.id, title: 'Frais de formation mensuels', amount: 25_000, frequency: 'monthly', channel: 'wave', allowInstallments: true, startDate: anchor },
  });
  // Plan trimestriel dont la première échéance tombe demain (rappels J-2/J-1), payé par Orange Money
  const anchorQ = at9(new Date(now.getTime() + DAY));
  const planQ = await prisma.plan.create({
    data: { merchantId: merchant.id, title: 'Cotisation trimestrielle club', amount: 15_000, frequency: 'quarterly', channel: 'om', startDate: anchorQ },
  });

  let paidCount = 0;
  for (const [i, customer] of customers.entries()) {
    const sub = await prisma.subscription.create({
      data: { planId: plan.id, customerId: customer.id, payToken: randomToken(16), anchorAt: anchor, periodsBilled: 0, nextBillingAt: anchor },
    });
    // Périodes passées : les 3 premières échéances
    let periods = 0;
    for (let n = 0; n < 3; n++) {
      const dueAt = periodDate(anchor, plan, n)!;
      if (dueAt > now) break;
      periods++;
      // Scénarios : la plupart paient, un membre a un retard en cours, un autre est suspendu
      const isLast = n === 2;
      const late = isLast && (i === 5 || i === 6); // échéance d'hier non payée : relances en cours
      const suspended = i === 7 && n >= 1; // impayé le mois dernier malgré les relances
      const failed = suspended && n === 1;
      const partial = late && i === 6; // a déjà versé 10 000 FCFA sur 25 000
      const invoice = await prisma.invoice.create({
        data: {
          reference: humanReference('ECH', dueAt),
          merchantId: merchant.id,
          subscriptionId: sub.id,
          customerId: customer.id,
          amount: plan.amount,
          dueAt,
          status: failed ? 'FAILED' : suspended || late ? 'PENDING' : 'PAID',
          amountPaid: suspended || late ? (partial ? 10_000 : 0) : plan.amount,
          // Relances déjà passées : J-2, J-1, J0 pour un retard d'hier ; toutes pour l'impayé
          reminderStep: late ? 3 : failed ? 6 : 0,
          lastReminderAt: late ? dueAt : failed ? new Date(dueAt.getTime() + 2 * DAY) : null,
          // L'impayé : dernière relance déclarée envoyée par le gérant (condition de la suspension)
          lastReminderSentAt: failed ? new Date(dueAt.getTime() + 2 * DAY + 3600_000) : null,
          // Paiement le jour même ou la veille, à une heure variable
          paidAt: suspended || late ? null : new Date(dueAt.getTime() - (i % 2) * DAY + 3600_000 * (i % 9)),
        },
      });
      if (invoice.status === 'PAID') {
        // Un membre règle en espèces au secrétariat ; les autres par Wave ou Orange Money
        const cash = i === 2;
        const channel = cash ? 'cash' : i % 4 === 3 ? 'om' : 'wave';
        await prisma.transaction.create({
          data: {
            reference: humanReference(cash ? 'CASH' : 'PAY', invoice.paidAt!),
            merchantId: merchant.id,
            invoiceId: invoice.id,
            amount: invoice.amount,
            channel,
            provider: cash ? 'manual' : 'simulator',
            providerRef: cash ? null : `sim-seed-${randomToken(6)}`,
            recordedBy: cash ? 'Aminata Gueye' : null,
            status: 'SUCCESS',
            idempotencyKey: `${invoice.id}:1`,
            receiptToken: randomToken(16),
            completedAt: invoice.paidAt,
            createdAt: invoice.paidAt!,
          },
        });
        paidCount++;
      }
      if (partial) {
        const at = new Date(dueAt.getTime() - DAY);
        await prisma.transaction.create({
          data: {
            reference: humanReference('PAY', at),
            merchantId: merchant.id,
            invoiceId: invoice.id,
            amount: 10_000,
            channel: 'wave',
            provider: 'simulator',
            providerRef: `sim-seed-${randomToken(6)}`,
            status: 'SUCCESS',
            idempotencyKey: `${invoice.id}:1`,
            receiptToken: randomToken(16),
            completedAt: at,
            createdAt: at,
          },
        });
      }
    }
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { periodsBilled: periods, nextBillingAt: periodDate(anchor, plan, periods), status: i === 7 ? 'SUSPENDED' : 'ACTIVE' },
    });
  }

  for (const customer of customers.slice(0, 4)) {
    await prisma.subscription.create({
      data: { planId: planQ.id, customerId: customer.id, payToken: randomToken(16), anchorAt: anchorQ, nextBillingAt: anchorQ },
    });
  }

  await prisma.notification.create({
    data: { merchantId: merchant.id, type: 'system', title: 'Bienvenue sur Fayeeku', message: 'Compte de démonstration : toutes les données sont fictives.' },
  });
  await prisma.auditLog.create({ data: { merchantId: merchant.id, actor: 'SYSTEM', action: 'DEMO_SEEDED', entity: 'Merchant', entityId: merchant.id, metadata: { members: customers.length, paidInvoices: paidCount } } });

  console.log(`Démo prête : ${customers.length} membres, 2 plans, ${paidCount} échéances payées.`);
  console.log(`Comptes : admin ${process.env.SEED_ADMIN_EMAIL} — marchand ${process.env.SEED_DEMO_EMAIL} (mots de passe dans .env)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
