// T-31 (ENF-SEC-05) : limite de 60 requêtes par minute et par adresse IP sur la page publique de paiement.
// À lancer juste après le démarrage du serveur (compteur en mémoire vide) et sans autre trafic.
// Usage : node --env-file=.env tests/perf/limite-page-publique.mjs <url de base> <fichier de journal>
import { writeFileSync } from 'node:fs';

const [BASE = 'http://127.0.0.1:4100', OUT = 'limite-page-publique.txt'] = process.argv.slice(2);
const { SEED_DEMO_EMAIL, SEED_DEMO_PASSWORD } = process.env;
const TOTAL = 70;

// Le jeton d'un lien de paiement est lu via l'espace marchand (routes non limitées par cette règle)
const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: SEED_DEMO_EMAIL, password: SEED_DEMO_PASSWORD }) });
const { accessToken } = await login.json();
const H = { Authorization: `Bearer ${accessToken}` };
const overview = await (await fetch(`${BASE}/api/merchant/overview`, { headers: H })).json();
const { links } = await (await fetch(`${BASE}/api/merchant/plans/${overview.subscriptions[0].id}/links`, { headers: H })).json();
const url = `${BASE}/api/pay/${links[0].link.split('/pay/')[1]}`;

const lines = [];
const statuses = [];
const start = Date.now();
for (let i = 1; i <= TOTAL; i++) {
  const res = await fetch(url);
  await res.arrayBuffer();
  statuses.push(res.status);
  lines.push(`${String(i).padStart(2)}  +${String(Date.now() - start).padStart(5)} ms  ${res.status}  restantes=${res.headers.get('ratelimit')?.match(/r=(\d+)/)?.[1] ?? '?'}`);
}
const ok = statuses.filter((s) => s === 200).length;
const refused = statuses.filter((s) => s === 429).length;
const firstRefused = statuses.indexOf(429) + 1;
const verdict = ok === 60 && refused === 10 && firstRefused === 61 ? 'CONFORME' : 'NON CONFORME';
const report = [
  `T-31 — limite de la page publique de paiement (60 requêtes / minute / adresse IP)`,
  `Date : ${new Date(start).toISOString()} — base : ${BASE}`,
  `Conditions : serveur redémarré juste avant (compteur vide), une seule adresse (127.0.0.1), ${TOTAL} requêtes séquentielles`,
  `Durée totale : ${Date.now() - start} ms (toutes dans la même fenêtre d'une minute)`,
  `Résultat : ${ok} réponses 200, ${refused} réponses 429, première 429 à la requête n° ${firstRefused} — ${verdict}`,
  '',
  ' n°  instant     statut  requêtes restantes (en-tête RateLimit)',
  ...lines,
].join('\n');
writeFileSync(OUT, report + '\n');
console.log(report.split('\n').slice(0, 5).join('\n'));
process.exit(verdict === 'CONFORME' ? 0 : 1);
