"""Antes de gravar: prevê duração e custo pelo ritmo e preço reais da voz do urso (Gustavo). Números contam por extenso na duração."""
import json, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__))); le = lambda p: json.load(open(p))
EXT = {'61': 'sessenta e um', '24': 'vinte e quatro', '300': 'trezentas', '875': 'oitocentos e setenta e cinco', '2': 'dois', '8': 'oito', '10': 'dez', '45': 'quarenta e cinco', '1950': 'mil novecentos e cinquenta'}
fala = lambda s: re.sub(r'\d+', lambda m: EXT[m[0]], s)
R, U = le('roteiro.json'), le('../urso-soldado/roteiro.json'); txt = lambda x: ' '.join(r[2] for r in x)
k = le('../urso-soldado/tempos.json')['total'] / len(fala(txt(U))); t = 0; P = []
for i, (q, _, s) in enumerate(R):
    a = t
    for w in fala(s).split(): d = (len(w) + 1) * k; P.append(dict(w=w, f=i, q=q, a=round(t, 3), z=round(t + d * .93, 3))); t += d
    print(f'{a:5.1f}-{t:5.1f} {i:2d} {s}')
json.dump(dict(total=round(t, 3), estimado=True, palavras=P), open('tempos.json', 'w'), ensure_ascii=False)
print(len(txt(R)), 'letras ->', round(len(txt(R)) * 699 / len(txt(U))), 'créditos previstos')
