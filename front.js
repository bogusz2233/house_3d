// Front wall, from the entrance recess to the downpipe, round the kitchen window: the same wood-imprint cladding as on the terrace wall.
// house.js still draws the earlier slats there, because the baked light is tied to its exact points; they are left out and these panels take their place and their light.
(function (root) {
  const T = .025, Y0 = .83, Y1 = 2.42, AREAS = [[.19, 1.0], [2.87, 5.19]]; // thickness as on the terrace wall
  const slat = (x, y, z) => z > -.046 && z < .001 && y > Y0 - .001 && y < Y1 + .001 && AREAS.some(([a, b]) => x > a - .001 && x < b + .001);
  root.Front = {
    AREAS, Y0, Y1,
    gone: p => p.group === 'g' && (p.mat === 'goldoak' || p.mat === 'black') && (t => t.every(v => slat(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]))),
    build(parts, light) {
      const K = Kit(); K.group('g'); const V = K.cuts([Y0, Y1], .2), E = [0, T];
      for (const [a, b] of AREAS) {
        const U = K.cuts([a, b], .2);
        K.panel((x, y) => [x, y, -T], [0, 0, -1], 'clad', U, V, []);
        for (const [x, n] of [[a, -1], [b, 1]]) K.panel((d, y) => [x, y, -d], [n, 0, 0], 'clad', E, V, []);
        for (const [y, n] of [[Y0, -1], [Y1, 1]]) K.panel((x, d) => [x, y, -d], [0, n, 0], 'clad', U, E, []);
      }
      const out = [...K.parts.values()];
      for (const p of out) for (let i = 0; i < p.pos.length / 3; i++) if (Math.abs(p.nor[i * 3 + 1]) < .5) p.uv[i * 2 + 1] += .01; // boards are 14 cm high; the lowest one starts whole
      const near = []; let o = 0;
      if (light) for (const p of parts) { const n = p.pos.length / 3; if (p.group === 'g' && p.mat === 'goldoak') for (let i = 0; i < n; i++) { const [x, y, z] = p.pos.slice(i * 3, i * 3 + 3); if (p.nor[i * 3 + 2] < -.9 && slat(x, y, z)) near.push([x, y, light[(o + i) * 2], light[(o + i) * 2 + 1]]); } o += n; }
      const glow = (x, y) => { let s = 1e-9, a = 0, b = 0; for (const q of near) { const k = 1 / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + .01) ** 2; s += k; a += k * q[2]; b += k * q[3]; } return [a / s, b / s]; };
      return { parts: out, glow: near.length ? glow : () => [110, 10] };
    }
  };
})(self);
