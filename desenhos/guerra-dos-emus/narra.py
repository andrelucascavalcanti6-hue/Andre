"""uso: narra.py v2|v3 tomadas linhas(ex 0,1 ou all) exag cfg"""
import sys,time,json,os,torch,soundfile as sf
torch.set_num_threads(4)
from huggingface_hub import hf_hub_download as H
from safetensors.torch import load_file
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
ver,n,sel,ex,cfg=sys.argv[1],int(sys.argv[2]),sys.argv[3],float(sys.argv[4]),float(sys.argv[5])
L=json.load(open('linhas.json')); idx=range(len(L)) if sel=='all' else [int(x) for x in sel.split(',')]
m=C.from_pretrained(device='cpu')
if ver=='v3':
    s=load_file(H('ResembleAI/chatterbox','t3_mtl23ls_v3.safetensors')); s=s.get('model',[s])[0] if 'model' in s else s
    print('t3',m.t3.load_state_dict(s,strict=False),flush=True)
    g=load_file(H('ResembleAI/chatterbox','s3gen_v3.safetensors')); r=m.s3gen.load_state_dict(g,strict=False)
    print('s3gen faltam',len(r.missing_keys),r.missing_keys[:4],'sobram',len(r.unexpected_keys),r.unexpected_keys[:4],flush=True)
    m.t3.eval(); m.s3gen.eval()
m.prepare_conditionals('k_pm_alex.wav',exaggeration=ex)
os.makedirs('tomadas',exist_ok=True)
for i in idx:
    for k in range(n):
        torch.manual_seed(100*i+k); t=time.time()
        w=m.generate(L[i],language_id='pt',exaggeration=ex,cfg_weight=cfg,temperature=.75).squeeze().numpy()
        sf.write(f'tomadas/{ver}_{i:02d}_{k}.wav',w,m.sr); print(ver,i,k,round(len(w)/m.sr,2),'em',round(time.time()-t),flush=True)
