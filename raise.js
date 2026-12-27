// The knee wall was built 25 cm higher than on the drawings, and the whole roof went up with it.
// house.js keeps the drawn heights, because the baked light is tied to its exact points; here the finished points are moved: roof, ceilings, and the upper ends of walls.
(function (root) {
  const H = .25, UP = 3.18, RZ = 4.775, W = 13.99, D = 9.55, TAN = Math.tan(40 * Math.PI / 180);
  const under = z => 8.34 - TAN * Math.abs(z - RZ) - .45, along = z => Math.min(5.70, 4.13 + TAN * Math.min(z - .49, 9.06 - z)) + .02, near = (a, b) => Math.abs(a - b) < .004;
  // heights at which a wall of the upper floor ends: under the roof, just inside the sloping or the flat ceiling, at the knee
  const end = (x, y, z) => near(y, under(z)) || near(y, along(z)) || near(y, 5.72) || y > 4.1 && near(y, 4.17) || near(y, under(0)) && (z < .31 || z > D - .31);
  root.Raise = {
    H,
    apply(h) {
      const K = h.K;
      for (const p of K.parts.values()) {
        const P = p.pos, n = P.length / 3, lift = i => { P[i * 3 + 1] += H; if (Math.abs(p.nor[i * 3 + 1]) < .5 && p.group === 'u') p.uv[i * 2 + 1] += H; };
        if (p.group === 'r') { for (let i = 0; i < n; i++) if (P[i * 3 + 1] > 3) lift(i); }
        else if (p.group === 'u' && (p.mat === 'white' || p.mat === 'doorw')) { for (let i = 0; i < n; i++) if (P[i * 3 + 1] > 5.6) lift(i); } // hatch
        else if (p.group === 'u' && (p.mat === 'plaster' || p.mat === 'render')) for (const [a, b] of p.grids) {
          const top = new Map(), key = i => P[i * 3].toFixed(3) + ',' + P[i * 3 + 2].toFixed(3); for (let i = a; i < b; i++) top.set(key(i), Math.max(top.get(key(i)) ?? -9, P[i * 3 + 1]));
          for (let i = a, up = []; i < b; i++) { const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; if (y > 3.8 && (y > 5.27 || y > top.get(key(i)) - .002 && end(x, y, z))) lift(i); }
        }
      }
      for (const s of K.solids) { if (s.group === 'r') { if (s.y0 > 3) s.y0 += H; if (s.y1 > 3) s.y1 += H; } else if (s.group === 'u' && s.wall && s.y1 > 3.8 && (s.y1 > 5.27 || s.y0 < 3.3)) { if (s.y0 > 5.27) s.y0 += H; s.y1 += H; } }
      for (const l of h.lamps) if (l.f === 1) l.y += H;
      const flat = h.ceiling; return { ...h, ceiling: (x, z, y) => { const c = flat(x, z, y); return c < 90 ? c + H : c; } };
    }
  };
})(self);
