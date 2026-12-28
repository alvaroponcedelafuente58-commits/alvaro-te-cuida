// Explicaciones: cómo se hace cada ejercicio y cómo medirse con una cinta.
window.Guide=(()=>{
const HOW=[
[/prensa/i,'Pies a la anchura de los hombros. Baja hasta donde puedas sin despegar la espalda baja del respaldo y empuja con todo el pie.'],
[/silla/i,'Siéntate despacio, roza la silla y levántate sin impulso. Si es fácil, cruza los brazos.'],
[/sentadilla/i,'Pies algo más abiertos que las caderas. Baja como si te sentaras, con el pecho alto y los talones en el suelo.'],
[/puente|hip thrust/i,'Boca arriba, rodillas dobladas. Sube la cadera apretando los glúteos, sin arquear la espalda, y baja despacio.'],
[/peso muerto/i,'Rodillas algo dobladas. Lleva la cadera hacia atrás con la espalda recta y el peso cerca de las piernas. Sube apretando glúteos.'],
[/zancada/i,'Da un paso largo y baja en vertical. La rodilla de delante sigue la línea del pie.'],
[/lateral de pierna/i,'De lado en el suelo, sube la pierna de arriba recta, sin girar la cadera, y baja lento.'],
[/curl femoral en/i,'Ajusta el rodillo sobre los talones. Dobla las rodillas sin levantar la cadera y vuelve despacio.'],
[/curl femoral/i,'Boca arriba, talones sobre una toalla y cadera alta. Desliza los talones lejos y vuelve.'],
[/cu[áa]driceps/i,'Extiende las rodillas sin golpe final y baja en tres segundos.'],
[/talones/i,'Sube todo lo que puedas, para un segundo arriba y baja lento.'],
[/contra la pared/i,'Manos en la pared a la altura del pecho. Baja el pecho con el cuerpo recto y empuja.'],
[/flexiones|fondos/i,'Cuerpo recto de cabeza a pies. Baja con control y los codos a unos 45 grados. Con las manos en un banco es más fácil.'],
[/press de pecho|press de banca|inclinado/i,'Hombros atrás y abajo. Baja hasta la altura del pecho y empuja sin levantar los hombros.'],
[/press de hombro/i,'Abdomen firme. Sube por encima de la cabeza sin arquear la espalda y baja hasta las orejas.'],
[/laterales/i,'Peso ligero. Sube los brazos hasta la altura de los hombros con los codos algo doblados.'],
[/rotaci[óo]n/i,'Codo pegado al costado, doblado a 90 grados. Gira el brazo hacia fuera despacio.'],
[/jal[óo]n|dominadas/i,'Tira llevando los codos hacia abajo y saca el pecho. Vuelve despacio hasta estirar los brazos.'],
[/remo/i,'Espalda recta. Lleva los codos hacia atrás juntando los omóplatos, sin balancearte.'],
[/b[íi]ceps/i,'Codos quietos junto al cuerpo. Sube sin balancearte y baja en dos o tres segundos.'],
[/tr[íi]ceps/i,'Codos pegados. Estira los brazos del todo y vuelve despacio.'],
[/plancha/i,'Apoya antebrazos y pies. Aprieta abdomen y glúteos y no dejes caer la cadera. Respira.'],
[/bicho/i,'Boca arriba, brazos y rodillas arriba. Estira brazo y pierna contrarios sin despegar la espalda baja.']];
const MORE=['Sentadilla con barra','Press de banca','Press inclinado con mancuernas','Peso muerto','Dominadas','Hip thrust','Extensión de cuádriceps','Elevaciones laterales','Fondos en paralelas','Remo con barra','Plancha lateral'];
const tape=`<svg viewBox="0 0 380 250" role="img" aria-label="Dónde colocar la cinta: cuello, cintura y cadera" style="width:100%;max-width:420px"><g fill="var(--ink)"><circle cx="110" cy="30" r="21"/><path d="M99 48h22v17q34 3 42 18l15 62-13 4-18-46-3 22q-4 14 2 28 8 22 6 45H68q-2-23 6-45 6-14 2-28l-3-22-18 46-13-4 15-62q8-15 42-18z"/><path d="M70 196h37l-4 52H80zM113 196h37l-10 52h-23z"/></g><g stroke="#ffd60a" stroke-width="6" stroke-linecap="round"><path d="M98 57h24M75 128h70M69 170h82"/></g><g stroke="var(--ink)" stroke-width="1.5"><path d="M128 57h62M151 128h39M157 170l33 7"/></g><g fill="var(--ink)" font-family="Barlow,sans-serif" font-size="14"><text x="196" y="54" font-weight="700">Cuello</text><text x="196" y="71">justo bajo la nuez</text><text x="196" y="125" font-weight="700">Cintura</text><text x="196" y="142">hombres: por el ombligo</text><text x="196" y="156">mujeres: lo más estrecho</text><text x="196" y="181" font-weight="700">Cadera, solo mujeres</text><text x="196" y="198">por la parte más ancha</text></g></svg>`;
return {how:n=>HOW.find(([r])=>r.test(n))?.[1]||'',MORE,tape};
})();
