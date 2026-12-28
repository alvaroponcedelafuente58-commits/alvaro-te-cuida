{
const F=window.Foods,S=window.Suggest,G=window.Guide,NAME='Álvaro te cuida';
const $=s=>document.querySelector(s), app=$('#app');
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:null};
const fmt=(n,d=0)=>(+n).toLocaleString('es-ES',{maximumFractionDigits:d,useGrouping:'always'});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date()), shift=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const KEYS=['kcal','p','c','f','fib'];
const sum=l=>Object.fromEntries(KEYS.map(k=>[k,l.reduce((a,x)=>a+(+x[k]||0),0)]));

// ---- estado ----
let ui={view:'hoy',date:null,text:'',draft:null,step:0,sp:{k:'correr',min:'',lv:'2'},meal:null,meas:null};
let db=null,root='',ready=false,problem='',busy='',error='';
let profiles=[],pid=null,data={meals:[],measures:[],train:[],checks:[]},loaded=false,unsubs=[],dirty=false,undo=null;
try{pid=localStorage.getItem('pid')}catch{}
const me=()=>profiles.find(p=>p.id===pid);
const curDate=()=>ui.date||today();

// ---- guardado: base de datos privada de cada cuenta, o memoria si no hay ----
const col=k=>k==='profiles'?root:`${root}/${pid}/${k}`;
async function put(k,o){
  const {id,...body}=o;
  if(db){try{await db.collection(col(k)).doc(id).set(body);return true}catch(e){fail(e);return false}}
  const l=k==='profiles'?profiles:data[k],i=l.findIndex(x=>x.id===id); i<0?l.push(o):l[i]=o; sortAll();return true;
}
async function del(k,id){
  if(db){try{await db.collection(col(k)).doc(id).delete();return true}catch(e){fail(e);return false}}
  const l=k==='profiles'?profiles:data[k],i=l.findIndex(x=>x.id===id);if(i>=0)l.splice(i,1);return true;
}
function fail(e){error=e?.code==='quota_exceeded'?'No queda espacio para guardar. Borra comidas antiguas.':F?'No se ha podido guardar. Comprueba que el móvil tiene espacio y que no estás en modo privado.':'No se ha podido guardar. Si te han invitado a esta página, pide permiso de edición a quien la creó.';render()}
const sortAll=()=>{data.meals.sort((a,b)=>a.at-b.at);data.measures.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.at-b.at);data.checks.sort((a,b)=>a.at-b.at)};
const rows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
function open(){
  unsubs.forEach(f=>f());unsubs=[];data={meals:[],measures:[],train:[],checks:[]};loaded=!db;
  if(!db||!pid)return;
  const got=new Set(),from=shift(today(),-60);
  const q={meals:db.collection(col('meals')).where('date','>=',from),measures:db.collection(col('measures')),train:db.collection(col('train')).where('date','>=',from),checks:db.collection(col('checks'))};
  for(const k in q)unsubs.push(q[k].onSnapshot(s=>{data[k]=rows(s);sortAll();if(!s.metadata.fromCache||s.size)got.add(k);if(got.has('measures')){loaded=true}soft()},()=>{problem='No se pueden leer tus datos ahora. Vuelve a abrir la página.';loaded=true;soft()}));
}
function pick(id){pid=id;try{localStorage.setItem('pid',id)}catch{}ui.date=null;ui.meal=ui.meas=ui.rt=ui.shot=null;ui.ai=false;open()}

async function boot(prev){
  if(prev?.ui)ui={...ui,...prev.ui};
  route();
  const use=n=>window.Store?.use?window.Store.use(n).catch(()=>null):Promise.resolve(null);
  const slow=setTimeout(()=>{if(!ready){problem='Tus datos están tardando en llegar. Comprueba tu conexión.';render()}},10000);
  const [d,u]=await Promise.all([use('db'),use('user')]), id=await u?.id?.();
  if(!d||!id){clearTimeout(slow);problem='Ahora mismo no se puede guardar: lo que apuntes se perderá al cerrar.';ready=loaded=true;render();return}
  db=d;root='data/users/'+id;
  db.collection(root).onSnapshot(s=>{
    profiles=rows(s).filter(p=>p.a).sort((a,b)=>a.created-b.created);
    if(s.metadata.fromCache&&s.empty)return;
    clearTimeout(slow);problem='';ready=true;
    if(profiles.length&&!me())pick(profiles[0].id);else if(pid&&!unsubs.length&&me())open();
    soft();
  },()=>{clearTimeout(slow);problem='No se pueden leer tus datos ahora. Vuelve a abrir la página.';ready=true;render()});
}
// No redibujar mientras alguien escribe.
const typing=()=>app.contains(document.activeElement)&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
function soft(){typing()?dirty=true:render()}
app.addEventListener('focusout',()=>setTimeout(()=>{if(dirty&&!typing())render()},350));

// ---- IA ----
async function shrink(file){
  try{const b=await createImageBitmap(file),k=Math.min(1,1400/Math.max(b.width,b.height)),c=document.createElement('canvas');
    c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);
    return await new Promise(r=>c.toBlob(x=>r(x||file),'image/jpeg',.85))}catch{return file}
}
const clean=x=>{const g=Math.max(0,Math.min(5000,num(x.g)||0)),o={name:String(x.name||'Alimento').slice(0,80),g:Math.round(g)};for(const k of KEYS)o[k]=Math.round(Math.max(0,Math.min(6000,num(x[k])||0))*10)/10;return o};
function readMeal(){
  const text=ui.text.trim();if(!text)return;error='';
  const v=F.parse(text,me().a),items=v.items.slice(0,30).map(clean);
  if(!items.length)error='No conozco esa comida. Prueba con otro nombre, usa el buscador o apúntala a mano.';
  else ui.meal={id:uid(),name:text.slice(0,120),items,note:v.note.slice(0,240)};
  render();if(ui.meal)$('#meal')?.scrollIntoView({block:'start'});
}
const MF=[['weight','Peso (kg)',25,350],['fat','Grasa corporal (%)',3,70],['muscle','Músculo esquelético (kg)',5,90],['bmr','Metabolismo basal (kcal)',700,4000],['visceral','Grasa visceral (nivel)',1,60],['waist','Cintura (cm)',40,220],['neck','Cuello (cm)',20,70],['hip','Cadera, si eres mujer (cm)',50,220],['armR','Brazo derecho (kg)',.5,12],['armL','Brazo izquierdo (kg)',.5,12],['legR','Pierna derecha (kg)',2,25],['legL','Pierna izquierda (kg)',2,25]];
// ---- piezas ----
const inp=(o,k,label,x='')=>`<label>${label}<input id="f-${k}" data-f="${k}" value="${h(ui[o][k]??'')}" ${x||'inputmode="decimal" autocomplete="off"'}></label>`;
const line1=(o,k,label,u='')=>`<label class="fr"><span>${label}</span><input id="f-${k}" data-f="${k}" value="${h(ui[o][k]??'')}" inputmode="decimal" autocomplete="off"><i>${u}</i></label>`;
const unit=l=>{const m=l.match(/^(.*) \(([^()]*)\)$/);return m?[m[1],m[2]]:[l,'']};
const opts=(k,legend,list,multi)=>`<fieldset class="opts"><legend>${legend}</legend>${list.map(([v,t])=>`<label><input type="${multi?'checkbox':'radio'}" name="${k}" id="o-${k}-${v}" data-o="${k}" value="${v}" ${multi?((ui.draft[k]||[]).includes(v)?'checked':''):(String(ui.draft[k])===v?'checked':'')}>${t}</label>`).join('')}</fieldset>`;
const WD=[['1','Lun'],['2','Mar'],['3','Mié'],['4','Jue'],['5','Vie'],['6','Sáb'],['0','Dom']];
const days=(attr,id,legend,on)=>`<fieldset class="opts"><legend>${legend}</legend><div class="wd">${WD.map(([v,t])=>`<label><input type="checkbox" id="${id}-${v}" ${attr} value="${v}" ${on.map(String).includes(v)?'checked':''}>${t}</label>`).join('')}</div></fieldset>`;
const HAVE=[['inbody','Una hoja del InBody'],['smart','Una báscula que mide la grasa'],['tape','Báscula normal y cinta métrica'],['scale','Solo una báscula normal'],['nada','Nada ahora mismo']];
const SHOW={inbody:['weight','fat','muscle','bmr','visceral'],smart:['weight','fat','muscle','visceral'],tape:['weight','waist','neck','hip'],scale:['weight'],nada:['weight']};
const tapeGuide=`${G.tape}<ul class="sm" style="margin:0;padding-left:20px"><li>Por la mañana, antes de desayunar, sobre la piel y siempre igual.</li><li>La cinta horizontal, tocando la piel pero sin apretarla.</li><li>Suelta el aire con normalidad y no metas tripa.</li><li>Mide dos veces. Si no coincide, repite y apunta la media.</li></ul>`;
const haveForm=d=>{const v=d.have,L=SHOW[v];return opts('have','¿Qué tienes para medirte?',HAVE)+(L?`<div class="stack" style="margin-top:22px">${v==='inbody'?'<p class="sm">De toda la hoja solo hacen falta estos cinco números. El metabolismo basal suele estar abajo a la derecha, como «Tasa metabólica basal».</p>':''}${v==='tape'?`<div class="note stack">${tapeGuide}</div>`:''}<div>${MF.filter(m=>L.includes(m[0])).map(([k,l])=>line1('draft',k,...unit(k==='weight'&&v==='nada'?'El último peso que recuerdes (kg)':l))).join('')}</div>${v==='nada'?'<p class="sm">Tu plan será orientativo hasta que te peses. Puedes hacerlo en una farmacia o en un gimnasio.</p>':v==='scale'?'<p class="sm">Con el peso basta para calcular calorías y proteína. Si consigues una cinta métrica, elige la opción de arriba y afino más.</p>':v==='inbody'||v==='smart'?'<p class="sm">Solo el peso es obligatorio. Lo que no aparezca, déjalo vacío.</p>':''}</div>`:'')};
const measGrid=o=>`<div>${MF.slice(0,5).map(([k,l])=>line1(o,k,...unit(l))).join('')}</div><details ${ui[o].waist?'open':''}><summary>No tengo el dato de grasa: medirme con una cinta</summary><p class="sm" style="margin-bottom:10px">Con estas medidas calculo una grasa corporal aproximada.</p><div>${MF.slice(5,8).map(([k,l])=>line1(o,k,...unit(l))).join('')}</div></details><details ${ui[o].armR||ui[o].legR?'open':''}><summary>Músculo de cada brazo y pierna (opcional)</summary><p class="sm" style="margin-bottom:10px">Sale en la hoja del InBody. Solo sirve para ver si un lado está más flojo, por ejemplo tras una lesión.</p><div>${MF.slice(8).map(([k,l])=>line1(o,k,...unit(l))).join('')}</div></details>`;
const msg=()=>`${busy?`<p role="status"><b>${h(busy)}</b></p>`:''}${error?`<p class="err" role="alert">${h(error)}</p>`:''}`;
const lastM=()=>{const l=data.measures,w=l.filter(m=>m.weight).at(-1);if(!w)return null;const t=l.filter(m=>m.waist).at(-1);
  return t&&t.date>=w.date?{...w,waist:t.waist,neck:t.neck||w.neck||l.filter(m=>m.neck).at(-1)?.neck,hip:t.hip||w.hip||l.filter(m=>m.hip).at(-1)?.hip}:w};
const planOf=()=>{const m=lastM(),p=me();return m&&p?Calc.plan(p.a,m,p.adj||0):null};

