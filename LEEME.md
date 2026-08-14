# Cabaña y Vivero Los Avellanos — Loncoche

Sitio estático de una sola página. HTML + CSS + JavaScript clásico, patrón IIFE.
**Sin build, sin npm, sin frameworks y sin librerías de terceros.**

```
index.html          todo el contenido, escrito en el HTML
assets/css/site.css estilos, temas claro/oscuro, fundido de las fotos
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

- Alternancia de tema claro/oscuro por sección, interpolada con `@property`
  y disparada por scroll: el cambio de color es un cross-fade, nunca un corte.
- Niebla generativa en canvas (200×120 px reales, estirada y desenfocada por
  CSS) en vez de una librería de partículas.
- Fondo con una foto del campo muy desenfocada, a la deriva. No descarga nada:
  reutiliza el placeholder de 20 px que `lqip.css` ya trae embebido, ampliado a
  pantalla completa. Su opacidad la fija el tema y **es un límite medido, no un
  gusto**: sobre el bosque aclara y aguanta hasta 0,275 sin bajar de AA, pero
  sobre el hueso oscurece y el texto secundario se cae a 3,6:1 con sólo 0,30.
  Los valores en uso (0,20 y 0,05) están al 80% de cada techo.
- Las fotos estructurales (hero, banda, lugar) se apagan contra el fondo con
  `mask-image`, en vez de terminar en un canto recto. Las de galería sí son
  tarjetas, con marco y sombra. Son dos registros y no se mezclan.
- Calendario de reservas propio, con rango de fechas, que arma el mensaje
  y lo abre directo en WhatsApp — sin backend ni motor de reservas.

## Dos cosas que hay que saber antes de tocar esto

### 1 · Las fotos son capturas de pantalla de ~680 px

No son fotos originales: son capturas, y miden entre 507×514 y 1129×596. Para
comparar, el hero de Certa Chile parte de 1600×900.

Eso pone un techo al diseño. Una foto a sangre en una pantalla de 1920 px
obliga a estirar 2,8× y se ve blanda, y no hay CSS que lo arregle. Por eso el
sistema actual **apaga los bordes contra el fondo**: sin un canto visible, el
ojo no tiene contra qué medir la nitidez. Si algún día llegan las fotos
originales del celular, se pueden regenerar los `assets/img` y recién ahí tiene
sentido llevar el hero a sangre completa.

El grano de `body::after` está por lo mismo: unifica temperaturas y disimula
el escalado.

### 2 · Nada se esconde sin la clase `.js`

Todo estado previo a una animación (`[data-rev]`, `[data-revela]`, las líneas
de los títulos, el blur-up de las fotos, el preloader) cuelga de `.js` en el
CSS. Esa clase la pone un script en el `<head>`, y un temporizador la quita a
los 2,5 s si `site.js` no dio señales de vida.

No es adorno. La versión anterior cargaba GSAP + ScrollTrigger + Lenis desde un
CDN y dejaba los estados ocultos en el CSS sin condición: 36 elementos en
`opacity:0` con `blur(7px)`. Si el CDN tardaba o fallaba, el sitio entero
quedaba borroso y vacío, sin forma de recuperarse. Ese fue el bug que motivó
esta versión.

Dos trampas relacionadas, por si se vuelven a tocar las animaciones:

- Un elemento con `clip-path` a área cero **nunca** dispara
  `IntersectionObserver`: se bloquea solo. Por eso `[data-revela]` se observa a
  través de su `<section>`, nunca a sí mismo.
- Una custom property que contiene `var(--algo)` se resuelve en el elemento
  donde se **declara**. El degradado de la máscara está escrito en la regla que
  lo usa y no en `:root` justamente por eso.

### Sobre `prefers-reduced-motion`

Se apaga lo que se mueve solo (niebla, ken burns, flotación, deslizamientos)
pero **se conservan los fundidos y los hovers**. En Windows esa preferencia
viene activada de fábrica en muchas máquinas: el clásico
`*{transition-duration:.01ms}` no atiende a una minoría, le entrega un sitio
muerto a una parte grande de las visitas.
