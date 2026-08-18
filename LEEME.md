# Cabaña y Vivero Los Avellanos — Loncoche

Sitio estático de una sola página. HTML + CSS + JavaScript clásico, patrón IIFE.
**Sin build, sin npm, sin frameworks y sin librerías de terceros.**

```
index.html          todo el contenido, escrito en el HTML
assets/css/site.css estilos, el marco de las fotos, las entradas
assets/css/lqip.css placeholders borrosos de 20px, generados desde las fotos
assets/js/site.js   animaciones, calendario, galería, reserva
assets/img/         fotos optimizadas (JPEG, con variante -sm para móvil)
imagenes/           capturas originales tal como llegaron (NO se sube: ~5,9 MB)
serve.ps1           servidor local (esta máquina no tiene Python ni Node)
```

## Ver el sitio localmente

Las rutas son relativas, así que hace falta un servidor — no sirve abrir
`index.html` con doble clic.

```bash
powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8768
```

Y abrir `http://localhost:8768`.

## Qué tiene

- **Un solo ambiente**: el verde del bosque de arriba a abajo. La variación de
  tono no la da cambiar de color por sección, sino las dos capas que van
  detrás del contenido.
- Niebla generativa en canvas (200×120 px reales, estirada y desenfocada por
  CSS) en vez de una librería de partículas.
- Fondo con una foto del campo muy desenfocada, a la deriva. No descarga nada:
  reutiliza el placeholder de 20 px que `lqip.css` ya trae embebido, ampliado a
  pantalla completa. Su opacidad (`--fondo-alfa: 0.22`) **es un límite medido,
  no un gusto**: el promedio de la imagen es un oliva que sobre el verde
  aguanta hasta 0,275 sin bajar de AA. Se usa el 80% de ese techo.
- **Una regla para las fotos, y se dice en una frase**: si la foto es una pieza
  que se mira, va encapsulada; si la foto *es* la página, va a sangre. Hay
  exactamente dos a sangre, las dos con texto encima — la banda del campo, que
  cruza la ventana de lado a lado, y el hero bajo 1024 px, donde la foto deja
  de ser una columna al lado y pasa a ser el fondo del titular. Esas dos se
  apagan con un degradado en vez de terminar en un canto recto. Las otras nueve
  llevan la cápsula: mismo radio, un hilo de borde con el canto de arriba
  encendido, sombra en dos capas y una flotación de 8 px cada 7 s.
  Marco y máscara son excluyentes: un borde de 1px bajo una máscara se
  desvanece a la mitad y se ve sucio.
- **Las fotos caen y se acomodan**: entran desde arriba o desde un costado, se
  pasan unos píxeles y vuelven. Va con `@keyframes` y no con transición porque
  una transición sólo sabe ir de A a B en línea recta y no puede pasarse.
- Calendario de reservas propio, con rango de fechas, que arma el mensaje
  y lo abre directo en WhatsApp — sin backend ni motor de reservas.

## Dos cosas que hay que saber antes de tocar esto

### 1 · Las fotos son capturas de pantalla de ~680 px

No son fotos originales: son capturas, y miden entre 507×514 y 1129×596. Para
comparar, el hero de Certa Chile parte de 1600×900.

Eso pone un techo al diseño. Una foto a sangre en una pantalla de 1920 px
obliga a estirar 2,8× y se ve blanda, y no hay CSS que lo arregle. Por eso sólo
dos van a sangre, y las dos con el truco que lo disimula: sin un canto visible,
el ojo no tiene contra qué medir la nitidez. Las demás están encapsuladas y con
aire alrededor, así que ninguna se estira más allá de su columna. Si algún día
llegan las fotos originales del celular, se pueden regenerar los `assets/img` y
recién ahí tiene sentido probar tamaños más grandes.

El grano de `body::after` está por lo mismo: unifica temperaturas y disimula
el escalado.

### 2 · Nada se esconde sin la clase `.js`

Todo estado previo a una animación (`[data-rev]`, `[data-entra]`, las líneas
de los títulos, el blur-up de las fotos, el preloader) cuelga de `.js` en el
CSS. Esa clase la pone un script en el `<head>`, y un temporizador la quita a
los 2,5 s si `site.js` no dio señales de vida.

No es adorno. La versión anterior cargaba GSAP + ScrollTrigger + Lenis desde un
CDN y dejaba los estados ocultos en el CSS sin condición: 36 elementos en
`opacity:0` con `blur(7px)`. Si el CDN tardaba o fallaba, el sitio entero
quedaba borroso y vacío, sin forma de recuperarse. Ese fue el bug que motivó
esta versión.

Tres trampas relacionadas, por si se vuelven a tocar las animaciones:

- `clip-path` recorta la caja **entera**, y la sombra vive fuera de la caja.
  Incluso quieto en `inset(0 0 0 0)` —el estado final— la sombra queda cortada
  al ras del canto. Por eso las entradas se hacen con `transform` y no con
  recortes. De paso desaparece la trampa vieja: un elemento recortado a área
  cero **nunca** dispara `IntersectionObserver` y había que observar la
  `<section>` que lo contenía.
- `flotar` usa `translate`, el hover usa `scale` y la entrada usa `transform`.
  Son tres propiedades distintas y se componen en ese orden, así que ninguna
  pisa a la otra. Con un solo `transform` para las tres habría que elegir una.
- La regla de la entrada declara **las dos** animaciones (`flotar` y la que
  corresponda) en la misma lista. Si declarara sólo la de entrada, le ganaría
  por especificidad a la del marco y la flotación no volvería a arrancar.

### Sobre `prefers-reduced-motion`

Se apaga lo que se mueve solo (niebla, ken burns, flotación, deslizamientos)
pero **se conservan los fundidos y los hovers**. En Windows esa preferencia
viene activada de fábrica en muchas máquinas: el clásico
`*{transition-duration:.01ms}` no atiende a una minoría, le entrega un sitio
muerto a una parte grande de las visitas.
