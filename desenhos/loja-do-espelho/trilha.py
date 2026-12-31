"""Música e efeitos sintetizados por código; mistura com a voz em saida/mix.wav."""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR = 48000; J = json.load(open('tempos.json')); TOT = J['total']; N = int(TOT * SR) + 1
W = {}; k, ant = -1, None
for p in J['palavras']:
    c = (p['b'], p['f'])
    if c != ant: k += 1; W[k] = []; ant = c
    W[k].append(p['a'])
S = lambda i, w=0: W[i][w]
R = np.random.default_rng(7)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2))
def poe(b, t, x, g=1., pan=0.):
    i = int(t * SR)
    if i < 0 or i >= N: return
    x = x[:N - i]; b[i:i+len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.2; b[i:i+len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.2
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, f, tipo='low', o=2): return sosfilt(butter(o, f, tipo, fs=SR, output='sos'), x)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pinca(m, d=1.2, br=.5):
    f = hz(m); P = max(2, int(SR / f)); n = int(d * SR); e = np.zeros(n); e[:P] = filt(R.uniform(-1, 1, P), 1500 + 5000 * br)
    a = np.zeros(P + 2); a[0] = 1; g = .996; a[P] = -g * .5; a[P+1] = -g * .5
    x = lfilter([1], a, e); x /= abs(x).max() + 1e-9; return x * np.minimum(1, (n - np.arange(n)) / 2000)
def marimba(m, d=.7): t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t) * np.exp(-t*7) + .35*np.sin(2*np.pi*f*3.93*t) * np.exp(-t*22) + .1*np.sin(2*np.pi*f*9.5*t) * np.exp(-t*50)) * np.minimum(1, t*900)
def caixinha(m, d=2.2): t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t) * np.exp(-t*2.4) + .3*np.sin(2*np.pi*f*2.76*t) * np.exp(-t*5) + .12*np.sin(2*np.pi*f*5.4*t) * np.exp(-t*9)) * np.minimum(1, t*1500)
def piano(m, d=2.4):
    t = T(d); f = hz(m); x = sum(np.sin(2*np.pi*f*h*np.sqrt(1+.0004*h*h)*t) * np.exp(-t*(1.1+.75*h)) / h**1.35 for h in range(1, 9)); return filt(x, 3200) * np.minimum(1, t*400) * np.minimum(1, (d-t)*8) * .6
def pad(ms, d, br=900):
    t = T(d); x = np.zeros(len(t))
    for m in ms:
        for dt in (-.06, .05): f = hz(m + dt); x += sum(np.sin(2*np.pi*f*h*t + h) / h**1.6 for h in range(1, 6))
    return filt(x / len(ms) / 3, br) * np.clip(np.minimum(t / min(.9, d/3), (d - t) / min(.9, d/3)), 0, 1)
