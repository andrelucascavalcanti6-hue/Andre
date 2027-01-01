// Biblioteca de desenho: formas com contorno, personagens articulados e objetos.
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const path = require('path');
GlobalFonts.registerFromPath(path.join(__dirname, 'fontes/poppins.ttf'), 'PoppinsB');
GlobalFonts.registerFromPath(path.join(__dirname, 'fontes/caveat.ttf'), 'Caveat');
const L = 1080, A = 1920, TAU = Math.PI * 2, TINTA = '#2b2440';
const G = { ctx: null, cinza: 0, lw: 7 };

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const suave = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const sai = (x) => 1 - Math.pow(1 - clamp(x), 3);
const mola = (x) => { x = clamp(x); return x === 0 ? 0 : 1 + Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * (TAU / 3)) * (x < 1 ? 1 : 0); };
const faixa = (t, a, b) => clamp((t - a) / (b - a));
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function cor(c, k = G.cinza) {
  if (!k || typeof c !== 'string' || c[0] !== '#') return c;
  const n = parseInt(c.slice(1, 7), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, y = (r * .3 + g * .59 + b * .11) * .85 + 18;
  return `rgb(${mix(r, y, k) | 0},${mix(g, y, k) | 0},${mix(b, y, k) | 0})`;
}
function sombra(c, k) { // escurece (k<0) ou clareia (k>0)
  const n = parseInt(c.slice(1, 7), 16), f = (v) => clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255) | 0;
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}
function pinta(fill, stroke = TINTA, lw = G.lw) {
  const c = G.ctx;
  if (fill) { c.fillStyle = cor(fill); c.fill(); }
  if (stroke) { c.strokeStyle = cor(stroke); c.lineWidth = lw; c.lineJoin = c.lineCap = 'round'; c.stroke(); }
}
function el(x, y, rx, ry, f, s, lw, rot = 0) { const c = G.ctx; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); pinta(f, s, lw); }
function rr(x, y, w, h, r, f, s, lw) { const c = G.ctx; c.beginPath(); c.roundRect(x, y, w, h, r); pinta(f, s, lw); }
function poli(p, f, s, lw, fecha = true) { const c = G.ctx; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (fecha) c.closePath(); pinta(f, s, lw); }
function curva(d, f, s, lw) { // d: lista de comandos [M,x,y] [L] [Q] [C] [Z]
  const c = G.ctx; c.beginPath();
  for (const [k, ...p] of d) k === 'M' ? c.moveTo(...p) : k === 'L' ? c.lineTo(...p) : k === 'Q' ? c.quadraticCurveTo(...p) : k === 'C' ? c.bezierCurveTo(...p) : c.closePath();
  pinta(f, s, lw);
}
function linha(x1, y1, x2, y2, s = TINTA, lw = G.lw) { const c = G.ctx; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); pinta(null, s, lw); }
function membro(x1, y1, x2, y2, w, f, lw = G.lw) { linha(x1, y1, x2, y2, TINTA, w + lw * 2); linha(x1, y1, x2, y2, f, w); }
function em(x, y, s, fn, rot = 0, sy = s) { const c = G.ctx, lw = G.lw; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, sy); G.lw = lw / Math.max(.35, Math.abs(s)); fn(); G.lw = lw; c.restore(); }
function alfa(a, fn) { const c = G.ctx, o = c.globalAlpha; c.globalAlpha = o * clamp(a); fn(); c.globalAlpha = o; }
function cinza(k, fn) { const o = G.cinza; G.cinza = k; fn(); G.cinza = o; }
function texto(s, x, y, tam, f, st, lw = 10, fonte = 'PoppinsB', alin = 'center') {
  const c = G.ctx; c.font = `${tam}px ${fonte}`; c.textAlign = alin; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (st) { c.strokeStyle = cor(st); c.lineWidth = lw; c.strokeText(s, x, y); }
  c.fillStyle = cor(f); c.fillText(s, x, y);
}
function grad(y0, y1, ...cs) { const g = G.ctx.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), cor(c))); return g; }
function fundo(...cs) { const c = G.ctx; c.fillStyle = cs.length > 1 ? grad(0, A, ...cs) : cor(cs[0]); c.fillRect(-1500, -1500, L + 3000, A + 3000); }
function luz(x, y, r, rgb, a = 1) { const c = G.ctx, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function raios(x, y, t, c1, c2, n = 14) { fundo(c1); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .12; poli([[x, y], [x + Math.cos(a) * 2600, y + Math.sin(a) * 2600], [x + Math.cos(a + Math.PI / n) * 2600, y + Math.sin(a + Math.PI / n) * 2600]], c2, null); } }
function brilho(x, y, r, f = '#fff7c9', rot = 0) { if (r <= 0) return; em(x, y, 1, () => { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * .28 : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } poli(p, f, null); }, rot); }
function estouro(x, y, k, n = 12, c = '#ffe27a', R = 260) { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = sai(k) * R; brilho(x + Math.cos(a) * d, y + Math.sin(a) * d, 34 * (1 - k), i % 2 ? c : '#ffffff', k * 3); } }
function nuvemP(r, n, amp, giro = 0) { const p = []; for (let i = 0; i < n; i++) p.push([Math.cos(i / n * TAU + giro) * r, Math.sin(i / n * TAU + giro) * r, amp]); return p; }
// massa de cachos: círculos com contorno e depois o miolo por cima
function cachos(x, y, rx, ry, n, bola, f) {
  const ps = nuvemP(1, n, 0, -Math.PI / 2);
  ps.forEach((p) => el(x + p[0] * rx, y + p[1] * ry, bola, bola, TINTA, TINTA, G.lw * 2));
  ps.forEach((p) => el(x + p[0] * rx, y + p[1] * ry, bola, bola, f, null)); el(x, y, rx, ry, f, null);
}
function rolinhos(x, y, rx, ry, n, f) { const c = G.ctx; for (let i = 0; i < n; i++) { const a = rnd(i + 3) * TAU, d = Math.sqrt(rnd(i + 40)) * .92, px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d; c.beginPath(); c.arc(px, py, 15, a, a + 4); pinta(null, f, 5); } }

