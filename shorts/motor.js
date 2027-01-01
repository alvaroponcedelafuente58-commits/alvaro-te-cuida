// Motor 3D de los shorts: personajes de bloques, ciudad, efectos y subtítulos.
import * as T from 'three';
import {RoundedBoxGeometry as RB} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {T};
export const W=1080,H=1920;
export const h=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const mix=(a,b,k)=>a+(b-a)*k;
const S=720/1080;
export const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
ren.setSize(W*S,H*S);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
export const scene=new T.Scene();scene.fog=new T.Fog(0xbfdcff,60,190);
export const cam=new T.PerspectiveCamera(50,W/H,.1,600);
export const ajuste={};const hemi=new T.HemisphereLight(0xcfe6ff,0x6a8a55,1.7);scene.add(hemi);
export const luz2=new T.PointLight(0xffc060,0,40,1.3);scene.add(luz2);
const sun=new T.DirectionalLight(0xfff0d0,3);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
scene.add(sun,sun.target);
export const glowL=new T.PointLight(0xffffff,0,30,1.5);scene.add(glowL);
export const props=[];
export const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
const mats={};export const mat=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]??=new T.MeshStandardMaterial({color:c,roughness:.6,...o})};
export const box=(w,h,d,m,r=.06)=>{const o=new T.Mesh(r?new RB(w,h,d,3,r):new T.BoxGeometry(w,h,d),m.isMaterial?m:mat(m));o.castShadow=o.receiveShadow=true;return o};
export const at=(o,x,y,z,p)=>{o.position.set(x,y,z);p?.add(o);return o};
// cielo
const skyT=canvas(1024,512,(g,w,hh)=>{const q=g.createLinearGradient(0,0,0,hh*.55);q.addColorStop(0,'#1f6fe0');q.addColorStop(.7,'#6db7ff');q.addColorStop(1,'#d8efff');g.fillStyle=q;g.fillRect(0,0,w,hh);
 for(let i=0;i<22;i++){const x=h(i)*w,y=70+h(i+50)*130;for(let j=0;j<14;j++){const r=8+h(i*20+j)*20;const X=x+(h(i*9+j)-.5)*110,Y=y+(h(i*7+j*3)-.5)*18;const G=g.createRadialGradient(X,Y,0,X,Y,r);G.addColorStop(0,'rgba(255,255,255,.55)');G.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=G;g.fillRect(X-r,Y-r,2*r,2*r)}}});
const sky=new T.Mesh(new T.SphereGeometry(400,32,16),new T.MeshBasicMaterial({map:skyT,side:T.BackSide,fog:false,toneMapped:false}));scene.add(sky);
const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:700},(_,i)=>{const a=h(i)*6.28,e=.05+h(i+999)*1.4;return[Math.cos(a)*Math.cos(e)*380,Math.sin(e)*380,Math.sin(a)*Math.cos(e)*380]}).flat(),3)),new T.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false,transparent:true}));scene.add(stars);
// k=0 dia, 1 noche; tinte opcional morado
export function light(k,x=0,y=0,z=0){scene.fog.near=60;scene.fog.far=190;sun.intensity=mix(3,.5,k);sun.color.set(0xfff0d0).lerp(new T.Color(0x9a7bff),k);hemi.color.set(0xcfe6ff);hemi.groundColor.set(0x6a8a55);hemi.intensity=mix(1.7,.55,k);
 sky.material.color.set(0xffffff).lerp(new T.Color(0x150a38),k);scene.fog.color.set(0xbfdcff).lerp(new T.Color(0x140b30),k);stars.material.opacity=ss(.5,1,k);
 const R=22;Object.assign(sun.shadow.camera,{left:-R,right:R,top:R,bottom:-R,far:120});sun.shadow.camera.updateProjectionMatrix();sun.target.position.set(x,y,z);sun.position.set(x+18,y+34,z+20)}
