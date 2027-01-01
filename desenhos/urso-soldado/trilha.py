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
Dm, Bb, Em = (50,'m'), (46,'M'), (52,'m')
CIM = [C, G7, Am, F]
secao(.05, S(2) - .1, 116, [C, G7], 'travesso', 1.1)
secao(S(2) - .1, S(4) - .1, 112, [Am, G7], 'travesso', .9)
secao(S(4) - .1, S(5) - .1, 126, [F, G7], 'festa', 1.15)
secao(S(5) - .1, S(6) - .1, 84, [F, C], 'caixinha', 1.3)
secao(S(6) - .1, S(7, 3), 128, [C, F, G7, C], 'festa', 1.1)
secao(S(7, 3), S(9, 4), 124, [Am, Fm], 'tensao', 1.)
secao(S(9, 4), S(10) - .1, 124, [Am], 'tensao', .6)
secao(S(10) + .05, S(10, 4), 60, [Am], 'drone', 1.2)
secao(S(10, 4), S(12) - .05, 132, [C, F, G7, G7], 'festa', 1.3)
secao(S(12) - .05, S(13, 3), 126, [F, G7, C, C], 'festa', 1.25)
secao(S(13, 3) + .1, S(15, 7), 68, [Am, F], 'triste', 1.25)
secao(S(15, 7) + .1, S(16, 7), 70, [Dm], 'triste', .9)
secao(S(17) - .05, S(18) - .1, 76, [F], 'caixinha', 1.2)
secao(S(18) - .1, S(20) - .1, 88, [F, G7, C, C], 'quente', 1.5)
secao(S(20) - .1, S(21) - .1, 72, [Am], 'caixinha', 1.1)
secao(S(21) - .1, TOT, 92, [F, C, G7, C], 'quente', 1.45)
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
def toque(d=.55):
    t = T(d); tr = np.sign(np.sin(2*np.pi*23*t)); x = np.sign(np.sin(2*np.pi*(700 + 110*tr)*t)) * .5 + np.sin(2*np.pi*(1400 + 220*tr)*t) * .4
    return filt(x, [450, 3600], 'band') * np.minimum(1, np.minimum(t*200, (d - t)*60))
def passos(t0, n, dt, g): [poe(fx, t0 + j*dt, filt(baque(), 800)[:8000] * np.linspace(1, 0, 8000), g) for j in range(n)]
def caixa(): x = np.zeros(int(1.6*SR)); u = T(.06); soma(x, filt(R.normal(0, 1, len(u)), 2000, 'high') * np.exp(-u*60), 0); soma(x, sino(88), .08); soma(x, sino(93), .14); return x
def carimbo(t, g=1.): poe(fx, t, baque(), g); poe(fx, t, palma(), .5*g)
def grade(): u = T(1.3); return sum(np.sin(2*np.pi*f*u) * np.exp(-u*(3 + i)) for i, f in enumerate((310, 742, 1180, 1930))) * .3
def tiro(): u = T(.22); return filt(R.normal(0, 1, len(u)), 900, 'high') * np.exp(-u*45) * 1.3 + np.sin(2*np.pi*(160*u - 180*u*u)) * np.exp(-u*26)
def apito(d, f0, f1): u = T(d); f = f0 + (f1 - f0) * u / d; return np.sin(2*np.pi*np.cumsum(f)/SR + 2*np.sin(2*np.pi*6*u)) * np.clip(np.minimum(u*20, (d - u)*20), 0, 1) * .4
def sirene(d): u = T(d); return filt(np.sin(2*np.pi*(820*u + 190*np.sin(2*np.pi*.9*u)/(2*np.pi*.9))) + .3*np.sign(np.sin(2*np.pi*(820*u + 190*np.sin(2*np.pi*.9*u)/(2*np.pi*.9)))), 2600) * np.clip(np.minimum(u*4, (d - u)*4), 0, 1) * .3
def ventania(d): u = T(d); return filt(R.normal(0, 1, len(u)), [250, 1500], 'band') * (.7 + .3*np.sin(2*np.pi*1.3*u)) * np.clip(np.minimum(u*5, (d - u)*4), 0, 1)
def chuff(): u = T(.2); return filt(R.normal(0, 1, len(u)), [300, 2600], 'band') * np.exp(-u*16) * np.minimum(1, u*120)
def vapor(t0, n, dt, g): [poe(fx, t0 + j*dt, chuff(), g * (1.25 if j % 4 == 0 else .85), -.2) for j in range(n)]
def apitotrem(d): u = T(d); return sum(np.sin(2*np.pi*f*u + .6*np.sin(2*np.pi*5*u)) for f in (466, 554, 698)) / 3 * np.clip(np.minimum(u*12, (d - u)*6), 0, 1)
def raid(d): u = T(d); f = 300 + 330*np.sin(np.pi*np.minimum(1, u/d))**.8; p = np.cumsum(f)/SR; return filt(np.sin(2*np.pi*p) + .5*np.sign(np.sin(2*np.pi*p)), 1800) * np.clip(np.minimum(u*5, (d - u)*3), 0, 1)
def aplauso(d, g1=1.):
    x = np.zeros(int(d*SR)); u = T(.05)
    for _ in range(int(150*d)): soma(x, filt(R.normal(0, 1, len(u)), [900, 3600], 'band') * np.exp(-u*90) * R.uniform(.3, 1), R.uniform(0, d - .06) ** 1)
    v = T(d)[:len(x)]; return x * np.clip(np.minimum(v*1.6, (d - v)*1.5), 0, 1) * g1