def bumbo(): t = T(.35); return np.sin(2*np.pi*(48*t + 90*(1-np.exp(-t*28))/28)) * np.exp(-t*11)
def palma(): t = T(.18); return filt(R.normal(0, 1, len(t)), [900, 3800], 'band') * np.exp(-t*26)
def shaker(): t = T(.07); return filt(R.normal(0, 1, len(t)), 6500, 'high') * np.sin(np.pi * t / .07) * .5
AC = lambda r, q: [r, r + (3 if q == 'm' else 4), r + 7]
def secao(a, z, bpm, prog, estilo, g=1.):
    """prog: lista de (fundamental midi, 'm'|'M'), um acorde por compasso de 4 tempos"""
    q = 60 / bpm; t = a; i = 0; ns = []
    while t < z - .05:
        r, tp = prog[i % len(prog)]; ac = AC(r, tp); d = min(4 * q, z - t)
        if estilo == 'travesso':
            for b, o in ((0, 0), (2, 7)): poe(mus, t + b*q, pinca(r - 12 + o - 12*(o > 0), .8), .5*g)
            for b in (1, 3):
                for m in ac: poe(mus, t + b*q, pinca(m + 12, .3, .8), .16*g, .3)
            mel = [0, 2, 1, 2, 3, 2, 1, -1] if i % 2 == 0 else [2, 1, 0, -1, 1, 2, 3, 3]
            for j, n in enumerate(mel):
                if n >= 0 and j * q/2 < d: poe(mus, t + j*q/2, marimba((ac + [r + 12])[n] + 12), .30*g, -.25)
        if estilo in ('quente', 'festa'):
            poe(mus, t, pinca(r - 12, 1.6), .5*g); poe(mus, t + 2*q, pinca(r - 5, 1.2), .36*g)
            for j, n in enumerate([0, 1, 2, 3, 2, 1, 2, 1]):
                if j * q/2 < d: poe(mus, t + j*q/2, pinca((ac + [r + 12])[n] + 12, 1.1, .7), .2*g, .25 if j % 2 else -.25)
            poe(mus, t, pad([m for m in ac], d + .5, 1100), .28*g)
        if estilo == 'festa':
            for b in range(4):
                if b*q < d: poe(mus, t + b*q, bumbo(), .42*g); poe(mus, t + b*q + q/2, shaker(), .25*g, .3)
                if b % 2 and b*q < d: poe(mus, t + b*q, palma(), .2*g, -.1)
            for j, n in enumerate([(0, 19), (1.5, 16), (2, 14), (3, 12)] if i % 2 == 0 else [(0, 12), (1, 14), (2, 16), (3, 19)]):
                if n[0]*q < d: poe(mus, t + n[0]*q, caixinha(r + n[1] + 12 - (1 if tp == 'm' and n[1] == 16 else 0), 1.4), .17*g, .1)
        if estilo == 'caixinha':
            for j, n in enumerate([0, 2, 3, 2, 1, 2]):
                if j * q*2/3 < d: poe(mus, t + j*q*2/3, caixinha((ac + [r + 12])[n] + 24), .17*g, .3*(-1)**j)
            poe(mus, t, pad([r - 12] + ac, d + .6, 700), .30*g)
        if estilo == 'triste':
            poe(mus, t, piano(r - 12, 3.2), .32*g); [poe(mus, t + b*q, piano(ac[n] + 12, 2.6), .2*g, .1) for b, n in ((0, 2), (1.5, 1), (2.5, 0)) if b*q < d]
            poe(mus, t, pad(ac, d + .6, 600), .25*g)
        if estilo == 'tensao':
            for j in range(8):
                if j * q/2 < d: poe(mus, t + j*q/2, pinca(r - 12 + (0, 0, 7, 0, 8, 0, 7, 3)[j], .4, .5), .5*g)
            for b in range(4):
                if b*q < d: poe(mus, t + b*q, bumbo(), .55*g)
            poe(mus, t, pad([r, r + 1 + 6], d + .3, 1300), .3*g)
        if estilo == 'misterio':
            poe(mus, t, pad([r - 12, r - 5] + ac, d + .9, 650), .42*g)
            for b, n in ((0, 2), (1, 1), (2.5, 3)):
                if b*q < d: poe(mus, t + b*q, caixinha((ac + [r + 11])[n] + 24, 2.6), .12*g, .4*np.sin(i + b))
        if estilo == 'drone': poe(mus, t, pad([r - 24, r - 12, r - 5], d + .9, 380), .5*g); poe(mus, t, piano(r + 12 + 3*(i % 2), 3), .14*g)
        t += 4*q; i += 1
