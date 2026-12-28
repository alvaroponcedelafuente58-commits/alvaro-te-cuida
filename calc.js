// Cálculos del plan: funciones puras, sin IA y sin acceso a la página.
const Calc=(()=>{
const DAYS=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const r=(n,s=1)=>Math.round(n/s)*s;
function age(birth,now=new Date()){
  const [y,m,d]=String(birth||'').split('-').map(Number); if(!y)return NaN;
  let a=now.getFullYear()-y; if(now.getMonth()+1<m||(now.getMonth()+1===m&&now.getDate()<d))a--; return a;
}
const GOAL={perder:'Perder grasa',recomp:'Perder grasa y ganar músculo a la vez',ganar:'Ganar músculo',mantener:'Mantenerme y comer mejor'};

// Grasa corporal con cinta métrica (método de la Marina de EE. UU.), en cm.
function tape(m,sex,height){
  const L=Math.log10; if(!m.waist||!m.neck||(sex==='m'&&!m.hip))return null;
  const x=sex==='h'?m.waist-m.neck:m.waist+m.hip-m.neck; if(x<=0)return null;
  const f=495/(sex==='h'?1.0324-.19077*L(x)+.15456*L(height):1.29579-.35004*L(x)+.221*L(height))-450;
  return f>=4&&f<=60?r(f*10)/10:null;
}
const COUNT=.7; // parte del gasto deportivo estimado que se cuenta: suele salir inflado
const OLD={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
// Los perfiles creados con el primer cuestionario solo tenían el número de días.
const norm=a=>({...a,gymDays:a.gymDays||OLD[a.days]||[],mins:+a.mins||60,sports:a.sports||[]});
const gymBurn=(a,w)=>COUNT*4*w*a.mins/60;
const sportBurn=(s,w)=>COUNT*burn(s.k,s.min,s.lv,w);
const weekBurn=(a,w)=>DAYS.map((_,d)=>(a.gymDays.includes(d)?gymBurn(a,w):0)+a.sports.filter(s=>s.days.includes(d)).reduce((x,s)=>x+sportBurn(s,w),0));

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
  const l=SLOTS.filter(s=>(meals?.length?meals:['des','com','cen']).includes(s[0])),K=l.reduce((x,s)=>x+s[2],0),P=l.reduce((x,s)=>x+s[3],0);
  return l.map(s=>({k:s[0],name:s[1],kcal:r(t.kcal*s[2]/K,10),p:r(t.p*s[3]/P)}));
}
// Compara lo que come ahora con lo que gasta y con el plan. Lo más importante, primero.
function compare(a,pl,now){
  const o=[],T=now.tot,t=pl.t,d=T.kcal-pl.tdee,low=d<-600,n=x=>Math.round(x).toLocaleString('es-ES',{useGrouping:'always'});
  if(low)o.push(`Lo que has contado suma ${n(T.kcal)} kcal, muy por debajo de lo que gastas. Si tu peso no está bajando rápido, faltan cosas: aceite, picoteo, bebidas o fines de semana. Apunta tres días completos en Hoy para verlo.`);
  const gap=t.p-T.p,main=split(a.meals,t).map(s=>({...s,now:now.meals[s.k]?.p||0})).sort((x,y)=>(y.p-y.now)-(x.p-x.now))[0];
  if(gap>15)o.push(`Te faltan unos ${n(gap)} g de proteína al día. Empieza por ${main.k==='des'?'el':'la'} ${main.name.toLowerCase()}: ahora tomas unos ${n(main.now)} g y convienen unos ${n(main.p)}.`);
  if(!low){
    o.push(Math.abs(d)<=200?'Comes más o menos lo que gastas: así tu peso tiende a mantenerse.':d>0?`Comes unas ${n(d)} kcal más de las que gastas: así tu peso tiende a subir.`:`Comes unas ${n(-d)} kcal menos de las que gastas: así tu peso tiende a bajar.`);
    const c=t.kcal-T.kcal;o.push(Math.abs(c)<=150?'Las calorías ya encajan con tu objetivo.':`Para tu objetivo toca ${c>0?'subir':'bajar'} unas ${n(Math.abs(c))} kcal al día.${Math.abs(c)>400?' Hazlo en dos o tres semanas, no de golpe.':''}`);
  }
  if(t.fib-T.fib>6)o.push(`Te faltan unos ${n(t.fib-T.fib)} g de fibra: más verdura, fruta, legumbre y pan integral.`);
  if(now.alc>=60)o.push(`El alcohol suma unas ${n(now.alc*7)} kcal a la semana.`);
  if(a.out>=4)o.push(`Comes fuera ${n(a.out)} veces por semana: ahí es donde más se escapan el aceite y las salsas.`);
  if(gap<=15)o.push('Vas bien de proteína.');
  return o;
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

// a = cuestionario, m = última medición
function plan(a,m,adj=0,now=new Date()){
  a=norm(a);
  const w=m.weight,hm=a.height/100,yrs=age(a.birth,now),bmi=w/(hm*hm),H=a.health||[];
  const taped=!m.fat&&tape(m,a.sex,a.height), fat=m.fat||taped||null, lean=fat?w*(1-fat/100):null;
  const block=[];
  if(yrs<18)block.push('las fórmulas de esta web son para adultos');
  if(H.includes('embarazo'))block.push('en el embarazo y la lactancia las necesidades cambian');
  if(H.includes('renal'))block.push('con un problema de riñón la cantidad de proteína la debe fijar tu médico');
  if(H.includes('tca'))block.push('contar calorías puede perjudicar a quien ha tenido un trastorno alimentario');
  if(bmi<17.5)block.push('tu peso está bastante por debajo de lo habitual para tu altura');
  const out={w,taped:!!taped,bmi,fat,lean,age:yrs,block,noCount:H.includes('tca'),warn:[]};
  let bmr,src;
  if(m.bmr){bmr=m.bmr;src='el dato de tu medición'}
  else if(lean){bmr=370+21.6*lean;src='tu masa sin grasa (fórmula de Katch-McArdle)'}
  else{bmr=10*w+6.25*a.height-5*yrs+(a.sex==='h'?5:-161);src='peso, altura, edad y sexo (fórmula de Mifflin-St Jeor)'}
  // Vida diaria (lo mayor entre trabajo y pasos) + deporte de la semana.
  const wb=weekBurn(a,w),ex=wb.reduce((x,y)=>x+y,0)/7;
  const lf=a.hours?life(a,bmr):null;
  let tdee=lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:bmr*Math.max({sentado:1.2,pie:1.35,fisico:1.5}[a.job]||1.2,[1.2,1.27,1.35,1.45][a.steps]||1.2)+ex;
  // Si ya contaba calorías, su propio historial corrige la fórmula.
  if(a.intake){const real=a.intake-(a.change||0)*7700/30;if(Math.abs(real/tdee-1)<=.3){tdee=(tdee+real)/2;out.own=true}else out.warn.push('Las calorías que dices comer no cuadran con tu peso y actividad, así que no las he usado. Es normal: casi todos apuntamos de menos.')}
  // Gasto medido con sus pesos y comidas reales: manda sobre la fórmula y sobre lo que recordaba.
  if(a.fix){tdee=(lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:tdee)*a.fix.k;out.own=out.real=true}
  if(lf)out.life=lf;out.raw=lf?bmr+lf.reduce((x,y)=>x+y.kcal,0)+ex:tdee;
  Object.assign(out,{wb,ex});
  Object.assign(out,{bmr:r(bmr),src,tdee:r(tdee,10)});
  const ref=Math.min(w,27*hm*hm); out.ref=ref;
  let goal=a.goal;
  if((goal==='perder'||goal==='recomp')&&bmi<18.5){goal='mantener';out.warn.push('Pediste perder grasa, pero tu peso ya es bajo para tu altura. El plan es de mantenimiento.')}
  if(H.includes('diabetes'))out.warn.push('Con diabetes, revisa estas cantidades y el ejercicio con tu médico, sobre todo si usas insulina o pastillas que bajan el azúcar.');
  if(H.includes('corazon'))out.warn.push('Con un problema de corazón o tensión, pide el visto bueno de tu médico antes de empezar la rutina.');
  if(H.includes('otra'))out.warn.push('Enseña este plan a tu médico por si tu enfermedad o medicación pide otra cosa.');
  out.goal=goal;
  if(a.manual&&!out.noCount){out.manual=true;out.t={...a.manual,fib:r(a.manual.kcal*14/1000)};return out}
  if(block.length)return out;
  let pace=a.pace||'normal';
  if(goal==='perder'&&pace==='rapido'&&(a.sleep==='0'||bmi<25)){pace='normal';out.warn.push(a.sleep==='0'?'Duermes poco, así que he puesto un ritmo normal en vez de rápido: con poco sueño se pierde más músculo.':'Con tu peso actual, un ritmo rápido te haría perder músculo. He puesto uno normal.')}
  if(a.sleep==='0')out.warn.push('Dormir menos de seis horas frena la recuperación. He quitado una serie por ejercicio.');
  let floor=Math.max(a.sex==='h'?1500:1200,Math.min(bmr,tdee));
  if(lean&&fat<(a.sex==='h'?15:24))floor=Math.max(floor,25*lean+ex);
  out.floor=floor;
  const kcal=r(Math.max(floor,tdee*({perder:{suave:.88,normal:.82,rapido:.77}[pace],recomp:.95,ganar:1.08,mantener:1}[goal])+adj),10);
  const p=r(ref*({perder:2,recomp:2,ganar:1.8,mantener:1.6}[goal])*(a.diet==='vegana'?1.1:1));
  const f=r(Math.max(kcal*.28/9,ref*.6)), c=Math.max(0,r((kcal-p*4-f*9)/4));
  if(!wb.some(x=>!x))out.warn.push('Haces deporte los siete días. Deja al menos uno libre para recuperar.');
  const togo=a.target?a.target-w:0,perWk=(kcal-tdee)*7/7700;
  if(togo*perWk>0&&(goal==='perder'||goal==='ganar'))out.weeks=Math.ceil(togo/perWk);
  out.t={kcal,p,c,f,fib:r(kcal*14/1000)}; out.water=r(ref*.033*10)/10;
  return out;
}

const EX={
 sq:{g:'Prensa de piernas',c:'Sentadilla',rodilla:'Puente de glúteo',espalda:'Sentarse y levantarse de una silla'},
 hi:{g:'Peso muerto rumano con mancuernas',c:'Puente de glúteo a una pierna',espalda:'Puente de glúteo'},
 lu:{g:'Zancadas con mancuernas',c:'Zancadas hacia atrás',rodilla:'Elevación lateral de pierna tumbado'},
 cu:{g:'Curl femoral en máquina',c:'Curl femoral deslizando los talones'},
 ca:{g:'Elevación de talones en máquina',c:'Elevación de talones de pie'},
 pu:{g:'Press de pecho en máquina',c:'Flexiones (manos en alto si te cuestan)',hombro:'Flexiones contra la pared'},
 ro:{g:'Remo sentado en polea',c:'Remo con mochila o banda',espalda:'Remo con el pecho apoyado o con banda'},
 vp:{g:'Press de hombro con mancuernas',c:'Press de hombro con botellas o banda',hombro:'Rotación externa con banda'},
 vl:{g:'Jalón al pecho',c:'Jalón con banda',hombro:'Remo con banda, codos pegados'},
 bi:{g:'Curl de bíceps',c:'Curl de bíceps con botellas o banda'},
 tr:{g:'Tríceps en polea',c:'Extensión de tríceps con banda',hombro:'Tríceps en polea o banda, codos pegados'},
 co:{g:'Plancha',c:'Plancha',hombro:'Bicho muerto (tumbado boca arriba)'}
};
const T={A:['Cuerpo entero A','sq pu ro hi co'],B:['Cuerpo entero B','lu vp vl cu co'],U:['Tren superior','pu ro vp vl bi tr'],L:['Tren inferior','sq hi lu cu ca co'],E:['Empuje','pu vp tr co'],J:['Tirón','ro vl bi co']};
const SEQ=[[],['A'],['A','B'],['A','B','A'],['U','L','U','L'],['U','L','A','U','L'],['E','J','L','E','J','L']];
function training(a,pl){
  if(pl.block.length)return null;
  a=norm(a);
  const mine=a.routine||{};
  const k=a.place==='gym'?'g':'c',inj=a.injury||[],lv=['suave','media','fuerte'];
  const sets=Math.max(2,({nuevo:2,medio:3,alto:4}[a.level]||2)+(a.mins>=75?1:0)-(a.sleep==='0'?1:0)),max=a.mins<=30?4:a.mins<=45?5:9;
  const reps=pl.goal==='ganar'||pl.goal==='recomp'?'8-12':'10-15';
  const week=DAYS.map((name,i)=>({i,name,sports:a.sports.filter(s=>s.days.includes(i))}));
  [...a.gymDays].sort((x,y)=>(x||7)-(y||7)).slice(0,6).forEach((d,n,l)=>{
    const [title,list]=T[SEQ[l.length][n]],ex=list.split(' ').map(x=>{const e=EX[x],bad=inj.find(j=>e[j]);return bad?e[bad]:e[k]});
    Object.assign(week[d],{strength:true,gym:title,burn:gymBurn(a,pl.w),items:mine[title]||[...new Set(ex)].slice(0,max).map(n=>({n,sets,reps:/Plancha/.test(n)?'20-40':reps,sec:/Plancha/.test(n)}))});
  });
  const free=week.filter(d=>!d.strength&&!d.sports.length),off=free.find(d=>!d.i)||free[free.length-1];
  for(const d of week)d.idle=d===off?['Descanso','Paseo suave si te apetece']:['Descanso activo','Caminar a buen ritmo, 30 min'];
  return week.map(d=>compose(d,d,[]));
}
// Junta la sesión de pesas (la prevista u otra elegida) con los deportes fijos de ese día.
function compose(d,g,skip){
  const sp=d.sports.filter(s=>!skip.includes(s.k)),names=sp.map(s=>SPORT[s.k][0]),st=!!g?.strength;
  const o={...d,strength:st,gym:st?g.gym:null,items:st?g.items:[],burn:st?g.burn:0,done:sp};
  o.title=[st&&g.gym,...names].filter(Boolean).join(' + ')||d.idle[0];
  o.ex=[...o.items.map(e=>`${e.n}: ${e.sets} series de ${e.reps}${e.sec?' segundos':''}`),...sp.map(s=>`${SPORT[s.k][0]}: ${s.min} min, intensidad ${['suave','media','fuerte'][s.lv-1]}`)];
  if(!o.ex.length)o.ex=[d.idle[1]];
  return o;
}
// Propone subir o bajar calorías según el ritmo real de cambio de peso.
function trend(ms,goal){
  if(ms.length<2)return null;
  const last=ms[ms.length-1],t=d=>{const [y,m,x]=d.split('-').map(Number);return Date.UTC(y,m-1,x)/864e5};
  const prev=[...ms].reverse().find(x=>t(last.date)-t(x.date)>=14); if(!prev)return null;
  const wk=(t(last.date)-t(prev.date))/7, pct=(last.weight-prev.weight)/prev.weight*100/wk;
  let d=0,why='Vas a un ritmo adecuado para tu objetivo.';
  if(goal==='perder'){if(pct>-.2){d=-100;why='El peso casi no baja.'}else if(pct<-1){d=150;why='Estás bajando demasiado rápido.'}}
  else if(goal==='ganar'){if(pct<.1){d=100;why='El peso casi no sube.'}else if(pct>.5){d=-100;why='Estás subiendo demasiado rápido.'}}
  else if(Math.abs(pct)>.4){d=pct>0?-100:100;why=pct>0?'El peso está subiendo.':'El peso está bajando.'}
  return {pct,d,why,date:last.date};
}
// Gasto real: lo que ha comido de media menos lo que explica el cambio de peso (7.700 kcal por kilo).
// meals: {fecha: {kcal, n}} de los días apuntados. Devuelve cuánto falta o el gasto medido.
function real(ms,meals,pl,today){
  const t=d=>{const [y,m,x]=d.split('-').map(Number);return Date.UTC(y,m-1,x)/864e5},T=t(today);
  const w=ms.filter(m=>m.weight&&T-t(m.date)<=35),first=w[0],last=w[w.length-1];
  const inside=Object.entries(meals).filter(([d,x])=>first&&d>=first.date&&d<today&&x.n>=2&&x.kcal>=pl.bmr*.6);
  const span=first?t(last.date)-t(first.date):0,out={span,days:inside.length,weights:new Set(w.map(m=>m.date)).size};
  out.ready=span>=14&&out.weights>=4&&out.days>=10&&out.days>=span*.6;
  if(!out.ready)return out;
  // Recta de tendencia: el peso baila de un día a otro.
  const x=w.map(m=>t(m.date)),y=w.map(m=>m.weight),mx=x.reduce((a,b)=>a+b)/x.length,my=y.reduce((a,b)=>a+b)/y.length;
  const slope=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/x.reduce((s,v)=>s+(v-mx)**2,0);
  const eat=inside.reduce((s,[,v])=>s+v.kcal,0)/inside.length,tdee=eat-slope*7700,k=tdee/pl.raw;
  Object.assign(out,{eat:r(eat),slope:slope*7,tdee:r(tdee,10),date:last.date});
  // Muy lejos de la fórmula casi siempre es comida sin apuntar: no se usa.
  out.odd=k<.75||k>1.3;out.k=(1+2*k)/3;return out;
}
// Lo fiable que es el plan con los datos que hay, y qué lo mejora más.
function trust(a,m,pl){
  if(pl.real)return {n:4,t:'Muy alta',d:'Sale de tus propios pesos y comidas. Sigue apuntando para mantenerla al día.'};
  const next='Pésate dos veces por semana y apunta lo que comes durante dos o tres semanas: mediré tu gasto real.';
  if(m.bmr||(m.fat&&m.muscle))return {n:3,t:'Alta',d:next};
  if(pl.fat)return {n:2,t:'Buena',d:next};
  if(a.have==='nada')return {n:0,t:'Orientativa',d:'Usa un peso aproximado. Pésate en una farmacia o en un gimnasio y añádelo en Progreso.'};
  return {n:1,t:'Básica',d:'Mídete la cintura y el cuello (y la cadera si eres mujer) con una cinta y añádelo en Progreso: calcularé también tu grasa.'};
}
// Deportes: intensidad en MET (suave, media, fuerte). Se resta el gasto en reposo.
const SPORT={correr:['Correr',7,9.5,11.5],andar:['Caminar',3.5,4.3,5],bici:['Bicicleta',5,7.5,10],nadar:['Natación',5.3,7,9.5],futbol:['Fútbol',6,7.5,10],padel:['Pádel o tenis',4.5,6,7.5],basket:['Baloncesto',5,6.5,8],hiit:['HIIT o CrossFit',6,8,10],yoga:['Yoga o pilates',2.5,3,4],otro:['Otro deporte',4,6,8]};
const burn=(k,min,lv,kg)=>r(((SPORT[k]||SPORT.otro)[lv]-1)*kg*min/60,5);
// Mueve hidratos de los días tranquilos a los de más deporte sin cambiar la media semanal,
// y suma el deporte fuera de plan. s = sesión del día; extra = kcal estimadas sin recortar.
function dayTarget(pl,s,extra=0){
  const t={...pl.t}; if(pl.manual||!s)return {...t,shift:0,extra:0};
  const today=s.burn+s.done.reduce((x,q)=>x+sportBurn(q,pl.w),0),down=pl.ex-Math.min(...pl.wb,today);
  const k=down>0?Math.max(0,Math.min(1,(t.kcal-pl.floor)/down,(t.c-50)*4/down)):1;
  const shift=r(k*(today-pl.ex),10),add=r(extra*COUNT,10);
  t.kcal+=shift+add;t.c=r(t.c+(shift+add)/4);return {...t,shift,extra:add};
}
return {EX,real,trust,TYPES,facts,DAY,SLOTS,split,compare,body,norm,compose,SPORT,burn,dayTarget,plan,training,trend,age,GOAL,DAYS};
})();
if(typeof module!=='undefined')module.exports=Calc;
