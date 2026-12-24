// Mesh kit: collects quads into buffers keyed by "group|material". No library needed,
// so the same code runs in the browser and in the light-baking script.
(function (root) {
  function Kit() {
    const parts = new Map(), solids = [], dyn = [];
    let group = 'g', M = null, tag = null;
    const buf = m => {
      const k = group + '|' + m; let b = parts.get(k);
      if (!b) parts.set(k, b = { group, mat: m, pos: [], nor: [], uv: [], idx: [], grids: [] });
      return b;
    };
    const tp = p => M ? [M.x + p[0] * M.c + p[2] * M.s, M.y + p[1], M.z - p[0] * M.s + p[2] * M.c] : p;
    const tn = n => M ? [n[0] * M.c + n[2] * M.s, n[1], -n[0] * M.s + n[2] * M.c] : n;
    function vert(b, p, n, uv) {
      const q = tp(p), m = tn(n);
      for (const c of q) b.pos.push(M ? c : Math.round(c * 1e4) / 1e4); // shared grid, so neighbouring patches meet exactly
      b.nor.push(...m);
      if (!uv) { const a = m.map(Math.abs); uv = a[1] > .8 ? [q[0], q[2]] : a[0] > a[2] ? [q[2], q[1]] : [q[0], q[1]]; }
      b.uv.push(uv[0], uv[1]);
      return b.pos.length / 3 - 1;
    }
    function tri(b, i, j, k) {
      const P = b.pos, N = b.nor, a = i * 3, c = j * 3, d = k * 3;
      const ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2];
      const vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * nx + ny * ny + nz * nz < 1e-14) return;
      const s = nx * (N[a] + N[c] + N[d]) + ny * (N[a + 1] + N[c + 1] + N[d + 1]) + nz * (N[a + 2] + N[c + 2] + N[d + 2]);
      s >= 0 ? b.idx.push(i, j, k) : b.idx.push(i, k, j);
    }
    const cuts = (list, seg) => {
      const s = [...new Set(list.map(v => +v.toFixed(4)))].sort((a, b) => a - b), o = [];
      for (let i = 0; i < s.length - 1; i++) { const n = Math.max(1, Math.ceil((s[i + 1] - s[i]) / seg - 1e-6)); for (let k = 0; k < n; k++) o.push(s[i] + (s[i + 1] - s[i]) * k / n); }
      o.push(s[s.length - 1]); return o;
    };
    // A flat grid over (u,v) with rectangular holes and an optional sloping top edge
    function panel(map, n, mat, U, V, holes, top, uvf) {
      const b = buf(mat), id = {}, start = b.pos.length / 3;
      const at = (i, j) => id[i + '_' + j] ??= vert(b, map(U[i], top ? Math.min(V[j], top(U[i])) : V[j]), n, uvf && uvf(U[i], V[j]));
      for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < V.length - 1; j++) {
        const u = (U[i] + U[i + 1]) / 2, v = (V[j] + V[j + 1]) / 2;
        if (top && V[j] >= Math.max(top(U[i]), top(U[i + 1])) - 1e-6) continue;
        if (holes.some(h => u > h[0] && u < h[1] && v > h[2] && v < h[3])) continue;
        const a = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1);
        tri(b, a, c, d); tri(b, a, d, e);
      }
      b.grids.push([start, b.pos.length / 3]);
    }
    const quad = (p, u, v, n, mat, seg = .5, uvf) => {
      const L = a => Math.hypot(...a), U = cuts([0, 1], seg / Math.max(L(u), .01)), V = cuts([0, 1], seg / Math.max(L(v), .01));
      panel((s, t) => [p[0] + u[0] * s + v[0] * t, p[1] + u[1] * s + v[1] * t, p[2] + u[2] * s + v[2] * t], n, mat, U, V, [], null, uvf);
    };
    function box(x0, y0, z0, x1, y1, z1, mat, o = {}) {
      const s = o.seg || .5, f = o.faces || 'xXyYzZ', X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
      if (f.includes('x')) quad([x0, y0, z0], [0, 0, Z], [0, Y, 0], [-1, 0, 0], mat, s);
      if (f.includes('X')) quad([x1, y0, z0], [0, 0, Z], [0, Y, 0], [1, 0, 0], mat, s);
      if (f.includes('y')) quad([x0, y0, z0], [X, 0, 0], [0, 0, Z], [0, -1, 0], o.bottom || mat, s);
      if (f.includes('Y')) quad([x0, y1, z0], [X, 0, 0], [0, 0, Z], [0, 1, 0], o.top || mat, s);
      if (f.includes('z')) quad([x0, y0, z0], [X, 0, 0], [0, Y, 0], [0, 0, -1], mat, s);
      if (f.includes('Z')) quad([x0, y0, z1], [X, 0, 0], [0, Y, 0], [0, 0, 1], mat, s);
      if (o.solid) solid(x0, x1, z0, z1, y0, y1);
    }
    function solid(x0, x1, z0, z1, y0, y1, wall) {
      if (M) { const a = tp([x0, 0, z0]), b = tp([x1, 0, z1]), c = tp([x0, 0, z1]), d = tp([x1, 0, z0]), X = [a, b, c, d].map(p => p[0]), Z = [a, b, c, d].map(p => p[2]); x0 = Math.min(...X); x1 = Math.max(...X); z0 = Math.min(...Z); z1 = Math.max(...Z); y0 += M.y; y1 += M.y; }
      solids.push({ x0, x1, z0, z1, y0, y1, wall: !!wall, group: tag || group });
    }
    // Box with rounded edges: each corner has one vertex per face, so normals blend across the edge
    function rbox(x0, y0, z0, x1, y1, z1, r, mat, o = {}) {
      const b = buf(mat), lo = [x0, y0, z0], hi = [x1, y1, z1], V = {}, st = b.pos.length / 3;
      for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) {
        const p = [], n = [0, 0, 0];
        for (let k = 0; k < 3; k++) { const h = c >> k & 1; p[k] = (h ? hi[k] : lo[k]) + (k === a ? 0 : h ? -r : r); if (k === a) n[k] = h ? 1 : -1; }
        V[c + '' + a] = vert(b, p, n);
      }
      const q = (i, j, k, l) => { tri(b, i, j, k); tri(b, i, k, l); };
      for (let a = 0; a < 3; a++) {
        const e = 1 << (a + 1) % 3, f = 1 << (a + 2) % 3, g = 1 << a;
        for (const s of [0, g]) q(V[s + '' + a], V[(s | e) + '' + a], V[(s | e | f) + '' + a], V[(s | f) + '' + a]);
        const m = (a + 1) % 3, w = (a + 2) % 3;
        for (const c of [0, e, f, e | f]) q(V[c + '' + m], V[(c | g) + '' + m], V[(c | g) + '' + w], V[c + '' + w]);
      }
      for (let c = 0; c < 8; c++) tri(b, V[c + '0'], V[c + '1'], V[c + '2']);
      if (o.solid) solid(x0, x1, z0, z1, y0, y1);
    }
    function cyl(x, z, y0, y1, r0, r1, mat, o = {}) {
      const b = buf(mat), n = o.n || 14, sx = o.sx || 1, sz = o.sz || 1, sl = (r0 - r1) / Math.max(y1 - y0, .001), R = o.rot || 0;
      const pt = (a, r, y) => { const px = Math.cos(a) * r * sx, pz = Math.sin(a) * r * sz; return [x + px * Math.cos(R) + pz * Math.sin(R), y, z - px * Math.sin(R) + pz * Math.cos(R)]; };
      const ring = [];
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2; let nn = [Math.cos(a) / sx, sl, Math.sin(a) / sz]; if (o.inside) nn = nn.map(v => -v);
        nn = [nn[0] * Math.cos(R) + nn[2] * Math.sin(R), nn[1], -nn[0] * Math.sin(R) + nn[2] * Math.cos(R)];
        const l = Math.hypot(...nn); nn = nn.map(v => v / l);
        ring.push([vert(b, pt(a, r0, y0), nn), vert(b, pt(a, r1, y1), nn)]);
      }
      for (let i = 0; i < n; i++) { const [a, c] = ring[i], [d, e] = ring[i + 1]; tri(b, a, d, e); tri(b, a, e, c); }
      const cap = (y, r, s) => { const c = vert(b, [x, y, z], [0, s, 0]), v = []; for (let i = 0; i <= n; i++) v.push(vert(b, pt(i / n * Math.PI * 2, r, y), [0, s, 0])); for (let i = 0; i < n; i++) tri(b, c, v[i], v[i + 1]); };
      if (o.top !== false && r1 > 0) cap(y1, r1, 1); if (o.bottom !== false && r0 > 0) cap(y0, r0, -1);
    }
    // Horizontal rod along x or z
    function rod(p, q, r, mat, n = 8) {
      const b = buf(mat), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d), w = d.map(v => v / L);
      const a = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = (s, t) => [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      let u = x(a, w); const l = Math.hypot(...u); u = u.map(v => v / l); const v = x(w, u), R = [];
      for (let i = 0; i <= n; i++) { const g = i / n * 6.28318, N = u.map((c, k) => c * Math.cos(g) + v[k] * Math.sin(g)); R.push([vert(b, p.map((c, k) => c + N[k] * r), N), vert(b, q.map((c, k) => c + N[k] * r), N)]); }
      for (let i = 0; i < n; i++) { tri(b, R[i][0], R[i + 1][0], R[i + 1][1]); tri(b, R[i][0], R[i + 1][1], R[i][1]); }
    }
    function blob(x, y, z, r, mat, seed = 1, sy = 1) {
      const b = buf(mat), n = 12, m = 8, id = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
        const t = j / m * Math.PI, a = (i % n) / n * Math.PI * 2, d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
        const w = 1 + .13 * Math.sin(d[0] * 5 + seed) + .11 * Math.sin(d[1] * 6 + seed * 2) + .12 * Math.sin(d[2] * 5.5 + seed * 3);
        id.push(vert(b, [x + d[0] * r * w, y + d[1] * r * w * sy, z + d[2] * r * w], d));
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; tri(b, id[a], id[a + 1], id[a + n + 2]); tri(b, id[a], id[a + n + 2], id[a + n + 1]); }
    }
    // Vertical prism over a convex polygon [[x,z],...]
    function prism(poly, y0, y1, mat, side = mat) {
      const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
      for (const [y, s] of [[y1, 1], [y0, -1]]) { const b = buf(s > 0 ? mat : side), v = poly.map(p => vert(b, [p[0], y, p[1]], [0, s, 0])); for (let i = 1; i < v.length - 1; i++) tri(b, v[0], v[i], v[i + 1]); }
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; let n = [q[1] - p[1], 0, p[0] - q[0]]; const l = Math.hypot(n[0], n[2]); if (l < 1e-4) return; n = n.map(v => v / l); if ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[2] < 0) n = n.map(v => -v); quad([p[0], y0, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, y1 - y0, 0], n, side, .4); });
    }
    // Shape in the (z,y) or (x,y) plane pushed along the third axis (car bodies, sofa arms)
    function extrude(poly, a0, a1, mat, axis = 'x') {
      const P = (p, a) => axis === 'x' ? [a, p[1], p[0]] : [p[0], p[1], a], N = (u, v) => axis === 'x' ? [0, v, u] : [u, v, 0], S = s => axis === 'x' ? [s, 0, 0] : [0, 0, s];
      const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
      for (const [a, s] of [[a0, -1], [a1, 1]]) { const b = buf(mat), o = vert(b, P(c, a), S(s)), v = poly.map(p => vert(b, P(p, a), S(s))); v.forEach((_, i) => tri(b, o, v[i], v[(i + 1) % v.length])); }
      const en = poly.map((p, i) => { const q = poly[(i + 1) % poly.length]; let n = [q[1] - p[1], p[0] - q[0]]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l]; if ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; });
      const b = buf(mat), m = poly.length, vn = poly.map((_, i) => { const e = en[i], f = en[(i + m - 1) % m]; const n = [e[0] + f[0], e[1] + f[1]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l]; });
      const v = poly.map((p, i) => [vert(b, P(p, a0), N(...vn[i])), vert(b, P(p, a1), N(...vn[i]))]);
      v.forEach((w, i) => { const x = v[(i + 1) % m]; tri(b, w[0], x[0], x[1]); tri(b, w[0], x[1], w[1]); });
    }
    // Rows of wave-shaped roof tiles. pt(u,v,h): point h above the slope; dir(a,b,c): direction in slope coordinates
    function tileRows(pt, dir, [u0, u1], len, holes, mat, o) {
      const { wave, course, amp, lip, base } = o, k = 2 * Math.PI / wave, h = u => base + amp * (.5 - .5 * Math.cos(k * u)), dh = u => amp * .5 * k * Math.sin(k * u);
      const U = cuts([u0, u1, ...holes.flatMap(q => [q[0], q[1]])], wave / 5), n = Math.round(len / course), b = buf(mat), unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
      const strip = (va, vb, ha, hb, nr) => { const st = b.pos.length / 3; U.forEach(u => { const m = nr(u); vert(b, pt(u, va, h(u) + ha), m); vert(b, pt(u, vb, h(u) + hb), m); }); const mv = (va + vb) / 2; for (let i = 0; i < U.length - 1; i++) { const mu = (U[i] + U[i + 1]) / 2; if (holes.some(q => mu > q[0] && mu < q[1] && mv > q[2] && mv < q[3])) continue; const a = st + i * 2; tri(b, a, a + 2, a + 3); tri(b, a, a + 3, a + 1); } b.grids.push([st, b.pos.length / 3]); };
      for (let c = 0; c < n; c++) {
        const a = len * c / n, e = len * (c + 1) / n, V = cuts([a, e, ...holes.flatMap(q => [q[2], q[3]]).filter(v => v > a && v < e)], 9), at = v => lip * (v - a) / (e - a);
        for (let i = 0; i < V.length - 1; i++) strip(V[i], V[i + 1], at(V[i]), at(V[i + 1]), u => unit(dir(-dh(u), -lip / (e - a), 1)));
        strip(e - .0005, e + .0005, lip, c === n - 1 ? -base - amp : 0, () => unit(dir(0, 1, .15)));
      }
    }
    // Smooth curved sheet over a grid of points P[i][j]. Points in the same place share a normal; out(p) tells which way is outside
    function surf(P, mat, out = p => [p[0], (p[1] - .6) * .5, p[2] * .2]) {
      const b = buf(mat), acc = new Map(), id = new Map(), key = p => p.map(v => Math.round(v * 2e4) + 0).join(), cells = []; let side = 0;
      for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < P[i].length - 1; j++) {
        const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], u = q[2].map((c, k) => c - q[0][k]), v = q[3].map((c, k) => c - q[1][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const o = out(q[0].map((c, k) => c)); side += n[0] * o[0] + n[1] * o[1] + n[2] * o[2]; cells.push(q);
        for (const k of new Set(q.map(key))) { const a = acc.get(k) || acc.set(k, [0, 0, 0]).get(k); a[0] += n[0]; a[1] += n[1]; a[2] += n[2]; }
      }
      const s = side < 0 ? -1 : 1, at = p => { const k = key(p); if (!id.has(k)) { const a = acc.get(k); if (Math.abs(p[0]) < 1e-6) a[0] = 0; const l = Math.hypot(...a) * s; id.set(k, vert(b, p, l ? a.map(c => c / l) : [0, 1, 0])); } return id.get(k); };
      for (const q of cells) { const [c, d, e, f] = q.map(at); tri(b, c, d, e); tri(b, c, e, f); }
    }
    /* Wall slab. ax:'x' runs along x (thickness in z), 'z' runs along z.
       t:[near,far] u:[from,to] y:[bottom, top or function] holes:[[u0,u1,v0,v1]] m:[near,far,reveal] */
    function wall(w) {
      const { ax, t, u, y, holes = [], m, seg = .25, ends = true, brk = [] } = w, top = typeof y[1] === 'function' ? y[1] : null;
      const map = w.map || ((a, v, d) => ax === 'x' ? [a, v, d] : [d, v, a]);
      const nr = (a, v, d) => { const o = map(0, 0, 0), p = map(a, v, d); return p.map((c, i) => c - o[i]); };
      const U = cuts([u[0], u[1], ...brk.filter(b => b > u[0] && b < u[1]), ...holes.flatMap(h => [h[0], h[1]])], seg);
      const std = w.map ? [] : y[0] < .1 ? [-.02, .9, 1.55, 2.08, 2.12, 2.4, 2.5, 2.68, 2.85] : [5.18, 5.26]; // common heights, so neighbouring walls share vertices
      const ymax = top ? Math.max(...U.map(top)) : y[1], V = cuts([y[0], ymax, ...std, ...holes.flatMap(h => [h[2], h[3]])].filter(v => v >= y[0] && v <= ymax), seg);
      const uvf = w.uv;
      if (m[0]) panel((a, b) => map(a, b, t[0]), nr(0, 0, -1), m[0], U, V, holes, top, uvf);
      if (m[1]) panel((a, b) => map(a, b, t[1]), nr(0, 0, 1), m[1], U, V, holes, top, uvf);
      const T = cuts(t, seg), R = m[2] || m[0] || m[1], H = w.reveal || R;
      for (const h of holes) {
        const hv = cuts([h[2], h[3]], seg), hu = cuts([h[0], h[1]], seg);
        panel((a, b) => map(h[0], b, a), nr(1, 0, 0), H, T, hv, []); panel((a, b) => map(h[1], b, a), nr(-1, 0, 0), H, T, hv, []);
        panel((a, b) => map(b, h[3], a), nr(0, -1, 0), H, T, hu, []); if (h[2] > y[0] + .01) panel((a, b) => map(b, h[2], a), nr(0, 1, 0), w.sill || H, T, hu, []);
      }
      if (ends) {
        for (const [a, s] of [[u[0], -1], [u[1], 1]]) panel((d, b) => map(a, b, d), nr(s, 0, 0), R, T, V, [], top && (() => top(a)));
        panel((d, a) => map(a, top ? top(a) : y[1], d), nr(0, 1, 0), w.cap || R, T, U, []);
        if (w.under) panel((d, a) => map(a, y[0], d), nr(0, -1, 0), R, T, U, []);
      }
      if (w.solid !== false && !w.map) {
        const c = [...new Set([u[0], u[1], ...holes.flatMap(h => [h[0], h[1]])])].sort((a, b) => a - b);
        for (let i = 0; i < c.length - 1; i++) {
          const mid = (c[i] + c[i + 1]) / 2, h = holes.find(h => mid > h[0] && mid < h[1]), ty = top ? Math.min(ymax, top(mid)) : y[1];
          const S = (a, b) => b - a > .02 && (ax === 'x' ? solid(c[i], c[i + 1], t[0], t[1], a, b, true) : solid(t[0], t[1], c[i], c[i + 1], a, b, true));
          h ? (S(y[0], h[2]), S(h[3], ty)) : S(y[0], ty);
        }
      }
    }
    return {
      parts, solids, dyn, box, rbox, cyl, rod, blob, prism, extrude, wall, quad, solid, panel, cuts, tileRows, surf,
      group: g => { group = g; }, tag: g => { tag = g; },
      at(x, z, deg, f, y = 0) { const o = M, r = deg * Math.PI / 180; M = { x, y, z, c: Math.cos(r), s: Math.sin(r) }; f(); M = o; },
      door(d, f) { const g = group; group = 'd' + dyn.length; dyn.push({ id: group, layer: g, ...d }); f(); group = g; }
    };
  }
  root.Kit = Kit;
})(typeof self !== 'undefined' ? self : globalThis);
