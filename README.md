# Álvaro te cuida

App de alimentación y entreno. No tiene IA propia ni servidor: los datos de cada persona se guardan en su dispositivo. Para fotos de comida, cada persona puede usar su propia IA.

- `calc.js`: cálculos del plan (calorías, macros, rutina).
- `foods.js`: tabla de alimentos y lector de frases. Para añadir un alimento, copia una línea y cambia los valores por 100 g.
- `suggest.js`: menús e ideas. `guide.js`: cómo se hace cada ejercicio y cómo medirse.
- `scan.js` y `ocr/`: lectura de la hoja del InBody en el propio dispositivo (Tesseract.js, licencia Apache 2.0).
- `local.js`: guardado en el dispositivo y copia de seguridad.
- `app.js`: pantallas. `style.css`: aspecto. `sw.js`: uso sin conexión.

Para actualizarla, sube los archivos cambiados: cada persona recibe la versión nueva al abrir la app con conexión.
No cambies la dirección web: los datos guardados pertenecen a esa dirección y no pasan a otra.

Al buscar un código de barras se envía solo ese número a Open Food Facts (datos con licencia ODbL).
