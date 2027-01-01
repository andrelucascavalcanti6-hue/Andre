// node render.js foto <pasta> [t1 t2 ...]   → quadros soltos (sem tempos: um por plano)
// node render.js video <de> <ate> <saida.mp4> → trecho de vídeo mudo
const fs = require('fs'), { spawn } = require('child_process');
const D = require('../loja-do-espelho/desenho.js'), C = require('./cenas.js'), { G, L, A, texto, TINTA, mola } = D;
const FPS = 30;
// energia da voz a cada 10 ms, tirada do wav de 16 bits
const wav = fs.readFileSync(__dirname + '/saida/voz.wav'), ini = wav.indexOf('data') + 8, env = [];
for (let p = ini; p + 960 <= wav.length; p += 960) { let s = 0; for (let i = 0; i < 480; i += 4) { const v = wav.readInt16LE(p + i * 2) / 32768; s += v * v; } env.push(Math.sqrt(s / 120)); }
const pico = [...env].sort((a, b) => a - b)[Math.floor(env.length * .97)];
C.usaVoz((T) => { const i = Math.round(T * 100); let s = 0; for (let k = -2; k <= 2; k++) s += env[i + k] || 0; return Math.min(1, s / 5 / pico); });
// legenda: blocos curtos, palavra ativa colorida
const blocos = [];
for (const fr of C.porFrase) { let b = []; for (const w of fr) { b.push(w); const n = b.map((x) => x.w).join(' ').length; if (n >= 13 || b.length === 3 || /[.,:!?…]["”]?$/.test(w.w)) { blocos.push(b); b = []; } } if (b.length) blocos.push(b); }
const cv = D.createCanvas(L, A), ctx = cv.getContext('2d'); G.ctx = ctx;
function legenda(T) {
  let i = blocos.findIndex((b, k) => T >= b[0].a - .04 && T < Math.min(b[b.length - 1].z + .3, blocos[k + 1] ? blocos[k + 1][0].a - .04 : 1e9)); if (i < 0) return;
  const b = blocos[i], cor = { N: '#ffd94a', V: '#b8a4ff', B: '#7fe0a0', G: '#ffb02e' }[b[0].q]; let tam = 82; const m = () => { ctx.font = `${tam}px PoppinsB`; return b.map((w) => ctx.measureText(w.w).width); };
  let ls = m(), esp = tam * .27, tot = ls.reduce((a, c) => a + c, 0) + esp * (b.length - 1); if (tot > 940) { tam *= 940 / tot; ls = m(); esp = tam * .27; tot = ls.reduce((a, c) => a + c, 0) + esp * (b.length - 1); }
  let x = 540 - tot / 2; const e = .9 + .1 * mola((T - b[0].a + .04) / .22);
  ctx.save(); ctx.translate(540, 1570); ctx.scale(e, e); ctx.translate(-540, -1570);
  const at = b.reduce((k, w, j) => (T >= w.a - .04 ? j : k), 0);
  b.forEach((w, j) => { ctx.shadowColor = 'rgba(20,10,40,.45)'; ctx.shadowOffsetY = 7; ctx.shadowBlur = 0; texto(w.w, x, 1570, tam, '#ffffff', TINTA, 24, 'PoppinsB', 'left'); ctx.shadowColor = 'transparent'; ctx.shadowOffsetY = 0; texto(w.w, x, 1570, tam, j === at ? cor : '#fffaf0', null, 0, 'PoppinsB', 'left'); x += ls[j] + esp; });
  ctx.restore();
}
function quadro(T) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; C.desenha(T); legenda(T); const f = C.tempos.total - T; if (f < .5) { ctx.fillStyle = `rgba(20,10,40,${1 - f / .5})`; ctx.fillRect(0, 0, L, A); } }
module.exports = { quadro, blocos };
if (require.main === module) {
  const [, , modo, ...r] = process.argv;
  if (modo === 'foto') { fs.mkdirSync(r[0], { recursive: true }); const ts = r.length > 1 ? r.slice(1).map(Number) : C.P.map((p) => p.a + (p.z - p.a) * .6); ts.forEach((t, i) => { quadro(t); fs.writeFileSync(`${r[0]}/${String(i).padStart(3, '0')}.jpg`, cv.toBuffer('image/jpeg', 80)); }); console.log(ts.length, 'fotos'); }
  if (modo === 'video') (async () => {
    const a = Math.round(+r[0] * FPS), z = Math.round(+r[1] * FPS);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${L}x${A}`, '-r', FPS, '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-threads', '2', r[2]], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < z; f++) { quadro(f / FPS); if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise((k) => ff.stdin.once('drain', k)); }
    ff.stdin.end(); await new Promise((k) => ff.on('close', k)); console.log('ok', r[2], z - a);
  })();
}