def range_cadeira(): u = T(.3); return filt(np.sign(np.sin(2*np.pi*np.cumsum(150 + 90*u/.3)/SR)), [500, 2200], 'band') * np.sin(np.pi*u/.3) * .5
def murmurio(d): u = T(d); return filt(R.normal(0, 1, len(u)), [200, 900], 'band') * (.7 + .3*np.sin(2*np.pi*2.3*u)) * np.clip(np.minimum(u*4, (d - u)*4), 0, 1)
def rugido(d=.5, f=95): u = T(d); return filt(np.sign(np.sin(2*np.pi*np.cumsum(f*(1 + .5*np.sin(np.pi*u/d)))/SR)) * (1 + .6*np.sin(2*np.pi*27*u)) + R.normal(0, .5, len(u)), [90, 900], 'band') * np.sin(np.pi*u/d)**.7
def bomba(t, g=1.): poe(fx, t, trovao(), .75*g); poe(fx, t, baque(), 1.1*g)
def navio(d=1.1): u = T(d); return filt(sum(np.sign(np.sin(2*np.pi*f*u)) for f in (98, 147)), 700) * np.clip(np.minimum(u*8, (d - u)*4), 0, 1) * .5
CORTES = [S(1), S(2), S(3), S(4), S(5), S(6), S(6,4), S(12), S(12,3), S(14), S(18), S(19), S(20), S(21), S(22)]
for i, c in enumerate(CORTES): poe(fx, c - .2, vup(.3, 400 + 200*(i % 3), 2600 + 500*(i % 3)), .14, .4*(-1)**i)
poe(fx, .05, palma(), .5); poe(fx, .05, plop(300, .1), .3); poe(fx, S(0, 9) + .0, baque(), 1.0); poe(fx, S(0, 9) + .12, rugido(.45, 120), .35)
poe(fx, S(1, 5), navio(), .5); poe(fx, S(1), ondas_mar(S(4) - S(1)), .22)
poe(fx, S(2, 2), qua(160), .5); poe(fx, S(2, 2) + .28, qua(130), .5); poe(fx, S(3, 6), plop(500), .3)
carimbo(S(4, 1) + .14, 1.5); poe(fx, S(4, 3) - .1, brilhos(7, 84), .5); poe(fx, S(4, 3), aplauso(.7), .25)
poe(fx, S(5, 2) + .3, plop(620, .12), .35); poe(fx, S(5, 2) + .6, plop(700, .12), .3); poe(fx, S(5, 4), brilhos(4, 90), .25)
poe(fx, S(6) + .05, baque(), .6); poe(fx, S(6) + .1, rugido(.4, 110), .25); passos(S(6, 4), 5, .29, .4)
poe(fx, S(7, 3) - .05, raid(S(8, 4) - S(7, 3)), .28)
for a, g in ((S(8) + .05, 1.), (S(8, 1) + .3, 1.), (S(8, 4), .9), (S(9, 1), .4), (S(9, 5) + .2, .4), (S(10, 1), .5), (S(11, 2), .6), (S(11, 4) + .35, 1.)): bomba(a, g)
passos(S(9, 4), 4, .25, .3); poe(fx, S(10) + .1, filt(baque(), 120), .9); poe(fx, S(10, 2), filt(baque(), 120), .9); poe(fx, S(10, 3), rugido(.6, 85), .6)
poe(fx, S(10, 4) - .15, vup(.4, 500, 4000), .5); poe(fx, S(10, 4), baque(), .8); passos(S(10, 4) + .1, 3, .29, .55); passos(S(11) + .1, 8, .31, .5); poe(fx, S(11, 4) + .8, sino(88), .35)
poe(fx, S(12, 1) - .05, caixa(), .5); poe(fx, S(12, 3), vup(.6, 300, 1500), .4); poe(fx, S(12, 5), brilhos(7, 84), .4); poe(fx, S(13) - .05, aplauso(1.5), .45); poe(fx, S(13, 1), brilhos(6, 80), .3)
poe(fx, S(13, 3) - .05, rebobina(), .0); poe(fx, S(14), ventania(S(15, 4) - S(14)), .4); passos(S(14) + .1, 5, .33, .25)
u = T(.5); poe(fx, S(15, 4), filt(np.sign(np.sin(2*np.pi*np.cumsum(90 + 120*u)/SR)), [400, 1600], 'band') * np.sin(np.pi*u/.5), .22); poe(fx, S(15, 7), grade(), 1.3); poe(fx, S(15, 7), baque(), 1.1)
poe(fx, S(16), murmurio(S(16, 6) - S(16)), .28); poe(fx, S(16, 7), plop(700, .12), .5); poe(fx, S(16, 7) + .4, filt(baque(), 120), .8)
poe(fx, S(17, 1) + .1, rugido(.35, 130), .2); poe(fx, S(17, 4), brilhos(7, 84), .5)
poe(fx, S(18, 2) - .03, obturador(), .6); poe(fx, S(18, 2), brilhos(6, 88), .4); poe(fx, S(18, 5) + .1, obturador(), .4)
poe(fx, S(19, 2) - .15, vup(.8, 400, 2800), .6); poe(fx, S(19, 2) + .8, baque(), .6); poe(fx, S(19, 5) + .25, baque(), .5); poe(fx, S(19, 5) + .3, brilhos(7, 79), .45)
poe(fx, S(20), murmurio(S(21) - S(20)), .2); poe(fx, S(21, 2), brilhos(7, 84), .45); poe(fx, S(22) + .05, palma(), .4); poe(fx, TOT - .5, baque(), .5)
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
fim = np.clip((TOT - np.arange(N) / SR) / .06, 0, 1)[:, None]; mix *= fim
sf.write('saida/pre.wav', mix / max(1, abs(mix).max()) * .98, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'saida/pre.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9,aresample=192000,alimiter=limit=0.8:level=false:attack=2:release=60', '-ar', '48000', 'saida/mix.wav'], check=True)
print('voz/musica dB', round(20*np.log10(rms(v[abs(v) > .01]) / rms(mus * duc[:, None])), 1), 'pico efeitos', round(abs(fx*.55).max(), 2))
