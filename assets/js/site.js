/* ══════════════════════════════════════════════════════════════════
   CABAÑA Y VIVERO LOS AVELLANOS — site.js (v3)
   ──────────────────────────────────────────────────────────────────
   Sin librerías. JavaScript clásico, patrón IIFE, ningún import.

   La v2 cargaba GSAP + ScrollTrigger + Lenis desde un CDN y decía
   tolerar su ausencia. No la toleraba: los estados ocultos vivían en
   el CSS sin condición, así que si las librerías no llegaban, los 36
   elementos con [data-rev] se quedaban en opacity:0 con blur(7px) y
   el sitio entero se veía borroso y vacío. Eso es lo que se arregló.

   Ahora el reparto es:
     · el CSS declara CÓMO se ve y cuánto dura cada transición,
       y esconde sólo bajo la clase .js;
     · este archivo decide CUÁNDO, poniendo clases;
     · si este archivo no corre, un temporizador en el <head> quita
       .js a los 2,5 s y la página se ve completa, sólo que quieta.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const CONFIG = {
    whatsapp: '56954000422',   // ⚠ confirmar antes de publicar
    maxHuespedes: 8,
    minNoches: 1
  };

  const $  = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Señal de vida para el script del <head>: mientras no exista, un
     temporizador de 2,5 s quita la clase .js y destapa todo. Se pone
     acá arriba, apenas el IIFE arranca, y no al final: si algo revienta
     más abajo, igual queremos que la página se vea. */
  window.__avellanosVivo = true;

  /* Un solo observador para todo lo que se revela una vez. Antes esto
     lo hacía ScrollTrigger; son 15 líneas y no 60 KB de CDN.
     `once` de verdad: al disparar deja de observar. */
  const obsRevelar = new IntersectionObserver((entradas, obs) => {
    entradas.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-on');
      obs.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });

  /* Observa `objetivo`, pero la clase la recibe `marcar`.
     Existe por la trampa del clip-path: un elemento recortado a área
     cero nunca "entra" en pantalla, así que jamás dispararía si se
     observara a sí mismo. En esos casos se observa al padre. */
  function revelar(marcar, objetivo) {
    if (!marcar) return;
    const disparador = objetivo || marcar;
    if (disparador === marcar) { obsRevelar.observe(marcar); return; }
    const obs = new IntersectionObserver((ent, o) => {
      ent.forEach(e => {
        if (!e.isIntersecting) return;
        marcar.classList.add('is-on');
        o.disconnect();
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    obs.observe(disparador);
  }


  /* ═══════════════════════════════════════════════════════════════
     1 · TEMAS — el cross-fade entre secciones
     Las variables están registradas con @property, así que basta con
     escribirlas en :root y el navegador interpola el color. Aquí sólo
     decidimos CUÁNDO cambiarlas: cuando una sección cruza la mitad de
     la pantalla. Se usa IntersectionObserver (no GSAP) para que el
     tema funcione aunque el CDN esté caído.
     ═══════════════════════════════════════════════════════════════ */
  const TEMAS = {
    oscuro: { bg:'#0E1310', ink:'#EFE9DC', ink2:'#99A08D', acento:'#D8C9AE',
              fill:'rgba(239,233,220,.07)', fill2:'rgba(239,233,220,.14)',
              borde:'rgba(239,233,220,.14)', bordeVivo:'rgba(239,233,220,.30)',
              sombra:'rgba(0,0,0,.55)', estrella:'#D9A441', fondoAlfa:'0.20',
              niebla:[[128,146,104],[168,80,58],[96,116,88]], alfa:.55 },
    claro:  { bg:'#F4F0E6', ink:'#14170F', ink2:'#5C6353', acento:'#7A5433',
              fill:'rgba(20,23,15,.05)',   fill2:'rgba(20,23,15,.10)',
              borde:'rgba(20,23,15,.12)',  bordeVivo:'rgba(20,23,15,.26)',
              sombra:'rgba(20,23,15,.16)', estrella:'#9C6B14', fondoAlfa:'0.05',
              niebla:[[116,132,100],[168,80,58],[150,138,112]], alfa:.30 }
  };

  const raiz = document.documentElement;
  let temaActual = 'oscuro';

  function aplicarTema(nombre) {
    if (nombre === temaActual) return;
    temaActual = nombre;
    const t = TEMAS[nombre];
    raiz.style.setProperty('--bg', t.bg);
    raiz.style.setProperty('--ink', t.ink);
    raiz.style.setProperty('--ink2', t.ink2);
    raiz.style.setProperty('--fill', t.fill);
    raiz.style.setProperty('--fill2', t.fill2);
    raiz.style.setProperty('--acento', t.acento);
    raiz.style.setProperty('--borde', t.borde);
    raiz.style.setProperty('--borde-vivo', t.bordeVivo);
    raiz.style.setProperty('--sombra', t.sombra);
    raiz.style.setProperty('--estrella', t.estrella);
    raiz.style.setProperty('--fondo-alfa', t.fondoAlfa);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.bg);
    niebla.tenirA(t.niebla, t.alfa);   // la niebla acompaña al tema
  }

  // rootMargin -50%/-50%: la línea de disparo es el centro exacto
  const obsTema = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      if (e.isIntersecting) aplicarTema(e.target.dataset.tema);
    });
  }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });

  $$('[data-tema]').forEach(s => obsTema.observe(s));


  /* ═══════════════════════════════════════════════════════════════
     2 · NIEBLA GENERATIVA
     Seis manchas moviéndose con senos desfasados sobre un canvas de
     200×120 px REALES. Se estira a pantalla completa y el blur lo
     pone el CSS: pintamos 24 000 píxeles por frame en vez de dos
     millones. Por eso no hace falta WebGL ni three.js.
     ═══════════════════════════════════════════════════════════════ */
  const niebla = (function () {
    const cv = $('#niebla');
    if (!cv) return { tenirA(){}, arrancar(){} };

    const ctx = cv.getContext('2d', { alpha: true });
    const W = 200, H = 120;
    cv.width = W; cv.height = H;

    // Cada mancha: centro, radio, y tres frecuencias lentas distintas
    const manchas = [
      { x:.18, y:.30, r:.42, fx:.021, fy:.017, fase:0.0, c:0 },
      { x:.72, y:.22, r:.38, fx:.015, fy:.024, fase:1.7, c:1 },
      { x:.50, y:.68, r:.50, fx:.019, fy:.013, fase:3.1, c:0 },
      { x:.88, y:.72, r:.34, fx:.024, fy:.020, fase:4.4, c:2 },
      { x:.08, y:.80, r:.36, fx:.017, fy:.022, fase:5.6, c:2 },
      { x:.42, y:.05, r:.30, fx:.013, fy:.018, fase:2.4, c:1 }
    ];

    let paleta = TEMAS.oscuro.niebla.map(c => c.slice());
    let destino = paleta.map(c => c.slice());
    let alfa = TEMAS.oscuro.alfa, alfaDestino = alfa;
    let t = 0, ultimo = 0, corriendo = false;

    function tenirA(nueva, a) {
      destino = nueva.map(c => c.slice());
      alfaDestino = a;
    }

    function pintar(ahora) {
      if (!corriendo) return;
      requestAnimationFrame(pintar);

      // ~30 fps: la niebla se mueve lentísimo, 60 no aporta nada
      if (ahora - ultimo < 33) return;
      ultimo = ahora;
      t += 0.016;

      // Acercamos la paleta al destino (cross-fade de color con el tema)
      for (let i = 0; i < paleta.length; i++)
        for (let k = 0; k < 3; k++)
          paleta[i][k] += (destino[i][k] - paleta[i][k]) * 0.04;
      alfa += (alfaDestino - alfa) * 0.04;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';

      manchas.forEach(m => {
        const cx = (m.x + Math.sin(t * m.fx * 6 + m.fase) * 0.13) * W;
        const cy = (m.y + Math.cos(t * m.fy * 6 + m.fase) * 0.11) * H;
        const r  = m.r * W * (0.85 + Math.sin(t * 0.4 + m.fase) * 0.15);
        const [R, G, B] = paleta[m.c].map(Math.round);

        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0,   `rgba(${R},${G},${B},${alfa})`);
        g.addColorStop(0.55,`rgba(${R},${G},${B},${alfa * 0.35})`);
        g.addColorStop(1,   `rgba(${R},${G},${B},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      });
    }

    function arrancar() {
      if (quieto || corriendo) return;
      corriendo = true;
      requestAnimationFrame(pintar);
    }
    // No gastamos batería con la pestaña en segundo plano
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { corriendo = false; }
      else { corriendo = false; arrancar(); }
    });

    return { tenirA, arrancar };
  })();

  niebla.arrancar();


  /* ═══════════════════════════════════════════════════════════════
     3 · PARTIR TEXTO
     Los títulos se parten por líneas (respetando el <br> del HTML) y
     los párrafos marcados, por palabras. Cada trozo va dentro de una
     máscara para poder salir desde abajo.
     ═══════════════════════════════════════════════════════════════ */
  $$('[data-lineas]').forEach(el => {
    el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i)
      .map(t => `<span class="linea"><span>${t.trim()}</span></span>`).join('');
  });

  $$('[data-split]').forEach(el => {
    el.innerHTML = el.textContent.trim().split(/\s+/)
      .map(p => `<span class="pal"><span>${p}</span></span>`).join(' ');
  });


  /* ═══════════════════════════════════════════════════════════════
     4 · BLUR-UP de las fotos
     ═══════════════════════════════════════════════════════════════ */
  $$('[data-lqip] img').forEach(img => {
    const listo = () => img.classList.add('cargada');
    if (img.complete && img.naturalWidth) listo();
    else { img.addEventListener('load', listo, { once:true });
           img.addEventListener('error', listo, { once:true }); }
  });


  /* ═══════════════════════════════════════════════════════════════
     5 · PLAN B
     Acá había una función destaparTodo() que recorría el DOM poniendo
     estilos en línea para deshacer los estados ocultos. Ya no hace
     falta y por eso se fue: los estados ocultos ahora cuelgan de la
     clase .js, así que "destapar todo" es quitar una clase del <html>,
     y de eso se encarga el temporizador del <head>.

     La diferencia no es de elegancia. La función anterior sólo corría
     si el IIFE llegaba hasta ella; si algo reventaba antes, no había
     rescate. El temporizador vive fuera de este archivo y no depende
     de que nada de acá funcione.
     ═══════════════════════════════════════════════════════════════ */


  /* ═══════════════════════════════════════════════════════════════
     6 · SCROLL
     Acá vivía Lenis con su rAF propio sincronizado con el ticker de
     GSAP. Se usaba para una sola cosa visible —que los saltos de ancla
     tuvieran inercia— y para eso alcanza `scroll-behavior:smooth` en
     el CSS, que además respeta solo la preferencia del sistema.

     `scroll-margin-top` en las secciones (ya estaba en la hoja) es lo
     que evita que el nav fijo tape el título al aterrizar.
     ═══════════════════════════════════════════════════════════════ */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const destino = document.querySelector(id);
      if (!destino) return;
      e.preventDefault();
      if (menuAbierto) alternarMenu(false);
      destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
    });
  });


  /* ═══════════════════════════════════════════════════════════════
     6.b · LA CASA — estado de la foto fijada
     Tiene que declararse ANTES del bloque de animaciones: el
     IntersectionObserver de la sección 7 puede llamar a mostrarFoto()
     apenas se registra, y si el const viviera más abajo reventaría con
     "Cannot access before initialization" — abortando el IIFE entero y
     dejando sin arrancar nav, galería, calendario y formulario.
     ═══════════════════════════════════════════════════════════════ */
  const casaFoto = $('#casaFoto');
  const casaPie = $('#casaPie');
  let fotoActual = 'estar';

  function mostrarFoto(clave, fila) {
    if (!casaFoto || !clave || clave === fotoActual) return;
    fotoActual = clave;
    $$('img', casaFoto).forEach(img => img.classList.toggle('is-on', img.dataset.clave === clave));
    $$('.detalle').forEach(d => d.classList.remove('activo'));
    if (fila) { fila.classList.add('activo');
                if (casaPie) casaPie.textContent = $('dt', fila).textContent; }
  }


  /* ═══════════════════════════════════════════════════════════════
     7 · ANIMACIONES DE SCROLL
     ═══════════════════════════════════════════════════════════════ */
  /* El JS decide CUÁNDO; el CÓMO (duración, curva, escalonado) está
     todo en el CSS. Por eso acá abajo no hay un solo número de tiempo.

     Nada de esto necesita recalcularse al cambiar de tamaño ni al
     llegar las webfonts: IntersectionObserver mide en vivo. Con
     ScrollTrigger había que llamar a refresh() en tres momentos
     distintos porque congelaba las posiciones al crear los triggers, y
     si medía antes de que cargara la tipografía los disparos quedaban
     corridos. Ese problema deja de existir. */

  /* — 7.a Revelados por bloque — */
  $$('[data-rev]').forEach(el => revelar(el));

  /* — 7.b y 7.c Títulos por línea y párrafos por palabra —
       La clase se pone en el contenedor y el CSS escalona a los hijos
       con transition-delay. */
  $$('[data-lineas],[data-split]').forEach(el => revelar(el));

  /* — 7.d Fotos que se descubren desde abajo —
       El disparador es la sección que las contiene, nunca la figura:
       con clip-path a área cero la figura no entra jamás en pantalla
       y se quedaría escondida para siempre. */
  $$('[data-revela]').forEach(el => revelar(el, el.closest('section')));

  /* — 7.e Hero: el texto se va antes que la foto —
       Un solo listener de scroll, con el trabajo dentro de un rAF para
       no tocar el layout en cada evento. Es lo único que quedó atado
       al scroll; el resto son transiciones que el compositor maneja. */
  const heroType = $('.hero__type');
  const heroSec  = $('.hero');
  if (heroType && heroSec && !quieto) {
    let pedido = false;
    const pintarHero = () => {
      pedido = false;
      const alto = heroSec.offsetHeight || 1;
      const p = Math.min(1, Math.max(0, window.scrollY / alto));
      heroType.style.transform = `translate3d(0,${-p * 14}%,0)`;
      heroType.style.opacity = String(1 - p * 1.15);
    };
    window.addEventListener('scroll', () => {
      if (pedido) return;
      pedido = true;
      requestAnimationFrame(pintarHero);
    }, { passive: true });
    pintarHero();
  }

  /* — 7.f LA CASA: la foto fijada sigue al bloque que se está leyendo —
       La franja de disparo es una banda al centro de la pantalla: el
       detalle "activo" es el que está siendo leído, no el que asoma. */
  const obsDetalle = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      if (e.isIntersecting) mostrarFoto(e.target.dataset.foto, e.target);
    });
  }, { rootMargin: '-38% 0px -45% 0px', threshold: 0 });

  $$('.detalle').forEach(d => obsDetalle.observe(d));


  /* ═══════════════════════════════════════════════════════════════
     8 · ENTRADA — preloader y hero
     ═══════════════════════════════════════════════════════════════ */
  /* Toda la coreografía de entrada es una sola clase: .entrado sobre
     la sección. El CSS tiene los delays que escalonan foto, ojo,
     título, bajada, botones y la flecha. Antes esto era una línea de
     tiempo de GSAP con nueve pasos y offsets negativos a mano.

     El telón se saca SIEMPRE, pase lo que pase con la foto. Era el
     riesgo más caro del archivo: un preloader opaco a pantalla
     completa que dependía de que una promesa se resolviera. */
  const preloader = $('#preloader');
  const heroSeccion = $('.hero');

  function entrar() {
    if (heroSeccion) heroSeccion.classList.add('entrado');
    if (!preloader) return;
    preloader.classList.add('fuera');
    // remove() al terminar el fundido; el timeout es por si el
    // transitionend no llega (pestaña en segundo plano, por ejemplo)
    preloader.addEventListener('transitionend', () => preloader.remove(), { once: true });
    setTimeout(() => { if (preloader.isConnected) preloader.remove(); }, 1400);
  }

  if (quieto) {
    entrar();
  } else {
    const foto = $('.media--hero .media__capa');
    const cargada = new Promise(res => {
      if (!foto || (foto.complete && foto.naturalWidth)) return res();
      foto.addEventListener('load', res, { once:true });
      foto.addEventListener('error', res, { once:true });
    });
    // La carrera contra el reloj es lo que garantiza que la entrada
    // ocurra aunque la foto no llegue nunca.
    Promise.race([cargada, new Promise(r => setTimeout(r, 1600))])
           .then(() => setTimeout(entrar, 320));
  }


  /* ═══════════════════════════════════════════════════════════════
     9 · NAV
     ═══════════════════════════════════════════════════════════════ */
  const nav = $('#nav');
  const burger = $('#burger');
  const menu = $('#menu');
  let menuAbierto = false;
  let ultimoY = 0;

  function pintarNav(y) {
    nav.classList.toggle('fijo', y > window.innerHeight * 0.7);
    nav.classList.toggle('oculto', y > ultimoY && y > window.innerHeight && !menuAbierto);
    ultimoY = y;
  }

  {
    let tick = false;
    window.addEventListener('scroll', () => {
      if (tick) return; tick = true;
      requestAnimationFrame(() => { pintarNav(window.scrollY); tick = false; });
    }, { passive: true });
  }

  function alternarMenu(abrir) {
    menuAbierto = abrir;
    burger.classList.toggle('abierto', abrir);
    burger.setAttribute('aria-expanded', String(abrir));
    burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    // body.bloqueado (overflow:hidden) es lo que congela el fondo.
    // Antes además había que parar Lenis, que llevaba su propio scroll.
    document.body.classList.toggle('bloqueado', abrir);

    if (abrir) {
      menu.hidden = false;
      void menu.offsetWidth;
      menu.classList.add('abierto');
      $$('.menu__links a', menu).forEach((a, i) => a.style.transitionDelay = (120 + i * 55) + 'ms');
    } else {
      menu.classList.remove('abierto');
      $$('.menu__links a', menu).forEach(a => a.style.transitionDelay = '0ms');
      setTimeout(() => { if (!menuAbierto) menu.hidden = true; }, 800);
    }
  }
  burger.addEventListener('click', () => alternarMenu(!menuAbierto));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuAbierto) alternarMenu(false); });


  /* ═══════════════════════════════════════════════════════════════
     10 · GALERÍA — arrastre con inercia + barra de avance
     Se usa el scroll horizontal nativo (dedo, trackpad y teclado
     funcionan solos) y encima se añade arrastre con momento.
     ═══════════════════════════════════════════════════════════════ */
  const pista = $('#galeriaPista');
  const barra = $('#galeriaBarra');

  function pintarBarra() {
    if (!pista || !barra) return;
    const razon = pista.clientWidth / pista.scrollWidth;
    if (razon >= 1) { barra.style.width = '100%'; barra.style.transform = 'none'; return; }
    const max = pista.scrollWidth - pista.clientWidth;
    const p = max > 0 ? pista.scrollLeft / max : 0;
    barra.style.width = (razon * 100) + '%';
    // El % de translateX es relativo al ancho de la propia barra
    barra.style.transform = `translateX(${(p * (1 - razon) / razon * 100).toFixed(2)}%)`;
  }

  if (pista) {
    pista.addEventListener('scroll', () => requestAnimationFrame(pintarBarra), { passive: true });
    window.addEventListener('resize', pintarBarra);
    pintarBarra();

    let arrastrando = false, xIni = 0, scrollIni = 0, recorrido = 0;
    let ultimoX = 0, ultimoT = 0, velocidad = 0;

    pista.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') return;      // el táctil ya lo hace el navegador
      arrastrando = true; recorrido = 0; velocidad = 0;
      xIni = ultimoX = e.clientX;
      ultimoT = performance.now();
      scrollIni = pista.scrollLeft;
      pista.classList.add('arrastrando');
      pista.setPointerCapture(e.pointerId);
      // Corta cualquier deslizamiento suave en curso: si el dedo vuelve
      // a tocar, manda el dedo. scrollTo con 'auto' a la posición actual
      // cancela el smooth scroll que estuviera corriendo.
      pista.scrollTo({ left: pista.scrollLeft, behavior: 'auto' });
    });

    pista.addEventListener('pointermove', e => {
      if (!arrastrando) return;
      const dx = e.clientX - xIni;
      recorrido = Math.max(recorrido, Math.abs(dx));
      pista.scrollLeft = scrollIni - dx;

      // velocidad instantánea en px/ms, para la inercia posterior
      const ahora = performance.now();
      const dt = ahora - ultimoT;
      if (dt > 0) velocidad = (e.clientX - ultimoX) / dt;
      ultimoX = e.clientX; ultimoT = ahora;
    });

    const soltar = e => {
      if (!arrastrando) return;
      arrastrando = false;
      pista.classList.remove('arrastrando');
      try { pista.releasePointerCapture(e.pointerId); } catch (_) {}

      // Inercia: se proyecta el desplazamiento y el navegador lo frena.
      // Con GSAP esto era un tween a scrollLeft; scrollTo con behavior
      // 'smooth' hace lo mismo y ya trae su propia curva de frenado.
      if (Math.abs(velocidad) > 0.1) {
        const max = pista.scrollWidth - pista.clientWidth;
        const destino = Math.max(0, Math.min(max, pista.scrollLeft - velocidad * 220));
        pista.scrollTo({ left: destino, behavior: quieto ? 'auto' : 'smooth' });
      }
    };
    pista.addEventListener('pointerup', soltar);
    pista.addEventListener('pointercancel', soltar);

    // Si hubo arrastre real, ese clic no debe abrir el lightbox
    pista.addEventListener('click', e => {
      if (recorrido > 6) { e.preventDefault(); e.stopPropagation(); recorrido = 0; }
    }, true);
  }


  /* ═══════════════════════════════════════════════════════════════
     11 · LA CASA — interacción
     El estado y mostrarFoto() viven más arriba (sección 6.b): el
     observador de la sección 7 los invoca al entrar cada detalle.
     ═══════════════════════════════════════════════════════════════ */

  // Con mouse y con teclado, además del scroll
  $$('.detalle').forEach(d => {
    d.addEventListener('mouseenter', () => mostrarFoto(d.dataset.foto, d));
    d.addEventListener('focusin',    () => mostrarFoto(d.dataset.foto, d));
  });


  /* ═══════════════════════════════════════════════════════════════
     12 · MAPA DIFERIDO
     ═══════════════════════════════════════════════════════════════ */
  const marco = $('.ubicacion__mapa iframe');
  if (marco && marco.dataset.src) {
    const cargar = () => { marco.src = marco.dataset.src; };
    if ('IntersectionObserver' in window) {
      const mo = new IntersectionObserver((es, obs) => {
        if (es.some(e => e.isIntersecting)) { cargar(); obs.disconnect(); }
      }, { rootMargin: '400px' });
      mo.observe(marco.parentElement);
    } else cargar();
  }


  /* ═══════════════════════════════════════════════════════════════
     13 · CALENDARIO DE RANGO
     ═══════════════════════════════════════════════════════════════ */
  const MESES = ['enero','febrero','marzo','abril','mayo','junio',
                 'julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const DOWS = ['L','M','M','J','V','S','D'];

  const hoy = new Date(); hoy.setHours(0,0,0,0);
  let cursor = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  let entrada = null, salida = null;

  const elMeses = $('#calMeses'), elTitulo = $('#calTitulo'), elAyuda = $('#calAyuda');
  const elPrev = $('#calPrev'), elNext = $('#calNext'), resumen = $('#resumen');
  const mq900 = window.matchMedia('(max-width: 900px)');
  const visibles = () => (mq900.matches ? 1 : 2);

  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const igual = (a,b) => a && b && a.getTime() === b.getTime();
  const corto = d => d.toLocaleDateString('es-CL', { day:'numeric', month:'short' });
  const largo = d => d.toLocaleDateString('es-CL', { day:'numeric', month:'long', year:'numeric' });
  const noches = () => (entrada && salida) ? Math.round((salida - entrada)/86400000) : 0;

  function dibujar() {
    if (!elMeses) return;
    elMeses.innerHTML = '';

    for (let m = 0; m < visibles(); m++) {
      const base = new Date(cursor.getFullYear(), cursor.getMonth() + m, 1);
      const anio = base.getFullYear(), mes = base.getMonth();

      const cont = document.createElement('div');
      cont.className = 'cal__mes';
      const h4 = document.createElement('h4');
      h4.textContent = `${MESES[mes]} ${anio}`;
      cont.appendChild(h4);

      const dows = document.createElement('div');
      dows.className = 'cal__dows'; dows.setAttribute('aria-hidden','true');
      DOWS.forEach(d => { const s = document.createElement('span'); s.textContent = d; dows.appendChild(s); });
      cont.appendChild(dows);

      const grid = document.createElement('div');
      grid.className = 'cal__dias';

      // getDay() da 0=domingo; la semana chilena parte en lunes
      const offset = (new Date(anio, mes, 1).getDay() + 6) % 7;
      const total = new Date(anio, mes + 1, 0).getDate();

      for (let i = 0; i < offset; i++) {
        const v = document.createElement('span');
        v.className = 'cal__dia cal__dia--vacio';
        grid.appendChild(v);
      }
      for (let d = 1; d <= total; d++) {
        const fecha = new Date(anio, mes, d);
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'cal__dia'; btn.textContent = d;
        btn.dataset.f = iso(fecha);
        btn.setAttribute('aria-label', largo(fecha));
        if (fecha < hoy) btn.disabled = true;
        if (igual(fecha, hoy)) btn.classList.add('hoy');
        if (entrada && salida && fecha > entrada && fecha < salida) btn.classList.add('rango');
        if (igual(fecha, entrada) || igual(fecha, salida)) {
          btn.classList.add('extremo'); btn.setAttribute('aria-pressed','true');
        }
        btn.addEventListener('click', () => elegir(fecha));
        grid.appendChild(btn);
      }
      cont.appendChild(grid);
      elMeses.appendChild(cont);
    }

    const fin = new Date(cursor.getFullYear(), cursor.getMonth() + visibles() - 1, 1);
    elTitulo.textContent = visibles() === 1
      ? `${MESES[cursor.getMonth()]} ${cursor.getFullYear()}`
      : `${MESES[cursor.getMonth()]} — ${MESES[fin.getMonth()]} ${fin.getFullYear()}`;
    elPrev.disabled = cursor <= new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  }

  function elegir(f) {
    if (!entrada || (entrada && salida) || f < entrada) { entrada = f; salida = null; }
    else if (igual(f, entrada)) { entrada = null; salida = null; }
    else salida = f;
    dibujar(); pintarResumen();
  }

  function pintarResumen() {
    if (!resumen) return;
    if (entrada && salida) {
      resumen.hidden = false;
      $('#resIn').textContent = corto(entrada);
      $('#resOut').textContent = corto(salida);
      $('#resN').textContent = noches() === 1 ? '1 noche' : noches() + ' noches';
      elAyuda.textContent = 'Vuelve a tocar un día para cambiar las fechas.';
    } else if (entrada) {
      resumen.hidden = false;
      $('#resIn').textContent = corto(entrada);
      $('#resOut').textContent = '—'; $('#resN').textContent = '—';
      elAyuda.textContent = 'Ahora elige el día de salida.';
    } else {
      resumen.hidden = true;
      elAyuda.textContent = 'Elige el día de llegada.';
    }
  }

  if (elMeses) {
    elPrev.addEventListener('click', () => { cursor = new Date(cursor.getFullYear(), cursor.getMonth()-1, 1); dibujar(); });
    elNext.addEventListener('click', () => { cursor = new Date(cursor.getFullYear(), cursor.getMonth()+1, 1); dibujar(); });
    (mq900.addEventListener ? mq900.addEventListener('change', dibujar) : mq900.addListener(dibujar));
    dibujar();
  }


  /* ═══════════════════════════════════════════════════════════════
     14 · HUÉSPEDES
     ═══════════════════════════════════════════════════════════════ */
  const gVal = $('#gVal');
  let huespedes = 2;
  function pintarHuespedes() {
    gVal.textContent = huespedes;
    $('#gMenos').disabled = huespedes <= 1;
    $('#gMas').disabled = huespedes >= CONFIG.maxHuespedes;
  }
  if (gVal) {
    $('#gMenos').addEventListener('click', () => { huespedes = Math.max(1, huespedes-1); pintarHuespedes(); });
    $('#gMas').addEventListener('click', () => { huespedes = Math.min(CONFIG.maxHuespedes, huespedes+1); pintarHuespedes(); });
    pintarHuespedes();
  }


  /* ═══════════════════════════════════════════════════════════════
     15 · ENVÍO
     Sin backend: arma el mensaje y abre WhatsApp.
     ► Para recibirlo por correo, reemplazar el bloque marcado por un
       fetch() a tu endpoint (Formspree, Netlify Forms, API propia).
     ═══════════════════════════════════════════════════════════════ */
  const form = $('#formReserva'), aviso = $('#formAviso');

  function avisar(txt, tipo) {
    aviso.textContent = txt;
    aviso.classList.toggle('alerta', tipo === 'alerta');
    aviso.classList.toggle('ok', tipo === 'ok');
  }

  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nombre = $('#fNombre').value.trim();
      const contacto = $('#fContacto').value.trim();
      const mensaje = $('#fMensaje').value.trim();
      const perro = $('#fMascota').checked;

      $$('.campo').forEach(c => c.classList.remove('error'));

      if (!nombre) {
        $('#fNombre').closest('.campo').classList.add('error');
        $('#fNombre').focus();
        return avisar('Nos falta tu nombre para poder responderte.', 'alerta');
      }
      if (!contacto) {
        $('#fContacto').closest('.campo').classList.add('error');
        $('#fContacto').focus();
        return avisar('Déjanos un teléfono o correo de contacto.', 'alerta');
      }
      if (!entrada) {
        const cal = $('#cal');
        cal.scrollIntoView({ behavior: quieto ? 'auto':'smooth', block:'center' });
        return avisar('Elige al menos el día de llegada en el calendario.', 'alerta');
      }
      if (salida && noches() < CONFIG.minNoches) {
        return avisar('La estadía mínima es de ' + CONFIG.minNoches + ' noche.', 'alerta');
      }

      /* ── bloque a reemplazar si se agrega backend ── */
      const lineas = [
        '¡Hola! Quiero consultar por la cabaña.', '',
        'Nombre: ' + nombre,
        'Contacto: ' + contacto,
        'Llegada: ' + largo(entrada),
        'Salida: ' + (salida ? largo(salida) : 'por definir'),
        'Noches: ' + (noches() || 'por definir'),
        'Huéspedes: ' + huespedes,
        'Con perro: ' + (perro ? 'sí' : 'no')
      ];
      if (mensaje) lineas.push('', 'Mensaje: ' + mensaje);
      window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(lineas.join('\n')),
                  '_blank', 'noopener');
      /* ── fin del bloque ── */

      avisar('Se abrió WhatsApp con tu consulta lista para enviar.', 'ok');
    });
  }


  /* ═══════════════════════════════════════════════════════════════
     16 · LIGHTBOX
     ═══════════════════════════════════════════════════════════════ */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbPie = $('#lbPie');
  const tomas = $$('.toma');
  let idx = 0, focoPrevio = null;

  function pintarLb() {
    const t = tomas[idx], img = $('img', t);
    lbImg.src = t.dataset.full || img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbPie.textContent = t.dataset.pie || '';
  }
  function abrirLb(i) {
    idx = i; focoPrevio = document.activeElement;
    lb.hidden = false; void lb.offsetWidth;
    lb.classList.add('abierto');
    document.body.classList.add('bloqueado');
    pintarLb(); $('#lbCerrar').focus();
  }
  function cerrarLb() {
    lb.classList.remove('abierto');
    document.body.classList.remove('bloqueado');
    setTimeout(() => { lb.hidden = true; }, 500);
    if (focoPrevio) focoPrevio.focus();
  }
  const mover = paso => {
    idx = (idx + paso + tomas.length) % tomas.length;
    lbImg.style.opacity = '0';
    setTimeout(() => { pintarLb(); lbImg.style.opacity = ''; }, 160);
  };

  tomas.forEach((t, i) => {
    t.setAttribute('role','button');
    t.setAttribute('tabindex','0');
    t.setAttribute('aria-label', 'Ampliar: ' + ($('img', t).alt || 'foto'));
    t.addEventListener('click', () => abrirLb(i));
    t.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirLb(i); }
    });
  });

  if (lb) {
    $('#lbCerrar').addEventListener('click', cerrarLb);
    $('#lbPrev').addEventListener('click', () => mover(-1));
    $('#lbNext').addEventListener('click', () => mover(1));
    lb.addEventListener('click', e => { if (e.target === lb) cerrarLb(); });

    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') cerrarLb();
      if (e.key === 'ArrowLeft') mover(-1);
      if (e.key === 'ArrowRight') mover(1);
      if (e.key === 'Tab') {   // el tabulador queda encerrado dentro
        const f = $$('button', lb), pri = f[0], ult = f[f.length-1];
        if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
        else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
      }
    });
  }

  const anio = $('#anio');
  if (anio) anio.textContent = new Date().getFullYear();

})();
