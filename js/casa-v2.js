/* Casa Fer U · v2. Sin rastreo y sin guardar nada. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, todos = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* Mini plano: enciende el cuarto donde estás */
  var mini = $('mini'), nombre = $('mini-nombre'), barra = $('barra'), dlg = $('plano-dlg'), secs = todos('[data-cuarto]'), actual = '';
  function ver() {
    var y = innerHeight * .42, s = secs[0];
    secs.forEach(function (e) { if (e.getBoundingClientRect().top <= y) s = e; });
    barra.classList.toggle('visible', scrollY > innerHeight * .7);
    if (s.dataset.cuarto === actual) return;
    actual = s.dataset.cuarto; nombre.textContent = s.dataset.nombre;
    todos('i', mini).forEach(function (i) { i.classList.toggle('aqui', i.className.indexOf('g-' + actual) > -1); });
  }
  var pend = false;
  addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; ver(); }); } }, { passive: true });
  addEventListener('resize', ver); ver();
  if (dlg && dlg.showModal) {
    mini.addEventListener('click', function () { dlg.showModal(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('a,.cerrar')) dlg.close(); });
  } else mini.addEventListener('click', function () { $('casa').scrollIntoView(); });

  /* Galería: la foto en grande */
  var fd = $('foto-dlg');
  if (fd && fd.showModal) {
    todos('.gf').forEach(function (b) { b.addEventListener('click', function () { var i = b.querySelector('img'), g = fd.querySelector('img'); g.src = i.src; g.alt = i.alt; fd.querySelector('p').textContent = b.dataset.pie; fd.showModal(); }); });
    fd.addEventListener('click', function (e) { if (e.target === fd || e.target.closest('.cerrar')) fd.close(); });
  }

  /* El rombo elige qué dimensión se ve, con su foto */
  var rd = $('elige-dim');
  if (rd) todos('button', rd).forEach(function (x) {
    x.addEventListener('click', function () {
      todos('button', rd).forEach(function (y) { y.setAttribute('aria-pressed', String(y === x)); });
      todos('[data-dim]').forEach(function (a) { a.classList.toggle('activa', a.dataset.dim === x.dataset.v); });
    });
  });

  /* Grupos de botones: radar y casos */
  todos('.elige').forEach(function (g) {
    var b = todos('button', g);
    b.forEach(function (x) {
      x.addEventListener('click', function () {
        b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); });
        var v = x.dataset.v;
        if (g.dataset.que === 'radar') todos('.casa-radar svg').forEach(function (s) { s.toggleAttribute('hidden', s.dataset.r !== v); });
        else todos('[data-de]').forEach(function (c) { c.hidden = v !== 'todo' && c.dataset.de.split(' ').indexOf(v) < 0; });
      });
    });
  });

  /* Un enlace a algo que está dentro de un desplegable lo abre */
  function abre() { var e = location.hash.length > 1 && $(decodeURIComponent(location.hash.slice(1))), d = e && e.closest('details'); if (d) { for (var p = d; p; p = p.parentElement.closest('details')) p.open = true; e.scrollIntoView(); } }
  addEventListener('hashchange', abre); abre();

  /* La carta arma el mensaje de WhatsApp */
  var f = $('carta'), a = $('enviar');
  function arma() {
    var c = f.querySelector('input:checked'), m = $('mensaje').value.trim();
    a.href = 'https://wa.me/525643440676?text=' + encodeURIComponent('Hola Fer, vengo de tu página' + (c ? '. Me trajo ' + c.value : '') + '.' + (m ? ' ' + m : ''));
  }
  f.addEventListener('input', arma); f.addEventListener('submit', function (e) { e.preventDefault(); arma(); a.click(); }); arma();
  var r = $('reloj'), t0 = Date.now();
  if (r) setInterval(function () { var m = Math.floor((Date.now() - t0) / 60000); if (m) r.textContent = m === 1 ? 'un minuto' : m + ' minutos'; }, 5000);
})();
