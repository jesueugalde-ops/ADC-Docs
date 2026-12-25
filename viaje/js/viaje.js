import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as S from './shaders.js';
import { arte } from './arte.js';
import { casa } from './casa.js';
import { plano, usado, carril, cx, cz } from './plano.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const raiz = document.documentElement, lienzo = document.getElementById('cielo');
const barra = document.querySelector('.carga i');
const avance = (n) => barra && (barra.style.transform = `scaleX(${n})`);
let semilla = 7; const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
const gauss = () => Math.sqrt(-2 * Math.log(azar() + 1e-6)) * Math.cos(6.2832 * azar());

async function arranca() {
  const chico = innerWidth < 760;
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .05, 400);

  /* ---------- cielo: se hornea una vez ---------- */
  const hornea = (estudio, lado) => {
    const rt = new THREE.WebGLCubeRenderTarget(lado, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.ShaderMaterial({ vertexShader: S.CIELO_V, fragmentShader: S.CIELO_F, side: THREE.BackSide, uniforms: { uEstudio: { value: estudio } } }));
    const e = new THREE.Scene(); e.add(m); const c = new THREE.CubeCamera(.1, 20, rt);
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; c.update(r, e); r.toneMapping = tm; m.geometry.dispose(); m.material.dispose();
    return rt.texture;
  };
  const cielo = hornea(0, chico ? 768 : 1024), estudio = hornea(1, 512);
  const pm = new THREE.PMREMGenerator(r); escena.environment = pm.fromCubemap(estudio).texture; escena.environmentIntensity = .85;
  avance(.45);

  /* ---------- fondo con hoyo negro (resolución propia, más baja) ---------- */
  const BH = V(0, -1.5, -60), RS = 1.6;
  const rtE = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const inc = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.10, 0, -.30)));
  const uE = { uCielo: { value: cielo }, uInvP: { value: cam.projectionMatrixInverse }, uInvV: { value: cam.matrixWorld }, uOjo: { value: cam.position }, uBH: { value: BH }, uRs: { value: RS }, uT: { value: 0 }, uHay: { value: 1 }, uLuz: { value: 1 }, uInc: { value: inc } };
  const pant = new THREE.BufferGeometry(); pant.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const eFondo = new THREE.Scene(), camF = new THREE.Camera();
  const tri = new THREE.Mesh(pant, new THREE.ShaderMaterial({ vertexShader: S.ESPACIO_V, fragmentShader: S.ESPACIO_F, uniforms: uE, depthTest: false, depthWrite: false })); tri.frustumCulled = false; eFondo.add(tri);
  const fondo = new THREE.Mesh(pant, new THREE.ShaderMaterial({ vertexShader: S.ESPACIO_V, fragmentShader: 'varying vec2 vU;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vU*.5+.5);}', uniforms: { t: { value: rtE.texture } }, depthTest: false, depthWrite: false }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; escena.add(fondo);

  /* ---------- texturas hechas a mano ---------- */
  const pinta = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const cepillo = pinta(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${azar() > .5 ? 255 : 0},${0},0,.05)`; const v = azar() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},.06)`; g.fillRect(azar() * w - 60, azar() * h, 40 + azar() * 220, 1); } });
  const mancha = pinta(512, 512, (g, w, h) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = azar() > .5 ? 255 : 0, q = 4 + azar() * 60; const x = azar() * w, y = azar() * h, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${v},${v},${v},.09)`); d.addColorStop(1, 'transparent'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); } });
  const tela = pinta(256, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const a = (x / 4 + y / 4) % 2; g.fillStyle = a ? '#a5a5a5' : '#565656'; g.fillRect(x, y, 3, 3); } }); tela.repeat.set(26, 9);

  /* ---------- materiales ---------- */
  const oro = new THREE.MeshPhysicalMaterial({ color: '#d9a441', metalness: 1, roughness: .24, bumpMap: cepillo, bumpScale: .35, roughnessMap: null, clearcoat: .35, clearcoatRoughness: .2 });
  const oroHondo = new THREE.MeshStandardMaterial({ color: '#8a6420', metalness: 1, roughness: .42, bumpMap: cepillo, bumpScale: .6 });
  const marfil = new THREE.MeshPhysicalMaterial({ color: '#e6dfcf', metalness: 0, roughness: .42, roughnessMap: mancha, clearcoat: .55, clearcoatRoughness: .28, bumpMap: mancha, bumpScale: .12 });
  const obsid = new THREE.MeshPhysicalMaterial({ color: '#0b0a0c', metalness: .3, roughness: .22, clearcoat: 1, clearcoatRoughness: .08 });
  const goma = new THREE.MeshStandardMaterial({ color: '#121114', roughness: .72, metalness: .1 });
  const acero = new THREE.MeshStandardMaterial({ color: '#77736b', metalness: 1, roughness: .35, bumpMap: cepillo, bumpScale: .4 });
  const luzOro = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.05, .8) });
  const lente = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.0, 2.6) });

  const sol = new THREE.DirectionalLight('#fff0d8', 2.7); sol.position.set(-5, 3.4, 3.4); escena.add(sol, sol.target);
  const frio = new THREE.DirectionalLight('#6f9bff', 1.1); frio.position.set(6, .6, -3); escena.add(frio, frio.target);

  const malla = (g, m, p, pos, rot) => { const o = new THREE.Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); p.add(o); return o; };
  function marcoRombo(a, b, prof, bis) {
    const s = new THREE.Shape([[0, a], [a, 0], [0, -a], [-a, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
    s.holes.push(new THREE.Path([[0, b], [-b, 0], [0, -b], [b, 0]].map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: bis, bevelSize: bis, bevelSegments: 4, curveSegments: 1 }); g.translate(0, 0, -prof / 2); return g;
  }

  /* ---------- EL EXPLORADOR Y LA PERSONA (imágenes de Fer, por capas) ---------- */
  const A = await arte(azar, uE.uT, estudio, chico), casco = A.g, per = A; escena.add(casco); avance(.65);
  const PE = V(0, 0, -9); A.h.position.copy(PE); escena.add(A.h);

  /* ---------- EL REGRESO ---------- */
  const HO = V(0, 600, 0), hogar = await casa(azar, uE.uT); hogar.g.position.copy(HO).add(V(0, .9, 0)); hogar.g.rotation.x = Math.atan2(.65, 9); escena.add(hogar.g);
const vuelo = new THREE.Group(), suelta = A.suelta; suelta.rotation.z = Math.PI / 2; vuelo.add(suelta); escena.add(vuelo);

  /* ---------- 2 · LA NAVE (el rombo, por piezas) ---------- */
  const NA = V(90, 14, -80), nave = new THREE.Group(); nave.scale.setScalar(.80); nave.position.copy(NA); escena.add(nave);
  const pz = { marca: new THREE.Group(), equipo: new THREE.Group(), familia: new THREE.Group(), tu: new THREE.Group(), aro: new THREE.Group(), fuego: new THREE.Group() };
  Object.values(pz).forEach((g) => nave.add(g));
  { const k = 1.62 / 694, R2 = Math.SQRT1_2;
    const cuatro = (f) => { for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.z = i * Math.PI / 2; f(g); } };
    // marco exterior: cuerpo negro entre dos caras de oro, con canal de luz
    malla(marcoRombo(694 * k, 597 * k, .20, .022), obsid, pz.marca);
    for (const z of [-.125, .125]) { malla(marcoRombo(690 * k, 668 * k, .03, .008), oro, pz.marca, [0, 0, z]); malla(marcoRombo(620 * k, 599 * k, .03, .008), oro, pz.marca, [0, 0, z]); malla(marcoRombo(646 * k, 641 * k, .012, .001), luzOro, pz.marca, [0, 0, z * .98]); }
    cuatro((g) => { pz.marca.add(g); const lado = 694 * k * Math.SQRT2;
      // placas sobre cada brazo
      for (let j = 0; j < 9; j++) { const t = (j + 1) / 10 - .5; const p = new THREE.Group(); p.position.set(645 * k * R2 * R2 + t * lado * R2 * .93, 645 * k * R2 * R2 - t * lado * R2 * .93, 0); p.rotation.z = -Math.PI / 4; g.add(p); malla(new THREE.BoxGeometry(.012, .19, .275), goma, p); if (j % 2) { const q = malla(new THREE.CylinderGeometry(.013, .013, .29, 14), oro, p, [.07, 0, 0], [Math.PI / 2, 0, 0]); q.position.y = .0; } }
      // punta: propulsor
      const pu = new THREE.Group(); pu.position.set(0, 660 * k, 0); g.add(pu);
      const pr = new THREE.LatheGeometry([[0, .23], [.075, .23], [.095, .2], [.10, .05], [.13, -.02], [.13, -.12], [.155, -.24], [.14, -.24], [.09, -.10]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 48); pr.rotateX(Math.PI / 2); malla(pr, acero, pu);
      malla(new THREE.TorusGeometry(.131, .012, 10, 48), oro, pu, [0, 0, -.07]); malla(new THREE.TorusGeometry(.10, .010, 10, 48), oro, pu, [0, 0, .19]); malla(new THREE.CircleGeometry(.086, 32), luzOro, pu, [0, 0, -.13], [Math.PI, 0, 0]); malla(new THREE.CircleGeometry(.05, 32), lente, pu, [0, 0, .233]);
      const fl = malla(new THREE.CylinderGeometry(.02, .12, 3.4, 24, 1, true), llama(), pz.fuego); fl.geometry.rotateX(-Math.PI / 2); const pv = V(0, 660 * k, -1.95).applyAxisAngle(V(0, 0, 1), g.rotation.z); fl.position.copy(pv);
    });
    // marco interior: el motor
    malla(marcoRombo(493 * k, 429 * k, .16, .016), oro, pz.equipo); malla(marcoRombo(466 * k, 458 * k, .19, .001), luzOro, pz.equipo);
    cuatro((g) => { pz.equipo.add(g); const lado = 493 * k * Math.SQRT2; for (let j = 0; j < 13; j++) { const t = (j + 1) / 14 - .5; malla(new THREE.BoxGeometry(.030, .155, .215), j % 3 ? oroHondo : obsid, g, [461 * k * .5 + t * lado * R2 * .9, 461 * k * .5 - t * lado * R2 * .9, 0], [0, 0, -Math.PI / 4]); }
      malla(new THREE.CylinderGeometry(.018, .018, .28, 16), acero, g, [0, (493 + 40) * k + .02, 0]); malla(new THREE.SphereGeometry(.05, 24, 16), oro, g, [0, 493 * k, 0]); });
    // la familia: lo más cercano a la persona, con luz de hogar
    { const hogarL = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.3, 1.42, .46) }), perla = new THREE.MeshPhysicalMaterial({ color: '#f2c793', emissive: '#ff8a32', emissiveIntensity: .85, roughness: .28, metalness: .1, clearcoat: 1 });
      malla(marcoRombo(384 * k, 346 * k, .10, .012), oroHondo, pz.familia); malla(marcoRombo(368 * k, 360 * k, .128, .001), hogarL, pz.familia);
      [[0, 1, .078], [1, 0, .062], [0, -1, .078], [-1, 0, .048]].forEach(([x, y, q]) => { const c = [x * 372 * k, y * 372 * k, 0]; malla(new THREE.SphereGeometry(q, 40, 28), perla, pz.familia, c); malla(new THREE.TorusGeometry(q * 1.22, .006, 10, 48), oro, pz.familia, c); }); }
    // núcleo: la persona
    malla(new THREE.SphereGeometry(161 * k, 96, 64), obsid, pz.tu); for (const [a, b] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) malla(new THREE.TorusGeometry(161 * k * 1.012, .0065, 10, 120), luzOro, pz.tu, null, [a, b, 0]);
    malla(new THREE.TorusGeometry(161 * k * 1.30, .016, 14, 140), oro, pz.tu); malla(new THREE.TorusGeometry(161 * k * 1.48, .006, 10, 140), oro, pz.tu, null, [.5, .3, 0]);
    // aro con doce marcas: las doce áreas del radar
    malla(new THREE.TorusGeometry(1.98, .008, 10, 240), oro, pz.aro); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; malla(marcoRombo(.050, .030, .02, .004), i % 3 ? oro : luzOro, pz.aro, [Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0]); }
    for (let i = 0; i < 120; i++) if (i % 10) { const a = i / 120 * 6.2832; malla(new THREE.BoxGeometry(.004, .035, .004), oroHondo, pz.aro, [Math.cos(a) * 1.945, Math.sin(a) * 1.945, 0], [0, 0, a - Math.PI / 2]); }
  }
  function llama() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uF: uFuego, uT: uE.uT }, vertexShader: 'varying float z;varying vec3 n,e;void main(){z=(position.z+1.7)/3.4;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;varying vec3 n,e;uniform float uF,uT;void main(){float c=pow(abs(dot(normalize(n),normalize(e))),2.);float a=pow(clamp(z,0.,1.),3.2)*(.8+.2*sin(z*60.-uT*50.));gl_FragColor=vec4(mix(vec3(1.,.38,.08),vec3(1.,.86,.6),clamp(z,0.,1.))*a*c*uF*2.4,1.);}' }); }

  /* ---------- 3 y 4 · DE LAS IDEAS AL PLANO ---------- */
  const PI_ = V(60, 0, 130), ideas = new THREE.Group(); ideas.position.copy(PI_); escena.add(ideas);
  const N = chico ? 26000 : 62000, uP = { uM: { value: 0 }, uT: uE.uT, uPx: { value: 900 }, uAp: { value: 0 }, uSale: { value: 1 } };
  const pl = plano({ uT: uE.uT, oro, oroHondo, obsid, luzOro, marcoRombo, pinta }); ideas.add(pl.g); uP.uG = pl.U.uG; uP.uNave = pl.U.uNave; let avance4 = 0;
  { const a = new Float32Array(N * 3), b = new Float32Array(N * 3), ca = new Float32Array(N * 3), cb = new Float32Array(N * 3), s = new Float32Array(N), nc = new Float32Array(N), c = new THREE.Color();
    const col = [ // pilares: base x, z, alto, radio, inclinación
      [-6.2, -2, 15.5, 2.5, .10], [-.4, 1, 11.2, 2.0, -.06], [5.6, -3, 8.4, 1.75, -.12]];
    const onda = (y, i) => Math.sin(y * .55 + i * 2.1) * .7 + Math.sin(y * 1.3 + i) * .28;
    const luz = V(-.55, .72, .42).normalize();
    for (let i = 0; i < N; i++) {
      const u = azar(), k = u < .44 ? 0 : u < .74 ? 1 : 2, P = col[k]; s[i] = azar();
      let h = Math.pow(azar(), .85), y = h * P[2], an = azar() * 6.2832;
      const cab = 1 + .55 * Math.exp(-Math.pow((h - .90) * 7, 2)) + .35 * Math.exp(-Math.pow((h - .55) * 9, 2)) * (k === 0 ? 1 : .4);
      let R = P[3] * (1.25 - .85 * h) * cab * (1 + .22 * Math.sin(an * 3 + y * 1.1) + .15 * Math.sin(an * 7 - y * 2.2)); if (h > .93) R *= Math.sqrt(Math.max(0, (1 - h) / .07));
      const den = azar() < .72 ? .93 + .09 * gauss() * .6 : Math.sqrt(azar()); const sal = azar() < .10 ? 1 + Math.abs(gauss()) * .55 : 1;
      const x = P[0] + P[4] * y + onda(y, k) + Math.cos(an) * R * den * sal, z = P[1] + Math.sin(an) * R * den * sal * .8;
      a.set([x, y - 7.2 + (sal > 1 ? Math.abs(gauss()) * .5 : 0), z], i * 3);
      const nL = lim(Math.cos(an) * luz.x + Math.sin(an) * luz.z + (h > .82 ? luz.y * 1.1 : .12)); const br = (.05 + 1.15 * Math.pow(nL, 1.7)) * (.35 + .75 * h) * (sal > 1 ? .5 : 1);
      c.setRGB(1, .47 + .26 * nL, .11 + .32 * nL).lerp(new THREE.Color(.20, .36, .72), (1 - h) * .55 * (1 - nL)); c.multiplyScalar(br * .36); ca.set([c.r, c.g, c.b], i * 3);
      // cada partícula tiene un lugar en el plano: la orilla de un cuadro o la ruta
      const q = azar(), ci = Math.floor(azar() * 10); let cj = Math.floor(azar() * 5); for (let v = 0; v < 6 && !usado(ci, cj); v++) cj = Math.floor(azar() * 5); let px, pz_, py = .02, g = .5;
      if (q < .80) { const L = Math.floor(azar() * 4), m = (azar() - .5) * 1.86, o = .93 * (L % 2 ? 1 : -1); px = cx(ci) + (L < 2 ? m : o); pz_ = cz(cj) + (L < 2 ? o : m); g = .5; nc[i] = pl.nace[ci] + Math.abs(cj - carril[ci]) * .016 + azar() * .03; }
      else { const u = azar(), v = pl.ruta.getPointAt(u); px = v.x + gauss() * .05; py = v.y + gauss() * .05; pz_ = v.z + gauss() * .05; g = 1.0; nc[i] = u + .004; }
      b.set([px, py, pz_], i * 3); c.setRGB(1, .70, .32).multiplyScalar(g * .20); cb.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry(); const at = (n, v, k) => g.setAttribute(n, new THREE.BufferAttribute(v, k)); at('position', a, 3); at('aPlano', b, 3); at('aCol', ca, 3); at('aColP', cb, 3); at('aS', s, 1); at('aN', nc, 1);
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: S.POLVO_V, fragmentShader: S.POLVO_F, uniforms: uP, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; ideas.add(p);
    const G = 120, ga = new Float32Array(G * 3), gc = new Float32Array(G * 3), gs = new Float32Array(G); for (let i = 0; i < G; i++) { const j = Math.floor(azar() * N); ga.set([a[j * 3] + gauss() * 1.6, a[j * 3 + 1] + gauss() * 1.2, a[j * 3 + 2] - 1 - azar() * 5], i * 3); const h = (a[j * 3 + 1] + 7) / 15; c.setRGB(.60, .24, .07).lerp(new THREE.Color(.05, .11, .26), lim(1 - h * 1.1)); c.multiplyScalar(.42); gc.set([c.r, c.g, c.b], i * 3); gs[i] = azar(); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(ga, 3)); gg.setAttribute('aCol', new THREE.BufferAttribute(gc, 3)); gg.setAttribute('aS', new THREE.BufferAttribute(gs, 1));
    const gas = new THREE.Points(gg, new THREE.ShaderMaterial({ vertexShader: S.GAS_V, fragmentShader: S.GAS_F, uniforms: uP, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); gas.frustumCulled = false; gas.renderOrder = -1; ideas.add(gas);
  }
  /* ---------- 5 · LA TIERRA ---------- */
  const TI = PI_.clone().add(V(0, -31.6, -62)), tierra = new THREE.Group(); tierra.position.copy(TI); escena.add(tierra);
  const carga = new THREE.TextureLoader(), tex = (u) => carga.loadAsync(u).then((t) => { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; });
  const [tL, tD, tN] = await Promise.all(['img/luces.webp', 'img/tierra.webp', 'img/nubes.webp'].map(tex)); avance(.8);
  const uTi = { uLuces: { value: tL }, uDia: { value: tD }, uNubes: { value: tN }, uSol: { value: V(.30, .30, -1).normalize() }, uAp: { value: 0 } };
  const globo = malla(new THREE.SphereGeometry(30, 192, 128), new THREE.ShaderMaterial({ vertexShader: S.TIERRA_V, fragmentShader: S.TIERRA_F, uniforms: uTi, transparent: true }), tierra);
  // México queda de frente, cerca del horizonte
  const lat = 23 * Math.PI / 180, lon = -101 * Math.PI / 180, mex = V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
  const este = V(-Math.sin(lon), 0, -Math.cos(lon)), norte = new THREE.Vector3().crossVectors(mex, este).normalize();
  const base = new THREE.Matrix4().makeBasis(este, norte, mex).invert(), giroMex = new THREE.Matrix4().makeRotationX(-.93);
  globo.quaternion.setFromRotationMatrix(giroMex.multiply(base));
  malla(new THREE.SphereGeometry(31.1, 128, 96), new THREE.ShaderMaterial({ vertexShader: S.TIERRA_V, fragmentShader: S.AIRE_F, uniforms: uTi, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), tierra);
  const chispa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uA;void main(){float r=length(u),b=max(1.-r,0.);b*=b;vec3 c=vec3(1.,.93,.78)*7.*smoothstep(.030,.012,r)+vec3(1.,.62,.26)*1.5*exp(-r*22.)+vec3(1.,.42,.13)*.22*exp(-r*5.);gl_FragColor=vec4(c*b*uA,1.);}' })); chispa.scale.setScalar(84); tierra.add(chispa);

  /* ---------- estrellas que se estiran ---------- */
  const E = chico ? 900 : 1700, eg = new THREE.BufferGeometry(), ep = new Float32Array(E * 6), ec = new Float32Array(E * 2), es = new Float32Array(E * 2);
  for (let i = 0; i < E; i++) { const q = [azar() * 60, azar() * 60, azar() * 60], w = azar(); ep.set([...q, ...q], i * 6); ec.set([0, 1], i * 2); es.set([w, w], i * 2); }
  eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('aCola', new THREE.BufferAttribute(ec, 1)); eg.setAttribute('aS', new THREE.BufferAttribute(es, 1));
  const uS = { uVel: { value: V(0, 0, 0) }, uCaja: { value: 60 } };
  const rayas = new THREE.LineSegments(eg, new THREE.ShaderMaterial({ vertexShader: S.ESTRELLA_V, fragmentShader: S.ESTRELLA_F, uniforms: uS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rayas.frustumCulled = false; escena.add(rayas);

  /* ---------- la ruta de la cámara ---------- */
  const q0 = new THREE.Matrix4(), mira = (p, o) => new THREE.Quaternion().setFromRotationMatrix(q0.lookAt(p, o, V(0, 1, 0)));
  const K = [];   // P, posición, a dónde ve, corrimiento del cuadro (x), campo de visión
  const pon = (P, p, o, x = 0, f = 35) => K.push({ P, p, q: mira(p, o), x, f });
  const n = (x, y, z) => NA.clone().add(V(x, y, z)), d = (x, y, z) => PI_.clone().add(V(x, y, z));
  pon(0, V(-.38, .0, 5.78), V(0, .0, 0), .20); pon(.22, V(.16, .04, 5.25), V(0, .04, 0), .18);
  pon(.62, V(0, .46, 1.62), V(0, .46, 0), .0); pon(.74, V(0, .46, .2), V(0, .30, -9), 0, 40);
  const e = (x, y, z) => PE.clone().add(V(x, y, z)), h = (x, y, z) => HO.clone().add(V(x, y, z));
  pon(1.0, e(-.55, .06, 5.05), e(0, 0, 0), 0, 40); pon(1.46, e(.50, -.02, 4.80), e(0, -.02, 0), 0, 40);
  pon(1.72, e(-2.6, .5, .9), BH, .05, 44);
  pon(2.0, V(-3, 3.4, -25), BH, .17, 40); pon(2.42, V(7, 2.6, -36), BH, .17, 40);
  pon(2.72, n(-9, 2, 5), n(0, 0, 0), .1, 38); pon(2.98, n(-3.2, 1.2, 8), n(0, 0, 0), .175, 38); pon(3.42, n(7.9, 2.3, .4), n(0, .1, 0), .17, 38);
  pon(3.56, n(9.4, 2.4, 2), n(-6, 1, -2), .10, 46);
  pon(3.94, d(1.5, .4, 23), d(0, .6, 0), .14, 40); pon(4.42, d(-2.5, 1.2, 18.5), d(0, .9, 0), .14, 40);
  pon(4.80, d(-10.5, 5.2, 11.5), d(-6.8, -1.2, 0), .10, 40); pon(5.12, d(-3.6, 8.4, 17), d(-1.4, -2.6, 0), .11, 42); pon(5.44, d(-3.2, 12.6, 23.5), d(.7, -3.0, 0), .09, 42);
  pon(5.92, d(0, 2.9, -7.4), d(0, 1.4, -40), .185, 42); pon(6.44, d(0, 2.6, -8.6), d(0, 1.3, -40), .185, 42);
  pon(6.74, d(-5.5, 3.4, -20), d(-1, -8, -44), 0, 58);
  K.push({ P: 6.7401, p: h(0, 1.5, 3), q: mira(h(0, 1.5, 3), h(0, 3.2, -9)), x: 0, f: 46 }); pon(7, h(0, .9, 0), h(0, 1.55, -9), 0, 40);
  const pos = V(0, 0, 0), quat = new THREE.Quaternion(); let corr = 0;
  const enRuta = (P) => { let i = 0; while (i < K.length - 2 && P > K[i + 1].P) i++; const a = K[i], b = K[i + 1], t = suave(a.P, b.P, P); pos.lerpVectors(a.p, b.p, t); quat.slerpQuaternions(a.q, b.q, t); corr = a.x + (b.x - a.x) * t; cam.fov = a.f + (b.f - a.f) * t; };

  /* ---------- salida ---------- */
  const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: chico ? 2 : 4 }));
  const brillo = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .50, .98), fin = new ShaderPass(S.FINAL);
  comp.addPass(new RenderPass(escena, cam)); comp.addPass(brillo); comp.addPass(new OutputPass()); comp.addPass(fin);
  let W = 0, H = 0, nivel = 0, angosto = false;
  // si el equipo va lento, primero se ahorra en el fondo; la figura nunca baja de la resolución de la pantalla
  const NIV = [{ d: 1.6, e: .62, m: 4 }, { d: 1.25, e: .50, m: 4 }, { d: 1, e: .46, m: 4 }, { d: 1, e: .34, m: 2 }];
  const mide = () => { W = innerWidth; H = lienzo.clientHeight || innerHeight; angosto = W / H < .95; const nv = NIV[nivel], dpr = Math.max(1, Math.min(devicePixelRatio || 1, nv.d)); r.setPixelRatio(dpr); r.setSize(W, H, false); comp.setPixelRatio(dpr); comp.setSize(W, H); for (const q of [comp.renderTarget1, comp.renderTarget2]) if (q.samples !== (chico ? 2 : nv.m)) { q.samples = chico ? 2 : nv.m; q.dispose(); } const e = nv.e * (chico ? .8 : 1); rtE.setSize(Math.round(W * dpr * e), Math.round(H * dpr * e)); cam.aspect = W / H; };
  mide(); addEventListener('resize', mide);

  // dos puntos del traje: i, en la foto de Fernando; l, en el explorador
  const ANC = [{ i: [446, 335], l: [0.01756, 0.46204, 0.90004] }, { i: [446, 635], l: [-0.01802, -1.02614, 0.89996] }], pantalla = ({ l }) => { const w = casco.localToWorld(V(...l)).project(cam); return [(w.x * .5 + .5) * W, (-w.y * .5 + .5) * H]; };
  const eti = [...document.querySelectorAll('.pieza[data-p]')].map((el) => ({ el, g: pz[el.dataset.p], al: el.dataset.p === 'marca' ? V(0, 1.55, 0) : el.dataset.p === 'equipo' ? V(-.50, -.72, 0) : el.dataset.p === 'familia' ? V(0, .87, 0) : V(0, -.42, 0) }));
  const capas = [...document.querySelectorAll('.pieza[data-c]')].map((el, i) => ({ el, i, al: V(...per.al[el.dataset.c]) })), marcas = [...document.querySelectorAll('.penacho path')];
  const CA = PI_.clone().add(V(0, .86, -18.4)), paradas = [0, 1.4, 2.1, 3.06, 4.1, 5.2, 6.36, 7.14, 8];
  const botones = [...document.querySelectorAll('.orbita button')], textos = [...document.querySelectorAll('.parada .txt')], velo = document.querySelector('.velo');
  const raton = new THREE.Vector2(), ratonS = new THREE.Vector2();
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') raton.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1)); }, { passive: true });
  // cada escena mide lo que mide en la pantalla de verdad; así las barras del teléfono no desfasan los textos
  const esc = [...document.querySelectorAll('.parada')].slice(0, 8); let TO = [];
  const mideE = () => { TO = esc.map((e) => e.getBoundingClientRect().top + scrollY); const u = esc[7].getBoundingClientRect(); TO.push(u.bottom + scrollY); };
  mideE(); addEventListener('resize', mideE); addEventListener('load', mideE); document.fonts?.ready.then(mideE);
  const meta = () => { let j = 0; while (j < 7 && scrollY >= TO[j + 1]) j++; return lim(j + (scrollY - TO[j]) / (TO[j + 1] - TO[j]), 0, 8); };
  const altura = (S) => { const j = Math.min(7, Math.floor(S)); return TO[j] + (S - j) * (TO[j + 1] - TO[j]) + (S >= 8 ? innerHeight * .35 : 0); }, cierre = document.querySelector('.cierre');
  // S es el avance de la página; P, el del viaje. Mientras aparece Fernando, el viaje se queda quieto detrás de él
  const mapa = (S) => S <= 6.42 ? S : S < 7.42 ? 6.42 : S - 1, foto = document.querySelector('.fer');
  const ant = V(0, 0, 0), vel = V(0, 0, 0), tmp = V(0, 0, 0); let S1 = meta(), P = mapa(S1), prim = true;

  function cuadro(t, dt) {
    const rm = quieto.matches; ratonS.lerp(rm ? raton.set(0, 0) : raton, 1 - Math.exp(-dt * 3.5));
    uE.uT.value = rm ? 12 : t; enRuta(P);
    // en teléfono la cámara va junto a la nave y al final se aleja para ver el plano completo
    if (W / H < .95 && P > 4.6 && P < 5.7) { const w = suave(4.62, 4.80, P) * suave(5.66, 5.48, P), f = suave(1.0, 1.2, avance4), n = pl.U.uNave.value, x = (n.x - 1.2) * (1 - f); tmp.copy(PI_).add(V(x - 2.4, 7.4 + 17 * f, 12.5 + 21 * f)); pos.lerp(tmp, w); quat.slerp(mira(tmp, V(x + .5 * (1 - f), .3 - 2.4 * f, 0).add(PI_)), w); }
    cam.position.copy(pos); cam.quaternion.copy(quat);
    // el cuadro se corre para dejarle lugar al texto; en teléfono, hacia arriba
    const cx = angosto ? (P > 2.6 && P < 3.6 ? .035 * suave(2.6, 2.9, P) * suave(3.6, 3.4, P) : 0) : corr, cy = angosto ? (.17 * (1 - suave(.5, .7, P) * suave(.98, .76, P)) * suave(6.74, 6.6, P)) : 0;
    if (angosto) cam.fov = Math.min(cam.fov * (1.42 + .18 * suave(.75, 1, P) * suave(1.75, 1.5, P)), 64);
    cam.setViewOffset(W, H, -cx * W, cy * H, W, H); cam.updateProjectionMatrix();
    const px = suave(.9, .3, P) * .0 + .05 * lim(cam.position.distanceTo(pos) + 1); cam.translateX(ratonS.x * px * (P > .8 ? 5 : 1)); cam.translateY(ratonS.y * px * (P > .8 ? 3 : 1)); cam.updateMatrixWorld();
    if (prim) { ant.copy(cam.position); prim = false; }
    tmp.subVectors(cam.position, ant).divideScalar(Math.max(dt, .008)).multiplyScalar(.045); ant.copy(cam.position); if (tmp.length() > 9) tmp.setLength(9); vel.lerp(tmp, 1 - Math.exp(-dt * 9)); uS.uVel.value.copy(vel); rayas.visible = !rm && vel.length() > .04;
    fin.uniforms.uT.value = t; fin.uniforms.uV.value = rm ? 0 : lim(vel.length() / 5); fin.uniforms.uVelo.value = suave(6.58, 6.73, P) * suave(6.90, 6.75, P);
    const Q = P - 1;   // las escenas de la primera muestra corren un lugar después

    // el explorador: sale con el casco sencillo y vuelve con el penacho
    const vuelve = P > 5.3; A.UE.uMira.value.copy(ratonS); casco.visible = P < .80 || (vuelve && P < 6.74); if (casco.visible) {
      const paso = vuelve ? 0 : suave(3.1, 1.5, cam.position.z); A.UE.uPaso.value = paso; A.UE.uOp.value = vuelve ? suave(5.85, 5.98, P) * (1 - suave(6.72, 6.90, S1)) : suave(.55, 1.05, cam.position.z); A.UE.uPie.value = angosto ? 1 : 0;
      casco.position.copy(vuelve ? CA : tmp.set(0, 0, 0)); if (vuelve) casco.position.y -= (1 - suave(5.55, 5.97, P)) * 7; casco.scale.setScalar(vuelve ? (angosto ? .98 : 1.47) : 1.06);
      const fijo = (1 - paso) * (1 - suave(6.34, 6.48, S1)); casco.quaternion.identity(); casco.rotateY((ratonS.x * .10 + Math.sin(t * .37) * .012) * fijo); casco.rotateX((-ratonS.y * .05) * fijo);
      A.abre(vuelve ? suave(5.86, 6.40, P) : 0); A.UE.uAtras.value = vuelve ? 1 : 0; if (vuelve) A.UE.uSolP.value.copy(TI).addScaledVector(uTi.uSol.value, 76).add(V(0, 18.9, 0));
    }
    // la persona
    A.h.visible = P > .66 && P < 1.9; if (A.h.visible) {
      A.pon(P); A.U.uOp.value *= suave(1.74, 1.56, P); A.U.uPie.value = angosto ? 1 : 1 - suave(.92, 1.06, P); A.h.position.x = PE.x - (angosto ? A.cx * .92 : Math.max(0, 1.0 - W / H / 1.78) * 1.6); A.h.position.y = angosto ? .15 : 0;
      A.h.rotation.y = ratonS.x * .07 * (1 - suave(1.46, 1.6, P));
    }
    { const f = Math.max(casco.visible || P > 6.74 ? 1 : 0, A.h.visible ? suave(1.7, 1.55, P) : 0) ; brillo.threshold = .98 + f * 1.5; brillo.strength = .42 - f * .16; }
    { const act = P < .92 ? 0 : P < 1.04 ? 1 : P < 1.16 ? 2 : P < 1.27 ? 3 : 4; capas.forEach(({ el, i, al }) => { const o = A.h.visible ? suave(.84 + i * .115, .90 + i * .115, P) * suave(1.60, 1.50, P) * (angosto && i !== act ? 0 : 1) : 0; el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden'; if (o > .02) { const w = A.h.localToWorld(al.clone()).project(cam); el.style.transform = `translate(${lim((w.x * .5 + .5) * W, 64, W - (angosto ? 96 : 64)).toFixed(1)}px,${lim((-w.y * .5 + .5) * H, 104, H - 104).toFixed(1)}px)`; } }); }
    uE.uHay.value = suave(1.50, 1.80, P) * suave(2.62, 2.5, Q); uE.uLuz.value = (1 - suave(6.72, 6.75, P)) * (1 - .72 * suave(.70, .95, P) * suave(1.75, 1.55, P));

    // nave
    nave.visible = Q > 1.5 && Q < 2.92; if (nave.visible) { sol.intensity = 2.7;
      const ab = suave(1.62, 1.98, Q) * suave(2.44, 2.20, Q), sale = suave(2.48, 2.86, Q);
      const ir = tmp.set(0, 0, -1).applyQuaternion(cam.quaternion);
      nave.position.copy(NA).addScaledVector(ir, sale * sale * 70); if (sale > 0) nave.position.lerp(cam.position.clone().addScaledVector(ir, 9 + 90 * sale * sale).addScaledVector(V(0, 1, 0), .6), suave(0, .35, sale));
      nave.quaternion.slerpQuaternions(cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.34, -.92, .06))), cam.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.16, Math.PI - .22, 0))), sale);
      nave.scale.setScalar(angosto ? .60 : .80); nave.rotateZ(rm ? 0 : Math.sin(t * .3) * .05);
      pz.aro.position.z = -1.55 * ab; pz.marca.position.z = -.35 * ab; pz.equipo.position.z = .72 * ab; pz.familia.position.z = 1.72 * ab; pz.tu.position.z = 2.62 * ab;
      const junto = 1 - ab; pz.equipo.rotation.set(0, junto * Math.sin(t * .45) * .55, 0); pz.familia.rotation.set(0, -junto * Math.sin(t * .45) * .35, 0); pz.aro.rotation.z = t * .06; pz.tu.rotation.set(t * .25, t * .32, 0);
      uFuego.value = suave(2.38, 2.6, Q) * (1 - .0 * sale); pz.fuego.visible = uFuego.value > .01;
      sol.position.copy(NA).add(V(4, 9, 7)); sol.target.position.copy(NA); frio.position.copy(NA).add(V(-6, -3, 6)); frio.target.position.copy(NA);
      eti.forEach(({ el, g, al }, i) => { const w = nave.localToWorld(al.clone().add(g.position)).project(cam), o = suave(.50 + i * .12, .62 + i * .12, ab); el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden'; el.style.transform = `translate(${((w.x * .5 + .5) * W).toFixed(1)}px,${((-w.y * .5 + .5) * H).toFixed(1)}px)`; });
    } else eti.forEach(({ el }) => { el.style.visibility = 'hidden'; });

    // ideas y plano
    ideas.visible = Q > 2.55 && Q < 4.98; if (ideas.visible) {
      const m = suave(3.36, 3.78, Q); uP.uAp.value = suave(2.60, 3.0, Q); uP.uM.value = m; uP.uSale.value = suave(4.95, 4.55, Q); uP.uPx.value = r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
      // la nave avanza al deslizar; si te detienes a leer, sigue sola hasta terminar el plano
      if (P < 4.55) avance4 = 0; else if (P > 4.86) avance4 = Math.min(1.2, avance4 + (rm ? 1 : dt * .10)); const des = 1.2 * lim((P - 4.62) / .80); avance4 = Math.max(avance4, des);
      pl.pon(P < 4.62 ? 0 : avance4, suave(4.56, 4.68, P) * uP.uSale.value, t, rm, cam, W, H, angosto); pl.g.visible = P > 4.55;
    } else pl.fuera();
    tierra.visible = Q > 4.2 && P < 6.742; if (tierra.visible) { uTi.uAp.value = suave(4.46, 4.84, Q); const s = uTi.uSol.value; s.set(.13, .02 + .13 * suave(4.4, 5, Q) + (rm ? 0 : .004 * Math.sin(t * .2)), -1).normalize(); chispa.position.copy(s).multiplyScalar(76).add(V(0, 18.9, 0)); chispa.quaternion.copy(cam.quaternion); chispa.material.uniforms.uA.value = suave(4.62, 4.98, Q); }

    // la pluma que se gana en cada parada: cruza el cuadro y se guarda arriba
    { const j = Math.floor(P - .52), f = lim((P - (j + .52)) / .46), ve = j >= 0 && j < 6 && f > 0 && f < 1 && !rm, cae = P > 6.76;
      vuelo.visible = ve || cae; if (ve) { const al = 5, hh = Math.tan(cam.fov * Math.PI / 360) * al, ww = hh * W / H, a = f * f * (3 - 2 * f), des = angosto ? .0 : cx * 2; const x = THREE.MathUtils.lerp(-1.15, .90, a) , y = -.75 + 1.60 * Math.pow(a, 1.5) + Math.sin(a * 6.3) * .13;
        vuelo.position.set((x - des) * ww, (y - cy * 2) * hh, -al).applyMatrix4(cam.matrixWorld); vuelo.quaternion.copy(cam.quaternion); vuelo.rotateZ(1.2 - a * 1.9 + Math.sin(a * 9) * .35); vuelo.rotateY(Math.sin(a * 8) * .9); vuelo.scale.setScalar(THREE.MathUtils.lerp(angosto ? .62 : .95, .10, a * a) * suave(0, .12, f)); A.US.uOp.value = 1; }
      if (cae) { const a = rm ? .8 : (t * .045) % 1, k = suave(0, .1, a) * suave(1, .9, a); vuelo.position.copy(HO).add(V((angosto ? .1 : -1.3) + Math.sin(a * 11) * .45, 4.2 - a * 4.0, -8.6)); vuelo.quaternion.identity(); vuelo.rotateZ(1.15 + Math.sin(a * 11 + 1) * .55); vuelo.rotateY(a * 5); vuelo.scale.setScalar(angosto ? .45 : .62); A.US.uOp.value = k * suave(6.76, 6.95, P); }
      marcas.forEach((m, k) => m.classList.toggle('va', P > k + .96)); }
    hogar.g.visible = P > 6.7; if (hogar.g.visible) { hogar.U.uOp.value = suave(6.74, 6.9, P); hogar.pon(W / H, angosto ? 56.8 : 40, P, H, rm); }
    const i = Math.min(8, Math.max(0, Math.round(S1 - .08))); if (raiz.dataset.i !== String(i)) { raiz.dataset.i = i; botones.forEach((b, j) => b.toggleAttribute('aria-current', j === i)); }
    // Fernando: su traje se encima con el del explorador, punto por punto. Primero se aclara la visera, después se va el casco
    { const o = suave(6.50, 6.62, S1) * suave(7.60, 7.42, S1); foto.style.opacity = o.toFixed(3); foto.style.visibility = o > .01 ? 'visible' : 'hidden';
      if (o > .01) { const [ax, ay] = pantalla(ANC[0]), [bx, by] = pantalla(ANC[1]), L = ANC[1].i[1] - ANC[0].i[1], c = (by - ay) / L, n = -(bx - ax) / L, z = 1 + (angosto ? .20 : .05) * suave(6.90, 7.30, S1), sube = angosto ? -.055 * H * suave(6.90, 7.30, S1) : 0, ix = ANC[0].i[0], iy = ANC[0].i[1];
        foto.style.transform = `matrix(${c * z},${n * z},${-n * z},${c * z},${ax - (c * ix - n * iy) * z},${ay - (n * ix + c * iy) * z + sube})`;
        const g = suave(6.52, 6.64, S1), k = suave(6.62, 6.84, S1); foto.style.setProperty('--r', (40 + 92 * g + 900 * k).toFixed(0) + 'px'); foto.style.setProperty('--s', (26 + 330 * k).toFixed(0) + 'px'); } }
    let ve = 0; textos.forEach((x, j) => { const o = j === 8 ? suave(6.78, 6.96, P) * suave(.52, .92, cierre.getBoundingClientRect().top / innerHeight) : j === 7 ? suave(6.66, 6.94, S1) * suave(7.60, 7.44, S1) : j === 0 ? suave(.50, .26, P) : suave(j - .32, j - .04, P) * suave(j + .62, j + .44, P) * (j === 6 ? 1 - suave(6.38, 6.54, S1) : 1); x.style.opacity = o.toFixed(3); x.style.pointerEvents = o < .4 ? 'none' : ''; if (j < 8) ve = Math.max(ve, o); }); velo.style.opacity = ve.toFixed(3);

    r.setRenderTarget(rtE); const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.render(eFondo, camF); r.toneMapping = tm; r.setRenderTarget(null); comp.render(dt);
  }

  botones.forEach((b, j) => b.addEventListener('click', () => scrollTo({ top: altura(paradas[j]), behavior: quieto.matches ? 'auto' : 'smooth' })));
  document.getElementById('volver')?.addEventListener('click', () => scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' }));

  await r.compileAsync(escena, cam).catch(() => {}); avance(1);
  cuadro(0, .016); raiz.classList.add('listo');
  self.viaje = { nivel(n) { nivel = n; mide(); }, ver(p, t = 8) { S1 = p; P = mapa(p); ratonS.set(0, 0); prim = true; cuadro(t, .016); prim = true; cuadro(t, .016); }, mide, altura, punto(x, y) { const w = casco.localToWorld(V(x, y, .9)).project(cam); return [(w.x * .5 + .5) * W, (-w.y * .5 + .5) * H]; }, deShot(fx, fy) { const v = V(fx * 2 - 1, 1 - fy * 2, .5).unproject(cam).sub(cam.position); const k = (casco.position.z + .9 * casco.scale.z - cam.position.z) / v.z; return casco.worldToLocal(cam.position.clone().addScaledVector(v, k)).toArray(); } };
  if (self.sinBucle) return;

  let ult = performance.now(), cuenta = 0, suma = 0;
  const bucle = (ah) => {
    requestAnimationFrame(bucle); const dt = Math.min(.06, (ah - ult) / 1000); suma += ah - ult; ult = ah; if (document.hidden) { suma = cuenta = 0; return; }
    S1 += (meta() - S1) * (quieto.matches ? 1 : 1 - Math.exp(-dt * 4.2)); P = mapa(S1); cuadro(ah / 1000, dt);
    if (++cuenta === 45) { const ms = suma / 45; if (ms > 42 && nivel < 3) { nivel++; mide(); } cuenta = suma = 0; }
  };
  requestAnimationFrame(bucle);
}
const uFuego = { value: 0 };
arranca().catch((e) => { console.error(e); raiz.classList.add('listo', 'sin3d'); });
