// Tabla de alimentos (valores medios aproximados por 100 g) y lector de frases. Sin IA ni conexión.
const Foods=(()=>{
// nombre|kcal|proteína|hidratos|grasa|fibra|ración en g|otras formas de decirlo
const RAW=`Huevo|150|12.6|0.8|10.8|0|55|huevos,huevo cocido,huevo duro,huevo frito,huevos fritos,huevos revueltos,huevo a la plancha
Clara de huevo|50|10.9|0.7|0.2|0|33|claras,clara,claras de huevo
Tortilla francesa|170|11.5|0.7|13.5|0|120|tortilla
Tortilla de patatas|190|6|13|12.5|1.5|150|tortilla de patata,tortilla española,pincho de tortilla
Pechuga de pollo|150|29|0|3.5|0|150|pollo,pollo a la plancha,filete de pollo,pechuga
Muslo de pollo|205|25|0|11.5|0|130|muslos de pollo,contramuslo,contramuslos,pollo asado
Pavo a la plancha|135|28|0|2|0|150|pavo,pechuga de pavo,filete de pavo
Fiambre de pavo|105|18|2.5|2.5|0|20|jamon de pavo,pavo en lonchas,fiambre de pollo
Ternera|190|28|0|8.5|0|150|filete de ternera,filete,bistec,carne de ternera
Carne picada|235|25|0|15|0|125|picada,carne picada de ternera
Hamburguesa de carne|240|24|1|15.5|0|120|hamburguesa casera
Hamburguesa completa|250|13|24|11.5|1.5|220|hamburguesa,cheeseburger,hamburguesa con queso
Lomo de cerdo|180|28|0|7.5|0|120|lomo,cerdo,filete de cerdo,cinta de lomo
Chuleta de cerdo|250|26|0|16|0|150|chuletas,chuleta
Cordero|260|25|0|18|0|150|chuletas de cordero
Salchichas|280|13|2.5|24|0|50|salchicha,frankfurt
Albóndigas|210|14|8|13.5|1|180|albondiga
Croquetas|230|7|21|13|1|35|croqueta
Jamón serrano|240|31|0.5|13|0|20|jamon,jamon iberico
Jamón cocido|120|19|1.5|4.2|0|20|jamon york,york
Chorizo|440|24|2|37.5|0|20|
Salchichón|440|26|2|36.5|0|15|fuet,salami
Bacon|400|30|1|31|0|20|beicon,panceta
Atún en lata natural|110|25|0|1|0|56|atun al natural,lata de atun,atun,atun en lata
Atún en aceite escurrido|190|26|0|9.5|0|56|atun en aceite,atun con aceite
Salmón|205|21.5|0|13|0|150|salmon a la plancha,filete de salmon
Salmón ahumado|180|22|0.5|10|0|40|
Merluza|90|18|0|2|0|170|pescado,pescado blanco,bacalao,lubina,dorada,pescadilla
Sardinas|205|24.5|0|11.8|0|80|sardina,caballa,boquerones
Gambas|95|21|0.5|1|0|100|gamba,langostinos,langostino
Calamares a la romana|215|14|16|10.5|0.8|150|calamares fritos,calamares
Mejillones|95|15|4|2.2|0|100|mejillon
Tofu|125|13|2|7.5|1|125|
Heura o soja texturizada|150|19|7|4|5|125|heura,soja texturizada,seitan,tempeh
Leche entera|63|3.2|4.7|3.5|0|200|
Leche semidesnatada|46|3.3|4.8|1.6|0|200|leche,vaso de leche
Leche desnatada|35|3.4|4.9|0.2|0|200|
Bebida de avena|45|0.8|7.5|1.3|0.8|200|leche de avena
Bebida de soja|40|3.2|2.5|1.9|0.5|200|leche de soja
Bebida de almendras|22|0.5|2.4|1.1|0.3|200|leche de almendras
Yogur natural|61|3.6|4.7|3.1|0|125|yogur,yogures,yogurt,yogur blanco
Yogur griego|115|4.5|4.5|9|0|125|griego
Yogur desnatado|42|4.5|5.5|0.2|0|125|yogur 0
Yogur de sabores|85|3.3|13|2.2|0|125|yogur azucarado,yogur de fresa
Yogur proteico|65|10|4.5|0.5|0|150|yogur de proteinas,skyr,pudin proteico
Kéfir|60|3.4|4.5|3.2|0|200|
Queso fresco batido|48|8|3.8|0.1|0|150|queso batido,batido 0
Queso fresco|170|12|3|12.5|0|60|queso de burgos,requeson
Queso curado|400|26|1|33|0|30|queso,queso semicurado,manchego,parmesano
Queso en lonchas|290|20|3|22|0|20|loncha de queso,havarti,gouda,queso tierno
Mozzarella|245|18|2|18.5|0|60|
Queso de untar|240|6|4|22.5|0|25|philadelphia,crema de queso
Natillas|120|3.5|18|3.8|0|125|flan,arroz con leche
Proteína en polvo|390|78|7|5.5|1|30|batido de proteinas,batido de proteina,whey,scoop,proteina,batido proteico
Proteína vegetal en polvo|385|75|7|6|5|30|proteina vegana,proteina de guisante,proteina vegetal
Pan blanco|265|8.8|52|1.8|2.8|40|pan,barra de pan,pan de barra,tostada,tostadas,rebanada de pan
Pan integral|245|9.5|43|2.8|7|40|tostada integral,tostadas integrales,tostadas de pan integral
Pan de molde|260|8.5|47|3.8|3.5|28|pan bimbo
Bocadillo de jamón|270|15|37|6.5|2|180|bocadillo de jamon serrano
Bocadillo mixto|275|13|36|8.5|2|200|bocadillo,bocata
Sándwich mixto|270|14|27|11.5|1.5|140|sandwich,bikini
Tortitas de maíz o arroz|385|8|80|3|3.5|8|tortitas de arroz,tortitas de maiz,tortitas,tortita
Tortilla de trigo|310|8|51|7.8|3|60|fajita,wrap,tortillas de trigo
Cereales de desayuno|375|7.5|82|1.5|4|40|cereales,corn flakes
Muesli o granola|430|10|62|14.5|8|45|muesli,granola
Copos de avena|375|13.5|59|7|10|50|avena,gachas,porridge
Galletas María|435|7|74|12.5|2.5|6|galletas,galleta
Galletas de chocolate|490|6|64|23|3|13|cookies,galletas con chocolate
Croissant|410|8|45|21.5|2.5|60|cruasan,napolitana
Magdalena|400|6|48|20.5|1.2|40|magdalenas,muffin,bizcocho
Donut|430|6|48|23.5|1.5|55|donuts,bolleria,bollo
Churros|370|5|42|20|2|25|churro
Arroz cocido|130|2.6|28.5|0.3|0.5|180|arroz,arroz blanco
Arroz en crudo|355|7|78.5|0.8|1.3|70|arroz crudo
Arroz integral cocido|120|2.7|25|1|1.8|180|arroz integral
Paella|160|8|21|4.8|1|300|arroz con pollo
Pasta cocida|145|5.2|28.5|0.9|1.8|200|pasta,noquis,macarrones,espaguetis,espagueti,fideos,tallarines
Pasta en crudo|355|12.5|71|1.6|3.2|80|pasta cruda
Pasta boloñesa|155|7.5|19|5.2|1.8|300|macarrones con carne,espaguetis bolonesa,lasana,macarrones con chorizo
Pasta carbonara|200|7.5|21|9.3|1.3|300|espaguetis carbonara,macarrones carbonara
Quinoa cocida|120|4.4|20|1.9|2.8|180|quinoa,cuscus,cous cous
Patata cocida|80|2|17.5|0.1|1.8|200|patata,patatas,patatas cocidas,patata asada,pure de patatas,patatas asadas
Patatas fritas|290|3.4|36|14|3.3|150|patata frita
Patatas de bolsa|540|6|50|34.5|4.5|40|patatas fritas de bolsa,bolsa de patatas
Boniato|90|2|19|0.2|3|200|batata
Lentejas cocidas|115|8.5|17|0.6|7|200|lentejas en ensalada
Lentejas guisadas|125|7|14|4|4.5|350|lentejas,lentejas con chorizo,potaje
Garbanzos cocidos|145|8|20|2.6|6.5|200|garbanzos
Cocido|160|10|11.5|8|3|400|cocido madrileno
Alubias cocidas|115|7.8|16.5|0.6|7|200|alubias,judias blancas,judias pintas
Fabada|165|8|12.5|9|4|350|
Hummus|250|7|13|18.5|5.5|50|
Guisantes|80|5.5|11|0.5|5|120|
Ensalada mixta sin aliñar|22|1.2|3.2|0.2|1.6|150|ensalada,ensalada mixta,ensalada verde,lechuga
Ensalada César|155|8|7|10.8|1.2|250|ensalada cesar
Tomate|20|0.9|3.5|0.2|1.2|120|tomates,tomate triturado
Verdura cocida|35|2.2|4.5|0.4|3|200|verdura,verduras,brocoli,judias verdes,espinacas,calabacin,coliflor,verduras a la plancha,esparragos,pimientos,champinones,setas
Zanahoria|37|0.9|7|0.2|2.8|80|zanahorias
Pepino|14|0.7|2.2|0.1|0.6|100|
Cebolla|37|1.1|7.5|0.1|1.7|60|
Maíz dulce|95|3|18|1.3|2.4|70|maiz
Gazpacho|45|0.8|4|2.8|0.8|250|salmorejo ligero
Salmorejo|110|2|9.5|7|1|250|
Crema de verduras|50|1.3|5.5|2.4|1.4|300|pure de verduras,crema de calabacin,crema de calabaza,sopa de verduras
Sopa de fideos|40|2|6|0.8|0.4|300|sopa,caldo con fideos
Caldo|8|0.8|0.5|0.3|0|250|
Pisto|75|1.3|5.5|5|1.8|200|
Aguacate|165|1.9|1.9|15.5|6.5|80|aguacates,guacamole
Aceitunas|155|1.1|1|16|3|30|aceituna
Aceite de oliva|884|0|0|100|0|10|aceite,chorro de aceite,aove
Mantequilla|740|0.6|0.6|82|0|10|margarina
Mayonesa|690|1|2|75|0|15|alioli
Kétchup|105|1.3|24|0.2|0.6|15|ketchup,salsa barbacoa,salsa barbacoa
Tomate frito|80|1.5|9|4|1.5|60|salsa de tomate
Pesto|460|5|6|46|2|25|
Plátano|92|1.1|20|0.3|2|120|platanos,banana,bananas
Manzana|52|0.3|12|0.2|2.2|170|manzanas,pera,peras
Naranja|45|0.9|9|0.2|2.2|170|naranjas,mandarina,mandarinas
Fresas|33|0.7|5.7|0.3|2|150|fresa,frutos rojos,arandanos,frambuesas
Uvas|70|0.7|16|0.2|0.9|120|uva
Kiwi|60|1.1|11|0.5|3|80|kiwis
Melón o sandía|32|0.7|7|0.2|0.7|200|melon,sandia
Melocotón|42|0.9|9|0.2|1.5|150|melocotones,nectarina,albaricoque,ciruela,ciruelas
Piña|52|0.5|12|0.1|1.4|150|pina
Fruta variada|52|0.7|11.5|0.2|1.9|150|fruta,pieza de fruta,macedonia
Dátiles|290|2.2|68|0.3|8|10|datil,pasas,orejones
Frutos secos|615|20|13|52.5|7.5|30|nueces,almendras,anacardos,avellanas,cacahuetes,pistachos,pipas,mezcla de frutos secos
Crema de cacahuete|610|25|14|50|7|20|mantequilla de cacahuete
Semillas|500|18|10|38|28|10|chia,semillas de chia,lino
Chocolate negro|570|8|36|43|11|20|chocolate,onza de chocolate
Chocolate con leche|540|7|57|31|2|20|chocolatina,bombon,bombones
Crema de cacao|540|6|57|31|3|20|nocilla,nutella
Miel|315|0.4|78|0|0|10|mermelada,sirope
Azúcar|400|0|100|0|0|8|sobre de azucar
Helado|205|3.5|24|10.5|0.7|80|helados
Tarta|340|5|39|18|1|110|pastel,tarta de queso
Gominolas|335|5|78|0.3|0|40|chuches,caramelos
Barrita de proteínas|365|33|34|12|6|50|barrita proteica,barrita de proteina
Barrita de cereales|410|6|68|12|4|25|barrita
Palomitas|440|9|52|20|10|40|
Pizza|255|11|30|10|2|300|pizza margarita,pizza de jamon
Kebab|215|12|19|10|1.5|350|doner,durum
Nuggets|270|15|16|16|1|18|nugget
Empanada|300|9|31|15.5|1.7|130|empanadilla,empanadillas
Sushi|145|5.5|25|2.3|0.7|30|makis,maki,nigiri
Tacos|210|11|20|9.5|2.5|110|taco,burrito
Café solo|2|0.1|0.2|0|0|50|cafe,te,infusion,cafe americano
Café con leche|38|2.5|3.7|1.3|0|200|cortado,capuchino,cafe con leche semidesnatada
Leche con cacao|75|3.4|11.5|1.7|0.6|220|colacao,cola cao,nesquik,leche con colacao
Agua|0|0|0|0|0|250|agua con gas
Refresco|42|0|10.5|0|0|330|cocacola,coca cola,fanta,refrescos,lata de refresco
Refresco sin azúcar|1|0|0.1|0|0|330|coca cola zero,cocacola zero,refresco zero,coca zero
Zumo|45|0.6|10|0.1|0.2|200|zumo de naranja,zumos
Bebida isotónica|25|0|6.2|0|0|500|aquarius,gatorade,powerade
Bebida energética|45|0|11|0|0|250|monster,red bull
Cerveza|42|0.4|3.5|0|0|330|cervezas,cana,canas,tercio
Cerveza sin alcohol|22|0.4|4.8|0|0|330|
Vino|82|0.1|2.5|0|0|150|copa de vino,copas de vino,vinos
Combinado con refresco|75|0|7|0|0|300|cubata,gin tonic,copa,copas`;
const plain=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=s=>plain(s).replace(/(\d)[.,](\d)/g,'$1.$2').replace(/(\d)\s*(kg|g|gr|gramos|ml|cl|l)\b/g,'$1 $2').replace(/(\d+)\/(\d+)/g,(m,a,b)=>a/b||m).replace(/[^a-z0-9.\n,;+]+/g,' ').replace(/([,;+\n])/g,' $1 ').replace(/\.(?!\d)/g,' ').trim().split(/ +/).filter(Boolean);
const LIST=RAW.split('\n').map(l=>{const [name,kcal,p,c,f,fib,g,al]=l.split('|');return {name,kcal:+kcal,p:+p,c:+c,f:+f,fib:+fib,g:+g,al:al?al.split(','):[]}});
const IDX=new Map();let LONG=1;
for(const f of LIST)for(const a of [f.name,...f.al]){const k=words(a).join(' ');if(!IDX.has(k))IDX.set(k,f);LONG=Math.max(LONG,k.split(' ').length)}
const NUM={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,doce:12,medio:.5,media:.5,par:2,doble:2};
const UNIT={g:1,gr:1,gramo:1,gramos:1,ml:1,cl:10,kg:1000,l:1000,litro:1000,cucharada:12,cucharadas:12,cucharadita:5,cucharaditas:5,vaso:200,vasos:200,taza:200,tazas:200,punado:30,punados:30,loncha:20,lonchas:20,rebanada:40,rebanadas:40,onza:10,onzas:10,chorrito:5,botella:500};
const SIZE={grande:1.4,grandes:1.4,pequeno:.65,pequena:.65,pequenos:.65,pequenas:.65,poco:.5,mucho:1.5,mucha:1.5};
const SKIP=new Set('de del con y e a la el los las al en sin mas sobre tipo para o plato platos bol racion raciones lata latas trozo trozos pieza piezas unidad unidades me he comido tomado desayuno comida cena merienda luego despues tambien algo casero casera natural fresco fresca plancha horno hervido cocido cocida asado asada frito frita fritos fritas salteado salteada rehogado salsa aliño alino aliñada alinada entero entera cada uno sopera vacio tibio caliente frio fria copos hoy ayer'.split(' '));
const item=(f,g)=>{const k=g/100,r=n=>Math.round(n*k*10)/10;return {name:f.name,g:Math.round(g),kcal:Math.round(f.kcal*k),p:r(f.p),c:r(f.c),f:r(f.f),fib:r(f.fib)}};
function parse(text,a={}){
  // «tortilla de dos huevos» es una sola cosa
  text=plain(text).replace(/tortilla(?: francesa)? de (\d+|un|dos|tres|cuatro) huevos?/g,(m,x)=>`${(NUM[x]||+x)*65} g de tortilla francesa`);
  const w=words(text),items=[],miss=[];let n=null,u=null,sz=1,neg=false;
  const reset=()=>{n=u=null;sz=1;neg=false};
  for(let i=0;i<w.length;){
    if(/^[,;+\n]$/.test(w[i])){reset();i++;continue}
    let f=null,len=0;
    for(let L=Math.min(LONG,w.length-i);L>0;L--){const x=IDX.get(w.slice(i,i+L).join(' '));if(x){f=x;len=L;break}}
    if(f&&!(len===1&&UNIT[w[i]]&&w[i+1]==='de')){
      i+=len;while(SIZE[w[i]]){sz*=SIZE[w[i]];i++}
      // «pollo 200 g»: cantidad escrita detrás
      if(n==null&&/^\d/.test(w[i]||'')&&UNIT[w[i+1]]){n=+w[i];u=UNIT[w[i+1]];i+=2}
      if(!neg)items.push(item(f,Math.min(3000,(u?(n??1)*u:(n??1)*f.g)*sz)));
      reset();continue;
    }
    const x=w[i];
    if(/^\d/.test(x))n=+x;else if(NUM[x]!=null&&!(n!=null&&NUM[x]===1))n=x==='media'||x==='medio'?(n&&n>=1&&w[i-1]==='y'?n+.5:.5):NUM[x];else if(UNIT[x])u=UNIT[x];else if(SIZE[x])sz*=SIZE[x];else if(x==='sin')neg=true;else if(!SKIP.has(x)&&x.length>2)miss.push(x);
    i++;
  }
  // Aceite de cocinar si se dice cómo se ha hecho y no se menciona el aceite.
  const t=' '+plain(text)+' ',oil=({poco:5,mucho:20}[a.oil]||10)*(/ plancha/.test(t)?.5:1);
  if(items.length&&!items.some(i=>/Aceite/.test(i.name))&&/ (plancha|salteado|salteada|rehogad[oa]|pisto|frit[oa]s?|revueltos?)[ ,.]/.test(t)&&!/patatas? fritas?|tomate frito/.test(t))items.push(item(IDX.get('aceite'),oil));
  return {items,miss,note:miss.length?`No conozco: ${[...new Set(miss)].join(', ')}. Añádelo con el buscador o a mano.`:'Raciones habituales donde no has puesto cantidad. Corrige los gramos si los sabes.'};
}
const find=s=>IDX.get(words(s).join(' '))||LIST.find(f=>plain(f.name).startsWith(plain(s).trim())&&plain(s).trim().length>2);
// Producto envasado por código de barras. Solo se envía el número.
async function barcode(code){
  const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_es,nutriments,serving_quantity`);
  if(!r.ok)return null;const p=(await r.json()).product,n=p?.nutriments;if(!n||n['energy-kcal_100g']==null)return null;
  const v=k=>Math.max(0,+n[k+'_100g']||0);
  return item({name:String(p.product_name_es||p.product_name||'Producto').slice(0,80),kcal:v('energy-kcal'),p:v('proteins'),c:v('carbohydrates'),f:v('fat'),fib:v('fiber')},+p.serving_quantity>0&&+p.serving_quantity<=1000?+p.serving_quantity:100);
}
// Para usar la IA de cada uno: se copian estas instrucciones y se pega aquí la respuesta.
const PROMPT=`Mira la foto de mi comida y estima lo que hay en el plato. Responde solo con una línea por alimento, sin nada más, con este formato y separado por punto y coma:
alimento; gramos; kcal; proteínas; hidratos; grasas; fibra
Los valores son para la cantidad total que ves, no por 100 g. Incluye el aceite y las salsas si se ven. Usa punto para los decimales. Ejemplo:
Arroz cocido; 180; 234; 4.7; 51; 0.5; 0.9`;
function fromAi(text){
  const out=[];
  // Si se pegan las propias instrucciones, su ejemplo no es una comida.
  text=String(text).replace(/\r/g,'').replace(PROMPT,'');
  for(const l of text.slice(0,20000).split('\n')){
    const c=l.trim().replace(/^\||\|$/g,'').split(l.includes(';')?';':'|').map(x=>x.replace(/[*`]/g,'').trim());if(c.length<6)continue;
    const n=c.slice(1,7).map(x=>{const m=x.replace(',','.').match(/\d+(\.\d+)?/);return m?+m[0]:null});
    if(!c[0]||n.slice(0,5).some(x=>x==null)||/^total/i.test(c[0]))continue;
    out.push({name:c[0].replace(/^[-•\d.)\s]+/,'').slice(0,80)||'Alimento',g:n[0],kcal:n[1],p:n[2],c:n[3],f:n[4],fib:n[5]||0});
  }
  return out.slice(0,30);
}
return {LIST,parse,find,item,barcode,PROMPT,fromAi};
})();
if(typeof window!=='undefined')window.Foods=Foods;
if(typeof module!=='undefined')module.exports=Foods;
