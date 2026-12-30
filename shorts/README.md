# Shorts animados

Motor propio (three.js) para shorts verticales de personajes de bloques. Cada episodio es una carpeta: `guion.json` (frases; lo que va entre `*` sale en amarillo) y `escena.js` (un plano por frase).

Preparar: `pip install piper-tts soundfile numpy`, `npm i three @fontsource/montserrat`, Playwright con Chromium y ffmpeg. Voz: `vits-piper-es_ES-davefx-medium` (CC0), de las releases `tts-models` de k2-fsa/sherpa-onnx.

1. `python voz.py ep01 <carpeta_voz> <salida>`: voz, música, efectos y tiempos.
2. `node render.cjs ep01 <salida> <node_modules> 0.45,0.95`: imágenes de muestra de cada plano.
3. `node render.cjs ep01 <salida> <node_modules>`: `video.mp4` final (unos 3 minutos).