// ---------- rosto ----------
const CX = 0, CY = -575; // centro da cabeça
function olho(x, y, o) {
  const r = o.rOlho || 33, ab = clamp(o.abre ?? 1);
  if (o.fechado || ab < .12) { curva(o.fechado === 'triste' ? [['M', x - 26, y - 2], ['Q', x, y + 18, x + 26, y - 2]] : [['M', x - 26, y + 8], ['Q', x, y - 20, x + 26, y + 8]], null, TINTA, G.lw * 1.05); return; }
  const c = G.ctx; c.save(); c.beginPath(); c.ellipse(x, y, r, r * ab, 0, 0, TAU); c.clip();
  el(x, y, r, r, '#ffffff', null); const [dx, dy] = o.olhar || [0, 0]; const k = r / 33;
  el(x + dx * 11, y + dy * 11, 19 * k, 19 * k, o.iris || '#7a4a2b', TINTA, 3); el(x + dx * 11, y + dy * 11, 10 * k, 10 * k, '#1d1730', null);
  el(x + dx * 11 + 7 * k, y + dy * 11 - 8 * k, 6 * k, 6 * k, '#ffffff', null); el(x + dx * 11 - 6 * k, y + dy * 11 + 6 * k, 3 * k, 3 * k, '#ffffff', null);
  if (o.palpebra) { c.fillStyle = cor(sombra(o.pele, -.1)); c.fillRect(x - r, y - r, r * 2, r * 2 * o.palpebra); }
  c.restore(); el(x, y, r, r * ab, null, TINTA);
}
function boca(o) {
  const y = CY + 58, m = o.boca || 'sorriso', c = G.ctx;
  if (m === 'fala') { const k = clamp(o.voz || 0); if (k < .1) { curva([['M', -26, y], ['Q', 0, y + 14, 26, y]], null, TINTA); return; }
    const h = 10 + k * 36, w = 34 - k * 4; c.save(); c.beginPath(); c.moveTo(-w, y - 4); c.quadraticCurveTo(0, y - 12, w, y - 4); c.quadraticCurveTo(w * .8, y + h, 0, y + h); c.quadraticCurveTo(-w * .8, y + h, -w, y - 4); c.closePath(); pinta('#8e2335', null); c.clip(); el(0, y + h + 4, 24, 16, '#ff7d85', null); rr(-30, y - 14, 60, 15, 3, '#ffffff', null); if (o.janela) rr(4, y - 14, 13, 17, 1, '#8e2335', null); c.restore();
    curva([['M', -w, y - 4], ['Q', 0, y - 12, w, y - 4], ['Q', w * .8, y + h, 0, y + h], ['Q', -w * .8, y + h, -w, y - 4], ['Z']], null, TINTA); }
  else if (m === 'riso') { curva([['M', -46, y - 12], ['Q', 0, y - 2, 46, y - 12], ['Q', 38, y + 40, 0, y + 40], ['Q', -38, y + 40, -46, y - 12], ['Z']], '#b32d42', TINTA); curva([['M', -40, y - 8], ['Q', 0, y, 40, y - 8], ['L', 36, y + 6], ['Q', 0, y + 13, -36, y + 6], ['Z']], '#ffffff', null); el(0, y + 31, 19, 8, '#ff7d85', null); }
  else if (m === 'perfeito') { curva([['M', -52, y - 12], ['Q', 0, y + 2, 52, y - 12], ['Q', 44, y + 28, 0, y + 29], ['Q', -44, y + 28, -52, y - 12], ['Z']], '#ffffff', TINTA); curva([['M', -46, y + 5], ['Q', 0, y + 17, 46, y + 5]], null, '#c9cfe2', 3); for (let i = -2; i <= 2; i++) linha(i * 17, y - 3, i * 16, y + 23, '#c9cfe2', 3); }
  else if (m === 'triste') curva([['M', -30, y + 14], ['Q', 0, y - 14, 30, y + 14]], null, TINTA);
  else if (m === 'neutro') linha(-22, y + 3, 22, y + 3);
  else if (m === 'o') el(0, y + 6, 14, 18, '#8e2335', TINTA);
  else if (m === 'grito') { el(0, y + 16, 36, 40, '#8e2335', TINTA); el(0, y + 42, 20, 11, '#ff7d85', null); }
  else if (m === 'torta') curva([['M', -26, y + 6], ['Q', -4, y - 8, 8, y + 4], ['Q', 18, y + 12, 28, y + 2]], null, TINTA);
  else curva([['M', -36, y - 6], ['Q', 0, y + 26, 36, y - 6]], null, TINTA);
}
const SARDAS = []; for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1; SARDAS.push([s * (22 + rnd(i) * 78), CY + 12 + (rnd(i + 90) - .35) * 62, 4 + rnd(i + 5) * 3.4]); }
for (let i = 0; i < 7; i++) SARDAS.push([(rnd(i + 200) - .5) * 100, CY - 66 + rnd(i + 210) * 20, 4]);

