/* ══════════════════════════════════════════════════════════════════
   CABAÑA Y VIVERO LOS AVELLANOS — site.js (v2)
   ──────────────────────────────────────────────────────────────────
   Lenis (scroll con inercia) + GSAP/ScrollTrigger + niebla en canvas.

   Todo el archivo asume que las librerías PUEDEN no estar: si el CDN
   falla, `hayGsap` y `hayLenis` quedan en false y la página cae a
   IntersectionObserver + scroll nativo. Nada queda invisible nunca.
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
  const hayGsap  = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const hayLenis = typeof window.Lenis !== 'undefined';

  if (hayGsap) gsap.registerPlugin(ScrollTrigger);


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
              niebla:[[128,146,104],[168,80,58],[96,116,88]], alfa:.55 },
    claro:  { bg:'#F4F0E6', ink:'#14170F', ink2:'#5C6353', acento:'#7A5433',
              fill:'rgba(20,23,15,.05)',   fill2:'rgba(20,23,15,.10)',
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
     5 · PLAN B — sin GSAP no puede quedar nada escondido
     ═══════════════════════════════════════════════════════════════ */
  function destaparTodo() {
    $$('[data-rev]').forEach(e => { e.style.opacity=1; e.style.transform='none'; e.style.filter='none'; });
    $$('[data-revela]').forEach(e => { e.style.clipPath='none'; });
    $$('.linea>span,.pal>span').forEach(e => { e.style.transform='none'; });
    $$('.hero__ojo,.hero__bajada,.hero__acciones,.hero__baja').forEach(e => { e.style.opacity=1; e.style.transform='none'; });
    const l = $('.hero__ojo-linea'); if (l) l.style.transform='scaleX(1)';
    const m = $('.media--hero'); if (m) m.style.clipPath='none';
  }


  /* ═══════════════════════════════════════════════════════════════
     6 · LENIS — scroll con inercia, sincronizado con ScrollTrigger
     El orden importa: Lenis avisa a ScrollTrigger en cada scroll, y
     el ticker de GSAP es quien mueve a Lenis. Así ambos comparten un
     único requestAnimationFrame y no compiten.
     ═══════════════════════════════════════════════════════════════ */
  let lenis = null;
  if (hayLenis && !quieto) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true, autoRaf: false });

    if (hayGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  // Los anclas pasan por Lenis para que el salto también tenga inercia
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const destino = document.querySelector(id);
      if (!destino) return;
      e.preventDefault();
      if (menuAbierto) alternarMenu(false);
      if (lenis) lenis.scrollTo(destino, { offset: -10, duration: 1.35 });
      else destino.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
    });
  });


  /* ═══════════════════════════════════════════════════════════════
     6.b · LA CASA — estado de la foto fijada
     Tiene que declararse ANTES del bloque de animaciones: los
     ScrollTrigger de la sección 7 llaman a mostrarFoto() ya durante
     el refresh inicial, y si el const viviera más abajo reventaría
     con "Cannot access before initialization" — abortando el IIFE
     entero y dejando sin arrancar nav, galería, calendario y forma.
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
  if (quieto || !hayGsap) {
    destaparTodo();
  } else {

    /* — 7.a Revelados por bloque — */
    $$('[data-rev]').forEach(el => {
      gsap.to(el, {
        opacity: 1, y: 0, filter: 'blur(0px)',
        duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* — 7.b Títulos por líneas —
         OJO: va con fromTo y no con to. El CSS deja las líneas en
         translate3d(0,110%,0), pero getComputedStyle devuelve una
         matriz con los píxeles YA resueltos, así que GSAP leería
         y:82px y no yPercent:110 — animar a yPercent:0 no movería
         nada. Declarando el origen explícito queda a prueba de
         cualquier tamaño de fuente. */
    $$('[data-lineas]').forEach(el => {
      gsap.fromTo($$('.linea>span', el), { yPercent: 110, y: 0 }, {
        yPercent: 0, y: 0, duration: 1.25, ease: 'expo.out', stagger: 0.09,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    /* — 7.c Párrafos palabra por palabra, enganchados al scroll.
         `scrub` hace que las palabras avancen con la rueda: el texto
         se "escribe" mientras uno baja, no de golpe.
         Mismo motivo que arriba para usar fromTo. */
    $$('[data-split]').forEach(el => {
      gsap.fromTo($$('.pal>span', el), { yPercent: 105, y: 0 }, {
        yPercent: 0, y: 0, ease: 'none', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 45%', scrub: 0.6 }
      });
    });

    /* — 7.d Máscara que descubre la foto desde abajo — */
    $$('[data-revela]').forEach(el => {
      gsap.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 82%', once: true }
      });
    });

    /* — 7.e Parallax multi-capa.
         Se excluye el hero: su figura lleva clip-path y moverla
         destaparía los bordes del recorte. */
    $$('[data-parallax]').forEach(el => {
      if (el.classList.contains('media--hero')) return;
      const f = parseFloat(el.dataset.parallax) || 0.1;
      gsap.fromTo(el, { yPercent: -f * 50 }, {
        yPercent: f * 50, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    /* — 7.f HERO: ken burns + desenfoque progresivo al salir.
         El desenfoque NO anima filter: cruza la opacidad de la capa
         ya desenfocada. El navegador sólo compone, no repinta. */
    const heroNitida = $('.media--hero .media__capa:not(.media__capa--borrosa)');
    const heroBorrosa = $('.media--hero .media__capa--borrosa');

    if (heroNitida) {
      gsap.fromTo(heroNitida, { scale: 1.04 }, {
        scale: 1.16, duration: 24, ease: 'sine.inOut', yoyo: true, repeat: -1
      });
    }
    if (heroBorrosa) {
      gsap.to(heroBorrosa, {
        opacity: 1, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    // El texto del hero se va antes que la foto: da sensación de capas
    gsap.to('.hero__type', {
      yPercent: -14, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 30%', scrub: true }
    });

    /* — 7.g FUSIÓN AL SCROLL —
         Nítida cuando está centrada, difuminada al entrar y al salir.
         Se cruza la OPACIDAD de la capa ya desenfocada; nunca se anima
         filter:blur(), que obligaría a repintar la foto entera en cada
         frame. Por el mismo motivo la máscara de los bordes es fija:
         animar los topes del gradiente re-rasteriza la máscara y es
         justo el tipo de coste que este sitio evita.

         `tope` es cuánto llega a desenfocarse en los extremos: 1 en la
         banda (protagonista, se difumina del todo) y algo menos en las
         fotos laterales, que si se van del todo dejan un hueco. */
    function fundirAlScroll(selMarco, selTrigger, tope) {
      const marco = $(selMarco);
      if (!marco) return;
      const borrosa = $('.media__capa--borrosa', marco);
      if (!borrosa) return;

      // UN SOLO timeline con dos tramos, no dos tweens sueltos.
      // Con dos tweens sobre la misma propiedad, el segundo captura su
      // valor inicial cuando el primero ya lo dejó en el tope: acaba
      // animando tope→tope y, como se renderiza después, pisa al
      // primero y el desenfoque se queda clavado.
      gsap.timeline({
        defaults: { ease: 'none', duration: 1 },
        scrollTrigger: {
          trigger: selTrigger,
          start: 'top bottom',   // asoma por abajo
          end: 'bottom top',     // termina de salir por arriba
          scrub: true
        }
      })
      .fromTo(borrosa, { opacity: tope }, { opacity: 0 })  // entrando: se aclara
      .to(borrosa, { opacity: tope });                     // saliendo: se difumina
    }

    fundirAlScroll('.media--banda', '.banda', 1);
    // El disparador es la SECCIÓN, no la propia figura: a .media--lugar
    // la mueve el parallax, y usar como referencia un elemento que tú
    // mismo estás desplazando es medición circular — ScrollTrigger
    // calcula posiciones sobre un objeto que cambia de sitio.
    fundirAlScroll('.media--lugar', '.lugar', 0.9);

    // Parallax interno de la banda: las capas se mueven DENTRO del marco,
    // así la foto no viaja pegada al bloque y gana profundidad.
    gsap.fromTo('.media--banda .media__capa', { yPercent: -8 }, {
      yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: '.banda', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    /* — 7.h LA CASA: la foto fijada sigue al bloque que estás leyendo — */
    $$('.detalle').forEach(d => {
      ScrollTrigger.create({
        trigger: d, start: 'top 62%', end: 'bottom 45%',
        onToggle: self => { if (self.isActive) mostrarFoto(d.dataset.foto, d); }
      });
    });

    /* — 7.i RECALCULAR MEDIDAS —
         Crítico: ScrollTrigger congela las posiciones de disparo en el
         momento en que se crean los triggers. Si eso ocurre antes de
         que lleguen las webfonts, mide con la serif de respaldo; al
         entrar Fraunces las alturas cambian y TODOS los disparadores
         quedan corridos (llegaron a dar starts negativos).
         Por eso se refresca cuando las fuentes están listas y otra vez
         al 'load', que cubre imágenes y el resto de recursos. */
    ScrollTrigger.refresh();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    window.addEventListener('load', () => ScrollTrigger.refresh());

    // Al rotar el móvil o cambiar el alto de la barra del navegador
    let remedir;
    window.addEventListener('resize', () => {
      clearTimeout(remedir);
      remedir = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
  }


  /* ═══════════════════════════════════════════════════════════════
     8 · ENTRADA — preloader y hero
     ═══════════════════════════════════════════════════════════════ */
  const preloader = $('#preloader');

  function entrar() {
    if (!hayGsap || quieto) { destaparTodo(); if (preloader) preloader.remove(); return; }

    const tl = gsap.timeline();

    if (preloader) {
      tl.to(preloader, {
        opacity: 0, filter: 'blur(14px)', scale: 1.06,
        duration: .9, ease: 'expo.inOut',
        onComplete: () => preloader.remove()
      });
    }
    // La foto se descubre desde abajo, no aparece por opacidad
    tl.to('.media--hero', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, '-=0.5')
      .to('.hero__ojo', { opacity: 1, y: 0, duration: .9, ease: 'expo.out' }, '-=1.1')
      .to('.hero__ojo-linea', { scaleX: 1, duration: 1, ease: 'expo.out' }, '<')
      // fromTo por el mismo motivo que en 7.b: el 110% del CSS llega
      // a GSAP como píxeles, no como porcentaje.
      .fromTo('.hero__titulo .linea>span', { yPercent: 110, y: 0 },
              { yPercent: 0, y: 0, duration: 1.3, ease: 'expo.out', stagger: .1 }, '-=0.85')
      .to('.hero__bajada', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, '-=0.75')
      .to('.hero__acciones', { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, '-=0.8')
      .to('.hero__baja', { opacity: 1, duration: .8 }, '-=0.6');
  }

  if (quieto) {
    if (preloader) preloader.remove();
    destaparTodo();
  } else {
    const foto = $('.media--hero .media__capa');
    const cargada = new Promise(res => {
      if (!foto || (foto.complete && foto.naturalWidth)) return res();
      foto.addEventListener('load', res, { once:true });
      foto.addEventListener('error', res, { once:true });
    });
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

  if (lenis) lenis.on('scroll', ({ scroll }) => pintarNav(scroll));
  else {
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
    document.body.classList.toggle('bloqueado', abrir);
    if (lenis) abrir ? lenis.stop() : lenis.start();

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
      if (hayGsap) gsap.killTweensOf(pista);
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

      // Inercia: se proyecta el desplazamiento y se frena con power2.out
      if (hayGsap && Math.abs(velocidad) > 0.1) {
        const max = pista.scrollWidth - pista.clientWidth;
        const destino = Math.max(0, Math.min(max, pista.scrollLeft - velocidad * 220));
        gsap.to(pista, { scrollLeft: destino, duration: 1.1, ease: 'power2.out' });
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
     El estado y mostrarFoto() viven más arriba (sección 6.b): los
     ScrollTrigger de la sección 7 los invocan durante el refresh.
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
        if (lenis) lenis.scrollTo(cal, { offset:-80 });
        else cal.scrollIntoView({ behavior: quieto ? 'auto':'smooth', block:'center' });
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
    if (lenis) lenis.stop();
    pintarLb(); $('#lbCerrar').focus();
  }
  function cerrarLb() {
    lb.classList.remove('abierto');
    document.body.classList.remove('bloqueado');
    if (lenis) lenis.start();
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
