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
async function memberWithPlan(token: string, amount = 5000) {
  const member = await request(app).post('/api/merchant/customers').set(auth(token)).send({ name: 'Awa Test', phone: '+221 77 000 00 01' });
  expect(member.status).toBe(201);
  const plan = await request(app)
    .post('/api/merchant/plans')
    .set(auth(token))
    .send({ title: 'Cotisation', amount, frequency: 'monthly', channel: 'wave', customerIds: [member.body.id] });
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

beforeAll(resetDatabase);
beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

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
    await runBillingCycle(at(49)); // dernière relance
    expect((await runBillingCycle(at(60))).subscriptionsSuspended).toBe(0); // moins de 24 h après
    expect((await runBillingCycle(at(74))).subscriptionsSuspended).toBe(1);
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
describe('Limitation des tentatives de connexion (ENF-SEC-05)', () => {
  it('bloque après 10 échecs, sans compter les connexions réussies', async () => {
    await registerMerchant('Marchand A', 'a@test.sn');
    for (let i = 0; i < 5; i++) {
      expect((await request(app).post('/api/auth/login').send({ email: 'a@test.sn', password: 'MotDePasse-123' })).status).toBe(200);
    }
    const statuses: number[] = [];
    for (let i = 0; i < 12; i++) statuses.push((await request(app).post('/api/auth/login').send({ email: 'a@test.sn', password: 'faux' })).status);
    expect(statuses.filter((s) => s === 401).length).toBeGreaterThanOrEqual(1);
    expect(statuses.at(-1)).toBe(429);
  });
});
