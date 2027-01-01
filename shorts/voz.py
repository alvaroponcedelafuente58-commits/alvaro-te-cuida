"""Uso: python voz.py ep01 <carpeta_supertonic> <salida>  -> audio.wav y tiempos.json"""
import sys,json,re,numpy as np,soundfile as sf,sherpa_onnx as so
from scipy.signal import resample_poly,fftconvolve,butter,sosfilt
ep,D,out=sys.argv[1:4];D+='/'
c=so.OfflineTtsSupertonicModelConfig(tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin',**{k:D+k+'.int8.onnx' for k in('duration_predictor','text_encoder','vector_estimator','vocoder')})
tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=c,num_threads=4)))
S=44100;rng=np.random.default_rng(3);NARR=1
def filt(x,f,t):return sosfilt(butter(2,f,t,fs=S,output='sos'),x)
def say(t,sid,vel=1.1):
    g=so.GenerationConfig();g.sid=sid;g.speed=vel;g.num_steps=12;g.extra={'lang':'es'}
    a=tts.generate(t,g);x=np.array(a.samples,dtype=float);assert a.sample_rate==S
    # recorta los silencios de los bordes y acorta las pausas internas a 0,14 s
    e=np.convolve(abs(x),np.ones(441)/441,'same')>.006;i=np.where(e)[0];x,e=x[i[0]:i[-1]+900],e[i[0]:i[-1]+900]
    keep=np.ones(len(x),bool);run=0;lim=int((.38 if '...' in t else .14)*S)
    for j in range(len(x)):
        run=0 if j>=len(e) or e[j] else run+1
        if run>lim:keep[j]=False
    x=x[keep];x=filt(x,85,'highpass');x=x/np.sqrt((x**2)[abs(x)>.02].mean())*.17
    return np.tanh((x+.25*filt(x,3500,'highpass'))*1.25)
def chunks(l):
    ws=[];hl=False
    for w in l.split():
        if '*' in w[:3]:hl=True
        ws.append([w.replace('*',''),hl])
        if re.search(r'\w[^\w*]*\*',w):hl=False
    ch=[];cur=[];n=lambda c:sum(len(q[0])+1 for q in c)
    for w in ws:
        if cur and (cur[-1][0][-1] in '.?!:,' and n(cur)>7 or n(cur)+len(w[0])>21 and len(cur[-1][0].strip('¡¿'))>3 or n(cur)+len(w[0])>30):ch.append(cur);cur=[]
        cur.append(w)
    return ch+[cur],n
