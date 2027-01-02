"""Plateia simulada: 100 espectadores inventados diante do vídeo, décimo a décimo de segundo.
NÃO é previsão: tempos, falas e silêncios são medidos; notas de cena e pesos são julgamento nosso.
O nível geral é ajustado a saida/calibragem.json (fora do git: números do canal). Uso: python3 plateia.py"""
import json, re, numpy as np
J = json.load(open('tempos.json')); CAL = json.load(open('saida/calibragem.json')); DT = .1
P = [(n, float(t)) for n, t in re.findall(r'\["(\w+)", ([\d.]+), \d+\]', open('cenas.ts').read())]
# notas de cena 0-3: (curiosidade, humor, emoção)
NOTA = dict(capa=(3,1,0), dorme=(1,1,0), h24=(2,0,0), olha=(2,1,0), acorda=(2,2,0), escutar=(2,3,0), xicara=(1,3,0), fala=(1,3,0), falo=(1,2,0), racao=(1,3,0), escond=(1,3,0), esperar=(0,2,0), corre=(1,2,1), vento=(0,1,1), amigo=(1,2,0), amigo2=(1,3,0), cama=(1,0,1), percebo=(1,0,2), chega=(1,0,2), chora=(1,0,3), fico=(0,0,2), aqui=(0,0,3), abraco=(0,0,3), hora=(3,0,2), qualquer=(2,0,2), quando=(2,0,3), parte=(1,0,3), inteira=(1,0,3), meianoite=(2,0,2), tenta=(3,0,3), teamo=(1,0,3), lambe=(0,1,3), colo=(0,0,2), fim=(0,0,2))
def video(palavras, planos, total):
    """devolve as curvas de cada instante: silêncio acumulado, idade do plano, notas"""
    n = int(round(total / DT)); t = np.arange(n) * DT; sil = np.zeros(n); idade = np.zeros(n); nota = np.zeros((n, 3))
    for i, x in enumerate(t):
        if any(a <= x < z for a, z in palavras): sil[i] = 0
        else: sil[i] = x - max([z for a, z in palavras if z <= x], default=0)
        k = max(j for j, p in enumerate(planos) if p[1] <= x + 1e-6); idade[i] = x - planos[k][1]; nota[i] = NOTA[planos[k][0]]
    return dict(t=t, sil=sil, idade=idade, nota=nota, total=total)
FAIXAS = [('criança', 7, 12, 14), ('adolescente', 13, 17, 18), ('jovem', 18, 29, 24), ('adulto', 30, 44, 22), ('meia-idade', 45, 59, 13), ('idoso', 60, 78, 9)]
NOMES = 'Ana Bia Caio Davi Enzo Fábio Gabi Hugo Iara João Kauã Lia Malu Nina Otto Pedro Rita Sara Téo Vera Alice Bruno Cida Diego Elis Flávia Guto Helena Igor Jade Léo Marta Nando Olga Paulo Raul Selma Tati Ugo Vitor Zeca Aline Beto Clara Dora Edu Fátima Gil Heitor Inês Jonas Lara Mauro Neide Oscar Priscila Renan Sônia Túlio Valéria Yuri Amanda Benício Célia Dante Ester Felipe Graça Henrique Isa Júlia Luan Miguel Noemi Otávio Patrícia Rafael Samuel Teresa Vanda Wilson Zilda Artur Bela Ciro Débora Emílio Francisca Gael Hilda Ícaro Juca Lívia Murilo Nair Orlando Pietra Rosa Saulo Tereza'.split()
def plateia(R):
    G = []
    for f, a, z, q in FAIXAS:
        for _ in range(q):
            imp = dict(zip([x[0] for x in FAIXAS], (1.0, 1.35, 1.2, 1.0, .8, .6)))[f] * R.lognormal(0, .3); c = R.random()
            G.append(dict(faixa=f, idade=int(R.integers(a, z + 1)), imp=imp, cao='tem' if c < .5 else 'perdeu' if c < .68 else 'não tem', quer=str(R.choice(['rir', 'se emocionar', 'qualquer coisa'], p=[.55, .15, .3] if f in ('criança', 'adolescente') else [.35, .3, .35])), som=bool(R.random() > .25), blocos=str(R.choice(['gosta', 'tanto faz', 'acha infantil'], p=[.7, .25, .05] if f == 'criança' else [.4, .4, .2] if f == 'adolescente' else [.12, .55, .33]))))
    o = R.permutation(len(NOMES)); assert len(G) == len(NOMES) == 100
    for g, k in zip(G, o): g['nome'] = NOMES[k]
    return G