function orelhas(o) {
  const s = o.orelha || 1, ab = s > 1.3, mx = o.mexe || 0;
  for (const d of [-1, 1]) em(d * 112, CY + 8, 1, () => { const w = ab ? 40 * s : 20 * s, h = ab ? 44 * s : 27 * s, x = d * (ab ? w * .62 : 6);
    el(x, ab ? -8 : 0, w, h, o.pele, TINTA); el(x + d * 2, ab ? -6 : 0, w * .55, h * .58, sombra(o.pele, -.17), null); }, d * mx);
}
function cabeloTras(o) {
  const h = o.cabelo, f = o.corCabelo || '#3a2230';
  if (h === 'nina') for (const d of [-1, 1]) { cachos(d * 98, CY - 118, 44, 42, 9, 24, f); }
  if (h === 'black') { const k = o.volume || 1; cachos(0, CY - 105 * k, 205 * k, 172 * k, 15, 58 * k, f); }
  if (h === 'mae') curva([['M', -126, CY - 40], ['C', -190, CY + 40, -168, CY + 130, -150, CY + 168], ['Q', -110, CY + 190, -70, CY + 160], ['L', 70, CY + 160], ['Q', 110, CY + 190, 150, CY + 168], ['C', 168, CY + 130, 190, CY + 40, 126, CY - 40], ['Z']], f, TINTA);
  if (h === 'dona') { cachos(0, CY - 190, 70, 78, 10, 30, f); el(0, CY - 120, 84, 44, f, TINTA); }
}
function calota(f, y = -36, lados = 0) { curva([['M', -121, CY + 6 + lados], ['C', -134, CY - 150, 134, CY - 150, 121, CY + 6 + lados], ['Q', 104, CY + y, 60, CY + y - 26], ['Q', 0, CY + y - 44, -60, CY + y - 26], ['Q', -104, CY + y, -121, CY + 6 + lados], ['Z']], f, TINTA); }
function cabeloFrente(o) {
  const h = o.cabelo, f = o.corCabelo || '#3a2230', c2 = sombra(f, .18);
  if (h === 'nina') { calota(f, -62, -34);  for (const d of [-1, 1]) { el(d * 76, CY - 92, 15, 15, '#ffd23f', TINTA); } rolinhos(-98, CY - 118, 44, 40, 6, c2); rolinhos(98, CY - 118, 44, 40, 6, c2); linha(0, CY - 112, 0, CY - 84, c2, 5); }
  if (h === 'black') { const k = o.volume || 1; calota(f, -30, 26); rolinhos(0, CY - 175 * k, 195 * k, 78 * k, 24, c2); for (const d of [-1, 1]) rolinhos(d * 190 * k, CY - 40 * k, 40 * k, 80 * k, 5, c2); }
  if (h === 'liso') { curva([['M', -122, CY + 14], ['C', -140, CY - 120, -60, CY - 142, 20, CY - 134], ['C', 118, CY - 128, 132, CY - 60, 122, CY + 14], ['Q', 112, CY - 40, 92, CY - 60], ['Q', 10, CY - 38, -70, CY - 84], ['Q', -108, CY - 50, -122, CY + 14], ['Z']], f, TINTA); curva([['M', -66, CY - 88], ['Q', 10, CY - 66, 92, CY - 76]], null, c2, 6); curva([['M', -44, CY - 108], ['Q', 20, CY - 90, 84, CY - 98]], null, '#ffffff', 7); }
  if (h === 'mae') { curva([['M', -126, CY + 40], ['C', -150, CY - 140, 140, CY - 160, 126, CY + 40], ['Q', 116, CY - 30, 40, CY - 74], ['Q', -40, CY - 20, -108, CY - 28], ['Q', -118, CY, -126, CY + 40], ['Z']], f, TINTA); curva([['M', 36, CY - 84], ['Q', -30, CY - 50, -92, CY - 48]], null, c2, 6); }
  if (h === 'boina') { G.ctx.translate(0, -22); for (const d of [-1, 1]) el(d * 108, CY - 26, 18, 30, '#eceaf2', TINTA); curva([['M', -128, CY - 52], ['C', -160, CY - 160, 130, CY - 178, 132, CY - 58], ['Q', 0, CY - 92, -128, CY - 52], ['Z']], f, TINTA); curva([['M', -20, CY - 78], ['Q', 90, CY - 84, 158, CY - 44], ['Q', 70, CY - 44, -20, CY - 60], ['Z']], sombra(f, -.2), TINTA); el(0, CY - 142, 11, 8, f, TINTA); G.ctx.translate(0, 22); }
  if (h === 'dona') { calota(f, -30); brilho(58, CY - 172, 30, '#ffd23f', .3); curva([['M', -60, CY - 88], ['Q', 0, CY - 112, 60, CY - 88]], null, c2, 6); }
  if (h === 'curto') { calota(f, -38); }
  if (h === 'topete') { calota(f, -40); curva([['M', -66, CY - 104], ['C', -70, CY - 176, 0, CY - 208, 62, CY - 176], ['C', 84, CY - 160, 62, CY - 136, 40, CY - 146], ['C', 52, CY - 116, 20, CY - 92, -10, CY - 92], ['Z']], f, TINTA); curva([['M', -38, CY - 118], ['C', -36, CY - 160, 8, CY - 176, 44, CY - 166]], null, c2, 7); }
  if (h === 'lados') for (const d of [-1, 1]) { el(d * 112, CY - 34, 24, 36, f, TINTA); el(d * 104, CY - 62, 18, 22, f, TINTA); }
  if (h === 'cartola') { calota('#2f2230', -40); rr(-92, CY - 290, 184, 210, 14, f, TINTA); rr(-90, CY - 128, 180, 36, 4, '#c4342c', TINTA, 5); rr(-150, CY - 96, 300, 30, 15, f, TINTA); linha(-62, CY - 262, -62, CY - 150, c2, 10); }
  if (h === 'quepe') { calota('#2f2230', -40); curva([['M', -128, CY - 74], ['L', -146, CY - 168], ['Q', 0, CY - 222, 146, CY - 168], ['L', 128, CY - 74], ['Z']], f, TINTA); rr(-128, CY - 100, 256, 34, 8, '#ffd23f', TINTA, 5); curva([['M', -104, CY - 70], ['Q', 0, CY - 96, 104, CY - 70], ['Q', 0, CY - 26, -104, CY - 70], ['Z']], '#2b2440', TINTA); brilho(0, CY - 142, 34, '#ffd23f', .2); }
  if (h === 'fedora') { calota('#2f2230', -40); curva([['M', -104, CY - 84], ['C', -116, CY - 200, -40, CY - 216, 0, CY - 182], ['C', 40, CY - 216, 116, CY - 200, 104, CY - 84], ['Z']], f, TINTA); rr(-106, CY - 122, 212, 38, 4, '#2b2440', TINTA, 4); curva([['M', -176, CY - 92], ['Q', 0, CY - 120, 176, CY - 92], ['Q', 120, CY - 50, 0, CY - 58], ['Q', -120, CY - 50, -176, CY - 92], ['Z']], f, TINTA); }
  if (h === 'touca') { curva([['M', -118, CY - 54], ['C', -110, CY - 190, 40, CY - 250, 150, CY - 180], ['C', 190, CY - 150, 196, CY - 90, 190, CY - 50], ['C', 160, CY - 110, 130, CY - 120, 118, CY - 54], ['Z']], f, TINTA); el(190, CY - 40, 26, 26, '#ffffff', TINTA); for (const [x, y] of [[-40, -130], [40, -160], [110, -150]]) brilho(x, CY + y, 24, '#fff6df', x); rr(-130, CY - 82, 260, 42, 21, '#ffffff', TINTA); }
  if (h === 'coque') { el(0, CY - 140, 46, 40, f, TINTA); calota(f, -34); }
  if (h === 'carteiro') { calota('#5b3a26', -34); curva([['M', -118, CY - 58], ['C', -128, CY - 160, 128, CY - 160, 118, CY - 58], ['Z']], '#2f6fd0', TINTA); curva([['M', -120, CY - 62], ['Q', 0, CY - 92, 120, CY - 62], ['Q', 0, CY - 20, -120, CY - 62], ['Z']], '#1f4c96', TINTA); rr(-24, CY - 124, 48, 32, 4, '#ffffff', TINTA, 4); }
  if (h === 'bombeiro') { curva([['M', -116, CY - 48], ['C', -130, CY - 180, 130, CY - 180, 116, CY - 48], ['Z']], '#e2483d', TINTA); rr(-150, CY - 66, 300, 30, 15, '#c4342c', TINTA); el(0, CY - 104, 26, 28, '#ffd23f', TINTA); }
}
function cabeca(o) {
  const c = G.ctx; c.save(); c.translate(0, -470); c.rotate(o.inclina || 0); c.translate(o.cx || 0, 470 + (o.cy || 0));
  if (!o.costas) cabeloTras(o); orelhas(o);
  if (o.costas) {
    el(0, CY, 122, 108, o.pele, TINTA);
    const f = o.corCabelo || '#3a2230';
    if (o.cabelo === 'black') { cachos(0, CY - 100, 205, 175, 15, 58, f); rolinhos(0, CY - 100, 200, 170, 28, sombra(f, .18)); }
    else { c.save(); c.beginPath(); c.ellipse(0, CY, 122, 108, 0, 0, TAU); c.clip(); c.fillStyle = cor(f); c.fillRect(-130, CY - 120, 260, 178); c.restore(); el(0, CY, 122, 108, null, TINTA); curva([['M', -108, CY + 50], ['Q', 0, CY + 82, 108, CY + 50]], f, null); }
    if (o.cabelo === 'nina') { for (const d of [-1, 1]) { cachos(d * 98, CY - 108, 46, 44, 9, 25, f); rolinhos(d * 98, CY - 108, 46, 42, 7, sombra(f, .18)); el(d * 72, CY - 76, 15, 15, '#ffd23f', TINTA); } linha(0, CY - 104, 0, CY + 62, sombra(f, .18), 6); }
    if (o.cabelo === 'boina') { c.save(); c.beginPath(); c.ellipse(0, CY, 122, 108, 0, 0, TAU); c.clip(); el(0, CY + 20, 125, 60, '#eceaf2', null); c.restore(); curva([['M', -128, CY - 40], ['C', -160, CY - 160, 160, CY - 160, 128, CY - 40], ['Z']], f, TINTA); }
    if (o.cabelo === 'liso') curva([['M', -70, CY - 80], ['Q', 0, CY - 100, 70, CY - 80]], null, '#ffffff', 6);
    c.restore(); return;
  }
  const q = o.queixo || 0;
  if (q > 0) curva([['M', -108, CY + 30], ['C', -110, CY + 130 + q * 150, 110, CY + 130 + q * 150, 108, CY + 30], ['Z']], o.pele, TINTA);
  el(0, CY, 122, 108, o.pele, q > 0 ? null : TINTA); if (q > 0) { c.beginPath(); c.ellipse(0, CY, 122, 108, 0, Math.PI * .9, TAU + Math.PI * .1); pinta(null); }
  // bochechas
  alfa(o.rubor ?? .4, () => { el(-74, CY + 36, 24, 15, '#ff7a7a', null); el(74, CY + 36, 24, 15, '#ff7a7a', null); });
  if (o.sardas) alfa(o.sardas, () => SARDAS.forEach(([x, y, r]) => el(x, y, r, r, '#a8562e', null)));
  olho(-47, CY - 8, o); olho(47, CY - 8, o);
  const sb = o.sobr || 0, sy = CY - 58 - (o.sobe || 0) + (o.finas ? 15 : 0), cs = o.corSobr || sombra(o.corCabelo && !['boina', 'carteiro', 'bombeiro'].includes(o.cabelo) ? o.corCabelo : '#4a3328', -.15);
  if (o.mono) { const f = o.corSobr2 || cs, m = o.mono; for (const [k, w] of [[TINTA, 34], [f, 22]]) curva([['M', -82, sy + 10 + sb * 10], ['Q', -48, sy - 16, -12, sy + 2 - sb * 14], ['Q', 0, sy + 8 - sb * 16, 12, sy + 2 - sb * 14], ['Q', 48, sy - 16, 82, sy + 10 + sb * 10]], null, k, w * m); }
  else for (const d of [-1, 1]) curva([['M', d * 24, sy - sb * 16], ['Q', d * 48, sy - 14, d * 74, sy + sb * 12]], null, o.corSobr2 || cs, G.lw * (o.finas ? .9 : 1.35));
  if (o.nariz) el(0, CY + 26, 26 * o.nariz, 20 * o.nariz, sombra(o.pele, -.06), TINTA); else curva([['M', -9, CY + 24], ['Q', 0, CY + 34, 10, CY + 24]], null, sombra(o.pele, -.35), G.lw * .8);
  boca(o);
  if (o.rugas) { for (const d of [-1, 1]) { curva([['M', d * 84, CY - 2], ['L', d * 100, CY - 10]], null, sombra(o.pele, -.3), 4); curva([['M', d * 84, CY + 10], ['L', d * 100, CY + 12]], null, sombra(o.pele, -.3), 4); curva([['M', d * 62, CY + 26], ['Q', d * 70, CY + 48, d * 60, CY + 66]], null, sombra(o.pele, -.3), 4); } curva([['M', -36, CY - 76], ['Q', 0, CY - 84, 36, CY - 76]], null, sombra(o.pele, -.3), 4); }
  if (o.pinta) el(-66, CY + 56, 8, 8, '#4a2a20', null);
  if (o.fino) for (const d of [-1, 1]) curva([['M', d * 4, CY + 44], ['Q', d * 34, CY + 34, d * 54, CY + 46], ['Q', d * 66, CY + 50, d * 66, CY + 36]], null, '#2b1c24', 9);
  if (o.charuto) { membro(38, CY + 64, 104, CY + 84, 20, '#8a5a3a', 5); el(108, CY + 85, 12, 13, '#ff8f3f', TINTA, 4); }
  if (o.cavanhaque) curva([['M', -20, CY + 100], ['Q', 0, CY + 92, 20, CY + 100], ['Q', 26, CY + 140, -6, CY + 168], ['Q', 2, CY + 140, -20, CY + 100], ['Z']], o.cavanhaque, TINTA);
  if (o.brinco) for (const d of [-1, 1]) el(d * 128, CY + 50, 15, 15, null, '#d98a1a', 9);
  if (o.oculos) { for (const d of [-1, 1]) el(d * 47, CY - 8, 43, 43, 'rgba(255,255,255,.12)', '#5b3a26', 7); linha(-6, CY - 10, 6, CY - 10, '#5b3a26', 7); }
  if (o.bigode) em(o.bigX || 0, CY + 42 + (o.bigY || 0), 1, () => curva([['M', 0, -8], ['C', -30, -28, -64, -4, -80, 12], ['C', -50, 26, -16, 20, 0, 8], ['C', 16, 20, 50, 26, 80, 12], ['C', 64, -4, 30, -28, 0, -8], ['Z']], o.bigode, TINTA), o.bigR || 0);
  if (o.oculo) { el(47, CY - 8, 42, 42, 'rgba(255,255,255,.12)', '#d9a52b', 8); curva([['M', 86, CY + 8], ['Q', 122, CY + 70, 104, CY + 130]], null, '#d9a52b', 4); }
  if (o.lagrima) { const k = o.lagrima; curva([['M', 56, CY + 28 + k * 30], ['Q', 42, CY + 54 + k * 30, 56, CY + 58 + k * 30], ['Q', 70, CY + 54 + k * 30, 56, CY + 28 + k * 30], ['Z']], '#9fdcff', TINTA, 4); }
  if (o.pingos) for (let i = 0; i < 7; i++) { const k = (o.pingos * 1.4 + rnd(i)) % 1; el(-110 + i * 36, CY - 60 + k * 190, 7, 11, '#a9e6ff', '#4a9cc9', 3); }
  cabeloFrente(o); c.restore();
}
// ---------- corpo ----------
function braco(o, d) {
  const [a1, a2] = (d < 0 ? o.be : o.bd) || [.22, .08], x0 = d * 84, y0 = -404, u = 92, v = 84;
  const x1 = x0 + d * Math.sin(a1) * u, y1 = y0 + Math.cos(a1) * u, x2 = x1 + d * Math.sin(a2) * v, y2 = y1 + Math.cos(a2) * v;
  membro(x1, y1, x2, y2, 34, o.mangaLonga ? o.manga || o.roupa : o.pele); el(x2, y2, 25, 25, o.pele, TINTA);
  membro(x0, y0, x1, y1, 50, o.manga || o.roupa); linha(x0 + d * 8, y0 + 8, mix(x0, x1, .6) + d * 8, mix(y0, y1, .6), sombra(o.manga || o.roupa, .22), 9);
  if (o.naMao && d === (o.ladoMao || 1)) em(x2, y2, 1, o.naMao);
}
// o: ver usos em cenas.js. Origem = chão entre os pés; altura ~ 690
function boneco(x, y, s, o) {
  em(x, y, s, () => {
    const p = o.passo, bal = o.t !== undefined ? Math.sin(o.t * 2.6 + (o.fase || 0)) * 3 : 0;
    const salto = p !== undefined ? -Math.abs(Math.sin(p)) * 14 : 0;
    if (!o.semSombra) alfa(.18, () => el(0, 2, 130, 20, '#1d1730', null));
    G.ctx.translate(0, salto + (o.pulo || 0));
    // pernas
    if (!o.vestidoLongo && !o.semPernas) for (const d of [-1, 1]) { const w = p !== undefined ? Math.sin(p + (d > 0 ? Math.PI : 0)) : 0, px = d * 38 + w * 34, py = -18 - Math.max(0, w) * 26;
      membro(d * 36, -210, px, py - 14, 46, o.short ? o.pele : o.calca); if (o.short) membro(d * 36, -212, d * 38, -140, 58, o.calca);
      if (o.descalco) el(px + (o.costas ? 0 : d * 6), py + 4, 34, 17, o.pele, TINTA); else { rr(px - 34 + (o.costas ? 0 : d * 6), py - 12, 68, 32, 15, o.sapato || '#ff8f8f', TINTA); rr(px - 30 + (o.costas ? 0 : d * 6), py + 9, 60, 9, 4, '#ffffff', null); } }
    G.ctx.translate(0, bal);
    if (o.costas) { braco(o, -1); braco(o, 1); }
    const bg = o.barriga || 0;
    if (o.vestidoLongo) curva([['M', -80, -440], ['Q', -84, -200, -140, -8], ['Q', 0, 18, 140, -8], ['Q', 84, -200, 80, -440], ['Z']], o.roupa, TINTA);
    else if (o.vestido) curva([['M', -84, -440], ['Q', -92, -300, -132, -150], ['Q', 0, -128, 132, -150], ['Q', 92, -300, 84, -440], ['Z']], o.roupa, TINTA);
    else { curva([['M', -62, -452], ['L', 62, -452], ['Q', 102, -446, 104, -396], ['C', 108 + bg * 90, -330, 104 + bg * 100, -196, 66, -192], ['L', -66, -192], ['C', -104 - bg * 100, -196, -108 - bg * 90, -330, -104, -396], ['Q', -102, -446, -62, -452], ['Z']], o.roupa, TINTA); }
    if (o.listra) { const c = G.ctx; c.save(); c.beginPath(); c.roundRect(-100, -449, 200, 254, 40); c.clip(); for (let i = 0; i < 4; i++) { c.fillStyle = cor(o.listra); c.fillRect(-110, -424 + i * 62, 220, 24); } c.restore(); }
    if (o.jardineira) { const f = o.jardineira; curva([['M', -101, -300], ['L', 101, -300], ['Q', 104, -196, 66, -192], ['L', -66, -192], ['Q', -104, -196, -101, -300], ['Z']], f, TINTA); if (!o.costas) { rr(-60, -384, 120, 100, 14, f, TINTA); rr(-32, -350, 64, 44, 10, sombra(f, .15), TINTA, 4); } else { linha(-50, -300, 40, -446, f, 24); linha(50, -300, -40, -446, f, 24); } if (!o.costas) for (const d of [-1, 1]) { linha(d * 50, -376, d * 56, -446, TINTA, 34); linha(d * 50, -376, d * 56, -446, f, 20); el(d * 48, -368, 10, 10, '#ffd23f', TINTA, 4); } }
    if (o.gola) curva([['M', -46, -450], ['L', 0, -400], ['L', 46, -450], ['Z']], o.gola, TINTA);
    if (o.avental) { rr(-62, -390, 124, 196, 20, o.avental, TINTA); }
    if (o.colar) el(0, -418, 15, 15, '#ffd23f', TINTA);
    if (!o.costas && !o.bracosFrente) { braco(o, -1); braco(o, 1); }
    cabeca(o);
    if (o.bracosFrente && !o.costas) { braco(o, -1); braco(o, 1); }
  });
}
// ---------- elenco ----------
const NINA = { pele: '#c98a5e', cabelo: 'nina', corCabelo: '#3a2230', roupa: '#ff8f3f', listra: '#ffc07a', jardineira: '#4560b8', calca: '#4560b8', orelha: .95, mono: 1, sapato: '#ffd23f', iris: '#7a4a2b' };
const NINA_PRAIA = { ...NINA, roupa: '#ff5d73', listra: '#ffffff', jardineira: null, calca: '#4560b8', short: true, descalco: true };
const PAI = { pele: '#9b5f3c', cabelo: 'black', corCabelo: '#33202c', roupa: '#3fa77a', gola: '#ffffff', calca: '#6b5444', orelha: .95, sapato: '#8a5a3a', iris: '#5b3520' };
const PAI_LISO = { ...PAI, cabelo: 'liso' };
const PAI_PRAIA = { ...PAI, roupa: '#3fa77a', gola: null, calca: '#f2b134', short: true, descalco: true };
const MAE = { pele: '#f0b48c', cabelo: 'mae', corCabelo: '#c9502b', roupa: '#8f6ad8', vestido: true, calca: '#f0b48c', orelha: .9, sardas: 1, sapato: '#5b3f9e', iris: '#3f8a5c' };
const AVO = { pele: '#a96c46', cabelo: 'boina', corCabelo: '#6d8a57', roupa: '#d9a441', gola: '#f7ead0', mangaLonga: true, calca: '#5a6278', orelha: .95, mono: 1.05, bigode: '#eceaf2', corSobr2: '#f4f2f8', sapato: '#5b3a26', iris: '#6b4a2b' };
const DONA = { pele: '#ead2c4', cabelo: 'dona', corCabelo: '#6b3f8f', roupa: '#1f5b57', vestidoLongo: true, mangaLonga: true, calca: '#1f5b57', orelha: .8, oculo: true, colar: true, iris: '#7a58b8', rubor: .15, palpebra: .28 };
const PELES = ['#c98a5e', '#8a5535', '#f0b48c', '#a96c46', '#d9a17a', '#7a4a30'], ROUPAS = ['#e2574c', '#4b8fd6', '#f2b134', '#7bb661', '#c86bb0', '#5fb7b0', '#8c78d6', '#ef8a4b'];
function banhista(i, extra) { return { pele: PELES[i % 6], cabelo: 'liso', corCabelo: '#2f2230', roupa: ROUPAS[(i * 3 + 1) % 8], calca: ROUPAS[(i * 5 + 4) % 8], short: true, descalco: true, boca: 'perfeito', orelha: 1, fase: i, sobr: 0, iris: '#5b3520', ...extra }; }

