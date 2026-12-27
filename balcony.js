// The black drip edge of the balcony: a metal profile round its three free sides. It covers the edge of the tiles, hangs 5 cm below them
// clear of the plaster, and turns outwards at the bottom, so that water drips off instead of running down the face.
(function (root) {
  const X = -1.50, Z0 = 1.98, Z1 = 7.57, TOP = 3.16, SLAB = 3.13; // outer edges of the tiles
  // section: [distance out from the edge of the tiles, height], from the tiles over the top, down the face, round the drip and back under the tiles
  const S = [[-.002, TOP + .002], [.012, TOP + .002], [.012, 3.078], [.024, 3.064], [.021, 3.061], [.009, 3.074], [.009, SLAB - .001], [-.022, SLAB - .001]];
  root.Balcony = {
    build(parts, light) {
      const K = Kit(), near = []; K.group('u');
      const sides = [ // point at t (0..1 along) and d (out), with mitred corners; the direction it faces
        [(t, d) => [X - d, Z0 - d + (Z1 - Z0 + 2 * d) * t], [-1, 0]], [(t, d) => [(X - d) * (1 - t), Z0 - d], [0, -1]], [(t, d) => [(X - d) * (1 - t), Z1 + d], [0, 1]]];
      for (const [at, out] of sides) for (let i = 1; i < S.length; i++) {
        const [a, b] = [S[i - 1], S[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = (a[1] - b[1]) / l, y = (b[0] - a[0]) / l; // to the left of the line, seen along the section, lies the outside
        K.panel((t, q) => { const d = a[0] + (b[0] - a[0]) * q, [x, z] = at(t, d); return [x, a[1] + (b[1] - a[1]) * q, z]; }, [out[0] * o, y, out[1] * o], 'drip', K.cuts([0, 1], out[0] ? .06 : .2), [0, 1], []);
      }
      if (light) { let o = 0; for (const p of parts) { const n = p.pos.length / 3; if (p.group === 'u' && (p.mat === 'render' || p.mat === 'terrace')) for (let i = 0; i < n; i++) { const [x, y, z] = p.pos.slice(i * 3, i * 3 + 3), l = light[(o + i) * 2]; if (l > 8 && x < -.05 && x > -1.6 && y > 2.5 && y < 3.2 && z > 1.9 && z < 7.7) near.push([x, y, z, ...p.nor.slice(i * 3, i * 3 + 3), l, light[(o + i) * 2 + 1]]); } o += n; } }
      const glow = (x, y, z, nx, ny, nz) => { let w = 1e-9, a = 0, b = 0; for (const q of near) { const f = q[3] * nx + q[4] * ny + q[5] * nz; if (f < .3) continue; const m = f * f / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 + .02) ** 1.5; w += m; a += m * q[6]; b += m * q[7]; } return [a / w, b / w]; };
      return { parts: [...K.parts.values()], glow: near.length ? glow : () => [120, 10] };
    }
  };
})(self);
