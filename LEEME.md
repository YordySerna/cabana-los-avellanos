# Cabaña y Vivero Los Avellanos — Loncoche

Sitio estático de una sola página. HTML + CSS + JavaScript vanilla, con GSAP,
ScrollTrigger y Lenis desde CDN. Sin build, sin npm, sin frameworks.

```
index.html          todo el contenido, escrito en el HTML
assets/css/site.css estilos, temas claro/oscuro, sistema de máscaras de fotos
assets/css/lqip.css placeholders borrosos de 20px, generados desde las fotos
assets/js/site.js   Lenis + GSAP ScrollTrigger, calendario, galería, reserva
assets/img/         fotos optimizadas (JPEG, con variante -sm para móvil)
imagenes/           capturas originales tal como llegaron (NO se sube: ~5,9 MB)
```

## Ver el sitio localmente

Las rutas son relativas, así que hace falta un servidor — no sirve abrir
`index.html` con doble clic.

```bash
python -m http.server 5173
```

Y abrir `http://localhost:5173`.

## Qué tiene

- Alternancia de tema claro/oscuro por sección, interpolada con `@property`
  y disparada por scroll: el cambio de color es un cross-fade, nunca un corte.
- Niebla generativa en canvas (200×120 px reales, estirada y desenfocada por
  CSS) en vez de una librería de partículas.
- Las fotos se disuelven en el fondo con `mask-image` por capas, no se
  recortan en un rectángulo con borde.
- Calendario de reservas propio, con rango de fechas, que arma el mensaje
  y lo abre directo en WhatsApp — sin backend ni motor de reservas.
- Respeta `prefers-reduced-motion` en todo el sitio.
