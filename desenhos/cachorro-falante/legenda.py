"""Legenda sincronizada (palavra atual em amarelo), no padrão dos outros desenhos: grava saida/legenda.ass a partir de tempos.json."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
J = json.load(open('tempos.json')); P = J['palavras']; B = []
for p in P:  # blocos de até 3 palavras ou 17 letras, sem misturar frases
    b = B[-1] if B else None
    if b and b[0]['f'] == p['f'] and len(b) < 3 and len(' '.join(x['w'] for x in b + [p])) <= 17 and b[-1]['w'][-1] not in ',.:?…': b.append(p)
    else: B.append([p])
h = lambda t: f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
L = []
for i, b in enumerate(B):
    if b[0]['a'] < 1.6: continue  # no começo quem aparece é o nome da história
    fim = min(b[-1]['z'] + .25, B[i+1][0]['a'] if i + 1 < len(B) else J['total'])
    for j, p in enumerate(b):
        z = b[j+1]['a'] if j + 1 < len(b) else fim
        L.append(f"Dialogue: 0,{h(p['a'])},{h(z)},L,,0,0,0,," + ' '.join(('{\\c&H4AD9FF&}' + x['w'] + '{\\c&HF0FAFF&}') if k == j else x['w'] for k, x in enumerate(b)))
W = lambda f, k=0: [p['a'] for p in P if p['f'] == f][k]
W0, Y0 = '{\\c&H00FFFFFF&}', '{\\c&H0023D2FF&}'
for i, x in enumerate([W0 + 'E SE SEU', Y0 + 'CACHORRO', W0 + 'PUDESSE ' + Y0 + 'FALAR?']): L.append(f'Dialogue: {3-i+1},{h(0)},{h(1.62)},T,,0,0,0,,{{\\pos(540,{100+i*146})\\t(60,170,\\fscx107\\fscy107)\\t(170,330,\\fscx100\\fscy100)\\fad(0,120)}}{x}')  # igual à capa, com um pulso
for i, x in enumerate([W0 + 'Valorize seu', Y0 + 'melhor amigo', W0 + 'enquanto ele está', Y0 + 'ao seu lado']): L.append(f"Dialogue: {5-i},{h(67.6 + .22*i)},{h(J['total'] + .1)},T,,0,0,0,,{{\\pos(540,{150+i*118})\\fs142\\bord13\\fad(350,0)}}{x}")
open('saida/legenda.ass', 'w').write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: T,Poppins,188,&H00FFFFFF,&H00FFFFFF,&H00261724,&H80261724,-1,0,0,0,100,100,0,0,1,16,7,5,20,20,20,1
Style: L,Poppins,146,&H00F0FAFF,&H00F0FAFF,&H00261724,&H80261724,-1,0,0,0,100,100,0,0,1,11,4,2,40,40,385,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + '\n'.join(L) + '\n')
print(len(B), 'blocos')
