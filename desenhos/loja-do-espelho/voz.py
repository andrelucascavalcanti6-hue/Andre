"""Junta as 4 falas do ElevenLabs (voz/1..4.mp3), acerta ritmo e volume e grava
saida/voz.wav + tempos.json (tempo de cada palavra, para legenda e cortes)."""
import json, re, subprocess, difflib, os, unicodedata
import numpy as np, soundfile as sf
from faster_whisper import WhisperModel

AQUI = os.path.dirname(os.path.abspath(__file__)); os.chdir(AQUI); os.makedirs('saida', exist_ok=True)
SR = 48000
RITMO = [1.25, 1.22, 1.16, 1.10]
PAUSA_ANTES = [0.15, 0.25, 0.25, 1.3]      # antes da 4a fala: silêncio + vidro quebrando
FIM = 1.8
roteiro = json.load(open('roteiro.json'))   # 4 blocos, cada um uma lista de frases

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))

m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=4)
partes, palavras, t0 = [], [], 0.0
for b, frases in enumerate(roteiro):
    f = f'saida/b{b}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'voz/{b+1}.mp3', '-af',
        f'highpass=f=70,silenceremove=start_periods=1:start_threshold=-50dB:stop_periods=-1:stop_duration=0.42:stop_threshold=-45dB:stop_silence=0.38,'
        f'atempo={RITMO[b]},speechnorm=p=0.8:e=4:r=0.0005:f=0.0005,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=7',
        '-ar', str(SR), '-ac', '1', f], check=True)
    x, _ = sf.read(f, dtype='float32')
    y = np.interp(np.arange(0, len(x), 3), np.arange(len(x)), np.convolve(x, np.ones(3)/3, 'same')).astype('float32')
    texto = ' '.join(frases)
    ouv = [(norm(w.word), w.start, w.end) for s in m.transcribe(y, language='pt', word_timestamps=True, condition_on_previous_text=False, beam_size=5)[0] for w in s.words]
    alvo = [(w, i) for i, fr in enumerate(frases) for w in fr.split()]
    ts = [None] * len(alvo)
    A = [norm(w) for w, _ in alvo]
    sm = difflib.SequenceMatcher(None, A, [o[0] for o in ouv], autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal' or (op == 'replace' and i2 - i1 == j2 - j1):
            for k in range(i2 - i1): ts[i1+k] = [ouv[j1+k][1], ouv[j1+k][2]]
        elif op == 'replace':
            a, z = ouv[j1][1], ouv[j2-1][2]
            for k in range(i2 - i1): ts[i1+k] = [a + (z-a)*k/(i2-i1), a + (z-a)*(k+1)/(i2-i1)]
    print(f'bloco {b}: {len(x)/SR:.1f}s, palavras sem par: {[A[i] for i, t in enumerate(ts) if t is None]}', '| ouvido:', ' '.join(f'{o[0]}@{o[1]:.1f}' for o in ouv)[:420])
    for i, t in enumerate(ts):
        if t is None:
            a = ts[i-1][1] if i else 0
            ts[i] = [a, a + 0.12]
    t0 += PAUSA_ANTES[b]; partes.append(np.zeros(int(PAUSA_ANTES[b]*SR), 'float32'))
    for (w, fr), (a, z) in zip(alvo, ts):
        palavras.append(dict(w=w, b=b, f=fr, a=round(a+t0, 3), z=round(z+t0, 3)))
    partes.append(x); t0 += len(x)/SR
partes.append(np.zeros(int(FIM*SR), 'float32')); t0 += FIM
sf.write('saida/voz.wav', np.concatenate(partes), SR)
frases = []
for p in palavras:
    if not frases or (frases[-1]['b'], frases[-1]['f']) != (p['b'], p['f']): frases.append(dict(b=p['b'], f=p['f'], a=p['a'], z=p['z'], t=p['w']))
    else: frases[-1]['z'] = p['z']; frases[-1]['t'] += ' ' + p['w']
json.dump(dict(total=round(t0, 3), frases=frases, palavras=palavras), open('tempos.json', 'w'), ensure_ascii=False, indent=0)
for i, q in enumerate(frases): print(i, q['a'], q['z'], q['t'])
print('total', t0)
