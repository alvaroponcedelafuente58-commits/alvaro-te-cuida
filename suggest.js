// Ideas y menús a partir de lo que falta. Sin IA: plantillas que se ajustan a las cantidades de cada persona.
const Suggest=(()=>{
const F=typeof Foods!=='undefined'?Foods:require('./foods.js');
// i legumbre, q sésamo, m carne, c cerdo, p pescado, s marisco, h huevo, l lácteo, g gluten, n frutos secos, j soja
const TAG={'Pechuga de pollo':'m','Pavo a la plancha':'m','Fiambre de pavo':'m','Ternera':'m','Lomo de cerdo':'mc','Atún en lata natural':'p','Salmón':'p','Merluza':'p','Gambas':'s','Huevo':'h','Tortilla francesa':'h','Yogur proteico':'l','Yogur natural':'l','Queso fresco batido':'l','Queso fresco':'l','Proteína en polvo':'l','Pan integral':'g','Copos de avena':'g','Pasta cocida':'g','Bebida de avena':'g','Frutos secos':'n','Tofu':'j','Bebida de soja':'j','Heura o soja texturizada':'jg','Lentejas cocidas':'i','Garbanzos cocidos':'i',Hummus:'iq'};
const NO={gluten:'g',lactosa:'l',huevo:'h',pescado:'p',marisco:'s',frutos:'n',soja:'j',cerdo:'c',legumbre:'i',sesamo:'q'};
const GOUT=['Ternera','Gambas'];
const allowed=(name,a)=>{if(name==='Proteína vegetal en polvo'&&a.diet==='todo'&&(a.avoid||[]).length<3&&!a.avoid?.includes('lactosa'))return false;if(a.health?.includes('gota')&&GOUT.includes(name))return false;const bad=(a.diet==='vegana'?'mcpshl':a.diet==='vegetariana'?'mcps':'')+(a.avoid||[]).map(x=>NO[x]||'').join('');return ![...(TAG[name]||'')].some(t=>bad.includes(t))};
// título: alimento gramos papel (P ajusta la proteína, C las calorías, V fijo)
const read=s=>s.trim().split('\n').map(l=>{const [t,i]=l.split(': ');return {t,items:i.split(', ').map(x=>{const m=x.match(/^(.*) (\d+) ([PCV])$/);return [m[1],+m[2],m[3]]})}});
const DES=read(`Yogur con avena y fruta: Yogur proteico 200 P, Copos de avena 40 C, Fruta variada 120 V
Tostadas con huevo y tomate: Huevo 110 P, Pan integral 80 C, Tomate 80 V, Aceite de oliva 5 V
Tostadas con pavo y aguacate: Fiambre de pavo 80 P, Pan integral 80 C, Aguacate 40 V
Tortitas de arroz con aguacate y tomate: Proteína vegetal en polvo 20 P, Tortitas de maíz o arroz 40 C, Aguacate 50 V, Tomate 80 V
Avena con proteína y plátano: Proteína en polvo 25 P, Copos de avena 50 C, Plátano 100 V
Queso batido con fruta y tortitas de arroz: Queso fresco batido 250 P, Tortitas de maíz o arroz 25 C, Fresas 120 V
Tostadas con tofu y tomate: Tofu 120 P, Pan integral 80 C, Tomate 80 V, Aceite de oliva 5 V
Batido de proteína vegetal con plátano y tortitas: Proteína vegetal en polvo 25 P, Plátano 120 C, Tortitas de maíz o arroz 20 V
Tortitas con hummus y tomate: Hummus 80 P, Tortitas de maíz o arroz 40 C, Tomate 80 V`);
const SNACK=read(`Yogur proteico y fruta: Yogur proteico 180 P, Fruta variada 150 C
Batido de proteínas y plátano: Proteína en polvo 25 P, Plátano 120 C
Queso batido con fresas y frutos secos: Queso fresco batido 200 P, Fresas 150 C, Frutos secos 10 V
Bocadillo pequeño de pavo: Fiambre de pavo 60 P, Pan integral 60 C, Tomate 40 V
Tortitas de arroz con atún: Atún en lata natural 56 P, Tortitas de maíz o arroz 20 C
Bebida de soja y plátano: Bebida de soja 250 P, Plátano 120 C
Batido de proteína vegetal y plátano: Proteína vegetal en polvo 25 P, Plátano 120 C
Hummus con zanahoria y tortitas: Hummus 60 P, Tortitas de maíz o arroz 15 C, Zanahoria 100 V`);
const MAIN=read(`Pollo con arroz y verdura: Pechuga de pollo 150 P, Arroz cocido 180 C, Verdura cocida 200 V, Aceite de oliva 10 V
Salmón con patata y verdura: Salmón 140 P, Patata cocida 220 C, Verdura cocida 200 V, Aceite de oliva 5 V
Merluza con patata y ensalada: Merluza 200 P, Patata cocida 220 C, Ensalada mixta sin aliñar 150 V, Aceite de oliva 12 V
Ternera con patata y ensalada: Ternera 140 P, Patata cocida 220 C, Ensalada mixta sin aliñar 150 V, Aceite de oliva 10 V
Pavo con quinoa y verdura: Pavo a la plancha 150 P, Quinoa cocida 180 C, Verdura cocida 200 V, Aceite de oliva 10 V
Pasta con atún y tomate: Atún en lata natural 112 P, Pasta cocida 200 C, Tomate 150 V, Aceite de oliva 10 V
Lomo con boniato y ensalada: Lomo de cerdo 130 P, Boniato 220 C, Ensalada mixta sin aliñar 150 V, Aceite de oliva 10 V
Gambas con arroz y verdura: Gambas 180 P, Arroz cocido 180 C, Verdura cocida 200 V, Aceite de oliva 10 V
Tortilla con pan y ensalada: Tortilla francesa 180 P, Pan integral 60 C, Ensalada mixta sin aliñar 150 V
Lentejas con arroz y verdura: Lentejas cocidas 250 P, Arroz cocido 120 C, Verdura cocida 150 V, Aceite de oliva 10 V
Garbanzos con quinoa y ensalada: Garbanzos cocidos 220 P, Quinoa cocida 120 C, Ensalada mixta sin aliñar 150 V, Aceite de oliva 8 V
Tofu con arroz y verdura: Tofu 200 P, Arroz cocido 170 C, Verdura cocida 200 V, Aceite de oliva 5 V
Quinoa con verdura y batido vegetal: Proteína vegetal en polvo 25 P, Quinoa cocida 220 C, Verdura cocida 200 V, Aceite de oliva 10 V
Soja texturizada con pasta y tomate: Heura o soja texturizada 150 P, Pasta cocida 180 C, Tomate 150 V, Aceite de oliva 8 V`);
const food=n=>{const f=F.LIST.find(f=>f.name===n);if(!f)throw new Error('Falta '+n);return f};
const hash=s=>{let x=7;for(const c of s)x=(x*31+c.charCodeAt(0))>>>0;return x};
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const total=(l,k)=>l.reduce((x,i)=>x+i[k],0);
const EXTRA={C:['Pan integral','Plátano','Fruta variada','Tortitas de maíz o arroz'],P:['Yogur proteico','Proteína vegetal en polvo']};
function fit(tpl,kcal,p,a){
  const it=tpl.items.map(([n,g,r])=>({f:food(n),g,base:g,r})),tot=k=>it.reduce((x,i)=>x+i.f[k]*i.g/100,0);
  const P=it.find(i=>i.r==='P'),C=it.find(i=>i.r==='C');
  for(let n=0;n<6;n++){P.g=cap(P.g+(p-tot('p'))/P.f.p*100,P.base*.5,/polvo/.test(P.f.name)?35:P.base*1.7);C.g=cap(C.g+(kcal-tot('kcal'))/C.f.kcal*100,C.base*.25,C.base*1.9)}
  const over=tot('kcal')-kcal*1.08;if(over>0)P.g=Math.max(P.base*.5,P.g-over/P.f.kcal*100);
  const step=(f,g)=>{const s=f.name==='Huevo'?55:/polvo/.test(f.name)?1:5;return F.item(f,Math.max(s,Math.round(g/s)*s))};
  const out=it.map(i=>step(i.f,i.g));
  // Si el plato se queda corto, un acompañamiento.
  const add=(r,k,want,max)=>{const n=EXTRA[r].find(n=>allowed(n,a)&&!out.some(i=>i.name===n));if(!n)return;const f=food(n);out.push(step(f,Math.min(want/f[k]*100,f.g*max)))};
  if(p-total(out,'p')>8&&kcal-total(out,'kcal')>50)add('P','p',p-total(out,'p'),1.4);
  for(let n=0;n<3&&kcal-total(out,'kcal')>Math.max(60,kcal*.08);n++)add('C','kcal',kcal-total(out,'kcal'),n?2:3);
  return out;
}
const POOL={des:DES,mm:SNACK,com:MAIN,mer:SNACK,cen:MAIN};
// slots: reparto del día [{k,name,kcal,p}]; turn: veces que se ha pulsado «Cambiar» en cada comida
function menu(a,slots,date,turn={}){
  const used=new Set();
  return slots.map(s=>{
    const l=POOL[s.k].filter(t=>t.items.every(([n])=>allowed(n,a))).map(t=>{const items=fit(t,s.kcal,s.p,a);return {t:t.t,items,e:Math.max(0,1-total(items,'p')/s.p)+2*Math.max(0,Math.abs(total(items,'kcal')/s.kcal-1)-.05)}}).sort((x,y)=>x.e-y.e);
    if(!l.length)return {k:s.k,slot:s.name,none:true};
    // Rota entre los que cuadran con las cantidades; si hay pocos, entre los tres mejores.
    const ok=l.filter((x,i)=>i<3||x.e<=.18);let i=(hash(date+s.k)+(turn[s.k]||0))%ok.length;for(let n=0;n<ok.length&&used.has(ok[i].t);n++)i=(i+1)%ok.length;
    used.add(ok[i].t);return {k:s.k,slot:s.name,title:ok[i].t,items:ok[i].items,many:ok.length>1};
  });
}
const RICH={p:['Pechuga de pollo','Atún en lata natural','Yogur proteico','Queso fresco batido','Merluza','Huevo','Tofu','Proteína en polvo','Proteína vegetal en polvo','Lentejas cocidas','Gambas','Heura o soja texturizada','Pavo a la plancha'],c:['Arroz cocido','Patata cocida','Pan integral','Plátano','Copos de avena','Quinoa cocida','Pasta cocida','Boniato','Tortitas de maíz o arroz'],f:['Aceite de oliva','Frutos secos','Aguacate','Aceitunas','Crema de cacahuete'],fib:['Verdura cocida','Lentejas cocidas','Fruta variada','Garbanzos cocidos','Zanahoria','Copos de avena']};
TAG['Crema de cacahuete']='n';
const NAME={p:'proteína',c:'hidratos',f:'grasa',fib:'fibra'};
// left: lo que falta hoy. Propone de lo más importante a lo menos, sin pasarse de calorías.
function ideas(a,left,date){
  const out=[],need={p:12,c:30,f:12,fib:6};
  for(const k of ['p','c','f','fib']){
    if(left[k]<need[k]||left.kcal<60)continue;
    const l=RICH[k].filter(n=>allowed(n,a)).map(food),o=hash(date+k)%Math.max(1,l.length),r=[];
    for(let i=0;i<l.length&&r.length<4;i++){
      const f=l[(i+o)%l.length],n=f.name;if(!f[k])continue;
      const g=Math.min(Math.min(left[k],k==='p'?35:k==='c'?60:k==='f'?15:8)/f[k]*100,f.g*(/polvo/.test(n)?1:1.5),left.kcal/f.kcal*100),s=f.name==='Huevo'?55:f.g<15||/polvo/.test(n)?1:5,G=Math.round(g/s)*s;
      if(G>=f.g*.4)r.push(F.item(f,G));
    }
    if(r.length)out.push({k,name:NAME[k],left:Math.round(left[k]),foods:r});if(out.length===2)break;
  }
  return out;
}
return {menu,ideas,allowed,all:[...DES,...SNACK,...MAIN]};
})();
if(typeof window!=='undefined')window.Suggest=Suggest;
if(typeof module!=='undefined')module.exports=Suggest;
