"""Legenda da intro: nome da história no alto (desde o quadro 0) e uma ou duas palavras por vez no meio."""
import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__))); W = [p for p in json.load(open('tempos.json'))['palavras'] if p['f'] <= 2]
h = lambda t: f'0:00:{int(t):02d}.{int(round(t % 1 * 100)) % 100:02d}'
L = [f"Dialogue: 1,{h(0)},{h(1.95)},T,,0,0,0,,{{\\c&H00FFFFFF&}}E SE SEU {{\\c&H0023D2FF&}}VÔ\\N{{\\c&H00FFFFFF&}}ENTRASSE NO\\NSEU {{\\c&H0023D2FF&}}JOGO?"]
B = []; num = 'mil novecentos e cinquenta'.split(); W = [p for p in W if p['a'] >= 1.95 or p['f'] > 0]; i = 0
while i < len(W):
    if W[i]['w'] == 'mil': g = W[i:i + 4]; txt = '1950'
    else:
        g = [W[i]]
        while i + len(g) < len(W) and W[i + len(g)]['f'] == g[0]['f'] and W[i + len(g)]['w'] != 'mil' and len(' '.join(x['w'] for x in g + [W[i + len(g)]])) <= 10 and g[-1]['w'][-1] not in '.?…!': g.append(W[i + len(g)])
        txt = ' '.join(x['w'] for x in g).strip('.').upper()
    B.append((g[0]['a'], txt)); i += len(g)
for j, (a, x) in enumerate(B): L.append(f"Dialogue: 0,{h(a)},{h(B[j+1][0] if j + 1 < len(B) else 10.6)},L,,0,0,0,,{{\\fscx86\\fscy86\\t(0,80,\\fscx100\\fscy100)}}{x}")
open('saida/intro.ass', 'w').write('''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: T,Poppins,176,&H00FFFFFF,&H00FFFFFF,&H00261724,&H80261724,-1,0,0,0,100,84,0,0,1,15,6,8,20,20,70,1
Style: L,Poppins,132,&H00FFFFFF,&H00FFFFFF,&H00261724,&H80261724,-1,0,0,0,100,100,0,0,1,12,5,2,40,40,430,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
''' + '\n'.join(L) + '\n'); print(B)