// Pista de atletismo: cada calle es un objetivo y se corre en sentido contrario a las agujas.
function track(t,s){
  const left=t.kcal-s.kcal,over=left<0;
  const lane=(k,col,i)=>{const d=16+i*18,R=150-d,q=Math.min(100,s[k]/(t[k]||1)*100),p=`M200 ${300-d}H250A${R} ${R} 0 0 0 250 ${d}H150A${R} ${R} 0 0 0 150 ${300-d}Z`;
    return `<path d="${p}" stroke="rgb(23 21 15/.1)"/>${q?`<path class="run" d="${p}" stroke="${col}" pathLength="100" stroke-dasharray="${q} 200" stroke-linecap="${q<100?'round':'butt'}"/>`:''}`};
  return `<svg viewBox="0 0 400 300" role="img" aria-label="${over?'Por encima':'Te faltan'} ${fmt(Math.abs(left))} kilocalorías"><rect width="400" height="300" rx="150" fill="var(--deep)"/><g fill="none" stroke-width="14">${lane('kcal','var(--ink)',0)+lane('p','var(--p)',1)+lane('c','var(--c)',2)+lane('f','var(--f)',3)}</g><path d="M200 221v74" stroke="var(--ink)" stroke-width="3"/>
<g text-anchor="middle" fill="var(--ink)" font-family="Barlow,sans-serif"><text x="200" y="112" font-size="17">${over?'Por encima':'Te faltan'}</text><text x="200" y="169" font-size="68" font-weight="800" font-style="italic" font-family="'Barlow Condensed',sans-serif">${fmt(Math.abs(left))}</text><text x="200" y="194" font-size="17">kcal</text></g></svg>`;
}
const macro=(n,k,t,s)=>{const d=Math.round(t[k])-Math.round(s[k]);return `<div class="mac"><div class="row sb"><span><i class="dot" style="background:var(--${k==='fib'?'mut':k})"></i>${n}</span><b>${d>0?`faltan ${fmt(d)} g`:d?`${fmt(-d)} g de más`:'completo'}</b></div><div class="bar"><i style="width:${Math.min(100,s[k]/(t[k]||1)*100)}%;background:var(--${k==='fib'?'mut':k})"></i></div><span class="sm">${fmt(s[k])} de ${fmt(t[k])} g</span></div>`};
// ---- entreno del día ----
let pend=null,chain=Promise.resolve();
const trainDoc=d=>pend?.id===d?pend:data.train.find(x=>x.date===d);
const isDone=d=>{const x=trainDoc(d);return !!x&&(x.done??true)};
async function saveTrain(d,patch){
  const cur=trainDoc(d),mine=pend={...cur,done:cur?cur.done??true:false,...patch,id:d,date:d,at:Date.now()};
  const run=chain.then(()=>put('train',mine));chain=run.catch(()=>{});
  const ok=await run;if(pend===mine)pend=null;soft();return ok;
}
function session(pl,d){const wk=Calc.training(me().a,pl);if(!wk)return null;const s=trainDoc(d)?.session;const w=wk[day(d).getDay()];return Calc.compose(w,s==='rest'?null:wk.find(x=>x.strength&&x.gym===s)||w,trainDoc(d)?.skip||[])}
const target=(pl,d)=>{const s=session(pl,d);return s?Calc.dayTarget(pl,s,(trainDoc(d)?.sports||[]).reduce((a,x)=>a+(+x.kcal||0),0)):pl.t};
const past=(n,d)=>data.train.filter(x=>x.date<d&&x.logs?.[n]?.some(s=>s.reps)).sort((a,b)=>a.date<b.date?1:-1)[0]?.logs[n].filter(s=>s.reps);
const dayName=d=>{const t=d===today()?'Hoy':d===shift(today(),-1)?'Ayer':day(d).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});return t[0].toUpperCase()+t.slice(1)};
const dayNav=d=>`<div class="row"><button data-a="prev" aria-label="Día anterior">←</button><button data-a="next" aria-label="Día siguiente" ${d>=today()?'disabled':''}>→</button></div>`;
const sportForm=(d,manual)=>`<h2>Otro deporte</h2><p>Correr, pádel, fútbol… Apunta aquí solo lo que hagas fuera de tu semana fija${manual?'':' y te sumo hidratos para compensarlo'}.</p>
 <form id="sport" class="stack"><div class="grid"><label>Deporte<select id="sp-k" data-sp="k">${Object.entries(Calc.SPORT).map(([k,v])=>`<option value="${k}" ${ui.sp.k===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><label>Minutos<input id="sp-min" data-sp="min" inputmode="numeric" autocomplete="off" value="${h(ui.sp.min)}"></label><label>Intensidad<select id="sp-lv" data-sp="lv">${['Suave','Media','Fuerte'].map((n,i)=>`<option value="${i+1}" ${+ui.sp.lv===i+1?'selected':''}>${n}</option>`).join('')}</select></label></div>${ui.rt?'':msg()}<button class="pri">Añadir deporte</button></form>
 <ul class="list">${(trainDoc(d)?.sports||[]).map((s,i)=>`<li class="row sb"><span><b>${h((Calc.SPORT[s.k]||Calc.SPORT.otro)[0])}</b>, ${fmt(s.min)} min, unas ${fmt(s.kcal)} kcal</span><button class="txt" data-a="rmsport" data-n="${i}">Borrar</button></li>`).join('')}</ul>`;
function vTrain(pl){
  if(!pl.t)return blocked(pl);
  const d=curDate(),wk=Calc.training(me().a,pl),s=session(pl,d),x=trainDoc(d);
  if(!s)return '<section class="w stack"><h2>Entreno</h2><p>Consulta con tu profesional qué ejercicio te conviene.</p></section>';
  const mon=shift(d,-((day(d).getDay()+6)%7)),names=[...new Set(wk.filter(q=>q.strength).map(q=>q.gym))];
  return `<section class="field"><div class="w stack"><div class="row sb"><p>${h(dayName(d))}</p>${dayNav(d)}</div><h1>${h(s.title)}</h1>
   <div class="days">${[...'LMXJVSD'].map((n,i)=>{const q=shift(mon,i),ok=isDone(q);return `<span class="${ok?'ok':(w=>w.strength||w.done.length)(session(pl,q))?'s':''}" aria-label="${n}${ok?', hecho':''}">${n}</span>`}).join('')}</div>
   <p class="sm">Blanco: toca entrenar. Negro: hecho.</p></div></section>
  <section class="w two"><div class="stack">${names.length?`<label>Pesas de este día<select id="sess">${names.map(n=>`<option ${s.gym===n?'selected':''}>${h(n)}</option>`).join('')}<option value="rest" ${s.strength?'':'selected'}>Sin pesas</option></select></label>`:''}
   ${s.sports.length?`<ul class="list">${s.sports.map(q=>{const no=!s.done.includes(q);const w=s.how?.[q.k];return `<li><div class="row sb"><span><b>${h(Calc.SPORT[q.k][0])}</b>, ${fmt(q.min)} min${w&&w.title!==Calc.SPORT[q.k][0]?`<br>${h(w.title)}`:''}</span><button data-a="skip" data-k="${h(q.k)}">${no?'Sí lo hice':'No lo hice'}</button></div>${no?'<p class="sm mut">No cuenta hoy.</p>':w?`${w.care?`<p class="err" style="margin-top:8px">${h(w.care)}</p>`:''}<ul class="sm" style="margin:8px 0 0;padding-left:20px">${w.steps.map(z=>`<li>${h(z)}</li>`).join('')}</ul>`:''}</li>`}).join('')}</ul>`:''}
   ${me().a.hurt==='operado'&&me().a.injury?.length?'<p class="note"><b>Operación o prótesis:</b> no empieces nada de esta página, tampoco nadar, sin el alta de tu cirujano o fisio.</p>':''}
   ${pl.hold||pl.stop?.length?`<p class="note"><b>En pausa por tu lesión:</b> ${h([pl.hold&&'las pesas',...(pl.stop||[]).map(k=>Calc.SPORT[k][0].toLowerCase())].filter(Boolean).join(', '))}. Lo principal ahora es lo que te mande tu fisio. Cuando te den el alta, cambia tu respuesta en Plan.</p>`:''}
   ${s.strength&&s.eve?'<p class="note">Hoy no toca pierna pesada: compites, lo hiciste ayer, o mañana tienes un día fuerte.</p>':''}${s.strength&&ui.rt?vRoutine():s.strength?`<div class="row sb"><p>Apunta peso y repeticiones. Se guarda solo.</p><div class="row"><button data-a="rest">Descansar 90 s</button><button data-a="rt">Cambiar ejercicios</button></div></div><div>${s.items.map((e,n)=>{const l=past(e.n,d),top=+String(e.reps).split('-').at(-1),up=l&&l.length>=e.sets&&l.every(q=>q.reps>=top),cur=x?.logs?.[e.n]||[];
    return `<div class="ex" data-ex="${h(e.n)}"><h3>${h(e.n)}</h3><p class="sm">${e.sets} series de ${e.reps} ${e.sec?'segundos':'repeticiones'}</p>${G.how(e.n)?`<details><summary>Cómo se hace</summary><p class="sm">${G.how(e.n)}</p></details>`:''}${l?`<p class="sm mut">Última vez: ${l.map(q=>(q.kg?fmt(q.kg,1)+' kg × ':'')+q.reps).join(', ')}</p>`:''}${up?`<p class="err">${l[0].kg?'Hoy sube un poco el peso.':'Hoy prueba una versión más difícil.'}</p>`:''}
    <div class="sets">${[...Array(e.sets)].map((_,i)=>`<div class="set"><b>${i+1}</b><input data-set id="s-${n}-${i}-k" inputmode="decimal" autocomplete="off" placeholder="${l?.[i]?.kg??'kg'}" aria-label="${h(e.n)}, serie ${i+1}, kilos" value="${h(cur[i]?.kg??'')}"><input data-set id="s-${n}-${i}-r" inputmode="numeric" autocomplete="off" placeholder="${e.sec?'seg':'reps'}" aria-label="${h(e.n)}, serie ${i+1}, ${e.sec?'segundos':'repeticiones'}" value="${h(cur[i]?.reps??'')}"></div>`).join('')}</div></div>`}).join('')}</div><p class="sm">Calienta cinco minutos antes. En series de 8 repeticiones o menos descansa dos o tres minutos. Acaba cada serie con fuerzas para dos repeticiones más. Si algo duele, para.</p>`:s.done.length?'':`<ul class="list">${s.ex.map(e=>`<li>${h(e)}</li>`).join('')}</ul>`}
   <button class="${isDone(d)?'':'pri'}" data-a="train">${isDone(d)?'Hecho. Deshacer':'Marcar como hecho'}</button></div><div class="stack">${sportForm(d,pl.manual)}</div></section>`;
}
function vRoutine(){
  const names=[...new Set([...Object.values(Calc.EX).flat().map(e=>e.n),...G.MORE])].sort((a,b)=>a.localeCompare(b,'es'));
  return `<form id="rform" class="stack note"><h2>${h(ui.rt.title)}</h2><p class="sm">Cambia lo que quieras: elige de la lista o escribe el tuyo. Vale para todos los días de esta sesión.</p>${ui.rt.items.map((x,n)=>`<div class="stack" style="border-top:1px solid var(--line);padding-top:12px"><label>Ejercicio ${n+1}<input id="rt-n-${n}" data-rt="n" data-n="${n}" list="exs" autocomplete="off" maxlength="60" value="${h(x.n)}"></label><div class="grid" style="grid-template-columns:1fr 1fr auto"><label>Series<input id="rt-s-${n}" data-rt="sets" data-n="${n}" inputmode="numeric" autocomplete="off" value="${h(x.sets)}"></label><label>${x.sec?'Segundos':'Repeticiones'}<input id="rt-r-${n}" data-rt="reps" data-n="${n}" autocomplete="off" value="${h(x.reps)}"></label><button type="button" class="txt" data-a="rtrm" data-n="${n}" aria-label="Quitar ejercicio ${n+1}">Quitar</button></div></div>`).join('')}<datalist id="exs">${names.map(n=>`<option>${h(n)}</option>`).join('')}</datalist>
  <div><button type="button" data-a="rtadd">Añadir ejercicio</button></div>${msg()}<div class="row"><button class="pri">Guardar rutina</button><button type="button" data-a="rtoff">Cancelar</button>${me().a.routine?.[ui.rt.title]?'<button type="button" class="txt" data-a="rtauto">Volver a la de la app</button>':''}</div></form>`;
}
const realOf=pl=>{
  if(!pl.t||pl.manual||pl.block.length)return null;const by={};for(const m of data.meals){const x=by[m.date]??={kcal:0,n:0};x.kcal+=+m.kcal||0;x.n++}
  return Calc.real(data.measures,by,Calc.plan({...me().a,fix:null},lastM(),0),today());
};
const canFix=pl=>{const R=realOf(pl);return Calc.canFix(R,me().a.fix)?R:null};
function vReal(pl){
  const R=realOf(pl);if(!R)return '';const x=me().a.fix,N=canFix(pl);
  if(N)return `<div class="note stack"><h3>Ya conozco tu gasto real</h3><p>Has comido unas ${fmt(N.eat)} kcal al día y tu peso cambia ${N.slope>0?'+':''}${fmt(N.slope,2)} kg por semana. Eso da un gasto de unas <b>${fmt(N.tdee)} kcal</b>; ahora uso ${fmt(pl.tdee)}.</p><button class="pri" data-a="fix">Ajustar mi plan</button></div>`;
  if(R.ready&&R.odd)return '<div class="note"><p><b>Tus comidas y tu peso no cuadran.</b> Casi siempre es comida sin apuntar: aceite, picoteo o bebidas. No cambio nada hasta que encajen.</p></div>';
  if(x)return `<p class="note">Tu plan ya usa tu gasto real, medido el ${day(x.date).toLocaleDateString('es-ES',{day:'numeric',month:'long'})}. Lo reviso cada cuatro semanas.</p>`;
  return `<div class="note stack"><h3>Midiendo tu gasto real</h3>${[['Días desde el primer peso',R.span,21],['Pesos apuntados',R.weights,6],['Días con las comidas completas',R.days,12]].map(([n,v,m])=>hbar(n,v,m,`${Math.min(v,m)} de ${m}`,'btn')).join('')}<p class="sm">Cuando lo tenga, tu plan dejará de depender de una fórmula.</p></div>`;
}
// ---- revisión y evolución ----
const since=p=>p.back||iso(new Date(p.created||Date.now()));
function progOf(pl){
  if(!pl?.t||pl.noCount||!data.measures.some(m=>m.weight))return null;
  const p=me(),by={},f=shift(today(),-21),s0=since(p),from=f>s0?f:s0,wk=Calc.training(p.a,pl);
  for(const m of data.meals){const x=by[m.date]??={kcal:0,n:0};x.kcal+=+m.kcal||0;x.n++}
  let plan=0;if(wk)for(let d=from;d<today();d=shift(d,1))if(wk[day(d).getDay()].strength)plan++;
  const ever=data.train.some(x=>x.done);
  return Calc.progress({ms:p.back?data.measures.filter(m=>m.date>=p.back):data.measures,by,checks:data.checks.filter(c=>c.date>=s0),train:ever?{plan,done:data.train.filter(x=>x.date>=from&&(x.done??true)).length}:null,a:p.a,pl,adjFor:p.adjFor||'',adj0:p.adj||0,since:s0,today:today()});
}
const lastSeen=()=>[...data.meals,...data.measures,...data.train,...data.checks].reduce((x,y)=>y.date>x?y.date:x,'');
const away=()=>{const l=lastSeen();return l?Math.round((day(today())-day(l))/864e5):0};
const isBack=pl=>!!pl?.t&&!pl.noCount&&away()>=Math.max(21,(me().a.freq??14)+14);
const dueCheck=pl=>{const p=me(),f=p.a.freq??14;if(!f||!pl?.t||pl.noCount)return false;const l=data.checks.at(-1)?.date||since(p),x=ui.later===today();return !x&&day(today())-day(l)>=(f-.5)*864e5};
const CHK={follow:['¿Has podido seguir el plan?',[['si','Casi siempre'],['medias','A medias'],['no','Muy poco']]],hunger:['¿Qué tal el hambre?',[['bien','Bien'],['alta','He pasado hambre'],['poca','Me costaba comer']]],sleep:['¿Y el descanso?',[['bien','Bien'],['mal','Mal']]],energy:['¿Energía al entrenar o en el día?',[['bien','Bien'],['baja','Baja']]]};
const pickC=(o,k,q,l)=>`<fieldset class="opts"><legend>${q}</legend><div class="chips">${l.map(([v,t])=>`<label><input type="radio" name="c-${k}" id="c-${k}-${v}" data-c="${k}" value="${v}" ${ui[o][k]===v?'checked':''}>${t}</label>`).join('')}</div></fieldset>`;
function vCheck(){
  const c=ui.chk;if(!c)return '';
  return `<form id="cform" class="stack note"><h2>¿Cómo ha ido?</h2><p>Responde lo que quieras; nada es obligatorio.</p>${Object.entries(CHK).map(([k,[q,l]])=>pickC('chk',k,q,l)).join('')}${pickC('chk','hard','¿Qué te ha costado más?',[['nada','Nada'],...Object.entries(Calc.HARD).map(([k,v])=>[k,v[0]])])}${line1('chk','weight','Tu peso, si te has pesado','kg')}${msg()}<div class="row"><button class="pri">Ver cómo voy</button><button type="button" data-a="chkoff">Cancelar</button></div></form>`;
}
const BACK=[['salud','Tengo una lesión, enfermedad, embarazo o medicación nueva'],['mov','Ahora me muevo o entreno de otra forma'],['meta','Quiero otra cosa'],['comer','Como de otra manera']];
function vBack(){
  const b=ui.back||={chg:[]};
  return `<form id="bform" class="stack note"><h2>Qué bien verte de nuevo</h2><p>No hay nada que compensar. Dime cómo estás y seguimos desde hoy.</p>${line1('back','weight','Tu peso ahora, si lo sabes','kg')}<fieldset class="opts"><legend>¿Ha cambiado algo? Déjalo vacío si no</legend>${BACK.map(([v,t])=>`<label><input type="checkbox" id="b-${v}" data-b="${v}" value="${v}" ${b.chg.includes(v)?'checked':''}>${t}</label>`).join('')}</fieldset><p class="sm">Las dos primeras semanas de pesas serán más cortas, para volver sin agujetas ni lesiones. Tus datos de antes no se borran.</p>${msg()}<div class="row"><button class="pri">Seguir</button></div></form>`;
}
function vProgress(pl){
  const P=progOf(pl);if(!P||!P.t)return '';
  const A=P.act,b=A?.d?`<button class="pri" data-a="adj" data-n="${A.d}">${A.d>0?'Subir':'Bajar'} ${Math.abs(A.d)} kcal al día</button>`:A?.pace?'<button class="pri" data-a="easier">Pasar a un ritmo suave</button>':A?.goal?'<button class="pri" data-a="keep">Pasar a mantenerme</button>':'';
  return `<div class="note stack"><h2>${h(P.t)}</h2>${P.why.map(x=>`<p>${h(x)}</p>`).join('')}${P.rate&&!['dudoso','meta'].includes(P.k)?`<p class="sm mut">${Math.abs(P.rate.kg)<.05?'Tendencia: peso estable.':`Tendencia: ${P.rate.kg>0?'+':'−'}${fmt(Math.abs(P.rate.kg),1)} kg por semana. Puede variar algo.`}</p>`:''}${P.step?`<p><b>Ahora:</b> ${h(P.step)}</p>`:''}${b&&!pl.manual?`<div>${b}</div>`:''}</div>`;
}
function lifts(){
  const m={};for(const x of data.train)for(const [n,l] of Object.entries(x.logs||{})){const kg=Math.max(0,...l.filter(s=>s.reps).map(s=>s.kg||0));if(kg)(m[n]??=[]).push({date:x.date,kg})}
  const ns=Object.keys(m).sort((a,b)=>m[b].length-m[a].length);if(!ns.length)return '<h2>Tu fuerza</h2><p class="mut">Cuando apuntes pesos en Entreno verás aquí cómo subes.</p>';
  const n=m[ui.lift]?ui.lift:ns[0],l=m[n].sort((a,b)=>a.date<b.date?-1:1);
  return `<h2>Tu fuerza</h2><label>Ejercicio<select id="lift">${ns.map(q=>`<option ${q===n?'selected':''}>${h(q)}</option>`).join('')}</select></label>${line(l,'kg','kg')||`<p>Mejor serie: ${fmt(l[0].kg,1)} kg. Con otro entreno verás la evolución.</p>`}`;
}
const advice=()=>`<p class="sm mut">Cálculos orientativos para adultos sanos. No sustituyen a un médico ni a un dietista-nutricionista.</p>`;

// ---- vistas ----
const STEPS=[['med','Tus medidas'],['yo','Sobre ti'],['salud','Salud y lesiones'],['obj','Objetivo'],['dia','Tu día a día'],['dep','Tus deportes'],['pesas','Pesas y fuerza'],['cuerpo','Tu tipo de cuerpo'],['comer','Tu semana de comida']];
// Con un trastorno alimentario no se pregunta por el cuerpo ni por la comida. El test de cuerpo es aparte y voluntario.
const steps=d=>STEPS.filter(([k])=>(k!=='cuerpo'||d.quiz)&&(!(d.health||[]).includes('tca')||!['cuerpo','comer'].includes(k)));
const ACT=[['sentado','Casi todo el día sentado'],['pie','Muchas horas de pie'],['fisico','Trabajo físico: obra, carga, campo'],['casa','En casa, con sus tareas o cuidando de otros']],MOV=[['poco','Poco: menos de media hora al día'],['normal','Normal: alrededor de una hora'],['mucho','Mucho: dos horas o más']],SLP=[['0','Menos de 6 horas'],['1','Entre 6 y 7'],['2','Más de 7']];
const byHours=d=>HF.some(([k])=>num(d['h_'+k])>0);
// Del toque sencillo a un día por horas, para poder explicar el gasto. Sin respuesta: lo más prudente.
const guessHours=d=>({sleep:{0:5.5,1:6.5,2:8}[d.slp]||7.5,...({pie:{sit:1,stand:7},fisico:{stand:2,phys:6},casa:{}}[d.act]||{sit:8}),walk:{poco:.4,normal:1,mucho:2}[d.mov]||.7,house:d.act==='casa'?4:1,days:5});
const FREQ=[['7','Cada semana'],['14','Cada dos semanas'],['30','Una vez al mes'],['0','No, ya miraré yo mi progreso']];
const BODY=[['Rodea tu muñeca con el pulgar y el índice de la otra mano, sin apretar','Los dedos se solapan con holgura','Los dedos justo se tocan','Los dedos no llegan a tocarse'],['¿Cómo es tu estructura? Mírate de frente en el espejo','Hombros estrechos, extremidades largas y finas','Hombros anchos y cintura estrecha, forma de V','Estructura ancha, cintura y caderas amplias'],['Si una semana comes más de la cuenta…','Apenas cambia mi peso','Subo un poco y lo bajo sin mucho esfuerzo','Subo rápido y me cuesta mucho bajarlo'],['¿Dónde acumulas grasa?','Casi en ningún sitio, me cuesta coger peso','Poca y bastante repartida','Sobre todo abdomen, caderas y muslos'],['Cuando entrenas fuerza con constancia…','Me cuesta mucho ganar músculo','Gano músculo y fuerza rápido','Gano fuerza, pero el músculo no se ve por la grasa'],['¿Cómo es tu apetito?','Me lleno pronto y a veces se me olvida comer','Normal y regular','Mucho apetito, me cuesta parar o pico entre horas'],['¿Cómo es tu energía durante el día?','A picos, con inquietud y nervios','Estable y alta casi todo el día','Me cuesta arrancar y me pesa después de comer'],['¿Cómo ha sido tu peso a lo largo de los años?','Siempre delgado, aunque coma mucho','Estable, con aspecto atlético','Con subidas y bajadas, tiendo a ganar'],['¿En qué destacas de forma natural?','Resistencia: aguantar mucho rato','Velocidad y potencia: esprintar o saltar','Fuerza: empujar o levantar mucho peso'],['¿Cómo es tu digestión?','Rápida o irregular, con gases a veces','Fuerte, me sienta bien casi todo','Lenta, con pesadez o retención de líquidos'],['Tus huesos y articulaciones (tobillos, rodillas, muñecas) son…','Finos y pequeños','De tamaño medio','Anchos y robustos'],['Tras unas semanas sin entrenar…','Pierdo músculo y peso enseguida','Mantengo bastante bien la forma','Gano grasa enseguida']];
const MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const dob=d=>{const [y,m,x]=String(d.birth||'').split('-'),Y=new Date().getFullYear(),sel=(k,n,v,l)=>`<select id="dob-${k}" data-dob="${k}" aria-label="${n}"><option value="">${n}</option>${l.map(([a,b])=>`<option value="${a}" ${v===a?'selected':''}>${b}</option>`).join('')}</select>`,z=n=>String(n).padStart(2,'0');
  return sel('d','Día',x||d.dobd,[...Array(31)].map((_,i)=>[z(i+1),i+1]))+sel('m','Mes',m||d.dobm,MES.map((n,i)=>[z(i+1),n]))+sel('y','Año',y||d.doby,[...Array(100)].map((_,i)=>[String(Y-5-i),Y-5-i]))};
const HF=[['sleep','Dormir'],['sit','Trabajar o estudiar sentado'],['stand','Trabajar de pie'],['phys','Trabajo físico (obra, carga, campo)'],['walk','Caminar'],['house','Casa, compra, niños']];
const left=d=>24-HF.reduce((x,[k])=>x+(num(d['h_'+k])||0),0);
const leftTxt=d=>{const n=left(d);return n<0?`Te pasas ${fmt(-n,1)} horas de las 24.`:`Quedan ${fmt(n,1)} horas, que cuento como estar sentado o descansando.`};
const AVOID=[['gluten','Gluten'],['lactosa','Lácteos'],['huevo','Huevo'],['pescado','Pescado'],['marisco','Marisco'],['frutos','Frutos secos'],['soja','Soja'],['legumbre','Legumbre'],['sesamo','Sésamo'],['cerdo','Cerdo']];
const HARDQ={hambre:'Paso hambre',picar:'Pico entre horas',tiempo:'No tengo tiempo de cocinar',fuera:'Como mucho fuera',finde:'Los fines de semana',cansado:'Voy cansado o duermo poco',poca:'Me cuesta comer lo suficiente',ganas:'Empiezo y lo dejo'};
const HELP=[['ideas','Ideas para completar lo que me falta'],['menu','Un menú para cada día'],['nada','Solo las cantidades']];
const sportRow=(s,i)=>`<div class="note stack"><div class="row sb"><h3>Deporte ${i+1}</h3><button type="button" class="txt" data-a="srm" data-n="${i}">Quitar</button></div><div class="stack"><label>Deporte<select id="sr-k-${i}" data-sr="k" data-n="${i}">${Object.entries(Calc.SPORT).map(([k,v])=>`<option value="${k}" ${s.k===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><label class="fr"><span>Minutos cada día que lo haces</span><input id="sr-m-${i}" data-sr="min" data-n="${i}" inputmode="numeric" autocomplete="off" value="${h(s.min)}"><i>min</i></label><label>Intensidad<select id="sr-l-${i}" data-sr="lv" data-n="${i}">${['Suave: puedo hablar','Media: hablo a ratos','Fuerte: no puedo hablar'].map((n,j)=>`<option value="${j+1}" ${+s.lv===j+1?'selected':''}>${n}</option>`).join('')}</select></label></div>${days(`data-sr="days" data-n="${i}"`,'sr-d-'+i,'¿Qué días?',s.days)}</div>`;
const PRIV='<p>Todo se guarda solo en tu dispositivo. No hay cuentas ni registro, y nadie más lo ve, tampoco Álvaro.</p><p>Solo sale algo del móvil en dos casos que decides tú: al buscar un código de barras se envía ese número a Open Food Facts, y al usar una foto de comida se envía a la IA que elijas.</p><p>La web se sirve desde un alojamiento que, como cualquier otro, ve la dirección de conexión de quien entra.</p>';
function vWelcome(){
  return `<section class="field"><div class="w stack"><h1>Come y entrena con un plan hecho para ti</h1><p>Responde unas preguntas, unos cinco minutos. Casi todas se pueden dejar en blanco: con lo que sepas tendrás tus cantidades, tu rutina y lo que te falta cada día.</p><div><button class="pri" data-a="start">Empezar</button></div></div></section>
  <section class="w two"><div class="stack"><h2>Qué vas a tener</h2><ul class="list"><li><b>Tu gasto, explicado.</b> En qué se te va la energía, hora a hora.</li><li><b>Comidas sin complicarte.</b> Escribes lo que comes y ves lo que falta. Con ideas o menú, si quieres.</li><li><b>Tu entreno.</b> Una rutina a tu medida que puedes cambiar.</li><li><b>Un plan que aprende.</b> Con tus pesos y comidas mide tu gasto real.</li></ul></div>
  <div class="stack"><h2>Antes de empezar</h2><p><b>Añádela a la pantalla de inicio</b> y ábrela desde el icono. En iPhone, botón Compartir y «Añadir a pantalla de inicio». Hazlo antes de rellenar nada: ahí se guardan tus datos.</p><h3>Tus datos son tuyos</h3>${PRIV}<h3>Para quién es</h3><p>Para adultos sanos. No sustituye a un médico ni a un dietista-nutricionista.</p><div class="row"><span>¿Ya la usabas en otro móvil?</span>${restore()}</div>${restoreAsk()}${msg()}</div></section>`;
}
const WORDS=[['Tasa basal','Lo que gasta tu cuerpo en reposo total, solo por mantenerte vivo.'],['Calorías (kcal)','La energía que dan los alimentos y que gastas al vivir y moverte.'],['Proteínas','Ayudan a mantener y ganar músculo, y llenan. Carne, pescado, huevos, lácteos, legumbre.'],['Hidratos','La gasolina para entrenar. Arroz, pan, pasta, patata, fruta.'],['Grasas','Necesarias para las hormonas y para absorber vitaminas. Aceite de oliva, frutos secos, aguacate.'],['Fibra','Ayuda a la digestión y llena. Verdura, fruta, legumbre, integrales.'],['Series y repeticiones','Tres series de diez: haces el ejercicio diez veces seguidas, descansas, y así tres veces.']];
function vForm(){
  const d=ui.draft,s=ui.step;
  const list=steps(d),[key,title]=list[s],LAST=list.length-1;
  const body={
   med:()=>`<p>Con el peso me basta. Si tienes más datos, afino más.</p>${haveForm(d)}`,
   yo:()=>`${inp('draft','name','Nombre','autocomplete="off" maxlength="30"')}<div style="margin-top:16px">${line1('draft','height','Altura','cm')}</div><fieldset class="opts" style="margin-top:16px"><legend>Fecha de nacimiento</legend><div class="dob">${dob(d)}</div></fieldset><div style="height:12px"></div>${opts('sex','Sexo, para la fórmula del metabolismo',[['m','Mujer'],['h','Hombre']])}`,
   salud:()=>`<p>Esto sí lo necesito, para no aconsejarte algo que te haga daño.</p>`+opts('health','Marca lo que te afecte',[['ninguna','Ninguna de estas'],['embarazo','Embarazo o lactancia'],['renal','Enfermedad del riñón'],['diabetes','Diabetes'],['digestivo','Intestino delicado: colon irritable, Crohn, colitis'],['bariatrica','Cirugía de estómago'],['cancer','Tratamiento de cáncer'],['movilidad','Silla de ruedas o movilidad muy reducida'],['osteoporosis','Osteoporosis'],['gota','Gota o ácido úrico alto'],['colesterol','Colesterol alto'],['sintrom','Tomo Sintrom u otro anticoagulante'],['glp1','Medicación para adelgazar'],['corazon','Corazón o tensión alta'],['tca','Trastorno alimentario, ahora o en el pasado'],['otra','Otra enfermedad o medicación diaria']],1)+opts('injury','¿Tienes alguna zona lesionada o con molestias? Déjalo vacío si no',Object.entries(Calc.ZN).map(([k,v])=>[k,v[0].toUpperCase()+v.slice(1)]),1)+(d.injury?.length?opts('hurt','¿Cómo está?',[['leve','Molestias, pero hago vida normal'],['lesion','Lesión actual, en tratamiento o sin recuperar'],['operado','Operación reciente o prótesis']])+(d.hurt&&d.hurt!=='leve'?'<p class="note" style="margin-top:14px"><b>Ve al médico cuanto antes</b> si notas pérdida de fuerza, hormigueo que no se va, dolor fuerte en reposo o por la noche, o si no puedes apoyar o mover esa zona.</p>':''):'')+opts('avoid','¿Alergias, o algo que no comas? Déjalo vacío si no',AVOID,1),
   dia:()=>`<p>Sin contar el deporte. Si no lo sabes, déjalo en blanco y pongo lo más prudente.</p>`+opts('act','¿Cómo es tu día entre semana?',ACT)+opts('mov','¿Cuánto caminas al día?',MOV)+opts('slp','¿Cuánto duermes?',SLP)+`<details style="margin-top:22px" ${byHours(d)?'open':''}><summary>Prefiero poner mis horas exactas</summary><p class="sm">Si rellenas esto, manda sobre lo de arriba. Lo que no hagas, déjalo vacío. 6.000 pasos son más o menos una hora.</p><div style="margin-top:10px">${HF.map(([k,l])=>line1('draft','h_'+k,l,'h')).join('')}</div><p id="left24" style="margin-block:12px"><b>${leftTxt(d)}</b></p><div>${line1('draft','h_days','Días a la semana que trabajas o estudias','días')}</div></details>`,
   obj:()=>opts('goal','¿Qué quieres conseguir?',Object.entries(Calc.GOAL))+(d.goal!=='perder'?'':opts('pace','¿A qué ritmo?',[['suave','Suave: más fácil de mantener'],['normal','Normal'],['rapido','Rápido: exige más hambre y disciplina']]))+(['perder','ganar'].includes(d.goal)?`<div style="margin-top:20px">${line1('draft','target','Peso al que quieres llegar, si tienes uno','kg')}</div>`:'')+opts('freq','¿Cada cuánto quieres que revisemos cómo vas? Es menos de un minuto',FREQ),
   pesas:()=>`<p>La fuerza ayuda a casi todo el mundo, también en casa y sin material. Si no quieres, no marques ningún día y sigue.</p><div style="margin-bottom:18px"><button type="button" data-a="gymme">No sé: elige tú los días</button></div>`+days('data-o="gymDays"','o-gymDays','¿Qué días puedes hacer pesas o fuerza?',d.gymDays||[])+(!(d.gymDays||[]).length?'':(d.sports.some(x=>Calc.FAMOF[x.k])?opts('para','¿Para qué quieres la fuerza?',[['deporte','Para mi deporte: rendir más y lesionarme menos'],['forma','Para verme y sentirme mejor']]):'')+opts('mins','¿Cuánto dura cada sesión?',[['30','30 minutos'],['45','45 minutos'],['60','Una hora'],['75','Más de una hora']])+opts('time','¿A qué hora sueles entrenar?',[['temprano','Nada más levantarme'],['dia','Durante el día'],['noche','Por la tarde o noche']])+opts('place','¿Dónde?',[['gym','Gimnasio'],['casa','En casa, con mancuernas, bandas o botellas'],['nada','Sin material, en casa o en la calle']])+opts('level','¿Cuánta experiencia tienes con las pesas?',[['nuevo','Empiezo ahora o llevo tiempo parado'],['medio','Entre seis meses y dos años'],['alto','Más de dos años seguidos']])),
   dep:()=>`<p>Añade los deportes que haces cada semana, aparte de las pesas. Con ellos preparo cada sesión, adapto tus pesas y ajusto tu comida. Si no haces ninguno, sigue. Si no recuerdas los días o los minutos, déjalos en blanco.</p>${d.sports.map(sportRow).join('')}<button type="button" data-a="sadd">${d.sports.length?'Añadir otro deporte':'Añadir un deporte'}</button>${d.sports.length?`<div style="height:14px"></div>`+opts('ath','¿Cómo vives el deporte?',[['salud','Por salud o por diversión'],['compite','Compito o sigo un plan'],['elite','Alto nivel: entreno casi a diario para competir']])+(d.ath&&d.ath!=='salud'?`<label class="fr" style="margin-top:16px"><span>Si compites casi cada semana, ¿qué día?</span><select id="f-match" data-f="match"><option value="">No o varía</option>${WD.map(([v,t])=>`<option value="${v}" ${String(d.match??'')===v?'selected':''}>${t}</option>`).join('')}</select></label>`:''):''}`,
   cuerpo:()=>`<p>Responde con lo que te pasa normalmente, no con lo que te gustaría. Si no quieres hacerlo, pasa al siguiente paso.</p>`+BODY.map(([q,...o],i)=>opts('b'+i,q,o.map((t,v)=>[String(v),t]))).join(''),
   comer:()=>`<p>Piensa en <b>una semana normal</b> y marca más o menos. Lo que no sepas, déjalo en «No lo sé»: uso lo habitual y te lo digo.</p>`+opts('diet','¿Qué tipo de alimentación sigues?',[['todo','Como de todo'],['vegetariana','Vegetariana'],['vegana','Vegana']])+(q=>{const M=Calc.mainq(d.diet||'todo'),row=f=>`<label class="fr"><span>${f.n}<small>${f.u}</small></span><select id="wk-${f.k}" data-wk="${f.k}"><option value="">No lo sé</option>${Calc.OFTEN.map(([v,t])=>`<option value="${v}" ${String(d.week?.[f.k]??'')===v?'selected':''}>${t}</option>`).join('')}</select></label>`,more=q.filter(f=>!M.includes(f.k));return `<fieldset class="opts wk7"><legend>¿Cuántas veces lo tomas?</legend>${q.filter(f=>M.includes(f.k)).map(row).join('')}</fieldset><details style="margin-top:14px" ${more.some(f=>d.week?.[f.k])?'open':''}><summary>Añadir más alimentos (opcional)</summary><fieldset class="opts wk7"><legend class="sm mut">Afina algo más el cálculo</legend>${more.map(row).join('')}</fieldset></details><div style="height:26px"></div>`})(Calc.FOODQ(d.diet||'todo'))+opts('size','¿Cómo son tus platos?',[['poca','Más bien pequeños'],['normal','Normales'],['mucha','Grandes, o suelo repetir']])+opts('finde','¿Y el fin de semana?',[['igual','Como parecido'],['algo','Como algo más'],['mucho','Como o bebo bastante más']])+opts('meals','¿Qué comidas haces casi todos los días?',Calc.SLOTS.map(x=>[x[0],x[1]]),1)+opts('hard','¿Qué es lo que más te cuesta? Puedes marcar varias',Object.entries(Calc.HARD).filter(([k])=>k!=='malo').map(([k,v])=>[k,HARDQ[k]]),1)+opts('help','¿Cuánta ayuda quieres con la comida?',HELP)+opts('oil','¿Cuánto aceite o mantequilla usas al cocinar?',[['poco','Poco: plancha, horno, vapor'],['normal','Normal'],['mucho','Bastante: fritos, sofritos, o como mucho fuera']])+`<details style="margin-top:22px" ${d.intake?'open':''}><summary>Ya contaba calorías (opcional)</summary><p class="sm">Corregiré la fórmula con tus datos reales.</p><div>${line1('draft','intake','Calorías que comes de media al día','kcal')}<label class="fr"><span>Cambio de peso en el último mes. Si has bajado un kilo, −1</span><input id="f-change" data-f="change" autocomplete="off" value="${h(d.change??'')}"><i>kg</i></label></div></details>`
  }[key]();
  return `<section class="field"><div class="w stack"><p>Paso ${s+1} de ${LAST+1}</p><h1>${title}</h1><div class="bar" style="max-width:420px"><i style="width:${(s+1)/(LAST+1)*100}%;background:var(--red)"></i></div></div></section>
  <section class="w"><form id="wiz" class="stack" style="max-width:720px" novalidate>${body}${msg()}<div class="row"><button type="button" data-a="back">${s||!profiles.length?'Atrás':'Cancelar'}</button><button class="pri" ${busy?'disabled':''}>${s<LAST?'Siguiente':'Ver mi plan'}</button></div>${s===0?advice():''}</form></section>`;
}
function blocked(pl){return `<section class="w stack"><h2>Este plan necesita a un profesional</h2><p>No te doy cantidades automáticas porque ${h(pl.block.join('; y '))}. Habla con tu médico o con un dietista-nutricionista.</p>${pl.noCount?'<p>Por el mismo motivo, la app no te mostrará el contador de comidas.</p>':'<p>Si ya te ha dado unas cantidades, escríbelas y la web las usará en tu día a día.</p><button class="pri" data-a="manual">Escribir mis cantidades</button>'}${manual()}</section>`}
const manual=()=>ui.man?`<form id="man" class="stack note"><h3>Mis cantidades al día</h3><div class="grid">${[['kcal','Calorías (kcal)'],['p','Proteínas (g)'],['c','Hidratos (g)'],['f','Grasas (g)']].map(([k,l])=>inp('man',k,l)).join('')}</div>${msg()}<div class="row"><button class="pri">Guardar</button><button type="button" data-a="manoff">Cancelar</button></div></form>`:'';

function vHoy(pl){
  if(!pl.t)return blocked(pl);
  const d=curDate(),ms=data.meals.filter(m=>m.date===d),s=sum(ms),t=target(pl,d),tr=session(pl,d),done=isDone(d),sp=trainDoc(d)?.sports||[];
  const seen=new Set(),rec=[...data.meals].reverse().filter(m=>m.date!==d&&!seen.has(m.name)&&seen.add(m.name)).slice(0,5);
  const why=[t.shift>0?'Hoy te toca más deporte: más hidratos para rendir.':t.shift<0?'Día más tranquilo: algo menos de hidratos.':'',t.extra?`+${fmt(t.extra)} kcal por el deporte extra.`:''].filter(Boolean).join(' ');
  const r5=n=>Math.round(n/5)*5;
  return `<div class="field"><div class="w" style="padding-top:22px"><div class="row sb"><h1>${h(dayName(d))}</h1>${dayNav(d)}</div>${why?`<p>${why}</p>`:''}${me().a.v>=4?'':'<p class="row" style="margin-top:10px">La app ha mejorado: responde lo nuevo sobre tu semana de comida, tu deporte y tus lesiones. <button data-a="redo">Responder</button></p>'}
  <div class="hero" style="padding-top:18px">${track(t,s)}<div>${macro('Proteínas','p',t,s)}${macro('Hidratos','c',t,s)}${macro('Grasas','f',t,s)}${macro('Fibra','fib',t,s)}</div></div></div></div>
  <section class="w two"><div class="stack">
   ${isBack(pl)?vBack():ui.chk?vCheck():dueCheck(pl)?`<div class="note stack"><p><b>¿Cómo ha ido?</b> Son cinco toques y te digo si hay que cambiar algo.</p><div class="row"><button class="pri" data-a="chk">Revisar</button><button class="txt" data-a="later">Ahora no</button></div></div>`:''}
   ${ui.ai&&!ui.meal?vAi():ui.meal?vMeal():`<h2>¿Qué has comido?</h2><form id="log" class="stack"><textarea id="text" aria-label="Describe la comida" placeholder="Dos huevos, una tostada con aceite y un café con leche">${h(ui.text)}</textarea>${ui.chk||isBack(pl)?'':msg()}<div class="row"><button class="pri">Calcular</button><button type="button" data-a="seek">Buscar alimento</button><button type="button" data-a="ai">Usar una foto</button><button type="button" class="txt" data-a="hand">Apuntar a mano</button></div></form>
   ${rec.length?`<div><p class="sm mut">Repetir una comida</p><div class="row" style="margin-top:6px">${rec.map(m=>`<button data-a="again" data-id="${h(m.id)}" style="font-size:14.5px;max-width:100%">${h(m.name.length>34?m.name.slice(0,33)+'…':m.name)}</button>`).join('')}</div></div>`:''}`}
   <ul class="list">${ms.map(m=>`<li class="row sb"><div style="flex:1 1 200px"><b>${h(m.name)}</b><div class="sm mut">${fmt(m.kcal)} kcal · ${fmt(m.p)} g proteína · ${fmt(m.c)} g hidratos · ${fmt(m.f)} g grasa</div></div><div><button class="txt" data-a="edit" data-id="${h(m.id)}">Editar</button><button class="txt" data-a="rm" data-id="${h(m.id)}">Borrar</button></div></li>`).join('')||(ui.meal?'':'<li class="mut">Aún no hay comidas este día.</li>')}</ul>${vEat(pl,t,s,ms,d)}</div>
  <div class="stack"><h2>${tr?`Entreno: ${h(tr.title)}`:'Entreno'}</h2>${tr?`${done?'<p><b>Hecho. Ahora toca comer bien y descansar.</b></p>':''}<ul class="list">${tr.ex.map(e=>`<li>${h(e)}</li>`).join('')}${sp.map(x=>`<li><b>${h((Calc.SPORT[x.k]||Calc.SPORT.otro)[0])}</b>, ${fmt(x.min)} min</li>`).join('')}</ul><button class="${done?'':'pri'}" data-a="gym">${tr.strength||tr.done.length?(done?'Ver entreno':'Empezar entreno'):'Apuntar deporte'}</button>
   ${(tr.strength||tr.done.length)&&!pl.manual&&!me().a.health.includes('diabetes')?`<div class="note stack"><p><b>Antes de entrenar:</b> ${me().a.time==='temprano'?'unos 25 g de hidratos fáciles, como un plátano, si te sienta bien. La cena del día anterior también cuenta.':`unos ${r5(pl.ref*.75)} g de hidratos, una o dos horas antes.`}</p><p><b>Después:</b> unos ${Math.max(20,r5(pl.ref*.3))} g de proteína en ${me().a.time==='noche'?'la cena':me().a.time==='temprano'?'el desayuno':'la siguiente comida'}. Ambos cuentan dentro de tu total.</p>${(m=>m>=90?`<p><b>Durante:</b> pasas de hora y media, así que toma ${m>=150&&me().a.ath!=='salud'?'de 60 a 90':'de 30 a 60'} g de hidratos por hora: bebida deportiva, plátano o geles que ya hayas probado.</p>`:'')(Math.max(0,...tr.done.map(q=>q.min)))}</div>`:''}`:'<p>Consulta con tu profesional qué ejercicio te conviene.</p>'}${pl.water?`<p>Bebida: unos ${fmt(pl.water,1)} litros al día, más si sudas mucho.</p>`:''}<h2>Reparto por comidas</h2><p class="sm">Una guía para llegar a tu total de hoy. Puedes moverlo a tu gusto.</p><ul class="list">${Calc.split(me().a.meals,t).map(x=>`<li class="row sb"><b>${x.name}</b><span>${fmt(x.kcal)} kcal, ${fmt(x.p)} g proteína</span></li>`).join('')}</ul></div></section>`;
}
const goods=l=>l.map(i=>`${h(i.name)} ${fmt(i.g)} g`).join(', ');
function vEat(pl,t,s,ms,d){
  if(pl.block.length||d!==today())return '';
  const a=me().a,help=a.help||'ideas',head=`<h2>Qué comer</h2><label>Ayuda que quieres<select id="help">${HELP.map(([k,l])=>`<option value="${k}" ${help===k?'selected':''}>${l}</option>`).join('')}</select></label>`;
  const foot=`<p class="sm mut">Pesos ya cocinados en arroz, pasta y legumbre. ${a.avoid?.length?'Si tienes alergia o eres celíaco, comprueba siempre la etiqueta: puede haber trazas. ':''}Elige lo que te guste.</p>`;
  if(help==='nada')return head;
  if(help==='menu'){
    const M=S.menu(a,Calc.split(a.meals,t),d,ui.turn?.d===d?ui.turn:{}),short=M.reduce((x,m)=>x+(m.items?sum(m.items).p:0),0)<t.p*.88;
    return head+`<ul class="list">${M.map(m=>m.none?`<li><b>${m.slot}</b><br>No tengo platos sin lo que evitas. Usa el buscador.</li>`:(q=>`<li><b>${m.slot}: ${h(m.title)}</b><br><span class="sm">${goods(m.items)}</span><br><span class="sm mut">${fmt(q.kcal)} kcal · ${fmt(q.p)} g proteína</span><div class="row" style="margin-top:8px">${ms.some(x=>x.slot===m.k)?'<b>Apuntado</b>':`<button data-a="eat" data-k="${m.k}">Lo he comido</button>${m.many?`<button class="txt" data-a="turn" data-k="${m.k}">Cambiar</button>`:''}`}</div></li>`)(sum(m.items))).join('')}</ul>${short?'<p class="sm">Con lo que evitas, este menú se queda algo corto de proteína. Añade una ración extra de legumbre, tofu o proteína en polvo.</p>':''}${foot}`;
  }
  const L=S.ideas(a,Object.fromEntries(KEYS.map(k=>[k,t[k]-s[k]])),d);
  if(!L.length)return head+`<p>${s.kcal>t.kcal?'Hoy ya has llegado a tus calorías. No hace falta compensar mañana: sigue con tu plan normal.':'Vas muy bien: no te falta nada importante hoy.'}</p>`;
  return head+L.map(x=>`<p><b>Te faltan ${fmt(x.left)} g de ${x.name}.</b> Toca una opción para apuntarla:</p><div class="row">${x.foods.map(f=>`<button data-a="idea" data-n="${h(f.name)}" data-g="${f.g}" style="font-size:14.5px">${h(f.name)}, ${fmt(f.g)} g</button>`).join('')}</div>`).join('')+foot;
}
// La clave de cada persona vive aparte: no entra en la copia de seguridad.
const KEY='alvaro-te-cuida-clave';
const myKey=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
const API='https://generativelanguage.googleapis.com/v1beta/';
async function gem(path,key,body){
  const r=await fetch(API+path,{method:body?'POST':'GET',headers:{'x-goog-api-key':key,...(body?{'content-type':'application/json'}:{})},body:body&&JSON.stringify(body)});
  if(!r.ok){const e=new Error('api');e.status=r.status;throw e}return r.json();
}
const apiErr=e=>!e?.status?'No he podido conectar. Comprueba tu conexión.':[400,401,403].includes(e.status)?'Google no acepta esa clave. Cópiala otra vez o crea una nueva.':e.status===429?'Has llegado al límite de tu clave. Prueba más tarde o escribe la comida: eso no tiene límite.':'El servicio de Google no responde ahora. Escribe la comida o prueba más tarde.';
async function findModel(key){
  const l=(await gem('models?pageSize=1000',key)).models||[],v=l.filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>[m.name,m.name.match(/^models\/gemini-(\d+(?:\.\d+)?)-flash$/)?.[1]]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);
  return v[0]?.[0]||'models/gemini-flash-latest';
}
const b64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(f)});
function fromAnswer(text){
  const l=F.fromAi(text).map(clean);if(!l.length)return false;
  ui.ai=false;ui.aitext='';ui.shot=null;error='';ui.meal={id:uid(),name:l.map(i=>i.name).join(', ').slice(0,120),items:l,note:'Estimado por tu IA a partir de la foto. Corrige los gramos si los sabes.'};
  render();$('#meal').scrollIntoView({block:'start'});return true;
}
let shotUrl='';
function vAi(){
  const k=myKey(),f=ui.shot;if(shotUrl)URL.revokeObjectURL(shotUrl);shotUrl=f?URL.createObjectURL(f):'';
  const pic=`<div class="row"><label class="b ${f?'':'pri'}"><input type="file" accept="image/*" id="ph-ai" ${busy?'disabled':''}>${f?'Cambiar foto':'Elegir foto'}</label></div>${f?`<img src="${shotUrl}" alt="Tu plato" style="max-width:100%;max-height:240px;border-radius:12px">`:''}`;
  const off='<button type="button" data-a="aioff">Cancelar</button>';
  if(ui.keyform)return `<form id="keyform" class="stack note"><h2>Conectar mi IA</h2><p>Así haces la foto y ves los alimentos sin salir de la app. Necesitas una clave de Gemini, de Google, <b>con el pago activado</b>: Google cobra a tu cuenta lo que uses. Tener ChatGPT Plus o Claude Pro no sirve para esto.</p>
   <ol style="margin:0;padding-left:22px"><li>Entra en aistudio.google.com con tu cuenta de Google.</li><li>Pulsa «Get API key» y crea una clave.</li><li>Activa la facturación de ese proyecto y ponle un límite de gasto.</li><li>Copia la clave y pégala aquí.</li></ol>
   <label>Clave<input id="key" type="password" autocomplete="off" spellcheck="false"></label><fieldset class="opts"><legend>Confirma</legend><label><input type="checkbox" id="keyok">Soy mayor de edad y mi clave tiene la facturación activada</label></fieldset>
   <p class="sm mut">Google no permite usar claves gratuitas en apps como esta para personas de la UE, Suiza o Reino Unido. La clave se guarda solo en este dispositivo y no entra en la copia de seguridad. No la compartas.</p>${msg()}<div class="row"><button class="pri" ${busy?'disabled':''}>Conectar</button><button type="button" data-a="keyoff">Volver</button></div></form>`;
  if(k)return `<section class="stack note" id="aiform" style="padding-block:15px"><h2>Foto con tu IA</h2>${pic}${f?`<p><b>Vas a usar tu propia IA.</b> La foto se envía a Google con tu clave y cuenta en tu gasto.${k.d===today()&&k.n?` Hoy llevas ${k.n}.`:''} Que no salga nadie.</p>`:''}${msg()}<div class="row">${f?`<button type="button" class="pri" data-a="aigo" ${busy?'disabled':''}>Enviar y calcular</button>`:''}${off}<button type="button" class="txt" data-a="keyrm">Quitar mi clave</button></div></section>`;
  return `<form id="aiform" class="stack note"><h2>Foto con tu propia IA</h2><p>Usas la que tengas tú, como ChatGPT, Gemini o Claude. Cuenta en tu límite con esa IA. Si no tienes, escribe la comida: es gratis y sin límite.</p>
  <h3>1. La foto</h3>${pic}<h3>2. Envíala a tu IA</h3><p class="sm">Se copian también las instrucciones. Si no aparecen junto a la foto, pégalas.</p><div class="row"><button type="button" class="${f?'pri':''}" data-a="share" ${f?'':'disabled'}>Enviar a mi IA</button><button type="button" data-a="aicopy">Copiar instrucciones</button></div>
  <h3>3. Trae la respuesta</h3><div class="row"><button type="button" data-a="aipaste">Pegar respuesta</button></div><label>O pégala aquí<textarea id="aitext" style="margin-top:5px;font-weight:400">${h(ui.aitext||'')}</textarea></label>${msg()}<div class="row"><button class="pri">Leer respuesta</button>${off}</div>
  <details><summary>Ver las instrucciones</summary><p class="sm" style="white-space:pre-wrap;user-select:all">${h(F.PROMPT)}</p></details><div><button type="button" class="txt" data-a="keyon">Conectar mi IA y no salir de la app</button></div><p class="sm mut">La foto se la envías tú a esa IA, con sus condiciones de privacidad. Que no salga nadie.</p></form>`;
}
function vMeal(){
  const m=ui.meal,s=sum(m.items);
  return `<form id="meal" class="stack note"><h2>Revisa las cantidades</h2><p class="sm">Son estimaciones. Si cambias los gramos, se recalcula todo.</p>${m.note?`<p class="sm">${h(m.note)}</p>`:''}
  ${m.items.map((i,n)=>m.hand?`<div class="stack"><label>Nombre<input id="h-name" data-h="name" data-n="${n}" value="${h(i.name)}" autocomplete="off"></label><div class="grid">${[['kcal','Calorías'],['p','Proteínas (g)'],['c','Hidratos (g)'],['f','Grasas (g)'],['fib','Fibra (g)']].map(([k,l])=>`<label>${l}<input id="h-${k}" data-h="${k}" data-n="${n}" inputmode="decimal" autocomplete="off" value="${h(i[k]||'')}"></label>`).join('')}</div></div>`:
  `<div class="it"><span><b>${h(i.name)}</b><br><span class="sm mut" id="it-${n}">${fmt(i.kcal)} kcal · ${fmt(i.p)} g proteína</span></span><input id="g-${n}" data-g="${n}" inputmode="decimal" autocomplete="off" aria-label="Gramos de ${h(i.name)}" value="${h(i.g)}"><button type="button" data-a="rmitem" data-n="${n}" aria-label="Quitar ${h(i.name)}">×</button></div>`).join('')}
  ${!m.hand?`<div class="row" style="align-items:end"><label style="flex:1 1 180px">Añadir alimento<input id="addf" list="foods" autocomplete="off" placeholder="Escribe para buscar"></label><button type="button" data-a="addfood">Añadir</button></div><div class="row" style="align-items:end"><label style="flex:1 1 180px">Código de barras de un envase<input id="addc" inputmode="numeric" autocomplete="off" placeholder="Los números bajo las barras"></label><button type="button" data-a="addcode">Buscar</button></div><datalist id="foods">${F.LIST.map(f=>`<option>${h(f.name)}</option>`).join('')}</datalist><p class="sm mut">Los envasados vienen de Open Food Facts, una base abierta hecha por voluntarios. Compáralos con la etiqueta.</p>`:''}
  <p id="tot"><b>${totTxt(s)}</b></p>${msg()}<div class="row"><button class="pri" ${m.items.length?'':'disabled'}>Guardar comida</button><button type="button" data-a="mealoff">Cancelar</button></div></form>`;
}
const totTxt=s=>`Total: ${fmt(s.kcal)} kcal, ${fmt(s.p)} g proteína, ${fmt(s.c)} g hidratos, ${fmt(s.f)} g grasa`;

