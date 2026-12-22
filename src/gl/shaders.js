// Shadery. Całe światło pochodzi z jednego miejsca: kafle malują mapę poświaty (uGlow), a czytają ją ziemia, woda i chmury.
import * as THREE from 'three';

export function noiseTexture(n = 256) {
  const lat = (p, seed) => { const a = new Float32Array(p * p); let s = seed; for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; a[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296; } return a; };
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
  const layer = (p, seed) => { const g = lat(p, seed); return (x, y) => { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a, b) => g[((b + p) % p) * p + ((a + p) % p)]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const fbm = seed => { const L = [4, 8, 16, 32, 64].map((p, i) => layer(p, seed + i * 101)); return (x, y) => { let a = 0, w = 0.5; for (const l of L) { a += l(x, y) * w; w *= 0.5; } return a / 0.97; }; };
  const f = [fbm(11), fbm(47), layer(128, 5), fbm(83)], d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) d[(y * n + x) * 4 + c] = Math.min(255, Math.max(0, f[c](x / n, y / n) * 255));
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

export const HAZE = new THREE.Color(0.0075, 0.0165, 0.0330);
const COMMON = /* glsl */`
  float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float hexd(vec2 p){ p=abs(p); return max(p.x, p.x*.5+p.y*.8660254); }
`;
const GLOWUV = /* glsl */`vec3 glowAt(vec2 xz){ vec2 u=xz/32.+.5; return texture2D(uGlow,vec2(u.x,1.-u.y)).rgb; }`;

// --- dzielnice
export const districtMat = (shared, own) => new THREE.ShaderMaterial({
  uniforms: { ...shared, ...own },
  vertexShader: /* glsl */`
    attribute vec2 aWin; attribute vec4 aDat; attribute vec3 aTint;
    uniform float uGrow;
    varying vec2 vWin; varying vec4 vDat; varying vec3 vTint, vN, vP; varying float vFog;
    void main(){
      float g=clamp(uGrow*1.7-aDat.z*.7,0.,1.)-1.; float b=1.+2.3*g*g*g+1.3*g*g;
      vec3 p=position; p.y*=max(b,0.); vP=p; vWin=aWin; vDat=aDat; vTint=aTint; vN=normalize(mat3(modelMatrix)*normal);
      vec4 mv=modelViewMatrix*vec4(p,1.); vFog=-mv.z; gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float uTime,uOn,uPulse,uDim,uSel; uniform vec3 uHue,uMoon;
    varying vec2 vWin; varying vec4 vDat; varying vec3 vTint,vN,vP; varying float vFog;
    ${COMMON}
    void main(){
      float type=floor(vDat.x+.5), seed=vDat.y; vec3 n=normalize(vN);
      float moon=max(dot(n,uMoon),0.); float street=exp(-max(vP.y,0.)*9.);
      vec3 amb=vec3(.0045,.0075,.014)+vec3(.018,.028,.050)*moon;
      vec3 c=vec3(0.);
      if(type<.5){
        vec2 id=floor(vWin), f=fract(vWin); vec2 fw=fwidth(vWin); float far=smoothstep(.55,1.35,max(fw.x,fw.y));
        float r=h12(id+seed*17.3), r2=h12(id*1.7+seed*3.1);
        float lit=step(1.-.50*uOn,r); lit*=.35+1.05*r2*r2; lit*=.92+.08*sin(uTime*(.4+r2)+r*40.);
        float m=smoothstep(.10,.10+fw.x,f.x)*(1.-smoothstep(.90-fw.x,.90,f.x))*smoothstep(.20,.20+fw.y,f.y)*(1.-smoothstep(.86-fw.y,.86,f.y));
        vec3 wc=mix(vTint,vTint*vec3(1.1,.82,.6),step(.72,r2));
        vec3 pat=wc*lit*m*3.1, avg=vTint*.15*uOn*(.5+h12(vec2(seed,4.)))*(.55+.75*abs(n.x));
        c=amb*1.4+uHue*street*.42*uOn+mix(pat,avg,far);
      } else if(type<1.5){
        vec2 e=min(vWin,1.-vWin); float eg=1.-smoothstep(.0,.10,min(e.x,e.y)); c=vTint*(amb*5.+uHue*.05*uOn)+amb*.5+uHue*eg*.10*uOn;
      } else if(type<2.5){
        float k=clamp(vP.y*9.,0.,1.);
        c=vTint*(amb*11.+vec3(.55,.8,.42)*uOn*(1.-k*.6)*(.15+.75*h12(vec2(seed,1.))));
      } else if(type<3.5){
        float h=clamp(vP.y/max(vDat.w,.25),0.,1.); float lam=.55+.45*abs(n.x*.6+n.z*.8);
        vec2 q=vec2(vWin.x*(vWin.x>1.001||vDat.y==3.?1.:4.),vP.y*13.); vec2 f=abs(fract(q)-.5); float slit=(1.-smoothstep(.13,.19,f.x))*(1.-smoothstep(.24,.32,f.y))*step(n.y,.5)*step(.02,vP.y)*step(-1.,seed);
        c=vTint*(amb*2.+uOn*(.80*exp(-h*1.7)+.13)*lam*(n.y>.8?.30:1.)); c*=1.-.62*slit; c+=vec3(1.,.62,.25)*slit*step(.62,h12(floor(q)+vDat.y))*.55*uOn;
      } else if(type<4.5){
        float fl=.93+.07*sin(uTime*7.+seed*21.); c=vTint*(amb+uOn*1.65*fl);
      } else {
        float s=step(.5,fract(vWin.y*3.+uTime*.25+seed)); float q=step(.42,h12(floor(vec2(vWin.x*7.,vWin.y*3.))+floor(uTime*.7+seed)));
        c=mix(vTint,vec3(1.,.9,.95),s*.35)*(.35+q*1.5)*uOn;
      }
      c*=1.+uPulse*1.1; c+=uHue*uPulse*.06; c*=uDim; c+=uHue*uSel*.012;
      gl_FragColor=vec4(c,1.);
    }`,
});

// --- wierzch i bok kafla: ulice, park, tory
export const topMat = (shared, own) => new THREE.ShaderMaterial({
  uniforms: { ...shared, ...own },
  vertexShader: `varying vec3 vP,vN; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    uniform float uTime,uOn,uPulse,uDim,uType,uVar,uRot,uSel; uniform vec3 uHue,uMoon; uniform sampler2D uNoise;
    varying vec3 vP,vN;
    ${COMMON}
    float ln(float d,float w){ float a=fwidth(d); return 1.-smoothstep(w,w+a+.004,abs(d)); }
    void main(){
      vec3 c;
      if(vN.y<.5){ float k=smoothstep(-.09,.0,vP.y); c=vec3(.012,.018,.03)+uHue*(.05+.30*k*k)*uOn*(1.+uPulse*2.); gl_FragColor=vec4(c*uDim,1.); return; }
      vec2 p=vP.xz; float d=.8660254-hexd(p/.965); vec2 q=mat2(cos(uRot),sin(uRot),-sin(uRot),cos(uRot))*p;
      float n=texture2D(uNoise,p*.7+uVar*.13).r, r=length(q);
      vec3 ground=vec3(.011,.012,.017)*(.6+n*.8); float st=0.; vec3 road=vec3(1.,.72,.40);
      if(uType<.5){
        if(mod(uVar,2.)<.5){ st=max(ln(r-.285,.022),ln(r-.55,.022)); st=max(st,ln(q.y,.02)*step(.08,abs(q.x))); }
        else { float a=mod(atan(q.y,q.x)+3.14159265/6.+3.14159265/3.,3.14159265/3.)-3.14159265/6.; float a2=mod(atan(q.y,q.x),3.14159265/3.)-3.14159265/6.; st=max(ln(sin(a2)*r,.028)*step(.12,r),ln(r-.15,.035)); ground+=vec3(.012,.022,.010)*step(.34,r)*step(r,.6); }
      } else if(uType<1.5){ road=vec3(.72,.88,1.); vec2 g=mod(q,.3)-.15; st=max(ln(g.x,.018),ln(g.y,.018)); ground*=.9; }
      else if(uType<2.5){ road=vec3(1.,.42,.55); float a=mod(atan(q.y,q.x),.785398)-.392699; st=max(ln(r-.29,.03),ln(sin(a)*r,.02)*step(.3,r)); ground+=vec3(.10,.018,.045)*(1.-smoothstep(.0,.3,r))*(.7+.3*sin(uTime*1.3)); }
      else if(uType<3.5){
        road=vec3(.86,1.,.66); ground=vec3(.008,.026,.013)*(.5+n*1.1);
        float path=q.y-sin(q.x*3.2)*.2-.26; st=ln(path,.03)*.8; ground+=vec3(.05,.095,.035)*exp(-abs(path)*8.)*uOn;
        float pond=length((q-vec2(.24,-.14))*vec2(1.,1.35))-.27+(n-.5)*.09; float w=1.-smoothstep(-.01,.01,pond);
        vec3 wat=vec3(.010,.030,.045)+vec3(.35,.55,.42)*pow(clamp(texture2D(uNoise,q*vec2(2.5,.7)+uTime*.012).g*1.25-.12,0.,1.),5.)*uOn;
        ground=mix(ground,wat,w); st*=1.-w; ground+=vec3(.16,.22,.13)*ln(pond,.006)*uOn;
      } else if(uType<4.5){
        road=vec3(1.,.9,.7); for(int i=0;i<5;i++){ float x=q.x-(float(i)-2.)*.066; st=max(st,ln(x,.006)*.8*step(q.y,.42)); float t=fract(uTime*.11*(mod(float(i),2.)<.5?1.:-1.)+float(i)*.37)*2.4-1.2; float tr=ln(x,.014)*(1.-smoothstep(.0,.03,abs(q.y-t)-.22)); ground+=vec3(1.,.86,.55)*tr*.9*uOn; }
      } else { road=vec3(1.,.80,.50); st=max(ln(mod(r,.17)-.085,.004)*.35,ln(r-.70,.02)); ground+=vec3(.075,.052,.028)*exp(-r*1.4)*uOn; }
      float ring=ln(d-.062,.030); float inside=smoothstep(.075,.11,d);
      vec3 lit=road*mix(.05,1.,uOn);
      c=ground*(1.+uOn*.8)+lit*st*inside*.19+uHue*.016*uOn;
      c=mix(c,vec3(.010,.010,.013)+vec3(1.,.66,.34)*.13*uOn,ring);
      float edge=1.-smoothstep(.006,.020,d); c+=uHue*edge*(.35+.9*uSel)*uOn;
      c*=1.+uPulse*1.5; c+=uHue*uPulse*(.10+.75*ring); c*=uDim;
      gl_FragColor=vec4(c,1.);
    }`,
});

// --- latarnie, migacze, auta
export const lampMat = (shared, own) => new THREE.ShaderMaterial({
  uniforms: { ...shared, ...own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    attribute vec3 aCol; attribute vec4 aDat; uniform float uTime,uPx,uGrow,uOn,uScale; varying vec3 vC; varying float vA;
    vec2 ringAt(float t){ t=fract(t)*6.; float i=floor(t),f=t-i,a=(i+.5)*1.04719755,b=a+1.04719755; return mix(vec2(cos(a),sin(a)),vec2(cos(b),sin(b)),f); }
    void main(){
      vec3 p=position; float a=1.;
      if(aDat.w!=0.){ p.xz=ringAt(aDat.z+uTime*aDat.w)*(aDat.w>0.?.905:.862); p.y=.035; a=.9; }
      else p.y*=clamp(uGrow*1.3,0.,1.);
      if(aDat.y>0.) a=smoothstep(.55,1.,sin(uTime*aDat.y*2.4+position.x*9.))*1.5+.12;
      vC=aCol; vA=a*uOn; vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
      gl_PointSize=max(1.6,aDat.x*uPx*uScale/-mv.z);
    }`,
  fragmentShader: /* glsl */`
    uniform float uPulse,uDim; varying vec3 vC; varying float vA;
    void main(){ float r=length(gl_PointCoord-.5)*2.; float k=clamp(1.-r,0.,1.); float a=k*k*k*1.6+smoothstep(.45,.15,r)*0.+ (1.-smoothstep(.10,.30,r))*1.4; gl_FragColor=vec4(vC*a*vA*(1.+uPulse*1.6)*uDim,1.); }`,
});

// --- ziemia i woda
export const groundMat = shared => new THREE.ShaderMaterial({
  uniforms: { ...shared, uField: { value: null }, uLand: { value: 1 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uField,uNoise,uGlow; uniform float uTime,uAurora,uFog; uniform vec3 uMoon,uHaze; varying vec3 vW;
    ${COMMON} ${GLOWUV}
    vec4 vor(vec2 x){ vec2 n=floor(x),f=fract(x); float a=8.,b=8.; vec2 id=vec2(0.),ib=vec2(0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(float(i),float(j)); vec2 o=vec2(h12(n+g),h12(n+g+37.)); float d=length(g+o-f); if(d<a){b=a;ib=id;a=d;id=n+g;}else if(d<b){b=d;ib=n+g;} } return vec4(b-a,h12(id),a,h12(id+ib)); }
    void main(){
      vec2 p=vW.xz; vec3 V=normalize(cameraPosition-vW); float dist=length(p);
      vec4 fd=texture2D(uField,clamp(p/36.+.5,.004,.996)); float n1=texture2D(uNoise,p*.045).r, n2=texture2D(uNoise,p*.21).g;
      float ed=smoothstep(11.5,16.,dist); float base=mix(fd.r,clamp(.5+(texture2D(uNoise,p*.0135+vec2(.37,.11)).a-.47)*3.2,0.,1.),ed); float s=base+(n1-.5)*.36+(n2-.5)*.16; float land=smoothstep(.485,.515,s), coast=1.-smoothstep(.0,.035,abs(s-.5));
      // pola i lasy
      vec2 wp=p+(vec2(n1,n2)-.5)*2.6; vec4 v=vor(wp*.30); vec4 fl=vor(p*1.5+n1*2.);
      float wood=smoothstep(.46,.60,n1); vec3 L=mix(vec3(.0050,.0082,.0115),vec3(.0100,.0130,.0145),fl.y)*(.5+n2); L=mix(L,vec3(.0036,.0070,.0080)*(.4+n2*1.3),wood);
      float town=smoothstep(.50,.68,texture2D(uNoise,p*.021+.31).a);
      float roadl=(1.-smoothstep(.004,.012+fwidth(v.x),v.x))*step(.42,v.w);
      vec2 g=floor(p*7.); float hh=h12(g); vec2 gp=fract(p*7.)-.5-(vec2(h12(g+3.),h12(g+9.))-.5)*.74; float h2=h12(g+31.);
      vec2 pw=fwidth(p*7.); float px=max(pw.x,pw.y), den=.008+town*town*(.10+.30*smoothstep(.50,.72,n2))+roadl*.26, rad=.07+.07*h2; float dot1=mix((1.-smoothstep(.02,max(rad,px*.8),length(gp)))*step(1.-den,hh)*(.35+1.1*h2*h2),den*.05,smoothstep(.45,1.3,px));
      float outb=smoothstep(5.2,7.5,dist);
      vec3 warm=mix(vec3(1.,.62,.26),vec3(1.,.86,.66),h12(g+21.));
      L+=warm*dot1*(.25+.75*outb)*(.75+.25*sin(uTime*.8+hh*60.))*1.5;
      L+=vec3(1.,.56,.24)*(roadl*.030+town*town*.045)*outb;
      vec3 gl=glowAt(p); L+=gl*(.05+.20*n2);
      // woda: odbicia miasta rozciągnięte w stronę patrzącego
      vec2 pa=mat2(.921,.389,-.389,.921)*p, pb=mat2(.825,-.565,.565,.825)*p;
      vec2 wv=vec2(texture2D(uNoise,pa*.34+vec2(uTime*.010,uTime*.006)).a+texture2D(uNoise,pb*.71-vec2(uTime*.014,0.)).g,texture2D(uNoise,pb*.31-vec2(uTime*.009,0.)).r+texture2D(uNoise,pa*.77+vec2(0.,uTime*.013)).a)-1.;
      vec2 ra=mat2(.985,.174,-.174,.985)*p, rb=mat2(.966,-.259,.259,.966)*p; float rip=smoothstep(.30,.74,.5*(texture2D(uNoise,ra*vec2(.46,2.3)+vec2(uTime*.004,-uTime*.010)).g+texture2D(uNoise,rb*vec2(.71,3.7)+vec2(-uTime*.005,uTime*.012)).a)); vec3 rf=vec3(0.); for(int i=0;i<6;i++){ float t=float(i)*.42+.15; rf+=glowAt(p+vec2(wv.x*.9*(.4+t*.4),-t+wv.y*1.3))*exp(-t*.75); } rf/=1.+.16*max(rf.r,max(rf.g,rf.b)); float col=texture2D(uNoise,vec2(p.x*.62+wv.x*.10,p.y*.09+.4)).g; rf*=.62+.85*smoothstep(.34,.70,col); // światło w wodzie to słupy ciągnące się do patrzącego
      vec3 N=normalize(vec3(wv.x*.42,1.,wv.y*.42)); vec3 H=normalize(uMoon+V); float nh=clamp(dot(N,H),0.,1.); float sp=pow(nh,60.)*.040*(.3+rip)+pow(nh,420.)*.10*rip;
      float fr=pow(1.-clamp(V.y,0.,1.),3.);
      
      vec3 W=vec3(.0016,.0052,.0105)*(.7+.8*n1)+rf*.40*(.20+1.25*rip)+vec3(.50,.66,.95)*sp*.42+uHaze*fr*.9;
      W+=vec3(.05,.55,.32)*uAurora*(.015+.10*rip*n1);
      vec3 c=mix(W,L,land); c+=vec3(.020,.034,.046)*coast*(.4+n2)+gl*coast*.40;
      float df=distance(cameraPosition,vW); float fog=1.-exp(-max(df-uFog,0.)*.021); c=mix(c,uHaze,clamp(fog,0.,1.)); c=mix(c,uHaze*1.35+vec3(.030,.022,.018),smoothstep(70.,200.,df)); // horyzont schodzi się z niebem
      gl_FragColor=vec4(c,1.);
    }`,
});

// --- pole do zabudowy
export const plotMat = (shared, own) => new THREE.ShaderMaterial({
  uniforms: { ...shared, ...own }, transparent: true, depthWrite: false,
  vertexShader: `varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    uniform float uTime,uHover,uCarn,uAppear,uHint; uniform vec3 uHue; varying vec2 vP;
    ${COMMON}
    void main(){
      float d=.8660254-hexd(vP/.95); float aa=fwidth(d); if(d<0.) discard;
      float line=smoothstep(.0,aa,d-.012)*(1.-smoothstep(.010,.010+aa*1.4,abs(d-.026)));
      float ang=atan(vP.y,vP.x)+.5235988; float corner=smoothstep(.62,1.,cos(ang*6.+3.14159265)*.5+.5);
      vec3 c=vec3(.50,.66,.92)*.62; float a=line*(.16+.62*corner)+.016;
      a+=uHint*(line*.35+.05);
      if(uCarn>.5){ vec2 g=floor(vP*7.); float h=h12(g+3.); vec2 f=fract(vP*7.)-.5; float dt=(1.-smoothstep(.12,.34,length(f)))*step(.55,h)*(.5+.5*sin(uTime*3.+h*44.)); vec3 cc=h<.7?vec3(1.,.85,.25):h<.85?vec3(.25,1.,.55):vec3(1.,.35,.6); c=mix(c,cc*1.5,dt); a=max(a,dt*smoothstep(.05,.2,d)*.9); a+=line*.35; }
      c=mix(c,uHue*1.25,uHover); a=mix(a,line*1.+.16+.34*exp(-d*9.),uHover);
      gl_FragColor=vec4(c,a*uAppear);
    }`,
});

// --- wzgórza
export const hillMat = shared => new THREE.ShaderMaterial({
  uniforms: { ...shared },
  vertexShader: `varying vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uNoise,uGlow; uniform vec3 uMoon; varying vec3 vW,vN; ${COMMON} ${GLOWUV}
    void main(){ vec3 n=normalize(vN); float m=max(dot(n,normalize(uMoon+vec3(-.25,-.15,0.))),0.); float t=texture2D(uNoise,vW.xz*.5).g;
      vec3 c=mix(vec3(.018,.026,.032),vec3(.050,.056,.062),smoothstep(.25,.6,vW.y))*(.6+t*.8); c*=.25+1.7*m*m; c+=vec3(.10,.13,.18)*smoothstep(.42,.72,vW.y+t*.12)*m;
      c+=glowAt(vW.xz)*.20*exp(-vW.y*2.5); vec2 g=floor(vW.xz*9.); c+=vec3(1.,.7,.35)*step(.975,h12(g))*(1.-smoothstep(.1,.32,length(fract(vW.xz*9.)-.5)))*.9*step(vW.y,.3);
      gl_FragColor=vec4(c,1.); }`,
});

// --- chmury
export const cloudMat = (shared, own) => new THREE.ShaderMaterial({
  uniforms: { ...shared, ...own }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uNoise,uGlow; uniform float uTime,uCover,uClear,uSeed,uDrift,uLow,uFog; uniform vec3 uHaze,uMoon; varying vec3 vW; ${GLOWUV}
    float dens(vec2 p){ vec2 q=p*.021+vec2(uDrift,uDrift*.21)+uSeed; float a=texture2D(uNoise,q).r, b=texture2D(uNoise,q*3.1+vec2(uTime*.0012,0.)).g, c=texture2D(uNoise,q*9.3-vec2(uTime*.002,0.)).a; return a*.60+b*.28+c*.12; }
    void main(){
      vec2 p=vW.xz; vec2 e=p/vec2(1.18,1.); float r=length(e); float clear=smoothstep(uClear,uClear+6.5,r);
      float d=dens(p); float cov=mix(.62,.30,max(uCover,clear*.62)); cov=mix(.93,cov,max(clear,uCover));
      float a=smoothstep(cov,cov+.26,d);
      float d2=dens(p-uMoon.xz*1.1); float sh=clamp(.5+(d-d2)*4.2,0.,1.);
      vec3 c=mix(vec3(.0065,.0115,.0230),vec3(.080,.112,.175),sh*sh)*(.45+.65*a);
      c+=glowAt(p)*.42*(1.-a*.45);
      float df=distance(cameraPosition,vW); c=mix(c,uHaze*1.35,clamp(1.-exp(-max(df-uFog,0.)*.018),0.,1.));
      float near=smoothstep(1.,7.,df)*(1.-smoothstep(70.,140.,df));
      gl_FragColor=vec4(c,a*near*mix(.80,.95,uCover));
    }`,
});

// --- niebo z księżycem, gwiazdami i zorzą
export const skyMat = shared => new THREE.ShaderMaterial({
  uniforms: { ...shared }, side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uNoise; uniform float uTime,uAurora; uniform vec3 uHaze; varying vec3 vD; ${COMMON}
    void main(){
      vec3 d=normalize(vD); float h=clamp(d.y,0.,1.);
      vec3 c=mix(uHaze*1.35,vec3(.0045,.0085,.0200),smoothstep(0.,.42,h)); c+=vec3(.030,.022,.018)*exp(-h*22.);
      vec2 uv=vec2(atan(d.x,-d.z)*34.,d.y*46.); vec2 g=floor(uv); float s=h12(g); vec2 o=vec2(h12(g+5.),h12(g+11.))*.7+.15; float st=(1.-smoothstep(.0,.045+.055*h12(g+2.),length(fract(uv)-o)))*step(.86,s);
      c+=mix(vec3(.7,.82,1.),vec3(1.,.88,.7),h12(g+7.))*st*(.35+1.5*pow(h12(g+19.),4.))*(.75+.25*sin(uTime*(1.+s*3.)+s*90.))*smoothstep(.02,.22,h);
      vec3 md=normalize(vec3(.115,.098,-1.)); float a=acos(clamp(dot(d,md),-1.,1.)); float disc=1.-smoothstep(.0325,.0338,a);
      vec3 lx=normalize(cross(md,vec3(0.,1.,0.))); vec3 ly=cross(lx,md); vec2 mp=vec2(dot(d,lx),dot(d,ly))/.033; float crater=texture2D(uNoise,mp*.11+.3).r*.65+texture2D(uNoise,mp*.34).g*.35;
      float limb=sqrt(clamp(1.-dot(mp,mp),0.,1.)); c=mix(c,vec3(1.,.95,.86)*(.42+.85*smoothstep(.30,.66,crater))*(.55+.45*limb)*1.15,disc);
      c+=vec3(.42,.50,.66)*(.055*exp(-a*7.)+.16*exp(-a*34.))*(1.-disc);
      if(uAurora>.01){ float x=atan(d.x,-d.z); float w=texture2D(uNoise,vec2(x*.32+uTime*.0035,.2)).r*.34+.08; float band=exp(-pow(abs(h-w)*7.,1.3))*smoothstep(-.02,.07,h-w+.05); float ray=texture2D(uNoise,vec2(x*2.6+uTime*.008,h*.12)).g; c+=mix(vec3(.10,1.,.55),vec3(.45,.30,1.),smoothstep(.0,.26,h-w))*band*(.18+ray*1.1)*.62*uAurora; }
      gl_FragColor=vec4(c,1.);
    }`,
});

export const wingMat = shared => new THREE.ShaderMaterial({
  uniforms: { ...shared, uStrobe: { value: 0 } },
  vertexShader: `varying vec3 vN,vP,vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`
    uniform sampler2D uNoise; uniform vec3 uMoon,uHaze; uniform float uStrobe; varying vec3 vN,vP,vV;
    void main(){ vec3 n=normalize(vN); vec3 md=normalize(vec3(.115,.25,-1.)); float s=pow(clamp(dot(n,normalize(md+vV)),0.,1.),26.);
      float t=texture2D(uNoise,vP.xz*.35).r; vec3 c=vec3(.013,.018,.027)*(.7+.5*t)*(.45+.9*max(n.y,0.)); c+=vec3(.42,.52,.70)*s*.30; c+=uHaze*pow(1.-clamp(dot(n,vV),0.,1.),3.)*2.2;
      float span=clamp(vP.x/14.,0.,1.); float flap=abs(fract(span*4.6+.18)-.5); c*=1.-.55*(1.-smoothstep(.006,.016,flap))*step(.18,vP.z);
      c*=1.-.5*(1.-smoothstep(.010,.022,abs(vP.z-.34+span*.22)));
      c+=vec3(1.,.95,.9)*uStrobe*.35*exp(-abs(span-1.)*9.); gl_FragColor=vec4(c,1.); }`,
});

export const FINAL = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 1 }, uWarm: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime,uFade,uWarm; varying vec2 vUv;
    float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){
      vec3 c=max(texture2D(tDiffuse,vUv).rgb,0.); c=min(c,vec3(40.)); c=film(c*1.5); c=pow(c,vec3(1./2.2));
      float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.08); c+=vec3(.000,.004,.011)*(1.-l);
      vec2 q=vUv-.5; c*=1.-dot(q,q)*.62; c+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.016;
      gl_FragColor=vec4(c*uFade,1.);
    }`,
};