// noche de terror: luna azul, niebla cerca; v = visibilidad
export function noche(x=0,z=0,v=1){light(1,x,0,z);sun.color.set(0x8fb4ff);sun.intensity=1.0*v;hemi.color.set(0x6f8fd8);hemi.groundColor.set(0x1b2238);hemi.intensity=.62*v;sky.material.color.set(0x0a1838);scene.fog.color.set(0x0b1428);scene.fog.near=12;scene.fog.far=75;sun.position.set(x-14,26,z+16)}
// ciudad: calle a lo largo de z
export const city=new T.Group();scene.add(city);
const flat=(w,d,c,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),mat(c,{roughness:.95}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;return at(m,x,y,z,city)};
flat(500,500,0x59a83c,0,-.05,0);flat(13,420,0x43464f,0,0,0);
for(const s of[-1,1]){at(box(3.6,.25,420,0xc9c5bb,0),s*8.3,.08,0,city);flat(.18,420,0xffffff,s*6.1,.015,0)}
{const n=100,m=new T.InstancedMesh(new T.PlaneGeometry(.28,2),mat(0xffd23c),n),q=new T.Object3D;q.rotation.x=-Math.PI/2;for(let i=0;i<n;i++){q.position.set(0,.02,-200+i*4);q.updateMatrix();m.setMatrixAt(i,q.matrix)}city.add(m)}
const pal=['#e2725b','#f3c46b','#7fb7d6','#e9e1d0','#c96f8a','#8fbf8a','#d99055'];
const fac=(c,s)=>canvas(256,256,(g)=>{g.fillStyle=c;g.fillRect(0,0,256,256);for(let y=0;y<2;y++)for(let x=0;x<2;x++){const X=28+x*128,Y=24+y*128;g.fillStyle='#fff';g.fillRect(X-8,Y-8,88,96);g.fillStyle=h(s*8+x+y*2)>.45?'#ffe9a8':'#5b86b0';g.fillRect(X,Y,72,80);g.fillStyle='#fff';g.fillRect(X+33,Y,6,80);g.fillRect(X,Y+38,72,5)}});
for(let i=0;i<44;i++){const s=i%2?1:-1,z=-190+Math.floor(i/2)*17,w=14,hh=[8,12,16,12,20][Math.floor(h(i)*5)];
 const t=fac(pal[Math.floor(h(i+7)*7)],i);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,hh/8);const m=new T.MeshStandardMaterial({map:t,roughness:.85});
 at(box(11,hh,w,m,0),s*16.5,hh/2,z,city);at(box(11.6,.5,w+.6,0xf5efe2,.1),s*16.5,hh,z,city);
 const aw=at(box(1.8,.18,w*.7,[0xd63a3a,0x2f7fd6,0x2f9e58][i%3],.05),s*10.6,3.4,z,city);aw.rotation.z=s*.28;
 // arbol y farola
 at(box(.45,2.6,.45,0x7a5232,.1),s*8.6,1.3,z+8.5,city);for(let j=0;j<3;j++)at(box(2.3-j*.45,1.5,2.3-j*.45,[0x3f9a3a,0x4bab42,0x5abb4a][j],.35),s*8.6,3+j*1,z+8.5,city)}
