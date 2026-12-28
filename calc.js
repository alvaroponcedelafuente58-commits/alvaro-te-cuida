// Cálculos del plan: funciones puras, sin IA y sin acceso a la página.
const Calc=(()=>{
const DAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const r=(n,s=1)=>Math.round(n/s)*s;
function age(birth,now=new Date()){
  const [y,m,d]=String(birth||'').split('-').map(Number); if(!y)return NaN;
  let a=now.getFullYear()-y; if(now.getMonth()+1<m||(now.getMonth()+1===m&&now.getDate()<d))a--; return a;
}
const GOAL={perder:'Perder grasa',recomp:'Perder grasa y ganar músculo a la vez',ganar:'Ganar músculo',rendir:'Rendir más en mi deporte',mantener:'Mantenerme y comer mejor'};

// Grasa corporal con cinta métrica (método de la Marina de EE. UU.), en cm.
function tape(m,sex,height){
  const L=Math.log10; if(!m.waist||!m.neck||(sex==='m'&&!m.hip))return null;
  const x=sex==='h'?m.waist-m.neck:m.waist+m.hip-m.neck; if(x<=0)return null;
  const f=495/(sex==='h'?1.0324-.19077*L(x)+.15456*L(height):1.29579-.35004*L(x)+.221*L(height))-450;
  return f>=4&&f<=60?r(f*10)/10:null;
}
// Con una lesión actual o una operación se para lo que toca esa zona: no se entrena ni se cuenta como gasto.
const LOW=['rodilla','tobillo','cadera'],UP=['hombro','muneca','codo'];
const severe=a=>!!a.injury?.length&&!!a.hurt&&a.hurt!=='leve';
function safe(a){
  a=norm(a);if(!severe(a))return a;
  const I=a.injury,low=I.some(x=>LOW.includes(x)),up=I.some(x=>UP.includes(x)),z=I.map(x=>ZONE[x]);
  const stop=a.sports.filter(s=>[...(HITS[s.k]||'rtcehmou')].some(q=>z.includes(q)));
  // Espalda, cuello, o brazos y piernas a la vez: sin pesas hasta que lo diga su fisio.
  const hold=I.includes('espalda')||I.includes('cuello')||(low&&up);
  return {...a,low,up,hold:hold&&a.gymDays.length>0,stop,sports:a.sports.filter(s=>!stop.includes(s)),match:stop.length?'':a.match,gymDays:hold?[]:a.gymDays};
}
// Parte del gasto deportivo estimado que se cuenta: suele salir inflado, menos en quien compite y mide lo que hace.
const count=a=>({compite:.8,elite:.9}[a.ath]||.7);
const OLD={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
// Los perfiles creados con el primer cuestionario solo tenían el número de días.
const norm=a=>({...a,gymDays:a.gymDays||OLD[a.days]||[],mins:+a.mins||60,sports:a.sports||[],injury:a.injury||[],ath:a.sports?.length?a.ath||'salud':'salud',health:a.health||[],para:a.para||'deporte'});
const gymBurn=(a,w)=>count(a)*4*w*a.mins/60;
const sportBurn=(s,w,a)=>count(a)*burn(s.k,s.min,s.lv,w);
const weekBurn=(a,w)=>DAYS.map((_,d)=>(a.gymDays.includes(d)?gymBurn(a,w):0)+a.sports.filter(s=>s.days.includes(d)).reduce((x,s)=>x+sportBurn(s,w,a),0));

// Un día normal por horas. Cada actividad gasta un múltiplo de la tasa basal (valores prudentes, tipo FAO).
const DAY=[['sleep','Dormir',1],['sit','Trabajar o estudiar sentado',1.4],['stand','Trabajar de pie',1.9],['phys','Trabajo físico',3],['walk','Caminar',3],['house','Casa, compra, niños',2.3],['rest','Resto del día, sentado',1.3]];
function life(a,bmr){
  const H=a.hours,n=H.days||5,W=['sit','stand','phys'];
  const avg=Object.fromEntries(DAY.map(([k])=>[k,(H[k]||0)*(W.includes(k)?n/7:1)]));
  avg.rest=Math.max(0,24-DAY.reduce((x,[k])=>x+(k==='rest'?0:avg[k]),0));
  return DAY.map(([k,name,f])=>({k,name,h:avg[k],kcal:avg[k]*(f-1)*bmr/24})).filter(x=>x.kcal>=1);
}
const SLOTS=[['des','Desayuno',.25,.27],['mm','Media mañana',.1,.13],['com','Comida',.35,.3],['mer','Merienda',.1,.13],['cen','Cena',.25,.27]];
// Reparto del día entre las comidas que hace la persona.
function split(meals,t){
  // Con un gasto muy alto no cabe todo en tres platos: se suman tomas pequeñas.
  let M=meals?.length?meals:['des','com','cen'];for(const k of ['mer','mm','des'])if(t.kcal/M.length>950&&!M.includes(k))M=[...M,k];
  const l=SLOTS.filter(s=>M.includes(s[0])),K=l.reduce((x,s)=>x+s[2],0),P=l.reduce((x,s)=>x+s[3],0);
  return l.map(s=>({k:s[0],name:s[1],kcal:r(t.kcal*s[2]/K,10),p:r(t.p*s[3]/P)}));
}
// Lo que come en una semana: veces por semana de cada grupo, por una ración normal (valores medios).
// clave|nombre|ración|kcal|proteína|hidratos|grasa|fibra|cambia con el tamaño del plato|quién no lo ve
const FOODQ=`verdura|Verdura o ensalada|un plato|60|3|9|1|5|1|
fruta|Fruta|una pieza|85|1|19|0|3.5|0|
legumbre|Legumbre|un plato de lentejas, garbanzos o alubias|290|20|46|2|15|1|
cereal|Arroz, pasta o patata|un plato|260|6|55|1.5|3|1|
pan|Pan o cereales|dos rebanadas o un bol pequeño|160|5.5|31|1.6|3|0|
blanca|Pollo, pavo o conejo|un filete|210|40|0|5|0|1|vegetariana vegana
roja|Ternera, cerdo o cordero|un filete|270|37|0|13|0|1|vegetariana vegana
embutido|Embutido o fiambre|dos o tres lonchas|120|10|1|8.5|0|0|vegetariana vegana
pescado|Pescado o marisco|un filete o una lata|210|32|0|9|0|1|vegetariana vegana
huevo|Huevos|dos unidades|165|14|1|12|0|0|vegana
lacteo|Leche o yogur|un vaso o un yogur|100|6.5|9|4|0|0|vegana
queso|Queso|dos lonchas|125|8|1|10|0|0|vegana
soja|Tofu, soja texturizada o seitán|una ración|175|19|5|8|2|1|
nueces|Frutos secos|un puñado|180|6|4|16|2.5|0|
batido|Batido de proteínas|uno|120|24|3|1.5|0|0|
dulce|Dulces, bollería o helado|una ración|280|4|36|13|1|0|
snack|Patatas fritas y aperitivos|una bolsa pequeña|265|3|26|16.5|2|0|
rapida|Comida rápida o precocinada|una comida|750|28|80|35|5|0|
refresco|Refrescos o zumos con azúcar|un vaso o una lata|140|0|35|0|0|0|
alcohol|Alcohol|una cerveza, un vino o una copa|130|0.5|8|0|0|0|`.split('\n').map(l=>{const [k,n,u,kcal,p,c,f,fib,big,no]=l.split('|');return {k,n,u,kcal:+kcal,p:+p,c:+c,f:+f,fib:+fib,big:+big,no:no.split(' ')}});
const OFTEN=[['0','Nunca o casi'],['1','1 vez por semana'],['2.5','2-3 por semana'],['5','4-6 por semana'],['7','1 vez al día'],['14','2 veces al día'],['21','3 o más al día']];
const foodq=diet=>FOODQ.filter(f=>!f.no.includes(diet));
// Lo que se pregunta siempre; el resto es opcional y, si falta, se supone una semana corriente.
const mainq=diet=>({vegana:'verdura fruta legumbre soja cereal pan nueces dulce refresco rapida alcohol',vegetariana:'verdura fruta legumbre huevo lacteo cereal pan dulce refresco rapida alcohol'}[diet]||'verdura fruta legumbre blanca pescado cereal pan dulce refresco rapida alcohol').split(' ');
const TYP={verdura:7,fruta:7,legumbre:2,cereal:5,pan:7,blanca:2.5,roja:2.5,embutido:2.5,pescado:2,huevo:2.5,lacteo:7,queso:2.5,soja:0,nueces:2,batido:0,dulce:4,snack:1,rapida:1,refresco:2,alcohol:2};
// Media diaria de su semana normal. Con pocas respuestas (rough) no da cifras, solo consejos de lo contestado.
function week(a){
  const W=a.week||{},L=foodq(a.diet),known=L.filter(f=>W[f.k]!=null),M=mainq(a.diet),miss=M.filter(k=>W[k]==null);
  if(known.length<3)return null;
  const o={kcal:0,p:0,c:0,f:0,fib:0},z={poca:.8,mucha:1.3}[a.size]||1,by={};
  for(const f of L){const n=(W[f.k]??(f.k==='soja'&&a.diet!=='todo'?4:TYP[f.k]??0))/7*(f.big?z:1);if(W[f.k]!=null)by[f.k]=n*f.kcal;for(const k in o)o[k]+=n*f[k]}
  const oil={poco:12,mucho:38}[a.oil]||22,we={algo:115,mucho:285}[a.finde]||0; // aceite del día; extra del fin de semana repartido
  o.f+=oil+we*.5/9;o.c+=we*.5/4;o.kcal+=oil*9+we;
  return {tot:o,by,we,oil,src:'week',rough:miss.length>3,sup:L.filter(f=>W[f.k]==null).map(f=>f.n)};
}
// Qué cambiar primero para su objetivo, y qué ya hace bien.
function compare(a,pl,now){
  const L=[],good=[],T=now.tot,t=pl.t,n=x=>Math.round(x).toLocaleString('es-ES',{useGrouping:'always'}),no=a.avoid||[],H=a.health||[],W=a.week||{},leg=!no.includes('legumbre'),v=a.diet==='vegana',vt=v||a.diet==='vegetariana';
  const add=(w,x)=>L.push([w,x]),lt=(k,x)=>W[k]!=null&&W[k]<x,rough=now.rough,d=T.kcal-pl.tdee,low=d<-Math.max(600,pl.tdee*.25),say=k=>FOODQ.find(f=>f.k===k).n.toLowerCase(),slack=now.src==='logs'?.08:.15;
  if(rough);else if(low)add(100,`Lo que has contado suma ${n(T.kcal)} kcal al día, muy por debajo de lo que gastas. Si tu peso no está bajando rápido, faltan cosas: raciones más grandes, salsas o picoteo. Apunta cuatro días en Hoy, uno de fin de semana, y lo sabré mejor.`);
  else{
    const c=t.kcal-T.kcal;
    if(Math.abs(c)<=t.kcal*slack)good.push('Las calorías de tu semana ya encajan más o menos con tu objetivo.');
    else add(90,`Para tu objetivo toca ${c>0?'subir':'bajar'} unas ${n(Math.abs(c))} kcal al día.${Math.abs(c)>400?' Hazlo en dos o tres semanas, no de golpe.':''}`);
  }
  const gap=t.p-T.p;
  if(rough);else if(gap>12){
    const O=[];
    if(!vt&&!no.includes('pescado')&&lt('pescado',2.5))O.push('atún, merluza o salmón en dos cenas más');
    if(!v&&!no.includes('lactosa')&&!(W.lacteo>=14))O.push('un yogur proteico al día');
    if(!vt&&W.embutido>=2.5)O.push('pollo o pavo a la plancha en lugar de embutido');
    if(!v&&!no.includes('huevo')&&!(W.huevo>=5))O.push('dos huevos en el desayuno varios días');
    if(!no.includes('soja')&&vt)O.push('tofu o soja texturizada en una comida al día');
    if(leg&&lt('legumbre',5))O.push('legumbre tres o cuatro días');
    if(gap>40)O.push(v||no.includes('lactosa')?'un batido de proteína vegetal':'un batido de proteínas si no llegas con comida');
    add(85,`Te faltan unos ${n(gap)} g de proteína al día.${O.length?` Lo más fácil para ti: ${O.slice(0,2).join('; y ')}.`:' Reparte una ración en cada comida.'}`);
  }else good.push('Llegas bien a la proteína.');
  if(now.by){
    const X=['dulce','snack','rapida','refresco','alcohol'].map(k=>[k,now.by[k]||0]).sort((x,y)=>y[1]-x[1]),tot=X.reduce((s,x)=>s+x[1],0);
    if(tot>(rough?pl.tdee:T.kcal)*.15&&tot>250){const m=X[0];add(pl.goal==='ganar'||pl.goal==='rendir'?60:88,`Dulces, aperitivos, comida rápida, refrescos y alcohol suman unas ${n(tot)} kcal al día. Empieza por lo que más pesa: ${say(m[0])}. ${!rough&&t.kcal-T.kcal>t.kcal*slack?'Como te toca comer más, no lo quites sin más: cambia la mitad por comida de verdad, con proteína e hidratos.':`Con la mitad te ahorras unas ${n(m[1]/2)} kcal diarias.`}`)}
    else if(['dulce','refresco','rapida'].every(k=>W[k]!=null))good.push('Tomas pocos dulces, comida rápida y refrescos.');
    if(W.verdura==null);else if(W.verdura<10)add(70,H.includes('sintrom')?'Tomas poca verdura. Antes de subirla, avisa a quien te controla el Sintrom: el cambio afecta a la dosis.':H.includes('digestivo')?'Tomas poca verdura. Empieza por la que mejor te siente, cocida y en poca cantidad.':`Tomas poca verdura. Ponla en la comida y en la cena: llena mucho y casi no suma.`);else good.push('Buena cantidad de verdura.');
    if(W.fruta==null);else if(W.fruta<10)add(55,'Sube la fruta a dos piezas al día. Va muy bien de postre o antes de entrenar.');else good.push('Buena cantidad de fruta.');
    if(leg&&!H.includes('digestivo')&&lt('legumbre',2.5)&&!(!rough&&gap>12))add(50,'Toma legumbre tres días por semana: da fibra, hidratos y proteína a la vez.');
    if(!vt&&lt('pescado',2)&&!no.includes('pescado')&&(rough||gap<=12))add(45,'Toma pescado dos veces por semana, una de ellas azul: sardinas, caballa o salmón.');
    if(H.includes('gota')&&(W.alcohol>=1||W.roja>=5))add(89,'Con gota, lo primero es quitar el alcohol y dejar la carne roja en una o dos veces por semana.');
    if(H.includes('diabetes')&&W.refresco>=1)add(89,'Con diabetes, cambia los refrescos y zumos por agua o versiones sin azúcar. Guárdalos solo para una bajada de azúcar, como te haya indicado tu médico.');
    if(H.includes('corazon')&&(W.embutido>=2.5||W.rapida>=1||W.snack>=2.5))add(72,'Con la tensión alta o un problema de corazón, baja la sal: embutido, aperitivos y comida preparada son los que más llevan.');
    if(!vt&&W.embutido>=5)add(58,'Tomas embutido casi a diario. Déjalo en una o dos veces por semana.');
    if(lt('nueces',2.5)&&!no.includes('frutos')&&pl.goal!=='perder')add(35,'Un puñado de frutos secos tres o más días suma energía y grasas buenas.');
    if(now.we>200)add(65,`El fin de semana sube tu media unas ${n(now.we)} kcal al día. Mantén los horarios y la proteína, y elige una comida libre en lugar de dos días.`);
    if(v)add(75,'En una alimentación vegana hace falta un suplemento de vitamina B12. Pregunta la dosis en la farmacia o a tu médico.');
    else if(vt)add(40,'En una alimentación vegetariana conviene revisar la vitamina B12: consúltalo con tu médico.');
  }
  const kg=T.c/pl.ref;if(!rough&&pl.hrs>=6&&kg<4&&!low&&pl.goal!=='perder')add(80,`Entrenas ${n(pl.hrs)} horas por semana y tomas ${kg.toFixed(1).replace('.',',')} g de hidratos por kilo. Para rendir y recuperar, sube ${no.includes('gluten')?'el arroz, la patata, la quinoa o la fruta':'el arroz, la pasta, la patata, el pan o la fruta'} los días duros.`);
  return {todo:L.sort((x,y)=>y[0]-x[0]).slice(0,5).map(x=>x[1]),good};
}
// Test de tipo de cuerpo: respuestas 0 ectomorfo, 1 mesomorfo, 2 endomorfo.
function body(b){
  const l=(b||[]).filter(x=>x===0||x===1||x===2);if(l.length<8)return null;
  const N=['Ectomorfo','Mesomorfo','Endomorfo'],pct=N.map((n,i)=>({n,v:l.filter(x=>x===i).length/l.length*100})),top=Math.max(...pct.map(x=>x.v)),tips=[];
  const T=(q,v,s)=>{if(b[q]===v)tips.push(s)};
  T(5,0,'Te llenas pronto: haz más comidas y más pequeñas, y no te saltes ninguna.');
  T(5,2,'Tienes mucho apetito: empieza por la proteína y la verdura, y come a horas fijas para picar menos.');
  T(2,2,'Subes rápido: pésate cada semana para corregir pronto.');T(4,0,'Te cuesta ganar músculo: apunta tus pesos y busca subirlos poco a poco, sin quedarte corto de comida.');
  T(6,2,'Te pesa la comida: prueba raciones más moderadas a mediodía y camina diez minutos después.');
  T(9,0,'Digestión irregular: sube la fibra poco a poco. Si las molestias siguen, consúltalo.');T(9,2,'Digestión lenta: reparte la fibra y el agua a lo largo del día. Si las molestias siguen, consúltalo.');
  T(11,0,'Pierdes forma al parar: en semanas malas, mantén al menos una o dos sesiones de fuerza.');T(11,2,'Ganas grasa al parar: en semanas sin entrenar, mantén los pasos y la proteína.');
  return {pct,top:pct.findIndex(x=>x.v===top),name:pct.filter(x=>x.v===top).map(x=>x.n).join(' y '),tips};
}

const TYPES=[
 {d:'Estructura fina y extremidades largas. Sueles llenarte pronto y te cuesta ganar peso, tanto músculo como grasa.',food:'No te saltes comidas y añade alimentos con mucha energía en poco volumen: aceite de oliva, frutos secos, arroz, lácteos.',gym:'Fuerza con ejercicios básicos, descansos completos y pesos que suban poco a poco. Cardio, el justo para tu salud o tu deporte.'},
 {d:'Estructura atlética. Sueles responder rápido al entreno y mantener el peso sin mucho esfuerzo.',food:'Ajusta las cantidades a tu objetivo y sé constante: que te vaya bien no compensa comer sin control.',gym:'Combina fuerza y cardio, y cambia de estímulo cuando dejes de progresar.'},
 {d:'Estructura ancha y fuerte. Sueles ganar fuerza con facilidad y también acumular grasa.',food:'Proteína y verdura en cada comida, y cuidado con lo líquido, el picoteo y las raciones de fuera.',gym:'Fuerza para conservar músculo y muchos pasos al día: es lo que más ayuda a gastar sin agotarte.'}];
// Lo medido: actividad (gasto total / tasa basal) y masa sin grasa por altura.
function facts(a,pl){
  const pal=pl.tdee/pl.bmr,o={pal,act:pal<1.4?'bajo':pal<1.6?'ligero':pal<1.85?'moderado':'alto'};
  if(pl.lean){const x=pl.lean/(a.height/100)**2,[lo,hi]=a.sex==='h'?[18,20.5]:[14.5,16.5];o.ffmi=x;o.mus=x<lo?'por debajo de la media':x>hi?'por encima de la media':'en la media'}
  return o;
}
// Lo que dicen los datos extra: grasa visceral, cintura y músculo de cada lado. Umbrales prudentes y orientativos.
function extra(a,m){
  const o=[],lim=a.have==='smart'?13:10;
  if(m.visceral)o.push(m.visceral>=lim?{bad:1,t:'Grasa visceral',d:`Nivel ${m.visceral}: por encima de lo recomendado (menos de ${lim}). Es la grasa que rodea los órganos. Baja al perder grasa, caminar a diario y tomar menos alcohol. Coméntalo en tu próxima revisión médica.`}:{t:'Grasa visceral',d:`Nivel ${m.visceral}: dentro de lo recomendado (menos de ${lim}).`});
  if(m.waist){const q=m.waist/a.height;o.push(q>=.5?{bad:1,t:'Cintura',d:`Mide más de la mitad de tu altura. Bajarla de ${Math.round(a.height/2)} cm es una buena meta para tu salud, mejor que mirar solo el peso.`}:{t:'Cintura',d:'Mide menos de la mitad de tu altura: buena señal.'})}
  const pair=(x,y,n,lim)=>{if(!(m[x]&&m[y]))return;const hi=Math.max(m[x],m[y]),df=(hi-Math.min(m[x],m[y]))/hi*100,weak=m[x]<m[y]?'derecho':'izquierdo';
    o.push(df>=lim?{bad:1,side:n,t:`Músculo de ${n}`,d:`El lado ${weak} tiene un ${Math.round(df)} % menos. En los ejercicios a un lado, empieza por ese y haz las mismas repeticiones con el otro.${a.injury?.length?' Tras una lesión es normal: enséñaselo a tu fisio.':''}`}:{t:`Músculo de ${n}`,d:'Los dos lados están igualados.'})};
  pair('armR','armL','los brazos',8);pair('legR','legL','las piernas',6);
  return o;
}

// a = cuestionario, m = última medición
function plan(a,m,adj=0,now=new Date()){
  a=safe(a);
  const w=m.weight,hm=a.height/100,yrs=age(a.birth,now),bmi=w/(hm*hm),H=a.health||[];
  const taped=!m.fat&&tape(m,a.sex,a.height), fat=m.fat||taped||null, lean=fat?w*(1-fat/100):null;
  const block=[];
  if(yrs<18)block.push('las fórmulas de esta web son para adultos');
  if(H.includes('embarazo'))block.push('en el embarazo y la lactancia las necesidades cambian');
  if(H.includes('renal'))block.push('con un problema de riñón la cantidad de proteína la debe fijar tu médico');
  if(H.includes('tca'))block.push('contar calorías puede perjudicar a quien ha tenido un trastorno alimentario');
  if(H.includes('bariatrica'))block.push('tras una cirugía de estómago las cantidades, la proteína y las vitaminas las debe fijar tu equipo médico');
  if(H.includes('cancer'))block.push('durante un tratamiento de cáncer la alimentación y el ejercicio se ajustan a cada caso');
  if(H.includes('movilidad'))block.push('las fórmulas de gasto están hechas para personas que caminan y contigo podrían equivocarse mucho');
  if(bmi<17.5)block.push('tu peso está bastante por debajo de lo habitual para tu altura');
  const out={w,taped:!!taped,bmi,fat,lean,age:yrs,block,noCount:H.includes('tca'),warn:[]};
  let bmr,src;
  if(m.bmr){bmr=m.bmr;src='el dato de tu medición'}
  else if(lean){bmr=370+21.6*lean;src='tu masa sin grasa (fórmula de Katch-McArdle)'}
  else{bmr=10*w+6.25*a.height-5*yrs+(a.sex==='h'?5:-161);src='peso, altura, edad y sexo (fórmula de Mifflin-St Jeor)'}
  // Vida diaria (lo mayor entre trabajo y pasos) + deporte de la semana.
  const mins=a.sports.reduce((x,s)=>x+s.min*s.days.length,0)+a.gymDays.length*a.mins;out.hrs=mins/60;out.cnt=count(a);
  const wb=weekBurn(a,w),ex=wb.reduce((x,y)=>x+y,0)/7;
  const lf=a.hours?life(a,bmr):null;
  let tdee=lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:bmr*Math.max({sentado:1.2,pie:1.35,fisico:1.5}[a.job]||1.2,[1.2,1.27,1.35,1.45][a.steps]||1.2)+ex;
  // Si ya contaba calorías, su propio historial corrige la fórmula.
  if(a.intake){const real=a.intake-(a.change||0)*7700/30;if(Math.abs(real/tdee-1)<=.3){tdee=(tdee+real)/2;out.own=true}else out.warn.push('Las calorías que dices comer no cuadran con tu peso y actividad, así que no las he usado. Es normal: casi todos apuntamos de menos.')}
  // Gasto medido con sus pesos y comidas reales: manda sobre la fórmula y sobre lo que recordaba.
  if(a.fix){tdee=(lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:tdee)*a.fix.k;out.own=out.real=true}
  if(tdee>bmr*2.6){tdee=bmr*2.6;out.warn.push('Con las horas de trabajo y deporte que has puesto sale un gasto casi imposible, así que lo he limitado. Revisa las horas: puede que alguna esté contada dos veces.')}
  if(lf)out.life=lf;out.raw=lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:tdee;
  Object.assign(out,{wb,ex});
  Object.assign(out,{bmr:r(bmr),src,tdee:r(tdee,10)});
  const ref=Math.min(w,27*hm*hm); out.ref=ref;
  let goal=a.goal;
  if((goal==='perder'||goal==='recomp')&&bmi<18.5){goal='mantener';out.warn.push('Pediste perder grasa, pero tu peso ya es bajo para tu altura. El plan es de mantenimiento.')}
  if(H.includes('diabetes'))out.warn.push('Con diabetes, revisa estas cantidades y el ejercicio con tu médico, sobre todo si usas insulina o pastillas que bajan el azúcar.');
  if(H.includes('corazon'))out.warn.push('Con un problema de corazón o tensión, pide el visto bueno de tu médico antes de empezar la rutina.');
  if(H.includes('digestivo'))out.warn.push('Con el intestino delicado, sube la fibra muy poco a poco y prueba los alimentos de uno en uno. En un brote, sigue solo lo que te diga tu médico.');
  if(H.includes('gota'))out.warn.push('Con gota o ácido úrico alto, evita el alcohol y las vísceras, y modera el marisco y la carne roja. No pierdas peso deprisa: puede provocar una crisis.');
  if(H.includes('colesterol'))out.warn.push('Con el colesterol alto, cambia embutido y queso curado por pescado azul, legumbre, aceite de oliva y frutos secos, si puedes tomarlos.');
  if(H.includes('sintrom'))out.warn.push('Si tomas Sintrom u otro anticoagulante, no cambies de golpe la cantidad de verdura de hoja verde: avisa antes a quien te lo controla. Evita también deportes con golpes.');
  if(H.includes('glp1'))out.warn.push('Con medicación para adelgazar es fácil quedarse corto de comida y perder músculo. Prioriza la proteína, haz fuerza y revisa el plan con quien te la receta.');
  if(H.includes('osteoporosis'))out.warn.push('Con osteoporosis conviene la fuerza, pero he quitado saltos y cargas pesadas de espalda. Pide que te revisen la técnica al empezar.');
  if(H.includes('otra'))out.warn.push('Enseña este plan a tu médico por si tu enfermedad o medicación pide otra cosa.');
  out.goal=goal;
  if(a.manual&&!out.noCount){out.manual=true;out.t={...a.manual,fib:r(a.manual.kcal*14/1000)};return out}
  if(block.length)return out;
  let pace=a.pace||'normal';
  if(goal==='perder'&&pace!=='suave'&&(H.includes('gota')||H.includes('glp1')||H.includes('digestivo')||severe(a))){pace='suave';out.warn.push('Por tu situación he puesto un ritmo de pérdida suave.')}
  if(goal==='perder'&&pace!=='suave'&&(a.ath==='elite'||(a.ath==='compite'&&out.hrs>=8))){pace='suave';out.warn.push('Con tu carga de entreno, perder grasa deprisa te haría rendir peor y lesionarte más. He puesto un ritmo suave; mejor fuera de temporada.')}
  if(goal==='perder'&&pace==='rapido'&&(a.sleep==='0'||bmi<25)){pace='normal';out.warn.push(a.sleep==='0'?'Duermes poco, así que he puesto un ritmo normal en vez de rápido: con poco sueño se pierde más músculo.':'Con tu peso actual, un ritmo rápido te haría perder músculo. He puesto uno normal.')}
  if(a.sleep==='0')out.warn.push('Dormir menos de seis horas frena la recuperación. He quitado una serie por ejercicio.');
  let floor=Math.max(a.sex==='h'?1500:1200,Math.min(bmr,tdee));
  if(lean)floor=Math.max(floor,25*lean+ex);
  if(lean&&(a.ath!=='salud'||out.hrs>=8))floor=Math.max(floor,30*lean+ex);
  out.floor=floor;
  if(goal==='perder'&&tdee-floor<100)out.warn.push('Tu gasto es bajo o ya estás en forma, así que casi no puedo recortar comida sin quedarme corto. Te ayudará más caminar y hacer fuerza que comer menos.');
  if(bmi>=35&&goal!=='mantener')out.warn.push('Con tu peso actual, el seguimiento de un médico o dietista-nutricionista mejora mucho el resultado y la seguridad. Úsalo junto a este plan.');
  if(yrs>=65)out.warn.push('A partir de los 65, la fuerza y el equilibrio son lo que más protege. La rutina es más prudente: si llevas tiempo sin entrenar, pide antes el visto bueno de tu médico.');
  if(a.level==='nuevo'&&a.gymDays.length>=5)out.warn.push('Para empezar bastan dos o tres días de pesas. Con cinco o seis es fácil acabar con molestias: ve sumando días poco a poco.');
  if(a.hurt==='operado'&&a.injury.length)out.warn.push('Con una operación reciente o una prótesis, no empieces la rutina sin el alta de tu cirujano o fisioterapeuta. He quitado lo que carga esa zona.');
  if(a.injury.length>=3)out.warn.push('Con varias zonas afectadas, la rutina que te propongo es muy limitada. Un fisioterapeuta puede prepararte algo mucho mejor.');
  if(a.hurt==='lesion'&&a.injury.length)out.warn.push('Tienes una lesión actual. He quitado lo que carga esa zona; la recuperación la debe marcar tu médico o fisioterapeuta.');
  if(a.hold)out.warn.push('Con esa lesión no te propongo pesas: elegir mal un ejercicio puede empeorarla. Pide a tu fisio los tuyos. Cuando mejores, cambia la respuesta y te preparo la rutina.');
  if(a.stop?.length)out.warn.push(`He puesto en pausa ${a.stop.map(s=>SPORT[s.k][0].toLowerCase()).join(', ')} por tu lesión, y no lo cuento como gasto. Cuando te den el alta, cambia la respuesta y vuelve a tu plan.`);
  out.stop=(a.stop||[]).map(s=>s.k);out.hold=!!a.hold;
  const kcal=r(Math.max(floor,tdee*({perder:{suave:.88,normal:.82,rapido:.77}[pace],recomp:.95,ganar:1.08,mantener:1,rendir:1}[goal])+adj),10);
  const p=r(Math.min(kcal*.38/4,ref*({perder:2,recomp:2,ganar:1.8,mantener:1.6,rendir:1.8}[goal])*(a.diet==='vegana'?1.1:1)));
  const f=r(Math.max(kcal*(out.hrs>=6&&goal!=='perder'?.25:.28)/9,ref*.6)), c=Math.max(0,r((kcal-p*4-f*9)/4));
  if(!wb.some(x=>!x))out.warn.push('Haces deporte los siete días. Deja al menos uno libre para recuperar.');
  const togo=a.target?a.target-w:0,perWk=(kcal-tdee)*7/7700;
  if(togo*perWk>0&&(goal==='perder'||goal==='ganar'))out.weeks=Math.ceil(togo/perWk);
  out.t={kcal,p,c,f,fib:r(kcal*14/1000)}; out.water=r(ref*.033*10)/10;
  return out;
}

// Ejercicios por movimiento, del más exigente al más suave.
// nombre|dónde (g gimnasio, c casa con material, n sin material)|zonas que carga|solo con experiencia
// r rodilla, e espalda, h hombro, t tobillo, c cadera, m muñeca, o codo, u cuello
const ZONE={rodilla:'r',espalda:'e',hombro:'h',tobillo:'t',cadera:'c',muneca:'m',codo:'o',cuello:'u'};
const ZN={rodilla:'rodilla',espalda:'espalda',hombro:'hombro',tobillo:'tobillo o pie',cadera:'cadera o ingle',muneca:'muñeca o mano',codo:'codo',cuello:'cuello'};
const EX=Object.fromEntries(`sq:Sentadilla con barra|g|re|1;Prensa de piernas|g|rce|;Sentadilla con mancuerna al pecho|c|rem|;Sentadilla|cn|rc|;Puente de glúteo|gcn|e|;Apretar el muslo con la pierna estirada|gcn||
hi:Peso muerto rumano con barra|g|em|1;Peso muerto rumano con mancuernas|gc|em|;Puente de glúteo a una pierna|cn|ec|;Puente de glúteo|gcn|e|;Elevación lateral de pierna tumbado|gcn|c|
lu:Sentadilla búlgara|gcn|rct|1;Zancadas hacia atrás|gcn|rct|;Elevación lateral de pierna tumbado|gcn|c|
la:Zancada lateral|gcn|rct|;Elevación lateral de pierna tumbado|gcn|c|
cu:Curl nórdico|gcn|r|1;Curl femoral en máquina|g||;Curl femoral deslizando los talones|cn|e|
ca:Elevación de talones en máquina|g|t|;Elevación de talones a una pierna|cn|t|1;Elevación de talones de pie|gcn|t|
ad:Plancha de aductor|gcn|rch|1;Apretar un balón entre las rodillas|gcn|c|
pu:Press de banca|g|hmo|1;Press de pecho en máquina|g|ho|;Press de pecho en el suelo con mancuernas|c|mo|;Flexiones (manos en alto si te cuestan)|cn|hmo|;Flexiones contra la pared|gcn|mo|
ro:Remo con barra|g|em|1;Remo sentado en polea|g|em|;Remo con el pecho apoyado|g|m|;Remo con mancuerna, apoyando la otra mano|c|m|;Remo con mochila|n|em|;Juntar omóplatos boca abajo|gcn|u|
vp:Press de hombro con mancuernas|gc|heumo|;Flexiones en pica|n|heumo|1;Rotación externa con banda|gc||;Rotación externa tumbado de lado|gcn||
vl:Dominadas|g|hom|1;Jalón al pecho|g|hou|;Jalón con banda|c|hou|;Remo con banda, codos pegados|gc||;Juntar omóplatos boca abajo|gcn|u|
fa:Polea a la cara|g|u|;Separar una banda a la altura del pecho|c||;Juntar omóplatos boca abajo|gcn|u|
mr:Rotación externa con banda|gc||;Rotación externa tumbado de lado|gcn||
bi:Curl de bíceps con mancuernas|gc|om|;Curl de bíceps con mochila|n|om|
tr:Tríceps en polea|g|o|;Extensión de tríceps con banda|c|o|;Fondos apoyado en una silla|n|hom|
co:Plancha|gcn|he|;Bicho muerto (tumbado boca arriba)|gcn||
cr:Resistir el giro con polea o banda|gc||;Plancha lateral|gcn|h|;Bicho muerto (tumbado boca arriba)|gcn||
po:Salto al cajón|g|rtec|1;Salto vertical con caída suave|cn|rtec|1
sv:Prensa de piernas|g|rce|;Sentarse y levantarse de una silla|cn|rc|;Puente de glúteo|gcn|e|;Apretar el muslo con la pierna estirada|gcn||
lv:Subir un escalón bajo|gcn|rc|;Elevación lateral de pierna tumbado|gcn|c|
ba:Equilibrio a una pierna|gcn|trc|
ag:Paseo cargando peso|gc|emo|
ne:Empujar la cabeza contra la mano, sin moverla|gcn|u|`.split('\n').map(l=>{const i=l.indexOf(':');return [l.slice(0,i),l.slice(i+1).split(';').map(x=>{const [n,w,z,hard]=x.split('|');return {n,w,z,hard:!!hard}})]}));
const T={A:['Cuerpo entero A','sq pu ro hi co'],B:['Cuerpo entero B','lu vp vl cu co'],U:['Tren superior','pu ro vp vl bi tr'],L:['Tren inferior','sq hi lu cu ca co'],E:['Empuje','pu vp tr co'],J:['Tirón','ro vl bi co'],Z:['Zona alta','pu ro mr vl fa co'],P:['Piernas y abdomen','sq hi lu ca co']};
const SEQ=[[],['A'],['A','B'],['A','B','A'],['U','L','U','L'],['U','L','A','U','L'],['E','J','L','E','J','L']],LEGS={A:1,B:1,L:2,P:2};
// Fuerza que pide cada deporte: dos sesiones que se alternan. rest: qué se hace la víspera de lo duro.
const FAM={correr:['po sq hi ca pu co','lu cu ca ro ad cr'],bici:['sq hi lu ro co','lu cu ca pu fa cr'],nadar:['vl pu mr sq co','ro fa vp hi cr','P'],equipo:['po sq cu ad ro co','lu hi ca pu cr ba'],raqueta:['la sq ro mr ag co','lu hi ca pu fa cr'],lucha:['po sq ro pu ne cr','hi vl vp lu ca co'],escalada:['pu mr sq vp co','fa tr hi lu cr','P'],remo:['sq hi pu mr co','lu fa vp cu cr','Z']};
const FAMOF={correr:'correr',triatlon:'correr',bici:'bici',nadar:'nadar',futbol:'equipo',basket:'equipo',balonmano:'equipo',rugby:'equipo',voley:'equipo',padel:'raqueta',lucha:'lucha',escalada:'escalada',remo:'remo'};
// Zonas que castiga cada deporte, para avisar si hay lesión.
const HITS={correr:'rtce',triatlon:'rtceh',bici:'reu',nadar:'hu',futbol:'rtc',basket:'rtm',balonmano:'rtho',rugby:'rthuec',voley:'rthm',padel:'ohrte',lucha:'hmurteoc',escalada:'homr',remo:'ehm',hiit:'rtehmc',baile:'rtc',yoga:'mu',andar:'t'};
const mainSport=a=>[...a.sports].filter(s=>FAMOF[s.k]).sort((x,y)=>y.min*y.days.length*(+y.lv+1)-x.min*x.days.length*(+x.lv+1))[0];
// Días sin piernas pesadas: competición, su víspera, el día siguiente, y la víspera de un deporte fuerte.
// Si casi todos los días son fuertes, eso ya no sirve para elegir y solo manda la competición.
const hot=(a,d)=>{
  const t=(d+1)%7,m=a.ath!=='salud'&&a.match!=null&&a.match!==''?+a.match:-1,hard=new Set(a.sports.filter(s=>+s.lv===3).flatMap(s=>s.days));
  return m>=0&&(d===m||t===m||d===(m+1)%7)||(hard.size<=2&&hard.has(t));
};
function choose(x,ctx){return EX[x].find(e=>e.w.includes(ctx.k)&&!(e.hard&&!ctx.pro)&&![...e.z].some(z=>ctx.bad.includes(z)))}
function training(a,pl){
  if(pl.block.length)return null;
  a=safe(a);
  const mine=a.routine||{},old=pl.age>=65,main=a.para==='deporte'?mainSport(a):null,fam=main&&FAM[FAMOF[main.k]];
  const bad0=severe(a),off0=new Set(bad0?[...(a.low?['sq','sv','hi','lu','lv','la','cu','ca','ad','po','ba','ag']:[]),...(a.up?['pu','ro','vp','vl','fa','mr','bi','tr','ag','po']:[])]:[]),ctx={k:{gym:'g',nada:'n'}[a.place]||'c',pro:!old&&!bad0&&!(a.health||[]).some(x=>['osteoporosis','corazon'].includes(x))&&(a.level==='medio'||a.level==='alto'),bad:a.injury.map(x=>ZONE[x]).join('')+((a.health||[]).includes('osteoporosis')?'e':'')};
  const sport=pl.hrs-a.gymDays.length*a.mins/60;
  const easy=a.easy&&a.easy>=new Date().toISOString().slice(0,10),sets=Math.max(2,Math.min(easy?2:old||bad0?3:5,({nuevo:2,medio:3,alto:4}[a.level]||2)+(a.mins>=75?1:0)-(a.sleep==='0'?1:0)-(sport>=8?1:0))),max=a.mins<=30?4:a.mins<=45?5:9;
  const grow=pl.goal==='ganar'||pl.goal==='recomp'?'8-12':'10-15',big=new Set(['sq','sv','lv','hi','lu','pu','ro','vl']);
  const rep=x=>x==='po'?'3-5':fam&&ctx.pro&&big.has(x)?'5-8':fam?'8-12':grow;
  const wk=DAYS.map((name,i)=>({i,name,match:a.ath!=='salud'&&a.match!=null&&a.match!==''&&+a.match===i,sports:a.sports.filter(s=>s.days.includes(i))}));
  const days=[...a.gymDays].sort((x,y)=>(x||7)-(y||7)).slice(0,6),name=main&&SPORT[main.k][0].toLowerCase();
  let ses;
  if(fam){
    const alt=T[fam[2]||'Z'];let c=0;
    ses=days.map(d=>{if(hot(a,d)||c>=(days.length>4?3:2))return [alt[0],alt[1],hot(a,d)];const i=c++%2;return [`Fuerza para ${name} ${'AB'[i]}`,fam[i]]});
  }else{
    // Mismo reparto, en el orden que menos piernas ponga en la víspera de lo duro y menos repita.
    const heat=days.map(d=>hot(a,d)?1:0),cost=l=>l.reduce((x,k,i)=>x+heat[i]*(LEGS[k]||0)*3+(i&&l[i-1]===k?2:0),0);
    let best=SEQ[days.length],bc=cost(best);
    const go=(l,rest)=>{if(!bc)return;if(!rest.length){const c=cost(l);if(c<bc){bc=c;best=l}return}new Set(rest).forEach(k=>{const q=[...rest];q.splice(q.indexOf(k),1);go([...l,k],q)})};
    if(bc)go([],best);ses=best.map(k=>T[k]);
  }
  days.forEach((d,n)=>{
    let [title,list,eve]=ses[n];if(bad0)title=a.low?`Tronco y brazos ${'AB'[n%2]}`:a.up?`Piernas y abdomen ${'AB'[n%2]}`:title;let keys=list.split(' ');if(old&&a.level!=='alto')keys=keys.map(k=>({sq:'sv',lu:'lv'})[k]||k);if(old&&!keys.includes('ba'))keys.splice(2,0,'ba');
    const seen=new Set(),items=[];
    // Si una lesión o la falta de material dejan la sesión corta, se completa con algo que sí pueda hacer.
    for(const x of [...keys,...(bad0?['co','cr','pu','ro','fa','mr','bi','tr','sq','hi','cu','ca']:['cr','mr','ca','ad','hi','ba']).map(x=>'+'+x)]){const fill=x[0]==='+',y=fill?x.slice(1):x;if(off0.has(y))continue;const e=choose(y,ctx);if(!e||seen.has(e.n)||items.length>=(fill?4:max)||(fill&&eve&&y==='hi'))continue;seen.add(e.n);
      const sec=/Plancha|Equilibrio/.test(e.n),iso=/^(Apretar|Empujar)/.test(e.n);items.push({n:e.n,sets,reps:sec?'20-40':iso?'10-12':rep(y),sec})}
    Object.assign(wk[d],{strength:true,gym:title,eve:eve&&!a.low,burn:gymBurn(a,pl.w),items:!bad0&&mine[title]||items});
  });
  const free=wk.filter(d=>!d.strength&&!d.sports.length),off=free.find(d=>!d.i)||free[free.length-1];
  for(const d of wk){
    d.idle=d===off?['Descanso','Paseo suave si te apetece']:a.injury.some(x=>['tobillo','rodilla','cadera'].includes(x))&&a.hurt&&a.hurt!=='leve'?['Descanso activo','Movilidad suave, 20 min, sin dolor']:['Descanso activo','Caminar a buen ritmo, 30 min'];
    d.how=Object.fromEntries(d.sports.map(s=>[s.k,sportSession(a,pl,s,d)]));
  }
  return wk.map(d=>compose(d,d,[]));
}
// Qué hacer en cada día de deporte: título y pasos.
const EASY={correr:'trote',triatlon:'ritmo',bici:'pedaleo',nadar:'nado',remo:'remo',andar:'paso'};
function sportSession(a,pl,s,d){
  const pro=a.ath!=='salud',m=s.min,o={title:'',steps:[]},bad=a.injury.map(x=>ZONE[x]).filter(z=>(HITS[s.k]||'').includes(z));
  if(bad.length){const z=a.injury.filter(x=>bad.includes(ZONE[x])).map(x=>ZN[x]).join(' y '),alt=['nadar','bici','andar'].filter(k=>k!==s.k&&![...HITS[k]].some(q=>a.injury.some(x=>ZONE[x]===q)));
    o.care=a.hurt!=='leve'?`${SPORT[s.k][0]} carga tu lesión (${z}). No lo hagas hasta que te lo permita tu fisio o tu médico.${alt.length?` Mientras tanto suele ir mejor ${alt.map(k=>SPORT[k][0].toLowerCase()).join(' o ')}, si no duele.`:''} Si ahora no lo haces, quítalo de tus respuestas para que no cuente.`:`Ojo con tu molestia (${z}): baja la intensidad y para si aumenta.`}
  if(d.match&&s.k===mainSport(a)?.k)return {...o,title:'Competición',steps:['Calienta de 15 a 20 minutos, de menos a más.','Come lo que ya hayas probado en los entrenos. Hoy nada nuevo.','Al terminar, bebe y come hidratos con proteína en las dos horas siguientes.']};
  if(EASY[s.k]){
    const ds=[...s.days].sort((x,y)=>(x||7)-(y||7)),n=ds.length,i=ds.indexOf(d.i),w=EASY[s.k],calm=s.lv<2||s.k==='andar'||bad.length||(!pro&&pl.age>=65)||(a.health||[]).includes('corazon')||(a.injury.length&&a.hurt&&a.hurt!=='leve')||m<30;
    let k='suave';if(!calm){if(n===1)k='mixto';else if(i===n-1)k='largo';else if(n===2||i===1||(n>=5&&pro&&i===3))k='calidad'}else if(n>1&&i===n-1)k='largo';
    // La víspera de competir, siempre suave.
    if(d.i===(a.match===''||a.match==null||!pro?-1:(+a.match+6)%7))k='previo';
    if(k==='calidad'){const long=pro&&n>=5&&i===3,on=long?8:3,off=long?2:2,x=Math.max(2,Math.min(long?4:8,Math.floor((m-20)/(on+off))));Object.assign(o,{title:'Series',steps:[`10 minutos de ${w} suave para calentar.`,`${x} veces: ${on} minutos fuertes, en los que no puedas hablar, y ${off} muy suaves.`,'Lo que quede, suave para bajar pulsaciones.']})}
    else if(k==='mixto')Object.assign(o,{title:'Ritmo variado',steps:[`10 minutos de ${w} suave.`,`${Math.max(10,m-20)} minutos a un ritmo en el que solo digas frases cortas.`,'Termina con 10 minutos suaves.']});
    else if(k==='previo')Object.assign(o,{title:'Activación',steps:[`Mañana compites: ${Math.min(m,30)} minutos muy suaves con cuatro cambios de ritmo de 20 segundos.`]});
    else Object.assign(o,{title:k==='largo'?'Largo y suave':'Suave',steps:[s.k==='correr'&&s.lv<2?`${m} minutos alternando trotar y caminar: por ejemplo 3 y 1. Tienes que poder hablar.`:`${m} minutos de ${w} en los que puedas hablar sin ahogarte.`,...(k==='largo'?['Si llegas bien, alarga unos cinco minutos cada semana.']:[])]});
  }else if(FAMOF[s.k]){
    const f=FAMOF[s.k],pre={equipo:'Calienta 10 minutos: trote, movilidad, saltos suaves, equilibrio a una pierna y sprints cortos.',raqueta:'Calienta 8 minutos: movilidad de hombro y cadera, desplazamientos laterales y golpes suaves.',lucha:'Calienta 10 minutos: comba o trote, cadera, hombros y cuello en suave.',escalada:'Calienta 10 minutos y empieza por vías fáciles antes de cargar los dedos.'}[f];
    Object.assign(o,{title:`Entreno de ${SPORT[s.k][0].toLowerCase()}`,steps:[pre,`${m} minutos en total. ${pro?'La sesión la marca tu entrenador o tu club.':'Alterna ratos intensos y ratos suaves.'}`,'Termina con cinco minutos suaves.']});
  }else Object.assign(o,{title:SPORT[s.k][0],steps:[`${m} minutos, intensidad ${['suave','media','fuerte'][s.lv-1]}.`]});
  if(pro&&EASY[s.k]&&k0(s))o.steps.push('Si tienes entrenador, manda su plan.');
  return o;
}
const k0=s=>s.k!=='andar';
// Junta la sesión de pesas (la prevista u otra elegida) con los deportes fijos de ese día.
function compose(d,g,skip){
  const sp=d.sports.filter(s=>!skip.includes(s.k)),names=sp.map(s=>SPORT[s.k][0]),st=!!g?.strength;
  const o={...d,strength:st,gym:st?g.gym:null,items:st?g.items:[],burn:st?g.burn:0,done:sp};
  o.title=[st&&g.gym,...names].filter(Boolean).join(' + ')||d.idle[0];
  o.ex=[...o.items.map(e=>`${e.n}: ${e.sets} series de ${e.reps}${e.sec?' segundos':''}`),...sp.map(s=>`${SPORT[s.k][0]}, ${s.min} min${d.how?.[s.k]?.title&&d.how[s.k].title!==SPORT[s.k][0]?': '+d.how[s.k].title.toLowerCase():''}`)];
  if(!o.ex.length)o.ex=[d.idle[1]];
  return o;
}
// Propone subir o bajar calorías según el ritmo real de cambio de peso.
const dayN=d=>{const [y,m,x]=d.split('-').map(Number);return Date.UTC(y,m-1,x)/864e5};
// Recta por todos los pesos, con su margen de error: el peso baila cada día por el agua y la digestión.
function slope(w){
  const mid=[...w].map(m=>m.weight).sort((a,b)=>a-b)[w.length>>1],L=w.filter(m=>Math.abs(m.weight/mid-1)<.1),n=L.length;if(n<3)return null;
  const x=L.map(m=>dayN(m.date)),y=L.map(m=>m.weight),mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n,S=x.reduce((s,v)=>s+(v-mx)**2,0);if(!S)return null;
  const b=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/S,e=y.reduce((s,v,i)=>s+(v-my-b*(x[i]-mx))**2,0),sd=Math.max(Math.sqrt(e/Math.max(1,n-2)),my*.006);
  return {day:b,se:sd/Math.sqrt(S),mean:my,end:my+b*(Math.max(...x)-mx),n,span:Math.max(...x)-Math.min(...x)};
}
const fullDays=(by,bmr,from,to)=>Object.entries(by).filter(([d,x])=>d>=from&&d<to&&x.n>=2&&x.kcal>=bmr*.6);
// Qué cuesta más y un solo paso pequeño para cada cosa. Dos por tema, para no repetir el mismo dos semanas seguidas.
const HARD={
 hambre:['Pasaba hambre',['Pon verdura y una ración de proteína en la comida y en la cena antes que nada: es lo que más llena.','Guarda una merienda con proteína para tu peor hora: un yogur, fruta con frutos secos o un huevo.']],
 picar:['Picaba entre horas',['Deja a mano solo lo que quieras comer. Lo demás, fuera de la vista o sin comprar.','Cuando te entre el ansia, espera diez minutos y bebe agua. Si sigue, tómate la merienda sentado y sin pantalla. Si sientes que pierdes el control al comer, cuéntaselo a tu médico.']],
 tiempo:['No tenía tiempo de cocinar',['Un día a la semana cocina doble de arroz, legumbre y pollo o tofu. Ten verdura congelada: se hace en cinco minutos.','Ten tres comidas de emergencia sin cocinar: legumbre de bote, conservas, ensalada de bolsa, pan.']],
 fuera:['Comía fuera',['Fuera, elige plato con proteína y verdura, bebe agua y decide antes de llegar si tomas pan o postre, no los dos.','Los días que comes fuera, haz más ligera la otra comida grande, sin saltártela.']],
 finde:['Los fines de semana',['Elige una comida libre el fin de semana y disfrútala. Las demás, como un día normal.','El sábado desayuna y come a tu hora: llegar con hambre a la cena es lo que más descuadra.']],
 cansado:['Cansancio o poco sueño',['Esta semana, acuéstate media hora antes. Dormir poco da más hambre y peor entreno.','Si no puedes con la sesión entera, haz los tres primeros ejercicios y ya cuenta.']],
 poca:['Me costaba comer tanto',['Añade energía sin volumen: aceite de oliva, frutos secos si puedes tomarlos, o un batido entre horas.','Reparte en una toma más al día en lugar de agrandar los platos.']],
 ganas:['Me faltaban ganas',['Baja el listón: esta semana solo proteína en cada comida y dos entrenos cortos.','Pon día y hora a tus entrenos, como una cita. Diez minutos valen.']],
 malo:['He estado enfermo o lesionado',['Primero recupérate. Vuelve con la mitad de series y sube en una o dos semanas.','No recortes comida mientras te recuperas. Si es una lesión, ponla en tus respuestas y adapto el plan.']]
};
const tipFor=(k,n=0)=>HARD[k]?.[1][n%2]||'';
// Analiza la evolución: qué pasa, por qué y un paso. Solo toca las calorías si está claro que hace falta.
function progress({ms,by={},checks=[],train=null,a,pl,adjFor='',since='',adj0=0,today}){
  const goal=pl.goal,k=pl.t.kcal,W=ms.filter(m=>m.weight),T=dayN(today),out={k:'pronto',t:'',why:[],step:'',act:null},n1=x=>Math.abs(x).toFixed(1).replace('.',','),H=a.health||[];
  const C=checks.filter(c=>T-dayN(c.date)<=Math.max(28,(a.freq||7)*3+3)).sort((x,y)=>x.date<y.date?-1:1),last=C.at(-1),obs=last?.hard&&last.hard!=='nada'?last.hard:null,rep=obs?C.slice(0,-1).filter(c=>c.hard===obs).length:0;
  const F={si:1,medias:.5,no:0},fl=C.filter(c=>c.follow in F).slice(-3).map(c=>F[c.follow]),favg=fl.length?fl.reduce((x,y)=>x+y)/fl.length:null;
  const iso=n=>new Date(n*864e5).toISOString().slice(0,10);
  // Tras un ajuste se empieza a contar de nuevo; la primera semana de una dieta baja sobre todo agua.
  const from=Math.max(T-42,adjFor?dayN(adjFor):0),wAll=W.filter(m=>dayN(m.date)>=from),early=since?dayN(since)+6:0,wLate=wAll.filter(m=>dayN(m.date)>=early),long=W.filter(m=>T-dayN(m.date)<=130&&(!adjFor||m.date>=adjFor)),w=wLate.length>=4?wLate:wAll.length>=4||long.length<3||dayN(long.at(-1).date)-dayN(long[0].date)<45?wAll:long,few=w===long;
  const L=fullDays(by,pl.bmr,iso(Math.max(from,T-21)),today),eat=L.length?L.reduce((s,[,x])=>s+x.kcal,0)/L.length:null;
  const lastW=W.at(-1),gone=lastW?T-dayN(lastW.date):null,step=x=>{out.step=x;return out};
  const life=obs?tipFor(obs,rep):'',add0=x=>out.why.push(x);
  // Composición: primera y última medida del mismo tipo con tres semanas o más entre ellas.
  const ends=f=>{const q=ms.filter(m=>f(m)&&T-dayN(m.date)<=150);if(q.length<2)return null;const z=q.at(-1),y=q.find(m=>dayN(z.date)-dayN(m.date)>=21);return y&&[y,z]};
  const fa=ends(m=>m.weight&&m.fat),wa=ends(m=>m.waist),mu=ends(m=>m.muscle);
  const dFat=fa?fa[1].weight*fa[1].fat/100-fa[0].weight*fa[0].fat/100:null,dLean=fa?(fa[1].weight-fa[0].weight)-dFat:null,dWaist=wa?wa[1].waist-wa[0].waist:null,dMus=mu?mu[1].muscle-mu[0].muscle:null;
  const leaner=(dFat!=null&&dFat<=-1)||(dWaist!=null&&dWaist<=-2),fatter=(dFat!=null&&dFat>=1.5)||(dWaist!=null&&dWaist>=3);
  out.body={dFat,dLean,dWaist,dMus};
  if(!W.length)return out;
  if(gone>Math.max(21,(a.freq??14)+14)){out.k='vuelta';out.t=`Hace ${gone} días que no te pesas`;out.why.push('No pasa nada, y no hay nada que compensar. Retoma desde hoy con tu plan normal.');return step('Pésate mañana al levantarte y apunta esa medida. Con eso basta para volver.')}
  const S=slope(w),ok=!!S&&(S.n>=4||few&&S.n>=3)&&S.span>=14,trend=ok?S.day*7/S.mean*100:null;
  const eatTxt=()=>`En ${L.length} días completos has comido unas ${Math.round(eat).toLocaleString('es-ES',{useGrouping:'always'})} kcal de media, y tu plan son ${k.toLocaleString('es-ES',{useGrouping:'always'})}.`;
  const drop=(lastW.weight-W[0].weight)/W[0].weight*100;
  // Comer muy por debajo del plan se avisa siempre, aunque el peso baje como quería.
  if(L.length>=5&&eat<k*.8&&(trend==null||trend<-.15)){
    out.k='poco';out.t='Estás comiendo demasiado poco';add0(eatTxt());add0(drop<=-10?'Ya has perdido mucho peso. Pide cita con tu médico para revisar cómo vas.':'Si falta comida por apuntar, añádela. Si no, así se pierde músculo y es difícil de mantener.');
    return step(last?.hard==='poca'?life:'Sube esta semana hasta tus calorías: añade una toma más, con proteína. Comer menos que tu plan no ayuda.');
  }
  if(goal==='perder'&&drop<=-15&&T-dayN(W[0].date)<=200&&(trend==null||trend<-.3)){out.k='medico';out.t='Has perdido mucho peso en poco tiempo';add0(`Llevas un ${n1(drop)} % menos. Es un buen momento para parar, mantenerte unas semanas y revisarte.`);out.act={goal:'mantener'};return step('Pide cita con tu médico y pasa a mantenerte. Podrás seguir después.')}
  if(!ok){
    out.k=adjFor?'espera':'pronto';out.t=adjFor?'Dale tiempo al cambio':'Aún es pronto para juzgar';
    const nW=new Set(w.map(m=>m.date)).size,sp=nW?dayN(w.at(-1).date)-dayN(w[0].date):0;out.need=[Math.min(14,sp),Math.min(4,nW)];
    out.why.push(`El peso sube y baja cada día por el agua. Para ver la tendencia necesito cuatro pesos en dos semanas: llevas ${nW} ${nW===1?'peso':'pesos'} en ${sp} días.`);
    if(leaner)out.why.push(dWaist<=-2?`Buena señal: tu cintura ha bajado ${n1(dWaist)} cm.`:`Buena señal: has perdido unos ${n1(dFat)} kg de grasa.`);
    if(favg!=null&&favg<.75)out.why.push('De momento, lo importante es coger el hábito, no el número.');
    return step(life||'Pésate dos días fijos por semana, al levantarte y antes de desayunar.');
  }
  const pct=S.day*7/S.mean*100,se=S.se*7/S.mean*100,up=x=>pct-1.3*se>x,dn=x=>pct+1.3*se<x;
  out.rate={kg:S.day*7,pct,lo:(S.day-1.3*S.se)*7,hi:(S.day+1.3*S.se)*7};
  const lossAll=(S.end-W[0].weight)/W[0].weight*100;
  if(goal!=='perder'&&lossAll<=-5&&T-dayN(W[0].date)<=185&&dn(-.1)){out.k='medico';out.t='Has perdido peso sin buscarlo';out.why.push(`Son un ${n1(lossAll)} % desde tu primer peso, y tu objetivo no era ese.`);out.act={d:150};return step('Pide cita con tu médico para saber la causa. Mientras tanto, come tu plan completo.')}
  if(a.target&&(goal==='perder'&&S.end<=a.target||goal==='ganar'&&S.end>=a.target)){out.k='meta';out.t='Has llegado a tu peso objetivo';out.why.push('Ahora lo difícil y lo más útil es quedarte aquí.');out.act={goal:'mantener'};return step('Pasa a mantenerte: subiré o bajaré tus calorías hasta lo que gastas.')}
  // ¿Sigue el plan? 1 come de más, -1 come de menos, 0 encaja, null no se sabe.
  const dev=eat!=null&&L.length>=5?eat/k-1:null,way=dev==null?null:dev>.08?1:dev<-.08?-1:0;
  const follows=way===0&&!(favg<.5)||(way==null&&favg!=null&&fl.length>=2&&favg>=.75),breaks=favg!=null&&favg<.75;
  const manual=!!pl.manual,room=k-(pl.floor||0);
  const cyc=a.sex==='m'&&pl.age>=13&&pl.age<=55?'Si tienes la regla, compara con la misma semana del mes anterior: puedes retener uno o dos kilos de agua.':'';
  const lazy=train&&train.plan>=4&&train.done>0&&train.done/train.plan<.5;
  const add=x=>x&&out.why.push(x),adj=d=>{if(manual){add('Tus cantidades las has puesto tú o tu profesional: enséñale esta evolución antes de cambiarlas.');return}out.act={d}};
  const notFollow=()=>{
    if(C.length>=3&&fl.length>=3&&favg<=.5&&goal==='perder'&&a.pace!=='suave'){add('Llevas varias semanas sin poder seguirlo. Eso no es falta de voluntad: el plan te queda demasiado exigente.');out.act={pace:'suave'};return step(life||'Pasa a un ritmo más suave. Un plan fácil que cumples gana a uno perfecto que dejas.')}
    return step(life||(goal==='ganar'?tipFor('poca'):'Elige una sola comida al día y hazla como dice tu plan. La semana que viene, otra.'));
  };
  // Pérdida demasiado rápida
  if(goal==='perder'&&dn(-1)||goal!=='perder'&&goal!=='ganar'&&dn(-.6)){
    out.k='rapido';out.t='Estás bajando demasiado rápido';add('A este ritmo se pierde también músculo, y luego se recupera antes.');
    if(way===-1){add(eatTxt()+' Comes menos de lo que te toca.');return step('No hace falta comer menos que tu plan: llega a tus calorías y a tu proteína.')}
    if(H.includes('glp1'))add('Con tu medicación es frecuente: cuéntaselo a quien te la receta.');if(pct<-1.5)add('Si no sabes por qué, o te notas débil o mareado, ve al médico.');
    adj(150);return step('Sube la comida, sobre todo hidratos y proteína, y mantén la fuerza.');
  }
  if(goal==='perder'){
    if(dn(-.15)||(pct<=-.2&&pct>=-1&&se<.35)){
      out.k='bien';out.t='Vas bien: no cambies nada';add('Tu peso baja a un ritmo sano.');
      if(dLean!=null&&dLean<-1.5&&dLean/(dFat+dLean)>.4){out.k='musculo';out.t='Bajas, pero puede que pierdas músculo';out.why=[`De lo perdido, unos ${n1(dLean)} kg no son grasa. Una parte puede ser agua: repite la medición igual que la primera.`];return step(a.gymDays?.length?'Llega cada día a tu proteína y no bajes el peso que levantas.':'Añade dos días de fuerza a la semana y llega cada día a tu proteína.')}
      if(breaks)add('Y eso que alguna semana te ha costado: con lo que haces ya basta.');return step(life||'Sigue igual. Pésate dos veces por semana.');
    }
    if(up(-.23)){
      const rise=up(.15);out.k=rise?'sube':'parado';out.t=rise?'Tu peso está subiendo':'Tu peso no baja';
      if(leaner&&!rise){out.k='recomp';out.t='El peso no baja, pero tú sí mejoras';add(dWaist<=-2?`Tu cintura ha bajado ${n1(dWaist)} cm: pierdes grasa y mantienes o ganas músculo.`:`Has perdido unos ${n1(dFat)} kg de grasa: el músculo compensa en la báscula.`);return step('No cambies nada. Guíate por la cintura y la ropa, más que por el peso.')}
      if(last?.hard==='malo'){add('Has estado enfermo o lesionado: es normal, y no es momento de recortar.');return step(life)}
      if(way===1){add(eatTxt());add('Ahí está la causa: el plan no falla.');return notFollow()}
      if(breaks){add('Dices que te ha costado seguir el plan. Bajar más las calorías lo haría aún más difícil, así que no las toco.');return notFollow()}
      if(way===-1){add(eatTxt()+' Con eso deberías bajar.');add('Lo más probable es que falten cosas por apuntar: aceite, salsas, picoteo, bebidas.');return step('Durante cuatro días apunta todo, también lo que pruebas al cocinar, y pesa el aceite.')}
      if(follows&&adj0<=-100&&way==null){add('Ya bajé tus calorías una vez y el peso sigue igual. No quiero recortar más a ciegas.');return step('Apunta cuatro días completos, uno de fin de semana, con el aceite y las bebidas. Ahí veremos qué pasa.')}
      if(follows){add('Sigues el plan y el peso no responde: tu gasto real es menor de lo que calculé.');if(cyc)add(cyc);if(room<60){add('No bajo más tus calorías: comer menos de eso no sería sano.');return step('Suma 20 o 30 minutos caminando al día. Si en un mes sigue igual, pide una revisión médica.')}adj(-Math.min(100,Math.floor(room/10)*10));return step('Bajo un poco las calorías y lo volvemos a mirar en dos semanas.')}
      add('No sé si es el plan o que cuesta seguirlo, y no quiero hacerte comer menos sin motivo.');if(cyc)add(cyc);return step('Haz la revisión y apunta cuatro días completos. Con eso sabré qué tocar.');
    }
  }else if(goal==='ganar'){
    if(up(.5)){out.k='sube';out.t='Estás subiendo demasiado rápido';add('Por encima de este ritmo, casi todo lo que sobra es grasa.');if(way===1){add(eatTxt());return step('Vuelve a las cantidades de tu plan: no necesitas más para ganar músculo.')}adj(-100);return step('Bajo un poco las calorías y seguimos con la fuerza.')}
    if(up(.02)||(pct>=.08&&pct<=.5&&se<.3)){out.k='bien';out.t='Vas bien: no cambies nada';add('Tu peso sube despacio, que es como se gana músculo con poca grasa.');if(fatter)add('Parte de lo ganado es grasa. Si tu cintura sigue subiendo, afinaremos.');if(lazy)add(`Has marcado ${train.done} de ${train.plan} entrenos. Sin fuerza, lo que sube es grasa.`);return step(lazy?tipFor('ganas',1):life||'Intenta subir algo de peso o una repetición en cada entreno.')}
    if(dn(.08)){
      out.k='parado';out.t=dn(-.1)?'Tu peso está bajando':'Tu peso no sube';
      if(dMus!=null&&dMus>=.7){out.k='recomp';out.t='El peso no sube, pero ganas músculo';add(`Has ganado unos ${n1(dMus)} kg de músculo.`);return step('Sigue igual: vas mejor de lo que dice la báscula.')}
      if(last?.hard==='malo'){add('Has estado enfermo o lesionado: es normal.');return step(life)}
      if(way===-1){add(eatTxt()+' Te falta comida.');return step(life||tipFor('poca'))}
      if(breaks){add('Dices que te ha costado seguir el plan: antes de subirlo, vamos a hacerlo más fácil.');return notFollow()}
      if(follows&&adj0>=200&&way==null){add('Ya subí tus calorías dos veces y el peso sigue igual. Antes de subir más, quiero ver qué comes.');return step('Apunta cuatro días completos, uno de fin de semana. Es fácil creer que comemos más de lo que comemos.')}
      if(follows||way===1){add('Comes lo previsto y el peso no sube: gastas más de lo que calculé.');adj(100);return step('Subo un poco las calorías. Reparte el extra en hidratos.')}
      add('No sé si comes lo previsto, así que no cambio nada todavía.');return step('Haz la revisión y apunta cuatro días completos.');
    }
  }else{
    const g=goal==='recomp';
    if(up(.15)){
      out.k='sube';out.t='Tu peso está subiendo';
      if(leaner||(dMus!=null&&dMus>=.7&&!fatter)){out.k='recomp';out.t='Subes de peso, pero en la buena dirección';add(leaner?'Tu grasa o tu cintura bajan: lo que sube es músculo o agua.':`Has ganado unos ${n1(dMus)} kg de músculo.`);return step('No cambies nada.')}
      if(way===1){add(eatTxt());return notFollow()}if(breaks){add('Dices que te ha costado seguir el plan. No lo toco: vamos a hacerlo más fácil.');return notFollow()}
      if(follows&&adj0<=-100&&way==null){add('Ya bajé tus calorías una vez y sigue igual. No quiero recortar más a ciegas.');return step('Apunta cuatro días completos, uno de fin de semana, con el aceite y las bebidas. Ahí veremos qué pasa.')}
      if(follows){add('Comes lo previsto y aun así subes: gastas algo menos de lo que calculé.');add(cyc);if(room<60)return step('Suma 20 minutos caminando al día.');adj(-Math.min(100,Math.floor(room/10)*10));return step('Bajo un poco las calorías y lo miramos en dos semanas.')}
      add('No sé si es el plan o la comida de estos días.');add(cyc);return step('Haz la revisión y apunta cuatro días completos.');
    }
    if(dn(-.15)&&!(g&&pct>-.5)){
      out.k='baja';out.t='Tu peso está bajando';
      if(way===-1){add(eatTxt()+' Comes menos de lo que te toca.');return step(life||'Llega a tus calorías: comer de menos te quita fuerza y descanso.')}
      if(breaks){add('Dices que te ha costado seguir el plan.');return notFollow()}
      add('Gastas algo más de lo que calculé.');adj(100);return step('Subo un poco las calorías, sobre todo en hidratos.');
    }
    if(se<.3){out.k='bien';out.t=g&&leaner?'Vas muy bien: menos grasa con el mismo peso':'Vas bien: tu peso está estable';
      add(g?(leaner?(dWaist<=-2?`Tu cintura ha bajado ${n1(dWaist)} cm.`:`Has perdido unos ${n1(dFat)} kg de grasa.`):'Al perder grasa y ganar músculo a la vez, el peso casi no se mueve.'):goal==='rendir'?'Comes lo que gastas: así rindes y te recuperas.':'Comes más o menos lo que gastas.');
      if(fatter){out.k='grasa';out.t='Mismo peso, pero algo más de grasa';out.why=[dWaist>=3?`Tu cintura ha subido ${n1(dWaist)} cm.`:`Tienes unos ${n1(dFat)} kg más de grasa.`,'Suele pasar al entrenar menos fuerza o quedarse corto de proteína.'];return step(lazy?tipFor('ganas',1):'Llega a tu proteína y haz al menos dos días de fuerza.')}
      if(lazy&&g){add(`Has marcado ${train.done} de ${train.plan} entrenos. La fuerza es lo que más cambia tu cuerpo ahora.`);return step(tipFor('ganas',1))}
      return step(life||(g?'Mídete la cintura una vez al mes: es la que dirá si avanzas.':'Sigue igual.'));}
  }
  if(leaner&&goal!=='ganar'){out.k='recomp';out.t='El peso apenas cambia, pero tú sí mejoras';add(dWaist<=-2?`Tu cintura ha bajado ${n1(dWaist)} cm: pierdes grasa y mantienes o ganas músculo.`:`Has perdido unos ${n1(dFat)} kg de grasa: el músculo compensa en la báscula.`);return step('No cambies nada. Guíate por la cintura y la ropa, más que por el peso.')}
  out.k='dudoso';out.t='Todavía no está claro';add(`Tu peso cambia entre ${(out.rate.lo>0?'+':'−')+n1(out.rate.lo)} y ${(out.rate.hi>0?'+':'−')+n1(out.rate.hi)} kg por semana. Es un margen demasiado ancho para tocar tu plan.`);add(cyc);
  return step(life||'Pésate dos o tres veces por semana, siempre al levantarte. En una o dos semanas se verá.');
}
// Gasto real: lo que ha comido de media menos lo que explica el cambio de peso (7.700 kcal por kilo).
// meals: {fecha: {kcal, n}} de los días apuntados. Devuelve cuánto falta o el gasto medido.
// Se vuelve a medir como mucho cada cuatro semanas y si cambia de verdad.
const canFix=(R,fix)=>!!R?.ready&&!R.odd&&(!fix||(dayN(R.date)-dayN(fix.date)>=28&&Math.abs(R.k/fix.k-1)>.03));
function real(ms,meals,pl,today){
  const T=dayN(today),w=ms.filter(m=>m.weight&&T-dayN(m.date)<=42),first=w[0],last=w.at(-1);
  const inside=first?fullDays(meals,pl.bmr,first.date,today):[];
  const span=first?dayN(last.date)-dayN(first.date):0,out={span,days:inside.length,weights:new Set(w.map(m=>m.date)).size};
  out.ready=span>=21&&out.weights>=6&&out.days>=12&&out.days>=span*.5;const S=out.ready&&slope(w);
  if(!S){out.ready=false;return out}
  const eat=inside.reduce((s,[,v])=>s+v.kcal,0)/inside.length,tdee=eat-S.day*7700,k=tdee/pl.raw,e=S.se*7700/pl.raw;
  Object.assign(out,{eat:r(eat),slope:S.day*7,tdee:r(tdee,10),date:last.date});
  // Muy lejos de la fórmula casi siempre es comida sin apuntar: no se usa. Cuanto más ruido, menos se corrige.
  out.odd=k<.75||k>1.3;out.k=1+(k-1)*.0144/(.0144+e*e);return out;
}
// Lo fiable que es el plan con los datos que hay, y qué lo mejora más.
// next: el dato que más mejora el plan ahora mismo; go: paso del cuestionario donde se añade.
function trust(a,m,pl){
  const g=a.gaps||[],log='Pésate dos veces por semana y apunta lo que comes durante tres semanas: mediré tu gasto real.';
  const n=pl.real?4:a.have==='nada'?0:(m.bmr||(m.fat&&m.muscle))?3:pl.fat?2:1,k=Math.max(0,n-(n<4&&(g.includes('dia')||g.includes('dep'))?1:0));
  const o={n:k,t:['Orientativa','Básica','Buena','Alta','Muy alta'][k],d:log};
  if(pl.real)o.d='Sale de tus propios pesos y comidas. Sigue apuntando para mantenerla al día.';
  else if(a.have==='nada')o.d='Uso un peso aproximado. Pésate en una farmacia o en un gimnasio y añádelo en Progreso.';
  else if(g.includes('dia'))Object.assign(o,{d:'Lo que más ayuda ahora: dime cómo es tu día y cuánto caminas. Son dos toques.',go:'dia'});
  else if(g.includes('dep'))Object.assign(o,{d:'Lo que más ayuda ahora: di qué días y cuántos minutos haces deporte.',go:'dep'});
  else if(!pl.fat)o.d=`Con tu peso ya calculo calorías y proteína. Para afinar, mídete con una cinta la cintura y el cuello${a.sex==='m'?', y la cadera':''}, y añádelo en Progreso: sabré también tu grasa.`;
  else if(!week(a))Object.assign(o,{d:'Lo que más ayuda ahora: cuéntame tu semana de comida y te digo qué cambiar primero.',go:'comer'});
  return o;
}
// Deportes: intensidad en MET (suave, media, fuerte). Se resta el gasto en reposo.
const SPORT={correr:['Correr',7,9.5,11.5],andar:['Caminar',3.5,4.3,5],bici:['Bicicleta',5,7.5,10],nadar:['Natación',5.3,7,9.5],futbol:['Fútbol',6,7.5,10],padel:['Pádel o tenis',4.5,6,7.5],basket:['Baloncesto',5,6.5,8],hiit:['HIIT o CrossFit',6,8,10],yoga:['Yoga o pilates',2.5,3,4],triatlon:['Triatlón',6.5,8.5,11],remo:['Remo',5,7.5,10.5],balonmano:['Balonmano',6,8,11],rugby:['Rugby',6,8,10],voley:['Voleibol',3.5,5,7],lucha:['Artes marciales o boxeo',5,7.5,10],escalada:['Escalada',5,6.5,8],baile:['Baile',4,5.5,7.5],otro:['Otro deporte',4,6,8]};
const burn=(k,min,lv,kg)=>r(((SPORT[k]||SPORT.otro)[lv]-1)*kg*min/60,5);
// Mueve hidratos de los días tranquilos a los de más deporte sin cambiar la media semanal,
// y suma el deporte fuera de plan. s = sesión del día; extra = kcal estimadas sin recortar.
function dayTarget(pl,s,extra=0){
  const t={...pl.t}; if(pl.manual||!s)return {...t,shift:0,extra:0};
  const today=s.burn+s.done.reduce((x,q)=>x+pl.cnt*burn(q.k,q.min,q.lv,pl.w),0),down=pl.ex-Math.min(...pl.wb,today);
  const k=down>0?Math.max(0,Math.min(1,(t.kcal-pl.floor)/down,(t.c-50)*4/down)):1;
  const shift=r(k*(today-pl.ex),10),add=r(extra*pl.cnt,10);
  t.kcal+=shift+add;t.c=r(t.c+(shift+add)/4);return {...t,shift,extra:add};
}
return {FAMOF,FOODQ:foodq,mainq,extra,progress,canFix,HARD,tipFor,OFTEN,week,ZN,EX,real,trust,TYPES,facts,DAY,SLOTS,split,compare,body,norm,compose,SPORT,burn,dayTarget,plan,training,age,GOAL,DAYS};
})();
if(typeof module!=='undefined')module.exports=Calc;
