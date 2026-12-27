// Clipped hornbeam hedge along the street fence: a dark body with leaves standing close to its faces. In winter hornbeam keeps its dry, brown leaves
(function (root) {
  const G = -.2, H = 1.55, R0 = .13, Z0 = -5.45, Z1 = -4.95, RUNS = [[-10.2, 5.05], [7.95, 8.72]], GREEN = '#c4dba0', DRY = '#c98f58', WARM = new THREE.Color(2.5, 1.9, 2.9), DAY = .85;
  root.Hedge = { build(U, sprays, small, solids) {
    let seed = 111; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, K = Kit(), all = new THREE.Group(), P = [], N = [], T = [], C = [], B = [], I = []; K.group('s');
    const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
    const card = (p, s, n, c, l) => { const u = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], X = unit([u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]]), Y = [n[1] * X[2] - n[2] * X[1], n[2] * X[0] - n[0] * X[2], n[0] * X[1] - n[1] * X[0]], w = R() * Math.PI * 2, st = P.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = (i * Math.cos(w) - j * Math.sin(w)) * s, b = (i * Math.sin(w) + j * Math.cos(w)) * s; P.push(...p.map((v, k) => v + X[k] * a + Y[k] * b)); N.push(...unit([n[0], n[1] + .5, n[2]])); T.push(i * .5 + .5, j * .5 + .5); C.push(...c); B.push(l, 0); } I.push(st, st + 1, st + 2, st, st + 2, st + 3); };
    for (const [x0, x1] of RUNS) {
      const h = R0 * .5; K.box(x0 + h, G, Z0 + h, x1 - h, G + H - h, Z1 - h, 'core', { seg: .6 }); solids.push({ x0, x1, z0: Z0, z1: Z1, y0: G, y1: G + H, wall: false, group: 's' });
      for (const [w, d, f] of [[x1 - x0, H, 0], [Z1 - Z0, H, 1], [x1 - x0, Z1 - Z0, 2]]) for (const s of f === 2 ? [1] : [-1, 1]) for (let i = Math.round(w * d / (R0 * R0) * 4.2 * (small ? .75 : 1)); i > 0; i--) {
        const a = R(), b = R(), x = x0 + (x1 - x0) * a, z = Z0 + (Z1 - Z0) * a, p = f === 0 ? [x, G + H * b, s < 0 ? Z0 : Z1] : f === 1 ? [s < 0 ? x0 : x1, G + H * b, z] : [x, G + H, Z0 + (Z1 - Z0) * b], n = f === 0 ? [0, 0, s] : f === 1 ? [s, 0, 0] : [0, 1, 0], v = .78 + R() * .34, e = (R() - .75) * R0 * .5;
        card(p.map((c, j) => c + n[j] * e), R0 * (.62 + R() * .25), unit(n.map(c => c + (R() - .5) * 1.1)), [v * 1.02, v, v * .95], DAY * (.55 + .4 * Math.min(1, (p[1] - G) / H)));
      }
    }
    const leaf = Object.assign(sprays(GREEN), { roughness: 1 }), put = (o, m) => { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', o.P, 3], ['normal', o.N, 3], ['uv', o.T, 2], ['color', o.C, 3], ['bk', o.B, 2]]) if (a) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); g.setIndex(o.I); const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; all.add(x); };
    put({ P, N, T, C, B, I }, leaf); for (const p of K.parts.values()) put({ P: p.pos, N: p.nor, T: p.uv, B: p.pos.flatMap((_, i) => i % 3 ? [] : [DAY * (.72 + .28 * p.nor[i + 1]), 0]), I: p.idx }, Look.surface('leaf', U, {}, { color: '#33462a', roughness: 1 }));
    return { all, season(s) { leaf.color.set(s === 'jun' ? GREEN : DRY); if (s !== 'jun') leaf.color.multiply(WARM); } };
  } };
})(self);