Cm, Ab, G_, Fm, C, G7, Am, F = (48,'m'), (44,'M'), (43,'M'), (53,'m'), (48,'M'), (43,'M'), (45,'m'), (41,'M')
D_, A_, Bm, Gm = (50,'M'), (45,'M'), (47,'m'), (43,'M'); QUEBRA = S(56) - .95
secao(0, S(7), 126, [Cm, Cm, Ab, G_], 'travesso')
secao(S(7), S(8) - .1, 70, [Cm], 'misterio')
secao(S(8) - .1, S(15) - .1, 104, [C, Am, F, G7], 'quente')
secao(S(15) - .1, S(18) - .1, 84, [Am, F], 'caixinha')
secao(S(18) - .1, S(22) - .1, 76, [Am, F, Cm, G_], 'misterio')
secao(S(22) - .1, S(26) - .1, 80, [F, C, (46,'M'), C], 'caixinha', 1.1)
secao(S(26) - .1, S(29) - .1, 72, [Am, F], 'triste')
secao(S(29) - .1, S(32) - .1, 108, [C, F, C, G7], 'quente')
secao(S(32) - .1, S(36) - .1, 72, [Am, F, Cm, G_], 'triste')
secao(S(36) - .1, S(38) - .1, 144, [Cm, Cm, Ab, G_], 'tensao')
secao(S(38) - .1, S(49) - .1, 72, [Cm, Ab, Fm, G_], 'misterio')
secao(S(49) - .1, QUEBRA - .5, 60, [Cm, Ab], 'drone')
secao(S(57) - .2, S(61) - .1, 76, [D_, A_, Bm, Gm], 'triste', .8)
secao(S(61) - .1, S(65) - .1, 92, [D_, A_, Bm, Gm], 'quente', .85)
secao(S(65) - .1, S(69) - .1, 112, [D_, A_, Bm, Gm], 'festa')
secao(S(69) - .1, S(71) - .1, 84, [Gm, A_], 'caixinha')
secao(S(71) - .1, TOT - .2, 112, [D_, Gm, A_, D_], 'festa')

# ---------- efeitos ----------
def vup(d=.32, f0=500, f1=3200):
    t = T(d); x = R.normal(0, 1, len(t)); y = np.zeros(len(t)); n = 8
    for i in range(n): a = f0 + (f1 - f0) * i / n; s = np.exp(-((t/d - (i+.5)/n) * n * .8) ** 2); y += filt(x, [a*.7, a*1.4], 'band') * s
    return y * np.sin(np.pi * t / d) * .9
def plop(f=420, d=.16): t = T(d); return np.sin(2*np.pi*(f*t + f*2.2*t*t)) * np.exp(-t*24)
def sino(m=84): return caixinha(m, 1.6)
def brilhos(n=6, m=84):
    x = np.zeros(int(1.6*SR))
    for i in range(n): soma(x, caixinha(m + (0, 4, 7, 12, 16, 19, 24)[i % 7], 1.) * .5, i * .055)
    return x
def soma(x, y, t): i = int(t*SR); y = y[:len(x) - i]; x[i:i+len(y)] += y
def baque(): t = T(.5); return np.sin(2*np.pi*(55*t + 60*(1-np.exp(-t*20))/20)) * np.exp(-t*8) + filt(R.normal(0, 1, len(t)), 400) * np.exp(-t*20) * .6
def ondas_mar(d): t = T(d); return filt(R.normal(0, 1, len(t)), [250, 2600], 'band') * (.45 + .55*np.sin(2*np.pi*t/3.2 - 1)**2) * np.clip(np.minimum(t/.4, (d-t)/.4), 0, 1)
def chuva(d): t = T(d); return (filt(R.normal(0, 1, len(t)), 1800, 'high') * .5 + filt(R.normal(0, 1, len(t)), 500) * .3) * np.clip(np.minimum(t/.15, (d-t)/.25), 0, 1)
def trovao(): t = T(2.2); return filt(R.normal(0, 1, len(t)), 160, 'low', 3) * np.exp(-t*1.7) * 6 * np.minimum(1, t*30)
def vidro():
    x = np.zeros(int(1.6*SR)); t = T(.25); soma(x, filt(R.normal(0, 1, len(t)), 2500, 'high') * np.exp(-t*22) * 1.4, 0)
    for i in range(34): f = R.uniform(2200, 8500); u = T(.35); soma(x, np.sin(2*np.pi*f*u) * np.exp(-u*R.uniform(12, 40)) * R.uniform(.1, .4), abs(R.normal(0, .22)))
    return x
