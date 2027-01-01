// How things look: surface shading, sky, reflections, contact shadows, foliage, grass, and the passes that make up a frame.
// The baked light in bake.js is untouched; everything here is added on top of it.
(function (root) {
  const f1 = v => ({ value: v }), Look = root.Look = {};
  const RT = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, ...o });

  /* ---------- values shared by every shader ---------- */
  Look.uniforms = () => ({
    uSky: f1(new THREE.Color()), uLamp: f1(new THREE.Color()), uLift: f1(0), uEave: f1(new THREE.Color(0, 0, 0)), uBlind: f1(new THREE.Vector2(1, 1)), uSun: f1(new THREE.Vector3(0, 1, 0)), uTop: f1(new THREE.Color()), uHor: f1(new THREE.Color()), uGlow: f1(new THREE.Color()), uCloud: f1(1), uNight: f1(0),
    uOut: f1(new THREE.Vector4(1, 1, 0, 0)),                      // exposure indoors, exposure outdoors, 1 = write plain light values (for reflections), frame number
    uAO: f1(null), uAOp: f1(new THREE.Vector4(1, 1, 0, 0)),       // 1/width, 1/height, on
    uProbe: f1(null), uPOn: f1(0), uPA: f1(new THREE.Vector3()), uPB: f1(new THREE.Vector3()), uPP: f1(new THREE.Vector3()), // the room's reflection picture and the room's box
    uMir: f1(null), uMirM: f1(new THREE.Matrix4()), uMirX: f1(-99)
  });

  Look.sky = `uniform vec3 uSun,uTop,uHor,uGlow,uSky;
float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}
vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(h,.55));float s=max(dot(d,uSun),0.);return c+uGlow*(pow(s,6.)*.18+pow(s,60.)*.35);}
// the far horizon: bare fields, no trees outside the plot
float woods(vec3 d){return 0.;}
// ... and the fields below them
vec3 woodCol(vec3 d){float k=smoothstep(-.012,.004,d.y);return mix(vec3(.115,.155,.060)*(uGlow*.8+uSky)*mix(1.,.34,k),uHor*.85,mix(.92,.42,smoothstep(0.,.10,-d.y)));}`;

  Look.common = Look.sky + `
uniform vec3 uLamp;uniform float uLift;uniform vec4 uOut,uAOp;uniform sampler2D uAO;uniform samplerCube uProbe;uniform float uPOn;uniform vec3 uPA,uPB,uPP;varying vec3 vW;
bool inHouse(vec3 p){return p.x>.192&&p.x<13.798&&p.z>.192&&p.z<9.358&&p.y>-.03&&p.y<8.59-.8391*abs(p.z-4.775)-.42&&!(p.z<.95&&p.y<2.5&&p.x>5.19&&p.x<8.81);}
// light values go out squeezed into 0..1, so that edges against bright sky are smoothed properly
vec3 enc(vec3 c){if(uOut.z>.5)return min(c,vec3(40.));if(inHouse(vW))c*=uOut.x;else{float d=distance(vW,cameraPosition);c=mix(c,uHor*.85,1.-exp(-max(d-26.,0.)*.0042));c*=uOut.y;}return c/(1.+max(c.r,max(c.g,c.b)));}
vec3 around(vec3 p,vec3 r,float ro,vec3 amb,float open){
  if(uPOn>.5&&all(greaterThan(p,uPA-.4))&&all(lessThan(p,uPB+.4))){vec3 t=max((uPA-p)/r,(uPB-p)/r);vec3 q=p+r*max(min(t.x,min(t.y,t.z)),0.)-uPP;return textureLod(uProbe,q,sqrt(ro)*7.5-.6).rgb;}
  if(inHouse(p))return amb;
  vec3 g=mix(vec3(.10,.115,.06),vec3(.17),ro)*(uTop+uHor)*.6;float w=woods(r),b=.004+ro*.55;vec3 s=mix(skyCol(normalize(vec3(r.x,max(r.y,.02),r.z))),(uTop+uHor)*.55,ro*.6);
  vec3 c=mix(g,mix(woodCol(r),s,smoothstep(w-b*.2,w+b,r.y)),smoothstep(-b,b,r.y));return mix(amb*.6,c,clamp(open*1.1,0.,1.));}
`;

  /* ---------- sun shadows: sharp where things touch the ground, softer further away ---------- */
  Look.softShadows = taps => {
    const k = 'shadowmap_pars_fragment', src = THREE.ShaderChunk[k], line = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );';
    if (src.includes('softSun') || src.lastIndexOf(line) < 0) return;
    const at = src.lastIndexOf(line), fn = src.indexOf('float getShadow(');
    THREE.ShaderChunk[k] = src.slice(0, fn) + `
#define TAPS ${taps}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float softSun(sampler2D m,vec2 size,vec3 c){
  float a=ign(gl_FragCoord.xy+5.588238*mod(uOut.w,64.))*6.2832,near=0.,n=0.;const float R=.0030; // 12 cm search radius on a 40 m wide map
  vec2 dx=dFdx(c.xy),dy=dFdy(c.xy);
  for(int i=0;i<TAPS;i++){float f=float(i)+.5,r=sqrt(f/float(TAPS))*R,t=a+f*2.39996;float z=unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(t),sin(t))*r));if(z<c.z-r*.55){near+=z;n+=1.;}}
  if(n<.5)return 1.;
  float d=(c.z-near/n)*89.,R2=clamp(d*.0075/40.,.9/size.x,R),s=0.;
  for(int i=0;i<TAPS;i++){float f=float(i)+.5,r=sqrt(f/float(TAPS))*R2,t=a+f*2.39996;s+=step(c.z-r*.55,unpackRGBAToDepth(texture2D(m,c.xy+vec2(cos(t),sin(t))*r)));}
  return s/float(TAPS);}
` + src.slice(fn, at) + 'shadow = softSun( shadowMap, shadowMapSize, shadowCoord.xyz );' + src.slice(at + line.length);
  };

  /* ---------- surfaces ---------- */
  // name: [roughness, metalness, relief strength]
  const FINISH = { wood: [.42, 0, 1], oak: [.46, 0, 1], goldoak: [.50, 0, 1], goldv: [.50, 0, 1], pergola: [.72, 0, 1.2], clad: [.62, 0, 1], tile: [.24, 0, 1], terrace: [.78, 0, 1], paving: [.86, 0, 1], concrete: [.84, 0, 1], gfloor: [.42, 0, 1], render: [.95, 0, .8], plaster: [.93, 0, .9], grass: [1, 0, 1], road: [.96, 0, 1], siding: [.7, 0, 1], ribs: [.55, 0, 1], sheet: [.5, 0, 1], rug: [1, 0, 1], stone: [.20, 0, 1], trunk: [.95, 0, 1], rooftile: [.52, 0, 1],
    white: [.30, 0, 1], doorw: [.38, 0, 1], cab: [.34, 0, 1], metal: [.42, 0, 1], frame: [.40, 0, 1], dark: [.45, 0, 1], black: [.18, 0, 1], gate: [.45, 0, 1], fence: [.45, 0, 1], mesh: [.5, 0, 1], soffit: [.7, 0, 1], steel: [.34, .75, 1], card: [.9, 0, 1], lemon: [.5, 0, 1], terr: [.95, 0, 1], leaf: [.55, 0, 1], leaf2: [.8, 0, 1], brown: [.5, 0, 1], cream: [.6, 0, 1], linen: [.98, 0, 1], curtain: [.98, 0, .7], sofa: [.98, 0, 1], fabric: [.98, 0, 1], fabric2: [.98, 0, 1], car: [.16, .25, 1], red: [.15, 0, 1], shade: [.9, 0, 1], pane: [.06, 0, 1], roof2: [.75, 0, 1], lamp: [.6, 0, 1], mirror: [.03, 1, 1] };

  Look.surface = (name, U, tex, params, extra = {}) => {
    const [ro, me, re] = FINISH[name] || [.7, 0, 1], x = new THREE.MeshStandardMaterial({ roughness: ro, metalness: me, map: tex.map || null, normalMap: tex.relief || null, shadowSide: THREE.DoubleSide, ...params }); x.normalScale.setScalar(re);
    x.customProgramCacheKey = () => (extra.key || '') + (name === 'grass' || name === 'mirror' ? name : '');
    x.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, extra.uniforms);
      s.vertexShader = 'attribute vec2 bk;varying vec2 vBk;varying vec3 vW;\n' + (extra.vertexHead || '') + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 bq=bk;' + (extra.vertex || '') + 'vBk=bq*bq*vec2(1.2,5.);vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      if (extra.vertexNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + extra.vertexNormal);
      const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('shader part missing', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
      swap('#include <roughnessmap_fragment>', `float roughnessFactor=roughness;
#ifdef USE_NORMALMAP
vec4 rel=texture2D(normalMap,vNormalMapUv);roughnessFactor=clamp(roughness*rel.z*2.,.03,1.);
#endif`);
      if (extra.shell) swap('#include <metalnessmap_fragment>', 'float metalnessFactor=rel.x;'); // car bodies: how metallic each spot is comes from the picture
      if (extra.round) swap('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;'); // both sides of a leaf are lit alike
      if (!extra.shell) swap('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP
vec2 sl=rel.xy*2.-1.;sl*=abs(sl)*normalScale;normal=normalize(normalize(tbn[0]+1e-6)*sl.x+normalize(tbn[1]+1e-6)*sl.y+normal);
#endif`);
      if (extra.shell) swap('#include <normal_fragment_maps>', '');
      if (name === 'grass') swap('#include <map_fragment>', '#include <map_fragment>\n{vec2 g=vW.xz;float a=sn(g*.21)*.6+sn(g*.71+7.)*.4,b=sn(g*.09+3.);diffuseColor.rgb*=mix(vec3(.80,.86,.74),vec3(1.18,1.12,1.02),a)*mix(1.,.86,b);float far=dot(texture2D(map,vMapUv*.13+.37).rgb,vec3(.3,.6,.1));diffuseColor.rgb*=mix(1.,far*6.,.5);}');
      swap('#include <lights_fragment_end>', `#include <lights_fragment_end>
float dl=max(vBk.x,0.)*shade(vW),sk=pow(dl,.62)+.012;sk=mix(sk,.22+.78*pow(dl,.4),uLift);float gy=dot(uSky,vec3(.3,.5,.2)); // low daylight is lifted, the way an eye adapts indoors
vec3 sc=mix(gy*vec3(1.06,1.,.92),uSky,smoothstep(.25,.75,sk)),amb=sk*sc+vBk.y*uLamp;
float ao=contact();vec3 ac=vec3(ao)/(1.-(1.-ao)*material.diffuseColor*.7);
float tilt=clamp(1.+dot(normal-nonPerturbedNormal,viewMatrix[1].xyz)*.9,.4,1.5);
reflectedLight.indirectDiffuse+=material.diffuseColor*amb*ac*tilt;
reflectedLight.directDiffuse+=material.diffuseColor*RECIPROCAL_PI*ao*eaves(vW,inverseTransformDirection(normal,viewMatrix));
{vec3 rv=reflect(-geometryViewDir,normal);vec3 rw=inverseTransformDirection(rv,viewMatrix);rw+=vec3(1e-5);float nv=saturate(dot(normal,geometryViewDir));
vec3 e=around(vW,rw,material.roughness,amb,dl);reflectedLight.indirectSpecular+=e*EnvironmentBRDF(normal,geometryViewDir,material.specularColor,material.specularF90,material.roughness)*clamp(pow(nv+ao,exp2(-16.*material.roughness-1.))-1.+ao,0.,1.);}
${extra.light || ''}`);
      if (name === 'mirror') swap('#include <opaque_fragment>', '#include <opaque_fragment>\nbool flat_=abs(vW.x-uMirX)<.02&&uOut.z<.5;');
      swap('#include <tonemapping_fragment>', 'gl_FragColor.rgb=enc(gl_FragColor.rgb);' + (name === 'mirror' ? 'if(flat_){vec4 q=uMirM*vec4(vW,1.);gl_FragColor.rgb=texture2D(uMir,q.xy/q.w).rgb*vec3(.95,.97,.96);}' : ''));
      const contact = `float contact(){if(uAOp.z<.5)return 1.;vec2 px=1./vec2(textureSize(uAO,0)),uv=gl_FragCoord.xy*uAOp.xy;float z=vViewPosition.z,a=0.,w=0.;for(int i=0;i<4;i++){vec2 t=texture2D(uAO,uv+(vec2(i&1,i>>1)-.5)*px).rg;float k=1./(.002+abs(t.g-z)/z);a+=t.r*k;w+=k;}return a/w;}\n`;
      swap('void main() {', Eaves.shader + Blinds.shader + contact + 'void main() {');
      s.fragmentShader = Look.common + (name === 'mirror' ? 'uniform sampler2D uMir;uniform mat4 uMirM;uniform float uMirX;\n' : '') + 'varying vec2 vBk;\n' + s.fragmentShader;
    };
    return x;
  };

  Look.glass = U => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: Look.common + 'varying vec3 vN;void main(){vec3 v=normalize(vW-cameraPosition),n=normalize(vN);float c=abs(dot(v,n));vec3 r=reflect(v,n)+1e-5;float f=.05+.80*pow(1.-c,4.);bool room=uPOn>.5&&all(greaterThan(cameraPosition,uPA-.4))&&all(lessThan(cameraPosition,uPB+.4));vec3 q;if(room)q=around(vW,r,.0,vec3(0),1.);else{float w=woods(r);q=r.y<0.?vec3(.10,.115,.06)*(uTop+uHor)*.5:mix(woodCol(r),skyCol(r),smoothstep(w-.002,w+.004,r.y));}gl_FragColor=vec4(enc(q),f);}' });

  Look.dome = U => { const m = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: Look.sky + `uniform float uCloud,uNight;uniform vec4 uOut;varying vec3 vD;
float fbm(vec2 p){float a=.5,t=0.;for(int i=0;i<6;i++){t+=a*sn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return t;}
void main(){vec3 d=normalize(vD),c=skyCol(d);float s=dot(d,uSun),w=woods(d);
  if(d.y>.015){vec2 p=d.xz/(d.y+.16)*1.15;vec2 q=p+.55*vec2(fbm(p*.9+1.7),fbm(p*.9+9.2));float f=fbm(q),g=fbm(q+uSun.xz*.09+vec2(.02));float k=smoothstep(.50,.74,f)*smoothstep(.015,.20,d.y);
    float lit=clamp(.62+(f-g)*3.2,.25,1.25);float thick=smoothstep(.55,.95,f);vec3 cl=mix(uHor*1.05+uTop*.12,uHor*.62+uTop*.12,thick*.55)*mix(.82,1.12,lit)+uGlow*(.10*lit+.30*pow(max(s,0.),10.)*(1.-thick));c=mix(c,cl,k*.86*uCloud);
    if(uNight>.01){vec2 a=d.xz/(d.y+.35)*70.,i=floor(a);float r=sh(i);c+=uNight*step(.965,r)*smoothstep(.35,.0,length(fract(a)-.5))*(r-.96)*14.*vec3(.8,.9,1.)*smoothstep(.05,.3,d.y);}}
  c+=uGlow*6.*smoothstep(.99985,.99995,s);c=mix(woodCol(d),c,smoothstep(w-.0015,w+.0015,d.y));
  if(uOut.z>.5)c=min(c,vec3(40.));else{c*=uOut.y;c/=1.+max(c.r,max(c.g,c.b));}gl_FragColor=vec4(c,1.);}` })); m.renderOrder = -1; m.frustumCulled = false; return m; };

  /* ---------- foliage: every rounded crown becomes a cloud of leaf sprays that takes over its baked light ---------- */
  const BLOB = 117; // corners in one Kit.blob
  Look.foliage = (p, bk, dense, skip) => { // skip(centre) leaves a crown out
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, P = [], N = [], T = [], B = [], C = [], I = [], core = new Float32Array(p.pos);
    for (let s = 0; s + BLOB <= p.pos.length / 3; s += BLOB) {
      const c = [0, 1, 2].map(k => { let a = 1e9, b = -1e9; for (let i = 0; i < BLOB; i++) { const v = p.pos[(s + i) * 3 + k]; a = Math.min(a, v); b = Math.max(b, v); } return [(a + b) / 2, (b - a) / 2]; }), r = (c[0][1] + c[2][1]) / 2;
      for (let i = 0; i < BLOB; i++) for (let k = 0; k < 3; k++) { const j = (s + i) * 3 + k; core[j] = c[k][0] + (p.pos[j] - c[k][0]) * .74; }
      if (skip && skip(c)) continue;
      const bush = r < .5, size = bush ? r * .50 : r > 2 ? r * .42 : r * .36, n = Math.round((bush ? 70 : 300) * dense), tone = .86 + R() * .28;
      for (let q = 0; q < n; q++) {
        const y = 1 - 2 * (q + .5) / n, a = q * 2.39996 + R() * .6, m = Math.sqrt(1 - y * y), j = Math.min(8, Math.floor(Math.acos(y) / Math.PI * 8 + R())), i = Math.floor(((a / 6.28319) % 1) * 12), v = s + j * 13 + i;
        const d = [Math.cos(a) * m, y, Math.sin(a) * m], f = .74 + R() * .30, o = [0, 1, 2].map(k => c[k][0] + (p.pos[v * 3 + k] - c[k][0]) * f * .6 + d[k] * c[k][1] * f * .4);
        const e = d.map(t => t + (R() - .5) * 1.7), l = Math.hypot(...e) || 1, z = e.map(t => t / l), w = R() * 6.283, up = Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
        let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const lx = Math.hypot(...x); x = x.map(t => t / lx); const Y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], h = size * (.8 + R() * .5), st = P.length / 3, k = tone * (.72 + .38 * (f - .74) / .30) * (.92 + R() * .16), warm = R() * .10;
        for (const [u, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cu = u * Math.cos(w) - t * Math.sin(w), ct = u * Math.sin(w) + t * Math.cos(w); for (let g = 0; g < 3; g++) { P.push(o[g] + (x[g] * cu + Y[g] * ct) * h); } const nn = d.map((t, g) => t + (x[g] * cu + Y[g] * ct) * .35), ln = Math.hypot(...nn); N.push(...nn.map(t => t / ln)); T.push(u * .5 + .5, t * .5 + .5); B.push(bk[v * 2], bk[v * 2 + 1]); C.push(k * (1 + warm), k, k * (1 - warm)); }
        I.push(st, st + 1, st + 2, st, st + 2, st + 3);
      }
    }
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(T, 2)); g.setAttribute('color', F(C, 3)); g.setAttribute('bk', new THREE.BufferAttribute(new Uint8Array(B), 2, true)); g.setIndex(I);
    return { cards: g, core };
  };
  // leaves let some sunlight through
  Look.leafLight = '#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse+=directLight.color*(saturate(-dot(normal,directLight.direction))*.5+.10)*RECIPROCAL_PI*material.diffuseColor*vec3(1.05,1.15,.45);\n#endif\n';

  /* ---------- grass: blades in a patch that follows the camera, kept off everything that is not lawn ---------- */
  Look.grass = (parts, light, U, tex, small) => {
    const X0 = -10.5, Z0 = -5.65, SX = 29.8, SZ = 32.95, c = small ? .1 : .05, w = Math.round(SX / c), h = Math.round(SZ / c), D = new Uint8Array(w * h * 4);
    const raster = (A, B, C, f) => { // points as [x, z]
      const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-9) return;
      const x0 = Math.max(0, Math.floor((Math.min(A[0], B[0], C[0]) - X0) / c - 1)), x1 = Math.min(w - 1, Math.ceil((Math.max(A[0], B[0], C[0]) - X0) / c + 1)), z0 = Math.max(0, Math.floor((Math.min(A[1], B[1], C[1]) - Z0) / c - 1)), z1 = Math.min(h - 1, Math.ceil((Math.max(A[1], B[1], C[1]) - Z0) / c + 1));
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const x = X0 + (i + .5) * c, z = Z0 + (j + .5) * c, a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (z - C[1])) / den, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (z - C[1])) / den; if (a >= -.02 && b >= -.02 && a + b <= 1.02) f((j * w + i) * 4, a, b, 1 - a - b); }
    };
    for (const pass of [1, 0]) { let off = 0; for (const p of parts) {
      const st = off; off += p.pos.length / 3; const lawn = p.mat === 'grass'; if (lawn !== !!pass || !'gs'.includes(p.group) || /^(leaf|glass|mesh|trunk)/.test(p.mat)) continue; const V = i => [p.pos[i * 3], p.pos[i * 3 + 2]];
      for (let t = 0; t < p.idx.length; t += 3) { const [i, j, k] = [p.idx[t], p.idx[t + 1], p.idx[t + 2]], y = Math.min(p.pos[i * 3 + 1], p.pos[j * 3 + 1], p.pos[k * 3 + 1]); if (y > .3 || Math.abs(p.nor[i * 3 + 1]) < .5) continue; const b = v => light ? [light[(st + v) * 2], light[(st + v) * 2 + 1]] : [120, 0], a = b(i), e = b(j), g = b(k);
        raster(V(i), V(j), V(k), lawn ? (o, r, s, q) => { D[o] = 255; D[o + 1] = a[0] * r + e[0] * s + g[0] * q; D[o + 2] = a[1] * r + e[1] * s + g[1] * q; } : o => { D[o] = 0; }); } } }
    const mask = new THREE.DataTexture(D, w, h); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
    const S = small ? 10 : 15, per = small ? 60 : 130, n = Math.round(S * S * per), g = new THREE.InstancedBufferGeometry(), P = [], N = [], I = []; let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let b = 0; b < 6; b++) { const a = R() * 6.283, x = (R() - .5) * .10, z = (R() - .5) * .10, H = .030 + R() * .030, W = .0026 + R() * .0016, l = .008 + R() * .022, dx = Math.cos(a), dz = Math.sin(a), st = P.length / 3; for (const [y, k] of [[0, 1], [.55, .8]]) for (const s of [-1, 1]) { P.push(x + dz * W * k * s + dx * l * y * y, H * y, z - dx * W * k * s + dz * l * y * y); N.push(dx * .3, 1, dz * .3); } P.push(x + dx * l, H * .96, z + dz * l); N.push(dx * .3, 1, dz * .3); I.push(st, st + 1, st + 3, st, st + 3, st + 2, st + 2, st + 3, st + 4); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('bk', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I);
    const io = new Float32Array(n * 4); for (let i = 0; i < n; i++) io.set([R() * S, R() * S, R() * 6.283, R()], i * 4); g.setAttribute('io', new THREE.InstancedBufferAttribute(io, 4)); g.instanceCount = n;
    const uCam = f1(new THREE.Vector3()), m = Look.surface('blade', U, {}, { side: THREE.DoubleSide, roughness: .7 }, { key: 'blade', round: true, uniforms: { uCam, uMask: f1(mask), uLawn: f1(tex.map) }, light: Look.leafLight,
      vertexHead: 'attribute vec4 io;uniform vec3 uCam;uniform sampler2D uMask,uLawn;varying vec4 vTip;\n',
      vertex: `vec2 gw=io.xy+floor((uCam.xz-io.xy)/${S}.+.5)*${S}.;vec3 mk=texture2D(uMask,(gw-vec2(${X0},${Z0}))/vec2(${SX},${SZ})).rgb;float gd=distance(gw,uCam.xz),gk=step(.75,mk.r)*(1.-smoothstep(${(S * .30).toFixed(2)},${(S * .49).toFixed(2)},gd));bq=mk.gb;
        float ca=cos(io.z),sa=sin(io.z);vTip=vec4(textureLod(uLawn,gw/6.,3.).rgb*(1.45+.5*io.w),transformed.y/.06);transformed=vec3(ca*transformed.x+sa*transformed.z,transformed.y*(.6+.9*io.w)*gk-.2-(1.-step(.01,gk)),ca*transformed.z-sa*transformed.x)+vec3(gw.x,0.,gw.y);` });
    const oc = m.onBeforeCompile; m.onBeforeCompile = s => { oc(s); s.fragmentShader = 'varying vec4 vTip;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vTip.rgb*mix(.45,1.25,vTip.w)*mix(vec3(1),vec3(1.12,1.06,.8),vTip.w*.6);'); };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.cam = uCam.value; return mesh;
  };

  /* ---------- the passes of a frame ---------- */
  Look.pipeline = (renderer, U, small) => {
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const q = new THREE.Mesh(tri), flat = new THREE.Camera(); q.frustumCulled = false; const vs = 'in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position,1.);}';
    const mat = (uniforms, fs, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, vertexShader: vs, fragmentShader: 'precision highp float;precision highp int;in vec2 uv;out vec4 o;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
    const run = (m, target) => { q.material = m; renderer.setRenderTarget(target); renderer.render(q, flat); };
    const T = {}, un = 'vec3 un(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.0006);}\n', depthOnly = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
    const AO = mat({ d: f1(null), P: f1(new THREE.Matrix4()), Pi: f1(new THREE.Matrix4()), n: f1(0), R: f1(.45) }, `uniform sampler2D d;uniform mat4 P,Pi;uniform float n,R;
vec3 at(vec2 p){vec4 v=Pi*vec4(vec3(p,texture(d,p).r)*2.-1.,1.);return v.xyz/v.w;}
void main(){vec2 s=1./vec2(textureSize(d,0));vec3 p=at(uv);if(-p.z>90.){o=vec4(1,-p.z,0,1);return;}
  vec3 l=p-at(uv-vec2(s.x,0)),r=at(uv+vec2(s.x,0))-p,b=p-at(uv-vec2(0,s.y)),t=at(uv+vec2(0,s.y))-p;vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*mod(n,64.),vec2(.06711056,.00583715)))),a=g*6.2832,oc=0.,W=0.;const int K=${small ? 9 : 16};float px=min(R*P[1][1]*.5/-p.z,.22);
  for(int i=0;i<K;i++){float f=(float(i)+fract(g*7.13+.5))/float(K),h=a+float(i)*2.39996;vec2 e=vec2(cos(h)*P[0][0]/P[1][1],sin(h))*px*f;vec3 v=at(uv+e)-p;float m=length(v)+1e-5;oc+=max(0.,dot(v,N)/m-.06-.0012*-p.z)*(1.-smoothstep(R*.4,R*1.15,m));}
  o=vec4(clamp(1.-2.1*oc/float(K),0.,1.),-p.z,0,1);}`);
    const BL = mat({ a: f1(null) }, 'uniform sampler2D a;void main(){vec2 s=1./vec2(textureSize(a,0)),c=texture(a,uv).rg;float t=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 v=texture(a,uv+(vec2(x,y)+.5)*s).rg;float k=max(0.,1.-abs(v.g-c.g)/(c.g*.03+.02))+1e-4;t+=v.r*k;w+=k;}o=vec4(t/w,c.g,0,1);}');
    const DN = mat({ a: f1(null), first: f1(0) }, 'uniform sampler2D a;uniform float first;' + un + 'vec3 g(vec2 p){vec3 c=texture(a,p).rgb;return first>.5?min(un(c),vec3(24.)):c;}void main(){vec2 s=1./vec2(textureSize(a,0));o=vec4((g(uv)*4.+g(uv+s)+g(uv-s)+g(uv+vec2(s.x,-s.y))+g(uv+vec2(-s.x,s.y)))/8.,1);}');
    const UP = mat({ a: f1(null), b: f1(null) }, 'uniform sampler2D a,b;void main(){vec2 s=.75/vec2(textureSize(a,0));vec3 c=vec3(0);c+=texture(a,uv+vec2(-2,0)*s).rgb+texture(a,uv+vec2(2,0)*s).rgb+texture(a,uv+vec2(0,2)*s).rgb+texture(a,uv+vec2(0,-2)*s).rgb;c+=2.*(texture(a,uv+vec2(-1,1)*s).rgb+texture(a,uv+vec2(1,1)*s).rgb+texture(a,uv+vec2(1,-1)*s).rgb+texture(a,uv+vec2(-1,-1)*s).rgb);o=vec4(mix(texture(b,uv).rgb,c/12.,.62),1);}');
    // bloom, film curve, slight corner shading. Pictures of a still view are averaged, which removes grain and jagged edges
    const FIN = mat({ a: f1(null), b: f1(null), k: f1(1), asp: f1(1) }, 'uniform sampler2D a,b;uniform float k,asp;' + un + `vec3 film(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec3 c=mix(un(texture(a,uv).rgb),texture(b,uv).rgb,.055);vec2 v=(uv-.5)*vec2(min(asp,1.6),1.);c*=1.-.22*dot(v,v);c=film(c/.6);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c,k);}`, { transparent: true, blending: THREE.NormalBlending });
    const OUT = mat({ a: f1(null), n: f1(0) }, 'uniform sampler2D a;uniform float n;void main(){float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+n,vec2(.06711056,.00583715))));o=vec4(texture(a,uv).rgb+(g-.5)/255.,1);}');
    const size = new THREE.Vector2(), halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, sP = new THREE.Matrix4(), sI = new THREE.Matrix4();
    const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    const api = { ao: true, frames: small ? 16 : 40,
      resize() {
        renderer.getDrawingBufferSize(size); const w = size.x, h = size.y, hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); if (T.w === w && T.h === h) return; for (const k in T) (Array.isArray(T[k]) ? T[k] : [T[k]]).forEach(t => t.dispose?.()); T.w = w; T.h = h;
        T.main = RT(w, h, { depthBuffer: true, samples: 4, ...lin }); T.z = RT(hw, hh, { type: THREE.UnsignedByteType, depthBuffer: true, ...near, depthTexture: new THREE.DepthTexture(hw, hh, THREE.UnsignedIntType) }); T.ao = RT(hw, hh, near); T.ao2 = RT(hw, hh, near); T.acc = RT(w, h, near);
        T.dn = []; T.up = []; for (let i = 1; i < 7; i++) { const a = Math.max(2, w >> i), b = Math.max(2, h >> i); T.dn.push(RT(a, b, lin)); if (i < 6) T.up.push(RT(a, b, lin)); }
        U.uAOp.value.x = 1 / w; U.uAOp.value.y = 1 / h;
      },
      // i = how many pictures of this same view are already averaged
      draw(scene, cam, i, before) {
        renderer.info.reset(); sP.copy(cam.projectionMatrix); sI.copy(cam.projectionMatrixInverse); U.uOut.value.w = i; U.uOut.value.z = 0;
        if (i) { cam.projectionMatrix.elements[8] += (halton(i, 2) - .5) * 2 / T.w; cam.projectionMatrix.elements[9] += (halton(i, 3) - .5) * 2 / T.h; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
        U.uAOp.value.z = 0; before?.();
        if (api.ao) { const bg = scene.overrideMaterial, m = cam.layers.mask; scene.overrideMaterial = depthOnly; cam.layers.set(1); renderer.setRenderTarget(T.z); renderer.render(scene, cam); scene.overrideMaterial = bg; cam.layers.mask = m;
          AO.uniforms.d.value = T.z.depthTexture; AO.uniforms.P.value.copy(cam.projectionMatrix); AO.uniforms.Pi.value.copy(cam.projectionMatrixInverse); AO.uniforms.n.value = i; run(AO, T.ao); BL.uniforms.a.value = T.ao.texture; run(BL, T.ao2); U.uAO.value = T.ao2.texture; U.uAOp.value.z = 1; }
        renderer.setRenderTarget(T.main); renderer.render(scene, cam); U.uAOp.value.z = 0;
        let s = T.main; DN.uniforms.first.value = 1; for (const t of T.dn) { DN.uniforms.a.value = s.texture; run(DN, t); DN.uniforms.first.value = 0; s = t; }
        for (let k = T.up.length - 1; k >= 0; k--) { UP.uniforms.a.value = s.texture; UP.uniforms.b.value = T.dn[k].texture; run(UP, T.up[k]); s = T.up[k]; }
        FIN.uniforms.a.value = T.main.texture; FIN.uniforms.b.value = s.texture; FIN.uniforms.k.value = 1 / (i + 1); FIN.uniforms.asp.value = T.w / T.h; const ac = renderer.autoClear; renderer.autoClear = false; run(FIN, T.acc); renderer.autoClear = ac;
        OUT.uniforms.a.value = T.acc.texture; OUT.uniforms.n.value = 0; run(OUT, null); cam.projectionMatrix.copy(sP); cam.projectionMatrixInverse.copy(sI);
      },
      size: () => [T.w, T.h],
      // compile everything before the first frame, without freezing the page
      warm(scene, cam) { api.resize(); renderer.setRenderTarget(T.main); const p = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); return Promise.race([p, new Promise(r => setTimeout(r, 15000))]).catch(() => {}); }
    };
    return api;
  };

  /* ---------- reflections: a picture of the room for shiny surfaces, a real mirror image for mirrors ---------- */
  Look.probe = (renderer, scene, U, small) => {
    const rt = new THREE.WebGLCubeRenderTarget(small ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), cc = new THREE.CubeCamera(.05, 400, rt);
    return { off() { U.uPOn.value = 0; }, take(a, b, dome) { U.uPOn.value = 0; const p = U.uPP.value.copy(a).lerp(b, .5); p.y = a.y + 1.55; U.uPA.value.copy(a); U.uPB.value.copy(b); cc.position.copy(p); dome.position.copy(p); const z = U.uOut.value.z, k = U.uAOp.value.z; U.uOut.value.z = 1; U.uAOp.value.z = 0; U.uProbe.value = null; cc.update(renderer, scene); U.uProbe.value = rt.texture; U.uOut.value.z = z; U.uAOp.value.z = k; U.uPOn.value = 1; } };
  };
  Look.mirror = (renderer, scene, U) => {
    let rt = null; const vc = new THREE.PerspectiveCamera(), F = new THREE.Matrix4().makeScale(-1, 1, 1), M = new THREE.Matrix4(), pl = new THREE.Plane(), v = new THREE.Vector4(), q = new THREE.Vector4(); vc.matrixAutoUpdate = vc.matrixWorldAutoUpdate = false;
    return { off() { U.uMirX.value = -99; }, // mirrors hang on walls that run north-south: x = position, side = the way the glass faces
      take(cam, x, side, w, h) {
        if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = RT(w, h, { depthBuffer: true, samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
        M.set(-1, 0, 0, 2 * x, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); vc.matrixWorld.copy(M).multiply(cam.matrixWorld).multiply(F); vc.matrixWorldInverse.copy(vc.matrixWorld).invert(); vc.projectionMatrix.copy(cam.projectionMatrix);
        U.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
        // cut away everything behind the mirror
        pl.set(new THREE.Vector3(side, 0, 0), -side * (x + side * .004)).applyMatrix4(vc.matrixWorldInverse); v.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vc.projectionMatrix.elements;
        q.set((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
        U.uMirX.value = -99; U.uMir.value = null; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, vc); renderer.setRenderTarget(old); U.uMir.value = rt.texture; U.uMirX.value = x;
      } };
  };

  // Wall faces buried inside another wall: their edges used to show as dotted dark lines along joints
  Look.buried = (p, solids) => { const S = solids.filter(b => b.wall), P = p.pos, N = p.nor; return (i, j, k) => { const c = a => (P[i * 3 + a] + P[j * 3 + a] + P[k * 3 + a]) / 3; return [i, j, k].every(v => { const [x, y, z] = [0, 1, 2].map(a => P[v * 3 + a] * .97 + c(a) * .03 + N[i * 3 + a] * .012); return S.some(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1); }); }; };
  // Turn the grain along the length of each piece of timber, and start it at a different place on each
  Look.grain = p => { const uv = p.uv.slice(); p.grids.forEach(([a, b], n) => { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = a; i < b; i++) { u0 = Math.min(u0, uv[i * 2]); u1 = Math.max(u1, uv[i * 2]); v0 = Math.min(v0, uv[i * 2 + 1]); v1 = Math.max(v1, uv[i * 2 + 1]); } const turn = v1 - v0 > (u1 - u0) * 1.15, s = (n * .618) % 1 * 2.4, t = (n * .381) % 1 * 1.2; for (let i = a; i < b; i++) { const u = uv[i * 2], v = uv[i * 2 + 1]; uv[i * 2] = (turn ? v : u) + s; uv[i * 2 + 1] = (turn ? u : v) + t; } }); return uv; };
})(self);
