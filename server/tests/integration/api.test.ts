import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { signPayload } from '../../src/payments/signature';
import { runBillingCycle } from '../../src/services/billing';

const app = createApp();
const SIM_SECRET = process.env.SIMULATOR_WEBHOOK_SECRET!;

// Vide toutes les tables de la base de test (le garde-fou de test-db.ts impose une base *_test)
async function resetDatabase() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} CASCADE`);
}

async function registerMerchant(businessName: string, email: string) {
  const res = await request(app).post('/api/auth/register').send({ businessName, name: 'Gérant Test', email, password: 'MotDePasse-123' });
  expect(res.status).toBe(201);
  return { token: res.body.accessToken as string, cookie: res.headers['set-cookie'] as unknown as string[] };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

// Crée un membre et un plan démarrant aujourd'hui, renvoie le jeton du lien de paiement
async function memberWithPlan(token: string, amount = 5000, allowInstallments = false) {
  const member = await request(app).post('/api/merchant/customers').set(auth(token)).send({ name: 'Awa Test', phone: '+221 77 000 00 01' });
  expect(member.status).toBe(201);
  const plan = await request(app)
    .post('/api/merchant/plans')
    .set(auth(token))
    .send({ title: 'Cotisation', amount, frequency: 'monthly', channel: 'wave', allowInstallments, customerIds: [member.body.id] });
  expect(plan.status).toBe(201);
  return { customerId: member.body.id as string, planId: plan.body.plan.id as string, payToken: plan.body.links[0].link.split('/pay/')[1] as string };
}

function signedWebhook(event: object, secret = SIM_SECRET) {
  const raw = JSON.stringify(event);
  return request(app).post('/api/webhooks/simulator').set('Content-Type', 'application/json').set('Wave-Signature', signPayload(secret, raw)).send(raw);
}

const completedEvent = (txId: string, amount: number, eventId = `EV_${Math.random().toString(36).slice(2)}`) => ({
  id: eventId,
  type: 'checkout.session.completed',
  data: { id: 'sim-x', amount: String(amount), currency: 'XOF', payment_status: 'succeeded', checkout_status: 'complete', client_reference: txId },
});

// Le gérant ouvre la dernière relance de retard dans WhatsApp puis déclare l'avoir envoyée (R04).
// Les cycles des tests tournent à des dates simulées : `at` place la déclaration à cette date
// (l'horloge réelle de la route est remplacée après coup, comme si le gérant avait confirmé à ce moment).
async function declareLastReminderSent(token: string, at?: Date) {
  const msg = await prisma.outboundMessage.findFirstOrThrow({ where: { kind: { startsWith: 'RELANCE' } }, orderBy: { createdAt: 'desc' } });
  expect((await request(app).post(`/api/merchant/messages/${msg.id}/opened`).set(auth(token))).status).toBe(204);
  expect((await request(app).post(`/api/merchant/messages/${msg.id}/sent`).set(auth(token))).status).toBe(204);
  const declared = await prisma.invoice.findUniqueOrThrow({ where: { id: msg.invoiceId! } });
  expect(declared.lastReminderSentAt).not.toBeNull();
  if (!at) return declared.lastReminderSentAt!;
  await prisma.outboundMessage.update({ where: { id: msg.id }, data: { sentAt: at } });
  await prisma.invoice.update({ where: { id: declared.id }, data: { lastReminderSentAt: at } });
  return at;
}

// Prépare toutes les relances de la première échéance, déclare l'envoi de la dernière, puis
// exécute le cycle au premier instant où la suspension est permise (J+3 et 24 h après l'envoi)
async function suspendFirstInvoice(token: string) {
  const invoice = await prisma.invoice.findFirstOrThrow({ orderBy: { dueAt: 'asc' } });
  await runBillingCycle(new Date(invoice.dueAt.getTime() + 49 * 3_600_000));
  const sentAt = await declareLastReminderSent(token, new Date(invoice.dueAt.getTime() + 50 * 3_600_000));
  const when = Math.max(invoice.dueAt.getTime() + 74 * 3_600_000, sentAt.getTime() + 25 * 3_600_000);
  const report = await runBillingCycle(new Date(when));
  return { invoice, report, when };
}

beforeAll(resetDatabase);
beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('Santé et version (exploitation)', () => {
  it('/api/health indique l\'état de la base et la version déployée', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'ok' });
    expect(typeof res.body.version).toBe('string');
  });
});

describe('Authentification (EF-01, ENF-SEC-01)', () => {
  it('inscription, connexion, renouvellement avec rotation, déconnexion', async () => {
    const { cookie } = await registerMerchant('École Test', 'gerant@test.sn');

    const bad = await request(app).post('/api/auth/login').send({ email: 'gerant@test.sn', password: 'faux' });
    expect(bad.status).toBe(401);
    expect(bad.body.error).toBe('Email ou mot de passe incorrect');

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).toBe(200);
    // L'ancien jeton de renouvellement est révoqué : le réutiliser coupe toutes les sessions
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(replay.status).toBe(401);
    const newCookie = refreshed.headers['set-cookie'] as unknown as string[];
    expect((await request(app).post('/api/auth/refresh').set('Cookie', newCookie)).status).toBe(401);
  });

  it('refuse un email déjà utilisé et un mot de passe trop court', async () => {
    await registerMerchant('Marchand A', 'a@test.sn');
    const dup = await request(app).post('/api/auth/register').send({ businessName: 'Marchand B', name: 'Gérant B', email: 'A@test.sn', password: 'MotDePasse-123' });
    expect(dup.status).toBe(409);
    const short = await request(app).post('/api/auth/register').send({ businessName: 'Marchand C', name: 'Gérant C', email: 'c@test.sn', password: 'court' });
    expect(short.status).toBe(400);
    expect(short.body.details[0].champ).toBe('password');
  });

  it('mot de passe stocké haché', async () => {
    await registerMerchant('Marchand A', 'a@test.sn');
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'a@test.sn' } });
    expect(user.passwordHash).not.toContain('MotDePasse');
    expect(user.passwordHash.startsWith('$2')).toBe(true);
  });
});

describe('Cloisonnement des marchands (ENF-SEC-02)', () => {
  it('un marchand ne peut ni lire ni modifier les données d’un autre', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const b = await registerMerchant('Marchand B', 'b@test.sn');
    const { customerId, planId } = await memberWithPlan(a.token);

    const overviewB = await request(app).get('/api/merchant/overview').set(auth(b.token));
    expect(overviewB.body.members).toHaveLength(0);
    expect((await request(app).patch(`/api/merchant/customers/${customerId}`).set(auth(b.token)).send({ name: 'Piratage' })).status).toBe(404);
    expect((await request(app).get(`/api/merchant/plans/${planId}/links`).set(auth(b.token))).status).toBe(404);
    // Inscrire à son plan un membre d'un autre marchand est refusé
    const steal = await request(app).post('/api/merchant/plans').set(auth(b.token)).send({ title: 'X', amount: 1000, frequency: 'monthly', channel: 'wave', customerIds: [customerId] });
    expect(steal.status).toBe(400);
  });

  it('routes protégées : sans jeton 401, marchand sur route admin 403', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    expect((await request(app).get('/api/merchant/overview')).status).toBe(401);
    expect((await request(app).get('/api/admin/overview').set(auth(a.token))).status).toBe(403);
  });
});

describe('Paiement de bout en bout (EF-04, EF-05, EF-06)', () => {
  it('lien public → session → notification signée → échéance payée', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 7500);

    const page = await request(app).get(`/api/pay/${payToken}`);
    expect(page.status).toBe(200);
    expect(page.body.invoice.amount).toBe(7500);
    expect(JSON.stringify(page.body)).not.toContain('77 000'); // pas de téléphone sur la page publique

    const checkout = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    expect(checkout.status).toBe(200);
    expect(checkout.body.simulated).toBe(true);

    const hook = await signedWebhook(completedEvent(checkout.body.transactionId, 7500));
    expect(hook.body.result).toBe('applied');

    const tx = await prisma.transaction.findUniqueOrThrow({ where: { id: checkout.body.transactionId }, include: { invoice: true } });
    expect(tx.status).toBe('SUCCESS');
    expect(tx.invoice.status).toBe('PAID');
    expect((await request(app).get(`/api/pay/${payToken}`)).body.invoice).toBeNull();
    expect(await prisma.outboundMessage.count({ where: { kind: 'RECU' } })).toBe(1);
  });

  it('une notification rejouée n’est appliquée qu’une fois (idempotence)', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const { body } = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    const event = completedEvent(body.transactionId, 5000, 'EV_UNIQUE');
    expect((await signedWebhook(event)).body.result).toBe('applied');
    expect((await signedWebhook(event)).body.result).toBe('duplicate');
    expect(await prisma.notification.count({ where: { type: 'payment_success' } })).toBe(1);
  });

  it('refuse une signature invalide, un montant différent ou un autre fournisseur', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const { body } = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });

    expect((await signedWebhook(completedEvent(body.transactionId, 5000), 'mauvais-secret')).status).toBe(401);
    expect((await signedWebhook(completedEvent(body.transactionId, 1))).body.result).toBe('amount_mismatch');

    // Une transaction Wave réelle ne peut pas être validée par une notification du simulateur
    await prisma.transaction.update({ where: { id: body.transactionId }, data: { provider: 'wave' } });
    expect((await signedWebhook(completedEvent(body.transactionId, 5000))).body.result).toBe('provider_mismatch');
    expect((await prisma.transaction.findUniqueOrThrow({ where: { id: body.transactionId } })).status).toBe('PENDING');
  });

  it('deux clics sur « Payer » réutilisent la même session', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const first = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    const second = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    expect(second.body.transactionId).toBe(first.body.transactionId);
  });
});

describe('Cycle de facturation (EF-07, EF-08)', () => {
  it('relances puis suspension, et réactivation après paiement', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    const at = (h: number) => new Date(invoice.dueAt.getTime() + h * 3_600_000);

    const r1 = await runBillingCycle(at(1));
    expect(r1.remindersPrepared).toBe(1);
    expect(await runBillingCycle(at(1))).toMatchObject({ remindersPrepared: 0, invoicesCreated: 0 }); // idempotent
    await runBillingCycle(at(49)); // dernière relance préparée
    expect((await runBillingCycle(at(60))).subscriptionsSuspended).toBe(0); // moins de 24 h après
    // R04 : relances préparées mais jamais déclarées envoyées → aucune suspension, même bien plus tard
    expect((await runBillingCycle(at(74))).subscriptionsSuspended).toBe(0);
    expect((await runBillingCycle(at(500))).subscriptionsSuspended).toBe(0);
    // Envoi déclaré à J+20 (simulé) : 23 h plus tard toujours pas, 25 h plus tard suspension
    await declareLastReminderSent(a.token, at(480));
    expect((await runBillingCycle(at(503))).subscriptionsSuspended).toBe(0);
    expect((await runBillingCycle(at(505))).subscriptionsSuspended).toBe(1);
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('SUSPENDED');

    const { body } = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'om' });
    await signedWebhook(completedEvent(body.transactionId, 5000));
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
  });

  it('un plan mis en pause ne facture pas les périodes de la pause', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { planId } = await memberWithPlan(a.token);
    await request(app).post(`/api/merchant/plans/${planId}/toggle`).set(auth(a.token));
    // Simule une pause de 3 mois : la prochaine échéance est restée dans le passé
    await prisma.subscription.updateMany({ data: { nextBillingAt: new Date(Date.now() - 90 * 86_400_000) } });
    await request(app).post(`/api/merchant/plans/${planId}/toggle`).set(auth(a.token));
    const sub = await prisma.subscription.findFirstOrThrow();
    expect(sub.status).toBe('ACTIVE');
    expect(sub.nextBillingAt!.getTime()).toBeGreaterThan(Date.now() - 86_400_000);
  });
});

describe('Membres et paramètres (EF-02, EF-12, ENF-SEC-04)', () => {
  it('import groupé de membres, avec rejet d’un fichier invalide', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const ok = await request(app).post('/api/merchant/customers/bulk').set(auth(a.token))
      .send({ customers: [{ name: 'Awa Diop', phone: '77 000 00 01' }, { name: 'Moussa Sy', phone: '+221 77 000 00 02', email: 'm@test.sn' }] });
    expect(ok.status).toBe(201);
    expect(ok.body.imported).toBe(2);
    const bad = await request(app).post('/api/merchant/customers/bulk').set(auth(a.token))
      .send({ customers: [{ name: 'Sans numéro', phone: '12' }] });
    expect(bad.status).toBe(400);
    expect(await prisma.customer.count()).toBe(2); // rien d'importé en cas d'erreur
  });

  it('les clés Wave sont stockées chiffrées et jamais renvoyées', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const res = await request(app).patch('/api/merchant/settings').set(auth(a.token))
      .send({ waveApiKey: 'wave_sn_prod_CLE_SECRETE', waveWebhookSecret: 'wave_sn_WHS_SECRET' });
    expect(res.status).toBe(204);
    const m = await prisma.merchant.findFirstOrThrow();
    expect(m.waveApiKeyEnc).toBeTruthy();
    expect(m.waveApiKeyEnc).not.toContain('CLE_SECRETE');
    const overview = await request(app).get('/api/merchant/overview').set(auth(a.token));
    expect(JSON.stringify(overview.body)).not.toContain('SECRET');
    expect(overview.body.payment.waveConfigured).toBe(true);
  });

  it('changement de mot de passe : ancien mot de passe exigé, puis seul le nouveau fonctionne', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const wrong = await request(app).post('/api/auth/password').set(auth(a.token)).send({ currentPassword: 'faux', newPassword: 'Nouveau-Mdp-2026' });
    expect(wrong.status).toBe(400);
    const ok = await request(app).post('/api/auth/password').set(auth(a.token)).send({ currentPassword: 'MotDePasse-123', newPassword: 'Nouveau-Mdp-2026' });
    expect(ok.status).toBe(204);
    expect((await request(app).post('/api/auth/login').send({ email: 'a@test.sn', password: 'MotDePasse-123' })).status).toBe(401);
    expect((await request(app).post('/api/auth/login').send({ email: 'a@test.sn', password: 'Nouveau-Mdp-2026' })).status).toBe(200);
  });
});

// Placé en dernier : le compteur de tentatives est partagé par toute l'application de test
describe('Paiement en espèces (EF-14)', () => {
  it('versement partiel puis solde : échéance payée, reçus préparés, montant au-delà du reste refusé', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token, 10_000);
    const invoice = await prisma.invoice.findFirstOrThrow();

    const tooMuch = await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 10_001 });
    expect(tooMuch.status).toBe(400);

    const first = await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 4000, note: 'guichet' });
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ remaining: 6000, fullyPaid: false });
    expect(first.body.receiptMessage.waLink).toContain('wa.me/221770000001');
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).status).toBe('PENDING');

    const second = await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 6000 });
    expect(second.body).toMatchObject({ remaining: 0, fullyPaid: true });
    const paid = await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id }, include: { transactions: true } });
    expect(paid).toMatchObject({ status: 'PAID', amountPaid: 10_000 });
    expect(paid.transactions.every((t) => t.provider === 'manual' && t.channel === 'cash' && t.recordedBy === 'Gérant Test')).toBe(true);
    expect(await prisma.outboundMessage.count({ where: { kind: 'RECU' } })).toBe(2);
    expect(await prisma.auditLog.count({ where: { action: 'CASH_PAYMENT_RECORDED' } })).toBe(2);

    // Échéance soldée : plus rien à encaisser
    expect((await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 1 })).status).toBe(404);
  });

  it('un marchand ne peut pas encaisser l’échéance d’un autre', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const b = await registerMerchant('Marchand B', 'b@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    expect((await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(b.token)).send({ amount: 5000 })).status).toBe(404);
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).amountPaid).toBe(0);
  });

  it('le paiement en espèces de l’impayé réactive une inscription suspendue', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const { invoice } = await suspendFirstInvoice(a.token);
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('SUSPENDED');
    await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 5000 });
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
  });
});

describe('Reçus vérifiables (EF-15)', () => {
  it('chaque paiement réussi a un reçu public, en PDF, sans téléphone ; un faux jeton est refusé', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 7500);
    const checkout = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    await signedWebhook(completedEvent(checkout.body.transactionId, 7500));

    const poll = await request(app).get(`/api/pay/${payToken}/transactions/${checkout.body.transactionId}`);
    expect(poll.body.receiptToken).toMatch(/^[\w-]{22}$/);

    const receipt = await request(app).get(`/api/receipts/${poll.body.receiptToken}`);
    expect(receipt.status).toBe(200);
    expect(receipt.body).toMatchObject({ amount: 7500, channelLabel: 'Wave', simulated: true, customerName: 'Awa T.', remainingAfter: 0 });
    expect(JSON.stringify(receipt.body)).not.toContain('77 000');

    const pdf = await request(app)
      .get(`/api/receipts/${poll.body.receiptToken}/pdf`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toBe('application/pdf');
    expect((pdf.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');

    // Le message WhatsApp de reçu contient le lien vérifiable
    const message = await prisma.outboundMessage.findFirstOrThrow({ where: { kind: 'RECU' } });
    expect(message.body).toContain(`/recu/${poll.body.receiptToken}`);

    expect((await request(app).get('/api/receipts/jeton-invente-0000000')).status).toBe(404);
  });

  it('une tentative en attente n’a pas de reçu', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const checkout = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    expect((await prisma.transaction.findUniqueOrThrow({ where: { id: checkout.body.transactionId } })).receiptToken).toBeNull();
  });
});

describe('Paiement en plusieurs fois (EF-16)', () => {
  it('versements libres au-dessus du minimum, échéance payée quand le total est atteint', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 25_000, true);

    expect((await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 500 })).status).toBe(400); // sous le minimum
    expect((await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 30_000 })).status).toBe(400); // au-delà du reste

    const first = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 10_000 });
    expect(first.status).toBe(200);
    await signedWebhook(completedEvent(first.body.transactionId, 10_000));

    const page = await request(app).get(`/api/pay/${payToken}`);
    expect(page.body.invoice).toMatchObject({ amount: 25_000, amountPaid: 10_000, remaining: 15_000, status: 'PENDING' });

    // Les relances portent sur le reste à payer
    const invoice = await prisma.invoice.findFirstOrThrow();
    const reminder = await request(app).post(`/api/merchant/invoices/${invoice.id}/remind`).set(auth(a.token));
    expect(decodeURIComponent(reminder.body.waLink)).toMatch(/15\s000 FCFA/);

    const rest = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'om' });
    await signedWebhook(completedEvent(rest.body.transactionId, 15_000));
    expect(await prisma.invoice.findFirstOrThrow()).toMatchObject({ status: 'PAID', amountPaid: 25_000 });
  });

  it('sans l’option, un montant partiel est refusé', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 25_000);
    const res = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 10_000 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Ce paiement doit être réglé en une seule fois.');
  });

  it('un versement partiel ne lève pas la suspension tant que l’échéance n’est pas soldée', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 20_000, true);
    await suspendFirstInvoice(a.token);
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('SUSPENDED');

    const part = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 5000 });
    await signedWebhook(completedEvent(part.body.transactionId, 5000));
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('SUSPENDED');

    const rest = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    await signedWebhook(completedEvent(rest.body.transactionId, 15_000));
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
  });
});

describe('Annulation d’un encaissement et montants encaissés (EF-17)', () => {
  it('annuler des espèces : échéance de nouveau à payer, reçu marqué annulé, trace gardée', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token, 5000);
    const invoice = await prisma.invoice.findFirstOrThrow();
    await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 5000 });
    const tx = await prisma.transaction.findFirstOrThrow();
    expect(await prisma.outboundMessage.count({ where: { kind: 'RECU', status: 'TO_SEND' } })).toBe(1);

    const noReason = await request(app).post(`/api/merchant/payments/${tx.id}/cancel`).set(auth(a.token)).send({});
    expect(noReason.status).toBe(400);
    expect(JSON.stringify(noReason.body)).toContain('Motif requis');

    const res = await request(app).post(`/api/merchant/payments/${tx.id}/cancel`).set(auth(a.token)).send({ reason: 'montant mal saisi' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ remaining: 5000, reopened: true });
    expect(await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).toMatchObject({ status: 'PENDING', amountPaid: 0, paidAt: null });
    expect(await prisma.transaction.findUniqueOrThrow({ where: { id: tx.id } })).toMatchObject({ status: 'CANCELLED', cancelledBy: 'Gérant Test', cancelReason: 'montant mal saisi' });
    // Le reçu préparé pour WhatsApp n'est plus envoyé ; l'historique garde l'annulation
    expect(await prisma.outboundMessage.count({ where: { kind: 'RECU', status: 'TO_SEND' } })).toBe(0);
    expect(await prisma.auditLog.count({ where: { action: 'CASH_PAYMENT_CANCELLED' } })).toBe(1);

    const receipt = await request(app).get(`/api/receipts/${tx.receiptToken}`);
    expect(receipt.status).toBe(200);
    expect(receipt.body.cancelled).toMatchObject({ reason: 'montant mal saisi' });
    expect((await request(app).get(`/api/receipts/${tx.receiptToken}/pdf`)).status).toBe(200);

    const overview = await request(app).get('/api/merchant/overview').set(auth(a.token));
    expect(overview.body.transactions[0]).toMatchObject({ status: 'PENDING', amountPaid: 0 });
    expect(overview.body.transactions[0].receipts[0].cancelled).toMatchObject({ by: 'Gérant Test', reason: 'montant mal saisi' });

    // Une seconde annulation ne retire rien de plus ; l'échéance peut être encaissée de nouveau
    expect((await request(app).post(`/api/merchant/payments/${tx.id}/cancel`).set(auth(a.token)).send({ reason: 'doublon' })).status).toBe(400);
    expect((await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 5000 })).status).toBe(201);
  });

  it('un paiement Wave ne s’annule pas ici, et un marchand ne peut pas annuler celui d’un autre', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const b = await registerMerchant('Marchand B', 'b@test.sn');
    const { payToken } = await memberWithPlan(a.token, 5000);
    const checkout = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    await signedWebhook(completedEvent(checkout.body.transactionId, 5000));

    const wave = await request(app).post(`/api/merchant/payments/${checkout.body.transactionId}/cancel`).set(auth(a.token)).send({ reason: 'essai' });
    expect(wave.status).toBe(400);
    const invoice = await prisma.invoice.findFirstOrThrow();
    await prisma.invoice.update({ where: { id: invoice.id }, data: { status: 'PENDING', amountPaid: 0 } });
    await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 2000 });
    const cash = await prisma.transaction.findFirstOrThrow({ where: { provider: 'manual' } });
    expect((await request(app).post(`/api/merchant/payments/${cash.id}/cancel`).set(auth(b.token)).send({ reason: 'essai' })).status).toBe(404);
    expect((await prisma.transaction.findUniqueOrThrow({ where: { id: cash.id } })).status).toBe('SUCCESS');
  });

  it('console d’administration : les versements partiels comptent, les annulés non, la commission exclut les espèces', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 10_000, true);
    const partial = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 4000 });
    await signedWebhook(completedEvent(partial.body.transactionId, 4000));
    const invoice = await prisma.invoice.findFirstOrThrow();
    await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 1000 });
    await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 3000 });
    const wrong = await prisma.transaction.findFirstOrThrow({ where: { provider: 'manual', amount: 3000 } });
    await request(app).post(`/api/merchant/payments/${wrong.id}/cancel`).set(auth(a.token)).send({ reason: 'erreur' });
    expect((await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } })).status).toBe('PENDING');

    const { hashPassword } = await import('../../src/services/auth');
    await prisma.user.create({ data: { email: 'admin@test.sn', name: 'Admin', role: 'ADMIN', passwordHash: await hashPassword('MotDePasse-123') } });
    const login = await request(app).post('/api/auth/login').send({ email: 'admin@test.sn', password: 'MotDePasse-123' });
    const overview = await request(app).get('/api/admin/overview').set(auth(login.body.accessToken));
    expect(overview.status).toBe(200);
    // 4 000 (Wave, partiel) + 1 000 (espèces) ; les 3 000 annulés ne comptent pas
    expect(overview.body.stats.gmv).toBe(5000);
    expect(overview.body.stats.platformRevenue).toBe(Math.round(4000 * 0.015));
    expect(overview.body.volume.reduce((s: number, d: { value: number }) => s + d.value, 0)).toBe(5000);
  });
});

// En dernier : le limiteur de connexion, une fois déclenché, bloquerait les tests suivants
describe('Limitation des tentatives de connexion (ENF-SEC-05)', () => {
  it('bloque après 10 échecs, sans compter les connexions réussies', async () => {
    await registerMerchant('Marchand A', 'a@test.sn');
    // Adresse propre à ce test : le blocage ne gêne pas les tests suivants
    const ip = '203.0.113.30';
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({ email: 'a@test.sn', password: 'MotDePasse-123' })).status).toBe(200);
    }
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await request(app).post('/api/auth/login').set('X-Forwarded-For', ip).send({ email: 'a@test.sn', password: 'faux' })).status);
    expect(statuses.filter((s) => s === 401).length).toBeGreaterThanOrEqual(1);
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('Relance préparée, ouverte, déclarée envoyée (R04, EF-07, EF-08)', () => {
  it('WhatsApp ouvert sans confirmation d’envoi : jamais de suspension', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    await runBillingCycle(new Date(invoice.dueAt.getTime() + 49 * 3_600_000));
    const msg = await prisma.outboundMessage.findFirstOrThrow({ where: { kind: 'RELANCE_3' } });
    await request(app).post(`/api/merchant/messages/${msg.id}/opened`).set(auth(a.token));
    expect(await prisma.outboundMessage.findUniqueOrThrow({ where: { id: msg.id } })).toMatchObject({ status: 'OPENED', sentAt: null });
    expect((await runBillingCycle(new Date(invoice.dueAt.getTime() + 30 * 24 * 3_600_000))).subscriptionsSuspended).toBe(0);
    expect((await prisma.invoice.findFirstOrThrow()).lastReminderSentAt).toBeNull();
  });

  it('un rappel avant l’échéance (J-1) déclaré envoyé ne permet pas la suspension', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    await runBillingCycle(new Date(invoice.dueAt.getTime() - 24 * 3_600_000)); // prépare J-1
    const j1 = await prisma.outboundMessage.findFirstOrThrow({ where: { kind: 'J-1' } });
    await request(app).post(`/api/merchant/messages/${j1.id}/sent`).set(auth(a.token));
    await runBillingCycle(new Date(invoice.dueAt.getTime() + 49 * 3_600_000));
    expect((await runBillingCycle(new Date(invoice.dueAt.getTime() + 30 * 24 * 3_600_000))).subscriptionsSuspended).toBe(0);
  });

  it('reprise après un arrêt prolongé : une seule relance préparée, suspension 24 h après son envoi déclaré', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    // Le cycle n'a pas tourné pendant 10 jours
    const restart = new Date(invoice.dueAt.getTime() + 10 * 24 * 3_600_000);
    expect(await runBillingCycle(restart)).toMatchObject({ remindersPrepared: 1, subscriptionsSuspended: 0 });
    expect(await prisma.outboundMessage.count({ where: { invoiceId: invoice.id } })).toBe(1);
    const sentAt = await declareLastReminderSent(a.token, new Date(restart.getTime() + 3_600_000));
    expect((await runBillingCycle(new Date(sentAt.getTime() + 23 * 3_600_000))).subscriptionsSuspended).toBe(0);
    expect((await runBillingCycle(new Date(sentAt.getTime() + 25 * 3_600_000))).subscriptionsSuspended).toBe(1);
  });

  it('un marchand ne peut ni ouvrir ni déclarer envoyé le message d’un autre', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const b = await registerMerchant('Marchand B', 'b@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    await runBillingCycle(new Date(invoice.dueAt.getTime() + 49 * 3_600_000));
    const msg = await prisma.outboundMessage.findFirstOrThrow();
    expect((await request(app).post(`/api/merchant/messages/${msg.id}/opened`).set(auth(b.token))).status).toBe(404);
    expect((await request(app).post(`/api/merchant/messages/${msg.id}/sent`).set(auth(b.token))).status).toBe(404);
    expect((await prisma.outboundMessage.findUniqueOrThrow({ where: { id: msg.id } })).status).toBe('TO_SEND');
  });
});

describe('Cas limites des versements (R05, EF-14, EF-16)', () => {
  it('échéance de 10 500 : versement de 10 000 puis solde de 500, sous le minimum, accepté', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 10_500, true);
    const first = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 10_000 });
    await signedWebhook(completedEvent(first.body.transactionId, 10_000));
    expect((await request(app).get(`/api/pay/${payToken}`)).body.invoice.remaining).toBe(500);
    // Le reste se paie toujours en entier, même sous le minimum d'un versement
    const rest = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' });
    expect(rest.status).toBe(200);
    expect((await prisma.transaction.findUniqueOrThrow({ where: { id: rest.body.transactionId } })).amount).toBe(500);
    await signedWebhook(completedEvent(rest.body.transactionId, 500));
    expect(await prisma.invoice.findFirstOrThrow()).toMatchObject({ status: 'PAID', amountPaid: 10_500 });
  });

  it('deux confirmations distinctes et simultanées sur la même échéance : aucun montant perdu', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 10_000, true);
    const w = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave', amount: 4000 });
    const o = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'om', amount: 6000 });
    const results = await Promise.all([signedWebhook(completedEvent(w.body.transactionId, 4000)), signedWebhook(completedEvent(o.body.transactionId, 6000))]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    expect(await prisma.invoice.findFirstOrThrow()).toMatchObject({ status: 'PAID', amountPaid: 10_000 });
  });

  it('paiement mobile reçu après le solde en espèces : compté une fois, trop-perçu signalé', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token, 5000);
    const invoice = await prisma.invoice.findFirstOrThrow();
    const session = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' }); // session ouverte
    expect((await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 5000 })).status).toBe(201);
    const event = completedEvent(session.body.transactionId, 5000);
    await signedWebhook(event);
    await signedWebhook(event); // même notification rejouée : doublon, pas un second paiement
    expect(await prisma.invoice.findFirstOrThrow()).toMatchObject({ status: 'PAID', amountPaid: 10_000 });
    expect(await prisma.transaction.count({ where: { status: 'SUCCESS' } })).toBe(2);
    expect(await prisma.notification.count({ where: { title: 'Trop-perçu' } })).toBe(1);
  });

  it('espèces annulées après une réactivation : échéance à payer, nouvelle suspension au cycle suivant', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const { invoice, when } = await suspendFirstInvoice(a.token);
    const cash = await request(app).post(`/api/merchant/invoices/${invoice.id}/cash`).set(auth(a.token)).send({ amount: 5000 });
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
    const tx = await prisma.transaction.findFirstOrThrow({ where: { reference: cash.body.reference } });
    expect((await request(app).post(`/api/merchant/payments/${tx.id}/cancel`).set(auth(a.token)).send({ reason: 'billet refusé' })).status).toBe(200);
    expect(await prisma.invoice.findFirstOrThrow()).toMatchObject({ status: 'PENDING', amountPaid: 0 });
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
    // La relance déclarée envoyée date de plus de 24 h : le cycle suivant suspend de nouveau
    expect((await runBillingCycle(new Date(when + 3_600_000))).subscriptionsSuspended).toBe(1);
  });
});

describe('Défaillances et concurrence (R08)', () => {
  it('deux renouvellements de session simultanés avec le même cookie : une seule nouvelle session', async () => {
    const { cookie } = await registerMerchant('Marchand A', 'a@test.sn');
    const results = await Promise.all([request(app).post('/api/auth/refresh').set('Cookie', cookie), request(app).post('/api/auth/refresh').set('Cookie', cookie)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
    expect(await prisma.refreshToken.count({ where: { revokedAt: null } })).toBe(1);
  });

  it('deux cycles lancés en même temps : une seule relance et une seule suspension', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    await memberWithPlan(a.token);
    const invoice = await prisma.invoice.findFirstOrThrow();
    const t = new Date(invoice.dueAt.getTime() + 7 * 3_600_000);
    const [r1, r2] = await Promise.all([runBillingCycle(t), runBillingCycle(t)]);
    expect(r1.remindersPrepared + r2.remindersPrepared).toBe(1);
    expect(await prisma.outboundMessage.count()).toBe(1);

    await runBillingCycle(new Date(invoice.dueAt.getTime() + 49 * 3_600_000));
    const sentAt = await declareLastReminderSent(a.token, new Date(invoice.dueAt.getTime() + 50 * 3_600_000));
    const s = new Date(Math.max(invoice.dueAt.getTime() + 74 * 3_600_000, sentAt.getTime() + 25 * 3_600_000));
    const [s1, s2] = await Promise.all([runBillingCycle(s), runBillingCycle(s)]);
    expect(s1.subscriptionsSuspended + s2.subscriptionsSuspended).toBe(1);
    expect(await prisma.outboundMessage.count({ where: { kind: 'SUSPENSION' } })).toBe(1);
  });

  it('notification de paiement arrivée après la suspension : l’inscription est réactivée', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    const session = await request(app).post(`/api/pay/${payToken}/checkout`).send({ channel: 'wave' }); // payé avant…
    await suspendFirstInvoice(a.token); // … mais la notification n'est pas encore arrivée
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('SUSPENDED');
    await signedWebhook(completedEvent(session.body.transactionId, 5000));
    expect((await prisma.subscription.findFirstOrThrow()).status).toBe('ACTIVE');
    expect((await prisma.invoice.findFirstOrThrow()).status).toBe('PAID');
  });
});

describe('Limitation de la page publique de paiement (R07, T-31, ENF-SEC-05)', () => {
  it('compteur vide : 60 requêtes acceptées par minute et par adresse, les 10 suivantes refusées (429)', async () => {
    const a = await registerMerchant('Marchand A', 'a@test.sn');
    const { payToken } = await memberWithPlan(a.token);
    // Adresse jamais utilisée dans ce processus : le compteur part de zéro (derrière un proxy de confiance)
    const ip = '203.0.113.31';
    const statuses: number[] = [];
    for (let i = 0; i < 70; i++) statuses.push((await request(app).get(`/api/pay/${payToken}`).set('X-Forwarded-For', ip)).status);
    expect(statuses.slice(0, 60).every((s) => s === 200)).toBe(true);
    expect(statuses.slice(60).every((s) => s === 429)).toBe(true);
    // Une autre adresse n'est pas touchée par le blocage
    expect((await request(app).get(`/api/pay/${payToken}`).set('X-Forwarded-For', '203.0.113.32')).status).toBe(200);
  });
});
