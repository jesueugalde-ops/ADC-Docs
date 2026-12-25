// El regreso: la casa con la luz prendida y quien espera. Las imágenes son de Fer; aquí van por capas, con su propia distancia y movimiento.
import * as THREE from 'three';
import { RUIDO } from './shaders.js';
import { FOTO, PRE } from './arte.js';
const D = 9, suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// qué tan cerca queda cada altura de la imagen: el pasto de abajo está más cerca que la casa
const CERCA = 'float cerca(float y){return pow(90./max(y-365.,90.),.45);}', cerca = (y) => Math.pow(90 / Math.max(y - 365, 90), .45);
export async function casa(azar, uT) {
  const car = new THREE.TextureLoader(), tx = async (u) => { const t = await car.loadAsync('img/regreso-' + u + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [tC, tElla, tNino, tEl] = await Promise.all(['casa', 'ella', 'nino', 'el'].map(tx));
  const g = new THREE.Group(), U = { uT, uOp: { value: 0 }, uEsc: { value: .01 }, uCen: { value: new THREE.Vector2(680, 266) }, uLuz: { value: 0 } };
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...U, uAsp: { value: 1.78 }, uN: { value: 60 }, uHz: { value: -.2 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,.99999,1.);}', fragmentShader: `varying vec2 u;uniform float uOp,uAsp,uT,uN,uHz;${RUIDO}
    void main(){vec2 p=vec2(u.x*uAsp,u.y);vec2 q=vec2(p.x*.86+p.y*.50,-p.x*.50+p.y*.86)-vec2(.05,.0);
      float w=(fbm(vec3(q*1.4,3.))-.5)*.50;float d=q.x-.42+w;float b=exp(-d*d*5.5);float n=fbm(vec3(q*3.2,1.)),m=fbm(vec3(q*7.5,8.));
      float polvo=smoothstep(.42,.66,fbm(vec3(q*vec2(4.4,2.1)+w,5.)))*exp(-d*d*20.);
      vec3 c=mix(vec3(.17,.20,.42),vec3(.95,.62,.36),smoothstep(.35,.8,n)*b)*b*b*(.10+.40*n*m*1.8)*(1.-.85*polvo);
      vec2 s=u*vec2(uAsp,1.)*uN;vec2 i=floor(s);float h=h31(vec3(i,2.)),mg=pow(h31(vec3(i,7.)),5.);vec2 ds=fract(s)-.5-(vec2(h31(vec3(i,11.)),h31(vec3(i,13.)))-.5)*.4;float es=step(.90-.13*b,h)*exp(-dot(ds,ds)*mix(60.,22.,mg))*(.11+1.7*mg);
      c+=mix(vec3(.75,.85,1.),vec3(1.,.86,.64),h31(vec3(i,4.)))*es*(.75+.25*sin(uT*2.+h*900.));
      c*=smoothstep(uHz,uHz+.55,u.y);c+=vec3(.0022,.0030,.0068);gl_FragColor=vec4(c*uOp,1.);}` })); cielo.frustumCulled = false; cielo.renderOrder = -9; g.add(cielo);

  // el pasto y la casa. A los lados la imagen se sigue en espejo, sin volver a mostrar la casa, y se va a oscuro.
  const suelo = new THREE.PlaneGeometry(3600, 960, 60, 160); suelo.translate(672, 640, 0);
  const fondo = new THREE.Mesh(suelo, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { ...U, uFo: { value: tC } }, vertexShader: `varying vec2 vI;uniform float uEsc;uniform vec2 uCen;${CERCA}void main(){vI=position.xy;vec3 p=vec3((position.x-uCen.x)*uEsc,(uCen.y-position.y)*uEsc,-${D.toFixed(1)})*cerca(position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vI;uniform sampler2D uFo;uniform float uOp,uLuz,uT;${FOTO}
      float onda(float x,float a,float b){float l=b-a,t=mod(x-a,2.*l);return a+(t<l?t:2.*l-t);}
      void main(){float x=vI.x<70.?onda(vI.x,4.,70.):vI.x>1290.?onda(vI.x,960.,1290.):vI.x,y=vI.y<750.?vI.y:onda(vI.y,662.,750.);
        vec2 u=vec2(x/1344.,1.-y/756.);vec4 f=textureGrad(uFo,u,dFdx(vI)/vec2(1344.,-756.),dFdy(vI)/vec2(1344.,-756.));
        float cal=smoothstep(.10,.38,f.r-f.b)*smoothstep(.45,.80,f.r)*step(150.,vI.y)*step(vI.y,460.)*step(160.,vI.x)*step(vI.x,720.);
        vec3 c=foto(f.rgb);float parp=.97+.03*sin(uT*1.7)*sin(uT*2.9);c*=mix(.30,1.,uLuz);c*=1.+cal*1.35*uLuz*parp;
        float lado=smoothstep(-330.,130.,vI.x)*smoothstep(2150.,1250.,vI.x),ab=smoothstep(1010.,690.,vI.y);
        c*=mix(.06,1.,lado)*mix(.05,1.,ab);float a=f.a*uOp;gl_FragColor=vec4(c*a,a);}` })); fondo.frustumCulled = false; fondo.renderOrder = 1; g.add(fondo);
  // resplandor cálido alrededor de la puerta
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...PRE, uniforms: U, vertexShader: `varying vec2 u;uniform float uEsc;uniform vec2 uCen;void main(){u=position.xy;vec2 q=vec2(505.,375.)+position.xy*vec2(330.,-250.);gl_Position=projectionMatrix*modelViewMatrix*vec4((q.x-uCen.x)*uEsc,(uCen.y-q.y)*uEsc,-${D.toFixed(1)},1.);}`, fragmentShader: 'varying vec2 u;uniform float uOp,uLuz;void main(){float r=length(u),b=max(1.-r,0.);gl_FragColor=vec4(vec3(1.,.50,.17)*.13*exp(-r*2.6)*b*b*uOp*uLuz,0.);}' })); halo.frustumCulled = false; halo.renderOrder = 2; g.add(halo);

  const gente = {}, pon = (n, t, [x, y, w, h], pie, orden) => {
    const G = new THREE.PlaneGeometry(1, 1, 40, 40), u = { ...U, uFo: { value: t }, uCaja: { value: new THREE.Vector4(x, y, w, h) }, uPie: { value: pie }, uS: { value: cerca(pie) }, uMas: { value: new THREE.Vector2() }, uTam: { value: 1 }, uPlu: { value: n === 'el' ? 1 : 0 }, uFase: { value: orden * 2.1 } };
    const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: u, vertexShader: `varying vec2 vU,vI;uniform vec4 uCaja;uniform vec2 uCen,uMas;uniform float uEsc,uS,uT,uPie,uTam,uFase;
      void main(){vU=uv;vec2 q=uCaja.xy+vec2(uv.x,1.-uv.y)*uCaja.zw;vI=q;float al=max(uPie-q.y,0.)/400.;
        q.x+=sin(uT*.8+uFase)*2.2*al*al;q.y-=(sin(uT*1.15+uFase)*.5+.5)*1.5*al;                                   // respira, con los pies quietos
        vec2 c=vec2(uCaja.x+uCaja.z*.5,uPie);q=c+(q-c)*uTam+uMas;gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3((q.x-uCen.x)*uEsc,(uCen.y-q.y)*uEsc,-${D.toFixed(1)})*uS,1.);}`,
      fragmentShader: `varying vec2 vU,vI;uniform sampler2D uFo;uniform vec4 uCaja;uniform float uOp,uLuz,uT,uPlu;${FOTO}
      void main(){vec2 r=vI-vec2(1078.,345.);float l=length(r),pl=uPlu*smoothstep(62.,150.,l)*smoothstep(1088.,1112.,vI.x+max(0.,300.-vI.y)*.9)*step(vI.y,505.);
        float an=(sin(uT*1.25+atan(r.y,r.x)*3.)*.020+sin(uT*2.3+l*.03)*.010)*pl;vec2 d=vec2(-r.y,r.x)*an;vec4 f=texture2D(uFo,vU+d*vec2(1.,-1.)/uCaja.zw);
        float a=f.a*uOp;if(a<.004)discard;vec3 c=foto(f.rgb)*mix(.34,1.06,uLuz);gl_FragColor=vec4(c*a,a);}` })); m.frustumCulled = false; m.renderOrder = orden; g.add(m); gente[n] = u; };
  pon('ella', tElla, CAJAS.ella, 604, 3); pon('nino', tNino, CAJAS.nino, 664, 4); pon('el', tEl, CAJAS.el, 706, 5);

  // luciérnagas sobre el pasto
  { const N = 46, a = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([60 + azar() * 1240, 430 + Math.pow(azar(), 1.4) * 250, 0], i * 3); s[i] = azar(); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(a, 3)); G.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const lu = new THREE.Points(G, new THREE.ShaderMaterial({ ...PRE, uniforms: { ...U, uPx: { value: 900 } }, vertexShader: `attribute float s;varying float b;uniform float uEsc,uT,uPx;uniform vec2 uCen;${CERCA}void main(){vec2 q=position.xy+vec2(sin(uT*.23+s*40.)*26.,sin(uT*.37+s*90.)*13.-14.);float k=cerca(position.y);b=pow(max(sin(uT*(.5+s*.5)+s*60.),0.),3.);vec4 m=modelViewMatrix*vec4(vec3((q.x-uCen.x)*uEsc,(uCen.y-q.y)*uEsc,-${D.toFixed(1)})*k,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*.050/-m.z;}`, fragmentShader: 'varying float b;uniform float uOp,uLuz;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*9.)*b*(1.-smoothstep(.8,1.,r));gl_FragColor=vec4(vec3(2.6,1.5,.42)*a*uOp*uLuz,0.);}' })); lu.frustumCulled = false; lu.renderOrder = 6; g.add(lu); U.uPx = lu.material.uniforms.uPx; }

  // asp: proporción de la pantalla · f: campo de visión final · P: avance · alto: puntos de alto
  return { g, cielo, U, pon(asp, f, P, alto, quieto) {
    const j = suave(1.28, .95, asp), Hv = Math.max(969 + 200 * j, (j > 0 ? 1290 - 480 * j : 0) / asp), piso = .955 - .155 * suave(.72, .52, asp);
    U.uEsc.value = 2 * Math.tan(f * Math.PI / 360) * D / Hv; U.uCen.value.set(682 - 12 * j, 710 - piso * Hv + Hv / 2); U.uPx.value = alto / (2 * Math.tan(f * Math.PI / 360));
    const c = cielo.material.uniforms; c.uAsp.value = asp; c.uN.value = alto / 13; c.uHz.value = 2 * (U.uCen.value.y - 372) / Hv;
    const k = quieto ? 1 : 1 - Math.pow(1 - suave(6.76, 7, P), 1.6); U.uLuz.value = suave(6.78, 6.94, P);
    gente.ella.uMas.value.set(8 * j - 26 * (1 - k), -10 * (1 - k)); gente.ella.uTam.value = 1 - .03 * (1 - k);
    gente.nino.uMas.value.set(-92 * (1 - k), -16 * (1 - k)); gente.nino.uTam.value = 1 - .06 * (1 - k);
    gente.el.uMas.value.set(-172 * j + 74 * (1 - k), 6 * (1 - k)); gente.el.uTam.value = 1 + .02 * (1 - k);
  } };
}
const CAJAS = {"ella": [296.0, 288.0, 322.5, 325.0], "nino": [371.0, 357.0, 362.5, 314.5], "el": [781.0, 179.0, 548.5, 534.5]};
