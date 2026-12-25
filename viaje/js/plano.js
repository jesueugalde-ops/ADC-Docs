// Las ideas se vuelven plano: la nave avanza y, a su paso, se arma la ruta. 10 momentos por 5 carriles, como un plano de servicio.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const COL = 10, CAR = 5, LADO = 2;
export const carril = [1, 0, 1, 3, 2, 0, 1, 3, 1, 0], alto = [.55, .95, .6, 1.25, .8, 1.5, 1.05, .75, 1.45, 1.9];   // por dónde pasa la ruta y a qué altura
export const cx = (i) => (i - 4.5) * LADO, cz = (j) => (j - 2) * LADO;
// qué cuadros se usan en cada momento (carriles de arriba hacia abajo)
const USA = ['11010', '11100', '01110', '10110', '01111', '11100', '11011', '01110', '11101', '11100'];
export const usado = (i, j) => j === carril[i] || USA[i][j] === '1';
const HITOS = [0, 2, 4, 6, 9];

export function plano({ uT, oro, oroHondo, obsid, luzOro, marcoRombo, pinta }) {
  const g = new THREE.Group(), U = { uT, uG: { value: 0 }, uOp: { value: 1 }, uNave: { value: V(0, 0, 0) } };
  const ruta = new THREE.CatmullRomCurve3([V(-13.5, 3.4, -3.5), V(-11.2, 1.7, -2.6), ...carril.map((c, i) => V(cx(i), alto[i], cz(c)))], false, 'catmullrom', .42);
  // en qué momento del recorrido llega la nave a cada columna
  const nace = []; { const n = 1200, L = ruta.getLengths(n), T = L[n]; let i = 0; for (let k = 0; k <= n && i < COL; k++) if (ruta.getPoint(k / n).x >= cx(i) - .002) { nace.push(L[k] / T); i++; } while (nace.length < COL) nace.push(1); }

  /* dibujos de línea para los cuadros */
  const D = [
    (c) => { c.moveTo(12, 50); c.quadraticCurveTo(50, 12, 88, 50); c.quadraticCurveTo(50, 88, 12, 50); c.moveTo(63, 50); c.arc(50, 50, 13, 0, 7); },                                   // ojo
    (c) => { c.roundRect(30, 12, 40, 76, 8); c.moveTo(44, 78); c.lineTo(56, 78); },                                                                                                    // teléfono
    (c) => { c.moveTo(66, 32); c.arc(50, 32, 16, 0, 6.2832); c.moveTo(20, 86); c.quadraticCurveTo(20, 56, 50, 56); c.quadraticCurveTo(80, 56, 80, 86); },                               // persona
    (c) => { c.moveTo(14, 20); c.lineTo(86, 20); c.lineTo(86, 66); c.lineTo(46, 66); c.lineTo(28, 84); c.lineTo(28, 66); c.lineTo(14, 66); c.closePath(); c.moveTo(30, 36); c.lineTo(70, 36); c.moveTo(30, 50); c.lineTo(56, 50); }, // palabra
    (c) => { c.moveTo(50, 84); c.bezierCurveTo(-6, 46, 22, 4, 50, 32); c.bezierCurveTo(78, 4, 106, 46, 50, 84); },                                                                       // corazón
    (c) => { c.moveTo(24, 12); c.lineTo(62, 12); c.lineTo(78, 28); c.lineTo(78, 88); c.lineTo(24, 88); c.closePath(); for (const y of [40, 54, 68]) { c.moveTo(36, y); c.lineTo(66, y); } }, // documento
    (c) => { for (const [x, y] of [[33, 34], [67, 34]]) { c.moveTo(x + 11, y); c.arc(x, y, 11, 0, 6.2832); } c.moveTo(12, 80); c.quadraticCurveTo(12, 54, 33, 54); c.quadraticCurveTo(50, 54, 50, 74); c.quadraticCurveTo(50, 54, 67, 54); c.quadraticCurveTo(88, 54, 88, 80); }, // equipo
    (c) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(50 + Math.cos(a) * 27, 50 + Math.sin(a) * 27); c.lineTo(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40); } c.moveTo(77, 50); c.arc(50, 50, 27, 0, 6.2832); c.moveTo(60, 50); c.arc(50, 50, 10, 0, 6.2832); }, // engrane
    (c) => { c.moveTo(86, 50); c.arc(50, 50, 36, 0, 6.2832); c.moveTo(50, 28); c.lineTo(50, 50); c.lineTo(66, 60); },                                                                    // reloj
    (c) => { c.moveTo(14, 48); c.lineTo(50, 16); c.lineTo(86, 48); c.moveTo(24, 42); c.lineTo(24, 86); c.lineTo(76, 86); c.lineTo(76, 42); c.moveTo(42, 86); c.lineTo(42, 60); c.lineTo(58, 60); c.lineTo(58, 86); }, // casa
    (c) => { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 17 : 40; c[i ? 'lineTo' : 'moveTo'](50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } },     // estrella
    (c) => { c.moveTo(14, 14); c.lineTo(14, 86); c.lineTo(88, 86); c.moveTo(26, 68); c.lineTo(44, 48); c.lineTo(58, 58); c.lineTo(82, 26); },                                            // medida
  ];
  const tI = pinta(1024, 768, (c) => { c.clearRect(0, 0, 1024, 768); c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 768); c.strokeStyle = '#fff'; c.lineWidth = 4.6; c.lineCap = c.lineJoin = 'round'; D.forEach((d, i) => { c.save(); c.translate((i % 4) * 256 + 38, Math.floor(i / 4) * 256 + 38); c.scale(1.8, 1.8); c.beginPath(); d(c); c.stroke(); c.restore(); }); });
  tI.wrapS = tI.wrapT = THREE.ClampToEdgeWrapping; tI.anisotropy = 8;
  const PORCARRIL = [[0, 1, 3, 10], [2, 4, 3, 9], [2, 3, 8, 5], [6, 8, 5, 6], [7, 11, 5, 7]];

  /* cuadros: suben, giran y caen en su lugar */
  { const G = new THREE.PlaneGeometry(1.86, 1.86, 1, 1); G.rotateX(-Math.PI / 2); const I = new THREE.InstancedBufferGeometry(); I.index = G.index; I.attributes.position = G.attributes.position; I.attributes.uv = G.attributes.uv; const n = COL * CAR, p = new Float32Array(n * 3), q = new Float32Array(n * 3);
    for (let i = 0; i < COL; i++) for (let j = 0; j < CAR; j++) { const k = i * CAR + j, ru = j === carril[i]; p.set([cx(i), 0, cz(j)], k * 3); const L = PORCARRIL[j]; q.set([nace[i] - .012 + Math.abs(j - carril[i]) * .016, L[(i * 3 + j) % L.length], ru ? 2 : USA[i][j] === '1' ? 1 : 0], k * 3); }
    I.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 3)); I.setAttribute('aD', new THREE.InstancedBufferAttribute(q, 3)); I.instanceCount = n;
    const m = new THREE.Mesh(I, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uI: { value: tI } }, vertexShader: `attribute vec3 aP,aD;varying vec2 vU;varying vec3 vD,vW;varying float vT;uniform float uG;
      void main(){float t=clamp((uG-aD.x)/.075,0.,1.),e=1.-pow(1.-t,3.),b=sin(t*3.1416)*.55*(1.-t);float an=(1.-e)*2.2;vec3 p=position;p.yz=mat2(cos(an),sin(an),-sin(an),cos(an))*p.yz;p*=mix(.35,1.,e);p+=aP;p.y+=-1.9*(1.-e)+b;vU=uv;vD=aD;vT=t;vW=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 vU;varying vec3 vD,vW;varying float vT;uniform sampler2D uI;uniform float uG,uOp,uT;uniform vec3 uNave;
      float lin(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.4,d);}
      void main(){if(vT<=0.)discard;vec2 q=abs(vU-.5);float bo=.5-max(q.x,q.y);float usa=step(.5,vD.z),ru=step(1.5,vD.z);
        vec2 r=abs(fract(vU*8.+.5)-.5)/8.;float rej=lin(min(r.x,r.y),.0009);
        float marco=lin(bo,.010);vec2 es=.5-q;float esq=lin(min(es.x,es.y),.022)*step(max(es.x,es.y),.15);
        vec2 ic=(vU-.5)/.62+.5;float dentro=step(0.,ic.x)*step(ic.x,1.)*step(0.,ic.y)*step(ic.y,1.);float id=floor(vD.y+.5);vec2 a=vec2((mod(id,4.)+ic.x)/4.,1.-(floor(id/4.)+1.-ic.y)/3.);
        float d=texture2D(uI,a).r*dentro*usa;float vis=smoothstep(.35,1.,vT);
        float fl=exp(-max(uG-vD.x-.06,0.)*26.)*vT;float ce=exp(-dot(vW-uNave,vW-uNave)*.16);
        vec3 az=vec3(.085,.155,.30),au=vec3(1.,.66,.26);
        vec3 c=vec3(.005,.008,.016)*mix(.3,1.,usa)+az*rej*mix(.05,.16,usa)+mix(az*.16,au*.70,usa)*marco*.7+mix(az*.75,au*1.7,usa)*esq*.8+au*d*mix(.75,1.5,ru)*vis;
        c+=au*(usa*.018+ru*.050)*(1.-smoothstep(.0,.72,length(vU-.5)));c+=au*fl*mix(.35,1.,usa)*(.035+marco*1.3+d*1.6)+au*ce*(.035+rej*.16+marco*.35);
        float al=mix(.10,.84,usa)*smoothstep(0.,.35,vT)*uOp;gl_FragColor=vec4(c*uOp,al);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = 1; g.add(m); }

  /* conexiones: cada momento baja a lo que lo sostiene */
  { const P = [], B = [], I = []; const tira = (a, b, w, n0, n1, tipo) => { const d = b.clone().sub(a), l = d.length(); const s = Math.abs(d.y) > .8 * l ? V(w, 0, 0) : V(d.z, 0, -d.x).setLength(w); const k = P.length / 3; for (const [q, e] of [[a, 0], [b, 1]]) for (const h of [-1, 1]) { P.push(q.x + s.x * h, q.y + s.y * h, q.z + s.z * h); B.push(n0 + (n1 - n0) * e, l * e, tipo, h); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); };
    for (let i = 0; i < COL; i++) { const c = carril[i], n = nace[i]; for (let j = 0; j < CAR; j++) if (j !== c && USA[i][j] === '1') { const s = Math.sign(j - c); tira(V(cx(i) + .78, .03, cz(c) + s * .5), V(cx(i) + .78, .03, cz(j) + s * .3), .013, n + .02, n + .07 + Math.abs(j - c) * .012, 0); }
      for (const o of [0]) { tira(V(cx(i), .02, cz(c)), V(cx(i), alto[i], cz(c)), .011, n - .004, n + .012, 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); G.setIndex(I);
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'attribute vec4 aB;varying vec4 vB;void main(){vB=aB;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec4 vB;uniform float uG,uOp,uT;void main(){if(uG<vB.x)discard;float p=pow(.5+.5*sin(vB.y*3.-uT*3.),8.);float fl=exp(-(uG-vB.x)*40.);gl_FragColor=vec4(vec3(1.,.62,.24)*(mix(.55+p*1.6,.5,vB.z)+fl*2.)*uOp,1.);}' })); m.frustumCulled = false; m.renderOrder = 2; g.add(m); }

  /* la ruta: se dibuja detrás de la nave */
  const tubo = new THREE.TubeGeometry(ruta, 420, .036, 10), halo = new THREE.TubeGeometry(ruta, 260, .15, 10);
  const matR = (h) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying float u;varying vec3 n,e;void main(){u=uv.x;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `varying float u;varying vec3 n,e;uniform float uG,uOp,uT;void main(){float g=min(uG,1.);if(u>g)discard;float ca=exp(-(g-u)*30.)*.6,p=pow(.5+.5*sin(u*40.-uT*2.2),14.)*smoothstep(1.,1.15,uG),in_=smoothstep(.02,.16,u);float f=${h ? 'pow(abs(dot(normalize(n),normalize(e))),3.)*.13' : '1.'};gl_FragColor=vec4(mix(vec3(1.5,.86,.28),vec3(4.2,2.9,1.4),clamp(ca+p*.7,0.,1.))*f*in_*uOp,1.);}` });
  for (const [G, h, o] of [[tubo, 0, 4], [halo, 1, 3]]) { const m = new THREE.Mesh(G, matR(h)); m.frustumCulled = false; m.renderOrder = o; g.add(m); }

  /* arcos: un rombo de oro por el que pasa la nave en los momentos que marcan la ruta */
  const arcos = HITOS.map((i) => { const a = new THREE.Group(), u = nace[i], t = ruta.getTangentAt(Math.min(u, .999)); a.add(new THREE.Mesh(marcoRombo(1.12, .99, .10, .014), oro), new THREE.Mesh(marcoRombo(1.06, 1.045, .125, .001), luzOro)); a.position.copy(ruta.getPointAt(u)); const giro = Math.atan2(t.x, t.z) * .45 + .42; g.add(a); return { a, u, giro, punta: V(0, .95, 0) }; });
  // marcas chicas en los demás
  const G2 = new THREE.OctahedronGeometry(.075), marcas = nace.map((u, i) => { const m = new THREE.Mesh(G2, luzOro); m.position.copy(ruta.getPointAt(u)); g.add(m); return { m, u }; });

  /* la nave de rombos, en chico */
  const nave = new THREE.Group(), cuerpo = new THREE.Group(); nave.add(cuerpo); g.add(nave);
  cuerpo.add(new THREE.Mesh(marcoRombo(.46, .385, .10, .010), obsid), new THREE.Mesh(marcoRombo(.468, .448, .125, .003), oro), new THREE.Mesh(marcoRombo(.402, .390, .125, .002), luzOro));
  const medio = new THREE.Mesh(marcoRombo(.315, .275, .07, .006), oro), hogar = new THREE.Mesh(marcoRombo(.225, .205, .05, .003), luzOro), centro = new THREE.Mesh(new THREE.SphereGeometry(.085, 32, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.6, .8) })); cuerpo.add(medio, hogar, centro);
  const brillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinta(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,196,110,.22)'); r.addColorStop(.35, 'rgba(255,150,60,.07)'); r.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); brillo.scale.setScalar(2.6); brillo.renderOrder = 5; nave.add(brillo);

  const eti = [...document.querySelectorAll('.pieza[data-m]')], w = V(0, 0, 0), t1 = V(0, 0, 0);
  return { g, U, ruta, nace,
    // G: qué tanto se ha construido (0 a 1.2) · op: visibilidad · ver(p) coloca las etiquetas
    pon(G, op, t, rm, cam, W, H, angosto) {
      U.uG.value = G; U.uOp.value = op; const u = Math.min(G, 1); ruta.getPointAt(u, nave.position); ruta.getTangentAt(Math.min(u, .999), t1); U.uNave.value.copy(nave.position);
      const ala = Math.sin(t * 1.3) * .10 * (rm ? 0 : 1); nave.rotation.set(0, Math.atan2(t1.x, t1.z), 0); cuerpo.rotation.set(-t1.y * .5, 0, ala - (ruta.getTangentAt(Math.min(u + .03, .999)).z - t1.z) * .5); medio.rotation.y = rm ? 0 : t * .8; hogar.rotation.y = rm ? 0 : -t * .6;
      nave.position.y += rm ? 0 : Math.sin(t * 1.1) * .03; nave.scale.setScalar((.2 + .8 * suave(0, .05, G)) * op * 1.7 + .0001); brillo.material.opacity = op;
      const salto = (x) => { const c = 1.7; x = Math.min(1, Math.max(0, x)) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
      arcos.forEach(({ a, u: q, giro }) => { const e = (G - q + .055) / .06; a.visible = e > 0 && op > .02; a.scale.setScalar(Math.max(.001, salto(e)) * op); a.rotation.set(0, giro, (1 - Math.min(1, Math.max(0, e))) * 2.4); });
      marcas.forEach(({ m, u: q }) => { const e = (G - q) / .03; m.visible = e > 0 && op > .02; m.scale.setScalar(Math.max(.001, Math.min(1, e)) * op); m.rotation.y = t; });
      let ult = -1; arcos.forEach(({ u: q }, k) => { if (G > q + .012 && !eti[k]?.hidden) ult = k; });
      eti.forEach((el, k) => { const A = arcos[k]; if (!A) return; const o = suave(.008, .05, G - A.u) * suave(.7, 1, op) * (angosto && k !== ult ? 0 : 1); el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden'; if (o > .02) { w.copy(A.a.position); w.y += 1.18; g.localToWorld(w).project(cam); el.style.transform = `translate(${Math.min(W - 70, Math.max(70, (w.x * .5 + .5) * W)).toFixed(1)}px,${Math.max(angosto ? 138 : 76, (-w.y * .5 + .5) * H).toFixed(1)}px)`; } });
    },
    fuera() { eti.forEach((el) => { el.style.visibility = 'hidden'; }); },
  };
}
