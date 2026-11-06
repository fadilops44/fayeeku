// Exporte les diagrammes Mermaid (docs/uml/*.mmd) en SVG et en PNG haute résolution (×2),
// en utilisant Chrome sans interface et Mermaid chargé depuis le CDN jsDelivr.
// Usage : node docs/uml/render.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'export');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9335;
const MERMAID = 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });

const profile = mkdtempSync(path.join(tmpdir(), 'fayeeku-uml-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

try {
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(250); } }
  const target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

  const html = `<!doctype html><html><head><meta charset="utf-8"><script src="${MERMAID}"></script>
    <style>body{margin:0;background:#fff;font-family:Arial,Helvetica,sans-serif}#out{display:inline-block;padding:24px}</style></head>
    <body><div id="out"></div><script>mermaid.initialize({ startOnLoad:false, theme:'neutral', fontFamily:'Arial, Helvetica, sans-serif', flowchart:{ htmlLabels:true } });</script></body></html>`;
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 4000, height: 3000, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}` });
  await sleep(3000);

  for (const file of readdirSync(DIR).filter((f) => f.endsWith('.mmd')).sort()) {
    const source = readFileSync(path.join(DIR, file), 'utf8');
    const name = file.replace(/\.mmd$/, '');
    const res = await send('Runtime.evaluate', {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const { svg } = await mermaid.render('d' + Date.now(), ${JSON.stringify(source)});
        const out = document.getElementById('out'); out.innerHTML = svg;
        // Taille naturelle du diagramme (viewBox), sans réduction à la largeur de la fenêtre
        const el = out.querySelector('svg');
        const [, , w, h] = el.getAttribute('viewBox').split(/[ ,]+/).map(Number);
        el.removeAttribute('style');
        el.setAttribute('width', String(Math.ceil(w)));
        el.setAttribute('height', String(Math.ceil(h)));
        const r = out.getBoundingClientRect();
        return { svg: el.outerHTML, width: Math.ceil(r.width), height: Math.ceil(r.height) };
      })()`,
    });
    const value = res.result?.result?.value;
    if (!value) {
      console.error(`ÉCHEC ${file} :`, res.result?.exceptionDetails?.exception?.description ?? 'rendu impossible');
      process.exitCode = 1;
      continue;
    }
    if (typeof value.svg !== "string") { console.error(`ÉCHEC ${file} :`, JSON.stringify(value).slice(0, 300)); process.exitCode = 1; continue; }
    writeFileSync(path.join(OUT, `${name}.svg`), value.svg);
    await send('Emulation.setDeviceMetricsOverride', { width: value.width, height: value.height, deviceScaleFactor: 2, mobile: false });
    await sleep(200);
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: value.width, height: value.height, scale: 1 } });
    if (!shot.result) throw new Error(`capture de ${name} impossible (${value.width}×${value.height}) : ${JSON.stringify(shot.error)}`);
    writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(shot.result.data, 'base64'));
    console.log(`OK   ${name} (${value.width}×${value.height}, PNG ×2)`);
  }
  ws.close();
} finally {
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome libère ses fichiers avec un léger délai */ }
}
