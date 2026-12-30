"""Escolhe a melhor tomada de cada frase, monta a narração, trata o som e grava tempos.json."""
import json,glob,re,unicodedata,subprocess,difflib,sys,numpy as np,soundfile as sf
from faster_whisper import WhisperModel as W
L=json.load(open('linhas.json')); N={'32':'trinta dois','1932':'mil novecentos e trinta e dois','20':'vinte','50':'cinquenta','2':'dois','10':'dez','2500':'duas mil e quinhentas','1':'um','0':'zero'}
def norm(s):
    s=re.sub(r'(\d)[.,](\d)',r'\1\2',s.lower()); s=re.sub(r'\d+',lambda m:N.get(m[0],m[0]),s)
    s=unicodedata.normalize('NFD',s); s=re.sub(r'[̀-ͯ]','',s); return re.sub(r'[^a-z ]',' ',s).split()
m=W('small',compute_type='int8'); esc=[]
for i,l in enumerate(L):
    alvo=norm(l); c=[]
    for f in sorted(glob.glob(f'tomadas/v2_{i:02d}_*.wav')):
        s,_=m.transcribe(f,language='pt',word_timestamps=True); ws=[w for x in s for w in x.words]
        r=difflib.SequenceMatcher(None,' '.join(alvo),' '.join(norm(' '.join(w.word for w in ws)))).ratio()
        x,sr=sf.read(f); gap=max([b.start-a.end for a,b in zip(ws,ws[1:])] or [0]); rate=len(l)/(len(x)/sr)
        c.append((r-max(0,gap-.7)*.2-abs(rate-15.5)*.008,r,f,round(len(x)/sr,2),round(gap,2),' '.join(w.word.strip() for w in ws)))
    c.sort(reverse=True); esc.append(c[0]); print(i,[ (round(a[0],2),round(a[1],2),a[3],a[4],a[2][-5]) for a in c],'|',c[0][5])
json.dump([e[2] for e in esc],open('escolha.json','w'))
P=[.4,.42,.42,.4,.32,.5,.35,.42,.42,.42,.42,.45,1.6]
sr=24000; out=[np.zeros(int(.12*sr))]; pos=[]
for e,p in zip(esc,P):
    x,_=sf.read(e[2]); fr=int(.01*sr); en=np.array([np.sqrt((x[k:k+fr]**2).mean()) for k in range(0,len(x)-fr,fr)]); on=np.where(en>en.max()*.025)[0]
    x=x[max(0,on[0]*fr-int(.03*sr)):min(len(x),(on[-1]+1)*fr+int(.09*sr))]; n=int(.012*sr); x[:n]*=np.linspace(0,1,n); x[-3*n:]*=np.linspace(1,0,3*n)
    r=np.sqrt((x[np.abs(x)>.02]**2).mean()); x=x*(.09/r); a=sum(map(len,out))/sr; out+=[x]; pos.append((a,a+len(x)/sr)); out+=[np.zeros(int(p*sr))]
sf.write('bruta.wav',np.concatenate(out),sr)
# nitidez: corta grave, tira "caixa", presença e ar (com harmônicos), de-esser, compressão leve, sala discreta
subprocess.run(['ffmpeg','-y','-v','error','-i','bruta.wav','-af','aresample=48000:resampler=soxr,highpass=f=75,equalizer=f=320:t=q:w=1.1:g=-2.5,equalizer=f=140:t=q:w=1:g=1.2,equalizer=f=3400:t=q:w=0.9:g=3,aexciter=level_out=1:amount=1.6:drive=5:freq=6000:ceil=15000,highshelf=f=9000:g=2.5,deesser=i=0.35:m=0.5:f=0.5,acompressor=threshold=-22dB:ratio=2.8:attack=6:release=110:makeup=1.6,aecho=1:0.9:11|19|31:0.045|0.03|0.02,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000','-ac','1','voz.wav'],check=True)
s,_=m.transcribe('voz.wav',language='pt',word_timestamps=True,condition_on_previous_text=False); ws=[(w.start,w.end,w.word.strip()) for x in s for w in x.words]
print('TUDO:',' '.join(w[2] for w in ws)); lines=[]
for (a,b),l in zip(pos,L):
    # alinha o texto certo com os tempos ouvidos
    h=[w for w in ws if a-.15<=(w[0]+w[1])/2<=b+.15]; t=l.split(); tt=[' '.join(norm(x)) for x in t]; hh=[' '.join(norm(w[2])) for w in h]; T=[None]*len(t)
    for bl in difflib.SequenceMatcher(None,tt,hh,autojunk=False).get_matching_blocks():
        for k in range(bl.size): T[bl.a+k]=h[bl.b+k][0]
    kn=[(-1,a)]+[(k,v) for k,v in enumerate(T) if v is not None]+[(len(t),b)]
    T=[float(np.interp(k,[x[0] for x in kn],[x[1] for x in kn])) if v is None else v for k,v in enumerate(T)]
    lines.append(dict(a=round(a,3),b=round(b,3),w=[[round(x,3),y] for x,y in zip(T,t)]))
d=len(np.concatenate(out))/sr; json.dump(dict(dur=round(d,3),lines=lines),open('tempos.json','w'),ensure_ascii=False); print('duração',d)
