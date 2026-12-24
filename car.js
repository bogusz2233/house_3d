// Audi A4 Avant (B7, 2005) in metres, true size: 4.586 long, 1.772 wide (1.937 over the mirrors), 1.427 high with roof rails,
// wheelbase 2.648, track 1.522, tyres 205/55 R16. Look follows a photo: black, silver rails, 9-spoke alloys.
// Drawn round the origin: nose towards +z, wheels standing on y = 0.
(function (root) {
  const L = 4.586, WID = 1.772, HT = 1.427, BASE = 2.648, TRACK = 1.522, TYRE = .316, FA = 1.39, RA = FA - BASE, ARCH = .345;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // smooth curve through [x, y] points without overshoot
  const curve = pts => {
    pts = pts.slice().sort((a, b) => a[0] - b[0]);
    const n = pts.length, d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0])), m = pts.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
    return x => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, u = 1 - t; return pts[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + pts[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u; };
  };
  const look = (xs, ys, x) => { let a = 0, b = xs.length - 1; if (x <= xs[0]) return ys[0]; if (x >= xs[b]) return ys[b]; while (b - a > 1) { const c = a + b >> 1; xs[c] <= x ? a = c : b = c; } return mix(ys[a], ys[b], (x - xs[a]) / (xs[b] - xs[a] || 1)); };

  /* ---------- body shape ---------- plan outline (right half, front centre to rear centre), then insets by height */
  const h = L / 2, w = WID / 2, C = [[-.3, h - .018], [0, h], [.3, h - .018], [.55, h - .085], [.70, h - .19], [.79, h - .34], [.845, h - .59], [.870, 1.35], [.880, .9], [w, .3], [w, -.4], [.882, -1.0], [.870, -1.5], [.84, -1.85], [.78, -2.08], [.66, -h + .075], [.45, -h + .02], [.2, -h + .003], [0, -h], [-.2, -h + .003]];
  const OX = [], OZ = [], OS = [];
  for (let i = 1; i < C.length - 2; i++) for (let k = 0; k < 40 || (i === C.length - 3 && k === 40); k++) { const t = k / 40, q = a => .5 * (2 * C[i][a] + (C[i + 1][a] - C[i - 1][a]) * t + (2 * C[i - 1][a] - 5 * C[i][a] + 4 * C[i + 1][a] - C[i + 2][a]) * t * t + (3 * C[i][a] - C[i - 1][a] - 3 * C[i + 1][a] + C[i + 2][a]) * t * t * t); OX.push(q(0)); OZ.push(q(1)); }
  OX.forEach((x, i) => OS.push(i ? OS[i - 1] + Math.hypot(x - OX[i - 1], OZ[i] - OZ[i - 1]) : 0));
  const S = OS[OS.length - 1], top = OX.indexOf(Math.max(...OX)), NZ = OZ.map(z => -z);
  const sZ = z => look(NZ, OS, -z), sX = x => look(OX.slice(0, top), OS.slice(0, top), x), rX = OX.slice(top).reverse(), rS = OS.slice(top).reverse(), sXr = x => look(rX, rS, x);
  const norm = s => { const e = .02; if (s < 1e-6) return [0, 1]; if (s > S - 1e-6) return [0, -1]; const a = clamp(s - e, 0, S), b = clamp(s + e, 0, S), dx = look(OS, OX, b) - look(OS, OX, a), dz = look(OS, OZ, b) - look(OS, OZ, a), l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
  const inSide = curve([[.18, .06], [.30, .022], [.48, .005], [.62, 0], [.72, .004], [.84, .022], [.99, .055]]), inFront = curve([[.18, .07], [.26, .015], [.40, 0], [.50, .004], [.60, .03], [.74, .075]]), inRear = curve([[.18, .07], [.28, .02], [.45, 0], [.62, .006], [.67, .032], [.74, .045], [.99, .10]]);
  const yTop = curve([[h, .70], [2.1, .735], [1.8, .80], [1.39, .86], [1.0, .905], [.7, .93], [0, .945], [-1, .965], [-1.9, .985], [-h, .985]]);
  const yt = s => yTop(look(OS, OZ, s));
  const wallP = (s, y) => { const n = norm(s), e = Math.max(0, 1 - (yt(s) - y) / .05), i = n[0] ** 2 * inSide(y) + (n[1] > 0 ? inFront(y) : inRear(y)) * n[1] ** 2 + .028 * e * e; return [Math.max(0, look(OS, OX, s) - n[0] * i), y, look(OS, OZ, s) - n[1] * i]; };
  const HC = curve([[2.225, .705], [2.15, .735], [2.0, .785], [1.6, .872], [1.2, .925], [.95, .952], [.80, 1.03], [.45, 1.225], [.2, 1.35], [0, 1.39], [-.3, 1.403], [-1, 1.395], [-1.6, 1.36], [-1.93, 1.315], [-2.0, 1.22], [-2.15, .99]]); // height on the centre line
  const HE = curve([[.80, .90], [.45, 1.09], [.15, 1.25], [0, 1.305], [-.3, 1.335], [-1, 1.328], [-1.6, 1.295], [-1.86, 1.25], [-1.95, 1.17], [-2.13, .97]]); // height along the roof edge
  const sect = (z, xb, y0) => { const e = z > .8 ? y0 : Math.max(y0, HE(z)), g = e - y0; return { z, xb, y0, e, xe: Math.max(0, xb - .38 * g - .35 * g * g), c: Math.max(e, HC(z)) }; };
  const sideP = (q, y) => { const g = y - q.y0; return [Math.max(0, q.xb - .38 * g - .35 * g * g), y, q.z]; }, topP = (q, x) => [x, q.e + (q.c - q.e) * (1 - Math.pow(Math.min(1, Math.abs(x) / (q.xe || 1)), 2.2)), q.z];

  root.Audi = function (K) {
    const { box, rbox, rod, surf, solid } = K, flip = P => P.map(r => r.map(p => [-p[0], p[1], p[2]])), pair = (P, m, o) => { surf(P, m, o); surf(flip(P), m, o && (p => { const v = o([-p[0], p[1], p[2]]); return [-v[0], v[1], v[2]]; })); };
    const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
    // shell: one column of points per place on the outline, from the sill up over the shoulder and glass to the centre line
    const axle = z => [FA, RA].find(a => Math.abs(z - a) <= ARCH + 1e-4), cols = range(0, S, 170).filter(s => { const z = look(OS, OZ, s); return ![FA, RA].some(a => Math.abs(z - a) < ARCH + .004); });
    for (const a of [FA, RA]) { for (let i = 0; i <= 26; i++) cols.push(sZ(a + ARCH * Math.cos(i / 26 * Math.PI))); cols.push(sZ(a + ARCH + .002), sZ(a - ARCH - .002)); }
    cols.sort((a, b) => a - b);
    const tz = [], tx = [], ty = [], shell = cols.map(s => {
      const z = look(OS, OZ, s), a = axle(z), y0 = a === undefined ? .19 : TYRE + Math.sqrt(Math.max(0, ARCH ** 2 - (z - a) ** 2)), y1 = yt(s), c = range(0, 1, 13).map(t => wallP(s, mix(y0, y1, 1 - (1 - t) ** 1.5))), e = c[13], q = sect(e[2], e[0], y1);
      tz.push(-e[2]); tx.push(e[0]); ty.push(y1);
      for (let i = 1; i <= 7; i++) c.push(sideP(q, mix(q.y0, q.e, i / 7))); for (let i = 1; i <= 11; i++) c.push(topP(q, q.xe * (1 - (i / 11) ** 1.4))); return c;
    });
    pair(shell, 'carp');
    pair(shell.map(c => [c[0], [Math.min(c[0][0], .52), c[0][1], c[0][2]]]), 'black', () => [0, -1, 0]); // wheel housings and underside edge
    box(-.53, .17, -2.08, .53, .66, 2.08, 'black', { seg: 1 });
    const at = z => sect(z, look(tz, tx, -z), look(tz, ty, -z)), side = (z, y) => sideP(at(z), y), over = (z, x) => topP(at(z), x);

    // thin pieces laid on the shell: F(u, v) gives the point, off lifts it clear
    const lay = (F, U, V, off, mat, one) => {
      const e = .002, P = U.map(u => V.map(v => { const vv = typeof v === 'function' ? v(u) : v, p = F(u, vv), a = F(u + e, vv).map((c, i) => c - F(u - e, vv)[i]), b = F(u, vv + e).map((c, i) => c - F(u, vv - e)[i]); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1, g = n[0] * p[0] + n[1] * (p[1] - .6) * .5 + n[2] * p[2] * .2 < 0 ? -1 : 1; return p.map((c, i) => c + n[i] / l * g * off); }));
      one ? surf(P, mat) : pair(P, mat);
    };
    const between = (lo, hi, n) => range(0, 1, n).map(t => u => mix(lo(u), hi(u), t)), k = v => () => v;
    const disc = (s, y, r, off, mat) => { const F = (a, q) => wallP(s + Math.cos(a) * q, y + Math.sin(a) * q); lay(F, range(0, Math.PI * 2, 20), [.0005 + r * .02, r * .5, r], off, mat); };
    const tube = (pts, r, mat, both) => { const P = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = b.map((c, j) => c - a[j]), l = Math.hypot(...d), t = d.map(c => c / l), up = Math.abs(t[1]) > .8 ? [0, 0, 1] : [0, 1, 0]; let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const m = Math.hypot(...u); u = u.map(c => c / m); const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; return range(0, Math.PI * 2, 8).map(g => p.map((c, j) => c + (u[j] * Math.cos(g) + v[j] * Math.sin(g)) * r)); }); const mid = new Map(); P.forEach((R, i) => R.forEach(p => mid.set(p.map(c => c.toFixed(5)).join(), pts[i]))); const out = p => { const c = mid.get(p.map(x => x.toFixed(5)).join()) || p; return p.map((x, j) => x - c[j]); }; both ? pair(P, mat, out) : surf(P, mat, out); };
    const ring = (c, R, r, mat) => surf(range(0, Math.PI * 2, 22).map(a => range(0, Math.PI * 2, 6).map(b => [c[0] + Math.cos(a) * (R + r * Math.cos(b)), c[1] + Math.sin(a) * (R + r * Math.cos(b)), c[2] + r * Math.sin(b)])), mat, p => { const x = p[0] - c[0], y = p[1] - c[1], l = Math.hypot(x, y); return [x - x / l * R, y - y / l * R, p[2] - c[2]]; });
    const egg = (c, r, mat) => pair(range(0, Math.PI, 10).map(a => range(0, Math.PI * 2, 16).map(b => [c[0] + r[0] * Math.cos(a), c[1] + r[1] * Math.sin(a) * Math.sin(b), c[2] + r[2] * Math.sin(a) * Math.cos(b)])), mat, p => p.map((v, i) => v - c[i]));

    /* ---------- glass ---------- */
    const belt = z => look(tz, ty, -z) + .012, roof = z => Math.min(at(z).e - .028, 1.0 + (z + 1.90) * .72);
    lay(side, range(.69, -1.89, 60), between(z => belt(z) - .012, z => Math.max(belt(z), roof(z) + .012), 5), .002, 'chrome');
    lay(side, range(.655, -1.865, 60), between(belt, z => Math.max(belt(z), roof(z)), 5), .004, 'black');
    for (const [a, b] of [[.64, -.155], [-.235, -.975], [-1.045, -1.84]]) lay(side, range(a, b, 26), between(z => belt(z) + .008, z => Math.max(belt(z) + .008, roof(z) - .01), 5), .006, 'cargl');
    const across = (z0, b0, z1, b1, gap) => (a, t) => { const z = mix(z0 - b0 * a * a, z1 - b1 * a * a, t); return over(z, a * Math.max(.01, at(z).xe - gap)); };
    lay(across(.965, .15, .90, .15, .06), range(-.99, .99, 30), range(0, 1, 2), .003, 'black', 1);
    lay(across(.915, .15, .17, .10, .035), range(-.99, .99, 30), range(0, 1, 18), .004, 'cargl', 1);
    lay(across(-1.945, -.02, -2.10, 0, .07), range(-.99, .99, 24), range(0, 1, 8), .005, 'cargl', 1);
    for (const [a, b] of [[-.55, .02], [.05, .62]]) { const p = over(.90 - .15 * a * a, a), q = over(.83 - .12 * b * b, b); tube(range(0, 1, 6).map(t => { const o = over(mix(p[2], q[2], t), mix(a, b, t)); return [o[0], o[1] + .016, o[2]]; }), .007, 'black'); }

    /* ---------- panel gaps, trim ---------- */
    const gap = (f, y0, y1) => lay((u, y) => wallP(sZ(f(y) + u), y), [-.0025, .0025], range(y0, y1, 12), .0015, 'black'), wall = (z, y) => wallP(sZ(z), y);
    gap(k(.80), .27, .925); gap(k(-.20), .27, .945); gap(y => -.905 - .09 * clamp((y - .5) / .3, 0, 1), .30, .96);
    lay(wall, range(.80, -.90, 30), [.267, .272], .0015, 'black');
    lay((s, x) => over(s, at(s).xe * x), range(2.06, .98, 30), [.945, .953], .0015, 'black');
    for (const [a, b] of [[.775, -.18], [-.22, -.86]]) { lay(wall, range(a, b, 16), [.50, .505, .535, .54], .007, 'carp'); lay(wall, range(a, b, 16), [.529, .537], .009, 'chrome'); }
    for (const z of [-.09, -.86]) { const p = wall(z, .815)[0]; for (const s of [-1, 1]) { rbox(s > 0 ? p + .012 : -p - .034, .80, z - .095, s > 0 ? p + .034 : -p - .012, .832, z + .095, .010, 'carp'); for (const e of [-.08, .08]) rod([s * (p - .01), .816, z + e], [s * (p + .022), .816, z + e], .011, 'carp'); } }
    lay(wall, range(.955, .90, 3), [.685, .70, .715], .005, 'lampg');
    egg([.8715, 1.0, .60], [.097, .062, .052], 'carp'); egg([.874, 1.0, .575], [.082, .050, .034], 'chrome'); pair([[[.79, .945, .64], [.79, .945, .56]], [[.86, .965, .62], [.86, .965, .57]]], 'black', () => [0, -1, 0]);
    // roof rails, highest point of the car
    const rail = z => { const t = clamp((.04 - z) / 1.76, 0, 1), f = Math.min(1, Math.min(t, 1 - t) / .13), p = over(z, at(z).xe - .035), r = f * f * (3 - 2 * f); return [p[0], mix(p[1], HT - .013 - Math.max(0, -z - .9) * .05, r), z]; };
    tube(range(.04, -1.72, 44).map(rail), .013, 'alloy', 1); { const a = rail(-.86), b = over(-.86, a[0]); pair([[[a[0], a[1], -.83], [a[0], b[1] - .01, -.82]], [[a[0], a[1], -.89], [a[0], b[1] - .01, -.90]]], 'alloy', () => [1, 0, 0]); }

    /* ---------- front ---------- */
    const sgn = (F, inv) => (x, y) => { const p = F(inv(Math.abs(x)), y); return x < 0 ? [-p[0], p[1], p[2]] : p; }, front = sgn(wallP, sX), back = sgn(wallP, sXr), gw = y => mix(.215, .30, clamp((y - .25) / .36, 0, 1)) - .035 * clamp((y - .635) / .04, 0, 1) ** 2 - .02 * clamp((.275 - y) / .025, 0, 1) ** 2;
    const grille = (a, b, y0, y1, off, m, n = 24) => lay((t, y) => front(t * gw(clamp(y, .25, .675)), y), range(a, b, n), range(y0, y1, Math.max(1, Math.round((y1 - y0) / .03))), off, m, 1);
    grille(-1, 1, .25, .675, .002, 'black'); for (let y = .272; y < .665; y += .0245) if (y < .37 || y > .515) grille(-.985, .985, y, y + .006, .007, 'grl'); for (let i = -4; i <= 4; i++) for (const [a, b] of [[.255, .38], [.515, .67]]) grille(i / 4.6 - .006, i / 4.6 + .006, a, b, .005, 'grl', 1);
    grille(-.985, .985, .382, .512, .010, 'grl');
    { const e = [], put = (x, y) => { const p = front(x, y); e.push([p[0], p[1], p[2] + .005]); }; for (const y of range(.25, .675, 26)) put(gw(y), y); for (const t of range(1, -1, 20).slice(1, -1)) put(t * gw(.675), .675); for (const y of range(.675, .25, 26)) put(-gw(y), y); for (const t of range(-1, 1, 14).slice(1)) put(t * gw(.25), .25); tube(e, .0105, 'chrome'); }
    const plate = (z, y, d) => { const f = z + d * .008; box(-.26, y - .055, Math.min(z, f), .26, y + .055, Math.max(z, f), 'plate', { seg: 1 }); const x = d > 0 ? -.26 : .217; box(x, y - .054, Math.min(z, f + d * .001), x + .043, y + .054, Math.max(z, f + d * .001), 'eu', { seg: 1 }); };
    plate(front(0, .445)[2] + .006, .445, 1); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .047; ring([x, .59, front(x, .59)[2] + .013], .0275, .0042, 'chrome'); }
    const a0 = sX(.375), a1 = sZ(1.80), lt = s => clamp((s - a0) / (a1 - a0), 0, 1), lampLo = s => .578 + .075 * lt(s) ** 1.6, lampHi = s => Math.max(lampLo(s), yt(s) - .024 - .04 * clamp((lt(s) - .85) / .15, 0, 1) ** 2);
    lay(wallP, range(a0 - .006, a1 + .006, 30), between(s => lampLo(s) - .007, s => lampHi(s) + .006, 4), .0015, 'black'); lay(wallP, range(a0, a1, 30), between(lampLo, lampHi, 5), .004, 'lampg');
    for (const [t, r] of [[.24, .041], [.47, .046]]) { const s = mix(a0, a1, t), y = (lampLo(s) + lampHi(s)) / 2; disc(s, y, r, .006, 'grl'); disc(s, y, r * .9, .008, 'chrome'); disc(s, y, r * .42, .010, 'lampg'); }
    lay(wallP, range(mix(a0, a1, .66), mix(a0, a1, .86), 8), between(s => lampLo(s) + .014, s => lampHi(s) - .014, 3), .007, 'amber');
    const b0 = sX(.31), b1 = sX(.735); lay(wallP, range(b0, b1, 16), between(k(.262), s => .352 - .02 * (s - b0), 3), .002, 'black'); lay(wallP, range(b0, b1, 16), [.303, .315], .007, 'carp'); disc(sX(.575), .308, .046, .009, 'black'); disc(sX(.575), .308, .038, .012, 'lampg'); disc(sX(.575), .308, .02, .014, 'chrome');

    /* ---------- rear ---------- */
    const r0 = sZ(-1.93), r1 = sXr(.50); lay(wallP, range(r0, r1, 22), between(s => .715 + .02 * (r1 - s), s => .905 - .02 * (r1 - s), 5), .004, 'tail'); lay(wallP, range(mix(r0, r1, .3), r1 - .02, 14), between(k(.785), k(.825), 2), .006, 'lampg');
    lay(back, range(-.735, .735, 30), [.662, .667], .002, 'black', 1); for (const x of [.655, -.655]) lay(back, [x - .0025, x + .0025], range(.667, .94, 8), .006, 'black', 1);
    lay(back, range(-.30, .30, 10), [.70, .84], .002, 'black', 1); plate(back(.2, .77)[2] - .008, .77, -1); for (let i = 0; i < 4; i++) ring([(i - 1.5) * .047, .895, back(0, .895)[2] - .007], .0275, .0042, 'chrome');
    lay(back, range(-.62, .62, 20), [.19, .27], .003, 'grl', 1); for (const x of [-.50, -.42]) rod([x, .215, -2.0], [x, .215, -h + .03], .028, 'chrome', 14);

    /* ---------- wheels ---------- 205/55 R16 on nine-spoke alloys */
    const wheel = (s, z0) => {
      const X = s * TRACK / 2, P = (x, r, a) => [X + s * x, TYRE + r * Math.cos(a), z0 + r * Math.sin(a)], turn = (prof, mat, out, n = 40) => surf(range(0, Math.PI * 2, n).map(a => prof.map(([x, r]) => P(x, r, a))), mat, out), O = d => () => [s * d, 0, 0];
      turn([[-.099, .203], [-.1025, .25], [-.098, .287], [-.084, .310], [-.045, .316], [.045, .316], [.084, .310], [.098, .287], [.1025, .25], [.099, .203]], 'tyre', p => [0, p[1] - TYRE, p[2] - z0]);
      turn([[.099, .210], [.104, .203], [.100, .193], [.086, .187]], 'alloy', O(1)); turn([[.086, .187], [-.05, .176]], 'grl', p => [0, TYRE - p[1], z0 - p[2]]); turn([[-.05, .19], [-.05, .001]], 'tyre', O(1)); turn([[0, .142], [0, .001]], 'grl', O(1), 24);
      const face = r => .097 - .012 * clamp((r - .05) / .14, 0, 1), half = r => mix(.0185, .044, clamp((r - .05) / .13, 0, 1));
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, R = [.048, .08, .12, .16, .192], E = (r, q, x) => P(x, r, a + q * half(r) / r); surf(R.map(r => [-1, -.7, 0, .7, 1].map(q => E(r, q, face(r) - (Math.abs(q) === 1 ? .006 : 0)))), 'alloy', O(1)); for (const q of [-1, 1]) surf(R.map(r => [E(r, q, face(r) - .006), E(r, q, .045)]), 'alloy', () => [0, -Math.sin(a) * q, Math.cos(a) * q]); }
      turn([[.0965, .062], [.099, .034], [.099, .001]], 'alloy', O(1), 24); turn([[.0985, .031], [.103, .027], [.103, .001]], 'grl', O(1), 20);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, c = P(0, .046, a); rod([X + s * .09, c[1], c[2]], [X + s * .1005, c[1], c[2]], .006, 'black', 8); }
    };
    for (const s of [-1, 1]) for (const z of [FA, RA]) wheel(s, z);
    solid(-w, w, -h, h, 0, HT);
  };
  root.Audi.size = { L, W: WID, H: HT };
})(typeof self !== 'undefined' ? self : globalThis);
