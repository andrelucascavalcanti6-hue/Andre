// Mede o ritmo de um desenho: node medir-ritmo.js <pasta> [...]   (só lê tempos.json e cenas.js)
const path = require('path');
for (const d of process.argv.slice(2)) {
  const C = require(path.resolve(d, 'cenas.js')), J = C.tempos || require(path.resolve(d, 'tempos.json')), P = C.P, W = J.palavras, r = (x) => +x.toFixed(2);
  const dur = P.map((p) => [p.z - p.a, p.a]).sort((a, b) => b[0] - a[0]); const sil = W.slice(1).map((w, i) => [w.a - W[i].z, W[i].z]).sort((a, b) => b[0] - a[0]);
  console.log(JSON.stringify({ desenho: path.basename(path.resolve(d)), total: r(J.total), planos: P.length, planoMedio: r(J.total / P.length), primeiroCorte: r(P[1].a), cortesEm10s: P.filter((p) => p.a > 0 && p.a < 10).length, planosMaisLongos: dur.slice(0, 4).map(([x, a]) => `${r(x)}s em ${r(a)}`), palavras: W.length, palavrasPorSegundo: r(W.length / J.total), primeiraFraseAcaba: r(W.filter((w) => w.f === W[0].f && w.b === W[0].b).pop().z), silenciosMaiores: sil.slice(0, 4).map(([x, a]) => `${r(x)}s em ${r(a)}`), aposUltimaPalavra: r(J.total - W[W.length - 1].z) }, null, 1));
}
