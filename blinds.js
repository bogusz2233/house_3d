// Outside shading from the quotation: venetian blinds on the kitchen window and the two ways out of the living room, roller shutters on the eight other wall windows.
// The boxes sit in the wall above the openings. All of them move together (S.blinds: 0 up, .5 half, 1 down); one over a door also goes up when you come near it.
(function (root) {
  const UP = 3.18, W = 13.99, D = 9.55;
  // along: axis of the wall, face: outer face of the wall, out: where it faces, frame: depth of the window frame behind that face, a..b, y0..y1: the opening, door: where the door in it stands
  const LIST = [
    { n: 'kitchen', kind: 'slats', along: 0, face: 0, out: -1, a: 1.04, b: 2.83, y0: .9, y1: 2.4, g: 'g' },
    { n: 'living, side door', kind: 'slats', along: 2, face: 0, out: -1, a: 3.88, b: 5.66, y0: 0, y1: 2.4, g: 'g', door: 'Side terrace door' },
    { n: 'living, terrace', kind: 'slats', along: 0, face: D, out: 1, a: 1.42, b: 4.29, y0: 0, y1: 2.4, g: 'g', door: 'Terrace door' },
    { n: 'study', kind: 'roller', along: 0, face: D, out: 1, a: 6.07, b: 7.87, y0: .9, y1: 2.4, g: 'g' },
    { n: 'wc', kind: 'roller', along: 0, face: .80, out: -1, frame: .15, a: 5.91, b: 6.60, y0: .9, y1: 2.1, g: 'g' },
    { n: 'boiler', kind: 'roller', along: 0, face: D, out: 1, a: 11.59, b: 12.49, y0: .9, y1: 2.4, g: 'g' },
    { n: 'garage', kind: 'roller', along: 2, face: W, out: 1, a: 5.50, b: 6.50, y0: 1.55, y1: 2.12, g: 'g' },
    { n: 'bedroom 1.6', kind: 'roller', along: 2, face: 0, out: -1, a: 2.36, b: 4.16, y0: UP, y1: 5.18, g: 'u', door: 'Balcony door' },
    { n: 'bedroom 1.5', kind: 'roller', along: 2, face: 0, out: -1, a: 5.61, b: 7.41, y0: UP, y1: 5.18, g: 'u', door: 'Balcony door' },
    { n: 'bedroom 1.8', kind: 'roller', along: 2, face: W, out: 1, a: 2.26, b: 4.06, y0: UP, y1: 5.18, g: 'u' },
    { n: 'bedroom 1.2', kind: 'roller', along: 2, face: W, out: 1, a: 5.51, b: 7.31, y0: UP, y1: 5.18, g: 'u' }];
  const LATH = .037, SLAT = .072, WIDE = .08, SHUT = 1.15; // height of a roller lath, distance and width of the slats, tilt of closed slats
  const SLATTED = ['living', 'kitchen', 'corridor'], ROLLED = ['study', 'wc', 'garage', 'boiler', 'bed12', 'bed15', 'bed16', 'bed18'];
  root.Blinds = {
    LIST,
    // how much of the baked daylight is left in the rooms: x behind slats, y behind rollers
    shader: `uniform vec2 uBlind;
float shade(vec3 p){if((p.x>5.15&&p.x<9.05&&p.z<1.02&&p.y<3.)||p.x<.28||p.x>13.71||p.z<.28||p.z>9.27||p.y>5.95)return 1.;
  if(p.y<3.)return p.x<4.7||(p.x<7.2&&p.z>3.2&&p.z<6.3)?uBlind.x:p.x>9.3||p.z>6.4||(p.x<7.2&&p.z<3.2)?uBlind.y:1.;
  return p.x<4.4||(p.x>9.1&&p.z>5.17)||(p.x>9.65&&p.z<5.17)?uBlind.y:1.;}\n`,
    build(U, parts, light, material, doors) {
      const meshes = [], buf = {}, near = LIST.map(() => []), across = s => 2 - s.along;
      if (light) { let o = 0; for (const p of parts) { const n = p.pos.length / 3; if ('gu'.includes(p.group) && ['render', 'concrete', 'clad'].includes(p.mat)) for (let i = 0; i < n; i++) LIST.forEach((s, k) => { const P = p.pos, c = P[i * 3 + across(s)], u = P[i * 3 + s.along], y = P[i * 3 + 1], l = light[(o + i) * 2]; if (p.group === s.g && l > 8 && p.nor[i * 3 + across(s)] * s.out > .9 && Math.abs(c - s.face) < .04 && u > s.a - .6 && u < s.b + .6 && y > s.y0 - .6 && y < s.y1 + .6) near[k].push([u, y, l, light[(o + i) * 2 + 1]]); }); o += n; } }
      const all = LIST.map((s, k) => {
        const B = buf[s.g] ??= { P: [], N: [], T: [], L: [], I: [], list: [] }, first = B.P.length / 3, frame = s.frame || .19, slats = s.kind === 'slats', d = frame - (slats ? .085 : .05);
        const low = s.y0 + (s.y0 > .3 && s.y0 < 3 ? .035 : .012), H = s.y1 - low, w = { ...s, d, low, H, first, h: 0, tilt: 0, rows: [] };
        const at = (u, y, q) => { const c = s.face - s.out * q; return s.along ? [c, y, u] : [u, y, c]; }, dir = (y, q) => s.along ? [-s.out * q, y, 0] : [0, y, -s.out * q]; // q: depth behind the face of the wall
        const glow = (u, y, inside) => { let t = 1e-9, a = 110e-9, b = 10e-9; for (const q of near[k]) { const e = 1 / ((q[0] - u) ** 2 + (q[1] - y) ** 2 + .03) ** 2; t += e; a += e * q[2]; b += e * q[3]; } return inside ? [a / t * .55, 105] : [a / t * .94, b / t]; };
        const put = (u, y, q, n, inside, k = 1) => { const g = glow(u, y, inside); B.P.push(...at(u, y, q)); B.N.push(...n); B.T.push(u, y); B.L.push(g[0] * k, g[1] * k); return B.P.length / 3 - 1; };
        const face = (i, j, k) => { const V = i => B.P.slice(i * 3, i * 3 + 3), a = V(i), b = V(j), c = V(k), e = b.map((v, t) => v - a[t]), f = c.map((v, t) => v - a[t]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], m = B.N.slice(i * 3, i * 3 + 3); n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? B.I.push(i, j, k) : B.I.push(i, k, j); };
        const strip = (u0, u1, pts, inside) => { const q = []; for (const [y, e, n, k] of pts) q.push(put(u0, y, e, n, inside, k), put(u1, y, e, n, inside, k)); for (let i = 0; i < q.length - 2; i += 2) { face(q[i], q[i + 1], q[i + 2]); face(q[i + 1], q[i + 3], q[i + 2]); } };
        const box = (u0, u1, y0, y1, q0, q1) => { strip(u0, u1, [[y0, q0, dir(0, -1)], [y1, q0, dir(0, -1)]]); strip(u0, u1, [[y0, q1, dir(0, 1)], [y1, q1, dir(0, 1)]], true); strip(u0, u1, [[y0, q0, dir(-1, 0)], [y0, q1, dir(-1, 0)]]); strip(u0, u1, [[y1, q0, dir(1, 0)], [y1, q1, dir(1, 0)]]);
          for (const [u, e] of [[u0, -1], [u1, 1]]) { const n = s.along ? [0, 0, e] : [e, 0, 0], v = [[y0, q0], [y0, q1], [y1, q1], [y1, q0]].map(([y, q]) => put(u, y, q, n)); face(v[0], v[1], v[2]); face(v[0], v[2], v[3]); } };
        // rails on both sides of the opening
        const R = slats ? [.020, d - .014, d + .014] : [.032, d - .012, frame]; for (const [u0, u1] of [[s.a, s.a + R[0]], [s.b - R[0], s.b]]) box(u0, u1, low - .01, s.y1, R[1], R[2]);
        const u0 = s.a + (slats ? .024 : .012), u1 = s.b - (slats ? .024 : .012), row = (f, i) => { const a = B.P.length / 3; f(); w.rows.push({ i, a, b: B.P.length / 3 }); };
        row(() => slats ? box(u0, u1, low, low + .022, d - .035, d + .035) : box(u0, u1, low, low + .05, d - .008, d + .008), -1); // bottom bar
        if (slats) { w.count = Math.floor((H - .07) / SLAT); for (let i = 0; i < w.count; i++) { const y = s.y1 - .045 - i * SLAT; row(() => { for (const e of [1, -1]) strip(u0, u1, [-1, 0, 1].map(t => [y + (t ? 0 : .006) + e * .0008, d + t * WIDE / 2, dir(e * .97, t * e * .24), e > 0 ? 1 : .8]), e < 0); }, i); } }
        else { w.count = Math.ceil((H - .05) / LATH); for (let i = 0; i < w.count; i++) { const y = low + .05 + i * LATH; row(() => { for (const e of [-1, 1]) strip(u0, u1, [[y, d + e * .003, dir(-.5, e * .87), .72], [y + LATH * .25, d + e * .007, dir(-.1, e), 1], [y + LATH * .75, d + e * .007, dir(.1, e), 1], [y + LATH, d + e * .003, dir(.5, e * .87), .72]], e > 0); }, i); } }
        w.P0 = B.P.slice(first * 3); w.N0 = B.N.slice(first * 3); B.list.push(w);
        w.at = s.along ? [s.face, (s.a + s.b) / 2] : [(s.a + s.b) / 2, s.face]; return w;
      });
      for (const g in buf) { const B = buf[g], G = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); G.setAttribute('position', F(B.P, 3)); G.setAttribute('normal', F(B.N, 3)); G.setAttribute('uv', F(B.T, 2)); G.setAttribute('bk', new THREE.BufferAttribute(Uint8Array.from(B.L, v => Math.min(255, v)), 2, true)); G.setIndex(B.I);
        const m = new THREE.Mesh(G, material('blind')); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.layers.enable(1); m.userData.group = g; meshes.push(m); for (const w of B.list) w.G = G; }
      // put one of them at the height h (0 up .. 1 down) and the slats at their tilt
      const pose = w => {
        const P = w.G.attributes.position, N = w.G.attributes.normal, slats = w.kind === 'slats', bar = slats ? .03 : .05, yb = w.y1 - bar - w.h * (w.H - bar), c = Math.cos(w.tilt), s = Math.sin(w.tilt), X = across(w);
        for (const r of w.rows) {
          const top = w.y1 + (slats ? .30 : .04), y = r.i < 0 ? 0 : slats ? Math.min(top, Math.max(w.y1 - .045 - r.i * SLAT, yb + .03 + (w.count - 1 - r.i) * .007)) : 0, y0 = w.y1 - .045 - r.i * SLAT;
          for (let i = r.a; i < r.b; i++) { const k = (i - w.first) * 3, v = w.P0[k + 1];
            if (r.i < 0) P.array[i * 3 + 1] = v + yb - w.low;
            else if (!slats) P.array[i * 3 + 1] = Math.min(top, v + yb - w.low);
            else { const mid = w.face - w.out * w.d, q = (w.P0[k + X] - mid) * w.out, e = v - y0, nq = w.N0[k + X] * w.out, ny = w.N0[k + 1]; // outer edge goes down
              P.array[i * 3 + X] = mid + w.out * (q * c + e * s); P.array[i * 3 + 1] = y + e * c - q * s; N.array[i * 3 + X] = w.out * (nq * c + ny * s); N.array[i * 3 + 1] = ny * c - nq * s; } }
        }
        P.needsUpdate = N.needsUpdate = true;
      };
      const aim = (w, S, me, walk) => { const lift = w.door && walk && Math.abs(me.y - w.y0) < 1 && Math.hypot(me.x - w.at[0], me.z - w.at[1]) < (w.up ? 3 : 2.3); w.up = !!lift; return lift ? [0, 0] : w.kind === 'slats' ? [S ? 1 : 0, S > .5 ? SHUT : S ? .25 : 0] : [S, 0]; };
      const go = (v, to, by) => v < to ? Math.min(to, v + by) : Math.max(to, v - by);
      const left = () => { const f = (kind, half) => { const l = all.filter(w => w.kind === kind), m = l.reduce((s, w) => s + w.h * (half ? .3 + .5 * w.tilt / SHUT : 1), 0) / l.length; return 1 - m * (half ? .9 : .95); }; U.uBlind.value.set(f('slats', true), f('roller')); };
      return { meshes, all,
        // one step of dt seconds; true while something moves. Slats lie flat while a blind travels
        step(dt, S, me, walk) { let on = false; for (const w of all) { const [h, t] = aim(w, S, me, walk); if (w.h === h && w.tilt === t) continue; on = true; if (w.h !== h) { if (w.tilt > 0) w.tilt = go(w.tilt, 0, dt * 2.5); else w.h = go(w.h, h, dt * (w.up ? .9 : .45)); } else w.tilt = go(w.tilt, t, dt * 1.5); pose(w); } if (on) left(); return on; },
        jump(S, me, walk) { for (const w of all) { [w.h, w.tilt] = aim(w, S, me, walk); pose(w); } left(); },
        day: id => SLATTED.includes(id) ? U.uBlind.value.x : ROLLED.includes(id) ? U.uBlind.value.y : 1 };
    }
  };
})(self);
