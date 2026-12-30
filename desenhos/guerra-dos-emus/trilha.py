"""Trilha e efeitos originais, sintetizados. uso: trilha.py cortes.json voz.wav saida.wav"""
import sys,json,numpy as np
sys.path.insert(0,'/root/.claude/skills/desenho-animado/templates/audio')
from dsp import *
import instruments as I, sfx_gen as S
C=json.load(open(sys.argv[1])); D=C['total']/30; K=C['k']; A={c['id']:c['a']/30 for c in C['cuts']}; B={c['id']:c['b']/30 for c in C['cuts']}
r=rng(5); n=ns(D+3); mus=np.zeros((2,n)); fx=np.zeros((2,n)); hz=lambda m:440*2**((m-69)/12)
# marcha cômica em dó menor/maior, 116 bpm
bt=60/116; bar=4*bt
CH=[(48,(60,63,67)),(43,(59,62,67)),(48,(60,63,67)),(44,(60,63,68)),(41,(60,65,68)),(48,(60,63,67)),(43,(59,65,67)),(48,(60,63,67))]
ME=[(0,72,1),(1,75,.5),(1.5,74,.5),(2,72,1),(3,67,1),(4,71,1),(5,74,.5),(5.5,72,.5),(6,71,1),(7,67,1),(8,72,.5),(8.5,74,.5),(9,75,.5),(9.5,77,.5),(10,79,1.5),(12,80,1),(13,79,.5),(13.5,77,.5),(14,75,1),(15,72,1),(16,77,1),(17,80,.5),(17.5,79,.5),(18,77,1),(19,72,1),(20,75,1),(21,79,.5),(21.5,77,.5),(22,75,1),(23,72,1),(24,74,.5),(24.5,75,.5),(25,77,.5),(25.5,74,.5),(26,71,1),(27,74,1),(28,72,1.5)]
ps={}
def pz(m,v): 
    if m not in ps: ps[m]=I.pluck(hz(m),1,r)
    return ps[m]*v
sn=[I.snare(v,r) for v in (.35,.6)]; mut=[(K['oque']+.1,A['tiro']-.15),(K['travou']-.05,A['ideia']-.05)]
quiet=lambda t:any(a<=t<b for a,b in mut)
nb=int(D/bar)+1
for b in range(nb):
    t0=b*bar; bass,ch=CH[b%8]; big=any(A[k]-.3<=t0<B[k] for k in('marcha','tropa','tiro','espalha','caminhao','mira','recua','placar'))
    for q in range(4):
        t=t0+q*bt
        if quiet(t) or t>D-1.2: continue
        if q%2==0: place(mus,pan(I.brass(hz(bass-(5 if q==2 else 0)),bt*.55,.55,r,'tuba'),-.1) if big else pan(pz(bass+(0 if q==0 else 7),1.0),-.1),t,.5 if big else .75)
        else:
            for m in ch: place(mus,pan(pz(m,.42),.25),t)
        if big:
            for k,v in((0,1),(.5,0),(.75,0)): place(mus,pan(sn[v],.1),t+k*bt,.2)
    if b%16>=8 or big:
        for q,m,d in ME:
            if b%8*4<=q<b%8*4+4:
                t=t0+(q-b%8*4)*bt
                if not quiet(t) and t<D-1.3: place(mus,pan(I.fife(hz(m+12),d*bt*.85,.5,r) if big else I.glock(hz(m+12),.35,r,.9),.3),t,.28)
t=D-1.35
for m in(48,60,64,67,72): place(mus,I.brass(hz(m),.75,.7,r,'horn'),t,.2)
place(mus,I.timpani(hz(36),.8,r),t,.5); place(mus,I.cymbal(.6,r),t,.35)
# efeitos
def nz(d,lo,hi,tau): x=bp(r.standard_normal(ns(d)),lo,hi); return x*np.exp(-tt(d)/tau)
def shot(): return fades(nz(.16,180,5200,.022)*1.1+lp(nz(.16,60,900,.04),500)*1.6,.0005,.02)
def boom(): return lp(nz(1.6,30,700,.35),420)*3+I.timpani(48,1,r,1.6)*1.2
def squawk(b=310,d=.24,v=1.): x=tt(d); f=b*(1+.35*np.sin(np.pi*x/d))*(1+.03*np.sin(TAU*32*x)); y=np.tanh(3*np.sin(phase(f))); return bp(y,350,2600)*np.sin(np.pi*x/d)**.6*v
def grunt(b=95,d=.2): x=tt(d); return lp(np.sin(TAU*b*x)*(1+np.sin(TAU*31*x)),400)*np.sin(np.pi*x/d)      # tambor do emu
def boing(): x=tt(.5); return np.sin(phase(170+120*np.exp(-x*5)+38*np.sin(TAU*13*x)*np.exp(-x*4)))*np.exp(-x*6)
def pop(f=420): x=tt(.1); return np.sin(phase(f*(1+1.2*x/.1)))*np.exp(-x*32)
def step(v=.5): return lp(nz(.11,70,1300,.022),900)*v
def slide(a,b,d): x=tt(d); return np.sin(phase(a+(b-a)*(x/d)**.8+7*np.sin(TAU*6*x)))*np.sin(np.pi*np.clip(x/d,0,1))**.4
F=lambda x,t,g=1.,p=0.: place(fx,pan(np.asarray(x),p),t,g)
place(fx,S.breeze(D,r,.35),0,.12)
for c in C['cuts'][1:]:
    if c['id'] in('perdeu','colheita','retrato','corre','marcha','tiro','ideia','caminhao','recua','canhao','placar'): F(S.whoosh(.42,r,.14),c['a']/30-.1,.16)
