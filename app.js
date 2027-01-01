// Viewer: draws the house, moves the sun, and lets you orbit outside or walk inside.
{
  const $ = id => document.getElementById(id), sub = $('sub'), canvas = $('view'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, rad = Math.PI / 180;

  function start() {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
    catch { sub.textContent = 'This browser cannot show 3D graphics. Try another browser, or turn on hardware acceleration.'; return; }
    if (!renderer.capabilities.isWebGL2) { sub.textContent = 'This browser is too old to show this 3D view. Update it, or try another one.'; return; }
    // tone, edges and shadow softness are handled in render.js
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false; Look.softShadows(coarse ? 7 : 16);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .06, 400); cam.rotation.order = 'YXZ';
    const { K, rooms, surfaces: ground, ceiling: flat, UP, W, D } = Layout.apply(Plinth.apply(Doors.apply(Bath.apply(Raise.apply(House.build()))))); rooms.push(Attic.room); Stairs.tidy(K.solids); Birches.tidy(K.solids);
    const BASE = [0, UP, Attic.Y], level = y => y > 5.4 ? 2 : y > 2.6 ? 1 : 0;

    /* ---------- materials ---------- */
    const U = Look.uniforms();
    const LOOK = { blind: '#5b6367', drip: '#121314', plinth: '#c9cdcf', white: '#f4f3f0', doorw: '#efede8', cab: '#e6e3dc', metal: '#50575b', frame: '#4a5054', dark: '#474d50', black: '#26292b', gate: '#666d71', fence: '#383e42', mesh: '#383e42', soffit: '#6b6660', card: '#b48c62', lemon: '#e0b23c', terr: '#a9603f', leaf: '#55783a', leaf2: '#46603a', brown: '#7a5140', cream: '#e2d9bf', linen: '#e4dccd', curtain: '#e9e4da', sofa: '#8e9290', fabric: '#7d8487', fabric2: '#50697a', mirror: '#dfe6e8', red: '#a81c1c', shade: '#efe2c8', pane: '#53626b', roof2: '#6d4a3d', lamp: '#fff6e6' };
    // the Audi in the garage (car.js): colour, roughness, metalness
    const CAR = { carp: ['#07080a', .10, 0], cargl: ['#07090a', .05, 0], chrome: ['#b9bdc0', .22, .9], alloy: ['#a9adb0', .30, .75], tyre: ['#17181a', .85, 0], grl: ['#1d1f21', .5, 0], lampg: ['#a3abb1', .08, .3], amber: ['#d9701c', .2, 0], tail: ['#8f1216', .15, 0], plate: ['#eceeec', .5, 0], eu: ['#1f4fa8', .5, 0] };
    const TEX = { wood: 'herring', drip: 'metal', plinth: 'stone', linen: 'fabric', curtain: 'fabric', sofa: 'fabric', fabric: 'fabric', fabric2: 'fabric', terr: 'fabric' }, texture = makeTextures(renderer, coarse), mats = {}, glass = Look.glass(U);
    const material = m => m === 'glass' || m === 'glass2' ? glass : mats[m] ??= CAR[m] ? Look.surface('car', U, {}, { color: CAR[m][0], roughness: CAR[m][1], metalness: CAR[m][2], side: THREE.DoubleSide }) : Look.surface(m, U, texture(TEX[m] || m), { color: LOOK[m] || '#ffffff',
      ...(['leaf', 'leaf2', 'mirror', 'tile', 'rug', 'pane', 'lamp', 'mesh'].includes(m) && { side: THREE.DoubleSide }), ...(m === 'mesh' && { transparent: true, depthWrite: false }) });
    const dress = (m, V, tint) => Look.surface(m, V, texture(TEX[m] || m), { color: tint || LOOK[m] || '#ffffff' });
    const sprays = tint => Look.surface('leaf', U, texture('leaves'), { color: tint, side: THREE.DoubleSide, vertexColors: true, alphaTest: .42 }, { key: 'spray', round: true, light: Look.leafLight });

    /* ---------- geometry ---------- */
    const layers = {}; for (const k of ['g', 'u', 'r', 'gf', 'uf', 's']) scene.add(layers[k] = new THREE.Group());
    const doors = K.dyn.map(d => { const g = new THREE.Group(), p = d.kind === 'gate' ? [0, d.pivot[0], d.pivot[1]] : d.pivot ? [d.pivot[0], 0, d.pivot[1]] : [0, 0, 0]; g.position.set(...p); layers[d.layer].add(g); return { ...d, g, p, t: 0, want: 0, near: false }; });
    const shut = doors.find(d => Math.abs(d.at[0] - 7.46) < .02 && Math.abs(d.at[1] - 2.4) < .02); shut.g.visible = false; // the door that is not there: laundry to bathroom
    const parts = [...K.parts.values()], total = parts.reduce((s, p) => s + p.pos.length / 3, 0);
    let light = null; if (self.BAKE && BAKE.n === total) { const s = atob(BAKE.data); light = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) light[i] = s.charCodeAt(i); }
    Layout.relight(parts, light);
    // The grey cladding beside the entrance door (drawn in house.js) is not shown. The white wall behind it was baked in its shade, so it takes over the light that fell on the cladding.
    const EAST = W, clad = (P, i) => P[i * 3] > EAST - .001 && P[i * 3] < EAST + .021 && P[i * 3 + 1] > -.03 && P[i * 3 + 1] < 2.15 && P[i * 3 + 2] > 5.41 && P[i * 3 + 2] < 8.55;
    if (light) { let o = 0, from = [], to = []; for (const p of parts) { const n = p.pos.length / 3; if (p.group === 'g' && (p.mat === 'concrete' || p.mat === 'render')) for (let i = 0; i < n; i++) if (p.nor[i * 3] > .9 && clad(p.pos, i)) (p.mat === 'concrete' ? from : to).push([p.pos[i * 3 + 1], p.pos[i * 3 + 2], o + i]); o += n; }
      for (const [y, z, i] of to) { let s = 0, a = 0, b = 0; for (const [v, w, j] of from) { const k = 1 / ((v - y) ** 2 + (w - z) ** 2 + 1e-4) ** 2; s += k; a += k * light[j * 2]; b += k * light[j * 2 + 1]; } if (s) { light[i * 2] = Math.max(light[i * 2], a / s); light[i * 2 + 1] = Math.max(light[i * 2 + 1], b / s); } } }
    const filled = Bath.relight(parts, light);
    // light for added parts, borrowed from the baked points [x, z, daylight, lamps] around them
    const soak = (p, near) => { const n = p.pos.length / 3, b = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { let s = 1e-9, d = 120e-9, l = 0; for (const [x, z, u, v] of near) { const k = 1 / ((x - p.pos[i * 3]) ** 2 + (z - p.pos[i * 3 + 2]) ** 2 + .01) ** 2; s += k; d += k * u; l += k * v; } b[i * 2] = d / s; b[i * 2 + 1] = l / s; } return new THREE.BufferAttribute(b, 2, true); };
    const patch = [99, -99, 99, -99], aloft = [];
    let off = 0; const statics = [];
    { const side = doors.find(d => d.name === 'Boiler room door').id; for (const p of parts) if (p.group === side && p.mat === 'frame') p.mat = 'goldv'; const pan = doors.find(d => d.name === 'Pantry').id; for (const p of parts) if (p.group === pan && p.mat === 'doorw') p.mat = 'cab'; } // the side door has the wood finish of the front door
    for (const p of parts) {
      const n = p.pos.length / 3, g = new THREE.BufferGeometry(), d = doors.find(d => d.id === p.group), pos = new Float32Array(p.pos);
      if (d) for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] -= d.p[k];
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(['oak', 'pergola', 'goldoak'].includes(p.mat) ? Look.grain(p) : p.uv), 2));
      if (p.mat === 'tile' && 'gfuf'.includes(p.group)) for (let i = 0, a = g.attributes.uv; i < n; i++) if (p.nor[i * 3 + 1] > .9 && Math.abs((p.pos[i * 3 + 1] % UP) - .992) < .002) a.setXY(i, .3, .3); // water in the basins: no tile joints
      g.setAttribute('bk', new THREE.BufferAttribute(light ? light.slice(off * 2, (off + n) * 2) : new Uint8Array(n * 2).fill(120), 2, true)); 
      let idx = p.idx; if (light && !d) { idx = []; const B = off * 2, dead = v => !light[B + v * 2] && p.nor[v * 3 + 1] < .5; for (let i = 0; i < p.idx.length; i += 3) if (!(dead(p.idx[i]) && dead(p.idx[i + 1]) && dead(p.idx[i + 2]))) idx.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
      if (!d && 'gu'.includes(p.group) && ['plaster', 'render', 'concrete'].includes(p.mat)) { const hid = Look.buried(p, K.solids), keep = []; for (let i = 0; i < idx.length; i += 3) if (!hid(idx[i], idx[i + 1], idx[i + 2])) keep.push(idx[i], idx[i + 1], idx[i + 2]); idx = keep; }
      if (p.group === 'g' && p.mat === 'concrete') { const keep = []; for (let i = 0; i < idx.length; i += 3) if (![0, 1, 2].every(k => clad(p.pos, idx[i + k]))) keep.push(idx[i], idx[i + 1], idx[i + 2]); idx = keep; }
      if (p.group === 's' && p.mat === 'concrete') { const keep = [], old = v => p.pos[v * 3] > 12.41 && p.pos[v * 3] < 12.505 && p.pos[v * 3 + 2] > 10.8 && p.pos[v * 3 + 2] < 17.81; for (let i = 0; i < idx.length; i += 3) if (!(old(idx[i]) && old(idx[i + 1]) && old(idx[i + 2]))) keep.push(idx[i], idx[i + 1], idx[i + 2]); idx = keep; } // edging the wider yard now covers
      if (p.group === 'r' && p.mat === 'plaster' || p.group === 'u' && (p.mat === 'white' || p.mat === 'doorw')) { // the hatch opens now: take out the closed one and the ceiling around it
        const keep = [], [a, b, c, e] = Attic.HOLE; for (let i = 0; i < idx.length; i += 3) { const T = [0, 1, 2].map(k => idx[i + k] * 3), X = T.map(v => p.pos[v]), Y = T.map(v => p.pos[v + 1]), Z = T.map(v => p.pos[v + 2]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), over = x1 > a - .001 && x0 < b + .001 && z1 > c - .001 && z0 < e + .001;
          const cut = over && (p.group === 'u' ? Math.min(...Y) > 5.67 + Raise.H && Math.max(...Y) < 5.705 + Raise.H && x0 > a - .01 && x1 < b + .01 : Math.min(...Y) > 5.69 + Raise.H && Math.max(...Y) < 5.93 + Raise.H); if (cut && p.group === 'r') { patch[0] = Math.min(patch[0], x0); patch[1] = Math.max(patch[1], x1); patch[2] = Math.min(patch[2], z0); patch[3] = Math.max(patch[3], z1); } if (!cut) keep.push(idx[i], idx[i + 1], idx[i + 2]); } idx = keep;
        if (light && p.group === 'r') for (let i = 0; i < n; i++) { const [x, y, z] = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]]; if (Math.abs(y - 5.7 - Raise.H) < .002 && p.nor[i * 3 + 1] < -.9 && x > 4.47 && x < 7 && z > 3.02 && z < 5.6 && (x < a || x > b || z < c || z > e)) aloft.push([x, z, light[(off + i) * 2], light[(off + i) * 2 + 1]]); }
      }
      const gone = Stairs.gone(p) || Doors.gone(p) || Plinth.gone(p) || Sills.gone(p) || Front.gone(p) || Birches.gone(p) || (p.group === 'u' && p.mat === 'doorw' && (T => T.every(v => p.pos[v * 3] > 7.44 && p.pos[v * 3] < 7.61 && p.pos[v * 3 + 2] > 1.95 && p.pos[v * 3 + 2] < 2.85 && p.pos[v * 3 + 1] < 5.33))); if (gone) { const keep = []; for (let i = 0; i < idx.length; i += 3) if (!gone([idx[i], idx[i + 1], idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]); idx = keep; }
      { const old = Layout.gone(p); if (old) { const keep = []; for (let i = 0; i < idx.length; i += 3) if (!old([idx[i], idx[i + 1], idx[i + 2]])) keep.push(idx[i], idx[i + 1], idx[i + 2]); idx = keep; } }
      g.setIndex(idx); off += n;
      const m = new THREE.Mesh(g, material(p.mat)), clear = p.mat.startsWith('glass'); m.castShadow = !clear && !['grass', 'road', 'lamp', 'mesh'].includes(p.mat); m.receiveShadow = !clear; if (clear) m.renderOrder = 2;
      (d ? d.g : layers[p.group]).add(m); if (!d && !clear) statics.push(m);
      if (!clear && p.mat !== 'mesh' && !p.mat.startsWith('leaf')) m.layers.enable(1); // layer 1 throws contact shadows
      if (p.group === 's' && p.mat.startsWith('leaf')) { const f = Look.foliage(p, g.attributes.bk.array, coarse ? .6 : 1, c => Birches.old(c[0][0], c[2][0])), c = new THREE.Mesh(f.cards, sprays(p.mat === 'leaf' ? '#ffffff' : '#a9b79c')); g.setAttribute('position', new THREE.BufferAttribute(f.core, 3)); m.material = Look.surface('leaf', U, {}, { color: '#2c3c1c', roughness: 1 }); c.castShadow = c.receiveShadow = true; layers.s.add(c); }
    }

    /* ---------- sky and sun ---------- */
    const cars = Cars.build(U, K.solids); layers.s.add(cars); cars.traverse(o => { if (o.castShadow) statics.push(o); });
    // The yard, widened to the west so that both parked cars stand on paving. Drawn here and not in house.js, so the baked light still fits; it borrows its light from the lawn and paving around it.
    const wide = Kit(), XW = 9.8, XE = 12.5, ZN = 10.9, ZS = 17.8, near = []; wide.group('s');
    wide.panel((u, z) => [XW + (XE - XW) * u, -.189, z], [0, 1, 0], 'paving', wide.cuts([0, 1], .125), wide.cuts([ZN, ZS], .5), []);
    for (const [x0, z0, x1, z1] of [[XW - .08, ZN - .08, XE, ZN], [XW - .08, ZN, XW, ZS], [XW - .08, ZS, XE + .12, ZS + .08]]) wide.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -.3, -.18, 'concrete');
    if (light) { let o = 0; for (const p of parts) { const n = p.pos.length / 3; if (p.group === 's' && (p.mat === 'grass' || p.mat === 'paving')) for (let i = 0; i < n; i++) { const x = p.pos[i * 3], z = p.pos[i * 3 + 2]; if (p.nor[i * 3 + 1] > .9 && light[(o + i) * 2] > 60 && x > XW - 2 && x < XE + 2 && z > ZN - 1 && z < ZS + 2) near.push([x, z, light[(o + i) * 2], light[(o + i) * 2 + 1]]); } o += n; } }
    const added = [...wide.parts.values()]; for (const p of added) {
      const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p.pos, 3], ['normal', p.nor, 3], ['uv', p.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s));
      g.setAttribute('bk', soak(p, near)); g.setIndex(p.idx); const m = new THREE.Mesh(g, material(p.mat)); m.castShadow = m.receiveShadow = true; m.layers.enable(1); layers.s.add(m); statics.push(m);
    }
    // walls added after the bake: every point takes the light of baked points near it that face the same way. where(x, y, z) picks the points; own(point, normal) gives the light directly instead
    const joinIn = (list, where, own, eps = .05) => { const pts = []; let o = 0; if (light) for (const p of parts) { const n = p.pos.length / 3; if ('gu'.includes(p.group) && (p.mat === 'plaster' || p.mat === 'tile')) for (let i = 0; i < n; i++) { const [x, y, z] = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], u = light[(o + i) * 2], v = light[(o + i) * 2 + 1]; if (u > 3 && v > 20 && where(x, y, z)) pts.push([x, y, z, p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2], u, v]); } o += n; }
      for (const p of list) { const n = p.pos.length / 3, b = new Uint8Array(n * 2), g = new THREE.BufferGeometry();
        for (let i = 0; i < n; i++) { const [x, y, z] = p.pos.slice(i * 3, i * 3 + 3), [a, c, e] = p.nor.slice(i * 3, i * 3 + 3); if (own) { [b[i * 2], b[i * 2 + 1]] = own(x, y, z, a, c, e); continue; } let s = 1e-9, u = 14e-9, v = 110e-9; for (const q of pts) { const f = a * q[3] + c * q[4] + e * q[5]; if (f < .3) continue; const k = f * f / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 + eps) ** 1.7; s += k; u += k * q[6]; v += k * q[7]; } b[i * 2] = u / s; b[i * 2 + 1] = v / s; }
        for (const [k, a, s] of [['position', p.pos, 3], ['normal', p.nor, 3], ['uv', p.mat === 'oak' ? Look.grain(p) : p.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setAttribute('bk', new THREE.BufferAttribute(b, 2, true)); g.setIndex(p.idx); const m = new THREE.Mesh(g, material(p.mat)), clear = p.mat.startsWith('glass'); m.castShadow = !clear && p.mat !== 'lamp'; m.receiveShadow = !clear; layers[p.group].add(m); if (clear) m.renderOrder = 2; else { m.layers.enable(1); statics.push(m); } } };
    const closed = Stairs.build(); { const own = Layout.glow('stairs', Stairs.glow); joinIn(closed.hall, () => false, own); joinIn(closed.stair, () => false, own); joinIn([...Layout.kit.parts.values()], () => false, Layout.glow('kit')); }
    { const q = Balcony.build(parts, light); joinIn(q.parts, () => false, q.glow); }
    { const q = Sills.build(parts, light); joinIn(q.parts, () => false, q.glow); }
    { const q = Front.build(parts, light); joinIn(q.parts, () => false, q.glow); }
    joinIn(Eaves.build(), () => false, () => [60, 20]);
    const blinds = Blinds.build(U, parts, light, material, doors); for (const m of blinds.meshes) { layers[m.userData.group].add(m); statics.push(m); }
    { const q = Plinth.build(parts, light); joinIn(q.parts, () => false, q.glow); }
    { const d = Doors.build(parts, light); joinIn([...d.wall.parts.values()], () => false, d.glow); } // garage to boiler room
    { const W2 = Kit(); W2.group('u'); for (const [x, n] of [[7.46, -1], [7.585, 1]]) W2.panel((z, y) => [x, y, z], [n, 0, 0], 'plaster', W2.cuts([2.02, 2.80], .2), W2.cuts([UP - .02, 5.262], .2), []); // no door between laundry and bathroom: the wall runs through
      joinIn([...W2.parts.values()], () => false, filled); K.solids.push({ x0: 7.46, x1: 7.585, z0: 2.02, z1: 2.80, y0: UP - .02, y1: 5.3, wall: true, group: 'u' }); }
    const birches = Birches.build(U, texture, sprays, coarse); layers.s.add(birches.all); statics.push(birches.feet);
    const attic = Attic.build(U, dress, p => soak(p, aloft), patch, K.solids), lad = attic.ladder; layers.r.add(attic.all); statics.push(...attic.hits);
    const inAttic = (x, z, y) => y > 5.4 && Attic.under(x, z), onLad = (x, z) => lad.t > .98 && Attic.onLadder(x, z);
    const surfaces = (x, z) => { const o = ground(x, z); if (onLad(x, z)) o.push(Attic.ramp(z)); if (Attic.under(x, z) && !Attic.inHole(x, z)) o.push(Attic.Y); return o; };
    const ceiling = (x, z, y) => inAttic(x, z, y) || y > 2.6 && lad.t > .98 && Attic.inHole(x, z) ? Attic.inner(z) : y < .3 && Stairs.under(x, z) ? Stairs.soffit(x, z) : flat(x, z, y);
    const lawn = Look.grass([...parts, ...added], light, U, texture('grass'), coarse); layers.s.add(lawn); lawn.layers.set(2);
    const hedge = Hedge.build(U, sprays, coarse, K.solids); layers.s.add(hedge.all);
    const dome = Look.dome(U); scene.add(dome); cam.layers.enable(2);
    const pipe = Look.pipeline(renderer, U, coarse), probe = Look.probe(renderer, scene, U, coarse), mirror = Look.mirror(renderer, scene, U), MIRRORS = { wc: [7.142, -1], bath: [7.447, -1], corridor: [7.142, -1] };
    const sun = new THREE.DirectionalLight('#fff', 1), SC = new THREE.Vector3(7.5, 1.5, 8.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(coarse ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); sun.shadow.bias = -.0003; sun.shadow.normalBias = .02; sun.target.position.copy(SC); scene.add(sun, sun.target);
    // Declination, equation of time (min), clock offset from UTC. Site: 53.0° N, 23.1° E; the house is turned 12° clockwise from north.
    const SEASON = { jun: [23.44, -1.8, 2], mar: [0, -7.4, 1], dec: [-23.44, 1.8, 1] };
    const S = { season: 'jun', time: 15.5, lamps: false, autoLamps: true, furn: true, cut: 'all', mode: 'orbit', view: 'body', blinds: 0 };
    let elev = 40, stale = true, shown = null, shotAt = 0; /* stale: the room's reflections need a new picture */ const col = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    function setSun() {
      const [dec, eot, tz] = SEASON[S.season], ha = ((S.time - tz + 23.1 / 15 + eot / 60) - 12) * 15 * rad, la = 53 * rad, de = dec * rad;
      const e = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ha)), az = Math.atan2(-Math.cos(de) * Math.sin(ha), Math.sin(de) * Math.cos(la) - Math.cos(de) * Math.sin(la) * Math.cos(ha)) - 12 * rad; elev = e / rad;
      const v = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)); U.uSun.value.copy(v); const low = Math.max(v.y, .03); sun.position.set(v.x, low, v.z).normalize().multiplyScalar(45).add(SC);
      const day = smooth(-13, 14, elev), warm = 1 - smooth(2, 26, elev), up = smooth(-.8, 7, elev);
      sun.color.copy(col('#fff1df', '#ff9a4d', warm)); sun.intensity = 11.5 * up * mix(1, .6, warm); U.uNight.value = 1 - smooth(-11, -3, elev);
      U.uSky.value.copy(col('#dfeaf7', '#f2cdb4', warm * .45)).multiplyScalar(mix(.05, 1.5, day * day)); if (day < .5) U.uSky.value.lerp(new THREE.Color(.035, .055, .11), 1 - day * 2);
      U.uTop.value.copy(col('#0e1c3c', '#3f7fc4', day)).multiplyScalar(mix(.22, 1.9, day)); U.uHor.value.copy(col('#1d2740', '#cfe0ea', day)).lerp(new THREE.Color('#f0a878'), warm * smooth(-8, 0, elev) * .6).multiplyScalar(mix(.34, 2.2, day)); U.uGlow.value.copy(sun.color).multiplyScalar(mix(0, 3.2, smooth(-5, 5, elev))); U.uCloud.value = day;
      birches.season(S.season); hedge.season(S.season); if (S.autoLamps) S.lamps = elev < 3; setLamps(); const h = Math.floor(S.time), m = Math.round((S.time - h) * 60); $('clock').value = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); shadows(); stale = true; wake();
    }
    function setLamps() { U.uLamp.value.set(S.lamps ? '#ffd5a6' : '#000').multiplyScalar(.62); U.uEave.value.set(S.lamps ? '#ffd5a6' : '#000').multiplyScalar(7); const l = material('lamp'); l.emissive.set(S.lamps ? '#ffdcae' : '#000'); l.emissiveIntensity = 3; const s = material('shade'); s.emissive.set(S.lamps ? '#ffb871' : '#000'); s.emissiveIntensity = .9; const p = material('pane'); p.emissive.set(S.lamps && elev < 3 ? '#8a5a2c' : '#000'); $('lamps').setAttribute('aria-pressed', S.lamps); stale = true; wake(); }
    const shadows = () => { renderer.shadowMap.needsUpdate = true; };

    /* ---------- walking ---------- */
    const me = { x: 7.93, z: 1.6, y: 0, yaw: 172, pitch: -4, eye: 1.65 }, orb = { yaw: -148, pitch: 12, r: 29, x: 6.2, y: 2.6, z: 6 };
    // the person you walk as; the camera follows a little behind, or looks through their eyes
    const person = Person.build(U, texture), REACH = 2.35; scene.add(person.all); person.all.visible = false; for (const m of person.meshes) m.layers.enable(1);
    const glow = new Map(); { let o = 0; if (light) for (const q of parts) { const n = q.pos.length / 3; for (let i = 0; i < n; i++) if (q.nor[i * 3 + 1] > .9 && light[(o + i) * 2] + light[(o + i) * 2 + 1] > 6) { const k = Math.floor(q.pos[i * 3] * 2) + ',' + Math.floor(q.pos[i * 3 + 2] * 2); if (!glow.has(k)) glow.set(k, []); glow.get(k).push([q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2], light[(o + i) * 2] / 255, light[(o + i) * 2 + 1] / 255]); } o += n; } }
    function lit() { // light where the person stands, taken from the floor around the feet
      let s = 0, a = 0, b = 0; const i = Math.floor(me.x * 2), j = Math.floor(me.z * 2); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (const g of glow.get((i + u) + ',' + (j + v)) || []) { if (Math.abs(g[1] - me.y) > .5) continue; const w = 1 / ((g[0] - me.x) ** 2 + (g[2] - me.z) ** 2 + .08) ** 1.5; s += w; a += w * g[3]; b += w * g[4]; }
      const t = me.y > 5.4 ? [.2, .52] : s > .5 ? [a / s, b / s] : outside(me.x, me.z, me.y) ? [.85, .05] : [.3, .45]; person.uMe.value.set(t[0], t[1]); person.lamp.value.copy(U.uLamp.value); if (me.y > 5.4 && !S.lamps) person.lamp.value.copy(new THREE.Color('#ffd5a6').multiplyScalar(.62));
    }
    const live = b => S.furn || (b.group !== 'gf' && b.group !== 'uf'), BR = .21;
    const floorAt = (x, z, y) => { let b = -9; for (const s of surfaces(x, z)) if (s <= y + .42 && s > b) b = s; return b; };
    function step(dx, dz) {
      let x = me.x + dx, z = me.z + dz;
      for (let it = 0; it < 4; it++) for (const b of K.solids) {
        if (b.y1 < me.y + .36 || b.y0 > me.y + Person.TALL || !live(b)) continue;
        const px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), ex = x - px, ez = z - pz, d2 = ex * ex + ez * ez; if (d2 >= BR * BR) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2); x = px + ex / d * BR; z = pz + ez / d * BR; }
        else { const o = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], i = o.indexOf(Math.min(...o)); if (i === 0) x = b.x0 - BR; else if (i === 1) x = b.x1 + BR; else if (i === 2) z = b.z0 - BR; else z = b.z1 + BR; }
      }
      if (Math.hypot(x - me.x, z - me.z) > Math.hypot(dx, dz) * 3 + .03) return false;
      if (lad.t > .02 && me.y < 5.4 && Math.abs(x - Attic.MX) < .25 + BR && z > 3.4 && z < 4.8) { const r = Attic.ramp(z); if (r > me.y + .45 && r - .12 < me.y + 1.7) return false; } // the ladder is in the way
      const f = floorAt(x, z, me.y); if (f < me.y - .6 || ceiling(x, z, f) - f < (f > 5.4 ? 1 : 1.2) || x < -60 || x > 70 || z < -45 || z > 70) return false;
      me.x = x; me.z = z; me.fy = f; return true;
    }
    const blocked = (x, z, y) => K.solids.some(b => live(b) && b.y1 > y + .36 && b.y0 < y + 1.7 && x > b.x0 - BR && x < b.x1 + BR && z > b.z0 - BR && z < b.z1 + BR);
    const roomAt = (x, z, y) => { const f = level(y); if (!f && y > .5) return undefined; return rooms.find(r => r.floor === f && x > r.rect[0] && x < r.rect[2] && z > r.rect[1] && z < r.rect[3]) || (y < .3 && Stairs.niche(x, z) ? rooms.find(r => r.id === 'entrance') : undefined); };
    const outside = (x, z, y) => x < .2 || x > W - .2 || z < .2 || z > D - .2 || (y < 2.6 && z < .9 && x > 5.19 && x < 8.81);

    /* ---------- render loop, only while something moves ---------- */
    let until = 0, last = 0, running = false, expo = .3, room = null, target = null, fly = null, same = 0, seen = ''; const keys = new Set(), joy = { x: 0, y: 0 };
    const wake = (ms = 700) => { same = 0; until = Math.max(until, performance.now() + ms); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const outside_ = () => mix(1.5, .29, smooth(-6, 9, elev));
    let lastIn = rooms.find(r => r.id === 'landing'); // on the stairs the light of the last room holds
    function exposure() {
      const out = outside_(); if (S.mode === 'orbit' && !fly) return out;
      const c = S.mode === 'walk' && !fly ? { x: me.x, y: me.y + 1.6, z: me.z } : cam.position, r = roomAt(c.x, c.z, c.y - 1.6) || (outside(c.x, c.z, c.y - 1.6) ? null : room || lastIn); if (!r || !self.BAKE) return out;
      const [s, l] = BAKE.rooms[r.id] || [0, .62], E = Math.pow(s * blinds.day(r.id), .62) * U.uSky.value.g * 1.35 + (S.lamps || r.floor === 2 ? l * .8 : 0); return clamp(1.15 / (E + .06), .34, 6);
    }
    // drop resolution on devices that cannot keep up
    let slow = 0, scale = 1, pinned = false; const ease = [() => scale = .8, () => pipe.ao = false, () => lawn.userData.off = true, () => scale = .65, () => scale = .5];
    function pace(s) { if (s > .5 || pinned || same) return; slow = clamp(slow + (s > .036 ? 1 : -1), 0, 40); if (slow === 40 && ease.length) { slow = 0; ease.shift()(); fit(); } }
    // reflections: a picture of the room you are in, and a true mirror image when a mirror is in view
    function reflect(now) {
      if (S.mode !== 'walk' || fly) { probe.off(); mirror.off(); shown = null; return false; }
      const c = cam.position, r = roomAt(me.x, me.z, me.y) || (outside(me.x, me.z, me.y) ? null : shown); if (!r) { probe.off(); mirror.off(); shown = null; return false; }
      if (r !== shown || (stale && now - shotAt > 160)) { shown = r; stale = false; shotAt = now; const [x0, z0, x1, z1] = r.rect, y = BASE[r.floor]; mirror.off(); const vis = person.all.visible; person.all.visible = false; probe.take(new THREE.Vector3(x0, y, z0), new THREE.Vector3(x1, y + (r.floor === 2 ? 1.8 : r.floor ? 2.77 : r.id === 'garage' || r.id === 'boiler' ? 2.68 : 2.85), z1), dome); person.all.visible = vis; dome.position.copy(c); }
      const m = S.furn && MIRRORS[r.id], fx = -cam.matrixWorld.elements[8]; if (m && (c.x - m[0]) * m[1] > .03 && fx * m[1] < .75) { const [w, h] = pipe.size(), k = coarse ? .5 : .8, vis = person.all.visible; person.all.visible = true; mirror.take(cam, m[0], m[1], Math.round(w * k), Math.round(h * k)); person.all.visible = vis; } else mirror.off();
      return stale;
    }
    function frame(now) {
      const raw = (now - last) / 1000, dt = Math.min(fly ? .2 : .05, raw); last = now; pace(raw); let busy = now < until, alive = false;
      if (S.mode === 'walk' && !fly) {
        const k = (...n) => n.some(x => keys.has(x)) ? 1 : 0; let f = k('w', 'arrowup') - k('s', 'arrowdown') - joy.y, s = k('d') - k('a') + joy.x; const t = k('arrowright', 'e') - k('arrowleft', 'q'); if (t) { me.yaw += t * 95 * dt; busy = true; }
        let v = (keys.has('shift') ? 3.6 : 2.0) * dt; if (onLad(me.x, me.z) && me.y > UP + .1) v *= .3;
        if (f || s) target = null; else if (target) { const dx = target.x - me.x, dz = target.z - me.z, d = Math.hypot(dx, dz); if (d < .08 || target.stuck > .4) target = null; else { const ox = me.x, oz = me.z; v = Math.min(v * 1.25, d); step(dx / d * v, dz / d * v); if (Math.hypot(me.x - ox, me.z - oz) < v * .25) target.stuck += dt; busy = true; } }
        if (f || s) { const l = Math.max(1, Math.hypot(f, s)), a = me.yaw * rad, sx = Math.sin(a), cz = -Math.cos(a), dx = (sx * f - cz * s) / l * v, dz = (cz * f + sx * s) / l * v; step(dx, dz) || step(dx, 0) || step(0, dz); busy = true; }
        const gy = me.fy ?? me.y; if (Math.abs(gy - me.y) > .001) { me.y += clamp(gy - me.y, -3.2 * dt, 3.2 * dt); busy = true; }
        const e = Math.min(1.65, ceiling(me.x, me.z, me.y) - me.y - .12); me.eye += (e - me.eye) * Math.min(1, dt * 14); if (Math.abs(e - me.eye) > .002) busy = true; if (live2(dt)) { busy = true; alive = true; } place();
      } else if (fly) { fly.t = Math.min(fly.hold && lad.t < 1 ? fly.hold : 1, fly.t + dt / fly.len); const q = fly.t, u = q * q * (3 - 2 * q); cam.position.copy(fly.path.getPointAt(u)); cam.lookAt(fly.look.getPointAt(u)); busy = true; if (q >= 1) { const b = fly.body; fly = null; if (b) stand(); else { stand(); back = 0; body(); } place(); arrived(); } }
      // doors open as you come near
      let moving = false;
      for (const d of doors) {
        if (d === shut) continue;
        const on = S.mode === 'walk' && !fly, c = cam.position, fy = on ? me.y : c.y - 1.6, dist = on ? Math.hypot(me.x - d.at[0], me.z - d.at[1]) : Math.hypot(c.x - d.at[0], c.z - d.at[1]), held = on && back > .5 && Math.hypot(c.x - d.at[0], c.z - d.at[1]) < 1.1, same = Math.abs(fy - d.y) < 1; if (S.mode !== 'walk' && !fly) d.want = 0; else if (same && dist < (fly ? 4.2 : d.kind === 'gate' ? 2.5 : 1.45) && (!fly || d.name === 'Front door')) d.want = 1; else if (!held && (!same || dist > (d.kind === 'gate' ? 5 : 2.9))) d.want = 0;
        if (d.t !== d.want) { d.t = clamp(d.t + Math.sign(d.want - d.t) * dt / (d.kind === 'gate' ? 2 : .75), 0, 1); const e = d.t * d.t * (3 - 2 * d.t); if (d.kind === 'swing') d.g.rotation.y = d.turn * rad * e; else if (d.kind === 'gate') { d.g.rotation.x = Math.PI / 2 * e; d.g.position.z = d.p[2] + 2.405 * Math.sin(Math.PI / 2 * e); } else d.g.position[d.ax] = d.p[d.ax === 'x' ? 0 : 2] + d.move * e; moving = true; }
      }
      if (S.mode !== 'walk' || !fly && me.y < 5 && lad.t === 1 && Math.hypot(me.x - Attic.MX, me.z - 4.1) > 3.2) lad.want = 0;
      if (lad.t !== lad.want) { lad.t = clamp(lad.t + Math.sign(lad.want - lad.t) * dt / 1.9, 0, 1); lad.pose(); moving = true; }
      if (blinds.step(dt, S.blinds, me, S.mode === 'walk' && !fly)) { moving = true; stale = true; }
      if (moving) { shadows(); busy = true; }
      const ex = exposure(), dx = ex - expo; if (Math.abs(dx) > .002) { expo += dx * (still ? 1 : Math.min(1, dt * 3.2)); busy = true; }
      if (paint(now, moving || alive)) busy = true; if (held) running = false; else if (busy || same < pipe.frames) requestAnimationFrame(frame); else running = false;
    }
    // One picture. While nothing changes, further pictures of the same view are averaged in, until it is smooth
    let held = false;
    function paint(now, moving) {
      const out = outside_(), day = smooth(-6, 9, elev); U.uOut.value.x = Math.max(expo, out * mix(1, layers.r.visible ? 1.9 : 1.05, day)); U.uOut.value.y = Math.min(expo, out * 2.1); // windows and rooms are exposed separately, as in an architectural photo
      dome.position.copy(cam.position); cam.updateMatrixWorld(); lawn.visible = cam.position.y < 7 && !lawn.userData.off; lawn.userData.cam.copy(cam.position);
      const sig = cam.matrixWorld.elements.join() + cam.fov + cam.aspect + expo; if (sig !== seen || moving) { same = 0; seen = sig; }
      let more = false; if (same < pipe.frames) { pipe.draw(scene, cam, same, () => { if (!same) more = reflect(now); }); same++; tell(); } return more;
    }
    // how far behind the head the camera can go before it meets a wall, a ceiling, the floor or a closed door
    let back = 0, reach = REACH, ax = 0, az = 0, ay = 0;
    const boom = d => { const a = me.yaw * rad, q = me.pitch * rad, k = Math.min(1, d / 1.2), r = .26 * k, x = me.x + Math.cos(a) * r - Math.sin(a) * Math.cos(q) * d, z = me.z + Math.sin(a) * r + Math.cos(a) * Math.cos(q) * d, y = me.y + me.eye + .10 * k - Math.sin(q) * d; return [x, d > .01 ? Math.max(Math.min(y, me.y + 1.1), Math.min(y, ceiling(x, z, me.y) - .12)) : y, z]; }; // under a low ceiling it slides along it
    const hits = (x, y, z) => y < Math.max(floorAt(x, z, me.y), floorAt(x, z, y - .42)) + .14 || y > ceiling(x, z, me.y) - .09 || K.solids.some(b => live(b) && b.y1 > y - .1 && b.y0 < y + .1 && x > b.x0 - .11 && x < b.x1 + .11 && z > b.z0 - .11 && z < b.z1 + .11) || doors.some(d => d !== shut && d.t < .6 && d.kind !== 'gate' && y > d.y && y < d.y + 2.1 && Math.hypot(x - d.at[0], z - d.at[1]) < .48);
    function room4cam() { if (S.view !== 'body') return 0; let d = .3; while (d < reach && !hits(...boom(d + .07))) d += .07; return d < .75 ? 0 : Math.min(d, reach); }
    const stand = () => { back = room4cam(); person.face(me.yaw * rad); ax = me.x; az = me.z; ay = me.y; person.pose(.0001, 0, me.yaw * rad, 9, null); for (let i = 0; i < 40; i++) person.pose(.05, 0, null, ceiling(me.x, me.z, me.y) - me.y, (u, v) => floorAt(me.x + u, me.z + v, me.y) - me.y); lit(); body(); };
    const body = () => { person.all.position.set(me.x, me.y, me.z); person.all.visible = S.mode === 'walk' && (fly ? !!fly.body : S.view === 'body' && back > .55); };
    let tick = 0;
    function live2(dt) { // once per picture: steps, pose and camera distance; true while something still changes
      const d = Math.hypot(me.x - ax, me.z - az), far = d > .6, dir = S.view !== 'body' ? me.yaw * rad : d > .0015 && !far ? Math.atan2(me.x - ax, az - me.z) : null; if (far) person.face(me.yaw * rad); const went = d > .0005 || Math.abs(me.y - ay) > .0005; ax = me.x; az = me.z; ay = me.y;
      const posed = person.pose(dt, far ? 0 : d, dir, ceiling(me.x, me.z, me.y) - me.y, (u, v) => floorAt(me.x + u, me.z + v, me.y) - me.y); if (went) lit();
      const free = room4cam(), was = back; if (back > free && free) back = Math.max(free, back - 14 * dt); else back += (free - back) * Math.min(1, dt * (free ? 3.5 : 9)); if (Math.abs(back - free) < .004) back = free;
      const seen = person.all.visible; body(); const change = posed || went || seen !== person.all.visible; if (elev > 0 && person.all.visible | seen && change && (!coarse || tick++ % 3 === 0 || !posed)) shadows(); return change || back !== was;
    }
    function place() {
      if (S.mode === 'walk') { cam.position.set(...boom(back)); cam.rotation.set(me.pitch * rad, -me.yaw * rad, 0); }
      else { const a = orb.yaw * rad, p = orb.pitch * rad; cam.position.set(orb.x + Math.sin(a) * Math.cos(p) * orb.r, Math.max(.25, orb.y + Math.sin(p) * orb.r), orb.z - Math.cos(a) * Math.cos(p) * orb.r); cam.lookAt(orb.x, orb.y, orb.z); }
    }
    function fit() { const w = innerWidth, h = innerHeight; const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2); renderer.setPixelRatio(Math.min(dpr, Math.sqrt((coarse ? 2.2e6 : 5e6) / (w * h))) * scale); renderer.setSize(w, h, false); pipe.resize(); cam.aspect = w / h; const wide = S.mode === 'walk' ? 84 : 46; cam.fov = clamp(2 * Math.atan(Math.tan(wide / 2 * rad) / cam.aspect) / rad, S.mode === 'walk' ? 56 : 30, S.mode === 'walk' ? 82 : 72); if (S.mode === 'orbit' && w > 1100) cam.setViewOffset(w, h, 130, -6, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); wake(); }

    /* ---------- mode, layers ---------- */
    const press = (box, k, v) => document.querySelectorAll('#' + box + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset[k] === String(v)));
    function show() { const w = S.mode === 'walk' || fly, c = w ? 'all' : S.cut; layers.r.visible = c === 'all'; layers.u.visible = c !== 'low'; layers.uf.visible = S.furn && c !== 'low'; layers.gf.visible = attic.stored.visible = S.furn; U.uLift.value = c === 'all' ? 0 : 1; press('cut', 'c', S.cut); $('cut').hidden = !!w; $('who').hidden = !w; press('who', 'v', S.view); $('furn').setAttribute('aria-pressed', S.furn); $('go').textContent = w ? 'Back outside' : 'Go inside'; document.body.classList.toggle('walk', S.mode === 'walk'); shadows(); stale = true; wake(); }
    const HELP = coarse ? 'Drag to look around. Move with the joystick, or tap the floor to walk there. The view through your own eyes is under Light and view.' : 'Drag to look around. Walk with W A S D or the arrow keys, or click the floor to go there. V switches to your own eyes.';
    let tipT; function tip(t, ms = 8000) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => $('tip').hidden = true, ms); }
    let told = 0; const arrived = () => { if (!told++) tip(HELP); };
    function cutTo(f) { if (still) { f(); return; } $('fade').style.opacity = 1; setTimeout(() => { f(); $('fade').style.opacity = 0; }, 170); }
    function goRoom(r) { cutTo(() => { fly = null; target = null; S.mode = 'walk'; [me.x, me.z, me.yaw] = r.go; me.y = me.fy = BASE[r.floor]; if (r.floor === 2) { lad.t = lad.want = 1; lad.pose(); } me.pitch = -6; me.eye = Math.min(1.65, ceiling(me.x, me.z, me.y) - me.y - .12); if (S.view === 'body') for (let i = 0, a = me.yaw * rad; i < 16 && room4cam() < 1.7; i++) if (!step(Math.sin(a) * .1, -Math.cos(a) * .1)) break; me.y = me.fy; stand(); show(); fit(); place(); expo = exposure(); arrived(); }); document.body.classList.remove('open'); $('toggle').setAttribute('aria-expanded', false); }
    function goIn() {
      const p0 = cam.position.clone(), l0 = new THREE.Vector3(orb.x, orb.y, orb.z); S.mode = 'walk'; Object.assign(me, { x: 7.93, z: S.view === 'body' ? 2.9 : 1.75, y: 0, fy: 0, yaw: 180, pitch: S.view === 'body' ? -5 : 0, eye: 1.65 }); target = null; if (still) { stand(); show(); fit(); place(); expo = exposure(); arrived(); return; }
      let a = Math.atan2(p0.x - 7, -(p0.z - 4.8)); const r0 = Math.hypot(p0.x - 7, p0.z - 4.8), pts = [p0], ls = [l0], n = Math.max(1, Math.round(Math.abs(a) / .5)); for (let i = 1; i < n; i++) { const t = i / n, b = a * (1 - t), r = Math.max(13.5, mix(r0, 13.5, Math.min(1, t * 1.6))); pts.push(new THREE.Vector3(7 + Math.sin(b) * r, mix(p0.y, 2.2, smooth(0, 1, t)), 4.8 - Math.cos(b) * r)); ls.push(new THREE.Vector3(7.2, 2, 3.5)); }
      const front = doors.find(d => d.name === 'Front door'), t0 = front.t; front.t = 1; stand(); const end = boom(back); front.t = t0; pts.push(new THREE.Vector3(7.93, 1.7, -4.2), new THREE.Vector3(7.93, 1.65, -1), new THREE.Vector3(...end)); { const a = me.pitch * rad; ls.push(new THREE.Vector3(7.93, 1.6, 1), new THREE.Vector3(7.93, 1.62, 4), new THREE.Vector3(end[0], end[1] + Math.sin(a) * 5.3, end[2] + Math.cos(a) * 5.3)); } fly = { t: 0, body: S.view === 'body', len: 3.2 + n * .45, path: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), look: new THREE.CatmullRomCurve3(ls, false, 'centripetal') }; body(); show(); fit();
    }
    // up or down the attic ladder: it folds out first, then the view climbs
    function climb() {
      if (S.mode !== 'walk' || fly) return; const upward = me.y < 5, V = (...a) => new THREE.Vector3(...a), e = Attic.Y + 1.58, ahead = cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(2).add(cam.position); lad.want = 1; target = null;
      const pts = upward ? [cam.position.clone(), V(5.22, 4.83, 3.42), V(5.22, 5.45, 3.82), V(5.22, 6.6, 4.25), V(5.22, 7.45, 4.6), V(5.3, e, 4.95)] : [cam.position.clone(), V(5.25, 7.65, 4.86), V(5.22, 7.0, 4.42), V(5.22, 5.9, 3.95), V(5.32, 5.05, 3.62), V(5.75, UP + 1.65, 3.55)];
      const ls = upward ? [ahead, V(5.22, 5.7, 4.6), V(5.22, 6.55, 4.95), V(5.4, 7.35, 5.6), V(6.6, 7.65, 5.4), V(8.3, e - .2, 4.95)] : [ahead, V(5.22, 6.25, 4.0), V(5.22, 5.35, 3.5), V(5.32, 4.4, 3.2), V(6.3, 4.6, 3.3), V(8.7, UP + 1.45, 3.7)];
      const land = () => { Object.assign(me, upward ? { x: 5.3, z: 4.95, y: Attic.Y, fy: Attic.Y, yaw: 90, pitch: -4, eye: 1.58 } : { x: 5.75, z: 3.55, y: UP, fy: UP, yaw: 93, pitch: -4, eye: 1.65 }); };
      if (still) { cutTo(() => { lad.t = 1; lad.pose(); land(); stand(); place(); expo = exposure(); wake(); }); return; }
      const curve = P => { const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); return { getPointAt: u => c.getPoint(u) }; }; land(); fly = { t: 0, body: false, len: 5.2, hold: .287, say: upward ? 'Up the ladder to the attic' : 'Down the ladder to the landing', path: curve(pts), look: curve(ls) }; $('climb').hidden = true; body(); shadows(); wake();
    }
    function goOut() { cutTo(() => { S.mode = 'orbit'; fly = null; target = null; room = null; body(); show(); fit(); place(); expo = exposure(); }); $('tip').hidden = true; }

    /* ---------- plan and room list ---------- */
    let floor = 0; const map = $('map'), NS = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.append(e); return e; }; let dot;
    function drawPlan() {
      map.replaceChildren(); el('rect', { x: 0, y: 0, width: W, height: D, fill: 'var(--bg)' }, map);
      for (const r of rooms) if (r.floor === floor) { const e = el('rect', { x: r.rect[0], y: r.rect[1], width: r.rect[2] - r.rect[0], height: r.rect[3] - r.rect[1], fill: 'var(--hit)', 'data-r': r.id, style: 'cursor:pointer' }, map); e.onclick = () => goRoom(r); }
      const y = floor === 2 ? Attic.Y + .6 : floor * UP + 1.05; for (const b of K.solids) if (b.y0 < y && b.y1 > y && b.x0 >= -.1 && b.x1 <= 14.1 && (floor < 2 || b.group === 'r') && b.z0 >= -.1 && b.z1 <= 9.65 && b.group !== 'gf' && b.group !== 'uf' && b.group !== 's') el('rect', { x: b.x0, y: b.z0, width: b.x1 - b.x0, height: b.z1 - b.z0, fill: b.wall || b.x1 - b.x0 > .25 && b.z1 - b.z0 > .25 ? 'var(--wall)' : 'var(--soft)', 'pointer-events': 'none' }, map);
      if (floor === 2) { const [a, b, c, d] = Attic.HOLE; el('rect', { x: a, y: c, width: b - a, height: d - c, fill: 'none', stroke: 'var(--soft)', 'stroke-width': .06, 'pointer-events': 'none' }, map); el('path', { d: `M${a} ${c}L${b} ${d}M${b} ${c}L${a} ${d}`, stroke: 'var(--soft)', 'stroke-width': .04, 'pointer-events': 'none' }, map); } else if (!floor) el('path', { d: 'M5.98 5.24H9V6.21H5.98ZM6.5 5.24V6.21M7.02 5.24V6.21M7.54 5.24V6.21', fill: 'none', stroke: 'var(--soft)', 'stroke-width': .06, 'pointer-events': 'none' }, map); else el('path', { d: 'M5.98 5.24H7.54V4.22H9V6.21H5.98ZM6.5 5.24V6.21M7.02 5.24V6.21M7.8 5.24V6.21M7.8 5.24V4.22M7.8 5.24L9 6.21M7.8 5.24H9M7.8 5.24L9 4.22', fill: 'none', stroke: 'var(--soft)', 'stroke-width': .06, 'pointer-events': 'none' }, map);
      dot = el('path', { d: 'M0-.62L.42.42L0 .2L-.42.42Z', fill: 'var(--oak)', stroke: 'var(--bg)', 'stroke-width': .08, 'pointer-events': 'none' }, map);
      $('list').replaceChildren(...rooms.filter(r => r.floor === floor).map(r => { const b = document.createElement('button'), s = document.createElement('span'); b.textContent = r.name; s.textContent = r.note ? '1.85 m high' : r.area + ' m²'; b.append(s); b.dataset.r = r.id; b.onclick = () => goRoom(r); return b; })); press('floors', 'f', floor); mark();
    }
    function mark() { document.querySelectorAll('#list button').forEach(b => b.setAttribute('aria-current', !!room && b.dataset.r === room.id)); map.querySelectorAll('[data-r]').forEach(e => e.setAttribute('fill', room && e.dataset.r === room.id ? 'color-mix(in srgb,var(--oak) 45%,var(--bg))' : 'var(--hit)')); }
    let lastText = '';
    function tell() {
      const w = S.mode === 'walk' && !fly; if (dot) { dot.style.display = w && level(me.y) === floor ? '' : 'none'; if (w) dot.setAttribute('transform', `translate(${me.x.toFixed(2)} ${me.z.toFixed(2)}) rotate(${me.yaw.toFixed(1)})`); }
      const r = w ? roomAt(me.x, me.z, me.y) : null, near = w && (level(me.y) === 2 || r && r.id === 'landing' && Math.hypot(me.x - Attic.MX, me.z - 4.1) < 2); $('climb').hidden = !near; $('climb').textContent = me.y > 5 ? 'Climb down' : 'Climb to the attic'; if (w && r !== room) { if (r && r.floor !== floor) { floor = r.floor; room = r; drawPlan(); } room = r || null; lastIn = r || lastIn; mark(); }
      let a, b; if (!w) { a = 'House walkthrough'; b = fly ? fly.say || 'Coming in through the front door' : '187.4 m² usable area, 17 rooms, two floors and an attic'; } else if (r) { a = r.name; b = `${r.pl}, ${r.note || r.area + ' m²'}`; } else { const st = me.x > 5.9 && me.x < 9.1 && me.z > 4.2 && me.z < 6.3; a = st ? 'Stairs' : me.y > 2.6 ? 'Balcony' : outside(me.x, me.z, me.y) ? (me.z > 9.4 && me.z < 13.6 && me.x < 9.4 ? 'Terrace' : 'Garden') : 'Doorway'; b = st ? '17 steps of 18.7 cm' : a === 'Balcony' ? 'Off bedrooms 1.5 and 1.6' : a === 'Terrace' ? 'Under the oak pergola' : a === 'Doorway' ? '' : 'Outside the house'; if (a === 'Doorway') return; }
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
    function tap(e) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const vis = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, h = ray.intersectObjects(statics.filter(vis), false).find(h => h.distance > .1); if (!h) return; if (h.object.userData.climb && h.distance < 4.5) { climb(); return; } const b = h.point; if (h.face.normal.y < .5) { const d = h.distance - .7; if (d < .3) return; b.copy(ray.ray.origin).addScaledVector(ray.ray.direction, d); } target = { x: b.x, z: b.z, stuck: 0 }; wake(); }
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (fly) return; if (S.mode === 'walk' && S.view === 'body') reach = clamp(reach * Math.exp(e.deltaY * .001), 1.2, 4.5); else if (S.mode === 'walk') { const v = clamp(-e.deltaY * .004, -.4, .4), a = me.yaw * rad; for (let i = 0; i < 4; i++) step(Math.sin(a) * v / 4, -Math.cos(a) * v / 4); target = null; } else orb.r = clamp(orb.r * Math.exp(e.deltaY * .001), 7, 60); place(); wake(); }, { passive: false });
    const WALK = ['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
    addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return; if (k === 'shift') keys.add(k); if (k === 'v' && S.mode === 'walk') look(S.view === 'body' ? 'eyes' : 'body'); if (!WALK.includes(k)) return; e.preventDefault(); if (S.mode === 'walk') { keys.add(k); wake(); } else { if (k === 'arrowleft' || k === 'a') orb.yaw += 5; if (k === 'arrowright' || k === 'd') orb.yaw -= 5; if (k === 'arrowup') orb.pitch = clamp(orb.pitch + 4, 1, 88); if (k === 'arrowdown') orb.pitch = clamp(orb.pitch - 4, 1, 88); if (k === 'w') orb.r = clamp(orb.r * .92, 7, 60); if (k === 's') orb.r = clamp(orb.r * 1.08, 7, 60); place(); wake(); } });
    addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
    const st = $('stick'), nub = st.firstElementChild, jm = e => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 42, y = (e.clientY - b.top - b.height / 2) / 42; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; nub.style.transform = `translate(${x * 32}px,${y * 32}px)`; wake(); }; st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); jm(e); }); st.addEventListener('pointermove', e => { if (st.hasPointerCapture(e.pointerId)) jm(e); }); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { joy.x = joy.y = 0; nub.style.transform = ''; });
    $('go').onclick = () => { if (S.mode === 'walk') goOut(); else goIn(); canvas.focus({ preventScroll: true }); };
    $('climb').onclick = () => { climb(); canvas.focus({ preventScroll: true }); };
    $('cut').onclick = e => { const c = e.target.dataset.c; if (!c) return; S.cut = c; if (c !== 'all' && orb.pitch < 40) { orb.pitch = 56; orb.r = 27; place(); } show(); };
    const look = v => { S.view = v; if (S.mode === 'walk' && !fly) { person.face(me.yaw * rad); lit(); } show(); }; $('who').onclick = e => { const v = e.target.dataset.v; if (v) look(v); };
    $('season').onclick = e => { const s = e.target.dataset.s; if (!s) return; S.season = s; press('season', 's', s); S.autoLamps = true; setSun(); };
    $('time').oninput = e => { S.time = +e.target.value; S.autoLamps = true; setSun(); };
    $('lamps').onclick = () => { S.lamps = !S.lamps; S.autoLamps = false; setLamps(); }; $('furn').onclick = () => { S.furn = !S.furn; show(); }; $('blinds').onclick = e => { const b = e.target.dataset.b; if (b) { S.blinds = +b; press('blinds', 'b', b); wake(); } };
    $('floors').onclick = e => { const f = e.target.dataset.f; if (f) { floor = +f; drawPlan(); wake(); } }; $('more').onclick = () => { const on = $('dock').classList.toggle('all'); $('more').setAttribute('aria-expanded', on); document.body.classList.toggle('more', on); }; $('toggle').onclick = () => { $('tip').hidden = true; $('toggle').setAttribute('aria-expanded', document.body.classList.toggle('open')); };
    addEventListener('resize', fit);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); sub.textContent = 'The 3D view was interrupted. Reload the page to continue.'; });

    /* ---------- start, or pick up where a refreshed page left off ---------- */
    const api = { S, blinds, shadows, me, orb, step, rooms, doors, K, goRoom, goOut, goIn, blocked, floorAt, setSun, show, place, wake, info: () => renderer.info.render, pipe, busy: () => running, cam, flying: () => !!fly, climb, lad, person, birches, stand, look, dist: () => back, boom, hits, snap: (n, keep) => { held = pinned = true; pipe.frames = n; if (!keep && S.mode === 'walk' && !fly) stand(); place(); expo = exposure(); stale = true; shotAt = 0; same = 0; for (let i = 0; i < n; i++) paint(performance.now(), false); } };
    const hot = self.claude?.hot, boot = async d => { await pipe.warm(scene, cam); if (d && d.me) { Object.assign(S, d.S); Object.assign(me, d.me); Object.assign(orb, d.orb); told = 1; if (me.y > UP + .3) { lad.t = lad.want = 1; lad.pose(); } press('season', 's', S.season); $('time').value = S.time; } press('blinds', 'b', S.blinds); blinds.jump(S.blinds, me, S.mode === 'walk'); drawPlan(); setSun(); show(); if (S.mode === 'walk') stand(); fit(); place(); expo = exposure(); const r = rooms.find(r => '#' + r.id === location.hash); if (r) goRoom(r); wake(); self.walkthrough = api; };
    hot?.snapshot?.(() => ({ S: { ...S }, me: { ...me }, orb: { ...orb } })); hot?.ready ? hot.ready(boot) : boot(hot?.data);
  }
  if (self.THREE) requestAnimationFrame(() => setTimeout(start)); else sub.textContent = 'The 3D library did not load. Check the connection and reload the page.';
}
