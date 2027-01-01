"""Música e efeitos da intro, sintetizados por código (11 s, 48 kHz)."""
import numpy as np, os
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
os.chdir(os.path.dirname(os.path.abspath(__file__))); SR = 48000; N = 11 * SR; M = np.zeros(N); F = np.zeros(N); rng = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
def por(b, t, x, g=1.):
    i = int(t * SR); x = x[:max(0, N - i)]; b[i:i + len(x)] += x * g
def filtro(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
midi = lambda n: 440 * 2 ** ((n - 69) / 12)
def pluck(n, d=.3): t = T(d); f = midi(n); return (np.sign(np.sin(2*np.pi*f*t)) * .35 + np.sin(2*np.pi*f*t) * .6 + np.sin(4*np.pi*f*t) * .2) * np.exp(-t * 11) * np.minimum(1, t * 400)
def desliza(f0, f1, d, k=6): t = T(d); f = f0 + (f1 - f0) * (t / d); return np.sin(2*np.pi*np.cumsum(f) / SR) * np.exp(-t * k) * np.minimum(1, t * 300)
def ruido(d, lo, hi, k): t = T(d); return filtro(rng.standard_normal(len(t)), lo, hi) * np.exp(-t * k) * np.minimum(1, t * 200)
def sopro(d): t = T(d); return filtro(rng.standard_normal(len(t)), 500, 5000) * np.sin(np.pi * t / d) ** 2
# música alegre a partir do corte do vô; para na queda
b = 60 / 138; ac = [(48, [72, 76, 79, 76]), (53, [72, 77, 81, 77]), (55, [71, 74, 79, 74]), (48, [72, 76, 79, 84])]
n = 0; t = .9
while t < 9.2:
    c = ac[(n // 8) % 4]
    if n % 2 == 0: por(M, t, pluck(c[0] - 12 * 0, .28), .34); por(M, t, desliza(150, 48, .16, 18), .7)
    else: por(M, t, ruido(.07, 2500, 9000, 50), .22)
    por(M, t, pluck(c[1][n % 4], .22), .2); n += 1; t += b / 2
# efeitos casados com os planos
t0 = T(.75); grito = np.sin(2*np.pi*np.cumsum(620 + 260*np.minimum(1, t0*9) + 40*np.sin(2*np.pi*13*t0)) / SR); por(F, 0, (np.tanh(grito*2.5)*.3) * np.exp(-t0*3.2) * np.minimum(1, t0*80), .7); por(F, 0, ruido(.5, 60, 900, 9), 1.1); por(F, 0, desliza(120, 38, .5, 7), .9)
for c in (.9, 1.95, 2.95, 4.75, 5.55, 6.75, 7.8, 8.65): por(F, c - .09, sopro(.2), .45)
por(F, 1.45, pluck(84, .3), .5); por(F, 1.53, pluck(91, .35), .5)            # celular
por(F, 3.05, desliza(300, 520, .3, 4), .4)                                     # dúvida
por(F, 3.8, desliza(1500, 350, .34, 1), .28); por(F, 4.14, desliza(190, 42, .3, 11), 1.3); por(F, 4.14, ruido(.3, 100, 1800, 14), 1.1); por(F, 4.2, desliza(220, 520, .28, 7), .45)
por(F, 5.6, pluck(79, .3), .55); por(F, 5.68, pluck(84, .4), .6)              # placa
for i in range(7): por(F, 6.8 + i * .13, desliza(560 - 30*(i % 2)*3, 380, .1, 14), .38); por(F, 6.86 + i * .13, desliza(760, 560, .08, 16), .25)
for i in range(4): por(F, 7.9 + i * .19, ruido(.06, 200, 1500, 45), .9)
por(F, 8.65, pluck(60, .4), .5); por(F, 8.65, pluck(66, .4), .5)
por(F, 9.34, desliza(1100, 180, .52, .6), .38)
por(F, 9.85, ruido(.9, 150, 3500, 5), 1.5); por(F, 9.85, desliza(110, 35, .5, 7), 1.2); por(F, 9.9, sosfilt(butter(2, 2500, 'high', fs=SR, output='sos'), rng.standard_normal(int(1.0*SR))) * np.exp(-T(1.0)*3), .12)
for q in (10.25, 10.45, 10.7): por(F, q, desliza(240, 520, .09, 12), .35)
x = M * .55 + F * .6; x = np.tanh(x * 1.1); x *= .8 / np.abs(x).max(); x[-2400:] *= np.linspace(1, 0, 2400)
wavfile.write('saida/intro.wav', SR, (np.stack([x, x], 1) * 32767).astype(np.int16))