F(squawk(280,.38),K['perdeu']+.28,.2)
for i in range(26): F(step(.8),A['invasao']+.1+i*(B['invasao']-A['invasao'])/26,.25+.012*i,(i%5-2)/3)
for i in range(4): F(squawk(260+40*i,.2),K['vinte']+i*.19,.1,(i-1.5)/2)
for i in range(int((B['corre']-A['corre'])*6.2)): F(step(1),A['corre']+i/6.2,.32)
for i in range(int((B['rodizio']-A['rodizio'])*8)): F(nz(.05,1200,6000,.012),A['rodizio']+i/8,.16,(i%3-1)*.4)
for i in range(int((B['marcha']-A['marcha'])*3.5)): F(step(1.2),A['marcha']+i/3.5,.5)
F(pop(300),K['soldados'],.25,-.4); F(pop(380),K['soldados']+.08,.25,.4)
for i in range(2): F(S.clink(r),K['metra']+.05+i*.1,.3,i-.5)
for i in range(6): F(step(1.6),K['balas']-.3+i*.07,.5,(i%2-.5))
F(boing(),K['oque']+.05,.16); F(squawk(240,.3),K['oque']+.5,.12)
F(I.cymbal(.7,r),A['tudo']+.12,.22); F(I.timpani(hz(36),.9,r),A['tudo']+.12,.5)
def burst(a,b,g):
    x=a
    while x<b: F(shot(),x,g,r.uniform(-.15,.15)); x+=2/15
burst(A['tiro']+.55,B['tiro'],.17); burst(A['espalha'],B['espalha'],.1); burst(A['emboscada']+.3,K['travou']-.12,.17); burst(A['caminhao']+.2,B['mira'],.075)
for i in range(16): F(squawk(r.uniform(250,420),.17),A['espalha']+i*(B['espalha']-A['espalha'])/16,.075,r.uniform(-.8,.8))
for i in range(4): F(S.clink(r),K['travou']+i*.13,.34)
F(slide(620,190,.75),K['travou']+.3,.1); F(nz(.8,900,6000,.35),K['travou'],.1)
F(I.glock(hz(88),.7,r),A['ideia']+.35,.25); F(slide(900,260,.45),K['arma']-.2,.08); F(step(2.5),K['arma']+.25,.9)
d=B['mira']-A['caminhao']; x=tt(d); f=46+7*np.sin(TAU*2.1*x); F(lp(np.sign(np.sin(phase(f)))*(.6+.4*np.sin(TAU*13*x)),420)*np.minimum(1,x*8)*np.minimum(1,(d-x)*8),A['caminhao'],.15)
for i in range(int(d*4.1)): F(step(1.8),A['caminhao']+i/4.1,.42); F(S.clink(r),A['caminhao']+i/4.1+.05,.09)
for i in range(38): F(S.clink(r),A['capsulas']+i*.042,.1,r.uniform(-.6,.6))
for i in range(int((B['comendo']-A['comendo'])*7)): F(nz(.05,1200,6000,.012),A['comendo']+i/7,.15)
for i in range(3): F(grunt(),K['comendo']+.45+i*.16,.4)
for i in range(int((K['depois']-A['recua'])*3)): F(step(.9),A['recua']+i/3,.35)
for i in range(int((B['recua']-K['depois'])*4.2)): F(step(1.2),K['depois']+i/4.2,.45)
F(pop(500),K['dez'],.25); F(I.triangle(.5,r),K['dez'],.2)
ts=K['mosq']+.75; d=B['canhao']-A['canhao']; x=tt(d); F(bp(np.sign(np.sin(phase(540+60*np.sin(TAU*1.1*x)+30*np.sin(TAU*3.7*x)))),500,4000)*np.minimum(1,x*4)*np.minimum(1,(d-x)*4),A['canhao'],.032,.3)
F(boom(),ts,.36)
for i in range(int((B['alvo']-A['alvo'])*7)): F(step(1),A['alvo']+i/7,.33,(i%3-1)*.6)
for k,f in(('um',84),('zero',72)): F(I.glock(hz(f),.9,r),K[k],.25); F(step(2),K[k],.5)
for i in range(9): F(squawk(260+25*(i%4),.18),K['um']+.35+i*.24,.075,(i%3-1)*.6)
for i in range(30): F(nz(.045,900,5000,.012),K['zero']+.2+i*.045+r.uniform(0,.02),.13,r.uniform(-.8,.8))
# mixagem: voz na frente, música abaixa quando ela fala
v=read_wav(sys.argv[2]); v=v[0] if isinstance(v,tuple) else v; v=st(np.asarray(v,float)); v=np.pad(v,((0,0),(0,max(0,n-v.shape[1]))))[:,:n]
e=np.sqrt(lp(v[0]**2,6,1).clip(0)); on=lp((e>.012).astype(float),2.2,1).clip(0,1)
mus=mus/np.sqrt((mus**2).mean())*dbg(-23.5)*(1-.42*on); fx*=.8*(1-.2*on)
mix=v+mus+fx; mix=mix[:,:ns(D)]; mix[:,-ns(.25):]*=np.linspace(1,0,ns(.25)); mix=np.tanh(mix*.9)/.9; L_=integrated(mix); mix*=dbg(-14.5-L_)
from scipy.ndimage import maximum_filter1d,uniform_filter1d
pk=maximum_filter1d(np.abs(mix).max(0),385); g=uniform_filter1d(np.minimum(1,.84/np.maximum(pk,1e-6)),385); mix*=g
print('dur',D,'LUFS',round(integrated(mix),1),'pico',np.abs(mix).max()); write_wav(sys.argv[3],mix,16)
rm=lambda z:round(20*np.log10(np.sqrt((z**2).mean())+1e-9),1); print('voz',rm(v),'música',rm(mus),'efeitos',rm(fx))
