"""Legenda sincronizada (palavra atual em amarelo), no padrão dos outros desenhos: grava saida/legenda.ass a partir de tempos.json."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
J = json.load(open('tempos.json')); P = J['palavras']; B = []
for p in P: p['w'] = p['w'].replace('Vóitek', 'Wojtek')  # grafia da voz x grafia certa
for p in P:  # blocos de até 3 palavras ou 17 letras, sem misturar frases
    b = B[-1] if B else None
    if b and b[0]['f'] == p['f'] and len(b) < 3 and len(' '.join(x['w'] for x in b + [p])) <= 17 and b[-1]['w'][-1] not in ',.:?…': b.append(p)
    else: B.append([p])
h = lambda t: f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
L = []
for i, b in enumerate(B):
    fim = min(b[-1]['z'] + .25, B[i+1][0]['a'] if i + 1 < len(B) else J['total'])
    for j, p in enumerate(b):
        z = b[j+1]['a'] if j + 1 < len(b) else fim
        L.append(f"Dialogue: 0,{h(p['a'])},{h(z)},L,,0,0,0,," + ' '.join(('{\\c&H4AD9FF&}' + x['w'] + '{\\c&HF0FAFF&}') if k == j else x['w'] for k, x in enumerate(b)))
open('saida/legenda.ass', 'w').write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: L,Poppins,146,&H00F0FAFF,&H00F0FAFF,&H00261724,&H80261724,-1,0,0,0,100,100,0,0,1,11,4,2,40,40,385,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(L) + '\n')
print(len(B), 'blocos')
