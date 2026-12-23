const svg = document.getElementById('s');
const R = (id) => { const e = document.getElementById(id); return { x:e.offsetLeft, y:e.offsetTop, w:e.offsetWidth, h:e.offsetHeight }; };
const P = (id, side, f = 0.5) => { const r = R(id);
  return side === 'r' ? [r.x + r.w, r.y + r.h * f] : side === 'l' ? [r.x, r.y + r.h * f] : side === 't' ? [r.x + r.w * f, r.y] : [r.x + r.w * f, r.y + r.h]; };
const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
svg.innerHTML = `<defs>
  <marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#555"/></marker>
  <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#A82D55"/></marker>
  <marker id="ao" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e08a00"/></marker></defs>`;
function link(pts, o = {}) {
  const col = o.red ? '#A82D55' : o.orange ? '#e08a00' : '#555', mk = o.red ? 'ar' : o.orange ? 'ao' : 'a';
  el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' '), fill:'none', stroke: col, 'stroke-width': o.red || o.orange ? 3 : 2.2,
    'stroke-dasharray': o.dash ? '7 6' : 'none', 'marker-end': `url(#${mk})`, ...(o.both ? { 'marker-start': `url(#${mk})` } : {}) });
  let best = 0, bi = 1; for (let i = 1; i < pts.length; i++) { const L = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]); if (L > best) { best = L; bi = i; } }
  const t = o.lp ?? 0.5, a = pts[bi-1], b = pts[bi], mx = a[0] + (b[0]-a[0]) * t, my = a[1] + (b[1]-a[1]) * t;
  if (o.label) o.label.split('\n').forEach((line, k, arr) => { const tx = el('text', { x: mx + (o.dx ?? 0), y: my + (o.dy ?? 0) + (k - (arr.length - 1) / 2) * 18 + 5, 'text-anchor': o.anchor ?? 'middle', class:'lab' }); tx.textContent = line; });
}
