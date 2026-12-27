// The enclosed stairs as seen from the entrance hall, after a photo of the plastered shell: a smooth twisted soffit, an upright band between it and the ceiling,
// and an open niche below that reaches back to the study wall. Kept apart from house.js, so the baked light still fits.
(function (root) {
  const R = 3.18 / 17, CX = 7.80, CZ = 5.24, E = 9.0, S = 6.21, N = 4.22, NF = 4.205, WX = 7.31, FRONT = 5.08, lerp = (a, b, t) => a + (b - a) * t, sat = t => Math.min(1, Math.max(0, t));
  // Height of the soffit. Read from the photo: 1.17 m and 1.53 m along the back wall, 2.20 m to 2.73 m along the front edge, which is straight
  const soffit = (x, z) => {
    const w = sat((CZ - z) / (CZ - N)), line = 2.196 + (E - x) * .316; let y;
    if (x < CX && z < CZ) { const d = CX - x; y = 2.57 + .235 * (1 - Math.exp(-d / .16)); } else { let a = Math.atan2(x - CX, z - CZ); if (a < 0) a = z < CZ ? Math.PI : 0; y = 1.165 + 1.405 * a / Math.PI; }
    return lerp(y, line, w * w);
  };
  const edge = (a, N = 4.22) => { const dx = Math.sin(a), dz = Math.cos(a); return Math.min(dx > 1e-6 ? (E - CX) / dx : 1e9, dz > 1e-6 ? (S - CZ) / dz : dz < -1e-6 ? (N - CZ) / dz : 1e9); };
  const niche = (x, z) => x > CX - .001 && x < E + .001 && z > 4.9 && z < S + .001;

  root.Stairs = {
    soffit, niche,
    under: (x, z) => x > WX && x < E && z > N && (z < CZ || x > CX) && z < S,
    // parts of the old model that go: the stepped underside, the low wall in front of the niche, and the bench that stood against it
    gone(p) {
      const P = p.pos, M = p.nor; if (p.group === 'g' && p.mat === 'plaster') return T => {
        const inside = T.every(v => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; return x < E + .001 && y > -.06 && y < 2.96 && z > N - .001 && z < S + .001 && (x > CX - .001 || x > 7.539 && z < CZ + .001 && y > 2.68); });
        return inside && !(M[T[0] * 3] < -.9 && P[T[0] * 3] > E - .001) && !(M[T[0] * 3 + 2] < -.9 && P[T[0] * 3 + 2] > S - .001); };
      if (p.group === 'gf') return T => T.every(v => P[v * 3] > 7.39 && P[v * 3] < 8.91 && P[v * 3 + 1] < .47 && P[v * 3 + 2] > 4.70 && P[v * 3 + 2] < 5.08);
      return null;
    },
    glow(x, y, z, nx, ny, nz) { // [daylight, lamps] as baked bytes; lamp on the hall ceiling, softer towards the back of the niche
      if (nz < -.9 && Math.abs(z - FRONT) < .01) { const T = [[0, 15, 55], [.4, 12, 85], [.9, 10, 108], [1.6, 9, 121], [2.62, 8, 113], [3, 8, 112]], i = Math.max(1, T.findIndex(r => r[0] >= y)), [a, b] = [T[i - 1], T[i]], k = sat((y - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; } // carries on the baked face of the pillar
      const dx = 8.1 - x, dy = 2.62 - y, dz = 2.7 - z, d = dx * dx + dy * dy + dz * dz, c = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d), k = 1 - .45 * sat((z - 4.6) / 1.6), e = (6.5 * Math.max(0, c * .8 + .2) / (d + .8) + .62 + .22 * Math.max(0, -ny)) * k; return [11.5 * (.62 + .38 * k), 255 * Math.sqrt(Math.min(4.9, e) / 5)]; },
    tidy(solids) { // collision boxes of the same things
      const near = (a, b) => Math.abs(a - b) < .011; for (let i = solids.length - 1; i >= 0; i--) { const s = solids[i]; if (near(s.x0, 7.82) && near(s.x1, 9) && near(s.z0, 5.08) && near(s.z1, 5.24) || near(s.x0, 7.4) && near(s.x1, 8.9) && near(s.z0, 4.72) && near(s.z1, 5.08)) solids.splice(i, 1); }
      solids.push({ x0: 7.92, x1: 8.96, z0: 5.86, z1: 6.2, y0: 0, y1: .44, wall: false, group: 'gf' });
    },
    build() {
      const K = Kit(), L = Kit(), F = Kit(), P = 'plaster'; K.group('g'); L.group('g'); F.group('gf'); // K: hall side, L: stair side, F: furniture
      // soffit, east and south of the newel: rings around it, evenly turned
      const raw = (kit, mat, U, V, at, up) => { // a free surface; at(u, v) gives the point, normals come from its slope
        const e = 1e-3, n = (u, v) => { const [a, b, c, d] = [at(u + e, v), at(u - e, v), at(u, v + e), at(u, v - e)], p = a.map((k, i) => k - b[i]), q = c.map((k, i) => k - d[i]); let m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const l = Math.hypot(...m) || 1; m = m.map(k => k / l); return m[1] * up < 0 ? m.map(k => -k) : m; };
        kit.panel(at0, [0, up, 0], mat, U, V, []); const b = [...kit.parts.values()].find(b => b.mat === mat), [s, f] = b.grids[b.grids.length - 1]; for (let k = s; k < f; k++) { const [u, v] = keys[k - s]; b.nor.splice(k * 3, 3, ...n(u, v)); const w = at(u, v); b.pos.splice(k * 3, 3, ...w); b.uv.splice(k * 2, 2, w[0], w[2]); }
      };
      let keys = []; const at0 = (u, v) => { keys.push([u, v]); return pt(u, v); }; let pt;
      const radii = [0, .02, .06, .12, .22, .36, .52, .68, .84, 1], T = []; for (let i = 0; i <= 40; i++) T.push(i / 40 * Math.PI); const c1 = Math.atan2(E - CX, S - CZ), c2 = Math.atan2(E - CX, N - CZ); for (const c of [c1, c2]) { let k = 0; T.forEach((t, i) => { if (Math.abs(t - c) < Math.abs(T[k] - c)) k = i; }); T[k] = c; }
      pt = (r, a) => { const l = lerp(.03, edge(a, NF), r), x = CX + Math.sin(a) * l, z = CZ + Math.cos(a) * l; return [x, soffit(Math.max(x, CX + 1e-6), z), z]; }; raw(K, P, radii, T, pt, -1);
      // ... and west of it, up to the corridor wall
      keys = []; pt = (x, z) => [x, soffit(Math.min(x, CX - 1e-6), z), z]; raw(K, P, K.cuts([WX, 7.6, CX], .06), K.cuts([NF, CZ], .12), pt, -1);
      // upright band under the ceiling: hall side, and stair side above the treads
      const X = K.cuts([WX, 7.54, CX, E], .12); for (const [z, n, x0] of [[NF, -1, WX], [N + .003, 1, 7.54]]) { const U = X.filter(x => x > x0 - .001), b = (x, t) => [x, lerp(soffit(x, N), 2.852, t), z]; (n < 0 ? K : L).panel(b, [0, 0, n], P, U, [0, .25, .5, .75, 1], []); }
      // risers of the winding steps
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8, l = edge(a); L.panel((r, y) => [CX + Math.sin(a) * l * r, y, CZ + Math.cos(a) * l * r], [-Math.cos(a), 0, Math.sin(a)], P, [0, .25, .5, .75, 1], [R * (7 + i) - .01, R * (8 + i) - .038], []); }
      L.panel((z, y) => [CX, y, z], [1, 0, 0], P, K.cuts([N, CZ], .25), [R * 15 - .01, R * 16 - .038], []);
      // wall beside the niche: closed up to the soffit, and its end by the newel
      K.box(WX, 2.621, FRONT, CX + .02, 2.852, CZ, P, { seg: .12, faces: 'z' }); L.box(WX, 2.60, FRONT, 7.54, 2.852, CZ, P, { seg: .12, faces: 'Z' }); L.box(7.54, 2.60, FRONT, CX + .02, R * 16 - .038, CZ, P, { seg: .12, faces: 'Z' });
      const h = .046;
      K.panel((x, y) => [x, y, CZ + h], [0, 0, 1], P, [CX - .02, CX + h], K.cuts([0, 1.19], .2), []);
      K.panel((z, y) => [CX + h, y, z], [1, 0, 0], P, K.cuts([FRONT, CZ, CZ + h], .06), K.cuts([0, 2.66], .12), [], z => lerp(2.62, 1.44, sat((z - FRONT) / (CZ + h - FRONT))));
      K.panel((x, y) => [x, y, FRONT], [0, 0, -1], P, [CX + .018, CX + h], K.cuts([0, 2.62], .2), []);
      // the niche: side, back, east wall and floor
      const top = (x, z) => soffit(x, z) + .012;
      K.panel((z, y) => [CX + .002, y, z], [1, 0, 0], P, K.cuts([CZ, S], .16), K.cuts([0, 1.4], .16), [], () => 1.18);
      K.panel((x, y) => [x, y, S - .003], [0, 0, -1], P, K.cuts([CX, E], .12), K.cuts([0, 1.6], .16), [], x => top(x, S));
      K.panel((z, y) => [E - .004, y, z], [-1, 0, 0], P, K.cuts([5.0, S], .12), K.cuts([0, 2.2], .16), [], z => top(E, z));
      K.panel((x, z) => [x, .004, z], [0, 1, 0], 'tile', K.cuts([CX, E], .2), K.cuts([FRONT, S], .2), []);
      // a low bench at the back, with shoes under it
      F.box(7.92, .40, 5.86, 8.96, .44, 6.19, 'oak', { seg: .3 }); for (const x of [7.94, 8.90]) F.box(x, 0, 5.88, x + .04, .40, 6.17, 'oak'); for (const [x, m] of [[8.06, 'black'], [8.36, 'terr'], [8.64, 'dark']]) for (const d of [0, .11]) F.rbox(x + d, .012, 5.88, x + d + .09, .1, 6.14, .03, m);
      return { hall: [...K.parts.values(), ...F.parts.values()], stair: [...L.parts.values()] };
    }
  };
})(self);