RAZ = ['Não parou no começo', 'Achou infantil', 'O cachorro demorou a falar', 'Silêncio ou cena parada', 'Veio rir e ficou triste', 'Doeu: lembrou do próprio cachorro', 'Já sabia como ia terminar', 'Distração, cansaço', 'Sem som, perdeu a graça']
PESO = dict(comeco=.42, infantil=.10, demora=.05, parado=.045, tom=.03, dor=.02, previsivel=.018, base=.011, mudo=.012)
def risco(g, V, W):
    """risco por segundo de sair, um por motivo"""
    t, s = V['t'], V['sil']; cur, hum, emo = V['nota'].T; fala = V['fala_cao']; i = g['imp']
    liga = {'tem': .7, 'perdeu': .75, 'não tem': 1.3}[g['cao']]; prende = np.exp(-.16 * cur - (.13 if g['quer'] != 'se emocionar' else .05) * hum - (.04 if g['quer'] == 'rir' else .15) * emo)
    ini = np.exp(-t / 1.3); r = np.zeros((len(RAZ), len(t)))
    r[0] = W['comeco'] * ini * i * liga
    r[1] = W['infantil'] * (np.exp(-t / 4) + .05) * {'gosta': 0, 'tanto faz': .15, 'acha infantil': 1}[g['blocos']]
    r[2] = W['demora'] * np.clip((t - 1.5) / 3, 0, 1) * (t < fala) * i * prende
    r[3] = W['parado'] * (np.clip((s - .7) / 1.2, 0, 1.6) + .35 * np.clip((V['idade'] - 2.5) / 2, 0, 1)) * i * prende * (1.5 if g['som'] is False else 1)
    r[4] = W['tom'] * (emo >= 1) * (hum == 0) * (g['quer'] == 'rir') * (1.5 if g['faixa'] in ('criança', 'adolescente') else .8) * np.exp(-np.clip(t - V['vira'], 0, 99) / 12)
    r[5] = W['dor'] * (emo >= 3) * (g['cao'] == 'perdeu')
    r[6] = W['previsivel'] * (t > V['vira'] + 12) * i * (cur <= 1)
    r[7] = W['base'] * i * prende * liga
    r[8] = W['mudo'] * (not g['som']) * prende
    return r
def ajusta(G, V, W):
    """ajusta só o nível (começo e resto) ao que o canal já teve; os lugares das quedas vêm do vídeo"""
    W = dict(W); k3 = int(3 / DT)
    for _ in range(14):
        S = np.array([np.exp(-np.cumsum(risco(g, V, W).sum(0)) * DT) for g in G]); p = 1 - S[:, k3].mean(); m = S.mean()
        W['comeco'] *= np.clip(CAL['pulados'] / max(p, 1e-3), .7, 1.4); f = np.clip(m / CAL['assistido'], .7, 1.4) ** 1.5
        for k in W:
            if k != 'comeco': W[k] *= f
    return W
def sessao(G, V, W, R):
    out = []
    for g in G:
        r = risco(g, V, W); S = np.exp(-np.cumsum(r.sum(0)) * DT); u = R.random(); k = int(np.searchsorted(-S, -u))
        if k >= len(S): out.append((None, V['total']))
        else: q = r[:, k] / r[:, k].sum(); out.append((int(R.choice(len(RAZ), p=q)), float(V['t'][k])))
    return out
pal = [(p['a'], p['z']) for p in J['palavras']]; ORIG = video(pal, P, J['total']); ORIG |= dict(fala_cao=7.5, vira=30.2)
def corta(pal, planos, total, a, z):
    """tira o trecho a–z do tempo"""
    m = lambda x: x if x <= a else max(a, x - (z - a)); q = [(m(x), m(y)) for x, y in pal if m(y) > m(x)]; pl = []
    for i, (n, x) in enumerate(planos):
        fim = planos[i + 1][1] if i + 1 < len(planos) else total
        if m(fim) - m(x) > .05: pl.append((n, m(x)))
    return q, pl, total - (z - a)
def variante(cortes=(), abre=False):
    q, pl, T = pal, P, J['total']
    for a, z in sorted(cortes, reverse=True): q, pl, T = corta(q, pl, T, a, z)
    d = sum(z - a for a, z in cortes if z <= 30.2); f, v = 7.5 - sum(z - a for a, z in cortes if z <= 7.5), 30.2 - d
    if abre:  # o cachorro diz "Finalmente! Agora você vai me escutar!" já na capa
        D = 2.75; q = [(x - 7.5, y - 7.5) for x, y in pal if 7.4 < x < 10.3] + [(x + D, y + D) for x, y in q]; pl = [('escutar', 0.)] + [(n, x + D) for n, x in pl]; T += D; f = 0; v += D
    return video(q, pl, T) | dict(fala_cao=f, vira=v)
