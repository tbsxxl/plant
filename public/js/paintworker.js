/* Impasto-Skizzenbuch – rechnet den scharfen Zoom-Ausschnitt im Hintergrund */
importScripts('data.js', 'engine.js');
onmessage = e => { const m = e.data, img = paint(m.d, m.W, m.excl, m.vp); postMessage({key:m.key, w:img.width, h:img.height, buf:img.data.buffer}, [img.data.buffer]); };