// ---------- objetos ----------
function item(q, t = 0, extra) { // desenhado em ~200x200 centrado
  if (q === 'cabelo') { cachos(0, 0, 58, 50, 11, 20, '#33202c'); rolinhos(0, 0, 56, 48, 9, '#6a4a5c'); }
  if (q === 'liso') curva([['M', -70, 40], ['C', -90, -60, 90, -80, 70, 40], ['Q', 40, -10, -20, -20], ['Q', -60, 0, -70, 40], ['Z']], '#33202c', TINTA);
  if (q === 'ruivo') { curva([['M', -60, 50], ['C', -90, -80, 90, -80, 60, 50], ['Q', 40, -10, 0, -14], ['Q', -40, -10, -60, 50], ['Z']], '#c9502b', TINTA); }
  if (q === 'sardas') for (let i = 0; i < 14; i++) { const a = i * 2.4 + t * .5, d = 14 + (i % 5) * 13; el(Math.cos(a) * d, Math.sin(a * 1.1) * d, 8, 8, '#c9682f', TINTA, 3); }
  if (q === 'sobr') for (const [k, w] of [[TINTA, 40], ['#f4f2f8', 27]]) curva([['M', -66, 14], ['Q', -36, -22, -8, 4], ['Q', 0, 10, 8, 4], ['Q', 36, -22, 66, 14]], null, k, w);
  if (q === 'nariz') { el(0, 8, 46, 36, '#e09a78', TINTA); el(-16, 24, 8, 6, '#8a4a38', null); el(16, 24, 8, 6, '#8a4a38', null); el(-10, -8, 12, 7, '#ffffff', null); }
  if (q === 'bigode') curva([['M', 0, -8], ['C', -30, -30, -64, -4, -74, 14], ['C', -50, 28, -16, 22, 0, 8], ['C', 16, 22, 50, 28, 74, 14], ['C', 64, -4, 30, -30, 0, -8], ['Z']], '#8a5a2b', TINTA);
  if (q === 'queixo') curva([['M', -56, -24], ['C', -56, 70, 56, 70, 56, -24], ['Z']], '#f0b48c', TINTA);
  if (q === 'barriga') { el(0, 0, 56, 52, '#e0a07a', TINTA); el(0, 12, 6, 8, '#8a4a38', null); }
  if (q === 'olho') { rOlhoItem(-28); rOlhoItem(28); }
  if (q === 'boca') { curva([['M', -56, 0], ['Q', -24, -30, 0, -14], ['Q', 24, -30, 56, 0], ['Q', 0, 48, -56, 0], ['Z']], '#e0586a', TINTA); linha(-44, 0, 44, 0, TINTA, 4); }
  if (q === 'voz') { for (let i = -5; i <= 5; i++) { const h = 14 + Math.abs(Math.sin(t * 6 + i * 1.3)) * 44 * (1 - Math.abs(i) / 8); linha(i * 13, -h, i * 13, h, (extra || '#ffd23f'), 8); } }
}
function rOlhoItem(x) { el(x, 0, 26, 26, '#ffffff', TINTA); el(x, 0, 13, 13, '#4b8fd6', TINTA, 3); el(x + 4, -5, 4, 4, '#ffffff', null); }
function globo(x, y, s, q, o = {}) { // origem no pé do globo; ~ 220 de largura
  em(x, y, s, () => {
    const c = G.ctx;
    if (o.luz) luz(0, -125, 260, '255,214,110', o.luz * .55);
    rr(-74, -34, 148, 34, 10, '#8a5a3a', TINTA); rr(-58, -52, 116, 22, 8, '#a8744c', TINTA);
    el(0, -140, 98, 98, o.luz ? '#fff0c2' : '#bfe0e6', null);
    c.save(); c.beginPath(); c.arc(0, -140, 96, 0, TAU); c.clip(); if (!o.vazio) em(0, -136 + Math.sin((o.t || 0) * 2 + x) * 5, o.itemS || .92, () => item(q, o.t, o.corVoz)); if (o.poeira) alfa(o.poeira, () => { c.fillStyle = cor('#b9ab98'); c.fillRect(-100, -240, 200, 200); }); c.restore();
    el(0, -140, 98, 98, 'rgba(255,255,255,.10)', TINTA); c.beginPath(); c.arc(0, -140, 78, Math.PI * 1.08, Math.PI * 1.42); pinta(null, 'rgba(255,255,255,.85)', 11); el(46, -92, 9, 6, 'rgba(255,255,255,.6)', null);
    if (o.nome) { linha(52, -40, 92, -14, '#e8dcc0', 4); rr(64, -20, 112, 52, 6, '#fbf4e2', TINTA, 4); texto(o.nome, 120, 8, 36, '#3a2f52', null, 0, 'Caveat'); }
  }, o.rot || 0);
}
module.exports = { createCanvas, L, A, TAU, TINTA, G, clamp, mix, suave, sai, mola, faixa, rnd, cor, sombra, pinta, el, rr, poli, curva, linha, membro, em, alfa, cinza, texto, grad, fundo, luz, raios, brilho, estouro, cachos, rolinhos, boneco, cabeca, SARDAS, CY, NINA, NINA_PRAIA, PAI, PAI_LISO, PAI_PRAIA, MAE, AVO, DONA, PELES, ROUPAS, banhista, item, globo };
