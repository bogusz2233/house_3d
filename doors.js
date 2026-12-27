// The door from the garage to the boiler room stands near the outer wall, as on a photo of the masonry: 0.89 to 1.77 m from the wall with the windows.
// house.js keeps the drawn place, because the baked light is tied to its exact points: here the door slides along, and the wall between the two rooms is drawn anew with the light of the old one.
(function (root) {
  const A = 10.0, B = 10.88, NEW = 11.73, MOVE = NEW - A, Z0 = 6.50, Z1 = 6.64, X0 = 9.44, X1 = 13.5, Y0 = -.05, Y1 = 2.85, TOP = 2.08;
  const lerp = (a, b, t) => a + (b - a) * t, spans = new Map();
  root.Doors = {
    apply(h) {
      const K = h.K, d = K.dyn.find(d => d.kind === 'swing' && Math.abs(d.at[0] - (A + B) / 2) < .01 && Math.abs(d.at[1] - Z1) < .01);
      for (const p of K.parts.values()) {
        const P = p.pos, n = P.length / 3, all = (a, b, f) => { for (let i = a; i < b; i++) if (!f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])) return false; return true; };
        const push = (dx, f) => { for (let i = 0; i < n; i++) if (f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])) P[i * 3] += dx; };
        if (p.group === d.id) push(MOVE, () => true);
        else if (p.group === 'g' && p.mat === 'doorw') push(MOVE, (x, y, z) => x > A - .08 && x < B + .08 && z > Z0 - .02 && z < Z1 + .02 && y < 2.2); // frame
        else if (p.group === 'gf' && p.mat === 'white') push(-.85, (x, y, z) => x > 11.49 && x < 12.41 && z > Z1 - .01 && z < 6.71 && y > .59 && y < 1.21); // the wall cabinet makes room for the door
        else if (p.group === 'g' && p.mat === 'gfloor') { for (const [a, b] of p.grids) if (all(a, b, (x, y, z) => z > Z0 - .001 && z < Z1 + .001 && x > A - .01 && x < B + .01)) for (let i = a; i < b; i++) P[i * 3] += MOVE; }
        else if (p.group === 'g' && p.mat === 'plaster') spans.set(p, p.grids.filter(([a, b]) => all(a, b, (x, y, z) => z > Z0 - .001 && z < Z1 + .001 && x > X0 - .001 && x < X1 + .001)));
      }
      d.pivot = [d.pivot[0] + MOVE, d.pivot[1]]; d.at = [d.at[0] + MOVE, d.at[1]];
      for (const s of K.solids) if (s.wall && Math.abs(s.z0 - Z0) < .01 && Math.abs(s.z1 - Z1) < .01) { if (Math.abs(s.x1 - A) < .01) s.x1 += MOVE; if (Math.abs(s.x0 - B) < .01) s.x0 += MOVE; }
        else if (s.group === 'gf' && Math.abs(s.x0 - 10.79) < .01) { s.x0 = 10.81; s.x1 = 12.57; s.z0 = 1.28; s.z1 = 5.88; } // the Audi is shorter than the car drawn in house.js: room to walk past its nose
      return h;
    },
    // triangles of the old wall
    gone(p) { const S = spans.get(p); return S && S.length && (([a]) => S.some(([m, n]) => a >= m && a < n)); },
    // the new wall, and the light for it: read off the old wall at the same spot
    build(parts, light) {
      const W = Kit(); W.group('g'); W.wall({ ax: 'x', t: [Z0, Z1], u: [X0, X1], y: [Y0, Y1], holes: [[NEW, NEW + B - A, Y0, TOP]], m: ['plaster', 'plaster'] });
      if (!light) return { wall: W, glow: () => [14, 130] };
      const side = { '-1': new Map(), 1: new Map() }; let o = 0;
      for (const p of parts) { for (const [a, b] of spans.get(p) || []) for (let i = a; i < b; i++) { const s = p.nor[i * 3 + 2]; if (Math.abs(s) < .9) continue; const m = side[Math.sign(s)], x = p.pos[i * 3].toFixed(3); if (!m.has(x)) m.set(x, []); m.get(x).push([p.pos[i * 3 + 1], light[(o + i) * 2], light[(o + i) * 2 + 1]]); } o += p.pos.length / 3; }
      for (const s in side) side[s] = [...side[s]].map(([x, l]) => [+x, l.sort((a, b) => a[0] - b[0])]).sort((a, b) => a[0] - b[0]);
      const at = (s, x, y) => { const C = side[s].filter(c => c[1][0][0] <= y + .01), up = l => { let i = l.findIndex(v => v[0] >= y); if (i < 0) i = l.length - 1; if (!i) return l[0].slice(1); const a = l[i - 1], b = l[i], t = (y - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }; let i = C.findIndex(c => c[0] >= x); if (i < 0) i = C.length - 1; if (!i) return up(C[0][1]); const a = C[i - 1], b = C[i], t = Math.min(1, (x - a[0]) / (b[0] - a[0])), p = up(a[1]), q = up(b[1]); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; };
      return { wall: W, glow: (x, y, z, nx, ny, nz) => { if (Math.abs(nz) > .9) return at(Math.sign(nz), x, y); const p = at(-1, x, y), q = at(1, x, y); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } };
    }
  };
})(self);
