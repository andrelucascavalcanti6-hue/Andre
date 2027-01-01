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
D_, A_, Bm, Gm = (50,'M'), (45,'M'), (47,'m'), (43,'M')
FF = lambda i: [p['z'] for p in J['palavras'] if p['f'] == i][-1]
secao(.1, S(0), 60, [Cm], 'drone')
secao(S(0), S(7) - .1, 74, [Cm, Ab, Fm, G_], 'misterio', 1.1)
secao(S(7) - .1, S(11) - .1, 124, [C, F, C, G7], 'travesso')
secao(S(11) - .1, S(12) - .1, 132, [Cm, Cm, Ab, G_], 'tensao')
secao(S(12) - .1, S(13, 3), 116, [C, F, C, G7], 'travesso', .9)
secao(S(14) - .1, S(16) - .1, 112, [D_, Gm, A_, D_], 'festa')
secao(S(16) - .1, S(19) - .1, 72, [Cm, Ab, Fm, G_], 'misterio')
secao(S(19) - .1, S(22) - .7, 92, [C, Am, F, G7], 'quente', 1.05)
secao(S(22) - .2, S(25) - .9, 66, [Am, F, C, G7], 'triste', 1.1)
secao(S(25) - .6, S(27) - .2, 74, [F, C, Am, F], 'caixinha', 1.1)
secao(S(27), FF(29) + .25, 118, [Cm, Cm, Ab, G_], 'tensao', .8)
secao(S(31) - .1, S(32) - .1, 60, [G_], 'drone', 1.2)
secao(S(32) - .05, S(35) - .2, 120, [D_, Gm, A_, D_], 'festa', 1.1)
secao(S(35) - .1, S(37) - .1, 78, [F, C], 'caixinha')
secao(S(37) - .1, S(40) - .2, 84, [F, C, Am, G7], 'quente', .95)
secao(S(40) - .1, FF(40) + .85, 120, [D_, Gm, A_, D_], 'festa')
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
import subprocess
cortes = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./cenas.js').P.map(p=>p.a)))"]))
for i, c in enumerate(cortes[1:]):
    if not (FF(29) < c < S(33) - 1) and c < FF(40): poe(fx, c - .16, vup(.3, 400 + 200*(i % 3), 2600 + 500*(i % 3)), .13, .4*(-1)**i)
def toque(d=.55):
    t = T(d); tr = np.sign(np.sin(2*np.pi*23*t)); x = np.sign(np.sin(2*np.pi*(700 + 110*tr)*t)) * .5 + np.sin(2*np.pi*(1400 + 220*tr)*t) * .4
    return filt(x, [450, 3600], 'band') * np.minimum(1, np.minimum(t*200, (d - t)*60))
