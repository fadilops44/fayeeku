// Test de bout en bout de l'interface Fayeeku, dans Chrome sans interface (protocole DevTools).
// Prérequis : application lancée (npm run dev) et données de démonstration chargées (npm run db:seed).
// Usage : node --env-file=.env tests/e2e/parcours.mjs [dossier-des-captures]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const BASE = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3010';
const SHOTS = process.argv[2] ?? path.join(tmpdir(), 'fayeeku-e2e');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9334;
const { SEED_DEMO_EMAIL, SEED_DEMO_PASSWORD, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(SHOTS, { recursive: true });

const profile = mkdtempSync(path.join(tmpdir(), 'fayeeku-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });

const results = [];
const check = (id, name, ok, detail = '') => {
  results.push({ id, name, ok, detail });
  console.log(`${ok ? 'OK   ' : 'ÉCHEC'} [${id}] ${name}${detail ? ' — ' + detail : ''}`);
};

const HELPERS = `
window.__text = () => document.body.innerText;
window.__click = (txt, sel = 'button, a') => {
  const els = [...document.querySelectorAll(sel)].filter(e => (e.textContent || '').trim().toLowerCase().includes(txt.toLowerCase()) && !e.disabled);
  if (!els.length) return false; els[0].click(); return true;
};
window.__fill = (selector, value) => {
  const el = document.querySelector(selector); if (!el) return false;
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true })); return true;
};
true`;

async function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description?.split('\n')[0] ?? msg.params.exceptionDetails.text);
  });
  // Chaque commande a un délai : une page en cours de chargement ne doit jamais bloquer le parcours
  const send = (method, params = {}, ms = 15000) => new Promise((r, j) => {
    const i = ++id;
    const t = setTimeout(() => { pending.delete(i); j(new Error(`délai dépassé (${method})`)); }, ms);
    pending.set(i, (m) => { clearTimeout(t); r(m); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Runtime.enable');
  await send('Page.enable');
  const ev = async (expr) => {
    let res;
    // Pendant un changement de page, l'évaluation peut rester sans réponse : on réessaie
    for (let k = 0; ; k++) {
      try { res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); break; }
      catch (e) { if (k === 2) throw e; await sleep(1000); }
    }
    if (res.result?.exceptionDetails) throw new Error(res.result.exceptionDetails.exception?.description ?? 'erreur JS');
    return res.result?.result?.value;
  };
  const ready = async () => { await sleep(300); await ev(HELPERS); };
  const go = async (url) => { await send('Page.navigate', { url }); await sleep(1500); await ready(); };
  // Attend qu'un texte apparaisse (jusqu'à `ms`)
  const waitText = async (txt, ms = 8000) => {
    for (let t = 0; t < ms; t += 250) {
      // Les montants en français utilisent des espaces insécables : on les normalise
      try { if (await ev(`document.body.innerText.replace(/[\\u00a0\\u202f]/g, ' ').toLowerCase().includes(${JSON.stringify(txt.toLowerCase())})`)) return true; } catch {}
      await sleep(250);
    }
    return false;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(SHOTS, name), Buffer.from(r.result.data, 'base64'));
  };
  return { send, ev, go, ready, waitText, shot, errors, close: () => ws.close() };
}

let exitCode = 0;
try {
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
  const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  const A = await connect(page.webSocketDebuggerUrl);

  // --- Connexion marchand ---
  await A.go(BASE + '/');
  await A.ev(`__click('Se connecter')`);
  await A.waitText('Heureux de vous revoir');
  await A.ev(`__fill('#email', ${JSON.stringify(SEED_DEMO_EMAIL)}) && __fill('#password', 'mauvais-mot-de-passe')`);
  await A.ev(`__click('Accéder au dashboard')`);
  check('EF-01', 'Mot de passe incorrect refusé avec un message', await A.waitText('Email ou mot de passe incorrect'));
  await A.ev(`__fill('#password', ${JSON.stringify(SEED_DEMO_PASSWORD)})`);
  await A.ev(`__click('Accéder au dashboard')`);
  check('EF-01', 'Connexion du marchand et tableau de bord', await A.waitText('Encaissé ce mois'));
  check('EF-09', 'Tableau de bord : retards détectés', await A.waitText('en retard'));
  await A.shot('01-tableau-de-bord.png');

  await A.go(BASE + '/');
  check('ENF-SEC', 'Session conservée après rechargement (cookie de renouvellement)', await A.waitText('Encaissé ce mois'));

  // --- Ajout d'un membre ---
  await A.ev(`__click('Membres', 'aside button')`);
  await A.waitText('Gestion des Membres');
  await A.ev(`__click('Ajouter un membre')`);
  await A.waitText('Nouveau Client');
  await A.ev(`__fill('input[placeholder="ex: Mamadou Fall"]', 'Test Ndao') && __fill('input[placeholder="+221 77..."]', '+221 77 000 09 99')`);
  await A.ev(`__click('Enregistrer')`);
  check('EF-02', 'Membre ajouté et affiché', await A.waitText('Test Ndao'));

  // --- Création d'un plan pour ce membre ---
  await A.ev(`__click('Abonnements', 'aside button')`);
  await A.waitText('Planifications');
  await A.ev(`__click('Nouveau Plan Multi-Clients')`);
  await A.waitText('Configuration du Plan');
  await A.ev(`__fill('input[placeholder="ex: Frais Scolaires Mensuels"]', 'Cotisation d’essai 🎓') && __fill('input[placeholder="ex: 25000"]', '5000')`);
  await A.ev(`__click('Générer Lien & Message')`);
  check('EF-03', 'Création refusée sans membre sélectionné', await A.waitText('Sélectionnez au moins un membre'));
  await A.ev(`__click('Test Ndao')`);
  await A.ev(`__click('Générer Lien & Message')`);
  const linksShown = await A.waitText('un lien permanent par membre');
  // Le lien est affiché dans un paragraphe en police à chasse fixe
  const link = await A.ev(`[...document.querySelectorAll('p.font-mono')].map(p => p.textContent.trim()).find(t => t.includes('/pay/')) ?? ''`);
  check('EF-03', 'Plan créé avec un lien personnel par membre', linksShown && !!link, link || `modale affichée : ${linksShown}`);
  await A.shot('02-liens-de-paiement.png');
  await A.ev(`__click('Terminer')`);

  // --- Paiement par le membre, dans un autre onglet ---
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const B = await connect(t.webSocketDebuggerUrl);
  await B.go(link);
  check('EF-04', 'Page de paiement : montant et prénom du membre', (await B.waitText('Bonjour Test')) && (await B.waitText('5 000')));
  await B.ev(`__click('Wave')`);
  await B.waitText('Mode démonstration');
  await B.shot('03-page-de-paiement.png');
  await B.ev(`__click('Payer')`);
  check('EF-05', 'Redirection vers le fournisseur (simulateur)', await B.waitText('Simulateur de paiement'));
  await B.ready();
  await B.shot('04-simulateur.png');
  await B.ev(`__click('Valider le paiement')`);
  await sleep(1500);
  await B.ready();
  check('EF-05', 'Retour sur la page : paiement confirmé', await B.waitText('Terminé', 15000));
  await B.shot('05-paiement-confirme.png');
  await B.go(link);
  check('EF-05', 'Lien rouvert : membre à jour', await B.waitText('Vous êtes à jour'));

  // --- Le marchand voit le paiement ---
  await A.ev(`__click('Paiements', 'aside button')`);
  // L'écran du marchand se rafraîchit toutes les 15 s : on attend jusqu'à 20 s
  let rowPaid = false;
  for (let t = 0; t < 20000 && !rowPaid; t += 500) {
    rowPaid = await A.ev(`[...document.querySelectorAll('tbody tr')].some(r => r.innerText.includes('Test Ndao') && /pay[ée]/i.test(r.innerText))`);
    if (!rowPaid) await sleep(500);
  }
  check('EF-06', 'Paiement visible côté marchand, statut « Payé » (sans recharger)', rowPaid);
  await A.ev(`document.querySelector('[aria-label="Notifications"]').click(); true`);
  check('EF-06', 'Notification « Paiement reçu »', await A.waitText('Test Ndao a payé'));
  await A.shot('06-paiements.png');

  // --- Relances ---
  await A.ev(`__click('Relances', 'aside button')`);
  check('EF-07', 'Messages de relance à envoyer listés', await A.waitText('Envoyer sur WhatsApp'));
  await A.shot('07-relances.png');

  // --- Historique ---
  await A.ev(`__click('Tableau de Bord', 'aside button')`);
  await A.waitText('Encaissé ce mois');
  // Ouvre le menu des notifications s'il est fermé
  await A.ev(`(__text().includes("VOIR L'HISTORIQUE COMPLET") || __text().includes("Voir l'historique complet")) || document.querySelector('[aria-label="Notifications"]').click(); true`);
  await A.ev(`__click("Voir l'historique complet")`);
  await A.waitText("Journal d'Audit");
  await sleep(1000);
  check('EF-10', 'Journal d’audit : paiement tracé', await A.ev(`[...document.querySelectorAll('tbody tr')].some(r => r.innerText.includes('Paiement reçu'))`));
  await A.shot('09-historique.png');

  // --- Déconnexion, puis console d'administration ---
  await A.ev(`__click('Déconnexion')`);
  check('EF-01', 'Déconnexion', await A.waitText('Se connecter'));
  await A.go(BASE + '/');
  check('ENF-SEC', 'Après déconnexion, la session n’est pas restaurée', await A.waitText('Se connecter'));
  await A.ev(`__click('Se connecter')`);
  await A.waitText('Heureux de vous revoir');
  await A.ev(`__fill('#email', ${JSON.stringify(SEED_ADMIN_EMAIL)}) && __fill('#password', ${JSON.stringify(SEED_ADMIN_PASSWORD)})`);
  await A.ev(`__click('Accéder au dashboard')`);
  check('EF-11', 'Console administrateur : volume et marchands', await A.waitText('Console Propriétaire'));
  await A.ev(`__click('Marchands')`);
  check('EF-11', 'Liste des marchands réelle', await A.waitText('Galsen Fitness')); // le marchand principal peut avoir été renommé
  await A.ev(`__click('Système')`);
  await A.ev(`__click('Exécuter le cycle maintenant')`);
  check('EF-08', 'Cycle de facturation déclenché depuis la console', await A.waitText('Relances préparées'));
  await A.shot('08-console-admin.png');

  const errs = [...A.errors, ...B.errors];
  check('ENF-QUAL', 'Aucune erreur JavaScript dans le navigateur', errs.length === 0, errs.join(' | '));
  A.close();
  B.close();
} catch (e) {
  console.log('ARRÊT :', e.message);
  results.push({ ok: false });
} finally {
  chrome.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  const ok = results.filter((r) => r.ok).length;
  console.log(`\n${ok}/${results.length} vérifications réussies — captures : ${SHOTS}`);
  exitCode = ok === results.length ? 0 : 1;
  writeFileSync(path.join(SHOTS, 'resultats.json'), JSON.stringify({ date: new Date().toISOString(), base: BASE, results }, null, 2));
  process.exit(exitCode);
}