SIL = [(29.4, 30.5), (41.6, 42.6), (56.9, 57.3), (62.3, 63.3)]; FIM = [(72.4, 74.3)]
VAR = {'Cachorro fala no segundo 0': variante(abre=True), 'Cortar os silêncios': variante(SIL), 'Encurtar o fim em 2 s': variante(FIM), 'As três juntas': variante(SIL + FIM, True)}
if __name__ == '__main__':
    R = np.random.default_rng(2027); G = plateia(R); W = ajusta(G, ORIG, PESO); res = sessao(G, ORIG, W, R)
    for g, (m, t) in zip(G, res):
        g['saiu'] = round(t, 1); g['motivo'] = None if m is None else RAZ[m]; g['cena'] = None if m is None else [n for n, x in P if x <= t + 1e-6][-1]
    # robustez: 200 plateias novas, pesos sorteados entre metade e o dobro
    zonas = [(0, 3), (3, 7.5), (7.5, 20.6), (20.6, 30.2), (30.2, 42.9), (42.9, 57.3), (57.3, 63.7), (63.7, 74.4)]; cur = []; zz = []; mo = []; gan = {k: [] for k in VAR}; ganS = {k: [] for k in VAR}; dens = []
    for s in range(200):
        r = np.random.default_rng(s); g2 = plateia(r); w = ajusta(g2, ORIG, {k: v * 2 ** r.uniform(-1, 1) for k, v in PESO.items()})
        rr = [risco(g, ORIG, w) for g in g2]; S = np.array([np.exp(-np.cumsum(x.sum(0)) * DT) for x in rr]); c = S.mean(0); cur.append(c); i = lambda x: min(len(c) - 1, int(x / DT))
        zz.append([(1 if a == 0 else c[i(a)]) - c[i(z)] for a, z in zonas]); dens.append([1 - (c[i(z)] / (1 if a == 0 else c[i(a)])) ** (1 / (z - a)) for a, z in zonas]); mo.append([(x * s_ * DT).sum(1) for x, s_ in zip(rr, S)] and np.mean([(x * s_ * DT).sum(1) for x, s_ in zip(rr, S)], 0))
        for k, V in VAR.items():
            Sv = np.array([np.exp(-np.cumsum(risco(g, V, w).sum(0)) * DT) for g in g2]); gan[k].append((Sv[:, -1].mean() - c[-1]) * 100); ganS[k].append(Sv.mean(0).sum() * DT - c.sum() * DT)
    cur = np.array(cur) * 100; zz = np.array(zz) * 100; dens = np.array(dens) * 100; mo = np.array(mo) * 100; q = lambda x: [round(float(v), 1) for v in np.percentile(x, [10, 50, 90], axis=0)]
    D = dict(total=J['total'], gente=G, curva=[[round(float(v), 1) for v in np.percentile(cur, p, axis=0)[::5]] for p in (10, 50, 90)], zonas=[dict(a=a, z=z, saem=q(zz[:, j]), porseg=q(dens[:, j])) for j, (a, z) in enumerate(zonas)], motivos=[dict(m=m, q=q(mo[:, j])) for j, m in enumerate(RAZ)], variantes=[dict(v=k, fim=q(np.array(gan[k])), seg=q(np.array(ganS[k])), ajuda=round(100 * float((np.array(ganS[k]) > 0).mean()))) for k in VAR])
    json.dump(D, open('saida/plateia.json', 'w'), ensure_ascii=False); from collections import Counter
    print('sessão: ficaram até o fim', sum(g['motivo'] is None for g in G), Counter(g['motivo'] for g in G)); print('cenas', Counter(g['cena'] for g in G if g['cena']).most_common(14))
    for k in ('faixa', 'quer', 'cao', 'som', 'blocos'): print(k, {str(v): (len(x := [g for g in G if g[k] == v]), sum(g['motivo'] is None for g in x), round(np.mean([g['saiu'] for g in x]))) for v in dict.fromkeys(g[k] for g in G)})
    for k in ('zonas', 'motivos', 'variantes'): print(*D[k], sep='\n')
    print('curva mediana', {s: D['curva'][1][min(s * 2, len(D['curva'][1]) - 1)] for s in (1, 3, 7, 10, 20, 30, 43, 57, 64, 71, 74)})
