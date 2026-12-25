// El explorador, sus plumas y la persona. Las imágenes son de Fer; aquí se separan en capas, toman volumen y se mueven.
import * as THREE from 'three';
import { RUIDO } from './shaders.js';
const W = 1344, H = 756, K = 6.272 / W, X = (x) => (x - W / 2) * K, Y = (y) => (H / 2 - y) * K;
// Deshace la curva de color de la cámara virtual, para que la foto se vea con sus colores originales
export const FOTO = /* glsl */`
const mat3 AI=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),AO=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
vec3 foto(vec3 c){vec3 y=clamp(inverse(AO)*clamp(c,0.,.93),0.,.94);
  vec3 a=1.-.983729*y,b=.0245786-.4329510*y,d=-.000090537-.238081*y;
  vec3 v=(-b+sqrt(max(b*b-4.*a*d,0.)))/(2.*a);return max(inverse(AI)*v,0.)*.6/1.12;}
`;
const PLANO_V = /* glsl */`
varying vec2 vU;varying vec3 vP;uniform sampler2D uDat;uniform float uT,uAlto;uniform vec2 uCanal;
void main(){vU=uv;vec3 p=position;vec4 d=texture2D(uDat,uv);float z=dot(vec2(d.r,d.b),uCanal);p.z+=z*uAlto;
  float r=sin(uT*.95)*.5+.5;p.z+=r*.022*smoothstep(.75,.2,uv.y);p.y+=r*.012*smoothstep(.0,.6,uv.y);
  vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`;
