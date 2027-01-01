// Outside window sills: graphite sheet metal on a slight fall, with a folded nose standing 4 cm clear of the wall and caps at both ends.
// Those of house.js lie under the plaster of the opening, so only their edge showed; they are left out and these take their place.
(function (root) {
  const UP = 3.18, W = 13.99, D = 9.55;
  // along: axis of the wall, face: outermost finish at the window, out: where it faces, frame: outer side of the window frame, a..b: the opening, y: its lower edge
  const LIST = [
    { n: 'kitchen', along: 0, face: -.025, out: -1, frame: .19, a: 1.04, b: 2.83, y: .9, g: 'g' },
    { n: 'porch', along: 0, face: .80, out: -1, frame: .95, a: 5.91, b: 6.60, y: .9, g: 'g' },
    { n: 'study', along: 0, face: D + .025, out: 1, frame: D - .19, a: 6.07, b: 7.87, y: .9, g: 'g' },
    { n: 'boiler', along: 0, face: D, out: 1, frame: D - .19, a: 11.59, b: 12.49, y: .9, g: 'g' },
    { n: 'garage', along: 2, face: W + .02, out: 1, frame: W - .19, a: 5.50, b: 6.50, y: 1.55, g: 'g' },
    { n: 'upstairs 1', along: 2, face: W, out: 1, frame: W - .19, a: 2.26, b: 4.06, y: UP, g: 'u' },
    { n: 'upstairs 2', along: 2, face: W, out: 1, frame: W - .19, a: 5.51, b: 7.31, y: UP, g: 'u' }];
  const across = s => 2 - s.along;
  const old = (x, y, z) => LIST.some(s => { const P = [x, y, z], d = (P[across(s)] - s.frame) * s.out; return P[s.along] > s.a - .05 && P[s.along] < s.b + .05 && y > s.y - .04 && y < s.y + .012 && d > -.03 && d < .32; });
  root.Sills = {
    LIST,
    gone: p => 'gu'.includes(p.group) && p.mat === 'metal' && (T => T.every(v => old(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]))),
    build(parts, light) {
      const kits = {}, near = LIST.map(() => []);
      for (const s of LIST) {
        const K = kits[s.g] ??= Kit(); K.group(s.g);
        const L = (s.face - s.frame) * s.out + .04, at = (u, y, d) => { const c = s.frame + s.out * d; return s.along ? [c, s.y + y, u] : [u, s.y + y, c]; }, dir = (u, y, d) => s.along ? [d * s.out, y, u] : [u, y, d * s.out];
        // a profile drawn along the wall: top line falling from t0 to t1, folded down at the nose
        const bar = (a, b, t0, t1, len, drop, fold) => {
          const top = d => t0 + (t1 - t0) * d / len, k = Math.hypot(len, t0 - t1), U = K.cuts([a, b], .3), f = len - fold;
          K.panel((u, d) => at(u, top(d), d), dir(0, len / k, (t0 - t1) / k), 'metal', U, K.cuts([0, len], .12), []);
          K.panel((u, y) => at(u, y, len), dir(0, 0, 1), 'metal', U, [-drop, t1], []);
          K.panel((u, d) => at(u, -drop, d), dir(0, -1, 0), 'metal', U, [f, len], []);
          K.panel((u, y) => at(u, y, f), dir(0, 0, -1), 'metal', U, [-drop, -.002], []);
          K.panel((u, d) => at(u, -.002, d), dir(0, -1, 0), 'metal', U, [0, f], []);
          for (const [u, e] of [[a, -1], [b, 1]]) { K.panel((d, t) => at(u, -.002 + (top(d) + .002) * t, d), dir(e, 0, 0), 'metal', [0, f], [0, 1], []); K.panel((d, t) => at(u, -drop + (top(d) + drop) * t, d), dir(e, 0, 0), 'metal', [f, len], [0, 1], []); }
        };
        bar(s.a + .010, s.b - .010, .026, .006, L, .032, .010);
        for (const [a, b] of [[s.a - .002, s.a + .011], [s.b - .011, s.b + .002]]) bar(a, b, .044, .022, L + .003, .035, .016); // end caps
      }
      if (light) { let o = 0; for (const p of parts) { const n = p.pos.length / 3; if ('gu'.includes(p.group) && ['render', 'concrete', 'clad'].includes(p.mat)) for (let i = 0; i < n; i++) { const P = p.pos.slice(i * 3, i * 3 + 3), l = light[(o + i) * 2]; if (l > 8) LIST.forEach((s, k) => { const d = (P[across(s)] - s.frame) * s.out; if (d > .02 && d < .4 && P[s.along] > s.a - .5 && P[s.along] < s.b + .5 && Math.abs(P[1] - s.y) < .6) near[k].push([...P, ...p.nor.slice(i * 3, i * 3 + 3), l, light[(o + i) * 2 + 1]]); }); } o += n; } }
      const glow = (x, y, z, nx, ny, nz) => {
        const P = [x, y, z], k = LIST.findIndex(s => P[s.along] > s.a - .02 && P[s.along] < s.b + .02 && Math.abs(y - s.y) < .08 && Math.abs(P[across(s)] - s.frame) < .4), s = LIST[k]; let w = 1e-9, a = 0, b = 0;
        for (const q of near[k] || []) { const f = q[3] * nx + q[4] * ny + q[5] * nz, g = q[3 + across(s)] * s.out > .9 ? .35 : 0, e = Math.max(f > .3 ? f : 0, g); if (!e) continue; const m = e * e / ((q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 + .01) ** 1.5; w += m; a += m * q[6]; b += m * q[7]; }
        const dim = ny < -.5 ? .55 : 1; return [Math.min(255, a / w * dim), Math.min(255, b / w * dim)];
      };
      return { parts: Object.values(kits).flatMap(K => [...K.parts.values()]), glow: light ? glow : () => [110, 10], near };
    }
  };
})(self);