L=json.load(open(ep+'/guion.json'));CF={} if isinstance(L,list) else L;L=CF.get('lineas',L);voz=[];meta=[];t=0.
for l in L:
    if not l['s']:
        d=l['dur'];voz+=[np.zeros(int(d*S))];meta.append(dict(t=t,d=int(d*S)/S,caps=[]));t+=int(d*S)/S;continue
    y=say(l.get('dice') or re.sub(r'[*«»]','',l['s']),l.get('voz',CF.get('voz',NARR)),CF.get('vel',1.1))
    if l.get('efecto')=='monstruo':
        n_=int(len(y)*1.16);y=np.interp(np.arange(n_)/1.16,np.arange(len(y)),y);z=np.zeros(n_+S//2);z[:n_]+=y
        for k_,(dl,gg) in enumerate([(.05,.5),(.11,.4),(.19,.3),(.3,.2),(.42,.12)]):z[int(dl*S):int(dl*S)+n_]+=y*gg
        y=np.tanh(z*(1+.35*np.sin(2*np.pi*31*np.arange(len(z))/S)))*.8
    elif CF.get('voz'):  # narrador grave: cuerpo y cercania
        y=np.tanh((y+.5*filt(y,[95,230],'bandpass')-.15*filt(y,[350,600],'bandpass'))*1.2)*.85
    d=len(y)/S;gap=.07 if l['m'] not in('no','X') else .22
    ch,n=chunks(l['s']);W=[n(c)+(5 if c[-1][0][-1] in '.?!,' else 0) for c in ch];p=0;caps=[]
    for q,w in zip(ch,W):caps.append(dict(a=t+p*d,b=t+(p+w/sum(W))*d,w=q));p+=w/sum(W)
    caps[-1]['b']+=gap;g=int(gap*S);voz+=[y,np.zeros(g)];meta.append(dict(t=t,d=(len(y)+g)/S,caps=caps));t+=(len(y)+g)/S
voz=np.concatenate(voz);N=len(voz)
# ---------- musica: 144 pulsos/min en la menor; la seccion sigue al guion ----------
B=60/CF.get('ritmo',144);X=np.zeros((N+S*4,2));sec=[(k['t'],k['t']+k['d'],l['m']) for k,l in zip(meta,L)]
sect=lambda at:next((m for a,b,m in sec if a<=at<b),'E')
def add(at,s,g,pan=0,buf=X):
    i=int(at*S);s=s[:len(buf)-i];buf[i:i+len(s),0]+=s*g*(1-max(0,pan));buf[i:i+len(s),1]+=s*g*(1+min(0,pan))
q_=lambda d:np.arange(int(d*S))/S
def saw(f,d,cut,dec):
    q=q_(d);x=sum(((q*f*k)%1)*2-1 for k in(.995,1,1.006))/3;return filt(x,cut,'lowpass')*np.exp(-q*dec)*np.minimum(1,q*300)
def b808(f,d):
    q=q_(d);ph=2*np.pi*np.cumsum(f*(1+1.6*np.exp(-q*45)))/S;return np.tanh(2.2*np.sin(ph))*np.exp(-q*2.6)*np.minimum(1,(d-q)*60)
def kick():
    q=q_(.3);return np.sin(2*np.pi*(48*q+7*(1-np.exp(-q*35))))*np.exp(-q*11)+.3*np.exp(-q*400)
def clap():
    q=q_(.22);x=filt(rng.normal(size=len(q)),[900,5000],'bandpass');return x*(np.exp(-q*22)+sum(np.exp(-abs(q-k)*500) for k in(.0,.011,.022)))
def hat(o=0):
    q=q_(.16 if o else .05);return filt(rng.normal(size=len(q)),7500,'highpass')*np.exp(-q*(22 if o else 80))
K,C,H=kick(),clap(),hat();mid=lambda m:440*2**((m-69)/12)
roots=[45,41,48,43];ch=[[69,72,76],[65,69,72],[67,72,76],[67,71,74]]  # Am F C G
hook=[76,0,76,79,76,0,74,72, 74,0,72,69,72,0,74,0]
wet=np.zeros_like(X);n=int(N/S/(B/2))
for i in range(n):  # corcheas
    at=i*B/2;m=sect(at);bar=(i//8)%4;b=i%8
    if m in('no','X'):continue
    if m in'ABCD':
        note=ch[bar][[0,1,2,1,0,2,1,2][b]]+(12 if m in'CD' and b%2 else 0);s=saw(mid(note),.3,2600 if m in'CD' else 1500,11);add(at,s,.16,.4*(-1)**i);add(at,s,.10,buf=wet)
    if m in'ACD':
        pat=(0,3,6) if m!='A' else (0,5)
        if b in pat:add(at,b808(mid(roots[bar]-12),.42),.33);add(at,K,.55)
        if b==4:add(at,C,.17);add(at,C,.05,buf=wet)
        add(at,H,.08,.3);
        if m in'CD':add(at+B/4,H,.05,-.3)
        if m in'CD' and i%16 in(14,15):[add(at+k*B/6,H,.06) for k in range(3)]
    if m=='B':
        if b in(0,4):add(at,K,.4);add(at,saw(mid(roots[bar]-12),.4,500,4),.25)
        if b==2 or b==6:add(at,H,.08)
    if m=='D':
        h=hook[i%16]
        if h:s=saw(mid(h),.38,4200,6);add(at,s,.17);add(at,s,.13,buf=wet)
    if m=='R':  # persecucion: bajo en semicorcheas, bombo y campanas disonantes
        for j in(0,1):add(at+j*B/4,saw(mid([33,33,34,32][bar]+(12 if (b*2+j)%3==2 else 0)),.16,520+260*np.sin(i*.4),14),.5,.1)
        if b%2==0:add(at,K,.6)
        else:add(at,H,.09,.3)
        if b==4:add(at,C,.12);add(at,C,.08,buf=wet)
        if b in(0,3):q=q_(1.2);f=mid([81,82,80,87][(i//4)%4]);s=(np.sin(2*np.pi*f*q)+.5*np.sin(2*np.pi*f*2.76*q))*np.exp(-q*5);add(at,s,.07,-.4);add(at,s,.10,buf=wet)
    if m=='T':  # caja de musica rota sobre un zumbido grave
        if b%2==0:q=q_(1.6);f=mid([76,72,69,71,72,68,69,64][(i//2)%8])*(1+.006*np.sin(i));s=(np.sin(2*np.pi*f*q)+.35*np.sin(2*np.pi*f*3.01*q))*np.exp(-q*4);add(at,s,.10,.3*(-1)**(i//2));add(at,s,.14,buf=wet)
        if b==0:s=saw(mid(33),B*4,260,.3)+saw(mid(34),B*4,260,.3);add(at,s,.3);add(at,s,.1,buf=wet)
        if b in(0,1):add(at,K,.35)
    if m=='E':
        if b%4==0:s=saw(mid([57,58,57,56][bar]),.9,700,2);add(at,s,.3);add(at,s,.2,buf=wet)
        if b%2==0:add(at,hat(),.06)
# ---------- efectos ----------
def ruido(d,a,b):
    q=q_(d);x=rng.normal(size=len(q));k=np.linspace(0,1,len(q));return filt(x,a,'lowpass')*(1-k)+filt(x,b,'lowpass')*k
def fx(k):
    if k=='golpe':q=q_(1.1);return .75*np.sin(2*np.pi*(36*q+9*(1-np.exp(-q*14))))*np.exp(-q*4)+.25*filt(rng.normal(size=len(q)),1200,'lowpass')*np.exp(-q*13)
    if k=='trueno':q=q_(1.8);return filt(rng.normal(size=len(q)),220,'lowpass')*np.exp(-q*2)*2.2
    if k=='magia':q=q_(.7);return sum(np.where(q>j*.055,np.sin(2*np.pi*mid(f)*(q-j*.055))*np.exp(-(q-j*.055)*9),0) for j,f in enumerate([81,84,88,93,96]))*.13
    if k=='zum':q=q_(.5);return ruido(.5,800,6000)*np.sin(np.pi*q/.5)**2*.42
    if k=='fuego':q=q_(.9);return ruido(.9,2500,500)*np.minimum(1,q*15)*np.exp(-q*2.5)*.45
    if k in('sube','baja'):q=q_(.65);r=np.linspace(0,1,len(q));r=r if k=='sube' else 1-r;return np.sin(2*np.pi*np.cumsum(180*4**r)/S)*np.sin(np.pi*q/.65)*.17
    if k=='plop':q=q_(.12);return np.sin(2*np.pi*np.cumsum(300+3500*q)/S)*np.exp(-q*25)*.35
    if k=='pip':q=q_(.13);return np.sign(np.sin(2*np.pi*880*q))*np.exp(-q*12)*.12
    if k=='latido':q=q_(.5);z=lambda o:np.where(q>o,np.sin(2*np.pi*52*(q-o))*np.exp(-(q-o)*16),0);return (z(0)+.7*z(.2))*.9
    if k=='pasos':
        q=q_(3.2);x=np.zeros(len(q))
        for j in range(16):
            o=int(j*.2*S);w=q_(.09);p=(np.sin(2*np.pi*95*w)*np.exp(-w*50)+filt(rng.normal(size=len(w)),2500,'lowpass')*np.exp(-w*60)*.7)*(.55 if j%2 else .7);x[o:o+len(w)]+=p[:len(x)-o]
        return x*.55*np.minimum(1,(3.2-q)*3)
    if k=='pisada':q=q_(.7);return np.sin(2*np.pi*(40*q+5*(1-np.exp(-q*20))))*np.exp(-q*7)*.9
    if k=='click':q=q_(.05);return filt(rng.normal(size=len(q)),2500,'highpass')*np.exp(-q*120)*.6
    if k=='zumbido':q=q_(1.3);return np.tanh(3*np.sin(2*np.pi*100*q))*(.6+.4*(rng.random(len(q)//900+1).repeat(900)[:len(q)]>.35))*np.sin(np.pi*q/1.3)*.10
    if k=='aliento':q=q_(1.7);return filt(rng.normal(size=len(q)),[180,900],'bandpass')*np.sin(np.pi*q/.85)**2*1.1
    if k=='susto':
        q=q_(1.15);x=sum(np.sign(np.sin(2*np.pi*f*q*(1+.02*np.sin(2*np.pi*13*q)))) for f in(622,659,698,932,988,1480))/6
        return (x*.5+filt(rng.normal(size=len(q)),[600,5000],'bandpass')*.6)*np.exp(-q*2.2)*np.minimum(1,q*400)+np.sin(2*np.pi*(34*q+10*(1-np.exp(-q*12))))*np.exp(-q*3)*.9
    if k=='parada':q=q_(.45);return np.sin(2*np.pi*np.cumsum(420*np.exp(-q*6))/S)*np.exp(-q*5)*.3
F=np.zeros_like(X)
for k,l in zip(meta,L):
    for name,f in l['fx']:s=fx(name);add(k['t']+f*k['d'],s,1,buf=F);add(k['t']+f*k['d'],s,.18,buf=wet)
q=q_(1.1);ir=rng.normal(size=(len(q),2))*np.exp(-q*5)[:,None];wet=np.stack([fftconvolve(wet[:,j],ir[:,j])[:len(X)] for j in(0,1)],1)*.05
env=np.convolve(abs(voz),np.ones(3500)/3500,'same');duck=1-.45*np.minimum(1,env/.08)
M=(X+wet)[:N]*CF.get('musica',.62);v=voz[:,None]
mix=np.tanh((v+M*duck[:,None]+F[:N]*.75)*1.05)
sf.write(out+'/audio.wav',mix*.95,S);sf.write(out+'/voz.wav',voz,S)
json.dump(dict(dur=N/S,lines=meta),open(out+'/tiempos.json','w'),ensure_ascii=False)
r=lambda x:20*np.log10(np.sqrt((x**2).mean()));print('duracion',round(N/S,1),'voz dB',round(r(voz),1),'musica dB',round(r(M*duck[:,None]),1))
for k in meta:print(round(k['t'],1),' | '.join(' '.join(w[0] for w in c['w']) for c in k['caps']))
