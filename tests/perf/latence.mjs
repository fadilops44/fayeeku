// Mesure des temps de réponse de l'API (ENF-PERF-01).
// Usage : node --env-file=.env tests/perf/latence.mjs [url de base]
// Envoie N requêtes par point d'accès, d'abord une à une, puis par lots de 10 simultanées.
const BASE = process.argv[2] ?? 'http://127.0.0.1:4200';
const N = 200;
const { SEED_DEMO_EMAIL, SEED_DEMO_PASSWORD } = process.env;

const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: SEED_DEMO_EMAIL, password: SEED_DEMO_PASSWORD }) });
const { accessToken } = await login.json();
const H = { Authorization: `Bearer ${accessToken}` };
const overview = await (await fetch(`${BASE}/api/merchant/overview`, { headers: H })).json();
const planId = overview.subscriptions[0].id;
const { links } = await (await fetch(`${BASE}/api/merchant/plans/${planId}/links`, { headers: H })).json();
const payToken = links[0].link.split('/pay/')[1];

// La page publique est limitée à 60 requêtes/min par IP (protection contre la devinette de liens) :
// 50 requêtes seulement pour rester sous cette limite
const targets = [
  ['GET /api/health', `${BASE}/api/health`, {}, N],
  ['GET /api/pay/:jeton (page publique)', `${BASE}/api/pay/${payToken}`, {}, 50],
  ['GET /api/merchant/overview (tableau de bord)', `${BASE}/api/merchant/overview`, H, N],
];

const pct = (arr, p) => arr[Math.min(arr.length - 1, Math.floor((p / 100) * arr.length))];
async function timed(url, headers) {
  const t = performance.now();
  const res = await fetch(url, { headers });
  await res.arrayBuffer();
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return performance.now() - t;
}

console.log(`Mesure du ${new Date().toISOString()} sur ${BASE} — ${N} requêtes par point d'accès (50 pour la page publique), moitié séquentielles, moitié par lots de 10`);
console.log(`Données : ${overview.members.length} membres, ${overview.transactions.length} échéances\n`);
for (const [name, url, headers, n] of targets) {
  for (const mode of ['séquentiel', 'concurrence 10']) {
    const times = [];
    const count = n / 2;
    if (mode === 'séquentiel') for (let i = 0; i < count; i++) times.push(await timed(url, headers));
    else for (let i = 0; i < count / 10; i++) times.push(...(await Promise.all([...Array(10)].map(() => timed(url, headers)))));
    times.sort((a, b) => a - b);
    console.log(`${name.padEnd(46)} ${mode.padEnd(15)} médiane ${pct(times, 50).toFixed(1).padStart(6)} ms   p95 ${pct(times, 95).toFixed(1).padStart(6)} ms   max ${times.at(-1).toFixed(1).padStart(6)} ms`);
  }
}

// Vérifie que la limitation de la page publique se déclenche bien au-delà de 60 requêtes/min
let limited = 0;
for (let i = 0; i < 20; i++) if ((await fetch(`${BASE}/api/pay/${payToken}`)).status === 429) limited++;
console.log(`\nLimitation page publique : ${limited}/20 requêtes supplémentaires refusées (429) après 50 + 20 requêtes en moins d'une minute`);
