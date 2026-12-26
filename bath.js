// The upstairs bathroom: basin and mirror in the middle of their wall, with a longer cabinet, and an even light where the door to the laundry used to be drawn.
// Works on the finished points and light of house.js, so the baked light still fits.
(function (root) {
  const UP = 3.18, Z0 = .49, Z1 = 2.80, MID = (Z0 + Z1) / 2, OLD = 1.49, HALF = .70, TOP = 1.85, LOW = 1.10; // cabinet 1.40 m long; mirror from 1.10 to 1.85 m, whole under the slope
  const lerp = (a, b, t) => a + (b - a) * t, sat = t => Math.min(1, Math.max(0, t)), sm = t => (t = sat(t), t * t * (3 - 2 * t));
  root.Bath = {
    apply(h) {
      for (const p of h.K.parts.values()) if (p.group === 'uf') for (let i = 0, P = p.pos; i < P.length / 3; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < 6.96 || x > 7.47 || y < UP + .41 || y > UP + 2.1 || z < .96 || z > 2.02) continue;
        const s = p.mat === 'oak' || p.mat === 'stone' ? HALF / .51 : 1, q = MID + (z - OLD) * s; P[i * 3 + 2] = q; const n = Math.abs(p.nor[i * 3 + 1]) > .8 ? 1 : Math.abs(p.nor[i * 3]) > .8 ? 0 : -1; if (n >= 0) p.uv[i * 2 + n] += q - z;
        if (p.mat === 'mirror') P[i * 3 + 1] = UP + lerp(LOW, TOP, (y - UP - 1.2) / .85);
      }
      for (const s of h.K.solids) if (s.group === 'uf' && Math.abs(s.x0 - 6.98) < .01 && Math.abs(s.z0 - .98) < .01) { s.z0 = MID - HALF; s.z1 = MID + HALF; }
      return h;
    },
    // the wall between bathroom and laundry: gives the light for the filled doorway, and evens out the narrow strip in the corner, which was baked behind a door frame
    relight(parts, light) {
      const near = new Map(); let o = 0; if (!light) return () => [28, 110];
      for (const p of parts) { const n = p.pos.length / 3; if (p.group === 'u' && p.mat === 'plaster') for (let i = 0; i < n; i++) { const x = p.pos[i * 3], z = p.pos[i * 3 + 2], s = p.nor[i * 3]; for (const [X, S] of [[7.46, -1], [7.585, 1]]) if (Math.abs(x - X) < .001 && s * S > .9 && z > 2.01) { const k = S + '|' + z.toFixed(2); if (!near.has(k)) near.set(k, []); near.get(k).push([p.pos[i * 3 + 1] - UP, light[(o + i) * 2], light[(o + i) * 2 + 1], o + i]); } } o += n; }
      for (const l of near.values()) l.sort((a, b) => a[0] - b[0]);
      const along = (l, y, k) => { let i = l.findIndex(v => v[0] >= y); if (i < 0) i = l.length - 1; if (!i) return l[0][k]; const a = l[i - 1], b = l[i]; return lerp(a[k], b[k], sat((y - a[0]) / (b[0] - a[0] || 1))); };
      const side = {}; for (const S of [-1, 1]) {
        const L = near.get(S + '|2.02').filter(v => v[1] > 5), A = near.get(S + '|2.80').map(v => v.slice()), at = y => [1, 2].map(k => y > 1.4 ? along(A, y, k) : k === 1 ? along(A, 1.4, 1) * lerp(1.1, 1, y / 1.4) : lerp(L[0][2] * 1.1, along(A, 1.4, 2), sm(y / 1.4)));
        const over = [...near].filter(([k]) => k.startsWith(S + '|')).map(([k, l]) => [+k.split('|')[1], l.find(v => Math.abs(v[0] - 2.08) < .01)]).filter(v => v[1]).sort((a, b) => a[0] - b[0]);
        for (const z of ['2.78', '2.80']) for (const v of near.get(S + '|' + z)) if (v[0] < 1.4) { const [a, b] = at(v[0]); light[v[3] * 2] = a; light[v[3] * 2 + 1] = b; }
        const edge = (z, k) => { let i = over.findIndex(v => v[0] >= z - 1e-4); if (i < 1) return over[Math.max(0, i)][1][k]; const a = over[i - 1], b = over[i]; return lerp(a[1][k], b[1][k], (z - a[0]) / (b[0] - a[0])); };
        side[S] = (y, z) => { const t = (z - 2.02) / .78, R = at(y), RT = at(2.08), w = sm((y - .9) / 1.18); return [1, 2].map(k => Math.min(255, Math.max(0, lerp(along(L, y, k), R[k - 1], t) + w * (edge(z, k) - lerp(along(L, 2.08, k), RT[k - 1], t))))); };
      }
      return (x, y, z, nx) => side[nx < 0 ? -1 : 1](y - UP, z);
    }
  };
})(self);
