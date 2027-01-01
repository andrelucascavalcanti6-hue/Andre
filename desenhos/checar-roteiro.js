// node checar-roteiro.js <pasta> : reprova roteiro com buraco entre viradas, pausa demais ou fala lenta.
// Lê tempos.json e viradas.json (números das frases, a partir de 0, em que a situação muda de verdade).
const fs = require('fs'), path = require('path');
const d = process.argv[2], le = f => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const { total, palavras } = le('tempos.json'), viradas = le('viradas.json'), F = [];
for (const p of palavras) { const f = (F[p.f] ??= { a: p.a, t: [] }); f.z = p.z; f.t.push(p.w); }
const erros = [], ok = (c, m) => { console.log((c ? 'ok    ' : 'ERRO  ') + m); if (!c) erros.push(m); };
if (!viradas.length || viradas.some(i => !F[i])) { console.error('viradas.json vazio ou com frase que não existe'); process.exit(2); }
const s = x => x.toFixed(1) + ' s', T = viradas.map(i => F[i].a);
const segunda = T.find(t => t > 3); ok(segunda !== undefined && segunda <= 8, `segunda virada em ${segunda === undefined ? 'nunca' : s(segunda)} (máximo 8 s)`);
let pior = [0, 0, 0]; [...T, total].forEach((t, i, L) => { const a = i ? L[i - 1] : 0; if (t - a > pior[0]) pior = [t - a, a, t]; });
ok(pior[0] <= 10, `maior trecho sem virada: ${s(pior[0])}, de ${s(pior[1])} a ${s(pior[2])} (máximo 10 s)`);
const fala = F.reduce((n, f) => n + f.z - f.a, 0) / total; ok(fala >= .8, `fala ocupa ${Math.round(fala * 100)}% do vídeo (mínimo 80%)`);
const r = palavras.length / total; ok(r >= 2.5, `${r.toFixed(2)} palavras/s (mínimo 2,5; meta 2,8)`);
ok(total >= 62 && total <= 65, `duração ${s(total)} (62 a 65 s)`);
if (pior[0] > 10) console.log('\nFrases dentro do buraco:\n' + F.filter(f => f.a > pior[1] && f.a < pior[2]).map(f => `  ${s(f.a)}  ${f.t.join(' ')}`).join('\n'));
process.exit(erros.length ? 1 : 0);
