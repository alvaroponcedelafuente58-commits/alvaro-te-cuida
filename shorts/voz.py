"""Uso: python voz.py ep01 <carpeta_voz> <salida>  -> audio.wav y tiempos.json"""
import sys,json,re,numpy as np,soundfile as sf
ep,vd,out=sys.argv[1:4]
import glob
m=glob.glob(vd+"/*.onnx")[0]
from piper import PiperVoice,SynthesisConfig
tts=PiperVoice.load(m);cfg=SynthesisConfig(length_scale=.95)
lines=json.load(open(ep+"/guion.json"));S=44100;rng=np.random.default_rng(1)
voz=[];meta=[];t=0.0
for l in lines:
    a=list(tts.synthesize(re.sub(r"[*«»]","",l),cfg));sr=a[0].sample_rate
    x=np.concatenate([c.audio_float_array for c in a]);nz=np.where(abs(x)>.01)[0];x=x[max(0,nz[0]-400):nz[-1]+1200]
    y=np.interp(np.arange(int(len(x)*S/sr))*sr/S,np.arange(len(x)),x)
    y=y/abs(y).max()*.85
    gap=.16;d=len(y)/S
    # subtitulos: trozos de unas 4 palabras; * marca amarillo
    ws=[];hl=False
    for w in l.split():
        if w.startswith("*") or w.startswith("¡*"):hl=True
        ws.append([w.replace("*",""),hl])
        if w.rstrip(".,»").endswith("*") or w.endswith("*"):hl=False
    ch=[];cur=[]
    for w in ws:
        n=sum(len(c[0])+1 for c in cur)
        if cur and (cur[-1][0][-1] in ".?!:," and n>8 or n+len(w[0])>22 and len(cur[-1][0].strip("¡¿"))>3 or n+len(w[0])>32):ch.append(cur);cur=[]
        cur.append(w)
    ch.append(cur);tot=sum(sum(len(w[0])+1 for w in c) for c in ch);p=0;caps=[]
    for c in ch:
        k=sum(len(w[0])+1 for w in c)/tot;caps.append(dict(a=t+p*d,b=t+(p+k)*d,w=c));p+=k
    caps[-1]["b"]+=gap
    meta.append(dict(t=t,d=d+gap,caps=caps));voz+= [y,np.zeros(int(gap*S))];t+=(len(y)+int(gap*S))/S
end=1.6;voz=np.concatenate(voz+[np.zeros(int(end*S))]);N=len(voz);T=np.arange(N)/S
mus=np.zeros(N);bpm=112;b=60/bpm
def add(at,s,g):
    i=int(at*S);s=s[:max(0,N-i)];mus[i:i+len(s)]+=s*g
def note(f,d,dec):
    q=np.arange(int(d*S))/S;return (np.sin(2*np.pi*f*q)+.3*np.sin(4*np.pi*f*q))*np.exp(-q*dec)*np.minimum(1,q*200)
prog=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
dark=meta[-2]["t"];i=0
while i*b/2<dark:
    ch=prog[(i//8)%4];add(i*b/2,note(ch[i%3]*2,.4,9),.10)
    if i%4==0:
        q=np.arange(int(.25*S))/S;add(i*b/2,np.sin(2*np.pi*(45*q+6*(1-np.exp(-q*30))))*np.exp(-q*14),.35);add(i*b/2,note(ch[0]/2,.8,3),.16)
    if i%4==2:add(i*b/2,rng.normal(size=int(.12*S))*np.exp(-np.arange(int(.12*S))/S*40),.07)
    i+=1
def whoosh(at,d=.35,g=.10):
    n=int(d*S);x=np.convolve(rng.normal(size=n),np.ones(24)/24,"same");add(max(0,at-d/2),x*np.sin(np.pi*np.arange(n)/n)**2,g*3)
for k in meta[1:]:whoosh(k["t"])
for k in (2,9,16):whoosh(meta[k]["t"]+meta[k]["d"]*.6,.7,.2)
q=np.arange(int(4*S))/S;add(dark,np.sin(2*np.pi*55*q)*np.minimum(1,q)*np.exp(-q*.2)*.8,.25)
h=meta[-1]["t"]+meta[-1]["d"]*.62;q=np.arange(int(2.5*S))/S;add(h,np.sin(2*np.pi*(38*q+10*(1-np.exp(-q*6))))*np.exp(-q*1.6),.9)
mix=voz+mus*.8;mix=np.tanh(mix*1.1)*.9
sf.write(out+"/audio.wav",mix,S);json.dump(dict(dur=N/S,lines=meta),open(out+"/tiempos.json","w"),ensure_ascii=False)
print("duracion",round(N/S,1));[print(round(k["t"],1)," | ".join(" ".join(w[0] for w in c["w"]) for c in k["caps"])) for k in meta]