def passos(t0, n, dt, g): [poe(fx, t0 + j*dt, filt(baque(), 800)[:8000] * np.linspace(1, 0, 8000), g) for j in range(n)]
for a, g in ((.08, .5), (.8, .5), (S(0, 4), .32), (S(0, 4) + .5, .28), (S(2) - .1, .4)): poe(fx, a, toque(), g)
poe(fx, S(0, 9) - .1, choque(), .3); poe(fx, S(0, 9), baque(), .8)
for j in range(12): poe(fx, S(1) - .1 + j*.095, plop(380 + 45*j, .1), .22)
poe(fx, S(1) + 1.75, trovao(), .4); poe(fx, S(1) + 1.75, brilhos(6, 74), .25)
poe(fx, S(2) + .33, porta()[:9000], .5); poe(fx, S(3) + .75, baque(), .7); poe(fx, S(3) + .8, trovao(), .25)
for j in range(3): poe(fx, S(4) + .4 + .3*j, brilhos(4, 79 + 2*j), .25)
for j in range(3): poe(fx, S(5, 3) + .22*j - .05, sino(76 + 4*j), .45, -.4 + .4*j)
poe(fx, S(7) - .05, brilhos(7, 79), .35)
for j in range(2): poe(fx, S(7) + .5 + j*.22, caixinha(93, .7), .4)
poe(fx, S(8, 3), plop(300, .25), .5); poe(fx, S(8, 6), brilhos(5), .3); poe(fx, S(9) + .1, sino(88), .3); poe(fx, S(9) + .5, obturador(), .3)
for j, m in enumerate((72, 76, 79, 84)): poe(fx, S(10) + j*.09, piano(m, 1.2), .45)
t = T(1.5); poe(fx, S(10) + .1, filt(R.normal(0, 1, len(t)), [700, 4000], 'band') * (.5 + .5*(R.random(len(t)) > .6)) * np.sin(np.pi*t/1.5), .16)
for j in range(4): poe(fx, S(10) + 1.05 + j*.18, caixinha(93, .6), .3)
poe(fx, S(11) - .1, trovao(), .45); passos(S(11), 3, .55, .5)
for j in range(4): u = T(.3); poe(fx, S(12) + .2 + j*.7, np.sin(2*np.pi*(900 + 300*np.sin(2*np.pi*3*u))*u) * np.sin(np.pi*u/.3) * .25, .25)
poe(fx, S(13, 3) - .05, choque(), .4); poe(fx, S(13, 3) + .2, baque(), 1.0)
t = T(.5); poe(fx, S(13, 3) + .2, filt(R.normal(0, 1, len(t)), [200, 1400], 'band') * np.exp(-t*9) * (1 + .6*np.sin(2*np.pi*28*t)), .8)
poe(fx, S(14) + .28, palma(), .9); poe(fx, S(14) + .3, brilhos(7, 79), .35); [poe(fx, S(15) + .2 + j*.2, caixinha(93, .6), .25) for j in range(3)]
poe(fx, S(16), sino(81), .45); poe(fx, S(18) + .02, choque(), .22); poe(fx, S(18) + .5, choque(), .18)
for j in range(7): poe(fx, S(19) + .1 + j*.17, plop(420 + 90*(j % 3), .09), .3, .4*(-1)**j)
for j in range(12): u = T(.05); poe(fx, S(20) - .1 + j*.13, filt(R.normal(0, 1, len(u)), 2000, 'high') * np.exp(-u*110), .6, .3*(-1)**j)
poe(fx, S(21) + .4, brilhos(7, 76), .25)
t = T(2.6); poe(fx, S(22) - .9, filt(R.normal(0, 1, len(t)), [200, 700], 'band') * np.sin(np.pi*t/2.6)**2, .2)
for j in range(4): u = T(.06); poe(fx, S(22) + .2 + j*.85, np.sin(2*np.pi*(1500 - 300*(j % 2))*u) * np.exp(-u*90), .25)
poe(fx, S(26) - .15, vup(.8, 400, 4000), .3); poe(fx, S(26), brilhos(7, 81), .4)
t = T(1.1); poe(fx, S(27) + .25, sum(np.sin(2*np.pi*f*t) * np.exp(-t*4) for f in (2100, 2950, 3700)) * .2, .6); poe(fx, S(27), baque(), .5)
poe(fx, S(29) + .3, plop(500), .4); poe(fx, S(29) + .75, plop(620), .4); poe(fx, FF(29) + .25, baque(), 1.1); poe(fx, FF(29) + .25, trovao(), .35)
q = S(32) - .08; t = T(q - S(31)); d = len(t)/SR
poe(fx, S(31), (filt(R.normal(0, 1, len(t)), [500, 5000], 'band') * .5 + np.sin(2*np.pi*(120*t + 160*t*t))*.35) * (t/d)**2, .7)
poe(fx, q, baque(), 1.5); poe(fx, q, trovao(), .7); poe(fx, q, vup(.9, 5000, 400), .7); poe(fx, q + .05, brilhos(7, 84), .6); poe(fx, q + .35, brilhos(7, 79), .4)
for j, m in enumerate((62, 66, 69, 74, 78)): poe(fx, q + .02, piano(m, 2.4), .4)
for j in range(3): poe(fx, S(33) + .3 + j*.55, caixinha(64 - j, .5), .2)
for j in range(4): poe(fx, S(34) + j*.22, plop(360 + 90*j), .45, .4*(-1)**j); poe(fx, S(34) + .05 + j*.22, toque(.16), .14)
poe(fx, S(34) + 1.25, sino(84), .4); poe(fx, S(36) + .25, brilhos(7, 84), .45); poe(fx, S(36) + .6, brilhos(7, 88), .3)
t = T(.5); poe(fx, S(37), filt(R.normal(0, 1, len(t)), [2000, 6000], 'band') * np.sin(2*np.pi*7*t)**2, .15); poe(fx, S(37) + .5, vup(.6, 300, 2500), .5); poe(fx, S(37) + .65, brilhos(7, 79), .35)
for j in range(3): poe(fx, S(39, 1) + .5 + j*.22, sino(79 + (0, 4, 7)[j]), .45, .3*j)
for j in range(3): poe(fx, S(40, 5) - .1 + j*.18, sino(76 + 4*j), .4)
poe(fx, S(40, 7) + .05, baque(), .6)
for a in (.95, 1.75): poe(fx, FF(40) + a, toque(.6), .5)
poe(fx, FF(40) + .9 + 1.75, porta()[:9000], .6)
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
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'saida/pre.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9,aresample=192000,alimiter=limit=0.8:level=false:attack=2:release=60', '-ar', '48000', 'saida/mix.wav'], check=True)
print('voz/musica dB', round(20*np.log10(rms(v[abs(v) > .01]) / rms(mus * duc[:, None])), 1), 'pico efeitos', round(abs(fx*.55).max(), 2))
