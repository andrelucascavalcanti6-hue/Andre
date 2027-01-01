"""Antes de gravar: estima tempos.json a partir de roteiro.json (3 palavras/s dentro da frase + pausas) e o custo da voz."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); R = json.load(open('roteiro.json')); t = 0; P = []
for i, (q, pausa, fr) in enumerate(R):
    t += pausa
    for w in fr.split(): P.append(dict(w=w, f=i, q=q, a=round(t, 3), z=round(t + 1/3, 3))); t += 1/3
    print(f"{P[-len(fr.split())]['a']:5.1f}-{t:5.1f} {i:2d} {fr}")
json.dump(dict(total=round(t + .8, 3), estimado=True, palavras=P), open('tempos.json', 'w'), ensure_ascii=False)
n = len(' '.join(r[2] for r in R)); print(len(P), 'palavras', n, 'letras', round(n * .8), 'créditos (conta nossa)')
