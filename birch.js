// The six birches at the back of the yard. Where they stand was worked out from two photos taken from opposite sides, with the detached garage, the south fence and the terrace door as fixed points.
// White peeling bark, black furrowed feet, hanging twigs. Green in June, bare in March, a few last leaves in December.
(function (root) {
  const G = -.2, TAU = Math.PI * 2;
  // x, z, height, trunk radius, lean in metres per metre [x, z], height of the fork (0 = none)
  const TREES = [
    [9.27, 17.63, 10.2, .125, [.055, -.070], 2.3], [5.31, 17.71, 10.0, .115, [.065, -.085], 1.7], [2.58, 17.70, 11.2, .130, [.018, -.022], 0],
    [7.50, 22.31, 11.0, .150, [.010, .012], 0], [3.87, 22.16, 9.6, .095, [-.040, .055], 0], [0.53, 22.38, 10.6, .120, [-.060, .078], 0]
  ];
  // drawn trees that are left out: those that stood in the same place, and all outside the boundary fence
  const PLOT = [-10.5, 19.3, -5.65, 27.3], outside = (x, z) => x < PLOT[0] || x > PLOT[1] || z < PLOT[2] || z > PLOT[3];
  const OLD = [[4.5, 24.6], [10.2, 21.5]], old = (x, z) => outside(x, z) || OLD.some(([a, b]) => Math.hypot(x - a, z - b) < 2.4);

  root.Birches = {
    TREES,
    gone(p) { return p.group === 's' && /^(leaf|trunk)/.test(p.mat) ? T => T.every(v => old(p.pos[v * 3], p.pos[v * 3 + 2])) : null; }, old,
    tidy(solids) { for (let i = solids.length - 1; i >= 0; i--) { const s = solids[i]; if (s.x1 - s.x0 < .31 && s.z1 - s.z0 < .31 && old((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2)) solids.splice(i, 1); } for (const [x, z, , r] of TREES) solids.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: G, y1: 2, wall: false, group: 's' }); },
    build(U, texture, sprays, small) {
      let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all = new THREE.Group();
      const buf = () => ({ P: [], N: [], T: [], C: [], B: [], I: [] }), low = buf(), wood = buf(), leaves = buf(), last = buf();
      const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
      // a tapering tube along points; ring(i, angle) may swell it; tint(i) gives the colour, sky(i) the daylight
      const tube = (o, pts, rad, n, tint, sky, vv, ring) => {
        let side = null; const st = o.P.length / 3; pts.forEach((p, i) => { const d = norm(add(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)], -1)); if (!side) side = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); side = norm(add(side, d, -(side[0] * d[0] + side[1] * d[1] + side[2] * d[2]))); const up = cross(side, d), c = tint(i), s = sky(i);
          for (let k = 0; k <= n; k++) { const a = k / n * TAU, m = [0, 1, 2].map(j => side[j] * Math.cos(a) + up[j] * Math.sin(a)), r = rad[i] * (ring ? ring(i, a) : 1); o.P.push(...add(p, m, r)); o.N.push(...m); o.T.push(k / n, vv(i)); o.C.push(...c); o.B.push(s * (.88 + .12 * m[1]), 0); } });
        for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const a = st + i * (n + 1) + k, b = a + n + 1; o.I.push(a, a + 1, b, a + 1, b + 1, b); }
      };
      const WHITE = [1, 1, 1], DARK = [.25, .17, .15], mixc = k => WHITE.map((v, i) => v + (DARK[i] - v) * k), ends = [];
      // a branch: leaves in a direction, bends up, then its thin end hangs down
      const branch = (from, dir, len, r, steps, hang) => { const pts = [from]; let d = dir; for (let i = 1; i <= steps; i++) { const t = i / steps; d = norm([d[0] + (R() - .5) * .22, d[1] + (t < .5 ? .05 : 0) - hang * t * t, d[2] + (R() - .5) * .22]); pts.push(add(pts[i - 1], d, len / steps)); } return { pts, rad: pts.map((_, i) => Math.max(.0028, r * (1 - i / steps) ** .8)) }; };
      const at = (b, t) => { const k = Math.min(b.pts.length - 1.001, t * (b.pts.length - 1)), i = Math.floor(k), f = k - i; return { p: b.pts[i].map((v, j) => v + (b.pts[i + 1][j] - v) * f), d: norm(add(b.pts[i + 1], b.pts[i], -1)), r: b.rad[i] + (b.rad[i + 1] - b.rad[i]) * f }; };

      TREES.forEach(([x, z, h, r0, lean, fork], id) => {
        const ph = R() * 6, bend = y => .10 * Math.sin(y * .55 + ph) - .10 * Math.sin(ph), axis = y => [x + lean[0] * y * (1 - y / (2.2 * h)) + bend(y) * .8, G + y, z + lean[1] * y * (1 - y / (2.2 * h)) + bend(y + 2) * .7 - .07 * (Math.sin(ph + 1.1) - Math.sin(ph))];
        const base = axis(0), foot = y => { const a = axis(y); return [a[0] - base[0] + x, a[1], a[2] - base[2] + z]; }, rad = y => r0 * (1 - .93 * (y / h) ** .85);
        // foot of the trunk: two metres with dark furrows, wider at the ground
        const Y = [0, .06, .14, .26, .42, .65, .95, 1.3, 1.65, 2], lobes = [R() * 6, R() * 6];
        tube(low, Y.map(foot), Y.map(rad), 16, () => WHITE, i => .80 + .12 * Math.min(1, Y[i] / 1.2), i => Y[i], (i, a) => { const e = Math.exp(-Y[i] / .16); return 1 + e * (.32 + .22 * Math.sin(a * 3 + lobes[0]) + .10 * Math.sin(a * 5 + lobes[1])) + .02 * Math.sin(a * 4 + Y[i] * 3); });
        const stems = [], S = [2]; while (S[S.length - 1] < h - .3) S.push(Math.min(h, S[S.length - 1] + .45)); if (S[S.length - 1] < h) S.push(h);
        stems.push({ f: foot, r: rad, y0: 2, y1: h });
        tube(wood, S.map(foot), S.map(rad), 12, i => mixc(Math.max(0, (S[i] / h - .72) / .28)), () => .92, i => S[i]);
        if (fork) { const o = foot(fork), a = Math.atan2(-lean[1], -lean[0]) + .4, f2 = y => { const t = y - fork, m = foot(y), q = .30 * t * Math.exp(-t * .16) * .62; return [m[0] + Math.cos(a) * q, m[1], m[2] + Math.sin(a) * q]; }, r2 = y => rad(fork) * .80 * (1 - .95 * ((y - fork) / (h * .94 - fork)) ** .85), Q = [fork - .12]; while (Q[Q.length - 1] < h * .94 - .2) Q.push(Math.min(h * .94, Q[Q.length - 1] + .4)); f2(fork); tube(wood, Q.map(y => f2(Math.max(fork, y)).map((v, i) => i === 1 ? G + y : v)), Q.map(y => r2(Math.max(fork, y))), 10, i => mixc(Math.max(0, (Q[i] / h - .68) / .28)), () => .92, i => Q[i]); stems.push({ f: f2, r: r2, y0: fork + .5, y1: h * .94 }); }
        for (const s of stems) { const n = Math.round((small ? 21 : 27) * (stems.length > 1 ? .68 : 1)); let a = R() * 6;
          for (let i = 0; i < n; i++) { const t = (i + R() * .6) / n, y = Math.max(s.y0, 2.0) + (s.y1 - .25 - Math.max(s.y0, 2.0)) * t, el = .55 + t * .45 + R() * .25, L = (.85 + 2.15 * Math.sin(Math.PI * Math.min(1, .20 + t * .72)) ** 1.2) * (.75 + R() * .5) * h / 11; a += 2.4 + (R() - .5) * .5;
            const rr = Math.min(.034, s.r(y) * .52), b = branch(s.f(y), norm([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]), L, rr, 7, .55); tube(wood, b.pts, b.rad, 5, k => mixc(Math.min(1, Math.max(0, 1.25 - b.rad[k] / .017))), () => .90, k => y + k * .2);
            const m = Math.round((small ? 5 : 7) * (.6 + L / 3)); for (let j = 0; j < m; j++) { const q = at(b, .22 + .78 * (j + R() * .8) / m), w = R() * TAU, o = norm(add(q.d, [Math.cos(w), .1 + R() * .4, Math.sin(w)], .85)), c = branch(q.p, o, .45 + R() * .75, Math.min(.0085, q.r * .7), 4, .95); tube(wood, c.pts, c.rad, 3, () => DARK, () => .88, k => k * .1);
              const e = small ? 2 : 3; for (let g = 0; g < e; g++) { const v = at(c, .35 + .65 * (g + R()) / e), u = R() * TAU, tw = branch(v.p, norm([v.d[0] + Math.cos(u) * .6, v.d[1] - .1, v.d[2] + Math.sin(u) * .6]), .40 + R() * .65, .0036, 3, 1.5); tw.rad[3] = .0022; tube(wood, tw.pts, tw.rad, 3, () => DARK, () => .88, k => k * .1); ends.push([tw, id, foot(h * .62), h]); } } } }
      });
      // leaves in summer: loose sprays along the hanging twigs
      const quad = (o, p, X, Y, s, n, c, sky) => { const st = o.P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { o.P.push(...add(add(p, X, u * s), Y, v * s)); o.N.push(...n); o.T.push(u * .5 + .5, v * .5 + .5); o.C.push(...c); o.B.push(sky, 0); } o.I.push(st, st + 1, st + 2, st, st + 2, st + 3); };
      const spin = () => { const n = norm([R() - .5, R() - .5, R() - .5]), X = norm(cross(n, [.3, .9, .2])); return [n, X, cross(n, X)]; };
      for (const [tw, id, mid, h] of ends) {
        for (let k = 0; k < 4; k++) { const q = at(tw, .12 + .85 * (k + R()) / 4), [, X, Y] = spin(), o = add(q.p, mid, -1), d = Math.min(1, Math.hypot(o[0] / 2.2, o[1] / (h * .4), o[2] / 2.2)), t = (.78 + .30 * d) * (.88 + R() * .24), w = R() * .12; quad(leaves, q.p, X, Y, (small ? .115 : .095) + R() * .055, norm(add(norm([o[0], o[1] * .5 + .5, o[2]]), [R() - .5, R() - .5, R() - .5], .8)), [t * (1.02 + w), t * 1.04, t * (.80 - w)], .62 + .30 * d); }
        if (R() < .30) { const q = at(tw, .3 + R() * .7), [n, X, Y] = spin(), g = .8 + R() * .5; quad(last, add(q.p, [0, -.025, 0]), norm(add(X, Y)), norm(add(X, Y, -1)), .015 + R() * .008, n, R() < .35 ? [1.15 * g, .78 * g, .26 * g] : [.62 * g, .40 * g, .22 * g], .88); }
      }
      const mesh = (o, m, cast = true) => { const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(o.P, 3)); g.setAttribute('normal', F(o.N, 3)); g.setAttribute('uv', F(o.T, 2)); g.setAttribute('color', F(o.C, 3)); g.setAttribute('bk', F(o.B, 2)); g.setIndex(o.I); const x = new THREE.Mesh(g, m); x.castShadow = cast; x.receiveShadow = true; all.add(x); return x; };
      const feet = mesh(low, Look.surface('trunk', U, texture('birchlow'), { vertexColors: true, roughness: .9 })); feet.layers.enable(1);
      mesh(wood, Look.surface('trunk', U, texture('birch'), { vertexColors: true, roughness: .85 })).layers.enable(1);
      const green = mesh(leaves, sprays('#ffffff')), few = mesh(last, Look.surface('leaf', U, {}, { color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, roughness: .8 }));
      return { all, feet, season(s) { green.visible = s === 'jun'; few.visible = s === 'dec'; }, count: () => [low, wood, leaves, last].map(o => o.I.length / 3) };
    }
  };
})(self);