const hbar=(n,v,max,txt,col)=>`<div class="mac"><div class="row sb"><span>${h(n)}</span><b>${txt}</b></div><div class="bar"><i style="width:${Math.min(100,v/max*100)}%;background:var(--${col})"></i></div></div>`;
function vEnergy(pl){
  const L=pl.life;if(!L)return `<h2>Lo que gastas en un día</h2><p>Cuéntame tu día por horas y te explico en qué se va tu energía.</p><div><button class="pri" data-a="redo">Responder</button></div>`;
  const hrs=n=>fmt(n,1)+' h';
  return `<h2>Lo que gastas en un día</h2><p>Tu tasa basal es lo que gasta tu cuerpo solo por estar vivo, aunque no te muevas. Encima se suma lo que haces.</p><div>
  ${hbar('Tasa basal',pl.bmr,pl.raw,fmt(pl.bmr)+' kcal','btn')}${L.map(x=>hbar(`${x.name}, ${hrs(x.h)}`,x.kcal,pl.raw,'+'+fmt(x.kcal),'btn')).join('')}${pl.ex?hbar('Deporte, media diaria',pl.ex,pl.raw,'+'+fmt(pl.ex),'red'):''}</div>
  <p><span class="big">${fmt(pl.tdee)} kcal</span><br>al día de media${pl.own?`, ya corregido con ${pl.real?'tu gasto real':'tus datos'} (las horas sumaban ${fmt(pl.raw,0)})`:''}. Sin deporte serían unas ${fmt(pl.tdee-pl.ex)}.</p><p class="sm mut">Horas repartidas en los siete días. Dormir no aparece porque ya está en la tasa basal.</p>`;
}
// Con cuatro días apuntados o más en las dos últimas semanas, manda lo apuntado; si no, el cuestionario.
function nowOf(pl){
  const by={},from=shift(today(),-14);for(const m of data.meals)if(m.date>=from&&m.date<today())(by[m.date]??=[]).push(m);
  const full=Object.values(by).filter(l=>l.length>=2&&sum(l).kcal>=pl.bmr*.6),q=Calc.week(me().a);
  if(full.length>=4){const t=sum(full.flat());for(const k of KEYS)t[k]/=full.length;return {...q,rough:false,tot:t,src:'logs',days:full.length}}
  return q&&{...q,logs:full.length};
}
function vNow(pl){
  const a=me().a,n=nowOf(pl),head='<h2>Cómo comes ahora</h2>';
  const hard=(a.hard||[]).slice(0,3).map(k=>`<li style="margin-top:8px"><b>${h(HARDQ[k])}:</b> ${h(Calc.tipFor(k))}</li>`).join(''),mine=hard?`<h3>Para lo que más te cuesta</h3><ul style="margin:0;padding-left:22px">${hard}</ul>`:'';
  if(!n)return head+mine+'<p>Cuéntame tu semana de comida, por grupos y sin pesar nada, y te digo qué cambiar primero.</p><div><button class="pri" data-a="redo" data-s="comer">Responder</button></div>';
  const t=pl.t,mx=Math.max(n.tot.kcal,pl.tdee,t.kcal),mp=Math.max(n.tot.p,t.p),R=Calc.compare(a,pl,n),e=n.src==='logs';
  const sup=!e&&n.sup?.length?`<p class="sm mut">No lo has dicho y he supuesto lo habitual: ${h(n.sup.map(x=>x.toLowerCase()).slice(0,6).join(', '))}${n.sup.length>6?` y ${n.sup.length-6} más`:''}.</p>`:'';
  return head+(n.rough&&!e?`<p>Con lo que me has contado puedo aconsejarte, pero no calcular tus calorías. <button class="txt" data-a="redo" data-s="comer">Añadir más</button></p>`:`<p>${e?`Media de los ${n.days} días completos que has apuntado.`:'Media diaria de tu semana normal. Es una estimación: puede variar un 15 % o más.'}</p><div>${hbar('Comes',n.tot.kcal,mx,(e?'':'unas ')+fmt(Math.round(n.tot.kcal/10)*10)+' kcal','red')}${hbar('Gastas',pl.tdee,mx,fmt(pl.tdee)+' kcal','btn')}${hbar('Tu plan',t.kcal,mx,fmt(t.kcal)+' kcal','btn')}</div><div>${hbar('Proteína que comes',n.tot.p,mp,fmt(n.tot.p)+' g','red')}${hbar('Proteína de tu plan',t.p,mp,fmt(t.p)+' g','btn')}</div>`)+`
  ${R.todo.length?`<h3>Qué cambiar primero</h3><ol style="margin:0;padding-left:22px">${R.todo.map(x=>`<li style="margin-top:8px">${h(x)}</li>`).join('')}</ol>`:''}${R.good.length?`<h3>Lo que ya haces bien</h3><ul style="margin:0;padding-left:22px">${R.good.map(x=>`<li style="margin-top:6px">${h(x)}</li>`).join('')}</ul>`:''}
  ${mine}${sup}${e?'':`<div class="note"><p><b>Para afinarlo:</b> apunta en Hoy cuatro días completos, uno de fin de semana. Llevas ${n.logs}. Desde ahí uso lo que comes de verdad.</p></div>`}`;
}
function vBody(pl){
  const a=me().a,b=Calc.body(a.body),f=Calc.facts(a,pl),x=b&&Calc.TYPES[b.top],mix=b&&b.name.includes(' y ');
  const facts=`<div class="facts"><div><h3>Cómo gastas</h3><p style="margin-top:8px">Tu cuerpo gasta ${fmt(pl.bmr)} kcal en reposo y ${fmt(pl.tdee)} en total: ${fmt(f.pal,2)} veces tu tasa basal. Es un nivel de actividad <b>${f.act}</b>.</p></div>
  <div><h3>Tu músculo</h3><p style="margin-top:8px">${f.ffmi?`Tienes ${fmt(pl.lean,1)} kg sin contar la grasa, que para tu altura está <b>${f.mus}</b>.`:'Añade tu grasa corporal, del InBody o con la cinta, y te digo cuánto músculo tienes para tu altura.'}</p></div>
  <div><h3>Tu grasa</h3><p style="margin-top:8px">${pl.fat?`Tienes un <b>${fmt(pl.fat,1)} %</b>, unos ${fmt(pl.w-pl.lean,1)} kg${pl.taped?', estimado con la cinta':''}.`:'Sin dato todavía. Es lo que más mejora el cálculo después del peso.'}</p></div></div>`;
  const ex=Calc.extra(a,lastM()||{}),exs=ex.length?`<ul class="list">${ex.map(x=>`<li><b>${h(x.t)}.</b> ${h(x.d)}</li>`).join('')}</ul>`:'';
  if(!b)return `<section class="w stack"><h2>Así eres</h2>${facts}${exs}<div><button data-a="redo" data-s="cuerpo">Test de tipo de cuerpo (opcional)</button></div></section>`;
  return `<section class="w stack"><h2>Así eres</h2><div class="two" style="align-items:center"><div class="stack"><p class="big type" style="color:var(--btn)">${h(b.name)}</p><p>${mix?'Estás entre dos tipos. Te describo el primero. ':''}${x.d}</p></div><div>${b.pct.map(q=>hbar(q.n,q.v,100,fmt(q.v)+' %','btn')).join('')}</div></div>${facts}${exs}
  <div class="two"><div class="stack"><h3>Con la comida</h3><p>${x.food}</p><h3>Con el entreno</h3><p>${x.gym}</p></div>${b.tips.length?`<div><h3>Según tus respuestas</h3><ul class="list" style="margin-top:10px">${b.tips.map(q=>`<li>${h(q)}</li>`).join('')}</ul></div>`:''}</div>
  <p class="sm mut">El tipo de cuerpo es orientativo y sirve para los consejos. Las cantidades salen de tu medición y tu actividad.</p></section>`;
}
function vPlan(pl){
  if(!pl.t)return blocked(pl);
  const a=me().a,t=pl.t,wk=Calc.training(a,pl),k=t.p*4+t.c*4+t.f*9||1,ord=wk&&[...wk.slice(1),wk[0]],diff=t.kcal-pl.tdee,kc=d=>Calc.dayTarget(pl,d).kcal;
  return `<section class="field"><div class="w stack"><h1>${fmt(t.kcal)} kcal y ${fmt(t.p)} g de proteína de media</h1><div class="figs">${[['Proteínas','p',4],['Hidratos','c',4],['Grasas','f',9]].map(([n,x,q])=>`<div><div class="big">${fmt(t[x])} g</div>${n}, ${fmt(t[x]*q/k*100)} %</div>`).join('')}<div><div class="big">${fmt(t.fib)} g</div>Fibra</div></div></div></section>
  ${(()=>{const q=Calc.trust(a,lastM(),pl);return pl.manual?'':`<section class="w" style="padding-bottom:0"><div class="note"><div class="row sb"><h3>Precisión: ${q.t.toLowerCase()}</h3><span class="lv" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="${i<=q.n?'on':''}"></i>`).join('')}</span></div><p style="margin-top:8px">${q.d}</p>${q.go?`<div style="margin-top:12px"><button data-a="redo" data-s="${q.go}">Añadirlo</button></div>`:''}</div></section>`})()}
  ${vBody(pl)}
  <section class="w two" style="border-top:1px solid var(--line)"><div class="stack">${vEnergy(pl)}</div><div class="stack">${vNow(pl)}</div></section>
  <section class="w two" style="border-top:1px solid var(--line)"><div class="stack"><h2>Tus conclusiones</h2><ul class="list">
   <li><b>Objetivo:</b> ${h(Calc.GOAL[pl.goal]).toLowerCase()}.</li>
   <li><b>Gasto en reposo:</b> ${fmt(pl.bmr)} kcal, según ${h(pl.src)}.</li>
   <li><b>Gasto con tu actividad:</b> unas ${fmt(pl.tdee)} kcal al día. ${pl.manual?'Usas las cantidades que has escrito tú.':Math.abs(diff)<40?'Tu plan es comer más o menos eso.':`Tu plan son ${fmt(Math.abs(diff))} kcal ${diff<0?'menos':'más'}.`}</li>
   ${pl.ex&&!pl.block.length?`<li><b>Deporte:</b> tu semana suma unas ${fmt(pl.ex*7)} kcal. ${pl.manual?'Con cantidades puestas a mano, todos los días son iguales.':'Los días de más deporte comes más hidratos; la proteína no cambia.'}</li>`:''}${pl.own?'<li><b>Ajuste con tus datos:</b> he corregido la fórmula con lo que comías y cómo cambió tu peso.</li>':''}${pl.weeks&&!pl.manual?`<li><b>Peso objetivo:</b> a este ritmo, ${fmt(a.target,1)} kg en unas ${fmt(pl.weeks)} semanas. Suele alargarse algo.</li>`:''}
   ${pl.fat?`<li><b>Composición:</b> ${fmt(pl.fat,1)} % de grasa y ${fmt(pl.lean,1)} kg sin contar la grasa${pl.taped?', estimado con la cinta':''}. Conservar esos kilos es lo que buscan la proteína y las pesas.</li>`:'<li><b>Composición:</b> sin el dato de grasa corporal, el cálculo es menos preciso.</li>'}
   ${a.gaps?.length?`<li><b>He supuesto:</b> ${h(a.gaps.map(g=>({dia:'que pasas el día sentado o caminas poco, donde no lo pusiste',dep:'dos días de deporte o una hora por sesión, donde no lo pusiste',pesas:'sesiones cortas, sin material y para empezar, donde no lo pusiste'})[g]).join('; '))}. <button class="txt" data-a="redo" data-s="${a.gaps[0]}">Corregirlo</button></li>`:''}<li><b>IMC:</b> ${fmt(pl.bmi,1)}. No distingue entre músculo y grasa.</li>${pl.warn.map(x=>`<li class="err">${h(x)}</li>`).join('')}</ul>
   <div class="row"><button data-a="redo">Cambiar mis respuestas</button><button data-a="manual">Poner otras cantidades</button>${pl.manual&&!pl.block.length?'<button data-a="auto">Volver al cálculo automático</button>':''}</div>${manual()}${advice()}</div>
  <div class="stack"><h2>Tu semana de ejercicio</h2>${wk?`<p>Deja uno o dos minutos entre series y acaba cada una con fuerzas para dos repeticiones más. Cuando llegues al máximo de repeticiones, sube un poco el peso. Si algo duele, para.</p>${ord.map(d=>`<details ${d.i===new Date().getDay()?'open':''} style="border-top:1px solid var(--line)"><summary>${d.name}: ${h(d.title)}${pl.manual?'':`, ${fmt(kc(d))} kcal`}</summary><ul style="margin:0 0 12px;padding-left:20px">${d.ex.map(e=>`<li>${h(e)}</li>`).join('')}</ul></details>`).join('')}`:'<p>Consulta con tu profesional qué ejercicio te conviene.</p>'}</div></section>`;
}
function line(ms,key,unit){
  const l=[...new Map(ms.filter(m=>m[key]).map(m=>[m.date,m])).values()];if(l.length<2)return '';
  const v=l.map(m=>m[key]),lo=Math.min(...v),hi=Math.max(...v),g=hi-lo||1,t=l.map(m=>+day(m.date)),T=t.at(-1)-t[0]||1,X=i=>8+(t[i]-t[0])/T*284,Y=x=>88-(x-lo)/g*60;
  return `<svg viewBox="0 0 300 118" style="width:100%" role="img" aria-label="De ${fmt(v[0],1)} a ${fmt(v.at(-1),1)} ${unit}"><polyline fill="none" stroke="var(--red)" stroke-width="3" stroke-linejoin="round" points="${v.map((x,i)=>X(i)+','+Y(x)).join(' ')}"/>${v.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x)}" r="4" fill="var(--red)"/>`).join('')}<g font-size="13" fill="var(--ink)" stroke="#fff" stroke-width="4" paint-order="stroke"><text x="2" y="${Y(v[0])-10}">${fmt(v[0],1)}</text><text x="298" y="${Y(v.at(-1))-16}" text-anchor="end">${fmt(v.at(-1),1)} ${unit}</text><text x="2" y="114">${day(l[0].date).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</text><text x="298" y="114" text-anchor="end">${day(l.at(-1).date).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</text></g></svg>`;
}
const CLOTH={suelta:'Más suelta',igual:'Igual',justa:'Más justa'};
function vProg(pl){
  const ms=data.measures,p=me(),t=pl.t;
  const wk=[...Array(7)].map((_,i)=>{const d=shift(today(),i-6);return {d,s:sum(data.meals.filter(m=>m.date===d))}}),top=Math.max(t?.kcal||1,...wk.map(x=>x.s.kcal))*1.12,full=wk.filter(x=>x.s.kcal);
  return `<section class="field"><div class="w row sb"><h1>Tu progreso</h1><button class="pri" data-a="meas">Añadir medición</button></div></section>
  ${ui.meas?`<section class="w"><form id="mform" class="stack note"><h2>Nueva medición</h2><div class="grid">${inp('meas','date','Fecha',`type="date" max="${today()}"`)}</div>${measGrid('meas')}<details><summary>Cómo medirme con la cinta</summary>${tapeGuide}</details><label>Cómo te queda la ropa<select id="f-cloth" data-f="cloth">${[['','Sin apuntar'],...Object.entries(CLOTH)].map(([k,l])=>`<option value="${k}" ${ui.meas.cloth===k?'selected':''}>${l}</option>`).join('')}</select></label><p class="sm mut">Sin báscula, apunta la cintura y la ropa: también dicen si avanzas.</p>${msg()}<div class="row"><button class="pri" ${busy?'disabled':''}>Guardar</button><button type="button" data-a="measoff">Cancelar</button></div></form></section>`:''}
  ${t&&!pl.noCount?`<section class="w stack" style="padding-bottom:0">${isBack(pl)?vBack():ui.chk?vCheck():(canFix(pl)?'':vProgress(pl))+'<div><button data-a="chk">Hacer una revisión</button></div>'}</section>`:''}
  <section class="w two"><div class="stack"><h2>Peso</h2>${line(ms,'weight','kg')||'<p class="mut">Con dos mediciones en días distintos verás aquí la evolución.</p>'}${ms.filter(m=>m.fat).length>1?`<h3>Grasa corporal</h3>${line(ms,'fat','%')}`:''}${ms.filter(m=>m.waist).length>1?`<h3>Cintura</h3>${line(ms,'waist','cm')}`:''}
   ${vReal(pl)}
   ${(L=>`<ul class="list">${L.slice(0,4).join('')}</ul>${L.length>4?`<details><summary>Ver ${L.length-4} mediciones más</summary><ul class="list">${L.slice(4).join('')}</ul></details>`:''}`)([...ms].reverse().map(m=>`<li class="row sb"><span><b>${h([m.weight&&fmt(m.weight,1)+' kg',m.fat&&fmt(m.fat,1)+' % grasa',m.muscle&&fmt(m.muscle,1)+' kg músculo',m.waist&&fmt(m.waist,1)+' cm de cintura',CLOTH[m.cloth]&&'ropa '+CLOTH[m.cloth].toLowerCase()].filter(Boolean).join(', '))}</b><br><span class="sm mut">${day(m.date).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}</span></span>${!m.weight||ms.filter(q=>q.weight).length>1?`<button class="txt" data-a="rmmeas" data-id="${h(m.id)}">Borrar</button>`:''}</li>`))}</div>
  ${t?`<div class="stack"><h2>Últimos siete días</h2>${full.length?`<p>Media de ${full.length===1?'un día apuntado':full.length+' días apuntados'}: ${fmt(sum(full.map(x=>x.s)).kcal/full.length)} kcal y ${fmt(sum(full.map(x=>x.s)).p/full.length)} g de proteína.</p>`:'<p class="mut">Cuando apuntes comidas verás aquí tus días.</p>'}
   ${full.length?`<div class="wk">${wk.map(x=>`<div>${x.s.kcal?fmt(x.s.kcal):''}<i style="height:${x.s.kcal/top*72}%"></i>${day(x.d).toLocaleDateString('es-ES',{weekday:'short'})}</div>`).join('')}</div>`:''}<p class="sm mut">${full.length?'Calorías por día. ':''}Tu objetivo medio es ${fmt(t.kcal)}. Entrenamientos marcados: ${data.train.filter(x=>x.date>=wk[0].d&&(x.done??true)).length}.</p>${lifts()}</div>`:''}</section>`;
}
const restore=()=>'<label class="b"><input type="file" accept=".json,application/json" id="restore">Recuperar copia</label>';
const restoreAsk=()=>ui.restore?`<div class="note stack"><p><b>Esto sustituye todos los datos de este dispositivo</b> por los de la copia.</p><div class="row"><button type="button" class="pri" data-a="dorestore">Sustituir</button><button type="button" data-a="norestore">Cancelar</button></div></div>`:'';
function vGente(){
  return `<section class="field"><div class="w"><h1>Ajustes</h1></div></section><section class="w two"><div class="stack"><h2>Personas</h2><p>Cada persona tiene su plan, sus comidas y sus mediciones.</p><ul class="list">${profiles.map(p=>`<li class="row sb"><b>${h(p.a.name)}${p.id===pid?' (ahora)':''}</b><div>${p.id===pid?`<button class="txt" data-a="delp">${ui.sure?'Sí, borrar todos sus datos':'Borrar'}</button>${ui.sure?'<button class="txt" data-a="nosure">No</button>':''}`:`<button data-a="pick" data-id="${h(p.id)}">Usar</button>`}</div></li>`).join('')}</ul>${msg()}<div><button class="pri" data-a="newp">Añadir persona</button></div><h2>Copia de seguridad</h2><p>Si pierdes el móvil o borras los datos del navegador, se pierde todo. Guarda un archivo de vez en cuando y recupéralo en el móvil nuevo. El archivo lleva datos de salud: no lo compartas.</p><div class="row"><button data-a="backup">Guardar copia</button>${restore()}</div>${restoreAsk()}${myKey()?'<h2>Tu IA</h2><p>Tienes una clave conectada para las fotos de comida.</p><div><button data-a="keyrm">Quitar mi clave</button></div>':''}</div><div class="stack"><h2>Privacidad</h2>${PRIV}<h2>Qué significa cada cosa</h2><dl style="margin:0">${WORDS.map(([a,b])=>`<dt style="font-weight:600;margin-top:10px">${a}</dt><dd style="margin:0">${b}</dd>`).join('')}</dl>${advice()}</div></section>`;
}
const VIEWS={hoy:['Hoy',vHoy],entreno:['Entreno',vTrain],plan:['Plan',vPlan],progreso:['Progreso',vProg],personas:['Ajustes',vGente]};
function route(){const v=location.hash.slice(1);if(VIEWS[v])ui.view=v}
function render(){
  dirty=false;const p=me(),pl=ready&&p&&loaded?planOf():null,f=document.activeElement?.id,form=ui.draft||(ready&&!profiles.length);
  if(form&&!ui.draft)ui.draft={sports:[],gymDays:[],health:[],injury:[],birth:''};
  $('#top').innerHTML=`<h3>${NAME}${p&&!form&&profiles.length>1?', '+h(p.a.name):''}</h3>${p&&!form?`<nav>${Object.entries(VIEWS).map(([k,[n]])=>`<a href="#${k}" ${ui.view===k?'aria-current="page"':''}>${n}</a>`).join('')}</nav>`:''}`;
  const warn=problem?`<section class="w" style="padding-block:14px 0"><p class="note">${h(problem)}</p></section>`:'';
  app.dataset.v=form?['progreso','plan','entreno'][ui.step%3]:ui.view;
  app.innerHTML=warn+(form&&!ui.go&&!profiles.length&&!ui.step?vWelcome():form?vForm():ui.view==='personas'&&p?vGente():pl?(error&&ui.view==='plan'?`<div class="w">${msg()}</div>`:'')+VIEWS[ui.view][1](pl):p&&loaded&&ready&&!lastM()?`<section class="w stack"><h2>Falta tu medición</h2><button class="pri" data-a="redo">Completar mis datos</button></section>`:'<section class="w"><p>Cargando tus datos…</p></section>');
  if(f)document.getElementById(f)?.focus({preventScroll:true});
}
function toast(t,fn){undo=fn;const e=$('#toast');e.innerHTML=`<span>${h(t)}</span>${fn?'<button class="txt">Deshacer</button>':''}`;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,6000)}
$('#toast').onclick=async e=>{if(e.target.tagName==='BUTTON'&&undo){const f=undo;undo=null;$('#toast').hidden=true;await f();render()}};

