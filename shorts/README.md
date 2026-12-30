# Shorts animados

Motor propio (three.js) para shorts verticales de personajes de bloques. Cada episodio es una carpeta: `guion.json` (por frase: `s` texto, lo que va entre `*` sale en amarillo; `m` sección de música; `fx` efectos con su momento; `voz` opcional) y `escena.js` (un plano por frase).

Preparar: `pip install sherpa-onnx soundfile numpy scipy`, `npm i three @fontsource/montserrat`, Playwright con Chromium y ffmpeg. Voz: `sherpa-onnx-supertonic-3-tts-int8-2026-05-11` (modelo OpenRAIL-M), de las releases `tts-models` de k2-fsa/sherpa-onnx.

1. `python voz.py ep01 <carpeta_voz> <salida>`: voz, música, efectos y tiempos.
2. `node render.cjs ep01 <salida> <node_modules> 0.45,0.95`: imágenes de muestra de cada plano.
3. `node render.cjs ep01 <salida> <node_modules>`: `video.mp4` final (unos 3 minutos).
