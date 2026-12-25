// Shaders de «El viaje». Todo está escrito para esta página; no usa plantillas de terceros.
export const RUIDO = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ruido(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*ruido(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
`;

// Cielo: nebulosa en oro y azul frío. Se dibuja una sola vez en un cubo y después solo se consulta.
export const CIELO_V = /* glsl */`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const CIELO_F = /* glsl */`
varying vec3 vD;uniform float uEstudio;
${RUIDO}
// rombo doble como luz: es lo que se refleja en la visera
float rombo(vec2 p,float r,float g){float d=abs(p.x)+abs(p.y);return smoothstep(g+.012,g,abs(d-r));}
void main(){
  vec3 d=normalize(vD);
  vec3 q=vec3(fbm(d*1.6+2.),fbm(d*1.6+7.3),fbm(d*1.6-4.1));
  float n=fbm(d*2.3+q*1.9);
  float banda=exp(-pow((d.y*.8+d.x*.35+(q.x-.5)*.5)*2.1,2.));
  float gas=smoothstep(.42,.86,n)*banda;
  float polvo=smoothstep(.35,.7,fbm(d*5.+q*2.4));
  vec3 oro=vec3(1.,.60,.22),cobre=vec3(.55,.20,.07),frio=vec3(.10,.22,.42);
  vec3 c=vec3(.0022,.002,.0034);
  c+=mix(cobre,oro,smoothstep(.5,.85,n))*gas*gas*.40*(.18+.82*polvo);
  c+=frio*smoothstep(.45,.9,fbm(d*1.9-q*1.6+5.))*.115*(1.-banda*.7);
  // estrellas finas
  for(int k=0;k<2;k++){float s=k==0?210.:120.;vec3 g=d*s,i=floor(g);float h=h31(i+float(k)*17.);
    if(h>.9935){vec3 o=vec3(h31(i+3.),h31(i+5.),h31(i+9.))*.6+.2;float e=length(fract(g)-o);
      c+=mix(vec3(.7,.82,1.),vec3(1.,.86,.6),h31(i+21.))*smoothstep(.32,0.,e)*(.25+1.1*pow(h31(i+13.),5.));}}
  if(uEstudio>.5){ // luces que solo existen en los reflejos
    c*=2.4;
    vec3 L=normalize(vec3(-.95,.62,.55));float a=acos(clamp(dot(d,L),-1.,1.));
    c+=vec3(1.,.93,.82)*7.5*smoothstep(.27,.13,a);
    vec3 R=normalize(vec3(1.,.12,-.35));a=acos(clamp(dot(d,R),-1.,1.));
    c+=vec3(.35,.55,1.)*3.2*smoothstep(.42,.05,a);
    float hz=d.y+.34+.10*d.x*d.x;                       // horizonte de un planeta
    c=mix(c,vec3(.004,.006,.012),smoothstep(.02,-.05,hz));
    c+=vec3(1.,.62,.24)*3.2*exp(-abs(hz)*34.)*(.35+.65*smoothstep(-.9,.5,d.z));
    vec3 F=normalize(vec3(.52,.36,.80)),U=normalize(cross(vec3(0,1,0),F)),V=cross(F,U);
    if(dot(d,F)>0.){vec2 p=vec2(dot(d,U),dot(d,V))/dot(d,F);
      c+=vec3(1.,.80,.42)*6.*(rombo(p,.30,.016)+rombo(p,.205,.010)+smoothstep(.062,.05,length(p)));}
  }
  gl_FragColor=vec4(c,1.);
}`;

// Espacio de fondo + hoyo negro: cada rayo de luz se dobla de verdad con la gravedad.
export const ESPACIO_V = /* glsl */`varying vec2 vU;void main(){vU=position.xy;gl_Position=vec4(position.xy,1.,1.);}`;
export const ESPACIO_F = /* glsl */`
varying vec2 vU;
uniform samplerCube uCielo;uniform mat4 uInvP,uInvV;uniform vec3 uOjo,uBH;uniform float uRs,uT,uHay,uLuz;uniform mat3 uInc;
${RUIDO}
vec4 disco(vec3 c,vec3 v){
  float r=length(c.xz);if(r<2.35||r>8.2)return vec4(0.);
  float t=(r-2.35)/5.85,a=atan(c.z,c.x)-uT*.22;
  vec3 o=vec3(cos(a),sin(a),0.);
  float n=ruido(vec3(r*4.6,o.xy*2.6))*.55+ruido(vec3(r*13.,o.xy*4.5+3.))*.30+ruido(vec3(r*31.,o.xy*7.))*.15;
  float dens=smoothstep(0.,.05,t)*pow(1.-t,1.35)*(.22+1.5*n*n);
  vec3 giro=normalize(vec3(-c.z,0.,c.x));
  float dop=pow(clamp(1.+.52*dot(giro,-normalize(v)),.2,2.),2.8);
  vec3 col=mix(vec3(1.,.90,.70),vec3(1.,.52,.16),smoothstep(0.,.32,t));
  col=mix(col,vec3(.62,.17,.04),smoothstep(.28,1.,t));
  return vec4(col*dens*dop*2.1,clamp(dens*1.5,0.,.92));
}
void main(){
  vec4 h=uInvP*vec4(vU,1.,1.);vec3 rd=normalize((uInvV*vec4(normalize(h.xyz/h.w),0.)).xyz);
  vec3 col=vec3(0.),salida=rd;float alfa=0.;
  if(uHay>.001){
    vec3 p=uInc*((uOjo-uBH)/uRs),v=uInc*rd;const float R=14.;
    float b=-dot(p,v),d2=dot(p,p)-b*b;
    if(d2<R*R&&(b>0.||dot(p,p)<R*R)){
      p+=v*max(0.,b-sqrt(R*R-d2));
      vec3 hh=cross(p,v);float h2=dot(hh,hh),rm=99.;bool cae=false;int cr=0;
      for(int i=0;i<170;i++){
        float r2=dot(p,p),r=sqrt(r2);rm=min(rm,r);
        if(r<1.){cae=true;break;}
        if(r>R+.2&&dot(p,v)>0.)break;
        float dt=clamp(r*.13,.05,1.1);dt=min(dt,abs(p.y)*.6+.11);
        v+=-1.5*h2*p/(r2*r2*r)*dt;
        vec3 np=p+v*dt;
        if(np.y*p.y<0.){vec4 k=disco(mix(p,np,p.y/(p.y-np.y)),v);if(cr>0)k*=smoothstep(1.505,1.545,rm);cr++;col+=(1.-alfa)*k.rgb;alfa+=(1.-alfa)*k.a;if(alfa>.97)break;}
        p=np;
      }
      if(cae)alfa=1.;
      col+=vec3(1.,.55,.2)*.018*exp(-max(rm-1.5,0.)*.75)*(1.-alfa);
      col*=uHay;alfa*=uHay;
      salida=normalize(mix(rd,normalize(v*uInc),smoothstep(R,R*.55,sqrt(max(d2,0.)))*uHay));
    }
  }
  col+=(1.-alfa)*textureCube(uCielo,salida).rgb*uLuz;
  gl_FragColor=vec4(col,1.);
}`;

// Visera: espejo de oro
export const VISERA_V = /* glsl */`varying vec3 vN,vP,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const VISERA_F = /* glsl */`
varying vec3 vN,vP,vL;uniform samplerCube uEnv;uniform float uOp,uT;uniform vec2 uMira;
${RUIDO}
mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){
  vec3 V=normalize(vP-cameraPosition),N=normalize(vN);
  N=normalize(N+(vec3(ruido(vL*9.),ruido(vL*9.+4.),ruido(vL*9.+8.))-.5)*.012);
  vec3 R=ry(uMira.x*.35+sin(uT*.13)*.05)*reflect(V,N);R.y+=uMira.y*.12;
  float f=pow(1.-clamp(dot(-V,N),0.,1.),3.);
  vec3 e=textureCube(uEnv,R).rgb;
  float s=smoothstep(.80,.86,ruido(vec3(vL.xy*vec2(190.,14.)+vL.yx*22.,2.)))*.05;        // rayitas de uso
  vec3 oro=mix(vec3(1.,.66,.25),vec3(1.,.90,.72),f);
  vec3 c=e*oro*(.62+.6*f)+vec3(.030,.017,.005)+oro*s*.30;
  c+=vec3(.25,.42,.8)*f*.16;
  gl_FragColor=vec4(min(c,vec3(9.)),uOp);
}`;

// Estrellas que se estiran con la velocidad
export const ESTRELLA_V = /* glsl */`
attribute float aCola,aS;uniform vec3 uVel;uniform float uCaja;varying float vA;varying float vS;
void main(){
  vec3 p=position,o=cameraPosition;p=mod(p-o+uCaja*.5,uCaja)-uCaja*.5+o;
  float d=length(p-o);p-=uVel*aCola;
  vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
  float v=length(uVel);
  vA=(1.-aCola)*smoothstep(uCaja*.5,uCaja*.28,d)*smoothstep(.6,3.,d)*smoothstep(.05,1.4,v)*(.35+.65*aS);vS=aS;
}`;
export const ESTRELLA_F = /* glsl */`varying float vA,vS;void main(){gl_FragColor=vec4(mix(vec3(.65,.8,1.),vec3(1.,.82,.5),vS)*vA*1.5,1.);}`;

// Partículas: de los pilares (ideas) al plano
export const POLVO_V = /* glsl */`
attribute vec3 aPlano,aCol,aColP;attribute float aS,aN;uniform float uM,uT,uPx,uAp,uSale,uG;uniform vec3 uNave;varying vec3 vC;varying float vA;
${RUIDO}
void main(){
  float k=smoothstep(0.,1.,clamp(uM*1.7-aS*.7,0.,1.));
  vec3 a=position;a.x+=sin(uT*.16+a.y*.55+aS*6.)*.10;a.y+=sin(uT*.12+aS*40.)*.08;
  vec3 n=vec3(ruido(a*.35+uT*.03),ruido(a*.35+9.),ruido(a*.35+17.))-.5;
  vec3 az=fract(sin(position.zxy*vec3(91.7,47.3,63.1)+aPlano*37.1)*4375.5);float w=az.x*6.283+uT*(.25+az.y*.5),R=.75+2.5*pow(az.z,1.6);vec3 nu=uNave+vec3(cos(w)*R*.9-R*.9,sin(w*1.0+az.y*6.283)*R*.42,sin(w)*R*.8);   // las ideas viajan con la nave
  float z=smoothstep(0.,1.,clamp((uG-aN)/.055,0.,1.));
  vec3 p=mix(mix(a,nu,k),aPlano,z)+n*sin(k*3.1416)*7.;
  p+=normalize(n+1e-4)*(1.-uAp)*(6.+16.*aS);
  vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
  float d=-m.z;gl_PointSize=clamp(uPx*mix(.055+.10*aS*aS*aS,.050+.03*aS,k)/max(d,.4),1.,26.);
  float es=mix(1.,.030+.45*step(.975,az.y),k);vC=mix(mix(aCol,vec3(.36,.22,.09),k)*es,aColP*(.55+1.9*exp(-max(uG-aN-.05,0.)*22.)),z);vA=uAp*uSale*smoothstep(.6,3.,d);
}`;
export const POLVO_F = /* glsl */`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d);gl_FragColor=vec4(vC*a*vA,1.);}`;

export const GAS_V = /* glsl */`
attribute vec3 aCol;attribute float aS;uniform float uPx,uAp,uM,uT;varying vec3 vC;varying float vS;
void main(){vec3 p=position;p.x+=sin(uT*.07+aS*20.)*.3;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
  gl_PointSize=min(uPx*(1.7+2.6*aS)/max(-m.z,1.),420.);vC=aCol*uAp*(1.-smoothstep(0.,.55,uM))*smoothstep(2.,8.,-m.z);vS=aS;}`;
export const GAS_F = /* glsl */`varying vec3 vC;varying float vS;${RUIDO}
void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;float n=fbm(vec3(q*4.5,vS*50.));
  gl_FragColor=vec4(vC*pow(smoothstep(.5,0.,d),1.5)*smoothstep(.28,.75,n)*.5,1.);}`;

// La Tierra de noche, con el sol asomando
export const TIERRA_V = /* glsl */`varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export const TIERRA_F = /* glsl */`
varying vec2 vU;varying vec3 vN,vP;uniform sampler2D uLuces,uDia,uNubes;uniform vec3 uSol;uniform float uAp;
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float s=dot(N,uSol),f=pow(1.-max(dot(N,V),0.),3.);
  float dia=smoothstep(-.02,.34,s);float nu=texture2D(uNubes,vU+vec2(.004,0.)).r;
  vec3 tier=texture2D(uDia,vU).rgb;tier=pow(tier,vec3(2.2));
  vec3 luz=pow(texture2D(uLuces,vU).rgb,vec3(1.6));float l=max(luz.r,max(luz.g,luz.b));
  vec3 c=tier*vec3(.05,.065,.10);                              // luz de luna
  c+=vec3(1.,.66,.28)*l*l*4.2*(1.-dia)*(1.-nu*.55);
  c+=nu*vec3(.008,.011,.019)*(1.-dia);
  c+=(tier*1.1+nu*.6)*dia*vec3(1.,.72,.45);
  c+=nu*vec3(1.,.42,.12)*.35*smoothstep(-.16,.02,s)*(1.-dia);        // nubes encendidas en la línea del amanecer
  c+=mix(vec3(.10,.22,.50),vec3(1.,.55,.2),smoothstep(-.25,.12,s))*f*(.16+1.5*smoothstep(-.2,.25,s));
  gl_FragColor=vec4(c,uAp);
}`;
export const AIRE_F = /* glsl */`
varying vec2 vU;varying vec3 vN,vP;uniform vec3 uSol;uniform float uAp;
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float r=clamp(dot(-N,V),0.,1.);
  float a=pow(r*2.35,3.2);float s=smoothstep(-.35,.25,dot(N,uSol));
  gl_FragColor=vec4(mix(vec3(.05,.13,.36),vec3(1.,.56,.20),s)*min(a,3.)*(.35+2.6*s*s)*uAp,1.);}`;

// Último toque: grano de película, viñeta y un hilo de aberración en las orillas
export const FINAL = {
  uniforms:{tDiffuse:{value:null},uT:{value:0},uV:{value:0},uVelo:{value:0}},
  vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:/* glsl */`varying vec2 vU;uniform sampler2D tDiffuse;uniform float uT,uV,uVelo;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 q=vU-.5;float r=dot(q,q);vec2 o=q*r*(.010+uV*.05);
    vec3 c=vec3(texture2D(tDiffuse,vU-o).r,texture2D(tDiffuse,vU).g,texture2D(tDiffuse,vU+o).b);
    c*=1.-.62*smoothstep(.12,.62,r);c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.030;
    c=mix(c,vec3(.018,.011,.007),uVelo);gl_FragColor=vec4(c,1.);}`
};