export const PRE = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export async function arte(azar, uT, env, chico) {
  const car = new THREE.TextureLoader(), tx = async (u, color) => { const t = await car.loadAsync('img/' + u); if (color) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } else t.generateMipmaps = false, t.minFilter = THREE.LinearFilter; return t; };
  const js = (u) => fetch('img/' + u).then((r) => r.json());
  const [tE, tED, tPl, tBa, tP, tPD, tPi, tM, cajas, curvas] = await Promise.all([tx('explorador.webp', 1), tx('explorador-datos.png'), tx('plumas.webp', 1), tx('penacho-base.webp', 1), tx('persona.webp', 1), tx('persona-datos.webp'), tx('persona-piel.webp', 1), tx('mosaicos.png'), js('mosaicos.json'), js('plumas.json')]);
  tM.minFilter = tM.magFilter = THREE.NearestFilter; tM.needsUpdate = true;
  const plano = () => new THREE.PlaneGeometry(W * K, H * K, 168, 94);

  /* ---------- EXPLORADOR ---------- */
  const g = new THREE.Group(), UE = { uT, uFo: { value: tE }, uDat: { value: tED }, uEnv: { value: env }, uAlto: { value: .78 }, uCanal: { value: new THREE.Vector2(0, 1) }, uMira: { value: new THREE.Vector2() }, uPaso: { value: 0 }, uOp: { value: 1 }, uPie: { value: 0 }, uSolP: { value: new THREE.Vector3(0, 0, -100) }, uAtras: { value: 0 } };
  const cuerpo = new THREE.Mesh(plano(), new THREE.ShaderMaterial({ ...PRE, uniforms: UE, vertexShader: PLANO_V, fragmentShader: `varying vec2 vU;varying vec3 vP;uniform sampler2D uFo,uDat;uniform samplerCube uEnv;uniform vec2 uMira;uniform float uT,uPaso,uOp,uPie,uAtras;${FOTO}
    void main(){vec4 d=texture2D(uDat,vU);vec2 q=vec2((vU.x*1344.-673.)/139.,((1.-vU.y)*756.-285.)/109.);float r2=dot(q,q),vi=smoothstep(1.02,.80,pow(abs(q.x)*1.035,2.35)+pow(abs(q.y)*1.04,2.35));
      vec2 u=vU+vi*(1.-r2*.7)*(uMira*vec2(.011,.016)+vec2(sin(uT*.23),cos(uT*.19))*.0022);
      vec4 f=texture2D(uFo,u);float a=mix(texture2D(uFo,vU).a,1.,vi);
      float e=1.5/336.;float z=d.b;vec3 n=normalize(vec3((texture2D(uDat,vU-vec2(e,0.)).b-texture2D(uDat,vU+vec2(e,0.)).b)*4.2,(texture2D(uDat,vU-vec2(0.,e)).b-texture2D(uDat,vU+vec2(0.,e)).b)*4.2,.22));
      vec3 L=normalize(vec3(-.45+uMira.x*1.1,.35+uMira.y*.9,.75));
      vec3 c=foto(f.rgb);c*=.86+.30*max(dot(n,L),0.);
      vec3 nv=normalize(vec3(q*vec2(.72,-.72),sqrt(max(.12,1.-r2*.62))));vec3 V=normalize(vP-cameraPosition);vec3 R=reflect(V,nv);float s=sin(uMira.x*.5+uT*.03),k=cos(uMira.x*.5+uT*.03);R=vec3(R.x*k-R.z*s,R.y+uMira.y*.2,R.x*s+R.z*k);
      c+=vi*textureCube(uEnv,R).rgb*vec3(1.,.70,.36)*(.05+.22*pow(clamp(r2,0.,1.),2.5));
      c+=vec3(1.,.56,.22)*uAtras*pow(1.-abs(n.z),2.)*.35*(1.-vi);
      float hueco=vi*smoothstep(1.35,.55,sqrt(r2)*.9+(1.-uPaso)*1.6);a*=1.-hueco;
      a*=mix(1.,smoothstep(.0,.30,vU.y),uPie)*uOp;c*=mix(.35,1.,smoothstep(0.,.22,vU.y));
      gl_FragColor=vec4(c*a,a);}` })); cuerpo.renderOrder = 6; g.add(cuerpo);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(W * K, H * K), new THREE.ShaderMaterial({ ...PRE, uniforms: { ...UE, uBa: { value: tBa }, uAb: { value: 0 } }, vertexShader: 'varying vec2 vU;uniform float uAb;void main(){vU=uv;vec2 c=vec2(0.,.224);vec3 p=position;p.xy=c+(p.xy-c)*mix(.55,1.,uAb);p.z-=.10;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `varying vec2 vU;uniform sampler2D uBa;uniform float uAb,uOp;${FOTO}void main(){vec4 f=texture2D(uBa,vU);float a=f.a*smoothstep(0.,.35,uAb)*uOp;gl_FragColor=vec4(foto(f.rgb)*a,a);}` })); base.renderOrder = 5; g.add(base);

  // plumas: cada una es una cinta con su foto enderezada; la curva se la da la página
  const NS = 32, filas = [], cr = (p) => { const q = [[2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1]], ...p, [2 * p[3][0] - p[2][0], 2 * p[3][1] - p[2][1]]], o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 40; j++) { const t = j / 40, [a, b, c, d] = q.slice(i, i + 4), f = (k) => .5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t ** 3); o.push([f(0), f(1)]); } o.push(p[3]); const s = [0]; for (let i = 1; i < o.length; i++) s.push(s[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); const L = s[s.length - 1], r = []; let k = 0; for (let i = 0; i < NS; i++) { const m = i / (NS - 1) * L; while (k < s.length - 2 && s[k + 1] < m) k++; const t = (m - s[k]) / (s[k + 1] - s[k] || 1); r.push([o[k][0] + (o[k + 1][0] - o[k][0]) * t, o[k][1] + (o[k + 1][1] - o[k][1]) * t]); } return r; };
  const C = [672, 330];
  for (let j = 0; j < 13; j++) { const x = (j - 6) / 6, th = x * 37.5 * Math.PI / 180, La = 318 + (j % 2 ? -46 : 14) - Math.abs(x) * 14 + azar() * 16, pt = (s) => { const r = 200 + La * s, a = th * (1 + .20 * s * s) + (azar() - .5) * .012; return [C[0] + Math.sin(a) * r * 1.02, C[1] - Math.cos(a) * r]; }; filas.push({ c: cr([pt(0), pt(.34), pt(.68), pt(1)]), f: j % 2 ? [4, 6, 8][j % 3] : [3, 5, 7, 8][j % 4], l: x > 0 ? 1 : 0, a: Math.abs(x) * .28, w: 1.02, th }); }
  curvas.forEach((p, f) => { for (const l of [0, 1]) { const q = l ? p.map(([x, y]) => [W - x, y]) : p, th = Math.atan2(q[0][0] - C[0], C[1] - q[0][1]); filas.push({ c: cr(q), f, l, a: .30 + .70 * (11 - f) / 11, w: 1, th }); } });
  filas.sort((a, b) => (a.f % 2 ? 1 : 0) - (b.f % 2 ? 1 : 0) || Math.abs(b.th) - Math.abs(a.th));
  const NF = filas.length, dt = new Float32Array(NS * NF * 4); filas.forEach((q, i) => q.c.forEach(([x, y], j) => dt.set([X(x), Y(y), 0, 0], (i * NS + j) * 4)));
  const tC = new THREE.DataTexture(dt, NS, NF, THREE.RGBAFormat, THREE.FloatType); tC.needsUpdate = true;
  const PLU_F = `varying vec2 vC,vS;varying vec3 vP;uniform sampler2D uPl;uniform float uT,uOp,uAtras,uBr;uniform vec3 uSolP;uniform vec2 uMira;varying float vI;${FOTO}
    void main(){vec4 f=texture2D(uPl,vC);float a=f.a*uOp;if(a<.004)discard;vec3 c=foto(f.rgb);float l=dot(c,vec3(.3,.6,.1));
      float on=sin(vS.x*5.2-uT*.55+vI*2.1+uMira.x*3.);vec3 ir=mix(vec3(.30,1.05,1.25),vec3(1.30,1.10,.42),on*.5+.5);c*=mix(vec3(1.),ir,.26*smoothstep(.01,.10,l)*smoothstep(.10,.22,vS.x));c*=uBr;
      vec3 V=normalize(vP-cameraPosition),S=normalize(uSolP-vP);float at=pow(max(dot(V,S),0.),14.);c+=c*vec3(1.3,1.8,.8)*at*uAtras*.42+vec3(1.,.55,.2)*at*uAtras*.02*abs(vS.y);
      gl_FragColor=vec4(c*a,a);}`;
  const gp = new THREE.InstancedBufferGeometry(), cin = new THREE.PlaneGeometry(1, 1, NS, 4); gp.index = cin.index; gp.setAttribute('position', cin.attributes.position); gp.setAttribute('uv', cin.attributes.uv); gp.instanceCount = NF;
  gp.setAttribute('aD', new THREE.InstancedBufferAttribute(new Float32Array(filas.flatMap((q, i) => [q.f, q.l, q.a, q.th])), 4)); gp.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(filas.flatMap((q, i) => [i, q.w, azar()])), 3));
  const UP = { ...UE, uPl: { value: tPl }, uCu: { value: tC }, uAb: { value: 0 }, uBr: { value: 1.0 } };
  const plus = new THREE.Mesh(gp, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: UP, vertexShader: `attribute vec4 aD;attribute vec3 aE;uniform sampler2D uCu;uniform float uAb,uT;varying vec2 vC,vS;varying vec3 vP;varying float vI;
    vec2 P(float s){float f=clamp(s,0.,1.)*${NS - 1}.;float i=floor(f);vec2 a=texelFetch(uCu,ivec2(int(i),int(aE.x)),0).xy,b=texelFetch(uCu,ivec2(min(int(i)+1,${NS - 1}),int(aE.x)),0).xy;return mix(a,b,f-i);}
    void main(){float s=mix(-.02,1.03,uv.x),u=uv.y*2.-1.;float o=clamp(uAb*1.75-aD.z*.75,0.,1.);o=1.-pow(1.-o,3.);float reb=sin(o*3.1416)*.10;
      vec2 a=P(s-.02),b=P(s+.02),t=normalize(b-a),n=vec2(-t.y,t.x);vec2 p=P(s)+t*(s-clamp(s,0.,1.))*1.4;float lado=aD.y>.5?-1.:1.;
      float v=(sin(uT*.75+aE.z*6.3+s*2.4)+.45*sin(uT*1.6+aE.z*17.+s*5.))*.026*s*s;p+=n*(u*${(42 * K).toFixed(5)}*aE.y*lado+v);
      vec2 c=vec2(0.,${Y(330).toFixed(5)});vec2 q=p-c;float g=-aD.w*(1.-o)*.82+reb*sign(aD.w)*s;float C=cos(g),S=sin(g);q=mat2(C,-S,S,C)*q;q*=mix(.30,1.,o);
      vec3 w=vec3(c+q,-.16-.42*s*s+v*2.-(1.-o)*.2);vC=vec2((aD.y+clamp(uv.x,.004,.996))*.5,1.-(aD.x+clamp(uv.y,.02,.98))/12.);vS=vec2(s,u);vI=aE.z*3.;
      vec4 m=modelMatrix*vec4(w,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`.replace('(aD.x+clamp(uv.y,.02,.98))', '(aD.x+1.-clamp(1.-uv.y,.02,.98))'), fragmentShader: PLU_F })); plus.frustumCulled = false; plus.renderOrder = 4; g.add(plus);

  // una pluma suelta
  const US = { uT, uPl: { value: tPl }, uOp: { value: 1 }, uAtras: { value: 0 }, uBr: { value: 1.25 }, uSolP: UE.uSolP, uMira: UE.uMira }, suelta = new THREE.Mesh(new THREE.PlaneGeometry(1.62, .43, 40, 4), new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: US, vertexShader: 'varying vec2 vC,vS;varying vec3 vP;varying float vI;uniform float uT;void main(){float s=uv.x;vS=vec2(s,uv.y*2.-1.);vI=1.;vC=vec2(s*.5*.99+.002,1.-(5.+1.-clamp(1.-uv.y,.02,.98))/12.);vec3 p=position;float k=s-.35;p.y+=(k*k*.55+sin(uT*1.6+s*3.)*.05*s);p.z+=sin(uT*1.1+s*2.6)*.16*s-abs(vS.y)*.03;vec4 m=modelMatrix*vec4(p,1.);vP=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: PLU_F })); suelta.renderOrder = 30; suelta.frustumCulled = false;

  /* ---------- PERSONA ---------- */
  const h = new THREE.Group(), U = { uT, uFo: { value: tP }, uDat: { value: tPD }, uPi: { value: tPi }, uAlto: { value: .85 }, uCanal: { value: new THREE.Vector2(0, 1) }, uMira: UE.uMira, uOp: { value: 1 }, uEse: { value: 0 }, uBio: { value: 0 }, uPiel: { value: 0 }, uMente: { value: 0 }, uEmo: { value: 0 }, uTec: { value: 0 }, uFin: { value: 0 }, uPie: { value: 0 } };
  const cab = new THREE.Mesh(plano(), new THREE.ShaderMaterial({ ...PRE, uniforms: U, vertexShader: PLANO_V, fragmentShader: `varying vec2 vU;varying vec3 vP;uniform sampler2D uFo,uDat,uPi;uniform vec2 uMira;uniform float uT,uOp,uEse,uBio,uPiel,uMente,uEmo,uTec,uFin,uPie;${RUIDO}${FOTO}
    float vena(vec3 p){float a=abs(ruido(p*2.6)*2.-1.),b=abs(ruido(p*6.1+4.)*2.-1.),c=abs(ruido(p*13.+9.)*2.-1.);return pow(1.-a,26.)+.6*pow(1.-b,22.)+.25*pow(1.-c,14.);}
    void main(){vec2 p=vec2(vU.x*1344.,(1.-vU.y)*756.);vec4 d=texture2D(uDat,vU);float fig=d.r,mos=d.g,z=d.b;
      vec3 f=texture2D(uFo,vU).rgb;
      if(uFin<.999&&p.x>797.&&p.x<938.&&p.y>137.&&p.y<748.)f=mix(texture2D(uPi,vec2((p.x-795.)/145.,1.-(p.y-135.)/615.)).rgb,f,uFin);
      vec3 ph=foto(f);float dc=length((p-vec2(955.,690.))/756.);
      float ru=(ruido(vec3(p/70.,1.))-.5)*.16+(ruido(vec3(p/24.,4.))-.5)*.06;
      float fb=uBio*1.35-dc+ru,bi=smoothstep(0.,.05,fb),fp=uPiel*1.30-dc+ru,pi=smoothstep(0.,.07,fp);
      // luz: primero solo alumbra la esencia
      float cal=uEse*(1.25*exp(-dc*7.)+.28*exp(-dc*2.6));
      vec3 red=vec3(1.,.30,.10)*vena(vec3(p/118.,z*2.2))*(.30+.70*(.5+.5*sin(dc*22.-uT*2.4)));
      vec3 oscuro=vec3(.010,.005,.004)+ph*vec3(1.,.62,.40)*cal*.8;
      vec3 dentro=oscuro+(red*(.55+cal)+ph*vec3(.42,.15,.07)*.55)*bi;
      dentro+=vec3(1.,.50,.18)*smoothstep(.014,0.,abs(fb))*step(uBio,.99)*.55*step(.01,uBio);
      vec3 luzp=mix(vec3(1.15,.62,.36)*(.35+cal*1.3),vec3(1.),smoothstep(.1,.9,uPiel));
      float e=1.5/448.;vec3 n=normalize(vec3((texture2D(uDat,vU-vec2(e,0.)).b-texture2D(uDat,vU+vec2(e,0.)).b)*4.,(texture2D(uDat,vU-vec2(0.,e)).b-texture2D(uDat,vU+vec2(0.,e)).b)*4.,.2));
      vec3 L=normalize(vec3(-.5+uMira.x*.9,.4+uMira.y*.8,.7));
      vec3 viva=ph*luzp*(.88+.26*max(dot(n,L),0.))+red*(1.-smoothstep(0.,.55,fp))*.35*step(.01,uPiel)*(1.-uFin);
      float onda=pow(.5+.5*sin(dc*15.-uT*1.5),10.);viva+=(ph*vec3(1.5,.62,.28)+vec3(.05,.010,.003))*onda*uEmo*exp(-dc*1.1)*.85;
      float pm=pi*mix(1.-mos,1.,uFin);vec3 c=mix(dentro,viva,pm);c+=vec3(1.,.52,.18)*smoothstep(.012,0.,abs(fp))*step(.01,uPiel)*step(uPiel,.985)*(1.-mos)*.6;
      float cr=smoothstep(.095,.03,length((p-vec2(955.,690.))/756.*vec2(1.35,.85)));c=mix(c,ph*(1.1+.25*sin(uT*1.5)),cr*uEse);c+=vec3(1.,.50,.17)*uEse*.10*exp(-dc*11.)*(.85+.15*sin(uT*1.5));
      float cg=fig*max(max(bi,pi*(1.-mos)),max(cr*uEse,smoothstep(.02,.4,cal)));
      // mentalidad: la galaxia nace en su centro y gira despacio
      vec2 G=vec2(1022.,172.),q=p-G;float dg=length(q*vec2(1.,1.5));float an=(sin(uT*.10)*.10+(1.-uMente)*1.3)*smoothstep(260.,30.,dg);q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;vec3 ga=foto(texture2D(uFo,vec2((G.x+q.x)/1344.,1.-(G.y+q.y)/756.)).rgb);
      ga=max(ga-.0015,0.)*(1.+.35*smoothstep(120.,0.,dg));float mg=smoothstep(0.,.25,uMente*1.35-dg/430.-ru*.6)*smoothstep(700.,850.,p.x)*smoothstep(500.,430.,p.y);float mt=uTec*smoothstep(430.,470.,p.y)*smoothstep(1040.,1075.,p.x);
      vec3 cie=ga*mg+max(ph-.0015,0.)*mt;
      float pie=mix(1.,smoothstep(.0,.30,vU.y),uPie);
      gl_FragColor=vec4((mix(cie,c,cg)*pie)*uOp,cg*pie*uOp);}` })); cab.renderOrder = 6; h.add(cab);
  const au = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uEse,uT,uOp,uFin;void main(){float r=length(u),b=max(1.-r,0.);gl_FragColor=vec4(vec3(1.,.50,.17)*(.16*exp(-r*8.)+.03*exp(-r*2.4))*b*b*uEse*uOp*(.88+.12*sin(uT*1.5)),1.);}' })); au.position.set(X(955), Y(690), .5); au.renderOrder = 9; h.add(au);
  // mosaicos: cada pieza dorada vuela con su propio pedazo de foto
  const NM = cajas.length, gm = new THREE.InstancedBufferGeometry(), cu = new THREE.PlaneGeometry(1, 1); gm.index = cu.index; gm.setAttribute('position', cu.attributes.position); gm.setAttribute('uv', cu.attributes.uv); gm.instanceCount = NM;
  const aC = new Float32Array(NM * 4), aF = new Float32Array(NM * 4), aI = new Float32Array(NM); cajas.forEach(([a, b, c, d, vuela], i) => { aC.set([a, b, c, d], i * 4); const x = (a + c) / 2, y = (b + d) / 2, an = azar() * 6.283, r = 1 + azar() * 3.2; aF.set([Math.cos(an) * r * .55 + 1.7, Math.sin(an) * r * .8 + .8, .4 + azar() * 3.4, Math.min(1, Math.hypot(x - 955, y - 690) / 760) * .72 + azar() * .28], i * 4); aI[i] = i + 1; if (!vuela) { aF.set([0, 0, 0], i * 4); aI[i] = -(i + 1); } });
  gm.setAttribute('aC', new THREE.InstancedBufferAttribute(aC, 4)); gm.setAttribute('aF', new THREE.InstancedBufferAttribute(aF, 4)); gm.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 1));
  const mos = new THREE.Mesh(gm, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: { ...U, uM: { value: tM } }, vertexShader: `attribute vec4 aC,aF;attribute float aI;uniform float uTec,uT,uAlto;uniform sampler2D uDat;varying vec2 vU;varying float vI,vK,vB,vA;
    void main(){vec2 px=vec2(mix(aC.x,aC.z,uv.x),mix(aC.w,aC.y,uv.y)),ce=vec2(aC.x+aC.z,aC.y+aC.w)*.5;vU=vec2(px.x/1344.,1.-px.y/756.);float k=clamp(uTec*1.9-aF.w*.9,0.,1.);k=1.-pow(1.-k,3.);vI=abs(aI);vA=aI<0.?smoothstep(.75,1.,k):1.;if(aI<0.)k=1.;vK=k;
      float z=texture2D(uDat,vec2(ce.x/1344.,1.-ce.y/756.)).b*uAlto;vec3 l=vec3((px.x-ce.x)*${K.toFixed(6)},(ce.y-px.y)*${K.toFixed(6)},0.);
      float g=(1.-k)*(3.+aI*.37),c=cos(g),s=sin(g),c2=cos(g*.7),s2=sin(g*.7);l=vec3(l.x*c-l.y*s,l.x*s+l.y*c,0.);l=vec3(l.x*c2,l.y,l.x*s2);vB=.55+.45*c2+pow(abs(s2),8.)*2.2;
      vec3 p=vec3((ce.x-672.)*${K.toFixed(6)},(378.-ce.y)*${K.toFixed(6)},z+.012)+l*(1.+(1.-k)*.35)+aF.xyz*(1.-k)*(1.-k)+vec3(sin(uT*.7+aI),cos(uT*.6+aI*1.7),0.)*.05*(1.-k);
      float r=sin(uT*.95)*.5+.5,vv=1.-ce.y/756.;p.z+=r*.022*smoothstep(.75,.2,vv);p.y+=r*.012*smoothstep(.0,.6,vv);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 vU;varying float vI,vK,vB,vA;uniform sampler2D uFo,uM;uniform float uTec,uOp,uFin,uPie;${FOTO}void main(){vec3 m=texture2D(uM,vU).rgb*255.;float id=floor(m.r+.5)+floor(m.g/50.+.5)*250.;if(abs(id-vI)>.5)discard;float a=vA*smoothstep(0.,.10,uTec)*uOp*(1.-uFin)*mix(1.,smoothstep(.0,.30,vU.y),uPie);if(a<.004)discard;gl_FragColor=vec4(foto(texture2D(uFo,vU).rgb)*mix(vB,1.,vK*vK)*a,a);}` })); mos.frustumCulled = false; mos.renderOrder = 7; h.add(mos);

  const sv = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  return { g, UE, abre(v) { UP.uAb.value = v; plus.visible = v > .002; const b = sv(.02, .5, v); base.material.uniforms.uAb.value = b; base.visible = b > .002; }, suelta, US,
    h, U, al: { esencia: [X(955), Y(655), .4], biologia: [X(655), Y(618), .3], mentalidad: [X(1022), Y(150), .1], emociones: [X(752), Y(372), .5], tecnologia: [X(1168), Y(556), .3] }, cx: X(945),
    pon(P) { U.uEse.value = sv(.74, .90, P); U.uBio.value = sv(.86, 1.10, P); U.uPiel.value = sv(1.02, 1.30, P); U.uMente.value = sv(1.02, 1.28, P); U.uEmo.value = sv(1.18, 1.30, P); U.uTec.value = sv(1.16, 1.42, P); U.uFin.value = sv(1.415, 1.45, P); U.uOp.value = sv(.66, .8, P); mos.visible = U.uTec.value > .002 && U.uFin.value < .999; } };
}
