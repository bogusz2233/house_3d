// Ground floor after the interior designer's drawings A.01 (functional layout) and A.02 (electrical installation): kitchen, pantry, WC, hall, living room,
// ceiling lights, switches and sockets. house.js keeps the earlier layout, because the baked light is tied to its exact points: here the replaced parts are
// left out and the new ones drawn. Their light, and the changed light on what stayed, comes from layout-light.js.
(function (root) {
  const W0 = .49, HI = 2.85, near = (a, b, e = .012) => Math.abs(a - b) < e, KX = 3.347, KB = 3.945; // KX..KB: fridge and oven units
  // ceiling lights of A.02: number on the drawing, room, x, z, height of a pendant
  const LAMPS = [['10', 'kitchen', 2.13, 2.20], ['9', 'kitchen', .94, 3.29, 1.68], ['9', 'kitchen', 1.39, 3.29, 1.68], ['12', 'pantry', 4.10, 1.38], ['4', 'living', 4.00, 4.24], ['8', 'living', 1.99, 5.08, 1.62], ['8', 'living', 2.49, 5.08, 1.62], ['7', 'living', 2.69, 7.26],
    ['3', 'corridor', 6.07, 4.24], ['5', 'wc', 6.17, 1.90], ['5', 'wc', 6.17, 2.52], ['1', 'entrance', 8.17, 2.28], ['2', 'entrance', 8.17, 3.28]].map(([no, room, x, z, y]) => ({ no, room, x, z, y }));
  // switches and sockets of A.02: x, z, direction the wall faces, height of the centre, what is in the frame (s socket, 1 switch, 2 double switch, d door phone)
  const POINTS = [[W0, .79, 'E', 1.1, 'sss'], [W0, 1.49, 'E', 1.1, 'ss'], [W0, 2.99, 'E', 1.1, '2ss'], [W0, 3.73, 'E', .3, 's'], [3.367, .79, 'W', 1.1, 'sss'], [3.50, .95, 'E', .3, 's'], [3.50, .95, 'E', 1.4, '1'], [4.70, 1.90, 'W', .3, 's'], [4.10, 3.14, 'N', .3, 's'],
    [1.842, 3.10, 'E', .8, 'ss'], [3.49, 3.28, 'S', .3, 's'], [3.50, 3.28, 'S', 1.4, '111'], [5.60, 3.28, 'S', .3, 's'], [5.60, 3.28, 'S', 1.4, '1'], [6.95, 3.28, 'S', .3, 's'], [6.95, 3.28, 'S', 1.4, '11'], [6.93, 3.12, 'N', 1.2, '1s'], [5.59, 3.12, 'N', 1.3, 's'],
    [7.31, 3.13, 'E', .3, 's'], [7.31, 3.13, 'E', 1.4, '11'], [8.70, 1.28, 'S', .3, 's'], [8.64, 1.28, 'S', 1.4, '11'], [8.84, 1.28, 'S', 1.45, 'd'], [7.15, 4.64, 'W', .3, 's'], [4.87, 6.21, 'N', .3, 's'], [4.87, 6.21, 'N', 1.4, '11'], [6.16, 6.21, 'N', 1.4, '1'],
    [W0, 6.07, 'E', .3, 's'], [1.09, 9.06, 'N', .3, 's'], [4.50, 9.06, 'N', .3, 's'], [4.70, 6.45, 'W', .3, 's'], [4.70, 6.45, 'W', 1.4, '11']];
  let kit = null;

  function draw() {
    const K = Kit(), { box, rbox, cyl, rod, blob, wall, quad, solid, group, at, tag, panel, cuts } = K, P = 'plaster', so = { solid: true };

    /* ---------- walls ---------- */
    group('g');
    wall({ ax: 'z', t: [3.367, 3.50], u: [.49, 1.05], y: [-.05, HI], m: [P, P] });              // short wall between the sink run and the pantry
    wall({ ax: 'x', t: [3.14, 3.28], u: [3.287, 4.99], y: [-.05, HI], m: [P, P] });            // behind the oven
    box(4.45, -.05, 2.307, 4.70, HI, 2.808, P, { seg: .25, solid: true });                     // flues in the pantry
    quad([.49, .004, .49], [4.21, 0, 0], [0, 0, 2.79], [0, 1, 0], 'tile', .25);
    box(3.272, 0, 3.14, 3.287, .07, 3.295, 'white'); box(3.272, 0, 3.28, 3.40, .07, 3.295, 'white');
    for (const [x, z, f, h, set] of POINTS) {
      const n = set.length, w = .071, ax = f === 'E' || f === 'W', s = f === 'E' || f === 'S' ? 1 : -1, S = ax ? s < 0 ? -1 : 1 : 1;
      const B = (u0, u1, v0, v1, d0, d1, m) => { const [a, b] = [s * d0, s * d1].sort((p, q) => p - q); ax ? box(x + a, h + v0, z + S * (u0 + u1) / 2 - (u1 - u0) / 2, x + b, h + v1, z + S * (u0 + u1) / 2 + (u1 - u0) / 2, m, { seg: 1 }) : box(x + (u0 + u1) / 2 - (u1 - u0) / 2, h + v0, z + a, x + (u0 + u1) / 2 + (u1 - u0) / 2, h + v1, z + b, m, { seg: 1 }); };
      if (set === 'd') { B(-.06, .06, -.10, .10, 0, .022, 'white'); B(-.045, .045, .0, .075, .022, .024, 'black'); B(-.03, .03, -.06, -.035, .022, .025, 'metal'); continue; }
      B(-n * w / 2 - .006, n * w / 2 + .006, -.042, .042, 0, .008, 'white');
      [...set].forEach((c, i) => { const u = (i - (n - 1) / 2) * w; if (c === 's') { B(u - .024, u + .024, -.024, .024, .008, .0095, 'cab'); for (const e of [-.0095, .0095]) B(u + e - .003, u + e + .003, -.003, .003, .0095, .010, 'black'); } else { B(u - .029, u + .029, -.029, .029, .008, .012, 'white'); B(u - .030, u - .029, -.029, .029, .008, .0125, 'metal'); if (c === '2') B(u - .0006, u + .0006, -.029, .029, .012, .0125, 'metal'); } });
    }
    group('u');
    for (const { x, z, y } of LAMPS) if (y) { rod([x, y + .1, z], [x, HI, z], .004, 'black', 4); cyl(x, z, HI - .02, HI, .045, .045, 'frame', { n: 14 }); cyl(x, z, y - .06, y + .12, .11, .03, 'frame', { n: 18, bottom: false }); cyl(x, z, y - .05, y - .045, .09, .09, 'lamp', { n: 16 }); }
      else { cyl(x, z, HI - .06, HI, .17, .17, 'white', { n: 24, top: false, bottom: false }); cyl(x, z, HI - .062, HI - .058, .165, .165, 'lamp', { n: 24 }); }

    /* ---------- kitchen ---------- */
    group('gf'); tag('gf');
    const T = 1.05, E = 3.367, F = 3.338, S1 = 3.637, PX = 1.842; // fronts, end of the sink run, body and worktop of the peninsula, its end
    const front = (ax, a, b, y0, y1, t, s, m = 'cab', d = .018) => { const [p, q] = [t, t + s * d].sort((u, v) => u - v); ax === 'x' ? box(a + .0025, y0, p, b - .0025, y1, q, m, { seg: .4 }) : box(p, y0, a + .0025, q, y1, b - .0025, m, { seg: .4 }); };
    const bar = (ax, a, b, y, t, s) => ax === 'x' ? rod([a, y, t + s * .028], [b, y, t + s * .028], .006, 'steel', 6) : rod([t + s * .028, y, a], [t + s * .028, y, b], .006, 'steel', 6);
    box(W0, 0, .49, 1.0, .1, 2.76, 'dark', { faces: 'X' }); box(1.0, 0, .49, E, .1, 1.0, 'dark', { faces: 'Z' });
    box(W0, .1, .49, T, .87, F, 'cab', { ...so, faces: 'X' }); box(T, .1, .49, 2.769, .87, T, 'cab', { faces: 'Z' }); solid(T, E, .49, T, .1, .87);
    // along the west wall: access to the corner unit, drawers under the hob, 30 cm pull-out
    front('z', 1.09, 1.588, .105, .862, T, 1); bar('z', 1.40, 1.54, .80, T, 1); front('z', 2.388, 2.736, .105, .862, T, 1); bar('z', 2.49, 2.63, .80, T, 1);
    for (const [a, b] of [[.105, .355], [.36, .61], [.615, .862]]) { front('z', 1.588, 2.388, a, b, T, 1); bar('z', 1.84, 2.14, b - .05, T, 1); }
    // under the window: 15 cm pull-out, sink 90, dishwasher 60, open shelves 60
    front('x', 1.09, 1.27, .105, .862, T, 1); bar('x', 1.13, 1.23, .80, T, 1); front('x', 1.27, 1.72, .105, .862, T, 1); front('x', 1.72, 2.169, .105, .862, T, 1); bar('x', 1.54, 1.68, .80, T, 1); bar('x', 1.76, 1.90, .80, T, 1); front('x', 2.169, 2.769, .105, .862, T, 1); bar('x', 2.33, 2.61, .80, T, 1);
    box(2.769, .1, .49, 2.787, .87, 1.068, 'cab'); box(E - .018, .1, .49, E, .87, 1.068, 'cab'); box(2.787, .1, .50, E - .018, .87, .515, 'cab', { faces: 'Z' }); for (const y of [.1, .36, .615, .85]) box(2.787, y, .515, E - .018, y + .018, 1.06, 'oak', { seg: .3 });
    for (const [x, y, m] of [[2.86, .118, 'terr'], [3.02, .118, 'linen'], [2.90, .378, 'white'], [3.2, .378, 'terr']]) cyl(x, .86, y, y + .15, .06, .07, m, { n: 16 }); for (let i = 0; i < 6; i++) box(2.83 + i * .035, .633, .72, 2.857 + i * .035, .80 + (i % 3) * .015, .95, ['terr', 'fabric', 'linen', 'dark', 'lemon', 'leaf'][i]);
    // peninsula: drawers towards the kitchen, a unit opened from the living room by the wall, 30 cm overhang for two stools
    box(1.09, 0, 2.80, 1.78, .1, 3.29, 'dark', { faces: 'zX' }); box(1.05, .1, 2.754, 1.80, .87, F - .018, 'cab', { ...so, faces: 'z' }); for (const [a, b] of [[.105, .355], [.36, .61], [.615, .862]]) { front('x', 1.09, 1.80, a, b, 2.754, -1); bar('x', 1.30, 1.60, b - .05, 2.754, -1); }
    box(1.80, 0, 2.736, PX, .87, F, 'oak', { seg: .3 }); solid(1.8, PX, 2.736, F, 0, .87); box(W0, 0, F - .05, 1.80, .1, F - .04, 'dark', { faces: 'Z' });
    front('x', W0, .79, .105, .862, F - .018, 1, 'oak'); front('x', .79, 1.09, .105, .862, F - .018, 1, 'oak'); front('x', 1.09, 1.80, .105, .862, F - .018, 1, 'oak'); solid(W0, PX, F, S1, .84, .91);
    // worktops, with the sink let in
    const sx = [1.318, 2.122], sz = [.52, 1.03], small = [1.655, 1.775, .62, .93], big = [1.81, 2.075, .57, .98], sink = [sx[0], sx[1], sz[0], sz[1]];
    const slab = (x0, z0, x1, z1, holes, f) => { panel((x, z) => [x, .91, z], [0, 1, 0], 'stone', cuts([x0, x1, ...holes.flatMap(h => [h[0], h[1]])], .2), cuts([z0, z1, ...holes.flatMap(h => [h[2], h[3]])], .2), holes); box(x0, .87, z0, x1, .91, z1, 'stone', { seg: .3, faces: f }); };
    slab(W0, .49, 1.09, S1, [], 'XZy'); slab(1.09, .49, E, 1.09, [sink], 'Zy'); slab(1.09, 2.736, PX, S1, [], 'zXZy');
    panel((x, z) => [x, .9135, z], [0, 1, 0], 'steel', cuts([...sx, small[0], small[1], big[0], big[1]], .2), cuts([...sz, small[2], small[3], big[2], big[3]], .2), [small, big]);
    for (const [a, b, c, d, y] of [[...small, .80], [...big, .74]]) { quad([a, y, c], [b - a, 0, 0], [0, 0, d - c], [0, 1, 0], 'steel', .2); quad([a, y, c], [0, 0, d - c], [0, .9135 - y, 0], [1, 0, 0], 'steel', .2); quad([b, y, c], [0, 0, d - c], [0, .9135 - y, 0], [-1, 0, 0], 'steel', .2); quad([a, y, c], [b - a, 0, 0], [0, .9135 - y, 0], [0, 0, 1], 'steel', .2); quad([a, y, d], [b - a, 0, 0], [0, .9135 - y, 0], [0, 0, -1], 'steel', .2); cyl((a + b) / 2, c + .09, y, y + .003, .035, .035, 'dark', { bottom: false }); }
    for (let i = 0; i < 9; i++) box(1.375, .9135, .60 + i * .044, 1.605, .917, .612 + i * .044, 'steel', { seg: 1 });
    rod([1.79, .91, .545], [1.79, 1.22, .545], .013, 'steel'); rod([1.79, 1.22, .545], [1.79, 1.20, .74], .012, 'steel'); rod([1.79, .97, .545], [1.86, .99, .545], .007, 'steel');
    // hob 80 cm with five zones, hood above, wall units
    box(.52, .911, 1.60, 1.02, .917, 2.376, 'black'); for (const [x, z] of [[.64, 1.735], [.89, 1.735], [.64, 1.988], [.64, 2.241], [.89, 2.241]]) { cyl(x, z, .917, .9178, .088, .088, 'dark', { n: 28, bottom: false }); cyl(x, z, .9178, .9183, .083, .083, 'black', { n: 28, bottom: false }); }
    for (const [a, b, n] of [[.49, 1.588, 2], [2.388, F, 2]]) { box(W0, 1.45, a, .82, 2.35, b, 'cab', { seg: .4, faces: 'yYzZ' }); for (let i = 0; i < n; i++) front('z', a + (b - a) * i / n, a + (b - a) * (i + 1) / n, 1.45, 2.35, .82, 1); }
    box(W0, 1.68, 1.588, .82, 2.35, 2.388, 'cab', { seg: .4, faces: 'yYzZ' }); front('z', 1.588, 2.388, 1.68, 2.35, .82, 1); box(W0, 1.62, 1.60, .93, 1.68, 2.376, 'steel'); solid(W0, .84, .49, F, 1.45, 2.35);
    box(.52, 2.352, .52, .54, 2.36, F - .03, 'lamp', { seg: .5 });
    quad([.492, .91, .49], [0, 0, F - .49], [0, .54, 0], [1, 0, 0], 'tile', .25);
    cyl(1.50, 3.16, .91, 1.02, .07, .11, 'white', { n: 20 }); for (const [a, b] of [[1.48, 3.14], [1.54, 3.18], [1.47, 3.20]]) blob(a, 1.03, b, .036, 'lemon', a * 9);
    // tall units: space for a free-standing fridge 70, tall pull-out 15, oven 60 with a microwave above. Up to the ceiling, because they close the pantry
    const f = KX + .018, Z = [1.69, 1.708, 2.388, 2.406, 2.552, 3.14];
    box(KX, 0, Z[0], KB, HI, Z[1], 'cab', { seg: .3 }); box(f, 0, Z[2], KB, HI, Z[3], 'cab', { seg: .3 }); box(KB - .018, 0, Z[1], KB, HI, Z[2], 'cab', { seg: .3 }); box(f, 2.05, Z[1], KB - .018, HI, Z[2], 'cab', { seg: .3, faces: 'y' });
    box(f, .1, Z[3], KB, HI, Z[5], 'cab', { seg: .3, faces: 'xX' }); box(f + .05, 0, Z[3], KB, .1, Z[5], 'dark', { faces: 'xX' }); solid(KX, KB, Z[0], Z[5], 0, HI);
    front('z', Z[1], (Z[1] + Z[2]) / 2, 2.05, HI - .01, f, -1); front('z', (Z[1] + Z[2]) / 2, Z[2], 2.05, HI - .01, f, -1);
    front('z', Z[2], Z[4], .105, 2.05, f, -1); rod([KX - .028, 1.0, Z[4] - .03], [KX - .028, 1.3, Z[4] - .03], .006, 'steel', 6); front('z', Z[2], Z[4], 2.054, HI - .01, f, -1);
    front('z', Z[4], Z[5], .105, .52, f, -1); bar('z', 2.72, 2.98, .47, KX, -1); front('z', Z[4], Z[5], .525, 1.12, f, -1, 'black', .022); box(KX - .006, 1.02, Z[4] + .01, KX - .004, 1.11, Z[5] - .01, 'steel'); rod([KX - .045, .98, 2.62], [KX - .045, .98, 3.08], .008, 'steel', 8); front('z', Z[4], Z[5], 1.125, 1.33, f, -1); front('z', Z[4], Z[5], 1.335, 1.72, f, -1, 'black', .022); rod([KX - .04, 1.40, 2.62], [KX - .04, 1.40, 3.08], .007, 'steel', 8); front('z', Z[4], Z[5], 1.725, 2.05, f, -1); front('z', Z[4], Z[5], 2.054, HI - .01, f, -1);
    rbox(KX + .012, .02, 1.735, KB - .03, 1.98, 2.362, .012, 'steel'); box(KX + .009, .74, 1.74, KX + .013, .748, 2.357, 'dark'); for (const [a, b] of [[.80, 1.35], [.45, .70]]) rod([KX - .012, a, 1.79], [KX - .012, b, 1.79], .009, 'dark', 8);
    // the pantry door (its leaf is the old sliding one, see apply) under a fixed board
    box(3.352, 2.115, T, 3.37, HI, Z[0], 'cab', { seg: .3 }); box(3.352, 0, T, 3.42, HI, T + .028, 'cab', { seg: .3 });
    for (const y of [.35, .8, 1.25, 1.7, 2.1]) { box(3.505, y, .49, 4.70, y + .025, .79, 'oak', { seg: .4 }); box(4.42, y, .79, 4.70, y + .025, 1.62, 'oak', { seg: .4 }); }
    solid(3.5, 4.7, .49, .79, 0, 2.1); solid(4.42, 4.7, .79, 1.62, 0, 2.1);
    { let k = 0; for (const y of [.375, .825, 1.275, 1.725]) { for (let x = 3.62; x < 4.35; x += .13) { k++; k % 4 ? cyl(x, .64, y, y + .14 + (k * 7 % 5) * .02, .045, .045, ['lemon', 'terr', 'white', 'leaf'][k % 4]) : box(x - .05, y, .56, x + .05, y + .25, .72, 'card'); } for (let z = .95; z < 1.5; z += .3) { k++; k % 2 ? box(4.47, y, z - .1, 4.68, y + .22, z + .12, 'card') : cyl(4.57, z, y, y + .2, .08, .08, 'white'); } } }

    /* ---------- dining and living ---------- */
    const chair = (x, z, r, lift = 0, m = 'fabric') => at(x, z, r, () => { const h = .42 + lift; rbox(-.22, h, -.22, .22, h + .07, .22, .025, m); rbox(-.21, h + .13, .19, .21, h + (lift ? .30 : .44), .24, .02, m); for (const a of [-.19, .19]) { rod([a, h, -.18], [a * 1.1, 0, -.21], .013, 'frame', 6); rod([a, h + .2, .215], [a * 1.1, 0, .22], .013, 'frame', 6); } if (lift) { rod([-.2, .24, -.2], [.2, .24, -.2], .011, 'frame', 6); for (const a of [-.2, .2]) rod([a, .24, -.2], [a, .24, .22], .011, 'frame', 6); } });
    for (const x of [.863, 1.442]) { chair(x, 3.645, 0, .24); solid(x - .2, x + .2, 3.47, 3.86, 0, .9); }
    const tx = [1.485, 2.89], tz = [4.637, 5.527]; box(tx[0], .71, tz[0], tx[1], .75, tz[1], 'oak', { seg: .3 }); for (const x of [tx[0] + .06, tx[1] - .06]) for (const z of [tz[0] + .06, tz[1] - .06]) box(x - .03, 0, z - .03, x + .03, .71, z + .03, 'frame'); solid(tx[0], tx[1], tz[0], tz[1], 0, .75);
    for (const x of [1.866, 2.507]) { chair(x, 4.62, 180); chair(x, 5.545, 0); } chair(1.475, 5.082, 270); chair(2.90, 5.082, 90);
    cyl(2.19, 5.08, .75, .95, .05, .035, 'terr'); for (let i = 0; i < 7; i++) { const a = i * .9, r = .07 + (i % 3) * .03; rod([2.19, .93, 5.08], [2.19 + Math.cos(a) * r, 1.16 + (i % 3) * .05, 5.08 + Math.sin(a) * r], .003, 'leaf', 4); blob(2.19 + Math.cos(a) * r, 1.17 + (i % 3) * .05, 5.08 + Math.sin(a) * r, .035, 'leaf', i); }
    const s = 'sofa', A = .668, B = 1.509, C = 2.446; // corner sofa 0.84 x 2.51 m, chaise 1.78 m
    rbox(A, .06, 6.38, B - .03, .30, 8.88, .03, s); rbox(B - .1, .06, 8.03, C, .30, 8.72, .03, s); rbox(A, .28, 6.38, A + .19, .80, 8.88, .06, s); rbox(A + .02, .28, 6.376, B, .60, 6.52, .05, s); rbox(A + .02, .28, 8.725, B, .60, 8.882, .05, s);
    rbox(A + .19, .29, 6.53, B, .46, 7.268, .05, s); rbox(A + .19, .29, 7.278, B, .46, 8.018, .05, s); rbox(A + .19, .29, 8.028, C, .46, 8.72, .05, s); solid(A, B, 6.376, 8.882, 0, .8); solid(B - .05, C, 8.024, 8.72, 0, .46);
    at(.98, 6.85, 90, () => rbox(-.22, .47, -.06, .22, .86, .07, .05, 'terr')); at(.98, 7.62, 90, () => rbox(-.22, .47, -.06, .22, .86, .07, .05, 'linen')); at(.98, 8.38, 90, () => rbox(-.24, .47, -.06, .24, .86, .07, .05, 'fabric'));
    box(1.62, .005, 6.38, 3.75, .018, 7.94, 'rug', { seg: .3 }); cyl(2.212, 7.37, .34, .37, .30, .30, 'oak', { n: 28 }); cyl(2.212, 7.37, .018, .34, .12, .08, 'frame', { n: 18 }); solid(1.97, 2.45, 7.13, 7.61, 0, .37);
    box(4.30, .18, 6.60, 4.70, .50, 8.61, 'oak', { ...so, seg: .4 }); for (const z of [7.27, 7.94]) box(4.297, .18, z - .002, 4.301, .5, z + .002, 'dark'); box(4.655, .82, 6.99, 4.695, 1.56, 8.22, 'black'); cyl(4.50, 6.8, .5, .72, .06, .04, 'white');
    rbox(W0, 2.28, 7.615, .725, 2.58, 8.42, .03, 'white'); box(.60, 2.279, 7.65, .715, 2.282, 8.385, 'dark'); // air conditioning above the sofa
    { const x = .77, z = 6.02, h = 1.35; cyl(x, z, 0, .34, .13, .17, 'white', { n: 16 }); rod([x, .3, z], [x + .03, h * .75, z], .012, 'trunk', 5); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = .07 + .17 * ((i * 5) % 7) / 7; blob(x + Math.cos(a) * q, h * (.42 + i * .026), z + Math.sin(a) * q, .06 + .022 * (i % 3), 'leaf', i, .45); } solid(x - .17, x + .17, z - .17, z + .17, 0, 1); }

    /* ---------- WC ---------- */
    const bx = 5.195, sh = 2.29; // front of the casing round the cistern, end of the shower
    box(4.995, .004, 1.285, 5.90, .05, sh, 'white', { seg: .3 }); quad([5.89, .05, 1.29], [0, 0, sh - 1.29], [0, 1.95, 0], [1, 0, 0], 'glass2', 9); quad([bx, .05, sh - .005], [5.89 - bx, 0, 0], [0, 1.95, 0], [0, 0, 1], 'glass2', 9); for (const [x, z] of [[5.89, 1.29], [5.89, sh - .005], [bx + .005, sh - .005]]) box(x - .01, .05, z - .01, x + .01, 2.0, z + .01, 'steel'); solid(5.86, 5.92, 1.28, 2.31, 0, 2); solid(4.99, 5.92, 2.26, 2.31, 0, 2);
    rod([5.03, 1.05, 1.786], [5.03, 2.15, 1.786], .011, 'steel'); rod([5.03, 2.15, 1.786], [5.46, 2.15, 1.786], .011, 'steel'); cyl(5.46, 1.786, 2.11, 2.13, .13, .13, 'steel', { n: 24 }); box(4.995, 1.08, 1.70, 5.04, 1.12, 1.87, 'steel');
    quad([4.995, 0, 1.28], [0, 0, 1.84], [0, HI, 0], [1, 0, 0], 'tile', .25); quad([4.99, 0, 1.285], [.92, 0, 0], [0, 2.4, 0], [0, 0, 1], 'tile', .25);
    const q0 = 2.47, y0 = .35, y1 = 2.0, top = 2.74; // shelves open to the shower in the end of the casing
    quad([bx, 0, sh], [0, 0, 3.12 - sh], [0, top, 0], [1, 0, 0], 'tile', .25); quad([4.99, top, sh], [bx - 4.99, 0, 0], [0, 0, 3.12 - sh], [0, 1, 0], 'tile', .25); quad([4.995, 0, sh], [bx - 4.995, 0, 0], [0, y0, 0], [0, 0, -1], 'tile', .25); quad([4.995, y1, sh], [bx - 4.995, 0, 0], [0, top - y1, 0], [0, 0, -1], 'tile', .25);
    quad([4.995, y0, q0], [bx - 4.995, 0, 0], [0, y1 - y0, 0], [0, 0, -1], 'tile', .2); quad([bx - .015, y0, sh], [0, 0, q0 - sh], [0, y1 - y0, 0], [-1, 0, 0], 'tile', .2); quad([bx - .015, y0, sh], [.015, 0, 0], [0, y1 - y0, 0], [0, 0, -1], 'tile', 1); for (const y of [y0 - .01, .75, 1.17, 1.59]) box(4.995, y, sh, bx - .012, y + .012, q0, 'white', { seg: .3 }); quad([4.995, y1, sh], [bx - 5.0, 0, 0], [0, 0, q0 - sh], [0, -1, 0], 'tile', .3);
    for (const [x, y, m] of [[5.05, .762, 'white'], [5.12, .762, 'terr'], [5.07, 1.182, 'cab'], [5.13, 1.182, 'fabric2']]) cyl(x, 2.36, y, y + .17, .026, .026, m, { n: 12 });
    box(5.0, HI - .012, sh + .02, 5.02, HI - .002, 3.10, 'lamp', { seg: .3 }); solid(4.99, bx, sh, 3.12, 0, HI);
    at(bx, 2.707, 90, () => { cyl(0, .28, .18, .39, .12, .175, 'white', { n: 20, sz: 1.32 }); cyl(0, .28, .39, .415, .18, .18, 'white', { n: 20, sz: 1.32 }); box(-.10, .2, 0, .10, .38, .25, 'white'); box(-.12, 1.0, -.001, .12, 1.15, .012, 'steel'); solid(-.18, .18, 0, .52, 0, .42); });
    for (const x of [5.29, 5.80]) rod([x, .42, 3.075], [x, 1.18, 3.075], .013, 'steel', 8); for (let i = 0; i < 9; i++) rod([5.29, .46 + i * .085, 3.07], [5.80, .46 + i * .085, 3.07], .009, 'steel', 8); // electric towel radiator
    const vx = 6.70, v0 = 1.93; wardrobe(vx, 1.285, 7.15, v0, .08, 2.5, 'x', 1); box(vx + .04, 0, 1.285, 7.15, .08, v0, 'dark', { faces: 'xZ' });
    box(vx + .015, .42, v0, 7.15, .84, 3.115, 'oak', { ...so, seg: .3 }); box(vx + .012, .42, 2.52, vx + .0155, .84, 2.524, 'dark'); box(vx, .84, v0, 7.15, .88, 3.12, 'stone', { seg: .3 }); cyl(6.90, 2.56, .88, .99, .15, .185, 'white', { n: 26, sz: 1.3 }); cyl(6.90, 2.56, .985, .992, .165, .165, 'tile', { n: 26, sz: 1.3, bottom: false }); rod([7.11, .88, 2.56], [7.11, 1.12, 2.56], .012, 'steel'); rod([7.11, 1.12, 2.56], [6.97, 1.10, 2.56], .012, 'steel');
    quad([7.142, 1.06, 1.99], [0, 0, 1.07], [0, .90, 0], [-1, 0, 0], 'mirror', .4); box(7.12, 1.985, 1.99, 7.15, 2.005, 3.06, 'lamp', { seg: .3 });

    /* ---------- entrance and hall ---------- */
    function wardrobe(x0, z0, x1, z1, y0, y1, face, n) { box(x0, y0, z0, x1, y1, z1, 'cab', { ...so, seg: .35 }); for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n; box(x0 - .004, y0, z - .003, x0 + .004, y1, z + .003, 'dark'); } for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + (i % 2 ? .08 : n > 1 ? .92 : .9)) / n; rod([x0 - .025, 1.0, z], [x0 - .025, 1.25, z], .006, 'steel', 6); } }
    wardrobe(8.55, 3.087, 9.0, 4.231, .08, 2.6, 'x', 2); box(8.58, 0, 3.087, 9.0, .08, 4.231, 'dark', { faces: 'x' });
    box(8.55, .42, 2.489, 9.0, .46, 3.087, 'oak', { seg: .3 }); box(8.57, .06, 2.495, 9.0, .42, 3.085, 'cab', { seg: .3 }); box(8.566, .235, 2.5, 8.571, .24, 3.08, 'dark'); rbox(8.56, .46, 2.50, 8.985, .51, 3.08, .02, 'fabric'); solid(8.55, 9.0, 2.489, 3.087, 0, .5);
    box(8.98, .52, 2.489, 9.0, 1.85, 3.087, 'oak', { seg: .3 }); for (let i = 0; i < 4; i++) rod([8.98, 1.66, 2.60 + i * .125], [8.92, 1.69, 2.60 + i * .125], .008, 'black', 6);
    // cupboard under the stairs, its doors cut to the slope of the ceiling there
    const slope = x => 2.196 + (9 - x) * .316 - .012, zf = 4.232, D = [7.318, 7.73, 8.14, 8.548];
    for (let i = 0; i < 3; i++) { panel((x, y) => [x, y, zf], [0, 0, -1], 'cab', cuts([D[i] + .002, D[i + 1] - .002], .2), cuts([.07, slope(D[i])], .3), [], slope); for (const x of [D[i] + .002, D[i + 1] - .002]) panel((z, y) => [x, y, z], [x > D[i] + .1 ? 1 : -1, 0, 0], 'cab', [zf, zf + .02], [.07, slope(x)], []); rod([D[i] + (i === 1 ? .05 : .36), 1.0, zf - .025], [D[i] + (i === 1 ? .05 : .36), 1.25, zf - .025], .006, 'steel', 6); }
    box(7.31, .07, zf + .02, 9.0, 2.2, zf + .022, 'dark', { faces: 'z', seg: .5 }); box(7.31, 0, zf + .03, 8.56, .07, zf + .035, 'dark', { faces: 'z' }); solid(7.31, 9.0, zf, 5.08, 0, 2.2);
    box(6.947, .72, 4.287, 7.15, .86, 5.168, 'oak', { seg: .3 }); box(6.945, .72, 4.726, 6.9475, .86, 4.73, 'dark'); solid(6.947, 7.15, 4.287, 5.168, 0, .86); quad([7.142, 1.05, 4.40], [0, 0, .66], [0, .95, 0], [-1, 0, 0], 'mirror', .3); cyl(7.05, 5.0, .86, 1.04, .05, .035, 'terr', { n: 16 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; rod([7.05, 1.02, 5.0], [7.05 + Math.cos(a) * .05, 1.24 + i % 2 * .05, 5.0 + Math.sin(a) * .07], .003, 'leaf', 4); }
    tag(null); return K;
  }

  const inside = (p, lo, hi) => p[0] > lo[0] && p[0] < hi[0] && p[1] > lo[1] && p[1] < hi[1] && p[2] > lo[2] && p[2] < hi[2];
  // furniture of the old layout: living room with kitchen and pantry, WC, hall, entrance
  const FURN = [[[.48, -.1, .48], [4.71, 2.9, 9.08]], [[4.98, -.1, 1.27], [7.16, 2.9, 3.13]], [[6.5, -.1, 4.28], [7.16, 2.9, 5.22]], [[8.68, -.1, 2.5], [9.01, 2.9, 4.2]], [[7.312, .7, 1.8], [7.32, 2, 2.5]]];
  const WALLS = [[3.38, 3.51, .49, 2.18], [3.51, 4.70, 2.06, 2.18], [3.38, 4.70, 3.14, 3.28], [4.46, 4.70, 2.18, 2.86]];
  root.Layout = {
    LAMPS, POINTS, get kit() { return kit; },
    // rooms whose light changed (x0, x1, z0, z1)
    AREA: [[.47, 4.72, .47, 9.08], [4.69, 7.17, 1.26, 6.22], [7.14, 9.02, .88, 6.22]],
    apply(h) {
      const K = h.K; kit = draw();
      const pan = K.dyn.find(d => d.kind === 'slide' && near(d.at[0], 3.36)), front = K.dyn.find(d => d.name === 'Front door');
      for (const p of K.parts.values()) {
        if (p.group === pan.id) for (let i = 0, P = p.pos; i < P.length; i += 3) { if (p.mat === 'doorw') { P[i] = 3.352 + (P[i] - 3.325) / .035 * .018; P[i + 2] = 1.084 + (P[i + 2] - 1.25) / .83 * .600; } else { P[i] += .027; P[i + 2] -= .37; } }
        if (p.group === front.id) { for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] = 7.38 + 8.48 - p.pos[i]; p.nor[i] *= -1; } for (let i = 0; i < p.idx.length; i += 3) [p.idx[i + 1], p.idx[i + 2]] = [p.idx[i + 2], p.idx[i + 1]]; } // hung on the other side
      }
      Object.assign(pan, { kind: 'swing', pivot: [3.361, 1.084], at: [3.361, 1.38], turn: -86, name: 'Pantry' }); front.pivot = [7.38 + 8.48 - front.pivot[0], front.pivot[1]]; front.turn *= -1;
      const S = K.solids; for (let i = S.length - 1; i >= 0; i--) { const s = S[i], c = [(s.x0 + s.x1) / 2, .5, (s.z0 + s.z1) / 2]; if (s.group === 'gf' && FURN.some(([a, b]) => inside(c, a, b)) || s.y0 < 2.8 && WALLS.some(w => near(s.x1, w[1]) && s.x0 > w[0] - .012 && s.z0 > w[2] - .012 && s.z1 < w[3] + .012)) S.splice(i, 1); }
      S.push(...kit.solids);
      const room = id => h.rooms.find(r => r.id === id); Object.assign(room('pantry'), { rect: [3.51, .49, 4.70, 3.14], go: [4.2, 2.05, 340], area: '2.4' }); Object.assign(room('kitchen'), { area: '8.9' }); room('wc').go = [6.3, 2.85, 350];
      for (const r of h.rooms) { const l = LAMPS.filter(l => l.room === r.id); if (l.length) r.lamps = l.map(l => l.y ? [l.x, l.z, l.y] : [l.x, l.z]); }
      return h;
    },
    // points of house.js that got new light, part by part: the same in every version of the house
    pick(p) { const P = p.pos, o = []; if (!/^(g|u|gf|d\d+)$/.test(p.group)) return o; for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (y > -.06 && y < 2.9 && this.AREA.some(a => x > a[0] && x < a[1] && z > a[2] && z < a[3])) o.push(i); } return o; },
    relight(parts, light) { const L = root.LAYOUT_LIGHT; if (!light || !L) return; const b = atob(L.old), n = parts.reduce((s, p) => s + this.pick(p).length, 0); if (b.length !== n * 2) return; let o = 0, k = 0; for (const p of parts) { for (const i of this.pick(p)) { light[(o + i) * 2] = b.charCodeAt(k++); light[(o + i) * 2 + 1] = b.charCodeAt(k++); } o += p.pos.length / 3; } if (root.BAKE) Object.assign(root.BAKE.rooms, L.rooms); },
    // light for added parts, one point after another: 'kit' (this file) or 'stairs' (stairs.js)
    glow(which, other) { const L = root.LAYOUT_LIGHT; if (!L) return other || (() => [30, 130]); const b = atob(L[which]); let k = 0; return () => [b.charCodeAt(k++), b.charCodeAt(k++)]; },
    // triangles of the old layout
    gone(p) {
      const P = p.pos, N = p.nor, all = f => T => T.every(v => f(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], N[v * 3], N[v * 3 + 2]));
      if (p.group === 'gf') { const keep = p.mat === 'curtain'; return all((x, y, z) => FURN.some(([a, b]) => inside([x, y, z], a, b)) && !(keep || p.mat === 'frame' && y > 2.6)); }
      if (p.group === 'g' && p.mat === 'plaster') return all((x, y, z, nx, nz) => nz > .9 && near(z, 3.28, .001) && x > 4.699 && x < 4.991 || WALLS.some(w => x > w[0] - .001 && x < w[1] + .001 && z > w[2] - .001 && z < w[3] + .001) && !(nx < -.9 && x > 4.699) && !(nz > .9 && z < .491));
      if (p.group === 'g' && p.mat === 'tile') return all((x, y, z) => x < 4.705 && z < 3.285 && y < .1);
      if (p.group === 'g' && p.mat === 'doorw') return all((x, y, z) => x < 3.4 && z < 2.2 && y > 2.05);
      if (p.group === 'u' && ['white', 'black', 'frame', 'lamp'].includes(p.mat)) return all((x, y, z) => y > 1.5 && y < 2.86 && x > .5 && x < 9 && z > .5 && z < 9 && !(x > 4.99 && z > 6.3));
      return null;
    }
  };
})(self);
