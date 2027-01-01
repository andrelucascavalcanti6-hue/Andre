"""Corta as 3 gravações do ElevenLabs (voz/*.mp3) em frases, monta o diálogo na ordem do
roteiro e grava saida/voz.wav + tempos.json (tempo de cada palavra)."""
import json, re, subprocess, difflib, os, unicodedata
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from faster_whisper import WhisperModel
os.chdir(os.path.dirname(os.path.abspath(__file__))); os.makedirs('saida', exist_ok=True)
SR = 48000; FIM = 3.2
ARQ = dict(N='velho', V='velho', B='beto', G='genio'); RITMO = dict(velho=1.07, beto=1.0, genio=1.04)
# [quem, pausa antes, frase] — N narrador, V velho no interfone, B Beto, G gênio
R = json.load(open('roteiro.json'))
def norm(s):
    s = unicodedata.normalize('NFD', s.lower()); return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
som, tem = {}, {}
for a in RITMO:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'voz/{a}.mp3', '-af', f'highpass=f=70,atempo={RITMO[a]},acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7', '-ar', str(SR), '-ac', '1', f'saida/{a}.wav'], check=True)
    x = sf.read(f'saida/{a}.wav', dtype='float32')[0]; som[a] = x
    y = np.convolve(x, np.ones(3)/3, 'same')[::3].astype('float32')
    o = [(norm(w.word), w.start, w.end) for s in m.transcribe(y, language='pt', word_timestamps=True, condition_on_previous_text=False)[0] for w in s.words]
    alvo = [(w, i) for i, (q, _, fr) in enumerate(R) if ARQ[q] == a for w in fr.split()]; A = [norm(w) for w, _ in alvo]; ts = [None]*len(A)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, A, [k[0] for k in o], autojunk=False).get_opcodes():
        if op in ('equal', 'replace'):
            for k in range(i2-i1):
                if i2-i1 == j2-j1: ts[i1+k] = [o[j1+k][1], o[j1+k][2]]
                else: p, z = o[j1][1], o[j2-1][2]; ts[i1+k] = [p+(z-p)*k/(i2-i1), p+(z-p)*(k+1)/(i2-i1)]
    print(a, 'sem par:', [A[i] for i, t in enumerate(ts) if t is None])
    for k, t in enumerate(ts):
        if t is None: p = ts[k-1][1] if k else 0; ts[k] = [p, p+.1]
    tem[a] = [(w, i, *t) for (w, i), t in zip(alvo, ts)]
def corte(x, a, z):  # ponto mais silencioso entre a e z
    i, j = int(max(0, a)*SR), int(min(z, len(x)/SR)*SR); n = 960
    if j - i < 2*n: return (i+j)//2
    e = np.convolve(x[i:j]**2, np.ones(n)/n, 'valid'); return i + int(e.argmin()) + n//2
saida, pal, t0 = [], [], 0.
for i, (q, pausa, fr) in enumerate(R):
    a = ARQ[q]; x = som[a]; T = tem[a]; I = [k for k, w in enumerate(T) if w[1] == i]; p, u = T[I[0]], T[I[-1]]
    ant = T[I[0]-1][3] if I[0] else 0; seg = T[I[-1]+1][2] if I[-1]+1 < len(T) else len(x)/SR
    c0 = corte(x, max(ant - .02, p[2] - .3), p[2] + .03) if I[0] else 0
    c1 = corte(x, max(u[3] - .02, min(seg, u[3]+.5) - .45), min(seg + .02, u[3] + .5))
    if 'LÂMPADA!' in fr: c1 = corte(x, seg - .35, seg)               # guarda a gargalhada
    y = x[c0:c1].copy(); n = 480; y[:n] *= np.linspace(0, 1, n); y[-n*3:] *= np.linspace(1, 0, n*3)
    if q == 'V':  # som de interfone
        r0 = np.sqrt((y**2).mean()); y = sosfilt(butter(3, [200, 5500] if fr.startswith('Não') else [380, 3300], 'band', fs=SR, output='sos'), y); y = np.tanh(y/abs(y).max()*(1.4 if fr.startswith('Não') else 2.6)); y *= r0/np.sqrt((y**2).mean())*.95
    if q == 'G': y = y + .55*sosfilt(butter(2, 190, 'low', fs=SR, output='sos'), y); y *= .97/max(.97, abs(y).max())
    saida += [np.zeros(int(pausa*SR)), y]; t0 += pausa
    for k in I: w, _, s, e = T[k]; pal.append(dict(w=w, b=0, f=i, q=q, a=round(max(0, s-c0/SR)+t0, 3), z=round(e-c0/SR+t0, 3)))
    t0 += len(y)/SR
saida.append(np.zeros(int(FIM*SR))); t0 += FIM
sf.write('saida/voz.wav', np.clip(np.concatenate(saida), -1, 1), SR)
json.dump(dict(total=round(t0, 3), palavras=pal), open('tempos.json', 'w'), ensure_ascii=False, indent=0)
for i, r in enumerate(R): w = [p for p in pal if p['f'] == i]; print(i, r[0], w[0]['a'], w[-1]['z'], r[2])
print('total', t0)