export const beam=(c)=>{const m=new T.Mesh(new T.CylinderGeometry(1,1,1,12,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide,fog:false}));props.push(m);m.visible=false;scene.add(m);return m};
// halo
const gT=canvas(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
const pool=[];let pi=0;
export const glow=(x,y,z,s,c,o=1,solid=false)=>{let p=pool[pi];if(!p){p=new T.Sprite(new T.SpriteMaterial({map:gT,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));pool.push(p);scene.add(p)}pi++;p.visible=true;p.position.set(x,y,z);p.scale.setScalar(s);p.material.color.set(c);p.material.opacity=o;p.material.blending=solid?T.NormalBlending:T.AdditiveBlending};
const bits=[];let bi=0;export const bit=(x,y,z,s,c,r=0)=>{let p=bits[bi];if(!p){p=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());bits.push(p);scene.add(p)}bi++;p.visible=true;p.position.set(x,y,z);Array.isArray(s)?p.scale.set(...s):p.scale.setScalar(s);p.rotation.set(r,r*1.3,0);p.material.color.set(c)};
export const spiral=(x,y,z,r,hh,t,c)=>{for(let i=0;i<46;i++){const k=i/46,a=k*15+t*9;glow(x+Math.cos(a)*r*(1-.3*k),y+k*hh,z+Math.sin(a)*r*(1-.3*k),.5*r,c,.8*(1-k*.4))}};
export const speed=(cz,t,c='#fff')=>{for(let i=0;i<26;i++){const x=(h(i)-.5)*13,y=.4+h(i+30)*6;const z=cz+((h(i+60)*40+t*70)%40)-20;if(Math.abs(x)<3||z>cz+4)continue;bit(x,y,z,[.035,.035,3+h(i)*3],c)}};
// caras
const faces={};const face=(e,eye)=>faces[e+eye]??=canvas(256,256,g=>{
 const E=(x)=>{if(e=='feliz'){g.lineWidth=9;g.strokeStyle='#2a1c18';g.beginPath();g.arc(x,112,24,Math.PI*1.1,Math.PI*1.9);g.stroke();return}
  if(e=='cansado'){g.lineWidth=9;g.strokeStyle='#2a1c18';g.beginPath();g.moveTo(x-22,104);g.lineTo(x+22,112);g.stroke();return}
  g.fillStyle='#fff';g.beginPath();g.ellipse(x,108,27,e=='susto'?37:32,0,0,7);g.fill();g.lineWidth=5;g.strokeStyle='#2a1c18';g.stroke();g.fillStyle=eye;g.beginPath();g.ellipse(x,111,18,e=='susto'?18:23,0,0,7);g.fill();g.fillStyle='#120c10';g.beginPath();g.arc(x,112,9.5,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+7,101,6.5,0,7);g.fill()};
 E(76);E(180);g.lineCap='round';g.lineWidth=11;g.strokeStyle='#2a1c18';const B={malo:[-1,14],triste:[1,12],cansado:[1,10],susto:[1,5],decidido:[-1,9]}[e]||[0,0];const y=e=='susto'?52:62;
 g.beginPath();g.moveTo(50,y+B[0]*B[1]);g.lineTo(100,y-B[0]*B[1]);g.stroke();g.beginPath();g.moveTo(206,y+B[0]*B[1]);g.lineTo(156,y-B[0]*B[1]);g.stroke();
 g.lineWidth=8;g.beginPath();const o=x=>{g.fillStyle='#6b1f22';g.beginPath();x();g.fill();g.stroke()};
 if(e=='normal')g.arc(128,178,24,.3,2.84),g.stroke();else if(e=='feliz')o(()=>{g.arc(128,172,34,0,Math.PI);g.closePath()});else if(e=='malo')o(()=>{g.moveTo(92,176);g.quadraticCurveTo(134,226,168,168);g.closePath()});
 else if(e=='triste')g.arc(128,212,24,3.5,5.9),g.stroke();else if(e=='decidido')g.moveTo(106,190),g.quadraticCurveTo(132,200,154,184),g.stroke();else o(()=>g.ellipse(128,192,e=='susto'?16:20,e=='susto'?22:14,0,0,7));
 g.fillStyle='rgba(255,110,110,.28)';for(const x of[40,216]){g.beginPath();g.ellipse(x,158,19,12,0,0,7);g.fill()}});
const chars=[];
export function kid({skin=0xffd2ab,hair=0x4a2c1c,top=0x2fae5e,trim=0xffffff,leg=0x2b3a67,eye='#3a8fe0',style='pelo',num}){
 const g=new T.Group(),b=new T.Group();g.add(b);scene.add(g);const P=(x,y,o)=>{const p=new T.Group();at(p,x,y,0,b);p.add(o);return p};
 const body=at(box(1.5,1.5,.8,top,.14),0,2.25,0,b);at(box(1.54,.2,.84,trim,.06),0,1.62,0,b);
 if(num){const q=new T.Mesh(new T.PlaneGeometry(.95,.75),new T.MeshStandardMaterial({map:canvas(128,100,c=>{c.fillStyle='#fff';c.fillRect(0,0,128,100);c.fillStyle='#222';c.font='900 76px Arial Black,Arial';c.textAlign='center';c.fillText(num,64,78)})}));at(q,0,2.4,.41,b);const q2=q.clone();q2.rotation.y=Math.PI;at(q2,0,2.4,-.41,b)}
 const limb=(w,l,c,c2,l2)=>{const p=new T.Group();at(box(w,l,.68,c,.12),0,-l/2+.1,0,p);at(box(w*1.03,l2,.72,c2,.1),0,-l+.1,.02,p);return p};
 const aL=P(-1.08,2.85,limb(.6,1.35,top,skin,.42)),aR=P(1.08,2.85,limb(.6,1.35,top,skin,.42));const lL=P(-.38,1.5,limb(.7,1.35,leg,0xf5f5f5,.36)),lR=P(.38,1.5,limb(.7,1.35,leg,0xf5f5f5,.36));
 const hd=new T.Group();at(hd,0,3.02,0,b);at(box(1.6,1.5,1.45,skin,.32),0,.76,0,hd);
 const fm=new T.MeshStandardMaterial({transparent:true,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2});const f=new T.Mesh(new T.PlaneGeometry(1.36,1.36),fm);at(f,0,.76,.735,hd);
 const hr=(w,hh,d,x,y,z,rz=0,rx=0)=>{const o=at(box(w,hh,d,hair,.12),x,y,z,hd);o.rotation.set(rx,0,rz)};
 hr(1.74,.42,1.6,0,1.5,-.04);hr(1.74,1.1,.35,0,1,-.68);hr(.2,.6,1.1,-.82,1.15,-.2);hr(.2,.6,1.1,.82,1.15,-.2);
 if(style=='coletas'){for(const s of[-1,1]){hr(.45,1.1,.45,s*1.08,.75,-.2,s*.25)}for(let i=0;i<5;i++)hr(.36,.36,.25,-.66+i*.33,1.26,.7)}
 else if(style=='pincho')for(let i=0;i<9;i++)hr(.42,.7,.42,-.6+(i%3)*.6,1.85,-.5+Math.floor(i/3)*.5,(.6-(i%3)*.6)*.5,-.2+Math.floor(i/3)*.25);
 else if(style=='gorra'){const o=at(box(1.8,.5,1.66,trim,.2),0,1.52,0,hd);at(box(1.4,.12,.7,trim,.05),0,1.36,1,hd)}
 else for(let i=0;i<6;i++)hr(.42,.42+.16*h(i+hair),.34,-.7+i*.28,1.32,.68,(h(i)-.5)*.7);
 const o={g,b,hd,aL,aR,lL,lR,f,
  set(x,y,z,ry=0,s=1){g.visible=true;g.position.set(x,y,z);g.rotation.set(0,ry,0);g.scale.setScalar(s);return o},
  face(e){fm.map=face(e,eye);fm.needsUpdate=!fm.v;fm.v=1;return o},
  pose(t,k='idle'){b.position.set(0,0,0);b.rotation.set(0,0,0);hd.rotation.set(0,0,0);for(const m of[aL,aR,lL,lR])m.rotation.set(0,0,0);
   if(k=='run'){const w=t*13;lL.rotation.x=Math.sin(w)*1.05;lR.rotation.x=-lL.rotation.x;aL.rotation.x=-lL.rotation.x*1.1;aR.rotation.x=lL.rotation.x*1.1;b.position.y=Math.abs(Math.cos(w))*.28;b.rotation.x=.16;hd.rotation.x=-.1}
   else if(k=='stride'){const w=t*5.5;lL.rotation.x=Math.sin(w)*.8;lR.rotation.x=-lL.rotation.x;aL.rotation.x=-lL.rotation.x;aR.rotation.x=lL.rotation.x;b.position.y=Math.abs(Math.cos(w))*.14}
   else{hd.rotation.z=Math.sin(t*2)*.04;b.position.y=Math.sin(t*3)*.025;aL.rotation.z=-.08;aR.rotation.z=.08;
    if(k=='up'){aL.rotation.z=-2.7+Math.sin(t*12)*.15;aR.rotation.z=2.7-Math.sin(t*12)*.15;b.position.y=Math.abs(Math.sin(t*8))*.35}
    if(k=='hold'){aL.rotation.x=aR.rotation.x=-1.45;aL.rotation.z=.25;aR.rotation.z=-.25}
    if(k=='lift'){aL.rotation.x=aR.rotation.x=-2.9}
    if(k=='laugh'){b.rotation.x=Math.sin(t*16)*.07-.08;hd.rotation.x=-.15+Math.sin(t*16)*.06;aL.rotation.x=aR.rotation.x=-.9;aL.rotation.z=.7;aR.rotation.z=-.7}
    if(k=='point'){aR.rotation.x=-1.55}
    if(k=='tired'){b.rotation.x=.42;hd.rotation.x=.05+Math.sin(t*7)*.09;aL.rotation.x=aR.rotation.x=-.75;b.position.y=Math.sin(t*7)*.04}}
   return o}};chars.push(o);return o}
export const prop=o=>{props.push(o);o.visible=false;scene.add(o);return o};
export function reset(){for(const c of chars)c.g.visible=false;for(const p of props)p.visible=false;for(const p of pool)p.visible=false;for(const p of bits)p.visible=false;pi=bi=0;glowL.intensity=luz2.intensity=0;city.visible=true;cam.fov=50;cam.up.set(0,1,0)}
export const look=(x,y,z,a,b,c,fov=50,shake=0,t=0)=>{cam.position.set(x+Math.sin(t*47)*shake,y+Math.sin(t*61)*shake,z);cam.fov=fov;cam.updateProjectionMatrix();cam.lookAt(a,b,c);sky.position.copy(cam.position);stars.position.copy(cam.position)};
const out=document.createElement('canvas');out.width=W;out.height=H;export const g=out.getContext('2d');document.body.append(out);
export function text(s,x,y,size,c='#fff'){g.font=`900 ${size}px Montserrat, "Arial Black", sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=size*.26;g.strokeStyle='rgba(0,0,0,.9)';g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)}
export function caption(words,k){const L=[];let cur=[];const n=words.reduce((a,w)=>a+w[0].length+1,0);for(const w of words){const m=cur.reduce((a,w)=>a+w[0].length+1,0);if(cur.length&&(m+w[0].length>16||(m>=n/2&&n>15)))L.push(cur),cur=[];cur.push(w)}L.push(cur);
 const size=76;g.save();g.translate(W/2,1330);const s=.86+.14*ss(0,1,k*8);g.scale(s,s);g.font=`900 ${size}px Montserrat, sans-serif`;g.lineJoin='round';g.textAlign='left';
 L.forEach((l,i)=>{const tx=l.map(w=>w[1]?w[0].toUpperCase():w[0]);const sp=g.measureText(' ').width,ws=tx.map(x=>g.measureText(x).width),tot=ws.reduce((a,b)=>a+b,0)+sp*(l.length-1);const q=Math.min(1,960/tot);g.save();g.scale(q,q);
  for(const pass of[0,1]){let x=-tot/2;l.forEach((w,j)=>{const y=i*92;if(!pass){g.lineWidth=22;g.strokeStyle='#000';g.strokeText(tx[j],x,y)}else{g.fillStyle=w[1]?'#ffd42a':'#fff';g.fillText(tx[j],x,y)}x+=ws[j]+sp})}g.restore()});g.restore()}
const mini=document.createElement('canvas');mini.width=68;mini.height=120;const mg=mini.getContext('2d');
// zoom de golpe al cambiar de plano, color mas vivo, resplandor y vinyeta
export function present(lt=1,flash=0){ren.render(scene,cam);const z=1+.07*(1-ss(0,.22,lt));g.imageSmoothingQuality='high';g.filter=ajuste.filtro||'saturate(1.22) contrast(1.07)';g.drawImage(ren.domElement,W/2*(1-z),H/2*(1-z),W*z,H*z);g.filter='none';
 mg.filter='brightness(.75) contrast(1.9)';mg.drawImage(ren.domElement,0,0,68,120);g.globalCompositeOperation='lighter';g.globalAlpha=.2;g.drawImage(mini,0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 const v=g.createRadialGradient(W/2,H*.45,H*.3,W/2,H*.5,H*.68);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,12,${ajuste.borde??.42})`);g.fillStyle=v;g.fillRect(0,0,W,H);if(flash>0){g.fillStyle=`rgba(255,255,255,${flash})`;g.fillRect(0,0,W,H)}}
export const jpg=()=>out.toDataURL('image/jpeg',.93).slice(23);
