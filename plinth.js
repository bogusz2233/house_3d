// The plinth of the house, as on the drawings: grey mosaic plaster from the ground (-0.20) up to the ground floor level (0.00).
// The foundation is insulated with 12 cm and the walls with 20 cm, so the plinth stands 8 cm back. Beside terraces, the porch and the garage gate the paving reaches the wall and hides it.
(function (root) {
  const W = 13.99, D = 9.55, G = -.2, BACK = .08, eq = (a, b) => Math.abs(a - b) < .002;
  // each side: along = its axis, at = its outer plane, out = where it faces, len = its length; open = where the plinth is seen; doors = openings down to the floor; low = paving a little above the grass
  const SIDES = [
    { along: 0, at: 0, out: -1, parts: [[0, 5.19], [8.81, W]], open: [[0, 5.19], [8.81, 9.61], [13.61, W]], doors: [[10.0, 13.21]], low: [[9.0, 9.61], [13.61, W]] },
    { along: 0, at: D, out: 1, parts: [[0, W]], open: [[9.36, W]], doors: [[1.42, 4.29]], low: [] },
    { along: 2, at: 0, out: -1, parts: [[0, D]], open: [[0, 3.56]], doors: [[3.88, 5.66]], low: [] },
    { along: 2, at: W, out: 1, parts: [[0, D]], open: [[0, 5.51], [9.11, D]], doors: [[7.46, 8.52]], low: [] }];
  const across = s => 2 - s.along, on = (s, P, N, i) => eq(P[i * 3 + across(s)], s.at) && N[i * 3 + across(s)] * s.out > .9;
  root.Plinth = {
    // the wall ends at the floor level
    apply(h) { for (const p of h.K.parts.values()) if (p.group === 'g' && p.mat === 'render') for (let i = 0; i < p.pos.length / 3; i++) if (eq(p.pos[i * 3 + 1], -.02) && SIDES.some(s => on(s, p.pos, p.nor, i))) p.pos[i * 3 + 1] = 0; return h; },
    // the strip of wall below it is drawn anew
    gone: p => p.group === 'g' && p.mat === 'render' && (T => T.every(i => p.pos[i * 3 + 1] < .001) && SIDES.some(s => T.every(i => on(s, p.pos, p.nor, i)))),
    build(parts, light) {
      const K = Kit(); K.group('g'); const rows = SIDES.map(() => []); let o = 0;
      if (light) for (const p of parts) { const n = p.pos.length / 3; if (p.group === 'g' && p.mat === 'render') for (let i = 0; i < n; i++) if (p.pos[i * 3 + 1] < .001) SIDES.forEach((s, k) => { if (on(s, p.pos, p.nor, i)) rows[k].push([p.pos[i * 3 + s.along], p.pos[i * 3 + 1] > -.1 ? 1 : 0, light[(o + i) * 2], light[(o + i) * 2 + 1]]); }); o += n; }
      SIDES.forEach((s, k) => {
        const at = (u, y, d) => s.along ? [s.at - s.out * d, y, u] : [u, y, s.at - s.out * d], N = s.along ? [s.out, 0, 0] : [0, 0, s.out], face = (a, b, y0, y1, d) => b - a > .004 && K.panel((u, y) => at(u, y, d), N, 'plinth', K.cuts([a, b], .3), K.cuts([y0, y1], .1), []);
        for (const [a, b] of s.parts) { // flush behind paving, lower under the doors
          const cut = [a, b, ...s.open.flat(), ...s.doors.flat()].filter(v => v >= a && v <= b).sort((p, q) => p - q);
          for (let i = 1; i < cut.length; i++) { const m = (cut[i - 1] + cut[i]) / 2; if (!s.open.some(q => m > q[0] && m < q[1])) face(cut[i - 1], cut[i], G, s.doors.some(q => m > q[0] && m < q[1]) ? -.02 : 0, 0); }
        }
        for (const [a, b] of s.open) {
          const L = s.along ? D : W, corner = v => eq(v, 0) || eq(v, L), a1 = corner(a) ? a + BACK : a, b1 = corner(b) ? b - BACK : b;
          face(a1, b1, G - .03, 0, BACK);
          K.panel((u, d) => at(u, 0, d), [0, -1, 0], 'render', K.cuts([s.along ? a1 : a, s.along ? b1 : b], .3), [0, BACK], []); // underside of the wall insulation
          for (const [v, e] of [[a, 1], [b, -1]]) if (!corner(v)) K.panel((d, y) => at(v, y, d), s.along ? [0, 0, e] : [e, 0, 0], 'plinth', [0, BACK], [G - .03, 0], []); // ends of the recess
        }
        for (const [a, b] of s.low) K.panel((u, d) => at(u, -.19, d), [0, 1, 0], 'paving', K.cuts([a, eq(b, W) ? b : b], .3), [0, BACK], []);
      });
      // light of the old strip at the same spot, a little less under the overhang
      const glow = (x, y, z, nx, ny, nz) => {
        const P = [x, y, z]; let k = 0, best = 9; SIDES.forEach((s, i) => { const d = Math.abs(P[across(s)] - s.at) + (Math.abs([nx, ny, nz][across(s)]) > .5 ? 0 : .1); if (d < best) { best = d; k = i; } });
        const s = SIDES[k], u = P[s.along], t = Math.min(1, Math.max(0, (y - G) / -G)), get = r => { let w = 1e-9, a = 0, b = 0; for (const q of rows[k]) if (q[1] === r) { const f = 1 / ((q[0] - u) ** 2 + .02) ** 2; w += f; a += f * q[2]; b += f * q[3]; } return [a / w, b / w]; };
        const hi = get(1), lo = get(0).map((v, i) => Math.max(v, hi[i] * .72)), deep = Math.abs(P[across(s)] - s.at) > .04, dim = ny < -.5 ? .5 : deep ? 1.15 - .15 * t * t : 1; return [0, 1].map(i => (lo[i] + (hi[i] - lo[i]) * t) * dim).map(v => Math.min(255, v));
      };
      return { parts: [...K.parts.values()], glow: light ? glow : () => [110, 10] };
    }
  };
})(self);
