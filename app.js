// Viewer: draws the house, moves the sun, and lets you orbit outside or walk inside.
{
  const $ = id => document.getElementById(id), sub = $('sub'), canvas = $('view'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rad = Math.PI / 180;

  function start() {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch { sub.textContent = 'This browser cannot show 3D graphics. Try another browser, or turn on hardware acceleration.'; return; }
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .06, 400); cam.rotation.order = 'YXZ';
    const { K, rooms, surfaces, ceiling, UP, W, D } = House.build();

    /* ---------- materials ---------- */
    const U = { uSky: { value: new THREE.Color() }, uLamp: { value: new THREE.Color() }, uLift: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uCloud: { value: 1 } };
    const LOOK = { plaster: '#f3f1ec', white: '#f4f3f0', doorw: '#efede8', cab: '#e6e3dc', metal: '#50575b', frame: '#4a5054', dark: '#474d50', black: '#26292b', gate: '#666d71', fence: '#383e42', mesh: '#383e42', soffit: '#6b6660', steel: '#a9adae', card: '#b48c62', lemon: '#e0b23c', terr: '#a9603f', leaf: '#5d7f3e', leaf2: '#5c7748', brown: '#7a5140', cream: '#e2d9bf', trunk: '#6b5441', linen: '#e4dccd', curtain: '#e9e4da', sofa: '#8e9290', fabric: '#7d8487', fabric2: '#50697a', mirror: '#b9c6ca', carp: '#050506', cargl: '#07090a', chrome: '#b9bdc0', alloy: '#969a9d', tyre: '#17181a', grl: '#1d1f21', lampg: '#a3abb1', amber: '#d9701c', tail: '#8f1216', plate: '#eceeec', eu: '#1f4fa8', shade: '#efe2c8', pane: '#53626b', roof2: '#6d4a3d', rooftile: '#565655', lamp: '#fff6e6' };
    const TEX = { linen: 'fabric', curtain: 'fabric', sofa: 'fabric', fabric: 'fabric', fabric2: 'fabric', terr: 'fabric' }, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), texes = {}, mats = {};
    const skyGLSL = 'uniform vec3 uSun,uTop,uHor,uGlow;vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(h,.55));float s=max(dot(d,uSun),0.);return c+uGlow*(pow(s,6.)*.18+pow(s,60.)*.35);}';
    const glass = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: skyGLSL + 'varying vec3 vP,vN;void main(){vec3 v=normalize(vP-cameraPosition),n=normalize(vN);float c=abs(dot(v,n));vec3 r=reflect(v,n);float f=.07+.75*pow(1.-c,3.5);vec3 q=r.y>0.?skyCol(r):uHor*.35;gl_FragColor=vec4(q,f);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const material = m => {
      if (m === 'glass' || m === 'glass2') return glass;
      return mats[m] ??= (() => {
        const t = TEX[m] || m, map = texes[t] ??= makeTexture(t, aniso), x = new THREE.MeshLambertMaterial({ color: LOOK[m] || '#ffffff', map: map || null, shadowSide: THREE.DoubleSide });
        if (m === 'glass' || ['leaf', 'leaf2', 'mirror', 'tile', 'rug', 'pane', 'lamp'].includes(m)) x.side = THREE.DoubleSide;
        if (m === 'mesh') Object.assign(x, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
        x.onBeforeCompile = s => {
          s.uniforms.uSky = U.uSky; s.uniforms.uLamp = U.uLamp; s.uniforms.uLift = U.uLift;
          s.vertexShader = 'attribute vec2 bk;varying vec2 vBk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk=bk*bk*vec2(1.2,5.);');
          // Low daylight values are lifted, the way an eye adapts indoors
          s.fragmentShader = 'uniform vec3 uSky,uLamp;uniform float uLift;varying vec2 vBk;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nfloat sk=pow(max(vBk.x,0.),.62)+.012;sk=mix(sk,.22+.78*pow(max(vBk.x,0.),.4),uLift);float gy=dot(uSky,vec3(.3,.5,.2));vec3 sc=mix(gy*vec3(1.06,1.,.92),uSky,smoothstep(.25,.75,sk));reflectedLight.indirectDiffuse+=diffuseColor.rgb*(sk*sc+vBk.y*uLamp);');
        };
        if (m === 'rooftile') { // glazed tiles pick up the sky
          const lit = x.onBeforeCompile; x.customProgramCacheKey = () => 'rooftile';
          x.onBeforeCompile = s => { lit(s); for (const k of ['uSun', 'uTop', 'uHor', 'uGlow']) s.uniforms[k] = U[k]; s.fragmentShader = skyGLSL + s.fragmentShader.replace('reflectedLight.indirectDiffuse+=', 'vec3 wr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float fr=.035+.55*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.5);totalEmissiveRadiance+=(wr.y>0.?skyCol(normalize(wr)):uHor*.2)*fr*vBk.x*.7;reflectedLight.indirectDiffuse+='); };
        }
        const gloss = { carp: .018, cargl: .03, chrome: .5, alloy: .1, lampg: .12, amber: .06, tail: .06 }[m];
        if (gloss) { // lacquer, glass and metal of the car mirror a plain garage: pale ceiling with a light strip, walls, floor
          const lit = x.onBeforeCompile; x.customProgramCacheKey = () => 'gloss' + gloss;
          x.onBeforeCompile = s => { lit(s); s.fragmentShader = s.fragmentShader.replace('reflectedLight.indirectDiffuse+=', `vec3 wr=normalize(inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix));float fr=${gloss.toFixed(3)}+(1.-${gloss.toFixed(3)})*.6*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);float en=mix(.16,.42,smoothstep(-.12,.02,wr.y));en=mix(en,.5,smoothstep(.42,.55,wr.y))+1.4*smoothstep(.80,.86,wr.y)*smoothstep(.30,.22,abs(wr.x));totalEmissiveRadiance+=en*fr*(sk*sc+vBk.y*uLamp);reflectedLight.indirectDiffuse+=`); };
        }
        return x;
      })();
    };

    /* ---------- geometry ---------- */
    const layers = {}; for (const k of ['g', 'u', 'r', 'gf', 'uf', 's']) scene.add(layers[k] = new THREE.Group());
    const doors = K.dyn.map(d => { const g = new THREE.Group(), p = d.kind === 'gate' ? [0, d.pivot[0], d.pivot[1]] : d.pivot ? [d.pivot[0], 0, d.pivot[1]] : [0, 0, 0]; g.position.set(...p); layers[d.layer].add(g); return { ...d, g, p, t: 0, want: 0, near: false }; });
    const parts = [...K.parts.values()], total = parts.reduce((s, p) => s + p.pos.length / 3, 0);
    let light = null; if (self.BAKE && BAKE.n === total) { const s = atob(BAKE.data); light = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) light[i] = s.charCodeAt(i); }
    let off = 0; const statics = [];
    for (const p of parts) {
      const n = p.pos.length / 3, g = new THREE.BufferGeometry(), d = doors.find(d => d.id === p.group), pos = new Float32Array(p.pos);
      if (d) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] -= d.p[k];
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2));
      g.setAttribute('bk', new THREE.BufferAttribute(light ? light.slice(off * 2, (off + n) * 2) : new Uint8Array(n * 2).fill(120), 2, true)); 
      let idx = p.idx; if (light && !d) { idx = []; const B = off * 2, dead = v => !light[B + v * 2] && p.nor[v * 3 + 1] < .5; for (let i = 0; i < p.idx.length; i += 3) if (!(dead(p.idx[i]) && dead(p.idx[i + 1]) && dead(p.idx[i + 2]))) idx.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
      g.setIndex(idx); off += n;
      const m = new THREE.Mesh(g, material(p.mat)), clear = p.mat.startsWith('glass'); m.castShadow = !clear && !['grass', 'road', 'lamp', 'mesh'].includes(p.mat); m.receiveShadow = !clear; if (clear) m.renderOrder = 2;
      (d ? d.g : layers[p.group]).add(m); if (!d && !clear) statics.push(m);
    }

    /* ---------- sky and sun ---------- */
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: skyGLSL + 'uniform float uCloud;varying vec3 vD;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);float s=dot(d,uSun);c+=uGlow*6.*smoothstep(.99985,.99995,s);if(d.y>.02){vec2 p=d.xz/(d.y+.12)*1.3;float f=n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3)*.15+n(p*9.)*.08;float k=smoothstep(.52,.80,f)*smoothstep(.02,.22,d.y)*.7;c=mix(c,(uHor*1.15+uGlow*.12),k*uCloud);}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    dome.renderOrder = -1; scene.add(dome);
    const sun = new THREE.DirectionalLight('#fff', 1), SC = new THREE.Vector3(7.5, 1.5, 8.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .02; sun.target.position.copy(SC); scene.add(sun, sun.target);
    // Declination, equation of time (min), clock offset from UTC. Site: 53.0° N, 23.1° E; the house is turned 12° clockwise from north.
    const SEASON = { jun: [23.44, -1.8, 2], mar: [0, -7.4, 1], dec: [-23.44, 1.8, 1] };
    const S = { season: 'jun', time: 15.5, lamps: false, autoLamps: true, furn: true, cut: 'all', mode: 'orbit' };
    let elev = 40; const col = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    function setSun() {
      const [dec, eot, tz] = SEASON[S.season], ha = ((S.time - tz + 23.1 / 15 + eot / 60) - 12) * 15 * rad, la = 53 * rad, de = dec * rad;
      const e = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha)), az = Math.atan2(-Math.cos(de) * Math.sin(ha), Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(ha)) - 12 * rad; elev = e / rad;
      const v = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)); U.uSun.value.copy(v); const low = Math.max(v.y, .03); sun.position.set(v.x, low, v.z).normalize().multiplyScalar(45).add(SC);
      const day = smooth(-13, 14, elev), warm = 1 - smooth(2, 26, elev), up = smooth(-.8, 7, elev);
      sun.color.copy(col('#fff1df', '#ff9a4d', warm)); sun.intensity = 11.5 * up * mix(1, .6, warm); sun.visible = up > 0;
      U.uSky.value.copy(col('#dfeaf7', '#f2cdb4', warm * .45)).multiplyScalar(mix(.05, 1.5, day * day)); if (day < .5) U.uSky.value.lerp(new THREE.Color(.035, .055, .11), 1 - day * 2);
      U.uTop.value.copy(col('#0e1c3c', '#3f7fc4', day)).multiplyScalar(mix(.22, 1.9, day)); U.uHor.value.copy(col('#1d2740', '#cfe0ea', day)).lerp(new THREE.Color('#f0a878'), warm * smooth(-8, 0, elev) * .6).multiplyScalar(mix(.34, 2.2, day)); U.uGlow.value.copy(sun.color).multiplyScalar(mix(0, 3.2, smooth(-5, 5, elev))); U.uCloud.value = day;
      if (S.autoLamps) S.lamps = elev < 3; setLamps(); const h = Math.floor(S.time), m = Math.round((S.time - h) * 60); $('clock').value = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); shadows(); wake();
    }
    function setLamps() { U.uLamp.value.set(S.lamps ? '#ffcf9a' : '#000').multiplyScalar(.62); const l = material('lamp'); l.emissive.set(S.lamps ? '#ffdcae' : '#000'); l.emissiveIntensity = 3; const s = material('shade'); s.emissive.set(S.lamps ? '#ffb871' : '#000'); s.emissiveIntensity = .9; const p = material('pane'); p.emissive.set(S.lamps && elev < 3 ? '#8a5a2c' : '#000'); $('lamps').setAttribute('aria-pressed', S.lamps); wake(); }
    const shadows = () => { renderer.shadowMap.needsUpdate = true; };

    /* ---------- walking ---------- */
    const me = { x: 7.93, z: 1.6, y: 0, yaw: 172, pitch: -4, eye: 1.65 }, orb = { yaw: -148, pitch: 12, r: 29, x: 6.2, y: 2.6, z: 6 };
    const live = b => S.furn || (b.group !== 'gf' && b.group !== 'uf'), BR = .21;
    const floorAt = (x, z, y) => { let b = -9; for (const s of surfaces(x, z)) if (s <= y + .42 && s > b) b = s; return b; };
    function step(dx, dz) {
      let x = me.x + dx, z = me.z + dz;
      for (let it = 0; it < 4; it++) for (const b of K.solids) {
        if (b.y1 < me.y + .36 || b.y0 > me.y + 1.72 || !live(b)) continue;
        const px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), ex = x - px, ez = z - pz, d2 = ex * ex + ez * ez; if (d2 >= BR * BR) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); x = px + ex / d * BR; z = pz + ez / d * BR; }
        else { const o = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], i = o.indexOf(Math.min(...o)); if (i === 0) x = b.x0 - BR; else if (i === 1) x = b.x1 + BR; else if (i === 2) z = b.z0 - BR; else z = b.z1 + BR; }
      }
      if (Math.hypot(x - me.x, z - me.z) > Math.hypot(dx, dz) * 3 + .03) return false;
      const f = floorAt(x, z, me.y); if (f < me.y - .6 || ceiling(x, z, f) - f < 1.2 || x < -60 || x > 70 || z < -45 || z > 70) return false;
      me.x = x; me.z = z; me.fy = f; return true;
    }
    const blocked = (x, z, y) => K.solids.some(b => live(b) && b.y1 > y + .36 && b.y0 < y + 1.7 && x > b.x0 - BR && x < b.x1 + BR && z > b.z0 - BR && z < b.z1 + BR);
    const roomAt = (x, z, y) => { const f = y > 2.6 ? 1 : 0; return rooms.find(r => r.floor === f && x > r.rect[0] && x < r.rect[2] && z > r.rect[1] && z < r.rect[3]); };
    const outside = (x, z, y) => x < .2 || x > W - .2 || z < .2 || z > D - .2 || (y < 2.6 && z < .9 && x > 5.19 && x < 8.81);

    /* ---------- render loop, only while something moves ---------- */
    let until = 0, last = 0, running = false, expo = .3, room = null, target = null, fly = null; const keys = new Set(), joy = { x: 0, y: 0 };
    const wake = (ms = 700) => { until = Math.max(until, performance.now() + ms); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    function exposure() {
      const out = mix(1.5, .29, smooth(-6, 9, elev)); if (S.mode === 'orbit' && !fly) return out;
      const c = cam.position, r = roomAt(c.x, c.z, c.y - 1.6) || (outside(c.x, c.z, c.y - 1.6) ? null : room); if (!r || !self.BAKE) return out;
      const [s, l] = BAKE.rooms[r.id], E = Math.pow(s, .62) * U.uSky.value.g * 1.35 + (S.lamps ? l * .8 : 0); return clamp(1.15 / (E + .06), .34, 6);
    }
    // drop resolution on devices that cannot keep up
    let slow = 0, scale = 1; function pace(s) { if (s > .5) return; slow = clamp(slow + (s > .036 ? 1 : -1), 0, 40); if (slow === 40 && scale > .5) { slow = 0; scale -= .25; fit(); } }
    function frame(now) {
      const raw = (now - last) / 1000, dt = Math.min(fly ? .2 : .05, raw); last = now; pace(raw); let busy = now < until;
      if (S.mode === 'walk' && !fly) {
        const k = (...n) => n.some(x => keys.has(x)) ? 1 : 0; let f = k('w', 'arrowup') - k('s', 'arrowdown') - joy.y, s = k('d') - k('a') + joy.x; const t = k('arrowright', 'e') - k('arrowleft', 'q'); if (t) { me.yaw += t * 95 * dt; busy = true; }
        let v = (keys.has('shift') ? 3.6 : 2.0) * dt;
        if (f || s) target = null; else if (target) { const dx = target.x - me.x, dz = target.z - me.z, d = Math.hypot(dx, dz); if (d < .08 || target.stuck > .4) target = null; else { const ox = me.x, oz = me.z; v = Math.min(v * 1.25, d); step(dx / d * v, dz / d * v); if (Math.hypot(me.x - ox, me.z - oz) < v * .25) target.stuck += dt; busy = true; } }
        if (f || s) { const l = Math.max(1, Math.hypot(f, s)), a = me.yaw * rad, sx = Math.sin(a), cz = -Math.cos(a), dx = (sx * f - cz * s) / l * v, dz = (cz * f + sx * s) / l * v; step(dx, dz) || step(dx, 0) || step(0, dz); busy = true; }
        const gy = me.fy ?? me.y; if (Math.abs(gy - me.y) > .001) { me.y += clamp(gy - me.y, -3.2 * dt, 3.2 * dt); busy = true; }
        const e = Math.min(1.65, ceiling(me.x, me.z, me.y) - me.y - .12); me.eye += (e - me.eye) * Math.min(1, dt * 14); place();
      } else if (fly) { fly.t = Math.min(1, fly.t + dt / fly.len); const q = fly.t, u = q * q * (3 - 2 * q); cam.position.copy(fly.path.getPointAt(u)); cam.lookAt(fly.look.getPointAt(u)); busy = true; if (q >= 1) { fly = null; place(); arrived(); } }
      // doors open as you come near
      let moving = false;
      for (const d of doors) {
        const c = cam.position, fy = c.y - 1.6, dist = Math.hypot(c.x - d.at[0], c.z - d.at[1]), same = Math.abs(fy - d.y) < 1; if (S.mode !== 'walk' && !fly) d.want = 0; else if (same && dist < (fly ? 4.2 : d.kind === 'gate' ? 2.5 : 1.45) && (!fly || d.name === 'Front door')) d.want = 1; else if (!same || dist > (d.kind === 'gate' ? 5 : 2.9)) d.want = 0;
        if (d.t !== d.want) { d.t = clamp(d.t + Math.sign(d.want - d.t) * dt / (d.kind === 'gate' ? 2 : .75), 0, 1); const e = d.t * d.t * (3 - 2 * d.t); if (d.kind === 'swing') d.g.rotation.y = d.turn * rad * e; else if (d.kind === 'gate') { d.g.rotation.x = Math.PI / 2 * e; d.g.position.z = d.p[2] + 2.405 * Math.sin(Math.PI / 2 * e); } else d.g.position[d.ax] = d.p[d.ax === 'x' ? 0 : 2] + d.move * e; moving = true; }
      }
      if (moving) { shadows(); busy = true; }
      const ex = exposure(), dx = ex - expo; if (Math.abs(dx) > .002) { expo += dx * (still ? 1 : Math.min(1, dt * 3.2)); busy = true; } renderer.toneMappingExposure = expo;
      dome.position.copy(cam.position); renderer.render(scene, cam); tell();
      if (busy) requestAnimationFrame(frame); else running = false;
    }
    function place() {
      if (S.mode === 'walk') { cam.position.set(me.x, me.y + me.eye, me.z); cam.rotation.set(me.pitch * rad, -me.yaw * rad, 0); }
      else { const a = orb.yaw * rad, p = orb.pitch * rad; cam.position.set(orb.x + Math.sin(a) * Math.cos(p) * orb.r, Math.max(.25, orb.y + Math.sin(p) * orb.r), orb.z - Math.cos(a) * Math.cos(p) * orb.r); cam.lookAt(orb.x, orb.y, orb.z); }
    }
    function fit() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2) * scale); renderer.setSize(w, h, false); cam.aspect = w / h; const wide = S.mode === 'walk' ? 84 : 46; cam.fov = clamp(2 * Math.atan(Math.tan(wide / 2 * rad) / cam.aspect) / rad, S.mode === 'walk' ? 56 : 30, S.mode === 'walk' ? 82 : 72); if (S.mode === 'orbit' && w > 1100) cam.setViewOffset(w, h, 130, -6, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); wake(); }

    /* ---------- mode, layers ---------- */
    const press = (box, k, v) => document.querySelectorAll('#' + box + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
    function show() { const w = S.mode === 'walk' || fly, c = w ? 'all' : S.cut; layers.r.visible = c === 'all'; layers.u.visible = c !== 'low'; layers.uf.visible = S.furn && c !== 'low'; layers.gf.visible = S.furn; U.uLift.value = c === 'all' ? 0 : 1; press('cut', 'c', S.cut); $('cut').hidden = !!w; $('furn').setAttribute('aria-pressed', S.furn); $('go').textContent = w ? 'Back outside' : 'Go inside'; document.body.classList.toggle('walk', S.mode === 'walk'); shadows(); wake(); }
    const HELP = coarse ? 'Drag to look around. Move with the joystick, or tap the floor to walk there.' : 'Drag to look around. Walk with W A S D or the arrow keys, or click the floor to go there.';
    let tipT; function tip(t, ms = 8000) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => $('tip').hidden = true, ms); }
    let told = 0; const arrived = () => { if (!told++) tip(HELP); };
    function cutTo(f) { if (still) { f(); return; } $('fade').style.opacity = 1; setTimeout(() => { f(); $('fade').style.opacity = 0; }, 170); }
    function goRoom(r) { cutTo(() => { fly = null; target = null; S.mode = 'walk'; [me.x, me.z, me.yaw] = r.go; me.y = me.fy = r.floor ? UP : 0; me.pitch = -6; me.eye = Math.min(1.65, ceiling(me.x, me.z, me.y) - me.y - .12); show(); fit(); place(); expo = exposure(); arrived(); }); document.body.classList.remove('open'); $('toggle').setAttribute('aria-expanded', false); }
    function goIn() {
      const p0 = cam.position.clone(), l0 = new THREE.Vector3(orb.x, orb.y, orb.z); S.mode = 'walk'; Object.assign(me, { x: 7.93, z: 1.75, y: 0, fy: 0, yaw: 180, pitch: 0, eye: 1.65 }); target = null; if (still) { show(); fit(); place(); expo = exposure(); arrived(); return; }
      let a = Math.atan2(p0.x - 7, -(p0.z - 4.8)); const r0 = Math.hypot(p0.x - 7, p0.z - 4.8), pts = [p0], ls = [l0], n = Math.max(1, Math.round(Math.abs(a) / .5)); for (let i = 1; i < n; i++) { const t = i / n, b = a * (1 - t), r = Math.max(13.5, mix(r0, 13.5, Math.min(1, t * 1.6))); pts.push(new THREE.Vector3(7 + Math.sin(b) * r, mix(p0.y, 2.2, smooth(0, 1, t)), 4.8 - Math.cos(b) * r)); ls.push(new THREE.Vector3(7.2, 2, 3.5)); }
      pts.push(new THREE.Vector3(7.93, 1.7, -4.2), new THREE.Vector3(7.93, 1.65, -1), new THREE.Vector3(7.93, 1.65, 1.75)); ls.push(new THREE.Vector3(7.93, 1.6, 1), new THREE.Vector3(7.93, 1.62, 4), new THREE.Vector3(7.93, 1.65, 7)); fly = { t: 0, len: 3.2 + n * .45, path: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), look: new THREE.CatmullRomCurve3(ls, false, 'centripetal') }; show(); fit();
    }
    function goOut() { cutTo(() => { S.mode = 'orbit'; fly = null; target = null; room = null; show(); fit(); place(); expo = exposure(); }); $('tip').hidden = true; }

    /* ---------- plan and room list ---------- */
    let floor = 0; const map = $('map'), NS = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; }; let dot;
    function drawPlan() {
      map.replaceChildren(); el('rect', { x: 0, y: 0, width: W, height: D, fill: 'var(--bg)' }, map);
      for (const r of rooms) if (r.floor === floor) { const e = el('rect', { x: r.rect[0], y: r.rect[1], width: r.rect[2] - r.rect[0], height: r.rect[3] - r.rect[1], fill: 'var(--hit)', 'data-r': r.id, style: 'cursor:pointer' }, map); e.onclick = () => goRoom(r); }
      const y = floor * UP + 1.05; for (const b of K.solids) if (b.y0 < y && b.y1 > y && b.x0 >= -.1 && b.x1 <= 14.1 && b.z0 >= -.1 && b.z1 <= 9.65 && b.group !== 'gf' && b.group !== 'uf' && b.group !== 's') el('rect', { x: b.x0, y: b.z0, width: b.x1 - b.x0, height: b.z1 - b.z0, fill: b.wall || b.x1 - b.x0 > .25 && b.z1 - b.z0 > .25 ? 'var(--wall)' : 'var(--soft)', 'pointer-events': 'none' }, map);
      if (!floor) el('path', { d: 'M5.98 5.24H9V6.21H5.98ZM6.5 5.24V6.21M7.02 5.24V6.21M7.54 5.24V6.21', fill: 'none', stroke: 'var(--soft)', 'stroke-width': .06, 'pointer-events': 'none' }, map); else el('path', { d: 'M5.98 5.24H7.54V4.22H9V6.21H5.98ZM6.5 5.24V6.21M7.02 5.24V6.21M7.8 5.24V6.21M7.8 5.24V4.22M7.8 5.24L9 6.21M7.8 5.24H9M7.8 5.24L9 4.22', fill: 'none', stroke: 'var(--soft)', 'stroke-width': .06, 'pointer-events': 'none' }, map);
      dot = el('path', { d: 'M0-.62L.42.42L0 .2L-.42.42Z', fill: 'var(--oak)', stroke: 'var(--bg)', 'stroke-width': .08, 'pointer-events': 'none' }, map);
      $('list').replaceChildren(...rooms.filter(r => r.floor === floor).map(r => { const b = document.createElement('button'), s = document.createElement('span'); b.textContent = r.name; s.textContent = r.area + ' m²'; b.append(s); b.dataset.r = r.id; b.onclick = () => goRoom(r); return b; })); press('floors', 'f', floor); mark();
    }
    function mark() { document.querySelectorAll('#list button').forEach(b => b.setAttribute('aria-current', !!room && b.dataset.r === room.id)); map.querySelectorAll('[data-r]').forEach(e => e.setAttribute('fill', room && e.dataset.r === room.id ? 'color-mix(in srgb,var(--oak) 45%,var(--bg))' : 'var(--hit)')); }
    let lastText = '';
    function tell() {
      const w = S.mode === 'walk' && !fly; if (dot) { dot.style.display = w && (me.y > 2.6 ? 1 : 0) === floor ? '' : 'none'; if (w) dot.setAttribute('transform', `translate(${me.x.toFixed(2)} ${me.z.toFixed(2)}) rotate(${me.yaw.toFixed(1)})`); }
      const r = w ? roomAt(me.x, me.z, me.y) : null, f = me.y > 1.6 ? 1 : 0; if (w && r !== room) { if (r && r.floor !== floor) { floor = r.floor; room = r; drawPlan(); } room = r || null; mark(); }
      let a, b; if (!w) { a = 'House walkthrough'; b = fly ? 'Coming in through the front door' : '187.4 m² usable area, 17 rooms, two floors'; } else if (r) { a = r.name; b = `${r.pl}, ${r.area} m²`; } else { const st = me.x > 5.9 && me.x < 9.1 && me.z > 4.2 && me.z < 6.3; a = st ? 'Stairs' : me.y > 2.6 ? 'Balcony' : outside(me.x, me.z, me.y) ? (me.z > 9.4 && me.z < 13.6 && me.x < 9.4 ? 'Terrace' : 'Garden') : 'Doorway'; b = st ? '17 steps of 18.7 cm' : a === 'Balcony' ? 'Off bedrooms 1.5 and 1.6' : a === 'Terrace' ? 'Under the oak pergola' : a === 'Doorway' ? '' : 'Outside the house'; if (a === 'Doorway') return; }
      if (a + b !== lastText) { lastText = a + b; $('where').textContent = a; sub.textContent = b; }
    }

    /* ---------- input ---------- */
    const ptr = new Map(); let moved = 0, pinch = 0; const ray = new THREE.Raycaster();
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; document.body.classList.remove('open'); });
    canvas.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId); if (!p || fly) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (S.mode === 'walk') { const k = cam.fov / innerHeight * 1.5; me.yaw -= dx * k; me.pitch = clamp(me.pitch + dy * k, -80, 80); }
      else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.r = clamp(orb.r * pinch / d, 7, 60); pinch = d; pan(dx / 2, dy / 2); }
      else if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { orb.yaw += dx * .28; orb.pitch = clamp(orb.pitch + dy * .22, 1, 88); }
      place(); wake();
    });
    const pan = (dx, dy) => { const k = orb.r / innerHeight, a = orb.yaw * rad; orb.x = clamp(orb.x + dx * k * Math.cos(a) * 1 + Math.sin(a) * -dy * k, -8, 22); orb.z = clamp(orb.z + dx * k * Math.sin(a) + Math.cos(a) * dy * k, -10, 22); };
    const up = e => { const one = ptr.size === 1; ptr.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && one && moved < 7 && S.mode === 'walk' && !fly && e.button === 0) tap(e); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    function tap(e) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const vis = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, h = ray.intersectObjects(statics.filter(vis), false).find(h => h.distance > .1); if (!h) return; const b = h.point; if (h.face.normal.y < .5) { const d = h.distance - .7; if (d < .3) return; b.copy(ray.ray.origin).addScaledVector(ray.ray.direction, d); } target = { x: b.x, z: b.z, stuck: 0 }; wake(); }
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (fly) return; if (S.mode === 'walk') { const v = clamp(-e.deltaY * .004, -.4, .4), a = me.yaw * rad; for (let i = 0; i < 4; i++) step(Math.sin(a) * v / 4, -Math.cos(a) * v / 4); target = null; } else orb.r = clamp(orb.r * Math.exp(e.deltaY * .001), 7, 60); place(); wake(); }, { passive: false });
    const WALK = ['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
    addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return; if (k === 'shift') keys.add(k); if (!WALK.includes(k)) return; e.preventDefault(); if (S.mode === 'walk') { keys.add(k); wake(); } else { if (k === 'arrowleft' || k === 'a') orb.yaw += 5; if (k === 'arrowright' || k === 'd') orb.yaw -= 5; if (k === 'arrowup') orb.pitch = clamp(orb.pitch + 4, 1, 88); if (k === 'arrowdown') orb.pitch = clamp(orb.pitch - 4, 1, 88); if (k === 'w') orb.r = clamp(orb.r * .92, 7, 60); if (k === 's') orb.r = clamp(orb.r * 1.08, 7, 60); place(); wake(); } });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
    const st = $('stick'), nub = st.firstElementChild, jm = e => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 42, y = (e.clientY - b.top - b.height / 2) / 42; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; nub.style.transform = `translate(${x * 32}px,${y * 32}px)`; wake(); }; st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); jm(e); }); st.addEventListener('pointermove', e => { if (st.hasPointerCapture(e.pointerId)) jm(e); }); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { joy.x = joy.y = 0; nub.style.transform = ''; });
    $('go').onclick = () => { if (S.mode === 'walk') goOut(); else goIn(); canvas.focus({ preventScroll: true }); };
    $('cut').onclick = e => { const c = e.target.dataset.c; if (!c) return; S.cut = c; if (c !== 'all' && orb.pitch < 40) { orb.pitch = 56; orb.r = 27; place(); } show(); };
    $('season').onclick = e => { const s = e.target.dataset.s; if (!s) return; S.season = s; press('season', 's', s); S.autoLamps = true; setSun(); };
    $('time').oninput = e => { S.time = +e.target.value; S.autoLamps = true; setSun(); };
    $('lamps').onclick = () => { S.lamps = !S.lamps; S.autoLamps = false; setLamps(); }; $('furn').onclick = () => { S.furn = !S.furn; show(); };
    $('floors').onclick = e => { const f = e.target.dataset.f; if (f) { floor = +f; drawPlan(); wake(); } }; $('more').onclick = () => { const on = $('dock').classList.toggle('all'); $('more').setAttribute('aria-expanded', on); document.body.classList.toggle('more', on); }; $('toggle').onclick = () => { $('tip').hidden = true; $('toggle').setAttribute('aria-expanded', document.body.classList.toggle('open')); };
    addEventListener('resize', fit);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); sub.textContent = 'The 3D view was interrupted. Reload the page to continue.'; });

    /* ---------- start, or pick up where a refreshed page left off ---------- */
    const hot = self.claude?.hot, boot = d => { if (d && d.me) { Object.assign(S, d.S); Object.assign(me, d.me); Object.assign(orb, d.orb); told = 1; press('season', 's', S.season); $('time').value = S.time; } drawPlan(); setSun(); show(); fit(); place(); expo = exposure(); const r = rooms.find(r => '#' + r.id === location.hash); if (r) goRoom(r); wake(); };
    hot?.snapshot?.(() => ({ S: { ...S }, me: { ...me }, orb: { ...orb } })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
    self.walkthrough = { S, me, orb, step, rooms, doors, K, goRoom, goOut, goIn, blocked, floorAt, setSun, show, place, wake, info: () => renderer.info.render, busy: () => running, flying: () => !!fly };
  }
  if (self.THREE) requestAnimationFrame(() => setTimeout(start)); else sub.textContent = 'The 3D library did not load. Check the connection and reload the page.';
}
