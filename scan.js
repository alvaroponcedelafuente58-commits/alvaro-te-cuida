// Lee la hoja del InBody o la báscula en el propio móvil (Tesseract). La foto no sale del dispositivo.
window.Scan=(()=>{
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const inR=(n,[lo,hi])=>n>=lo&&n<=hi;
const R={weight:[25,350],fat:[3,70],muscle:[5,90],bmr:[700,4000],visceral:[1,60],height:[120,230]};
const LABEL={
  weight:[/\bpeso\b|\bweight\b/,/ideal|objetivo|control|target|perder|ganar|sin grasa|magr/],
  fat:[/(porcentaje|%).{0,12}gras|\bpgc\b|\bpbf\b|percent body fat|grasa.{0,14}%/,/visceral|control/],
  muscle:[/musculo esquel|\bmme\b|\bsmm\b|skeletal muscle/,/control|indice|smi/],
  visceral:[/grasa visceral|visceral fat/,/area/],
  bmr:[/metabol|\bbmr\b|\btmb\b/,/$^/],height:[/altura|estatura|height/,/$^/]
};
function values(text){
  const lines=plain(text).split('\n').map(l=>l.replace(/\([^)\d]*\)/g,' ').replace(/\(?\d+[.,]?\d*\s*[~\-–]\s*\d+[.,]?\d*\)?/g,' ')),C={};
  for(const k in LABEL){
    const [yes,no]=LABEL[k];C[k]=[];
    lines.forEach((l,i)=>{const m=l.match(yes);if(!m||no.test(l))return;
      let part=l.slice(m.index+m[0].length);if(!/\d/.test(part))part=lines[i+1]&&!Object.values(LABEL).some(x=>x[0].test(lines[i+1]))?lines[i+1]:'';
      if(k==='bmr')part=part.replace(/(\d)[.,\s](\d{3})\b/g,'$1$2');
      for(const x of part.match(/\d+(?:[.,]\d+)?/g)||[]){const n=parseFloat(x.replace(',','.'));if(inR(n,R[k]))C[k].push({n,dec:/[.,]/.test(x)})}});
  }
  // Las barras de la hoja llevan una escala (55, 70, 85…): el valor real lleva decimales y no es redondo.
  const pick=k=>{const l=C[k];if(!l.length)return null;if(k==='bmr'||k==='visceral'||k==='height')return l[0].n;if(l.length===1)return l[0].n;const d=l.filter(x=>x.dec&&x.n%5);return d.length?d[d.length-1].n:null};
  const o={};for(const k in LABEL)o[k]=pick(k);
  // InBody calcula la tasa basal con el peso sin grasa: si los tres cuadran, la lectura es buena.
  const best=[];for(const w of C.weight)for(const f of C.fat)for(const b of C.bmr){const e=Math.abs(370+21.6*w.n*(1-f.n/100)-b.n);if(e<15)best.push([e,w.n,f.n,b.n])}
  if(best.length){const [,w,f,b]=best.sort((x,y)=>x[0]-y[0])[0];Object.assign(o,{weight:w,fat:f,bmr:b})}
  if(o.weight&&o.muscle>o.weight*.65)o.muscle=null;
  return o;
}
let lib;
const load=()=>lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=()=>{lib=null;s.remove();no(new Error('ocr'))};document.head.append(s)});
async function prepare(file){
  const b=await createImageBitmap(file),k=Math.min(2.5,2200/Math.max(b.width,b.height)),c=document.createElement('canvas');
  c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);const x=c.getContext('2d');x.drawImage(b,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){const g=d.data[i]*.3+d.data[i+1]*.59+d.data[i+2]*.11;d.data[i]=d.data[i+1]=d.data[i+2]=g}x.putImageData(d,0,0);return c;
}
async function read(file,progress){
  await load();const base=new URL('ocr/',location.href).href;
  const w=await Tesseract.createWorker('spa',1,{workerPath:base+'worker.min.js',corePath:base.slice(0,-1),langPath:base.slice(0,-1),workerBlobURL:false,logger:m=>m.status==='recognizing text'&&progress?.(Math.round(m.progress*100))});
  try{await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});return values((await w.recognize(await prepare(file))).data.text)}finally{w.terminate()}
}
return {read,values};
})();
