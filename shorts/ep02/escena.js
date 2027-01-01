import {T,W,H,h,cl,ss,mix,mat,box,at,kid,prop,glow,bit,look,light,noche,glowL,luz2,city,text,g,ajuste} from '../motor.js';
ajuste.filtro='saturate(1.05) contrast(1.16) brightness(1.12)';ajuste.borde=.78;
const leo=kid({hair:0x1d1a22,top:0xb3202a,trim:0xf2f2f2,leg:0x23283a,eye:'#4aa0ff'}),nico=kid({hair:0xf0c040,top:0xffc21a,trim:0xe0701a,leg:0x3f6fb5,eye:'#37a35c',style:'gorra'});
const vec=[0,1,2].map(i=>kid({skin:[0xc98a5e,0xffd2ab,0x8a5636][i],hair:[0x2a1712,0xd9812e,0x17110f][i],top:[0x3aa0d8,0x56b36a,0xd94f8a][i],leg:0x2b3a67,style:['coletas','pelo','pincho'][i]}));
const em=(c,i)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i});
// cabeza de farola: la misma para las farolas y para el monstruo
function linterna(){const o=new T.Group(),n=0x14161d;const core=box(.78,1,.78,em(0xffb040,2.2),.1);at(core,0,0,0,o);for(const x of[-.48,.48])for(const z of[-.48,.48])at(box(.12,1.25,.12,n,.02),x,0,z,o);at(box(1.3,.16,1.3,n,.03),0,.66,0,o);at(box(.9,.3,.9,n,.05),0,.85,0,o);at(box(.3,.35,.3,n,.05),0,1.12,0,o);at(box(1.15,.16,1.15,n,.03),0,-.64,0,o);o.core=core.material;return o}
const farola=()=>{const o=prop(new T.Group()),n=0x1a1d26;at(box(.9,.5,.9,n,.08),0,.25,0,o);at(box(.3,5.6,.3,n,.06),0,3,0,o);o.l=linterna();at(o.l,0,6.4,0,o);return o};
const F=Array.from({length:12},farola);
const gorra=prop(new T.Group());at(box(1.8,.5,1.66,0xe0701a,.2),0,0,0,gorra);at(box(1.4,.12,.7,0xe0701a,.05),0,-.16,1,gorra);
// el Farolero
const M=(()=>{const n=mat(0x12141b,{roughness:.5}),r=prop(new T.Group()),P=(x,y,z,p)=>{const q=new T.Group();at(q,x,y,z,p);return q};const c=P(0,3.9,0,r);at(box(.85,2.3,.5,n,.1),0,1.1,0,c);at(box(1.9,.35,.5,n,.1),0,2.2,0,c);
 const limb=(x,y,p,a,b,mano)=>{const s=P(x,y,0,p);at(box(.28,a,.28,n,.06),0,-a/2,0,s);const e=P(0,-a,0,s);at(box(.24,b,.24,n,.06),0,-b/2,0,e);if(mano)for(let i=-1;i<2;i++)at(box(.09,.9,.09,n,.02),i*.15,-b-.35,0,e);s.e=e;return s};
 const aL=limb(-.95,2.2,c,2,2,1),aR=limb(.95,2.2,c,2,2,1),lL=limb(-.28,0,c,2,1.95),lR=limb(.28,0,c,2,1.95);const k=P(0,2.35,0,c);at(box(.2,1,.2,n,.04),0,.4,0,k);const l=linterna();at(l,0,1.5,0,k);
 return{g:r,c,aL,aR,lL,lR,k,l,set(x,y,z,ry=0,s=1){mueca.visible=false;r.visible=true;r.position.set(x,y,z);r.scale.setScalar(s);r.rotation.set(0,ry,0);for(const q of[c,aL,aR,lL,lR,k,aL.e,aR.e,lL.e,lR.e,l])q.rotation.set(0,0,0);return this},
 anda(t,v=5){const w=t*v;lL.rotation.x=Math.sin(w)*.65;lR.rotation.x=-Math.sin(w)*.65;lL.e.rotation.x=.5*Math.max(0,-Math.cos(w));lR.e.rotation.x=.5*Math.max(0,Math.cos(w));aL.rotation.x=-.9+Math.sin(w)*.3;aR.rotation.x=-.9-Math.sin(w)*.3;aL.e.rotation.x=aR.e.rotation.x=-.7;c.rotation.x=.22;k.rotation.z=Math.sin(t*9)*.12+.18;return this},
 luz(i,col=0xffb040){l.core.color.set(col);l.core.emissive.set(col);l.core.emissiveIntensity=2.2*i;if(i>.05){r.updateMatrixWorld(true);const p=l.getWorldPosition(new T.Vector3()),s=r.scale.x;glow(p.x,p.y,p.z,5.5*s,col,.75*i);glow(p.x,p.y,p.z,13*s,col,.28*i);luz2.position.set(p.x,p.y-.3,p.z+1);luz2.color.set(col);luz2.intensity=70*i*s}return this}}})();