const BAD='No entiendo esa respuesta. Copia la respuesta entera o pídele a tu IA que siga el formato de las instrucciones.';
// ---- acciones ----
const go=v=>{ui.view=v;if(location.hash!=='#'+v)location.hash=v;render();scrollTo(0,0)};
const checkMeas=(o,part)=>{
  for(const [k,l,lo,hi] of MF){const raw=o[k];if(raw===''||raw==null){if(k==='weight'&&!(part&&(num(o.waist)||o.cloth)))return part?'Escribe tu peso, tu cintura o cómo te queda la ropa.':'Escribe tu peso.';continue}const n=num(raw);if(!(n>=lo&&n<=hi))return `Revisa este dato: ${l.toLowerCase()}. Debe estar entre ${lo} y ${hi}.`}
  return '';
};
const ODD='Ese peso es muy distinto del último. Si es correcto, pulsa otra vez.';
const odd=w=>{const l=lastM();return !!l&&Math.abs(w/l.weight-1)>.12&&day(today())-day(l.date)<60*864e5};
const seen=d=>{const L=SHOW[d.have]||[],o={...d};for(const [k] of MF)if(!L.includes(k))delete o[k];return o};
const measBody=o=>Object.fromEntries(MF.map(([k])=>[k,num(o[k])]).filter(x=>x[1]!=null));
function checkStep(d,i){
  const s=steps(d)[i][0];
  if(s==='med'){if(!d.have)return 'Elige qué tienes para medirte.';const e=checkMeas(seen(d));if(e)return e;return ''}
  if(s==='yo'){if(!d.name?.trim())return 'Escribe tu nombre.';const y=Calc.age(d.birth);if(!(y>=5&&y<=110))return 'Elige el día, el mes y el año de nacimiento. Comprueba que ese día existe.';if(!(num(d.height)>=120&&num(d.height)<=230))return 'Escribe la altura en centímetros, por ejemplo 170.';if(!d.sex)return 'Elige una opción de sexo para la fórmula.';}
  if(s==='salud'&&!d.health?.length)return 'Marca lo que te afecte, o «Ninguna de estas». Es por tu seguridad.';
  if(s==='salud'&&d.injury?.length&&!d.hurt)return 'Di cómo está esa zona.';
  if(s==='dia'&&byHours(d)){for(const [k,l] of HF){const v=d['h_'+k];if(v&&!(num(v)>=0&&num(v)<=24))return `Revisa las horas: ${l.toLowerCase()}.`}if(d.h_sleep&&!(num(d.h_sleep)>=2))return 'Revisa cuántas horas duermes.';if(left(d)<0)return leftTxt(d);const w=['sit','stand','phys'].some(k=>num(d['h_'+k])>0);if(w&&d.h_days&&!(num(d.h_days)>=1&&num(d.h_days)<=7))return 'Escribe cuántos días a la semana trabajas o estudias, de 1 a 7.'}
  if(s==='obj'){
    if(!d.goal)return 'Elige un objetivo.';
    if(['perder','ganar'].includes(d.goal)&&d.target!==''&&d.target!=null){const t=num(d.target),lo=18.5*(num(d.height)/100)**2;if(!(t<=350&&t>=lo))return `Revisa el peso al que quieres llegar. Para tu altura, no bajes de ${fmt(Math.ceil(lo))} kg.`;if(d.goal==='perder'&&t>=num(d.weight))return 'Para perder grasa, ese peso debe ser menor que el actual.';if(d.goal==='ganar'&&t<=num(d.weight))return 'Para ganar músculo, ese peso debe ser mayor que el actual.'}
  }
  if(s==='pesas'&&d.gymDays?.length){if(d.gymDays.length>6)return 'Deja al menos un día sin pesas.';}
  if(s==='dep'){if(d.goal==='rendir'&&!d.sports.length)return 'Has elegido rendir más en tu deporte: añádelo aquí, o vuelve atrás y cambia el objetivo.';const k=new Set();for(const x of d.sports){const n=Calc.SPORT[x.k][0];if(k.has(x.k))return `Has puesto dos veces ${n.toLowerCase()}. Júntalo en uno.`;k.add(x.k);if(x.min!==''&&x.min!=null&&!(num(x.min)>=5&&num(x.min)<=600))return `${n}: revisa los minutos, entre 5 y 600.`}}
  if(s==='comer'){if(d.intake&&!(num(d.intake)>=800&&num(d.intake)<=7000))return 'Revisa las calorías que comes de media.';if(d.change&&!(Math.abs(num(String(d.change).replace('−','-')))<=10))return 'Revisa el cambio de peso del último mes.'}
  return '';
}
async function finish(){
  const d=ui.draft,edit=d.id&&profiles.find(p=>p.id===d.id),id=d.id||uid();
  const hrs=byHours(d),taken=new Set([...d.gymDays.map(Number),...d.sports.flatMap(x=>x.days.map(Number))]),gaps=[];
  if(!hrs&&!(d.act&&d.mov))gaps.push('dia');if(d.sports.some(x=>!num(x.min)||!x.days.length))gaps.push('dep');if(d.gymDays.length&&!(d.mins&&d.place&&d.level))gaps.push('pesas');
  // Sin días apuntados se suponen dos, en huecos libres.
  const two=()=>{const l=[2,4,6,1,3,5,0],f=[...l.filter(x=>!taken.has(x)),...l].slice(0,2);f.forEach(x=>taken.add(x));return f};
  const a={name:d.name.trim(),birth:d.birth,height:num(d.height),sex:d.sex,goal:d.goal,v:5,gaps,sleep:(num(d.h_sleep)?num(d.h_sleep)<6:d.slp==='0')?'0':'2',hours:hrs?{...Object.fromEntries(HF.map(([k])=>[k,num(d['h_'+k])||0])),days:Math.round(num(d.h_days)||5)}:guessHours(d),simple:!hrs,act:d.act||'',mov:d.mov||'',slp:d.slp||'',freq:d.freq==null||d.freq===''?14:+d.freq,hard:d.hard||[],body:BODY.map((_,i)=>d['b'+i]==null||d['b'+i]===''?null:+d['b'+i]),week:d.diet&&d.week?Object.fromEntries(Calc.FOODQ(d.diet).filter(f=>d.week[f.k]).map(f=>[f.k,+d.week[f.k]])):null,size:d.size||'normal',finde:d.finde||'igual',ath:d.sports.length?d.ath||'salud':'salud',match:d.ath&&d.ath!=='salud'?d.match||'':'',para:d.para||'deporte',hurt:d.injury?.length?d.hurt:null,pace:d.pace||'normal',target:['perder','ganar'].includes(d.goal)?num(d.target):null,gymDays:d.gymDays.map(Number),mins:+d.mins||45,time:d.time||'dia',place:d.place||'nada',level:d.level||'nuevo',sports:d.sports.map(x=>({k:x.k,min:Math.round(num(x.min))||60,lv:+x.lv,days:x.days.length?x.days.map(Number):two()})),have:d.have,avoid:d.avoid||[],help:d.help||'ideas',diet:d.diet||'todo',oil:d.oil||'normal',intake:num(d.intake),change:num(String(d.change??'').replace('−','-')),injury:d.injury||[],health:(d.health||[]).filter(x=>x!=='ninguna')};
  a.meals=Calc.SLOTS.map(x=>x[0]).filter(k=>(d.meals||[]).includes(k));
  if(edit?.a.manual)a.manual=edit.a.manual;
  const lk=x=>JSON.stringify([x.hours,x.gymDays,x.mins,x.sports]);if(edit?.a.fix&&lk(edit.a)===lk(a))a.fix=edit.a.fix;if(edit?.a.routine)a.routine=edit.a.routine;if(edit?.a.easy)a.easy=edit.a.easy;
  const same=edit&&edit.a.goal===a.goal;
  busy='Guardando…';render();
  const old=pid;pid=id;const last=edit?lastM():null,mb=measBody(seen(d));
  // La medición va primero: así el perfil nunca aparece sin datos.
  let ok=true;if(!last||JSON.stringify(mb)!==JSON.stringify(measBody(last)))ok=await put('measures',{id:last?.date===today()?last.id:uid(),date:today(),at:Date.now(),...mb});
  if(ok)ok=await put('profiles',{id,a,created:edit?.created||Date.now(),...(edit?.back?{back:edit.back}:{}),adj:same?edit.adj||0:0,adjFor:same?edit.adjFor||'':''});
  busy='';if(!ok){pid=old;render();return}
  ui.draft=null;ui.step=0;ui.go=false;error='';
  if(db&&!edit)pick(id);else if(!db){try{localStorage.setItem('pid',id)}catch{}}
  go('plan');
}
const A={
  start(){ui.go=true;render();scrollTo(0,0)},
  back(){error='';if(ui.step)ui.step--;else if(profiles.length)ui.draft=null;else ui.go=false;render()},
  prev(){ui.date=shift(curDate(),-1);ui.meal=ui.rt=null;render()},
  next(){const d=shift(curDate(),1);ui.date=d>=today()?null:d;ui.meal=ui.rt=null;render()},
  hand(){ui.meal={id:uid(),hand:true,name:'',items:[{name:ui.text.trim(),g:0,kcal:0,p:0,c:0,f:0,fib:0}]};error='';render()},
  ai(){ui.ai=true;error='';render();$('#aiform').scrollIntoView({block:'start'})},aioff(){ui.ai=ui.keyform=false;ui.aitext='';ui.shot=null;error='';render()},
  async aicopy(){try{await navigator.clipboard.writeText(F.PROMPT);toast('Instrucciones copiadas')}catch{toast('No se ha podido copiar. Ábrelas y cópialas a mano.')}},
  async share(){
    const f=ui.shot,o={files:[new File([f],'plato.jpg',{type:f.type||'image/jpeg'})],text:F.PROMPT};navigator.clipboard?.writeText(F.PROMPT).catch(()=>{});
    if(!navigator.canShare?.(o)){error='Este navegador no puede enviar fotos a otra app. Copia las instrucciones, abre tu IA y sube allí la foto.';return render()}
    try{await navigator.share(o)}catch(e){if(e.name!=='AbortError'){error='No se ha podido enviar. Copia las instrucciones y sube la foto en tu IA.';render()}}
  },
  async aipaste(){let t='';try{t=await navigator.clipboard.readText()}catch{error='Tu navegador no deja pegar con el botón. Mantén pulsado el cuadro de abajo y elige Pegar.';return render()}ui.aitext=t;if(!fromAnswer(t)){error=BAD;render()}},
  keyon(){ui.keyform=true;error='';render()},keyoff(){ui.keyform=false;error='';render()},
  keyrm(){localStorage.removeItem(KEY);toast('Clave quitada de este dispositivo');render()},
  async aigo(){
    const k=myKey(),f=ui.shot;if(!k||!f)return;busy='Mirando la foto…';error='';render();let t='';
    try{
      const img=await shrink(f),body={contents:[{parts:[{text:F.PROMPT},{inline_data:{mime_type:img.type||'image/jpeg',data:await b64(img)}}]}]},go=()=>gem(k.model+':generateContent',k.key,body);
      let r;try{r=await go()}catch(e){if(e.status!==404)throw e;k.model=await findModel(k.key);r=await go()}
      t=(r.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('\n');k.n=k.d===today()?(k.n||0)+1:1;k.d=today();localStorage.setItem(KEY,JSON.stringify(k));
    }catch(e){error=apiErr(e)}
    busy='';if(error||!fromAnswer(t)){error||='Tu IA no ha encontrado comida en la foto. Prueba con otra o escríbela.';render()}
  },
  seek(){ui.meal={id:uid(),name:ui.text.trim(),items:[]};error='';render();$('#addf')?.focus()},
  addfood(){const f=F.find($('#addf').value);if(!f){error='No está en la tabla. Elige uno de la lista o apúntalo a mano.';return render()}error='';ui.meal.items.push(F.item(f,f.g));render();const e=$('#addf');e.value='';e.focus()},
  async addcode(){
    const c=$('#addc').value.replace(/\D/g,'');if(c.length<8||c.length>14){error='Escribe los números del código de barras, entre 8 y 14.';return render()}
    const m=ui.meal;busy='Buscando el producto…';error='';render();let x=null,off=false;
    try{x=await F.barcode(c)}catch{off=true}
    busy='';if(x)m.items.push(clean(x));else error=off?'No he podido conectar. Comprueba tu conexión.':'Ese producto no está. Apúntalo a mano con los datos de la etiqueta.';render();
  },
  backup(){const u=URL.createObjectURL(new Blob([window.LocalData.dump()],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download=`alvaro-te-cuida-${today()}.json`;l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)},
  norestore(){ui.restore=null;render()},
  dorestore(){if(window.LocalData.load(ui.restore)){ui.restore=ui.draft=null;location.reload()}else{ui.restore=null;error='No se ha podido recuperar la copia.';render()}},
  mealoff(){ui.meal=null;error='';render()},
  rmitem(b){ui.meal.items.splice(+b.dataset.n,1);render()},
  async eat(b){
    const pl=planOf(),d=today(),t=target(pl,d),m=S.menu(me().a,Calc.split(me().a.meals,t),d,ui.turn?.d===d?ui.turn:{}).find(x=>x.k===b.dataset.k),o={id:uid(),date:d,at:Date.now(),slot:m.k,name:m.title,items:m.items,...sum(m.items)};
    if(await put('meals',o))toast(`${m.slot} apuntada`.replace(/^(Desayuno) apuntada/,'$1 apuntado'),()=>del('meals',o.id));render();
  },
  turn(b){const d=today(),k=b.dataset.k,t=ui.turn?.d===d?ui.turn:{d};ui.turn={...t,[k]:(t[k]||0)+1};render()},
  async idea(b){const f=F.LIST.find(x=>x.name===b.dataset.n),i=F.item(f,+b.dataset.g),o={id:uid(),date:today(),at:Date.now(),name:f.name,items:[i],...sum([i])};if(await put('meals',o))toast(`${f.name} apuntado`,()=>del('meals',o.id));render()},
  async again(b){const m=data.meals.find(x=>x.id===b.dataset.id),n={...m,id:uid(),date:curDate(),at:Date.now()};if(await put('meals',n))toast('Comida añadida',()=>del('meals',n.id));render()},
  edit(b){const m=data.meals.find(x=>x.id===b.dataset.id);ui.meal={...JSON.parse(JSON.stringify(m)),note:''};render();$('#meal').scrollIntoView({block:'start'})},
  async rm(b){const m=data.meals.find(x=>x.id===b.dataset.id);if(await del('meals',m.id))toast('Comida borrada',()=>put('meals',m));render()},
  async train(){const d=curDate();await saveTrain(d,{done:!isDone(d)});if(isDone(d))toast('Entreno hecho');render()},
  gym(){go('entreno')},food(){go('hoy')},
  async rmsport(b){const d=curDate(),l=trainDoc(d).sports,o=[...l];await saveTrain(d,{sports:l.filter((_,i)=>i!==+b.dataset.n)});toast('Deporte borrado',()=>saveTrain(d,{sports:o}));render()},
  rest(){clearInterval(A.iv);const end=Date.now()+90e3,e=$('#toast'),f=()=>{const n=Math.ceil((end-Date.now())/1000);if(n<=0){clearInterval(A.iv);toast('Descanso terminado. Siguiente serie.');try{navigator.vibrate?.(300)}catch{}return}$('#left')?$('#left').textContent=n:clearInterval(A.iv)};clearTimeout(toast.t);undo=()=>clearInterval(A.iv);e.innerHTML='<span>Descanso: <b id="left">90</b> s</span><button class="txt">Parar</button>';e.hidden=false;A.iv=setInterval(f,500)},
  redo(b){$('#toast').hidden=true;undo=null;const p=me(),m=lastM()||{};const a=Calc.norm(p.a);ui.draft={...a,avoid:a.avoid||[],help:a.help||'ideas',have:a.have||(m.bmr?'inbody':m.fat?'smart':m.waist?'tape':'scale'),...measBody(m),mins:p.a.mins?String(a.mins):'',gymDays:a.gymDays.map(String),sports:a.sports.map(x=>({...x,days:x.days.map(String)})),...(a.simple?{}:Object.fromEntries(Object.entries(a.hours||{}).map(([k,v])=>['h_'+k,v||'']))),health:a.health.length?a.health:['ninguna'],freq:a.freq==null?'':String(a.freq),hard:a.hard||[],quiz:b?.dataset?.s==='cuerpo'||!!Calc.body(a.body),...Object.fromEntries((a.body||[]).map((v,i)=>['b'+i,v])),meals:a.meals||[],week:a.week?Object.fromEntries(Object.entries(a.week).map(([k,v])=>[k,String(v)])):{},ath:p.a.ath||'',para:p.a.para||'',id:p.id};ui.step=Math.max(0,steps(ui.draft).findIndex(x=>x[0]===b?.dataset?.s));render();scrollTo(0,0)},
  manual(){const t=me().a.manual||planOf()?.t||{};ui.man={kcal:t.kcal||'',p:t.p||'',c:t.c||'',f:t.f||''};error='';render()},
  sadd(){ui.draft.sports.push({k:Object.keys(Calc.SPORT).find(k=>!ui.draft.sports.some(s=>s.k===k))||'otro',min:'',lv:2,days:[]});error='';render()},
  gymme(){const d=ui.draft,m=d.ath&&d.ath!=='salud'&&d.match?+d.match:-1,hard=d.sports.filter(x=>+x.lv===3).flatMap(x=>x.days.map(Number)),busyD=d.sports.flatMap(x=>x.days.map(Number)),cost=x=>(m>=0&&[m,(m+6)%7,(m+1)%7].includes(x)?9:0)+(hard.includes((x+1)%7)?3:0)+(busyD.includes(x)?1:0);let best=[1,4],bc=99;for(let i=0;i<7;i++)for(let j=i+2;j<7;j++){if(j-i>5)continue;const x=[1,2,3,4,5,6,0],c=cost(x[i])+cost(x[j])+Math.abs(j-i-3)*.5+i*.1;if(c<bc){bc=c;best=[x[i],x[j]]}}d.gymDays=best.map(String);error='';render()},
  srm(b){ui.draft.sports.splice(+b.dataset.n,1);render()},
  rt(){const s=session(planOf(),curDate());ui.rt={title:s.gym,items:s.items.map(x=>({...x}))};error='';render();$('#rform').scrollIntoView({block:'start'})},rtoff(){ui.rt=null;error='';render()},
  rtadd(){if(ui.rt.items.length<15)ui.rt.items.push({n:'',sets:3,reps:'10-12'});render();$(`#rt-n-${ui.rt.items.length-1}`)?.focus()},rtrm(b){ui.rt.items.splice(+b.dataset.n,1);render()},
  async rtauto(){const p=me(),{[ui.rt.title]:_,...routine}=p.a.routine;if(await put('profiles',{...p,a:{...p.a,routine}})){ui.rt=null;toast('Vuelves a la rutina de la app')}render()},
  async skip(b){const d=curDate(),l=trainDoc(d)?.skip||[],k=b.dataset.k;await saveTrain(d,{skip:l.includes(k)?l.filter(x=>x!==k):[...l,k]});render()},
  manoff(){ui.man=null;error='';render()},
  async auto(){const p=me(),{manual,...a}=p.a;await put('profiles',{...p,a});render()},
  chk(){ui.chk={};error='';render();$('#cform').scrollIntoView({block:'start'})},chkoff(){ui.chk=null;error='';render()},later(){ui.later=today();render()},
  async easier(){const p=me();if(await put('profiles',{...p,a:{...p.a,pace:'suave'},adjFor:today()}))toast('Plan más suave',()=>put('profiles',p));render()},
  async keep(){const p=me(),{target,...a}=p.a;if(await put('profiles',{...p,a:{...a,goal:'mantener'},adj:0,adjFor:today()}))toast('Ahora tu objetivo es mantenerte',()=>put('profiles',p));render()},
  meas(){ui.meas={date:today()};error='';render()},measoff(){ui.meas=null;error='';render()},
  async rmmeas(b){const m=data.measures.find(x=>x.id===b.dataset.id);if(await del('measures',m.id))toast('Medición borrada',()=>put('measures',m));render()},
  async fix(){const R=canFix(planOf()),p=me();if(!R)return;if(await put('profiles',{...p,a:{...p.a,fix:{k:R.k,date:R.date}},adj:0,adjFor:R.date}))toast('Plan ajustado a tu gasto real',()=>put('profiles',p));render()},
  async adj(b){const p=me(),n=Math.max(-400,Math.min(400,(p.adj||0)+ +b.dataset.n));if(await put('profiles',{...p,adj:n,adjFor:today()}))toast('Plan ajustado',()=>put('profiles',p));render()},
  pick(b){pick(b.dataset.id);go('hoy')},
  newp(){ui.draft={sports:[],gymDays:[],health:[],injury:[],birth:''};ui.step=0;ui.meal=null;error='';render();scrollTo(0,0)},
  nosure(){ui.sure=false;render()},
  async delp(){
    if(!ui.sure){ui.sure=true;render();return}
    ui.sure=false;busy='Borrando…';render();const id=pid;let ok=true;
    if(db){try{for(const k of ['meals','measures','train'])for(const d of (await db.collection(col(k)).get()).docs)await db.collection(col(k)).doc(d.id).delete()}catch(e){ok=false;fail(e)}}
    if(ok)ok=await del('profiles',id);
    busy='';if(ok){profiles=profiles.filter(p=>p.id!==id);if(profiles.length)pick(profiles[0].id);else{pid=null;unsubs.forEach(f=>f());unsubs=[]}}
    go('hoy');
  }
};
app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&!busy)A[b.dataset.a](b)});
app.addEventListener('input',e=>{
  const t=e.target,d=t.dataset;
  if(t.id==='text')ui.text=t.value;
  else if(t.id==='aitext')ui.aitext=t.value;
  else if(d.f){const o=t.closest('#man')?ui.man:t.closest('#mform')?ui.meas:t.closest('#cform')?ui.chk:t.closest('#bform')?ui.back:ui.draft;o[d.f]=t.value;if(d.f.startsWith('h_')&&$('#left24'))$('#left24 b').textContent=leftTxt(o)}
  else if(d.c)ui.chk[d.c]=t.value;
  else if(d.b)ui.back.chg=t.checked?[...ui.back.chg,t.value]:ui.back.chg.filter(x=>x!==t.value);
  else if(d.rt)ui.rt.items[d.n][d.rt]=t.value;
  else if(d.sr){const s=ui.draft.sports[d.n];if(d.sr==='days')s.days=t.checked?[...s.days,t.value]:s.days.filter(x=>x!==t.value);else s[d.sr]=t.value}
  else if(d.o){if(t.type==='radio')ui.draft[d.o]=t.value;else{const s=new Set(ui.draft[d.o]||[]);t.checked?s.add(t.value):s.delete(t.value);ui.draft[d.o]=[...s]}}
  else if(d.sp)ui.sp[d.sp]=t.value;
  else if(d.g!=null){const i=ui.meal.items[d.g],g=num(t.value);if(g>=0&&g<=5000){i.base??={...i};if(i.base.g>0){const k=g/i.base.g;for(const x of KEYS)i[x]=Math.round(i.base[x]*k*10)/10}i.g=g;$('#it-'+d.g).textContent=`${fmt(i.kcal)} kcal · ${fmt(i.p)} g proteína`;$('#tot b').textContent=totTxt(sum(ui.meal.items))}}
  else if(d.h){const i=ui.meal.items[d.n];i[d.h]=d.h==='name'?t.value:Math.max(0,num(t.value)||0);$('#tot b').textContent=totTxt(sum(ui.meal.items))}
});
app.addEventListener('change',e=>{
  const t=e.target,f=t.files?.[0];
  if(t.dataset.dob){const d=ui.draft;d['dob'+t.dataset.dob]=t.value;for(const k of 'dmy')d['dob'+k]=$('#dob-'+k).value;const {dobd:x,dobm:m,doby:y}=d,v=new Date(+y,+m-1,+x);d.birth=x&&m&&y&&v.getDate()===+x?`${y}-${m}-${x}`:'';return}
  if(t.dataset.wk){(ui.draft.week??={})[t.dataset.wk]=t.value;return}
  if(t.dataset.o==='health'){const d=ui.draft;d.health=t.value==='ninguna'?(t.checked?['ninguna']:[]):(d.health||[]).filter(x=>x!=='ninguna');error='';render();return}
  if(['have','diet','goal','ath','gymDays','injury','hurt'].includes(t.dataset.o)){error='';render();return}
  if(t.id==='sess'){ui.rt=null;saveTrain(curDate(),{session:t.value});t.blur();return}
  if(t.dataset.set!=null){
    const box=t.closest('[data-ex]'),sets=[...box.querySelectorAll('.set')].map(r=>{const [k,n]=[...r.querySelectorAll('input')].map(i=>num(i.value));return {kg:k>0&&k<=600?k:null,reps:n>0&&n<=600?Math.round(n):null}});
    saveTrain(curDate(),{logs:{...trainDoc(curDate())?.logs,[box.dataset.ex]:sets}});return;
  }
  if(t.id==='help'){const p=me();t.blur();put('profiles',{...p,a:{...p.a,help:t.value}}).then(render);return}
  if(t.id==='lift'){ui.lift=t.value;t.blur();render();return}
  if(!f)return;
  if(t.id==='restore'){f.text().then(x=>{if(window.LocalData.valid(x)){ui.restore=x;error=''}else error='Ese archivo no es una copia de esta app.';render()});return}
  if(t.id==='ph-ai'){ui.shot=f;error='';render();return}
});
app.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;const id=e.target.id;document.activeElement?.blur();
  if(id==='wiz'){error=checkStep(ui.draft,ui.step);if(error)return render();if(ui.step<steps(ui.draft).length-1){ui.step++;render();scrollTo(0,0)}else finish()}
  if(id==='log')readMeal();
  if(id==='keyform'){
    const key=$('#key').value.trim();if(!/^[\w.-]{20,200}$/.test(key)){error='Esa clave no parece completa. Cópiala entera.';return render()}
    if(!$('#keyok').checked){error='Marca la casilla para seguir. Si no tienes la facturación activada, usa la opción de enviar la foto a tu IA.';return render()}
    busy='Comprobando la clave…';error='';render();
    try{localStorage.setItem(KEY,JSON.stringify({key,model:await findModel(key)}));ui.keyform=false;toast('IA conectada')}catch(e){error=apiErr(e)}busy='';return render();
  }
  if(id==='rform'){
    const l=[];for(const x of ui.rt.items){const n=x.n.trim().slice(0,60),z=num(x.sets),m=String(x.reps).replace(/\s/g,'').replace('–','-');if(!n)continue;
      if(!(z>=1&&z<=10)){error=`${n}: pon entre 1 y 10 series.`;return render()}if(!/^\d{1,3}(-\d{1,3})?$/.test(m)){error=`${n}: escribe las repeticiones así: 10 o 8-12.`;return render()}
      if(l.some(q=>q.n===n)){error=`${n} está dos veces.`;return render()}l.push({n,sets:Math.round(z),reps:m,sec:/plancha/i.test(n)})}
    if(!l.length){error='Deja al menos un ejercicio.';return render()}
    const p=me();if(await put('profiles',{...p,a:{...p.a,routine:{...p.a.routine,[ui.rt.title]:l}}})){ui.rt=null;error='';toast('Rutina guardada')}return render();
  }
  if(id==='aiform'){
    if(!fromAnswer(ui.aitext||'')){error=BAD;render()}return;
  }
  if(id==='meal'){
    const m=ui.meal,items=m.items.map(({base,...i})=>i),s=sum(items);
    if(!m.name?.trim())m.name=items.map(i=>i.name).join(', ').slice(0,120);
    if(m.hand){m.name=items[0].name.trim();if(!m.name||!s.kcal){error='Escribe al menos el nombre y las calorías.';return render()}}
    const o={id:m.id,...(m.slot?{slot:m.slot}:{}),date:m.date||curDate(),at:m.at||Date.now(),name:m.name,items,...s};if(m.hand)o.hand=true;
    error='';if(await put('meals',o)){ui.meal=null;ui.text='';toast('Comida guardada')}render();
  }
  if(id==='mform'){
    error=checkMeas(ui.meas,true);if(!error&&!(ui.meas.date&&ui.meas.date<=today()))error='Revisa la fecha.';if(!error&&num(ui.meas.weight)&&odd(num(ui.meas.weight))&&ui.meas.sure!==num(ui.meas.weight)){ui.meas.sure=num(ui.meas.weight);error=ODD}if(error)return render();
    if(await put('measures',{id:uid(),date:ui.meas.date,at:Date.now(),...measBody(ui.meas),...(ui.meas.cloth?{cloth:ui.meas.cloth}:{})})){ui.meas=null;toast('Medición guardada. Tu plan se ha recalculado.')}render();
  }
  if(id==='cform'){
    const c=ui.chk,w=num(c.weight);if(c.weight&&!(w>=25&&w<=350)){error='Revisa el peso.';return render()}
    if(!Object.keys(c).some(k=>c[k])){error='Marca al menos una respuesta, o cancela.';return render()}
    if(w&&odd(w)&&c.sure!==w){c.sure=w;error=ODD;return render()}
    const {weight,sure,...x}=c;error='';
    if(await put('checks',{id:uid(),date:today(),at:Date.now(),...x})&&(!w||await put('measures',{id:uid(),date:today(),at:Date.now(),weight:w}))){ui.chk=null;go('progreso')}else render();return;
  }
  if(id==='bform'){
    const b=ui.back,w=num(b.weight),p=me();if(b.weight&&!(w>=25&&w<=350)){error='Revisa el peso.';return render()}
    if(w&&odd(w)&&b.sure!==w){b.sure=w;error=ODD;return render()}
    error='';const kg=w||lastM().weight,{fix,...a}=p.a;
    // Se empieza a contar desde hoy; lo anterior se conserva en las gráficas.
    if(await put('measures',{id:uid(),date:today(),at:Date.now(),weight:kg})&&await put('profiles',{...p,a:{...a,easy:shift(today(),14)},back:today(),adj:0,adjFor:''})){
      const to=[['salud','salud'],['meta','obj'],['mov','dia'],['comer','comer']].find(([k])=>b.chg.includes(k))?.[1];ui.back=null;
      if(to)A.redo({dataset:{s:to}});else{toast('Seguimos desde hoy');render()}
    }else render();return;
  }
  if(id==='sport'){
    const s=ui.sp,min=num(s.min);if(!(min>=5&&min<=600)){error='Escribe los minutos, entre 5 y 600.';return render()}
    const d=curDate(),l=trainDoc(d)?.sports||[];error='';
    if(await saveTrain(d,{sports:[...l,{k:s.k,min,lv:+s.lv,kcal:Calc.burn(s.k,min,+s.lv,lastM().weight)}]})){ui.sp={...s,min:''};toast('Deporte apuntado. He ajustado tu día.')}render();
  }
  if(id==='man'){
    const m=Object.fromEntries(Object.entries(ui.man).map(([k,v])=>[k,num(v)]));
    if(!(m.kcal>=1200&&m.kcal<=6000)||!(m.p>=0&&m.p<=500)||!(m.c>=0&&m.c<=900)||!(m.f>=0&&m.f<=300)){error='Revisa las cantidades. Las calorías deben estar entre 1.200 y 6.000.';return render()}
    const p=me();if(await put('profiles',{...p,a:{...p.a,manual:m}})){ui.man=null;error=''}render();
  }
});
addEventListener('hashchange',()=>{route();error='';ui.sure=false;render();scrollTo(0,0)});
window.Store?.hot?.snapshot?.(()=>({ui}));
window.Store?.hot?.ready?window.Store.hot.ready(boot):boot(window.Store?.hot?.data);
}
