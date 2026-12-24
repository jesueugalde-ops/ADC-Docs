/* Fer U · V2 de comparación. Copia de feru.js que tolera secciones ausentes. Sin librerías. Si algo falla, la página se lee completa igual. */
(function () {
  'use strict';
  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  /* 1 · Barra: aparece al dejar atrás el inicio */
  var barra = $('barra');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      barra.classList.toggle('visible', !e[0].isIntersecting); $('riel').classList.toggle('visible', !e[0].isIntersecting);
    }, { rootMargin: '-40% 0px 0px 0px' }).observe($('inicio'));
  } else { barra.classList.add('visible'); }

  /* 1b · Riel: marca el capítulo que está a la vista */
  var ligas = [].slice.call(document.querySelectorAll('.riel a'));
  if ('IntersectionObserver' in window) {
    var cap = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ligas.forEach(function (a) { if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ligas.forEach(function (a) { var s = document.querySelector(a.hash); if (s) cap.observe(s); });
  }

  /* 2 · Los cuatro caminos: uno abierto a la vez */
  var caminos = [].slice.call(document.querySelectorAll('.camino'));
  function abrir(el, alternar) {
    var cerrar = alternar && el.classList.contains('abierto') && innerWidth < 1000;
    caminos.forEach(function (c) {
      var si = c === el && !cerrar;
      c.classList.toggle('abierto', si);
      c.querySelector('button').setAttribute('aria-expanded', String(si));
    });
  }
  caminos.forEach(function (c) {
    c.querySelector('button').addEventListener('click', function () {
      abrir(c, true);
      /* En el celular, al cerrarse el de arriba, el elegido vuelve a la vista */
      if (innerWidth < 1000 && c.classList.contains('abierto')) setTimeout(function () {
        if (c.getBoundingClientRect().top < 60) c.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
      }, 420);
    });
  });
  function porEnlace() {
    var el = location.hash && document.getElementById(location.hash.slice(1));
    if (el && el.classList.contains('camino')) abrir(el);
  }
  addEventListener('hashchange', porEnlace);
  porEnlace();

  /* 3 · El hilo de la historia. Se calcula sobre la posición real de cada acto,
     así el mismo dibujo funciona en celular y en pantalla grande. */
  var svg = $('hilo'), sec = $('historia');
  var NS = 'http://www.w3.org/2000/svg';
  var ORO = 'url(#oro-hilo)', COLORES = [ORO, ORO, ORO, ORO];
  var trazos = [], claves = [], actual = 0;

  function trazo(puntos, color, ancho, velo) {
    var d = 'M' + puntos.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); p.setAttribute('stroke', color); p.setAttribute('stroke-width', ancho); if (velo) p.setAttribute('opacity', velo);
    svg.appendChild(p);
    return p;
  }
  function largo(pts) {
    var s = 0;
    for (var i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return s;
  }
  /* Curva suave de a → b, con tangentes ta y tb */
  function curva(out, b, ta, tb) {
    var a = out[out.length - 1];
    for (var i = 1; i <= 50; i++) {
      var t = i / 50, u = 1 - t;
      out.push([0, 1].map(function (k) {
        return u * u * u * a[k] + 3 * u * u * t * (a[k] + ta[k]) + 3 * u * t * t * (b[k] - tb[k]) + t * t * t * b[k];
      }));
    }
  }

  function tejer() {
    svg.textContent = ''; trazos = []; claves = [];
    var S = sec.getBoundingClientRect(), W = S.width, H = S.height;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var T = [].map.call(sec.querySelectorAll('.tela'), function (t) {
      var r = t.getBoundingClientRect();
      return { x: r.left - S.left, y: r.top - S.top, w: r.width, h: r.height, cx: r.left - S.left + r.width / 2, cy: r.top - S.top + r.height / 2, b: r.bottom - S.top };
    });
    var movil = W < 760, g = movil ? 1.9 : 2.4, i, t;
    var pts = [[W + 20, Math.max(40, T[0].y * .3)]], marcas = [[T[0].y - T[0].h * .6, 0]];
    function marca(y) { marcas.push([y, largo(pts)]); }

    /* Acto 1 · nudo: entra por la derecha y se enreda */
    var a = T[0], R = Math.min(a.w * .4, a.h * .95), V = a.h * .5;
    function nudo(t) {
      var k = t * Math.PI * 2, e = .5 + .5 * Math.sin(Math.PI * Math.min(1, t * 1.15));
      return [a.cx + R * e * (.6 * Math.cos(2.6 * k - .9) + .42 * Math.cos(7.1 * k) + .12 * Math.cos(11 * k)),
              a.cy + V * e * (.5 * Math.sin(2.6 * k - .9) + .44 * Math.sin(7.1 * k) + .12 * Math.sin(11 * k))];
    }
    var n0 = nudo(0), n1 = nudo(.002);
    if (movil) {
      pts = [[W + 20, a.y - 190]];
      curva(pts, [W - 9, a.y - 100], [-24, 10], [0, 30]);
      curva(pts, [W - 9, a.y - 26], [0, 24], [0, 24]);
    }
    curva(pts, n0, movil ? [0, 60] : [-W * .1, a.h * .3], [(n1[0] - n0[0]) * 45, (n1[1] - n0[1]) * 45]);
    for (i = 1; i <= 900; i++) pts.push(nudo(i / 900));
    marca(a.b);

    /* Acto 2 · dieciocho vueltas iguales, de derecha a izquierda */
    var b = T[1], N = 18, paso = b.w * (movil ? .84 : .86) / N, r = Math.min(paso * 1.55, b.h * .3), x0 = b.x + b.w * .91;
    function vuelta(t) { var k = t * N * Math.PI * 2; return [x0 - paso * N * t - r * Math.sin(k), b.cy + r * Math.cos(k)]; }
    var v = nudo(1), v0 = nudo(.998), dv = Math.hypot(v[0] - v0[0], v[1] - v0[1]), caida = (b.cy + r - v[1]) * (movil ? .3 : .75),
        sal = [(v[0] - v0[0]) / dv * caida, (v[1] - v0[1]) / dv * caida];
    if (movil) {          /* baja por la orilla, sin tocar el texto */
      curva(pts, [W - 9, a.b + 40], sal, [0, 60]);
      curva(pts, [W - 9, b.y - 10], [0, 60], [0, 60]);
      curva(pts, vuelta(0), [0, b.cy + r - b.y], [-b.w * .1, 0]);
    } else {              /* cruza por el hueco entre los dos actos */
      curva(pts, vuelta(0), sal, [-r * 4.2, 0]);
    }
    for (i = 1; i <= N * 40; i++) pts.push(vuelta(i / (N * 40)));
    marca(b.b);

    /* Acto 3 · vuelve a su origen: un círculo entero, en calma */
    var c = T[2], Rc = Math.min(c.h * .46, c.w * .4), signo = movil ? 1 : -1, giro = movil ? 1 : 1.5;
    if (movil) {
      curva(pts, [9, b.b + 20], [-b.w * .12, 0], [0, 50]);
      curva(pts, [9, c.y - 6], [0, 60], [0, 60]);
      curva(pts, [c.cx, c.cy + Rc], [0, c.h * .7], [c.w * .3, 0]);
    } else {
      var orilla = [b.x - 30, (b.cy + r) * .62 + (c.cy - Rc) * .38];
      curva(pts, orilla, [-60, 0], [0, 40]);
      curva(pts, [c.cx, c.cy - Rc], [0, (c.cy - Rc - orilla[1]) * .8], [c.w * .7, 0]);
    }
    for (i = 1; i <= 240; i++) { t = i / 240 * Math.PI * 2 * giro; pts.push([c.cx + Rc * Math.sin(t), c.cy + signo * Rc * Math.cos(t)]); }
    marca(c.b);

    /* Acto 4 · se abre en cuatro */
    var d = T[3], nodo = [d.x + d.w * .5, d.y + d.h * .16];
    if (movil) {
      curva(pts, [W - 9, c.b + 50], [c.w * .3, 0], [0, 50]);
      curva(pts, [W - 9, d.y - 46], [0, 60], [0, 40]);
      curva(pts, nodo, [0, 50], [0, d.h * .2]);
    } else curva(pts, nodo, [-c.w * .5, 0], [0, (nodo[1] - c.b) * .9]);
    marca(nodo[1]);

    var L = largo(pts);
    [trazo(pts, '#C9A84C', g * 4.5, .13), trazo(pts, ORO, g)].forEach(function (p) { trazos.push({ p: p, L: L, desde: 0 }); });
    var Lh = 0;
    COLORES.forEach(function (color, k) {
      var q = [nodo.slice()], fx = d.x + d.w * (.08 + .28 * k);
      curva(q, [fx, d.y + d.h * .74], [0, d.h * .34], [0, d.h * .3]);
      q.push([fx, H + 20]);
      var l = largo(q); Lh = Math.max(Lh, l);
      [trazo(q, '#C9A84C', g * 4.5, .13), trazo(q, color, g)].forEach(function (p) {
        svg.insertBefore(p, svg.firstChild);
        trazos.push({ p: p, L: l, desde: L });
      });
    });
    marcas.push([H, L + Lh]);
    claves = marcas;
    trazos.forEach(function (o) { o.p.style.strokeDasharray = o.L + ' ' + (o.L + 40); });
    if (quieto) { actual = 1e9; pintar(); } else { actual = meta(); pintar(); }
  }
  function meta() {
    var y = innerHeight * .74 - sec.getBoundingClientRect().top, i;
    if (!claves.length || y <= claves[0][0]) return 0;
    for (i = 1; i < claves.length; i++) if (y < claves[i][0]) {
      var a = claves[i - 1], b = claves[i];
      return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0] || 1);
    }
    return claves[claves.length - 1][1];
  }
  function pintar() {
    trazos.forEach(function (o) {
      var v = Math.max(0, Math.min(o.L, actual - o.desde));
      o.p.style.strokeDashoffset = o.L - v;
      o.p.style.visibility = v > 0 ? 'visible' : 'hidden';
    });
  }
  var andando = false;
  function paso() {
    var m = meta(), dif = m - actual;
    if (Math.abs(dif) < 1) { actual = m; pintar(); andando = false; return; }
    actual += dif * .12; pintar(); requestAnimationFrame(paso);
  }
  if (svg) {
    tejer();
    if (!quieto) addEventListener('scroll', function () { if (!andando) { andando = true; requestAnimationFrame(paso); } }, { passive: true });
    if ('ResizeObserver' in window) { var antes = ''; new ResizeObserver(function () { var s = sec.offsetWidth + 'x' + sec.offsetHeight; if (s !== antes) { antes = s; tejer(); } }).observe(sec); }
    else addEventListener('resize', tejer);
  }

  /* 4 · El inicio: la línea entre las dos mitades sigue despacio al cursor */
  var inicio = $('inicio');
  if (!quieto && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var xa = 50, xm = 50, vivo = false;
    var mover = function () {
      xa += (xm - xa) * .07;
      inicio.style.setProperty('--x', xa.toFixed(2) + '%');
      if (Math.abs(xm - xa) > .05) requestAnimationFrame(mover); else vivo = false;
    };
    inicio.addEventListener('pointermove', function (e) {
      xm = 50 + (e.clientX / innerWidth - .5) * 9;
      if (!vivo) { vivo = true; requestAnimationFrame(mover); }
    });
    inicio.addEventListener('pointerleave', function () { xm = 50; if (!vivo) { vivo = true; requestAnimationFrame(mover); } });
  }

  /* 5 · Lo que piensas: el espejo humeante se aclara cuando llegas a él */
  if (!quieto && 'IntersectionObserver' in window) {
    var claro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('velado'); claro.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -28% 0px' });
    document.querySelectorAll('.piensas').forEach(function (p) {
      if (p.getBoundingClientRect().top > innerHeight * .72) { p.classList.add('velado'); claro.observe(p); }
    });
  }

  /* 6 · Humo sobre obsidiana (WebGL). A baja resolución, solo a la vista;
     con movimiento reducido queda una imagen fija. Sin WebGL, negro liso. */
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision mediump float;uniform vec2 r;uniform float t;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float b(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}' +
    'void main(){vec2 u=gl_FragCoord.xy/r.y*1.5;vec2 q=vec2(b(u+vec2(0.,-t*.05)),b(u+vec2(5.2,1.3-t*.04)));' +
    'float f=b(u+2.6*q+vec2(t*.015,-t*.07));float s=smoothstep(.42,.95,f)*(.35+q.x);' +
    'float o=smoothstep(.6,.8,q.y)*s;vec3 c=vec3(.02)+vec3(.30)*s+vec3(.30,.21,.07)*o*1.1;' +
    'c+=(h(gl_FragCoord.xy+t)-.5)*.012;gl_FragColor=vec4(c,1.);}';
  function humo(cv) {
    var gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    function sh(tipo, src) { var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    var ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't'), visible = false, ultimo = 0, T = Math.random() * 60 + 20;
    function medir() {
      var w = Math.max(2, Math.round(cv.clientWidth * .4)), a = Math.max(2, Math.round(cv.clientHeight * .4));
      if (cv.width !== w || cv.height !== a) { cv.width = w; cv.height = a; gl.viewport(0, 0, w, a); }
    }
    function dibujar() { medir(); gl.uniform2f(ur, cv.width, cv.height); gl.uniform1f(ut, T); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function ciclo(ms) {
      if (!visible) return;
      if (ms - ultimo > 33) { T += Math.min(.1, (ms - ultimo) / 1000); ultimo = ms; dibujar(); }
      requestAnimationFrame(ciclo);
    }
    dibujar();
    if (quieto) { addEventListener('resize', dibujar); return; }
    new IntersectionObserver(function (e) {
      var v = e[0].isIntersecting; if (v && !visible) { visible = true; requestAnimationFrame(ciclo); } else if (!v) visible = false;
    }).observe(cv);
  }
  try { document.querySelectorAll('.humo').forEach(humo); } catch (_) {}

  /* 6b · El rombo: cada dimensión explica su parte */
  var DIM = {
    tu: ['Tú, en el centro', 'Empezamos por lo personal, seguimos con lo profesional y llegamos a lo comercial. Lo espiritual se reencuentra en el camino, si lo eliges.'],
    personal: ['Tu identidad personal', 'Tu experiencia de vida: quién eres, de dónde vienes y cómo te relacionas con los tuyos. Es el primer paso, porque todo lo demás nace de aquí.'],
    profesional: ['Tu identidad profesional', 'Tu rol: cómo ejerces tu profesión, cómo diriges y cómo te ven quienes trabajan contigo.'],
    comercial: ['Tu identidad comercial', 'Tu estrategia como líder de tu negocio: tu marca, tu servicio, tus clientes y cómo cobras por lo que haces.'],
    espiritual: ['Tu experiencia espiritual', 'Es la parte más libre de ti, por eso no tiene identidad. No se define ni se diseña: se reencuentra y se fortalece, desde tu propia fe. Es una invitación, nunca un requisito.']
  };
  var rombo = $('rombo'), panel = $('dim-panel');
  if (rombo) {
    var mandos = document.querySelectorAll('#rombo .dim, .como .tabs [data-d]');   /* el rombo y las pestañas mueven lo mismo */
    var elegir = function (d) {
      mandos.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.d === d)); });
      document.querySelectorAll('.como-panel').forEach(function (x) { x.classList.toggle('activa', x.dataset.p === d); });
      document.querySelectorAll('.como .marco img').forEach(function (x) { x.classList.toggle('activa', x.dataset.f === d); });   /* la foto acompaña a la identidad */
      rombo.dataset.activa = d;
      if (panel) { $('dim-nombre').textContent = DIM[d][0]; $('dim-desc').textContent = DIM[d][1]; panel.classList.remove('cambia'); void panel.offsetWidth; panel.classList.add('cambia'); }
    };
    mandos.forEach(function (b) { b.addEventListener('click', function () { elegir(b.dataset.d); }); });
    if (!quieto && 'IntersectionObserver' in window) {   /* se dibuja una vez, del centro hacia afuera */
      rombo.classList.add('espera');
      var ver = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { rombo.classList.remove('espera'); ver.disconnect(); } }, { threshold: .3 });
      ver.observe(rombo);
    }
  }

  /* 6b-3 · Radar de ejemplo: cuatro momentos sobre 12 áreas. Los números son inventados. */
  var radar = $('radar'), momentos = [].slice.call(document.querySelectorAll('#momentos button'));
  if (radar) {
    var LECTURAS = [   /* áreas publicadas en mapa.html y evaluacion-agencia.html; «|» parte la etiqueta */
      { a: ['Energía', 'Seguridad', 'Amor|propio', 'Carácter', 'Propósito', 'Vida|social', 'Inteligencia', 'Pareja', 'Profesión', 'Calidad|de vida', 'Visión|de vida', 'Finanzas'],
        m: [[4, 3, 3, 5, 4, 7, 6, 4, 7, 4, 5, 6], [5, 5, 4, 6, 6, 7, 7, 4, 7, 5, 7, 6], [7, 6, 7, 7, 7, 8, 8, 6, 8, 7, 8, 7], [8, 8, 8, 9, 8, 8, 9, 8, 9, 8, 9, 8]],
        t: 'Cada cuatro sesiones vuelves a mirarte en 12 áreas de tu vida. El radar de tu programa se hace a tu medida.' },
      { a: ['Estabilidad', 'Seguridad', 'Entrega', 'Responsa-|bilidad', 'Estrategia', 'Dominio', 'Reclutamiento', 'Formación', 'Agente|novel', 'Agente|consolidado', 'Ritmo|comercial', 'Sucesión'],
        m: [[5, 6, 7, 6, 4, 7, 3, 4, 3, 6, 5, 2], [6, 6, 7, 7, 5, 7, 4, 5, 4, 6, 5, 3], [7, 7, 8, 8, 7, 8, 6, 6, 6, 7, 7, 5], [8, 8, 9, 8, 8, 8, 8, 8, 7, 8, 8, 7]],
        t: 'Seis áreas miran a quien dirige y seis a cómo opera su agencia. Lo que se mueve de un lado se refleja en el otro.', l: ['directores.html', 'Ver la página para directores'] },
      { a: ['Estabilidad', 'Seguridad', 'Entrega', 'Responsa-|bilidad', 'Estrategia', 'Dominio', 'Cartera', 'Contacto', 'Diagnóstico', 'Propuesta', 'Cierre', 'Referidos'],
        m: [[5, 4, 6, 6, 4, 7, 6, 3, 5, 6, 4, 2], [6, 5, 6, 7, 5, 7, 6, 5, 6, 6, 5, 4], [7, 7, 7, 8, 7, 8, 7, 7, 7, 7, 6, 6], [8, 8, 8, 9, 8, 8, 8, 8, 8, 8, 8, 8]],
        t: 'Seis áreas miran al agente y seis a su cartera y su ciclo de ventas. Lo que vives adentro se ve en tu resultado.', l: ['agentes.html', 'Ver la página para agentes'] }];
    var AREAS = LECTURAS[0].a, MEDIDAS = LECTURAS[0].m, donde = 0;
    var RR = 250, el = function (n, a, padre) { var x = document.createElementNS(NS, n); for (var k in a) x.setAttribute(k, a[k]); padre.appendChild(x); return x; };
    var xy = function (i, v) { var a = i * Math.PI / 6 - Math.PI / 2; return [Math.cos(a) * RR * v / 10, Math.sin(a) * RR * v / 10]; };
    var forma = function (vs) { return vs.map(function (v, i) { return xy(i, v).map(function (n) { return n.toFixed(1); }).join(','); }).join(' '); };
    var sv = el('svg', { viewBox: '-430 -326 860 652', role: 'img', 'aria-label': '' }, radar);
    [2, 4, 6, 8, 10].forEach(function (v) { el('polygon', { 'class': 'aro', points: forma(AREAS.map(function () { return v; })) }, sv); });
    var textos = [];
    AREAS.forEach(function (n, i) {
      var f = xy(i, 10), l = xy(i, 11);
      el('line', { 'class': 'eje', x1: 0, y1: 0, x2: f[0], y2: f[1] }, sv);
      textos.push(el('text', { x: l[0].toFixed(1), 'text-anchor': Math.abs(l[0]) < 5 ? 'middle' : l[0] > 0 ? 'start' : 'end' }, sv));
    });
    var rotular = function () {
      sv.setAttribute('aria-label', 'Radar de ejemplo con 12 áreas: ' + AREAS.join(', ').replace(/-\|/g, '').replace(/\|/g, ' '));
      textos.forEach(function (tx, i) {
        var par = AREAS[i].split('|'), l = xy(i, 11); tx.textContent = '';
        tx.setAttribute('y', (l[1] + (l[1] < -200 ? 0 : l[1] > 200 ? 14 : 5) - (par.length - 1) * 8).toFixed(1));
        par.forEach(function (w, j) { el('tspan', j ? { x: l[0].toFixed(1), dy: '1.1em' } : {}, tx).textContent = w; });
      });
    };
    rotular();
    var capas = MEDIDAS.map(function (m) { return el('polygon', { 'class': 'capa', points: forma(m) }, sv); });
    var viva = el('polygon', { 'class': 'viva', points: forma(MEDIDAS[0]) }, sv);
    var puntos = AREAS.map(function () { return el('circle', { 'class': 'punto', r: 4 }, sv); });
    var ahora = MEDIDAS[0].slice(), cuadro = 0;
    var pon = function (vs) { viva.setAttribute('points', forma(vs)); vs.forEach(function (v, i) { var p = xy(i, v); puntos[i].setAttribute('cx', p[0]); puntos[i].setAttribute('cy', p[1]); }); };
    var ir = function (k) {
      donde = k;
      momentos.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === k)); });
      capas.forEach(function (c, i) { c.style.opacity = i < k ? '' : 0; c.classList.toggle('pasada', i < k); });
      var de = ahora.slice(), t0 = performance.now(); cancelAnimationFrame(cuadro);
      if (quieto) { ahora = MEDIDAS[k].slice(); pon(ahora); return; }
      (function anda(t) {
        var f = Math.max(0, Math.min(1, (t - t0) / 900)); f = 1 - Math.pow(1 - f, 3);
        ahora = de.map(function (v, i) { return v + (MEDIDAS[k][i] - v) * f; }); pon(ahora);
        if (f < 1) cuadro = requestAnimationFrame(anda);
      })(t0);
    };
    var tocado = false, cual = [].slice.call(document.querySelectorAll('#lecturas button')), dice = $('lectura-texto');
    cual.forEach(function (b, n) {
      b.addEventListener('click', function () {
        tocado = true; var L = LECTURAS[n]; AREAS = L.a; MEDIDAS = L.m;
        cual.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        capas.forEach(function (c, i) { c.setAttribute('points', forma(MEDIDAS[i])); });
        dice.textContent = L.t;
        if (L.l) { var v = document.createElement('a'); v.href = 'https://jesueugalde-ops.github.io/ADC-Docs/' + L.l[0]; v.textContent = L.l[1]; dice.append(' ', v); }
        rotular(); ir(donde || 3);
      });
    });
    momentos.forEach(function (b, i) { b.addEventListener('click', function () { tocado = true; ir(i); }); });
    pon(ahora); capas.forEach(function (c) { c.style.opacity = 0; });
    if (!quieto && 'IntersectionObserver' in window) {   /* recorre los cuatro momentos una sola vez */
      var una = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return; una.disconnect();
        [1, 2, 3].forEach(function (k) { setTimeout(function () { if (!tocado) ir(k); }, 500 + (k - 1) * 1300); });
      }, { threshold: .5 });
      una.observe(radar);
    }
  }

  /* 6c · Voces: una a la vez */
  var nombres = [].slice.call(document.querySelectorAll('.voces-nombres button'));
  nombres.forEach(function (b) {
    b.addEventListener('click', function () {
      nombres.forEach(function (o) {
        var si = o === b;
        o.setAttribute('aria-pressed', String(si));
        $(o.getAttribute('aria-controls')).classList.toggle('activa', si);
      });
    });
  });

  /* 6d · Los planos y el ciclo se dibujan una vez, cuando llegan a la vista */
  if (!quieto && 'IntersectionObserver' in window) {
    [['.planos', '.hojas'], ['.proceso', '.pasos']].forEach(function (q) {
      var sec = document.querySelector(q[0]); if (!sec) return;
      var cuando = q[0] === '.proceso' ? sec.querySelector('.piezas') : sec.querySelector(q[1]);
      sec.classList.add('espera');
      var mira = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { sec.classList.remove('espera'); mira.disconnect(); } }, { threshold: .35 });
      mira.observe(cuando);
    });
  }

  /* 6e · «Quién soy» se abre cuando alguien llega desde el menú */
  function abrirQuien() { if (location.hash === '#quien' && $('quien')) $('quien').open = true; }
  addEventListener('hashchange', abrirQuien); abrirQuien();
  document.querySelectorAll('a[href="#quien"]').forEach(function (a) { a.addEventListener('click', function () { $('quien').open = true; }); });

  /* 7 · Tú eres tiempo: cuánto lleva la persona aquí (solo con la pestaña a la vista) */
  var reloj = $('reloj'), seg = 0;
  setInterval(function () {
    if (document.hidden) return;
    seg++;
    var m = Math.floor(seg / 60), s = seg % 60;
    reloj.textContent = (m ? m + (m === 1 ? ' minuto' : ' minutos') + (s ? ' y ' : '') : '') + (s || !m ? s + (s === 1 ? ' segundo' : ' segundos') : '');
  }, 1000);

  /* 8 · Línea de WhatsApp: para cambiarla, basta con este número (y el del botón en index.html) */
  var LINEA = '525643440676';
  /* El mensaje de WhatsApp se arma aquí; nada se guarda ni se envía solo */
  var carta = $('carta'), enviar = $('enviar');
  function armar() {
    var r = carta.querySelector('input:checked'), txt = $('mensaje').value.trim();
    var m = 'Hola Fer, vengo de tu página.';
    if (r) m += ' Me trajo aquí ' + r.value + '.';
    if (txt) m += ' ' + txt;
    enviar.href = 'https://wa.me/' + LINEA + '?text=' + encodeURIComponent(m);
  }
  carta.addEventListener('input', armar);
  carta.addEventListener('submit', function (e) { e.preventDefault(); armar(); enviar.click(); });
  armar();
})();