const mueca=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#120000';for(const s of[-1,1]){g.beginPath();g.moveTo(64+s*12,46);g.lineTo(64+s*54,22);g.lineTo(64+s*44,56);g.fill()}g.beginPath();g.moveTo(8,74);for(let i=0;i<=8;i++)g.lineTo(8+i*14,i%2?90:72);for(let i=8;i>=0;i--)g.lineTo(8+i*14,(i%2?100:118)-Math.abs(i-4)*6);g.fill();const t=new T.CanvasTexture(c);const m=new T.Mesh(new T.PlaneGeometry(.78,1),new T.MeshBasicMaterial({map:t,transparent:true,fog:false}));at(m,0,0,.42,M.l);return m})();
const poner=(f,x,z,i=1,ry=0)=>{f.visible=true;f.position.set(x,0,z);f.rotation.y=ry;f.l.rotation.set(0,0,0);f.l.core.emissiveIntensity=.05+2*i;f.l.core.color.set(i>.1?0xffb040:0x555a66);f.l.core.emissive.set(i>.1?0xffb040:0x555a66);if(i>.1){glow(x,6.4,z,4.5,0xffb040,.6*i);glow(x,.3,z,5,0xffb040,.13*i)}};
const cara=(x,y,z,i=14,c=0xffd2a8)=>{i*=.42;glowL.position.set(x,y,z);glowL.color.set(c);glowL.intensity=i};
const niebla=(z,t,n=14)=>{for(let i=0;i<n;i++)glow((h(i)-.5)*22+Math.sin(t*.5+i)*1.5,.6+h(i+9)*1.5,z-h(i+4)*26,9,0x5a78b8,.10,true)};
const parp=t=>h(Math.floor(t*16))>.25?1:.25;
export const destellos={6:.45,11:.42};
export const planos=[
// 0 huss huss huss
(t,k)=>{const z=t*9;noche(0,z);leo.set(0,0,z).pose(t,'run').face('susto');cara(1,4.5,z+5,26);mueca.visible=false;M.set(2,0,z-mix(16,9,k)).anda(t,8).luz(parp(t),0xff5a2a);niebla(z-4,t);look(-.5,mix(3,3.3,k),z+mix(6.6,5.4,k),.2,3.7,z,58,.07,t)},
// 1 se apagan las luces
(t,k)=>{const z=10+t*9;noche(0,z+4);F.forEach((f,i)=>poner(f,(i%2?1:-1)*7,z-26+i*5,k<.42+i*.018?1:0));leo.set(0,0,z).pose(t,'run').face('susto');vec.forEach((c,i)=>c.set(-3.6+i*3.4+(i>0?.8:0),0,z-4-i*2).pose(t+i*.3,'run').face('susto'));cara(0,5,z+6,22);niebla(z-6,t);look(mix(4.5,2,k),mix(6.5,4,k),z+mix(15,11,k),0,3,z-3,56,.03,t)},
// 2 si te paras
(t,k)=>{noche(0,0);const q=ss(.45,.6,k);leo.set(0,0,0).pose(t,k<.28?'run':'tired').face(k<.5?'cansado':'susto');if(k>.5){leo.b.rotation.x=0;leo.hd.rotation.x=0}cara(1.5,4,5,20);if(q)mueca.visible=false;M.set(2.3,0,mix(-16,-4,ss(.45,1,k)),0,1.15).luz(q*parp(t));niebla(-3,t);look(mix(-1.2,-.4,k),3.2,mix(8.5,7,k),.2,mix(3,4.6,q),0,mix(50,60,q),.02+.03*q,t)},
// 3 el Farolero
(t,k)=>{noche(0,-10);const e=ss(.72,.8,k),z=-16+t*2.2;mueca.visible=false;M.set(0,0,z,0,1.15).anda(t,3.2).luz(k<.72?.12:parp(t)*1.2);niebla(z+4,t,18);if(k<.72)look(mix(-2.6,-1.6,k),.9,z+11,0,5.2,z,62,.01,t);else{M.k.rotation.z=.5;look(-.4,6.2,z+mix(11,8.6,e),0,8,z+1.5,46,.03,t)}cara(0,2,z+7,16)},
// 4 Nico se ata los cordones
(t,k)=>{noche(0,0);nico.set(0,0,0).pose(t,'tired').face('normal');nico.b.rotation.x=.75;nico.b.position.y=-.35;nico.aL.rotation.x=nico.aR.rotation.x=-1.15;nico.lR.rotation.x=-.7;if(k>.72){nico.hd.rotation.x=-.5;nico.face('susto')}cara(2,4,6,24);const q=ss(.3,1,k);M.set(0,0,mix(-20,-3.4,q),0,1.15).luz(ss(.25,.4,k)*parp(t));M.aL.rotation.x=M.aR.rotation.x=-1.1*ss(.6,1,k);M.c.rotation.x=.3*ss(.6,1,k);niebla(-3,t);look(mix(2.4,1,k),2.3,mix(8.5,7.4,k),0,mix(2.4,4.4,ss(.3,.8,k)),0,mix(50,62,ss(.3,.8,k)),.015,t)},
// 5 manyana siguiente
(t,k)=>{light(.42,0,0,0);for(let i=0;i<5;i++)poner(F[i],6.6,-24+i*9-(i==4?4:0),0);leo.set(1.6,.0,9,Math.PI*.86).pose(t).face('triste');vec[0].set(-5,0,-8,.5).pose(t);cara(0,5,16,10,0xffffff);look(mix(-4,-2.6,k),mix(3,3.6,k),mix(23,20,k),mix(2,4,k),mix(3.6,4.4,k),4,50)},
// 6 su gorra
(t,k)=>{light(.5,0,0,0);poner(F[0],0,0,k>.35?parp(t)*.7:0);gorra.visible=true;gorra.position.set(0,7.55,.05);gorra.rotation.set(-.05,0,.12);look(mix(.5,.2,k),mix(2.5,6,ss(0,.45,k)),mix(8,6,k),0,mix(4,7,ss(0,.45,k)),0,46,k>.45?.03:0,t)},
// 7 tres noches corriendo
(t,k)=>{const z=-30+t*9;noche(0,z);leo.set(0,0,z).pose(t,'run').face('cansado');cara(-2,4,z+4,26);for(let i=0;i<8;i++){const q=(t*1.4+h(i))%1;bit((h(i+3)-.5)*1.8,4.2+q-q*q*2.6,z+.6-q*2,.1,'#9fd8ff',t)}M.set(-2.6,0,z-15).anda(t,8).luz(.9*parp(t),0xff5a2a);niebla(z-5,t);look(2.6,mix(2.4,3.2,k),z+mix(5.6,5,k),0,3.3,z,56,.06,t)},
// 8 la farola me hablo
(t,k)=>{noche(0,0);poner(F[0],1.6,-1,mix(.15,1,ss(.55,.65,k))*parp(t));gorra.visible=true;gorra.position.set(1.6,7.55,-.95);gorra.rotation.set(0,0,.12);const q=ss(.55,.9,k);F[0].l.rotation.z=.18*q;F[0].l.rotation.y=-.5*q;leo.set(-1.7,0,1.6,.3).pose(t).face('susto');if(k>.5)leo.hd.rotation.set(-.4,.6,0);cara(-3,4,7,22);luz2.position.set(1.6,6,1);luz2.color.set(0xffb040);luz2.intensity=30*ss(.55,.65,k);niebla(-4,t);look(-.6,mix(2.4,2,k),mix(11.5,10.5,k),0,mix(3.6,4.9,ss(.4,.8,k)),0,54,.01,t)},
// 9 voz de la farola
(t,k)=>{noche(0,0);const p=parp(t*.7)*(.75+.25*Math.sin(t*22));poner(F[0],0,0,p);F[0].l.rotation.set(.3,0,mix(.1,.42,k));gorra.visible=true;gorra.position.set(-.25-.3*k,7.5,.3);gorra.rotation.set(.3,0,mix(.1,.42,k));luz2.position.set(0,6.4,2);luz2.color.set(0xffb040);luz2.intensity=25*p;look(0,mix(4.2,4.9,k),mix(5.6,3.9,k),0,6.7,0,58,.03,t)},
// 10 cuarenta
(t,k)=>{noche(0,0);const n=Math.min(12,Math.floor(k/.72*12)+1);F.forEach((f,i)=>poner(f,(i%2?1:-1)*6.8,8-i*6,i<n?1:0));leo.set(0,0,13-t*1.2,Math.PI).pose(t,'stride');leo.aR.rotation.x=-1.5;cara(0,5,18,14);niebla(0,t);look(mix(1.8,.8,k),4.6,mix(22,19,k),0,4.6,0,56,.01,t);return()=>text(String(Math.min(40,28+n)),W/2,430,230,n>=12?'#ffd42a':'#fff')},
// 11 cuarenta y una
(t,k)=>{noche(0,0);F.forEach((f,i)=>poner(f,(i%2?1:-1)*6.8,8-i*6,1));const q=k>.42;if(q)M.set(0,0,-9,0,1.05).luz(1,0xff4a22);if(q)M.aL.rotation.z=-.03,M.aR.rotation.z=.03;leo.set(-2.4,0,9,Math.PI).pose(t);niebla(-2,t);look(.9,4.6,mix(20,17,k),0,5,-9,mix(54,42,ss(.42,1,k)),q?.02:0,t);return()=>text(q?'41':'40',W/2,430,q?270:230,q?'#ff3b30':'#ffd42a')},
// 12 respira
(t,k)=>{noche(0,0);const r=Math.sin(t*3.7);mueca.visible=false;M.set(0,0,0,0,1).luz(.55+.35*r,0xff4a22);M.c.scale.set(1+.07*r,1+.025*r,1+.16*r);const q=ss(.6,.95,k);M.k.rotation.set(.35*q,0,-.5*q);M.aL.rotation.z=-.1-.25*q;M.aR.rotation.z=.1+.25*q;cara(3,4,7,18);niebla(-2,t);look(mix(.8,.2,k),mix(3.6,6.2,k),mix(10.5,7,k),0,mix(4.6,6.9,k),0,50,.012,t)},
// 13 susto
(t,k)=>{noche(0,0,.8);const q=ss(0,.16,k);M.set(0,-2.6,mix(-5,3.4,q),0,1.25).luz(.55,0xff2a14);mueca.visible=true;M.l.core.emissiveIntensity=1.1;M.c.rotation.x=.45;M.aL.rotation.set(-1.5,0,-.12);M.aR.rotation.set(-1.5,0,.12);M.aL.e.rotation.x=M.aR.e.rotation.x=-.75+Math.sin(t*40)*.15;M.k.rotation.set(-.35,0,Math.sin(t*50)*.25);look(0,4.6,11.5,0,5.6,4,mix(60,46,k),.16,t)},
// 14 corre, vuelve al principio
(t,k)=>{const z=-40+t*9;noche(0,z);leo.set(0,0,z).pose(t,'run').face('susto');cara(1,4.5,z+5,26);M.set(2.4,0,z-mix(6,11,k)).anda(t,8).luz(parp(t),0xff5a2a);niebla(z-4,t);look(mix(.8,-.5,k),3,z+mix(8,6.6,k),.2,3.8,z,58,.08,t)}
];
