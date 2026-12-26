// The attic under the ridge: boarded floor, rafters, light bulbs, stored things, and the folding ladder in the hatch above the landing.
// Kept apart from house.js, so the baked light still fits. The space follows the model: ceiling top at 6.17 m, roof at 40 degrees.
(function (root) {
  const RZ = 4.775, A = 40 * Math.PI / 180, TAN = Math.tan(A), C = Math.cos(A), S = Math.sin(A), H0 = Raise.H, RT = 8.34 + H0, Y = 5.945 + H0, UP = 3.18, X0 = .49, X1 = 13.5;
  const HOLE = [4.82, 5.62, 3.54, 4.74], CEIL = 5.70 + H0, MX = 5.22, TILT = 68 * Math.PI / 180, RUN = Math.tan(TILT), TOP = 4.675; // hatch; its hinge is on the south side
  const inner = z => RT - .42 / C - TAN * Math.abs(z - RZ), half = (RT - .345 / C - Y) / TAN;
  const inHole = (x, z) => x > HOLE[0] && x < HOLE[1] && z > HOLE[2] && z < HOLE[3], onLadder = (x, z) => Math.abs(x - MX) < .25 && z > TOP - (CEIL - UP) / RUN && z < HOLE[3];
  const ramp = z => Math.min(CEIL, CEIL - (TOP - z) * RUN), under = (x, z) => x > X0 && x < X1 && Math.abs(z - RZ) < half;
  const BULBS = [2.3, 5.9, 9.2, 12.2];

  root.Attic = {
    Y, HOLE, CEIL, MX, inner, inHole, onLadder, ramp, under,
    room: { id: 'attic', name: 'Attic', pl: 'Strych', note: 'up to 1.85 m high', area: '', floor: 2, rect: [X0, RZ - half, X1, RZ + half], go: [6.3, 4.95, 90], lamps: [] },
    // dress(kind, uniforms, colour) makes a material; soak(part) gives a part the light of the landing ceiling; patch = the piece of ceiling to replace, [x0, x1, z0, z1]
    build(U, dress, soak, patch, solids) {
      const all = new THREE.Group(), stored = new THREE.Group(), hits = [], UA = { ...U, uLamp: { value: new THREE.Color('#ffdcb4').multiplyScalar(.62) } }; // its own bulbs, on at any hour, as there is no window
      const glow = (x, y, z, nx, ny, nz) => { // light of the bulbs, as baked light
        let e = .30 + .10 * ny; for (const b of BULBS) { const dx = b - x, dy = 7.42 + H0 - y, dz = RZ - z, d = dx * dx + dy * dy + dz * dz, l = Math.sqrt(d) || 1; e += 1.9 * Math.max(0, (dx * nx + dy * ny + dz * nz) / l * .85 + .15) / (d + .45); } return Math.sqrt(Math.min(e, 4.6) / 5); };
      const mesh = (p, mat, bk, to) => { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p.pos, 3], ['normal', p.nor, 3], ['uv', p.uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setAttribute('bk', bk); g.setIndex(p.idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.layers.enable(1); to.add(m); hits.push(m); return m; };
      const lit = p => { const n = p.pos.length / 3, b = new Float32Array(n * 2); for (let i = 0; i < n; i++) b[i * 2 + 1] = glow(...p.pos.slice(i * 3, i * 3 + 3), ...p.nor.slice(i * 3, i * 3 + 3)); return new THREE.BufferAttribute(b, 2); };
      const LOOKS = { boards: ['oak', '#e2c79c'], rafter: ['oak', '#c49c68'], wood: ['wood', '#dccbb0'], plaster: ['plaster', '#d9d6cf'] }, mats = { joint: Look.surface('black', UA, {}, { color: '#1a130c', roughness: 1 }), pipe: Look.surface('steel', UA, {}, { color: '#878c90', roughness: .5, metalness: 0 }) }, put = (K, to) => { for (const p of K.parts.values()) { if (p.mat !== 'plaster') p.uv = Look.grain(p); mesh(p, mats[p.mat] ??= dress(LOOKS[p.mat]?.[0] || p.mat, UA, LOOKS[p.mat]?.[1]), lit(p), to); } };

      /* ---------- the space ---------- */
      const K = Kit(); K.group('a');
      const slope = s => (u, v, t) => [u, RT - v * S - t * C, RZ + s * (v * C - t * S)], from = t => t * TAN, to = t => (RT - t * C - Y) / S;
      K.panel((x, z) => [x, Y, z], [0, 1, 0], 'wood', K.cuts([X0, X1, HOLE[0], HOLE[1]], .3), K.cuts([RZ - half, RZ + half, HOLE[2], HOLE[3]], .3), [HOLE]);
      for (const s of [-1, 1]) {
        const map = slope(s), n = [0, -C, -s * S];
        for (let i = 0; from(.345) + i * .19 < to(.345); i++) { const a = from(.345) + i * .19, b = Math.min(to(.345), a + .184); K.panel((u, v) => map(u, v, .345), n, 'boards', K.cuts([X0, X1], .4), [a, (a + b) / 2, b], [], null, (u, v) => [u, v]); } // roof boards, one by one, with a dark joint between
        K.panel((u, v) => map(u, v, .340), n, 'joint', K.cuts([X0, X1], 2), K.cuts([from(.34), to(.34)], 1), []);
        for (let x = .62; x < 13.5; x += .858) { const t0 = .345, t1 = .42, a = x - .04, b = x + .04, V = K.cuts([from(t1), to(t1)], .25); K.panel((u, v) => map(u, v, t1), n, 'rafter', [a, b], V, [], null, (u, v) => [v, u]); for (const [e, d] of [[a, -1], [b, 1]]) K.panel((t, v) => map(e, v, t), [d, 0, 0], 'rafter', [t0, t1], V, [], null, (t, v) => [v, t]); }
      }
      for (const [x, d] of [[X0 + .004, 1], [X1 - .004, -1]]) { const h = z => Math.max(Y + .001, RT - .345 / C - TAN * Math.abs(z - RZ)); K.panel((z, y) => [x, y, z], [d, 0, 0], 'plaster', K.cuts([RZ - half, RZ, RZ + half], .25), K.cuts([Y, 7.89 + H0], .25), [], h); }
      // vent pipes on their way to the roof; the one above the hatch steps aside
      for (const x of [2.3, 2.6, 4.35, 4.65, 10.35, 10.62]) K.cyl(x, 4.25, Y, 7.5 + H0, .055, .055, 'pipe', { n: 18 });
      K.rod([4.66, Y, 4.42], [4.66, 6.9 + H0, 4.42], .055, 'pipe', 16); K.rod([4.66, 6.88 + H0, 4.42], [4.95, 7.32 + H0, 4.25], .055, 'pipe', 16); K.rod([4.95, 7.3 + H0, 4.25], [4.95, 7.6 + H0, 4.25], .055, 'pipe', 16);
      for (const x of [2.3, 2.6, 4.35, 4.65, 10.35, 10.62]) solids.push({ x0: x - .05, x1: x + .05, z0: 4.2, z1: x === 4.65 ? 4.47 : 4.3, y0: Y, y1: 7.6 + H0, group: 'r' });
      for (const x of [[0, X0], [X1, 13.99]]) solids.push({ x0: x[0], x1: x[1], z0: 0, z1: 9.55, y0: Y + .1, y1: 8 + H0, wall: true, group: 'r' });
      // boards lining the hatch, standing a little proud of the floor
      const [a, b, c, d] = HOLE, y1 = Y + .02; K.box(a - .022, CEIL, c - .022, a, y1, d + .022, 'rafter'); K.box(b, CEIL, c - .022, b + .022, y1, d + .022, 'rafter'); K.box(a, CEIL, c - .022, b, y1, c, 'rafter'); K.box(a, CEIL, d, b, y1, d + .022, 'rafter');
      put(K, all);
      // bulbs on a cable along the ridge
      const wire = Look.surface('black', UA, {}, { color: '#1b1c1d', roughness: .6 }), bulb = new THREE.MeshStandardMaterial({ color: '#fff2dc', emissive: '#ffd9a0', emissiveIntensity: 5 }), B = Kit(); B.rod([X0, 7.70 + H0, RZ], [X1, 7.70 + H0, RZ], .005, 'black', 6); for (const x of BULBS) { B.rod([x, 7.70 + H0, RZ], [x, 7.56 + H0, RZ], .004, 'black', 6); B.cyl(x, RZ, 7.50 + H0, 7.565 + H0, .018, .016, 'black'); }
      for (const p of B.parts.values()) mesh(p, wire, lit(p), all);
      { const g = new THREE.SphereGeometry(.032, 16, 12), n = g.attributes.position.count; g.setAttribute('bk', new THREE.BufferAttribute(new Float32Array(n * 2).fill(.5), 2)); const m = Look.surface('lamp', UA, {}, { color: '#fff2dc', emissive: '#ffd49a', emissiveIntensity: 4 }); bulb.dispose(); for (const x of BULBS) { const o = new THREE.Mesh(g, m); o.position.set(x, 7.475 + H0, RZ); all.add(o); } }

      /* ---------- things people keep in an attic, along the low sides ---------- */
      const G = Kit(); G.group('a'); const crate = (x, z, w, h, l, turn, y = Y) => G.at(x, z, turn, () => { G.box(-w / 2, 0, -l / 2, w / 2, h, l / 2, 'card', { seg: .25 }); G.box(-w / 2 - .001, h * .72, -.03, w / 2 + .001, h + .002, .03, 'cream', { seg: .3 }); }, y);
      crate(7.4, 3.45, .55, .40, .40, 4); crate(8.05, 3.42, .45, .34, .42, -8); crate(7.45, 3.47, .40, .24, .32, 12, Y + .40); crate(9.7, 6.12, .60, .42, .42, 3); crate(10.35, 6.1, .42, .36, .42, -11); crate(1.35, 3.42, .5, .38, .4, 7); crate(1.3, 6.1, .56, .42, .42, -5); crate(1.95, 6.13, .42, .3, .4, 9); crate(12.6, 3.5, .6, .42, .42, -4); crate(12.65, 3.5, .42, .22, .34, 8, Y + .42);
      G.at(9.2, 3.4, 5, () => { G.rbox(-.38, .02, -.24, .38, .24, .24, .03, 'fabric2'); G.rbox(-.30, .24, -.2, .30, .42, .2, .03, 'terr'); G.box(-.07, .1, .24, .07, .13, .265, 'black'); G.box(-.06, .31, .2, .06, .335, .222, 'black'); }, Y); // suitcases
      G.at(11.3, 3.42, -3, () => { G.box(-.45, 0, -.25, .45, .42, .25, 'oak', { seg: .3 }); for (const x of [-.32, .32]) G.box(x - .025, -.001, -.256, x + .025, .427, .256, 'dark', { seg: .3 }); G.box(-.04, .28, .25, .04, .36, .262, 'steel'); }, Y); // old chest
      G.rod([6.6, Y + .11, 6.18], [8.9, Y + .11, 6.3], .11, 'rug', 18); G.rod([6.7, Y + .09, 5.98], [8.5, Y + .09, 6.04], .085, 'linen', 18); // rolled carpets
      G.at(3.6, 6.08, 12, () => { G.box(-.2, .42, -.2, .2, .45, .2, 'oak'); for (const x of [-.18, .15]) for (const z of [-.18, .15]) G.box(x, 0, z, x + .03, .42, z + .03, 'oak'); for (const x of [-.18, .15]) G.box(x, .45, -.2, x + .03, .60, -.17, 'oak'); G.box(-.18, .52, -.2, .18, .59, -.175, 'oak'); }, Y); // low chair
      G.at(11.9, 6.12, 2, () => { G.box(-.6, 0, -.14, .6, .26, .14, 'card', { seg: .3 }); G.box(-.601, .07, -.141, .601, .19, .141, 'red', { seg: .3 }); }, Y); // Christmas tree in its box
      put(G, stored); all.add(stored);

      /* ---------- hatch and ladder ---------- */
      const N = Kit(); N.group('r'); const [p0, p1, q0, q1] = patch, e = .004; N.panel((x, z) => [x, CEIL, z], [0, -1, 0], 'plaster', N.cuts([p0 - e, p1 + e, a, b], .25), N.cuts([q0 - e, q1 + e, c, d], .25), [HOLE]);
      for (const [u0, u1, v0, v1] of [[a - .06, b + .06, c - .06, c], [a - .06, b + .06, d, d + .06], [a - .06, a, c, d], [b, b + .06, c, d]]) N.box(u0, CEIL - .005, v0, u1, CEIL + .002, v1, 'white');
      for (const p of N.parts.values()) mesh(p, dress(p.mat, U), soak(p), all);
      const pine = Look.surface('oak', U, {}, { color: '#d3b07c', roughness: .55 }), white = dress('doorw', U), metal = Look.surface('steel', U, {}, { color: '#b9bdc0', roughness: .35, metalness: .7 });
      const part = (g, m, to, x, y, z) => { g.translate(x, y, z); const n = g.attributes.position.count, k = new Float32Array(n * 2), o = g.attributes.normal; for (let i = 0; i < n; i++) { k[i * 2] = .058; k[i * 2 + 1] = .60 + .06 * o.getY(i) - .08 * o.getX(i); } g.setAttribute('bk', new THREE.BufferAttribute(k, 2)); const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.layers.enable(1); q.userData.climb = true; to.add(q); hits.push(q); };
      // in ladder space the ladder runs towards -z and its climbing side faces +y
      const leaf = new THREE.Group(), mid = new THREE.Group(), low = new THREE.Group(), H = .085, L1 = 1.04, L2 = .92, L3 = 1.04; leaf.position.set(MX, CEIL, d); all.add(leaf); mid.position.set(0, .03 + H, -L1); leaf.add(mid); low.position.set(0, -H, -L2); mid.add(low);
      part(new THREE.BoxGeometry(b - a + .002, .024, d - c + .002), white, leaf, 0, .012, -(d - c) / 2); part(new THREE.CylinderGeometry(.012, .012, .05, 12), metal, leaf, 0, -.02, -1.08);
      const run = (to, y, s0, s1, base) => { for (const x of [-.235, .235]) part(new THREE.BoxGeometry(.028, H - .012, s1 - s0 - .012), pine, to, x, y + H / 2, -(s0 + s1) / 2 + base); for (let k = 1; k < 11; k++) { const s = (CEIL - UP - .252 * k) / Math.sin(TILT); if (s > s0 && s < s1) part(new THREE.BoxGeometry(.45, .022, .085).rotateX(TILT), pine, to, 0, y + H / 2, -s + base); } };
      run(leaf, .03, .06, L1, 0); run(mid, -H, L1, L1 + L2, L1); run(low, 0, L1 + L2, L1 + L2 + L3, L1 + L2);
      for (const x of [-.255, .255]) { part(new THREE.CylinderGeometry(.02, .02, .012, 14).rotateZ(Math.PI / 2), metal, mid, x, 0, 0); part(new THREE.CylinderGeometry(.02, .02, .012, 14).rotateZ(Math.PI / 2), metal, low, x, 0, 0); }
      const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, ladder = { t: 0, want: 0, pose() { const t = ladder.t, k = 1 - ease((t - .42) / .58); leaf.rotation.x = -TILT * ease(t / .5); mid.rotation.x = Math.PI * k; low.rotation.x = -Math.PI * k; } }; ladder.pose();
      return { all, stored, hits, ladder };
    }
  };
})(self);