def qua(f=330): t = T(.24); s = 2*((f*(1 + .25*np.exp(-t*12) - .5*t)*t) % 1) - 1; return filt(s, [700, 2600], 'band') * np.sin(np.pi*np.minimum(1, t/.24))**.5 * (1 + .5*np.sin(2*np.pi*62*t))
def obturador(): x = np.zeros(int(.2*SR)); t = T(.03); [soma(x, filt(R.normal(0, 1, len(t)), 2000, 'high') * np.exp(-t*120), a) for a in (0, .07)]; return x
def rebobina(): t = T(.7); return np.sin(2*np.pi*(600*t + 350*np.sin(2*np.pi*9*t)/9)) * .25 * np.sin(np.pi*t/.7) + vup(.7, 2500, 600)[:len(t)] * .5
def choque(): t = T(.28); return np.sign(np.sin(2*np.pi*95*t)) * filt(R.normal(0, 1, len(t)), 1500, 'high') * np.exp(-t*9) * .8
def porta(): t = T(.4); return baque()[:len(t)] * .9 + filt(R.normal(0, 1, len(t)), [300, 900], 'band') * np.exp(-t*25)
def quack3(t0): [poe(fx, t0 + a, qua(f), .3, p) for a, f, p in ((.32, 340, -.5), (.72, 300, .5), (1.12, 370, 0))]
import subprocess
cortes = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./cenas.js').P.map(p=>p.a)))"]))
for i, c in enumerate(cortes[1:]):
    if abs(c - S(56)) > .3 and not (S(49) - .3 < c < S(56)): poe(fx, c - .16, vup(.3, 400 + 200*(i % 3), 2600 + 500*(i % 3)), .13, .4*(-1)**i)
poe(fx, S(1) + .1, brilhos(7, 79), .35); poe(fx, S(2, 2) + .5, plop(500), .4); poe(fx, S(2, 5) + .3, sino(79), .25); poe(fx, S(2, 8), brilhos(7), .4)
poe(fx, S(3) + .52, plop(300, .22), .6); poe(fx, S(3) + .56, brilhos(5), .3); poe(fx, S(4) + .58, plop(380, .22), .6); poe(fx, S(4) + .62, brilhos(5, 86), .3)
for j in range(3): poe(fx, S(5, 5) - .12 + j*1.25, np.flipud(plop(500, .7)) * .5, .25); poe(fx, S(5, 5) + .78 + j*1.25, plop(620, .12), .3)
poe(fx, S(6) + .2, brilhos(7, 82), .3); poe(fx, S(7), baque(), .7)
for j in range(4): poe(fx, S(9) + .63 + .55*j + .2, plop(330 + 60*j, .2), .5, .3*(-1)**j)
poe(fx, S(10) + .2, filt(R.normal(0, 1, int(1.1*SR)), [250, 900], 'band') * np.clip(np.sin(np.linspace(0, np.pi, int(1.1*SR))), 0, 1) * (1 + .7*np.sin(T(1.1)*40)), .22)
poe(fx, S(11) - .1, obturador(), .7); poe(fx, S(11) + .4, vup(.25, 2000, 6000), .35)
poe(fx, S(13), ondas_mar(S(15) - S(13)), .16); poe(fx, S(14), sino(72), .35)
poe(fx, S(15), porta(), .4); poe(fx, S(15) + 1, brilhos(5), .3); poe(fx, S(16), brilhos(4, 88), .3)
poe(fx, S(18), ondas_mar(S(20) - S(18)), .3); poe(fx, S(19), baque(), .7); poe(fx, S(20) + .3, plop(200, .2), .6); poe(fx, S(21), ondas_mar(S(22) - S(21)), .12)
for j in range(7): poe(fx, S(24) + j*.33, caixinha(79 + (0, 2, 4, 7, 9, 12, 14)[j], 1.2), .22)
for j in range(3): poe(fx, S(25) + j*.5, brilhos(6, 80 + 2*j), .26, -.4 + .4*j)
poe(fx, S(26) + .4, vup(.6, 1500, 6000), .3); poe(fx, S(26) + .7, brilhos(6, 88), .3)
t = T(1.2); poe(fx, S(28), np.sin(2*np.pi*(700*t - 230*t*t)) * np.exp(-t*2) * .3, .5)
poe(fx, S(31, 3), plop(450), .4); poe(fx, S(31, 6), plop(560), .4); poe(fx, S(30) + .3, plop(500), .35); poe(fx, S(30) + 1.2, plop(620), .35)
poe(fx, S(32) + .62, plop(300, .22), .6); poe(fx, S(32) + .66, brilhos(4), .25)
for j in range(3): poe(fx, S(34) + .25 + .22*j, sino(76 + 3*j), .3)
poe(fx, S(36) - .1, chuva(S(38) - S(36)), .16); poe(fx, S(36), trovao(), .55)
for j in range(int((S(37) - S(36)) / .185)): poe(fx, S(36) + j*.185, filt(baque(), 900)[:9000] * np.linspace(1, 0, 9000), .28)
poe(fx, S(37) - .1, porta(), .9); poe(fx, S(37) + .3, trovao(), .6)
poe(fx, S(39) + .2, vup(.8, 300, 1800), .5); poe(fx, S(40), brilhos(7, 76), .4)
for j in range(3): poe(fx, S(41, j), sino((72, 76, 79)[j]), .4)
poe(fx, S(42) + 1.0, brilhos(7, 84), .4); poe(fx, S(45) + .65, choque(), .45); poe(fx, S(45) + .95, porta(), .4); poe(fx, S(46, 7), sino(88), .25)
t = T(.45); poe(fx, S(48) - .1, filt(R.normal(0, 1, len(t)), [2500, 6000], 'band') * (np.sin(2*np.pi*9*t)**2), .12); poe(fx, S(48) + .1, baque(), .6)
poe(fx, S(49) - .1, baque(), .5); poe(fx, S(50) - .15, rebobina(), .3); poe(fx, S(51, 3), plop(500), .3); poe(fx, S(51, 7), plop(600), .3)
poe(fx, S(55), baque(), .5); poe(fx, QUEBRA - .42, np.flipud(vup(.42, 300, 1500)), .35); poe(fx, QUEBRA, vidro(), .75); poe(fx, QUEBRA, baque(), .8)
t = T(1.4); poe(fx, QUEBRA + .15, pad([62, 69, 74, 78, 81], 1.6, 3000), .5); quack3(S(59))
for j, w in enumerate((2, 4, 6)): poe(fx, S(62, w), sino((74, 78, 81)[j]), .35)
for j in range(5): poe(fx, S(64) + j*.3, filt(baque(), 700)[:8000] * np.linspace(1, 0, 8000), .22)
poe(fx, S(65), ondas_mar(S(69) - S(65)), .2); poe(fx, S(67) - .05, vup(.9, 200, 2600), .6); poe(fx, S(67) + .6, baque(), .6); poe(fx, S(67) + 1.1, brilhos(7, 78), .4)
poe(fx, S(68) - .1, brilhos(7, 81), .4); poe(fx, S(70), sino(74), .35); poe(fx, S(72, 3) + .7, brilhos(7, 86), .4)

