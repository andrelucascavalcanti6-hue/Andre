// node comparar.js : tabela dos resultados reais (resultados.json, fora do git). Campo ausente = não medido, mostrado como "-".
const fs = require('fs'), path = require('path'), R = JSON.parse(fs.readFileSync(path.join(__dirname, 'resultados.json'), 'utf8'));
const n = (x, c = 1) => (x === undefined || Number.isNaN(x) ? '-' : +x.toFixed(c));
console.table(R.map(r => ({ video: r.video, 'horas no ar': r.horas, views: r.views, 'pulados %': n(r.pulados), 'assistido %': n(r.medio / r.dur * 100), 'views/pessoa': n(r.views / r.pessoas), 'seg/pessoa': n(r.medio * r.views / r.pessoas), 'compart %': n(r.compart), 'seguid/mil': n(r.seguidores / r.pessoas * 1000), 'ret 3/10/30/60': (r.ret || []).join('/') || '-' })));