# ---------- mistura ----------
def reverb(x, g):
    n = int(1.6*SR); t = T(1.6); ir = np.stack([filt(R.normal(0, 1, n), 4500) * np.exp(-t*4.2) for _ in (0, 1)], 1); ir /= np.sqrt((ir**2).sum(0))
    return x + g * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
mus = reverb(mus, .25); fx = reverb(fx, .12)
v, _ = sf.read('saida/voz.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]
e = np.sqrt(np.maximum(0, sosfilt(butter(1, 5, fs=SR, output='sos'), v**2))); duc = 1 - .42 * np.clip(e / .06, 0, 1); duc = sosfilt(butter(1, 3, fs=SR, output='sos'), duc - 1) + 1
rms = lambda x: np.sqrt((x**2).mean())
mus *= .30 * rms(v[abs(v) > .01]) / rms(mus)
mix = v[:, None] * 1.0 + mus * duc[:, None] + fx * .55 * (.6 + .4 * duc[:, None])
fim = np.clip((TOT - np.arange(N) / SR) / 1.2, 0, 1)[:, None]; mix *= fim
sf.write('saida/pre.wav', mix / max(1, abs(mix).max()) * .98, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'saida/pre.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9,alimiter=limit=0.88', '-ar', '48000', 'saida/mix.wav'], check=True)
print('voz/musica dB', round(20*np.log10(rms(v[abs(v) > .01]) / rms(mus * duc[:, None])), 1), 'pico efeitos', round(abs(fx*.55).max(), 2))
