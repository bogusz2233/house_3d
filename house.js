// The house, in metres. Origin: outer north-west corner. x = east, z = south, y = up, y 0 = finished ground floor.
// Dimensions come from drawings A.1–A.10 (13 Nov 2023).
(function (root) {
  const UP = 3.18, W = 13.99, D = 9.55, RZ = 4.775, TAN = Math.tan(40 * Math.PI / 180), C40 = Math.cos(40 * Math.PI / 180), S40 = Math.sin(40 * Math.PI / 180);
  const roofTop = z => 8.34 - TAN * Math.abs(z - RZ);
  const ceilUp = z => Math.min(5.70, 4.13 + TAN * Math.min(z - .49, 9.06 - z));
  const under = z => roofTop(z) - .45;

  // id, English name, name on the drawing, floor area on the drawing, rect [x0,z0,x1,z1], arrival [x,z,yaw°] (yaw 0 = north, 90 = east), lamps
  const rooms = [
    ['living', 'Living and dining', '0.5 Salon + jadalnia', '24.3', 0, [.49, 3.28, 4.70, 9.06], [4.2, 3.9, 208], [[1.95, 4.75, 1.75], [2.7, 7.5]]],
    ['kitchen', 'Kitchen', '0.7 Kuchnia', '9.3', 0, [.49, .49, 3.38, 3.28], [3.0, 3.05, 312], [[2, 1.9]]],
    ['corridor', 'Corridor', '0.6 Korytarz', '7.3', 0, [4.70, 3.28, 7.15, 6.21], [5.1, 3.7, 145], [[5.8, 4.3]]],
    ['study', 'Study', '04 Gabinet', '10.3', 0, [4.99, 6.50, 9.0, 9.06], [5.5, 6.85, 122], [[7, 7.8]]],
    ['wc', 'WC with shower', '0.9 WC', '4.0', 0, [4.99, 1.28, 7.15, 3.12], [6.3, 2.95, 325], [[6.1, 2.2]]],
    ['entrance', 'Entrance hall', '0.1 Wiatrołap', '6.7', 0, [7.31, 1.28, 9.0, 5.08], [7.9, 1.6, 168], [[8.1, 2.7]]],
    ['pantry', 'Pantry', '0.8 Spiżarnia', '1.9', 0, [3.51, .49, 4.70, 2.06], [3.75, 1.75, 40], [[4.1, 1.3]]],
    ['garage', 'Garage', '0.2 Garaż', '24.4', 0, [9.44, .49, 13.5, 6.50], [13.1, 5.9, 330], [[11.5, 2], [11.5, 5]]],
    ['boiler', 'Boiler room', '0.3 Kotłownia', '9.3', 0, [9.44, 6.64, 13.5, 9.06], [12.9, 8.75, 292], [[11.7, 7.9]]],
    ['landing', 'Landing', '1.1 Komunikacja', '15.6', 1, [4.47, 3.02, 10.21, 6.21], [4.9, 3.45, 118], [[6.3, 4.1], [9.6, 4.1]]],
    ['bed12', 'Bedroom 1.2', '1.2 Sypialnia', '15.8', 1, [9.16, 5.24, 13.5, 9.06], [10.3, 5.6, 128], [[11.5, 7]]],
    ['laundry', 'Laundry', '1.3 Pralnia', '4.5', 1, [7.585, .49, 9.54, 2.80], [8.0, 2.55, 38], [[8.4, 2.3]]],
    ['bath', 'Bathroom', '1.4 Łazienka', '6.8', 1, [4.47, .49, 7.46, 2.80], [6.6, 2.5, 305], [[6, 2.2]]],
    ['bed15', 'Bedroom 1.5', '1.5 Sypialnia', '17.0', 1, [.49, 4.61, 4.32, 9.06], [3.9, 6.55, 246], [[2.4, 6.4]]],
    ['bed16', 'Bedroom 1.6', '1.6 Sypialnia', '15.0', 1, [.49, .49, 4.32, 4.46], [3.9, 4.0, 305], [[2.4, 3]]],
    ['closet', 'Walk-in closet', '1.7 Garderoba', '11.8', 1, [4.47, 6.43, 9.0, 9.06], [5.0, 7.27, 108], [[6.7, 7.1]]],
    ['bed18', 'Bedroom 1.8', '1.8 Sypialnia', '15.9', 1, [9.70, .49, 13.5, 5.08], [12.3, 4.2, 322], [[11.6, 2.9]]]
  ].map(([id, name, pl, area, floor, rect, go, lamps]) => ({ id, name, pl, area, floor, rect, go, lamps }));

  function house() {
    const K = Kit(), { box, rbox, cyl, rod, blob, prism, extrude, wall, quad, solid, group, at, door, tag } = K;
    const lamps = [];

    /* ---------- windows ---------- ax: direction the wall runs; t: centre of the frame across the wall; inn: +1 if the room is on the + side */
    function sash(ax, t, u0, u1, v0, v1, rail) {
      const f = .065, d = .035, B = (a, b, c, e) => ax === 'x' ? box(a, c, t - d, b, e, t + d, 'frame', { seg: 1 }) : box(t - d, c, a, t + d, e, b, 'frame', { seg: 1 });
      B(u0, u0 + f, v0, v1); B(u1 - f, u1, v0, v1); B(u0 + f, u1 - f, v0, v0 + f); B(u0 + f, u1 - f, v1 - f, v1); if (rail) B(u0 + f, u1 - f, rail - .04, rail + .04);
      const g = 'glass';
      ax === 'x' ? quad([u0 + f, v0 + f, t], [u1 - u0 - 2 * f, 0, 0], [0, v1 - v0 - 2 * f, 0], [0, 0, 1], g, 9) : quad([t, v0 + f, u0 + f], [0, 0, u1 - u0 - 2 * f], [0, v1 - v0 - 2 * f, 0], [1, 0, 0], g, 9);
    }
    function win(ax, t, u0, u1, v0, v1, o = {}) {
      const f = .05, d = .05, B = (a, b, c, e) => ax === 'x' ? box(a, c, t - d, b, e, t + d, 'frame', { seg: 1 }) : box(t - d, c, a, t + d, e, b, 'frame', { seg: 1 });
      B(u0, u0 + f, v0, v1); B(u1 - f, u1, v0, v1); B(u0, u1, v1 - f, v1); B(u0, u1, v0, v0 + (o.open ? .015 : f));
      const a = u0 + f, b = u1 - f, c = v0 + (o.open ? .02 : f), e = v1 - f, m = (a + b) / 2, S = (x0, x1, tt = t) => sash(ax, tt, x0, x1, c, e, o.rail);
      const lay = v0 > 3 ? 'u' : 'g';
      if (o.open === 'slide') { S(a, m + .04, t - .03); door({ kind: 'slide', ax, move: -(m - a - .06), at: [(m + b) / 2, t], y: v0, name: 'Terrace door' }, () => S(m - .04, b, t + .045)); }
      else if (o.open) {
        const P = u => ax === 'x' ? [u, t] : [t, u];
        door({ kind: 'swing', pivot: P(a), at: P(m), y: v0, turn: o.turn, name: o.name }, () => S(a, m)); door({ kind: 'swing', pivot: P(b), at: P(m), y: v0, turn: -o.turn, name: o.name }, () => S(m, b));
      } else { o.two ? (S(a, m), S(m, b)) : S(a, b); ax === 'x' ? solid(u0, u1, t - .1, t + .1, v0, v1) : solid(t - .1, t + .1, u0, u1, v0, v1); }
      // sills
      if (v0 > .3 && !o.nosill) { const y = v0;
        if (ax === 'x') { const s = o.inn; box(u0 - .03, y - .03, s > 0 ? .27 : D - .53, u1 + .03, y, s > 0 ? .53 : D - .27, 'white', { seg: .3 }); box(u0 - .03, y - .03, s > 0 ? -.05 : D - .18, u1 + .03, y - .005, s > 0 ? .18 : D + .05, 'metal'); }
      }
    }

    /* ---------- interior doors ---------- opening u0..u1 in wall t0..t1; hinge 0 = at u0, 1 = at u1; side: which face the leaf sits on (-1 near, +1 far) */
    function idoor(ax, t0, t1, u0, u1, y, hinge, side, o = {}) {
      const h = o.h || 2.08, m = o.mat || 'doorw', cs = .065, B = (a, b, c, e, p, q, mm = m) => ax === 'x' ? box(a, c, p, b, e, q, mm, { seg: 1 }) : box(p, c, a, q, e, b, mm, { seg: 1 });
      const j = .03;
      B(u0 - .001, u0 + j, y, y + h, t0 - .012, t1 + .012); B(u1 - j, u1 + .001, y, y + h, t0 - .012, t1 + .012); B(u0, u1, y + h - j, y + h + .001, t0 - .012, t1 + .012);
      if (!o.nocase) for (const [p, q] of [[t0 - .015, t0], [t1, t1 + .015]]) { B(u0 - cs, u0 + .01, y, y + h + cs, p, q); B(u1 - .01, u1 + cs, y, y + h + cs, p, q); B(u0, u1, y + h - .01, y + h + cs, p, q); }
      const f = side > 0 ? t1 : t0, l0 = side > 0 ? f - .035 : f - .005, l1 = side > 0 ? f + .005 : f + .035, a = u0 + j, b = u1 - j, hu = hinge ? b : a, fr = hinge ? a + .06 : b - .06;
      const P = (u, t) => ax === 'x' ? [u, t] : [t, u], sg = (hinge ? 1 : -1) * side * (ax === 'x' ? 1 : -1);
      door({ kind: 'swing', pivot: P(hu, f), at: P((a + b) / 2, f), y, turn: sg * (o.turn || 88), name: o.name }, () => {
        B(a, b, y + .008, y + h - j, l0, l1); if (o.extra) o.extra(B, a, b, l0, l1);
        for (const [e, s] of [[l0, -1], [l1, 1]]) { const p = P(fr, e), q = P(fr, e + s * .05), r = P(fr + (hinge ? .12 : -.12), e + s * .05); rod([p[0], y + 1.03, p[1]], [q[0], y + 1.03, q[1]], .01, 'steel'); rod([q[0], y + 1.03, q[1]], [r[0], y + 1.03, r[1]], .01, 'steel'); }
      });
    }

    /* =================== GROUND FLOOR SHELL =================== */
    group('g');
    const P = 'plaster', X = 'render';
    wall({ ax: 'z', t: [0, .49], u: [0, D], y: [-.2, UP], holes: [[3.88, 5.66, -.02, 2.40]], m: [X, P, X] });
    wall({ ax: 'z', t: [13.5, W], u: [0, D], y: [-.2, UP], holes: [[5.50, 6.50, 1.55, 2.12], [7.46, 8.52, -.02, 2.12]], m: [P, X, X] });
    wall({ ax: 'x', t: [0, .49], u: [.49, 5.19], y: [-.2, UP], holes: [[1.04, 2.83, .9, 2.4]], m: [X, P, X] });
    wall({ ax: 'x', t: [0, .49], u: [8.81, 13.5], y: [-.2, UP], holes: [[10.0, 13.21, -.02, 2.5]], m: [X, P, X] });
    wall({ ax: 'x', t: [9.06, D], u: [.49, 13.5], y: [-.2, UP], holes: [[1.42, 4.29, -.02, 2.4], [6.07, 7.87, .9, 2.4], [11.59, 12.49, .9, 2.4]], m: [P, X, X] });
    wall({ ax: 'z', t: [4.70, 5.19], u: [.49, 1.28], y: [-.2, 2.85], m: [P, 'concrete'], ends: false });
    wall({ ax: 'x', t: [.80, 1.28], u: [5.19, 9.0], y: [-.2, 2.85], holes: [[5.91, 6.60, .9, 2.10], [7.38, 8.48, -.02, 2.12]], m: ['concrete', P, 'concrete'] });
    wall({ ax: 'z', t: [8.81, 9.44], u: [.49, .80], y: [-.2, 2.85], m: ['concrete', P], ends: false });
    wall({ ax: 'z', t: [9.0, 9.44], u: [.80, 9.06], y: [-.05, 2.85], holes: [[1.62, 2.46, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'z', t: [4.70, 4.99], u: [.80, 3.28], y: [-.05, 2.85], m: [P, P] });
    wall({ ax: 'z', t: [4.70, 4.99], u: [3.28, 6.21], y: [2.68, 2.85], m: [P, P], ends: false, under: true, solid: false }); quad([4.70, 2.68, 3.28], [.29, 0, 0], [0, 0, 2.93], [0, -1, 0], P, .25);
    wall({ ax: 'z', t: [4.70, 5.04], u: [6.21, 6.50], y: [-.05, 2.85], m: [P, P] });
    wall({ ax: 'z', t: [4.70, 4.99], u: [6.50, 9.06], y: [-.05, 2.85], m: [P, P] });
    wall({ ax: 'z', t: [3.38, 3.51], u: [.49, 2.18], y: [-.05, 2.85], holes: [[1.28, 2.05, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [2.06, 2.18], u: [3.51, 4.70], y: [-.05, 2.85], m: [P, P] });
    wall({ ax: 'x', t: [3.14, 3.28], u: [3.38, 4.70], y: [-.05, 2.85], m: [P, P] });
    box(4.46, -.05, 2.18, 4.70, 2.85, 2.86, P, { seg: .25, solid: true });
    wall({ ax: 'z', t: [7.15, 7.31], u: [1.28, 5.24], y: [-.05, 2.85], holes: [[3.34, 4.20, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [3.12, 3.28], u: [4.99, 7.15], y: [-.05, 2.85], holes: [[5.82, 6.60, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [6.21, 6.50], u: [5.04, 9.0], y: [-.05, 2.85], holes: [[5.06, 5.92, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [6.50, 6.64], u: [9.44, 13.5], y: [-.05, 2.85], holes: [[10.0, 10.88, -.05, 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [5.08, 5.24], u: [7.31, 7.82], y: [-.05, 2.62], m: [P, P] }); wall({ ax: 'x', t: [5.08, 5.24], u: [7.82, 9.0], y: [-.05, 1.96], m: [P, P] });
    box(9.44, -.05, 7.18, 9.84, 2.85, 8.32, P, { seg: .25, solid: true });
    // facade finishes
    wall({ ax: 'x', t: [D, D + .025], u: [.35, 9.12], y: [-.02, 2.42], holes: [[1.42, 4.29, -.02, 2.4], [6.07, 7.87, .9, 2.4]], m: [null, 'clad', 'clad'], solid: false });
    // front: horizontal oak slats on a dark backing, from the recess to the downpipe, round the kitchen window
    for (const [a, b] of [[.19, 1.0], [2.87, 5.19]]) { box(a, .83, -.012, b, 2.42, 0, 'black', { seg: .3, faces: 'xXyYz' }); for (let i = 0; i < 16; i++) { const y = .83 + i * .1013; box(a, y, -.045, b, y + .07, -.012, 'goldoak', { seg: .3, faces: 'xXyYz' }); } }
    wall({ ax: 'z', t: [W, W + .02], u: [5.42, 8.54], y: [-.02, 2.14], holes: [[5.50, 6.50, 1.55, 2.12], [7.46, 8.52, -.02, 2.12]], m: [null, 'concrete', 'concrete'], solid: false });
    // recess: side returns and paving
    quad([5.192, -.05, 0], [0, 0, .8], [0, 2.55, 0], [1, 0, 0], 'concrete', .25); quad([8.808, -.05, 0], [0, 0, .8], [0, 2.55, 0], [-1, 0, 0], 'concrete', .25);

    /* floors */
    K.panel((a, b) => [a, 0, b], [0, 1, 0], 'wood', K.cuts([.47, 13.52, 5.18, 8.82], .25), K.cuts([.47, 9.08, .86], .25), [[5.18, 8.82, .47, .86]]);
    const tiles = (x0, z0, x1, z1, m = 'tile', y = .004) => quad([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], m, .25);
    tiles(.49, .49, 3.38, 3.28); tiles(3.38, 2.18, 4.70, 3.14); tiles(3.51, .49, 4.70, 2.06); tiles(4.99, 1.28, 7.15, 3.12); tiles(7.31, 1.28, 9.0, 5.08); tiles(9.44, .49, 13.5, 6.5, 'gfloor'); tiles(9.44, 6.64, 13.5, 9.06, 'gfloor');
    tiles(3.40, 1.28, 3.51, 2.05); tiles(5.82, 3.12, 6.60, 3.28); tiles(7.38, .9, 8.48, 1.28); tiles(9.0, 1.62, 9.44, 2.46, 'gfloor'); tiles(10, .05, 13.21, .49, 'gfloor'); tiles(10, 6.5, 10.88, 6.64, 'gfloor'); tiles(13.5, 7.46, 13.9, 8.52, 'gfloor');
    // skirting
    const sk = (x0, z0, x1, z1, y = 0) => box(x0, y, z0, x1, y + .07, z1, 'white', { seg: .5 });
    sk(.49, 3.3, .505, 3.88); sk(.49, 5.66, .505, 9.06); sk(.49, 9.045, 1.42, 9.06); sk(4.29, 9.045, 4.7, 9.06); sk(4.685, 6.21, 4.70, 9.06); sk(3.38, 3.28, 4.99, 3.295); sk(4.99, 3.28, 5.75, 3.295); sk(6.67, 3.28, 7.15, 3.295); sk(4.99, 6.5, 5.005, 9.06); sk(8.985, 6.5, 9, 9.06); sk(5.99, 6.5, 9, 6.515); sk(5, 9.045, 9, 9.06);

    /* windows and outer doors, ground */
    win('x', .24, 1.04, 2.83, .9, 2.4, { two: 1, inn: 1 }); win('x', 1.0, 5.91, 6.60, .9, 2.10, { nosill: 1 }); box(5.88, .87, .73, 6.63, .895, .96, 'metal'); box(5.88, .87, 1.04, 6.63, .908, 1.32, 'white', { seg: .3 });
    win('z', .24, 3.88, 5.66, 0, 2.40, { open: 'swing', turn: 82, name: 'Side terrace door' });
    win('x', D - .24, 1.42, 4.29, 0, 2.40, { open: 'slide' });
    win('x', D - .24, 6.07, 7.87, .9, 2.4, { two: 1, inn: -1 }); win('x', D - .24, 11.59, 12.49, .9, 2.4, { inn: -1 }); win('z', W - .24, 5.50, 6.50, 1.55, 2.12);
    const lights = (B, a, b, l0, l1) => { for (const [p, q] of [[.35, .95], [1.12, 1.85]]) B(b - .30, b - .17, p, q, l0 - .004, l1 + .004, 'pane'); };
    idoor('x', .9, 1.0, 7.38, 8.48, 0, 0, -1, { h: 2.12, mat: 'goldv', nocase: 1, name: 'Front door', extra: lights });
    idoor('z', 13.74, 13.84, 7.46, 8.52, 0, 0, 1, { h: 2.12, mat: 'frame', nocase: 1, name: 'Boiler room door', extra: lights });
    // garage gate: tilts up under the ceiling
    for (const [a, b] of [[10.0, 10.05], [13.16, 13.21]]) box(a, 0, .14, b, 2.5, .26, 'frame', { seg: 1 }); box(10, 2.45, .14, 13.21, 2.5, .26, 'frame', { seg: 1 });
    door({ kind: 'gate', pivot: [2.42, .2], at: [11.6, .2], y: 0, name: 'Garage door' }, () => { box(10.05, .015, .175, 13.16, 2.455, .205, 'dark', { seg: 1 }); for (let i = 0; i < 4; i++) box(10.05, .015 + i * .61, .165, 13.16, .613 + i * .61, .215, 'goldoak', { seg: .8 }); });

    /* interior doors, ground */
    idoor('z', 9.0, 9.44, 1.62, 2.46, 0, 0, 1, { name: 'Garage' }); idoor('z', 7.15, 7.31, 3.34, 4.20, 0, 1, 1); idoor('x', 3.12, 3.28, 5.82, 6.60, 0, 1, 1);
    idoor('x', 6.21, 6.50, 5.06, 5.92, 0, 0, 1); idoor('x', 6.50, 6.64, 10.0, 10.88, 0, 0, 1);
    door({ kind: 'slide', ax: 'z', move: -.76, at: [3.36, 1.66], y: 0 }, () => { box(3.325, .01, 1.25, 3.36, 2.1, 2.08, 'doorw', { seg: 1 }); box(3.31, .9, 1.98, 3.325, 1.15, 2.0, 'steel'); }); box(3.32, 2.1, .52, 3.38, 2.16, 2.1, 'doorw');

    /* =================== STAIRS =================== 17 risers of 18.7 cm */
    const R = UP / 17, G = .18;
    for (let i = 0; i < 7; i++) { const x = 5.98 + i * .26; box(x, 0, G + 5.06, x + .26, R * (i + 1) - .04, 6.21, P, { seg: .5 }); box(x - .03, R * (i + 1) - .04, 5.22, x + .26, R * (i + 1), 6.21, 'oak', { seg: .5 }); }
    const cx = 7.80, cz = 5.24, RX = [7.80, 9.0, 4.22, 6.21];
    const hit = a => { const dx = Math.sin(a), dz = Math.cos(a), t = Math.min(dx > 1e-6 ? (RX[1] - cx) / dx : 1e9, dz > 1e-6 ? (RX[3] - cz) / dz : dz < -1e-6 ? (RX[2] - cz) / dz : 1e9); return [cx + dx * t, cz + dz * t]; };
    const corner = [[Math.atan2(1.2, .97), [9, 6.21]], [Math.atan2(1.2, -1.02), [9, 4.22]]];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8, poly = [[cx, cz], hit(a)]; for (const [c, p] of corner) if (c > a + .01 && c < b - .01) poly.push(p); poly.push(hit(b)); const h = R * (8 + i); prism(poly, i < 4 ? 0 : h - .3, h - .04, P); prism(poly, h - .04, h, 'oak'); }
    box(7.54, UP - R - .3, 4.22, 7.80, UP - R - .04, 5.24, P); box(7.52, UP - R - .04, 4.22, 7.80, UP - R, 5.24, 'oak');
    solid(7.54, 7.86, 5.2, 5.28, 0, 4.1); box(7.77, 0, 5.21, 7.83, 4.12, 5.27, 'frame');
    // lower balustrade
    for (let i = 0; i < 7; i++) for (const d of [.06, .19]) { const x = 5.98 + i * .26 + d, y = R * (i + 1); rod([x, y, 5.27], [x, y + .9 - (.19 - d) * .7 + .02, 5.27], .008, 'frame', 6); }
    rod([6.0, 1.09, 5.27], [7.80, 2.39, 5.27], .022, 'oak'); rod([6.0, 0, 5.27], [6.0, 1.1, 5.27], .02, 'frame'); solid(5.98, 7.8, 5.22, 5.30, 0, 2.9);

    /* =================== UPPER FLOOR =================== */
    group('u');
    // one sheet for the floor and one for the ceiling below, with the stair opening cut out
    const well = [[5.98, 9.0, 5.24, 6.21], [7.54, 9.0, 4.22, 5.24]], su = K.cuts([.47, 13.52, 5.98, 7.54, 9.0], .25), sv = K.cuts([.47, 9.08, 4.22, 5.24, 6.21], .25);
    K.panel((a, b) => [a, UP, b], [0, 1, 0], 'wood', su, sv, well); K.panel((a, b) => [a, 2.85, b], [0, -1, 0], P, su, sv, well);
    const edge = (x0, z0, x1, z1, n) => quad([x0, 2.85, z0], [x1 - x0, 0, z1 - z0], [0, UP - 2.85, 0], n, P, .25);
    edge(5.98, 5.24, 5.98, 6.21, [1, 0, 0]); edge(5.98, 5.24, 7.54, 5.24, [0, 0, 1]); edge(7.54, 4.22, 7.54, 5.24, [1, 0, 0]); edge(7.54, 4.22, 9.0, 4.22, [0, 0, 1]); edge(9.0, 4.22, 9.0, 6.21, [-1, 0, 0]); edge(5.98, 6.21, 9.0, 6.21, [0, 0, -1]);
    box(9.44, 2.68, .49, 13.5, 2.86, 6.50, P, { faces: 'y', seg: .25 }); box(9.44, 2.68, 6.64, 13.5, 2.86, 9.06, P, { faces: 'y', seg: .25 });
    box(5.19, 2.50, 0, 8.81, 2.98, .82, X, { seg: .3 }); box(5.19, 2.98, 0, 8.81, UP + .02, .49, X, { faces: 'z', seg: .3 });
    const ut = (a, b, c, d) => tiles(a, b, c, d, 'tile', UP + .004); ut(4.47, .49, 7.46, 2.80); ut(7.585, .49, 9.54, 2.80); ut(7.46, 2.02, 7.585, 2.78);
    // gable walls
    const gb = [RZ];
    wall({ ax: 'z', t: [0, .49], u: [0, D], y: [UP, under], brk: gb, holes: [[2.36, 4.16, UP - .03, 5.18], [5.61, 7.41, UP - .03, 5.18]], m: [X, P, X] });
    wall({ ax: 'z', t: [13.5, W], u: [0, D], y: [UP, under], brk: gb, holes: [[2.26, 4.06, UP - .03, 5.18], [5.51, 7.31, UP - .03, 5.18]], m: [P, X, X] });
    for (const [a, b] of [[0, .3], [D - .3, D]]) box(.49, UP, a, 13.5, under(0) + (a ? 0 : 0), b, X, { seg: .3 });
    wall({ ax: 'x', t: [.36, .49], u: [.49, 13.5], y: [UP, 4.17], m: [null, P] }); wall({ ax: 'x', t: [9.06, 9.19], u: [.49, 13.5], y: [UP, 4.17], m: [P, null] });
    for (const [t, a, b] of [[[-.025, 0], 4.16, 5.61], [[W, W + .025], 4.06, 5.51]]) wall({ ax: 'z', t, u: [a, b], y: [UP, 5.2], m: ['clad', 'clad'], solid: false });
    // partitions follow the ceiling
    const Pz = { brk: [2.361, 7.189] }, cu = z => ceilUp(z) + .02;
    wall({ ax: 'z', t: [4.32, 4.47], u: [.49, 9.06], y: [UP - .02, cu], ...Pz, holes: [[3.54, 4.36, UP - .02, UP + 2.08], [5.28, 6.14, UP - .02, UP + 2.08], [6.72, 7.48, UP - .02, UP + 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [4.46, 4.61], u: [.49, 4.32], y: [UP - .02, 5.72], m: [P, P] });
    wall({ ax: 'z', t: [7.46, 7.585], u: [.49, 2.80], y: [UP - .02, cu], ...Pz, holes: [[2.02, 2.78, UP - .02, UP + 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [2.80, 3.02], u: [4.47, 9.54], y: [UP - .02, 5.72], holes: [[5.94, 6.70, UP - .02, UP + 2.08], [8.06, 8.86, UP - .02, UP + 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [2.88, 3.02], u: [9.54, 10.36], y: [UP - .02, 5.72], m: [P, P] });
    wall({ ax: 'z', t: [9.54, 9.70], u: [.49, 2.88], y: [UP - .02, cu], ...Pz, m: [P, P] });
    wall({ ax: 'z', t: [10.21, 10.36], u: [3.02, 5.10], y: [UP - .02, 5.72], holes: [[3.16, 4.02, UP - .02, UP + 2.08]], m: [P, P] });
    wall({ ax: 'x', t: [5.10, 5.24], u: [9.0, 13.5], y: [UP - .02, 5.72], holes: [[9.30, 10.12, UP - .02, UP + 2.08]], m: [P, P] });
    wall({ ax: 'z', t: [9.0, 9.16], u: [5.24, 9.06], y: [UP - .02, cu], ...Pz, m: [P, P] });
    wall({ ax: 'x', t: [6.21, 6.43], u: [4.47, 9.0], y: [UP - .02, 5.72], m: [P, P] });
    const shaft = (x0, z0, x1, z1) => { wall({ ax: 'z', t: [x0, x1], u: [z0, z1], y: [UP, cu], ...Pz, m: [P, P] }); };
    shaft(9.16, 7.18, 9.84, 8.30); shaft(.49, 1.78, .73, 2.34); shaft(4.47, 1.98, 4.69, 2.80); shaft(4.47, 6.43, 4.84, 6.68); shaft(10.36, 4.30, 10.60, 4.68);
    // windows, balcony doors
    for (const [a, b] of [[2.36, 4.16], [5.61, 7.41]]) win('z', .24, a, b, UP, 5.18, { open: 'swing', turn: 82, name: 'Balcony door' });
    for (const [a, b] of [[2.26, 4.06], [5.51, 7.31]]) { win('z', W - .24, a, b, UP, 5.18, { two: 1, rail: UP + 1.0, nosill: 1 }); }
    const uS = z => [z, UP]; for (const [a, b] of [[2.26, 4.06], [5.51, 7.31]]) box(W - .2, UP - .02, a, W + .03, UP + .005, b, 'metal');
    // interior doors, upper
    idoor('z', 4.32, 4.47, 3.54, 4.36, UP, 1, -1); idoor('z', 4.32, 4.47, 5.28, 6.14, UP, 0, -1); idoor('z', 4.32, 4.47, 6.72, 7.48, UP, 0, 1);
    idoor('x', 2.80, 3.02, 5.94, 6.70, UP, 1, 1); idoor('x', 2.80, 3.02, 8.06, 8.86, UP, 1, 1); idoor('z', 7.46, 7.585, 2.02, 2.78, UP, 1, -1); idoor('z', 10.21, 10.36, 3.16, 4.02, UP, 0, 1); idoor('x', 5.10, 5.24, 9.30, 10.12, UP, 0, 1);
    // balustrades round the stairwell, 90 cm
    const rail = (a, b, n) => { const y = UP; rod([a[0], y + .9, a[1]], [b[0], y + .9, b[1]], .022, 'oak'); rod([a[0], y + .08, a[1]], [b[0], y + .08, b[1]], .01, 'frame', 6); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; rod([x, i % n ? y + .08 : y, z], [x, y + .9, z], i % n ? .008 : .018, 'frame', 6); } solid(Math.min(a[0], b[0]) - .03, Math.max(a[0], b[0]) + .03, Math.min(a[1], b[1]) - .03, Math.max(a[1], b[1]) + .03, y, y + .95); };
    rail([5.95, 5.2], [7.50, 5.2], 13); rail([5.95, 5.2], [5.95, 6.21], 8); rail([7.52, 4.19], [9.03, 4.19], 12); rail([9.03, 4.19], [9.03, 5.10], 8);
    // attic hatch
    box(4.82, 5.685, 3.54, 5.62, 5.70, 4.74, 'white'); box(4.86, 5.68, 3.58, 5.58, 5.686, 4.70, 'doorw');
    // balcony 1.48 x 5.55 m, glass balustrade
    box(-1.48, 2.61, 2.0, .01, 3.13, 7.55, X, { seg: .3 }); box(-1.50, 3.13, 1.98, .24, 3.16, 7.57, 'terrace', { seg: .3 });
    const gl = (x0, z0, x1, z1) => { quad([x0, 3.22, z0], [x1 - x0, 0, z1 - z0], [0, .82, 0], x0 === x1 ? [1, 0, 0] : [0, 0, 1], 'glass2', 9); rod([x0, 4.06, z0], [x1, 4.06, z1], .02, 'metal'); const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.38); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; box(x - .018, 3.16, z - .018, x + .018, 4.06, z + .018, 'metal'); } solid(Math.min(x0, x1) - .04, Math.max(x0, x1) + .04, Math.min(z0, z1) - .04, Math.max(z0, z1) + .04, 3.1, 4.1); };
    gl(-1.42, 2.06, 0, 2.06); gl(-1.42, 7.49, 0, 7.49); gl(-1.42, 2.06, -1.42, 7.49);

    /* =================== ROOF =================== 40°, 14.96 x 10.52 m */
    group('r');
    const L = 5.26 / C40, vz = z => Math.abs(RZ - z) / C40;
    const slope = s => (u, v, t) => [u, 8.34 - v * S40 - t * C40, RZ + s * (v * C40 - t * S40)];
    const vWin = [vz(1.35), vz(.45)], wx = { '-1': [[6.10, 6.88], [7.98, 8.76]], 1: [[6.10, 6.88]] };
    for (const s of [-1, 1]) {
      const map = slope(s), holes = wx[s].map(([a, b]) => [a, b, vWin[0], vWin[1]]);
      wall({ map, t: [0, .335], u: [-.485, 14.475], y: [0, L], holes, m: ['metal', 'soffit', 'metal'], reveal: P, seg: .45, uv: (u, v) => [u, v], under: true });
      const vF = (2.361 - .49 + .0) , v0 = (RZ - 2.361 + .47 * S40) / C40 - .47 * 0, zAt = z => (RZ - z + .47 * S40) / C40;
      wall({ map, t: [.335, .47], u: [.45, 13.54], y: [zAt(2.40), zAt(.45)], holes, m: [null, P, P], seg: .25, ends: false });
      // skylight: frame flush with the tiles
      for (const [a, b] of wx[s]) {
        const f = .07, B = (u0, u1, v0, v1, t0, t1, m) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], pt = (i, t) => map(c[i][0], c[i][1], t), sub = (p, q) => p.map((x, k) => x - q[k]), o = map(0, 0, 0), dir = (u, v, t) => sub(map(u, v, t), o); quad(pt(0, t0), sub(pt(1, t0), pt(0, t0)), sub(pt(3, t0), pt(0, t0)), dir(0, 0, -1), m, 1); quad(pt(0, t1), sub(pt(1, t1), pt(0, t1)), sub(pt(3, t1), pt(0, t1)), dir(0, 0, 1), m, 1); for (const [i, j, n] of [[0, 1, [0, -1]], [1, 2, [1, 0]], [2, 3, [0, 1]], [3, 0, [-1, 0]]]) quad(pt(i, t0), sub(pt(j, t0), pt(i, t0)), sub(pt(i, t1), pt(i, t0)), dir(n[0], n[1], 0), m, 1); };
        const [p, q] = vWin; B(a - f, a + .03, p - f, q + f, -.085, .12, 'frame'); B(b - .03, b + f, p - f, q + f, -.085, .12, 'frame'); B(a, b, p - f, p + .03, -.085, .12, 'frame'); B(a, b, q - .03, q + f, -.085, .12, 'frame');
        const g0 = map(a, p, .03), g1 = map(b, p, .03), g3 = map(a, q, .03), n0 = map(0, 0, 0), n1 = map(0, 0, -1); quad(g0, g1.map((c, k) => c - g0[k]), g3.map((c, k) => c - g0[k]), n1.map((c, k) => c - n0[k]), 'glass', 9);
      }
      // anthracite tiles, shaped after a photo of the finished roof
      const at0 = map(0, 0, 0), e = .05;
      K.tileRows((u, v, h) => map(u, v, -h), (a, b, c) => map(a, b, -c).map((x, k) => x - at0[k]), [-.485, 14.475], L, holes.map(h => [h[0] - e, h[1] + e, h[2] - e, h[3] + e]), 'rooftile', { wave: .2137, course: .343, amp: .034, lip: .022, base: .005 });
      for (const u of [[-.51, -.485], [14.475, 14.50]]) wall({ map, t: [-.07, .335], u, y: [0, L], m: ['metal', 'metal', 'metal'], seg: .8, under: true });
      // snow guard, gutter, downpipes
      const zz = RZ + s * 4.77, yy = roofTop(zz) + .05; if (s < 0) { const z = .55, y = roofTop(z) + .04; for (const d of [.05, .21]) rod([9.7, y + d, z], [12.9, y + d, z], .010, 'metal', 6); for (let x = 9.7; x < 12.95; x += .16) rod([x, y - .02, z], [x, y + .25, z], .007, 'metal', 5); } else for (const d of [.06, .13]) rod([.3, yy + d, zz], [13.7, yy + d, zz], .018, 'metal', 6); if (s > 0) for (let x = .5; x < 13.7; x += .73) box(x - .012, yy - .04, zz - .02, x + .012, yy + .16, zz + .02, 'metal');
      const gz = RZ + s * 5.33; rod([-.485, 3.86, gz], [14.475, 3.86, gz], .066, 'metal', 10);
      for (const x of [.13, 13.86]) { const wz = s < 0 ? -.07 : D + .07; rod([x, 3.82, gz], [x, 3.35, wz], .05, 'metal'); rod([x, 3.36, wz], [x, -.18, wz], .05, 'metal'); }
    }
    rod([-.51, 8.35, RZ], [14.50, 8.35, RZ], .11, 'rooftile', 12);
    for (const x of [2.3, 2.6, 4.35, 4.65, 4.95, 10.35, 10.62]) { const z = 4.25, y = roofTop(z); cyl(x, z, y - .02, y + .20, .055, .055, 'metal'); cyl(x, z, y + .17, y + .24, .10, .07, 'metal'); }
    // flat ceiling under the collar beams
    box(.45, 5.70, 2.33, 13.54, 5.92, 7.22, P, { faces: 'yY', seg: .25 });
    // chimneys
    for (const [x0, z0, x1, z1] of [[9.12, 7.15, 9.86, 8.36]]) { box(x0, 5.2, z0, x1, 7.52, z1, 'metal', { seg: .4 }); box(x0 - .06, 7.52, z0 - .06, x1 + .06, 7.58, z1 + .06, 'metal'); for (let x = x0 + .3; x < x1 - .05; x += .3) for (const z of [z0 - .008, z1 + .002]) box(x, 5.4, z, x + .012, 7.52, z + .006, 'frame'); }
    { const y = roofTop(5.5); at(9.53, 5.5, 0, () => box(-.27, -.26, -.32, .27, .06, .32, 'metal'), y + .1); }

    /* =================== KITCHEN AND GROUND FURNITURE =================== */
    group('gf'); tag('gf');
    const so = { solid: true };
    const fronts = (x0, x1, z, n, y0 = .1, y1 = .86, m = 'cab') => { for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; box(x0 + i * w + .004, y0, z, x0 + (i + 1) * w - .004, y1, z + .018, m); } };
    // counters: west run, under-window run, peninsula
    box(.49, 0, .49, 1.05, .1, 3.28, 'dark', { faces: 'X' }); box(.49, .1, .49, 1.05, .87, 3.28, 'cab', { ...so, faces: 'XZ' }); box(1.05, .1, .49, 3.38, .87, 1.05, 'cab', { ...so, faces: 'Z' }); box(1.05, 0, .49, 3.38, .1, 1.0, 'dark', { faces: 'Z' });
    fronts(1.05, 3.38, 1.05, 4); for (let i = 0; i < 3; i++) box(1.05, .1, 1.09 + i * .53, 1.068, .86, 1.61 + i * .53, 'cab');
    box(.49, .87, .49, 1.09, .91, 3.28, 'stone', { seg: .3 }); box(1.09, .87, .49, 3.38, .91, 1.09, 'stone', { seg: .3 }); box(1.09, .87, 2.69, 2.29, .91, 3.28, 'stone', { seg: .3 });
    box(1.05, .0, 2.72, 2.27, .87, 3.25, 'oak', { ...so, seg: .3 });
    box(1.64, .912, .58, 2.24, .916, 1.0, 'steel'); box(1.68, .80, .62, 2.20, .918, .96, 'dark', { faces: 'Y' }); rod([1.94, .91, .60], [1.94, 1.22, .60], .012, 'steel'); rod([1.94, 1.22, .60], [1.94, 1.20, .78], .012, 'steel');
    box(.55, .911, 1.68, 1.04, .917, 2.26, 'black'); for (const [x, z] of [[.68, 1.83], [.68, 2.11], [.92, 1.83], [.92, 2.11]]) cyl(x, z, .917, .919, .085, .085, 'dark', { bottom: false });
    box(1.055, .16, 1.68, 1.073, .80, 2.26, 'black'); rod([1.10, .73, 1.74], [1.10, .73, 2.20], .009, 'steel');
    box(.49, 1.45, .49, .84, 2.2, 1.66, 'cab', { seg: .4 }); box(.49, 1.45, 2.28, .84, 2.2, 3.26, 'cab', { seg: .4 }); box(.49, 1.62, 1.68, .82, 2.2, 2.26, 'cab', { seg: .4 }); box(.49, 1.55, 1.68, .96, 1.62, 2.26, 'steel'); for (const z of [1.07, 2.77]) box(.839, 1.45, z - .003, .842, 2.2, z + .003, 'dark'); solid(.49, .84, .49, 3.26, 1.45, 2.2);
    quad([.492, .91, .49], [0, 0, 2.79], [0, .54, 0], [1, 0, 0], 'tile', .4);
    // fridge niche
    rbox(3.42, .02, 2.24, 4.10, 1.95, 3.08, .02, 'steel', so); box(3.41, .72, 2.25, 3.421, .728, 3.07, 'dark'); rod([3.39, .85, 2.32], [3.39, 1.5, 2.32], .01, 'dark'); box(3.42, 1.98, 2.18, 4.10, 2.85, 3.14, 'cab');
    cyl(1.35, 2.95, .91, 1.02, .07, .11, 'white'); for (const [a, b] of [[1.33, 2.93], [1.39, 2.97], [1.32, 2.99]]) blob(a, 1.03, b, .036, 'lemon', a * 9);
    // pantry shelves with jars and boxes
    for (const y of [.35, .8, 1.25, 1.7, 2.1]) { box(3.62, y, .49, 4.70, y + .025, .79, 'oak'); box(4.40, y, .79, 4.70, y + .025, 1.95, 'oak'); }
    solid(3.6, 4.7, .49, .79, 0, 2.1); solid(4.4, 4.7, .79, 1.95, 0, 2.1);
    { let k = 0; for (const y of [.375, .825, 1.275, 1.725]) { for (let x = 3.72; x < 4.35; x += .13) { k++; k % 4 ? cyl(x, .64, y, y + .14 + (k * 7 % 5) * .02, .045, .045, ['lemon', 'terr', 'white', 'leaf'][k % 4]) : box(x - .05, y, .56, x + .05, y + .25, .72, 'card'); } for (let z = .95; z < 1.9; z += .3) { k++; k % 2 ? box(4.45, y, z - .1, 4.68, y + .22, z + .12, 'card') : cyl(4.56, z, y, y + .2, .08, .08, 'white'); } } }
    // dining: 1.8 x 0.9 table, six chairs
    const table = (x0, z0, x1, z1, m = 'oak', y = .75) => { box(x0, y - .04, z0, x1, y, z1, m, { seg: .3 }); for (const x of [x0 + .06, x1 - .06]) for (const z of [z0 + .06, z1 - .06]) box(x - .03, 0, z - .03, x + .03, y - .04, z + .03, 'frame'); solid(x0, x1, z0, z1, 0, y); };
    const chair = (x, z, r, m = 'fabric') => at(x, z, r, () => { rbox(-.23, .42, -.22, .23, .49, .22, .025, m); rbox(-.22, .55, .19, .22, .86, .24, .02, m); for (const a of [-.19, .19]) { rod([a, .42, -.18], [a * 1.12, 0, -.21], .013, 'frame', 6); rod([a, .62, .215], [a * 1.12, 0, .23], .013, 'frame', 6); } });
    table(1.02, 4.30, 2.82, 5.20); for (const x of [1.58, 2.26]) { chair(x, 4.22, 180); chair(x, 5.28, 0); } chair(.90, 4.75, 270); chair(2.96, 4.75, 90);
    cyl(1.92, 4.75, .75, .95, .05, .035, 'terr'); for (let i = 0; i < 7; i++) { const a = i * .9, r = .07 + (i % 3) * .03; rod([1.92, .93, 4.75], [1.92 + Math.cos(a) * r, 1.16 + (i % 3) * .05, 4.75 + Math.sin(a) * r], .003, 'leaf', 4); blob(1.92 + Math.cos(a) * r, 1.17 + (i % 3) * .05, 4.75 + Math.sin(a) * r, .035, 'leaf', i); }
    // L-shaped sofa, 1.25 deep, chaise on the south side
    const sf = 'sofa'; rbox(.50, .06, 6.17, 1.45, .30, 8.96, .03, sf); rbox(1.40, .06, 8.02, 2.31, .30, 8.82, .03, sf); rbox(.50, .28, 6.17, .74, .80, 8.96, .06, sf); rbox(.52, .28, 6.17, 1.47, .60, 6.38, .06, sf); rbox(.52, .28, 8.80, 1.47, .60, 8.96, .05, sf);
    rbox(.74, .29, 6.39, 1.49, .46, 7.20, .05, sf); rbox(.74, .29, 7.21, 1.49, .46, 8.01, .05, sf); rbox(.74, .29, 8.02, 2.31, .46, 8.80, .05, sf); solid(.49, 1.49, 6.17, 8.96, 0, .8); solid(1.4, 2.31, 8.02, 8.82, 0, .46);
    at(.92, 6.75, 90, () => rbox(-.22, .47, -.06, .22, .86, .07, .05, 'terr')); at(.92, 7.62, 90, () => rbox(-.22, .47, -.06, .22, .86, .07, .05, 'linen')); at(.92, 8.4, 90, () => rbox(-.24, .47, -.06, .24, .86, .07, .05, 'fabric'));
    box(1.7, .005, 5.95, 3.85, .018, 7.9, 'rug', { seg: .3 }); cyl(2.45, 6.95, .34, .37, .42, .42, 'oak', { n: 28 }); cyl(2.45, 6.95, .018, .34, .16, .10, 'frame', { n: 18 }); solid(2.1, 2.8, 6.6, 7.3, 0, .37);
    // TV wall
    box(4.33, .18, 6.42, 4.70, .50, 8.33, 'oak', { ...so, seg: .4 }); for (const z of [7.056, 7.69]) box(4.327, .18, z - .002, 4.331, .5, z + .002, 'dark'); box(4.655, .82, 6.72, 4.695, 1.60, 8.04, 'black'); cyl(4.52, 6.6, .5, .72, .06, .04, 'white');
    // floor plant and curtains by the big windows
    const plant = (x, z, h, y = 0) => { cyl(x, z, y, y + .34, .13, .17, 'white', { n: 16 }); rod([x, y + .3, z], [x + .03, y + h * .75, z], .012, 'trunk', 5); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = .07 + .2 * ((i * 5) % 7) / 7; blob(x + Math.cos(a) * q, y + h * (.42 + i * .026), z + Math.sin(a) * q, .06 + .022 * (i % 3), 'leaf', i, .45); } solid(x - .17, x + .17, z - .17, z + .17, y, y + 1); };
    plant(4.42, 8.72, 1.6); plant(.72, 3.52, 1.3);
    const curtain = (ax, t, a, b, y0, y1) => { const n = Math.round((b - a) / .05); for (let i = 0; i < n; i++) { const u = a + (i + .5) * (b - a) / n, d = i % 2 ? .018 : -.018; ax === 'x' ? rod([u, y0, t + d], [u, y1, t + d], .032, 'curtain', 6) : rod([t + d, y0, u], [t + d, y1, u], .032, 'curtain', 6); } };
    curtain('x', 8.98, 1.05, 1.40, .03, 2.62); curtain('x', 8.98, 4.31, 4.58, .03, 2.62); rod([.98, 2.64, 8.98], [4.64, 2.64, 8.98], .012, 'frame');
    // WC: walk-in shower 90, toilet on the west wall, vanity on the east wall
    box(5.0, .004, 1.29, 5.90, .05, 2.20, 'white', { seg: .3 }); quad([5.89, .05, 1.30], [0, 0, .9], [0, 1.95, 0], [1, 0, 0], 'glass2', 9); quad([5.0, .05, 2.19], [.9, 0, 0], [0, 1.95, 0], [0, 0, 1], 'glass2', 9); for (const [x, z] of [[5.89, 1.30], [5.89, 2.19], [5.01, 2.19]]) box(x - .01, .05, z - .01, x + .01, 2.0, z + .01, 'steel'); solid(5.86, 5.92, 1.28, 2.2, 0, 2); solid(5.0, 5.92, 2.16, 2.22, 0, 2);
    rod([5.03, 1.0, 1.75], [5.03, 2.15, 1.75], .011, 'steel'); rod([5.03, 2.15, 1.75], [5.42, 2.15, 1.75], .011, 'steel'); cyl(5.42, 1.75, 2.11, 2.13, .13, .13, 'steel', { n: 20 });
    quad([4.995, .0, 1.28], [0, 0, 1.84], [0, 2.05, 0], [1, 0, 0], 'tile', .25); quad([4.99, 0, 1.285], [.92, 0, 0], [0, 2.05, 0], [0, 0, 1], 'tile', .25);
    const toilet = (x, z, r, y = 0) => at(x, z, r, () => { cyl(0, .30, .18, .39, .12, .185, 'white', { n: 20, sz: 1.35 }); cyl(0, .30, .39, .415, .19, .19, 'white', { n: 20, sz: 1.35 }); box(-.10, .2, 0, .10, .38, .25, 'white'); box(-.12, 1.0, -.005, .12, 1.15, .012, 'steel'); solid(-.2, .2, 0, .56, 0, .42); }, y);
    box(4.99, 0, 2.30, 5.14, 1.15, 3.10, 'tile', { seg: .3 }); toilet(5.14, 2.65, 90);
    const basin = (x0, z0, x1, z1, y, front) => { box(x0, y + .42, z0, x1, y + .84, z1, 'oak', { ...so }); box(x0 - .01, y + .84, z0 - .01, x1 + .01, y + .88, z1 + .01, 'stone'); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; cyl(cx, cz, y + .88, y + .99, .15, .2, 'white', { n: 22, sz: 1.25 }); cyl(cx, cz, y + .985, y + .992, .175, .175, 'tile', { n: 22, sz: 1.25, bottom: false }); rod([x1 - .05, y + .88, cz], [x1 - .05, y + 1.16, cz], .012, 'steel'); rod([x1 - .05, y + 1.16, cz], [x1 - .19, y + 1.14, cz], .012, 'steel'); quad([x1 - .008, y + 1.2, cz - .35], [0, 0, .7], [0, .85, 0], [-1, 0, 0], 'mirror', .4); };
    basin(6.70, 1.75, 7.15, 2.70, 0);
    // entrance: wardrobe on the east wall, bench under the stairs
    const wardrobe = (x0, z0, x1, z1, y0, y1, face, n, m = 'cab') => { box(x0, y0, z0, x1, y1, z1, m, { ...so, seg: .35 }); for (let i = 1; i < n; i++) { const g = .003; if (face === 'x' || face === 'X') { const z = z0 + (z1 - z0) * i / n, x = face === 'x' ? x0 : x1; box(x - .004, y0, z - g, x + .004, y1, z + g, 'dark'); } else { const x = x0 + (x1 - x0) * i / n, z = face === 'z' ? z0 : z1; box(x - g, y0, z - .004, x + g, y1, z + .004, 'dark'); } } };
    wardrobe(8.69, 2.52, 9.0, 4.18, 0, 2.3, 'x', 3); box(7.4, .42, 4.72, 8.9, .46, 5.07, 'oak'); box(7.42, 0, 4.74, 7.46, .42, 5.06, 'oak'); box(8.84, 0, 4.74, 8.88, .42, 5.06, 'oak'); solid(7.4, 8.9, 4.72, 5.08, 0, .46); for (const [x, m] of [[7.62, 'black'], [7.95, 'terr'], [8.3, 'dark']]) for (const d of [0, .11]) rbox(x + d, .01, 4.76, x + d + .09, .1, 5.02, .03, m);
    box(7.45, .004, 1.5, 8.4, .014, 2.1, 'rug'); quad([7.316, .75, 1.85], [0, 0, .6], [0, 1.2, 0], [1, 0, 0], 'mirror', .4);
    wardrobe(6.54, 4.30, 7.14, 5.20, 0, 2.3, 'x', 2);
    // study: desk under the west wall, bookcase east, sofa
    const desk = (x0, z0, x1, z1, y, side, chr = true) => { box(x0, y + .71, z0, x1, y + .74, z1, 'oak', { seg: .3 }); const wide = x1 - x0 > z1 - z0; for (const [a, b] of wide ? [[x0 + .02, z0], [x1 - .05, z0]] : [[x0, z0 + .02], [x0, z1 - .05]]) wide ? box(a, y, b + .03, a + .03, y + .71, z1 - .03, 'frame') : box(x0 + .03, y, b, x1 - .03, y + .71, b + .03, 'frame'); solid(x0, x1, z0, z1, y, y + .74);
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = { n: 180, s: 0, w: 270, e: 90 }[side]; at(cx, cz, r, () => { box(-.29, .92, -.19, .29, 1.27, -.165, 'black'); box(-.02, .74, -.18, .02, .95, -.165, 'frame'); box(-.12, .74, -.24, .12, .75, -.10, 'frame'); box(-.21, .741, .06, .21, .758, .19, 'dark'); }, y);
      if (chr) at(cx, cz, r, () => { const z = .62; rbox(-.24, .44, z - .23, .24, .52, z + .23, .03, 'dark'); rbox(-.21, .6, z + .20, .21, 1.08, z + .26, .025, 'dark'); rod([0, .1, z], [0, .45, z], .025, 'steel'); rod([0, .5, z + .24], [0, .7, z + .25], .02, 'frame'); for (let i = 0; i < 5; i++) { const a = i * 1.2566; rod([0, .1, z], [Math.cos(a) * .27, .06, z + Math.sin(a) * .27], .014, 'frame', 6); cyl(Math.cos(a) * .27, z + Math.sin(a) * .27, 0, .06, .025, .025, 'black', { n: 8 }); } }, y); };
    desk(5.0, 7.55, 5.60, 9.04, 0, 'e');
    const books = (x0, z0, x1, z1, y0, y1, n, seed) => { box(x1 - .015, y0, z0, x1, y1, z1, 'oak', { faces: 'x', seg: .4 }); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; box(x0, y - .012, z0, x1, y + .012, z1, 'oak', { seg: .5 }); } for (const z of [z0, (z0 + z1) / 2, z1]) box(x0, y0, z - .012, x1, y1, z + .012, 'oak', { seg: .5 }); let k = seed; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / n + .012, h = (y1 - y0) / n; let z = z0 + .03; while (z < z1 - .08) { k = (k * 73 + 41) % 1009; const w = .02 + k % 5 * .007; if (k % 9 === 0 || Math.abs(z - (z0 + z1) / 2) < .05) { z += .08; continue; } box(x0 + .06, y, z, x1 - .06, y + h * (.55 + k % 4 * .09), z + w, ['terr', 'fabric', 'linen', 'dark', 'cab', 'leaf', 'lemon'][k % 7]); z += w + .002; } } solid(x0, x1, z0, z1, y0, y1); };
    books(8.66, 7.56, 9.0, 9.04, .05, 2.25, 6, 7);
    rbox(6.66, .08, 6.52, 8.16, .34, 7.28, .05, 'terr'); rbox(6.66, .3, 6.52, 8.16, .80, 6.74, .07, 'terr'); rbox(6.66, .3, 6.55, 6.88, .60, 7.28, .07, 'terr'); rbox(7.94, .3, 6.55, 8.16, .60, 7.28, .07, 'terr'); rbox(6.89, .32, 6.74, 7.41, .47, 7.30, .04, 'terr'); rbox(7.42, .32, 6.74, 7.93, .47, 7.30, .04, 'terr'); solid(6.66, 8.16, 6.52, 7.28, 0, .8); box(6.1, .005, 7.35, 8.3, .018, 8.75, 'rug', { seg: .3 });
    // garage: shelving and a car
    for (const [a, b] of [[.52, 1.46], [2.72, 4.0], [4.02, 5.3]]) { for (const y of [.1, .7, 1.3, 1.9]) box(9.46, y, a, 9.98, y + .03, b, 'steel'); for (const z of [a, b - .03]) for (const x of [9.46, 9.95]) box(x, 0, z, x + .03, 1.95, z + .03, 'frame'); solid(9.44, 9.98, a, b, 0, 1.95); let k = 3; for (const y of [.13, .73, 1.33]) for (let z = a + .22; z < b - .2; z += .4) { k++; k % 3 ? box(9.52, y, z - .16, 9.92, y + .28, z + .15, k % 2 ? 'card' : 'fabric') : cyl(9.72, z, y, y + .3, .12, .12, 'terr'); } }
    at(11.69, 3.61, 0, () => {
      const c = 'car', y = .1; // long axis z, nose south
      extrude([[-2.40, .32], [-2.44, .62], [-2.36, .88], [-1.9, .96], [1.0, .97], [1.75, .88], [2.28, .72], [2.44, .52], [2.40, .28], [2.2, .22], [-2.2, .22]], -.86, .86, c);
      extrude([[-1.95, .94], [-1.45, 1.36], [-.75, 1.47], [0, 1.45], [.42, 1.32], [1.12, .95]], -.70, .70, 'black'); extrude([[-1.50, 1.36], [-.75, 1.49], [0, 1.47], [.36, 1.36], [0, 1.42], [-.75, 1.44]], -.68, .68, c);
      for (const s of [-1, 1]) { for (const z of [-1.42, 1.42]) { rod([s * .70, .33, z], [s * .885, .33, z], .33, 'black', 20); const b = s * .89; rod([s * .7, .33, z], [b, .33, z], .21, 'steel', 14); for (let k = 0; k < 5; k++) { const a = k * 1.2566; rod([b, .33, z], [b, .33 + Math.cos(a) * .2, z + Math.sin(a) * .2], .018, 'steel', 5); } } box(s * .885 - .05, .95, .62, s * .885 + .05, 1.06, .74, c); rbox(s > 0 ? .46 : -.78, .60, 2.28, s > 0 ? .78 : -.46, .70, 2.38, .03, 'white'); rbox(s > 0 ? .5 : -.8, .72, -2.43, s > 0 ? .8 : -.5, .82, -2.35, .03, 'red'); }
      box(-.5, .34, 2.40, .5, .5, 2.445, 'black'); solid(-.9, .9, -2.45, 2.45, 0, 1.4);
    });
    // boiler room: pellet boiler, hopper, water tank, sink
    rbox(10.0, .06, 7.25, 10.62, 1.35, 7.95, .03, 'dark', so); box(10.62, .5, 7.40, 10.635, 1.0, 7.8, 'black'); box(10.62, 1.12, 7.45, 10.64, 1.25, 7.75, 'steel'); rod([10.2, 1.35, 7.6], [10.2, 2.0, 7.6], .08, 'steel', 14); rod([10.2, 2.0, 7.6], [9.84, 2.1, 7.7], .08, 'steel', 14);
    rbox(10.0, .06, 8.0, 10.62, 1.25, 8.65, .03, 'gate', so); cyl(13.05, 6.98, .08, 1.75, .30, .30, 'white', { n: 24 }); solid(12.75, 13.35, 6.68, 7.28, 0, 1.75); rod([13.05, 1.75, 6.98], [13.05, 2.6, 6.98], .02, 'terr'); rod([12.9, 1.75, 6.9], [12.9, 2.6, 6.9], .02, 'steel');
    box(11.5, .6, 6.64, 12.4, 1.2, 6.70, 'white');

    /* =================== UPPER FURNITURE =================== */
    group('uf'); tag('uf');
    const U = UP;
    const bed = (x, z, r, w, l, m) => at(x, z, r, () => { // head at -z end
      const h = w / 2; rbox(-h, .12, 0, h, .34, l, .03, 'oak'); rbox(-h, .12, -.05, h, .98, .03, .03, 'oak'); rbox(-h + .03, .33, .04, h - .03, .53, l - .03, .06, 'linen'); rbox(-h + .0, .44, .62, h - .0, .575, l - .01, .05, m); rbox(-h + .0, .50, .60, h, .605, .92, .04, 'linen'); const n = w > 1.2 ? 2 : 1; for (let i = 0; i < n; i++) { const c = n === 1 ? 0 : (i ? 1 : -1) * w / 4; rbox(c - .32, .52, .12, c + .32, .68, .52, .07, 'white'); } solid(-h, h, -.05, l, 0, .6); }, U);
    const night = (x0, z0, x1, z1) => { box(x0, U + .15, z0, x1, U + .48, z1, 'oak', so); const x = (x0 + x1) / 2, z = (z0 + z1) / 2; cyl(x, z, U + .48, U + .62, .04, .025, 'terr'); cyl(x, z, U + .62, U + .78, .10, .07, 'shade', { n: 16 }); };
    // 1.6
    bed(.54, .96, 90, .88, 1.94, 'fabric2'); night(.50, 1.42, .82, 1.75); desk(.60, 3.80, 1.80, 4.40, U, 'n'); box(1.5, U + .005, 1.7, 3.6, U + .018, 3.3, 'rug', { seg: .3 }); wardrobe(3.72, 1.7, 4.31, 3.40, U, U + 2.2, 'x', 3);
    // 1.5
    desk(.55, 4.63, 2.12, 5.22, U, 's'); bed(2.27, 9.0, 180, 1.60, 2.0, 'terr'); night(.98, 8.7, 1.45, 9.05); night(3.09, 8.7, 3.56, 9.05); box(1.0, U + .005, 6.5, 3.55, U + .018, 8.4, 'rug', { seg: .3 });
    // bathroom
    cyl(5.28, 1.22, U + .02, U + .58, .74, .92, 'white', { n: 36, sz: .52, rot: .72, top: false }); cyl(5.28, 1.22, U + .16, U + .58, .60, .84, 'white', { n: 36, sz: .48, rot: .72, inside: true, top: false, bottom: false }); cyl(5.28, 1.22, U + .15, U + .17, .62, .62, 'white', { n: 36, sz: .48, rot: .72, bottom: false }); { const b = 'white'; cyl(5.28, 1.22, U + .575, U + .58, .92, .84, b, { n: 36, sz: .52, rot: .72, top: false, bottom: false }); }
    solid(4.6, 5.95, .7, 1.75, U, U + .58); rod([4.62, U, 1.62], [4.62, U + .86, 1.62], .014, 'steel'); rod([4.62, U + .86, 1.62], [4.86, U + .84, 1.52], .012, 'steel');
    box(4.69, U, 1.98, 4.84, U + 1.12, 2.80, 'tile', { seg: .3 }); toilet(4.84, 2.36, 90, U); basin(6.98, .98, 7.455, 2.0, U); quad([4.475, U, .49], [0, 0, 1.49], [0, 1.0, 0], [1, 0, 0], 'tile', .25); quad([4.47, U, .495], [2.99, 0, 0], [0, .92, 0], [0, 0, 1], 'tile', .25);
    box(5.6, U + .005, 1.75, 6.5, U + .02, 2.3, 'linen');
    // laundry
    for (const [z, m] of [[2.17, 'white'], [1.55, 'white']]) { rbox(8.94, U, z, 9.53, U + .85, z + .6, .015, m, so); rod([8.95, U + .43, z + .3], [8.925, U + .43, z + .3], .19, 'steel', 22); rod([8.93, U + .43, z + .3], [8.918, U + .43, z + .3], .15, 'black', 22); } box(8.92, U + .86, .5, 9.54, U + .89, 2.79, 'oak', { seg: .3 }); box(8.94, U, .5, 9.54, U + .86, 1.53, 'cab', so); cyl(9.2, 1.15, U + .89, U + 1.12, .15, .2, 'fabric', { n: 18 });
    // 1.8
    bed(10.18, .60, 0, .9, 1.98, 'terr'); night(10.68, .52, 11.0, .84); desk(12.84, 1.95, 13.44, 3.50, U, 'w'); wardrobe(10.62, 4.47, 13.49, 5.09, U, U + 2.3, 'z', 5); box(10.9, U + .005, 1.5, 12.4, U + .018, 3.6, 'rug', { seg: .3 });
    // 1.2
    desk(11.93, 5.26, 13.42, 5.86, U, 's'); bed(13.42, 8.52, 270, .9, 1.98, 'fabric2'); night(13.1, 7.6, 13.45, 8.0); wardrobe(9.17, 6.10, 9.77, 7.16, U, U + 2.3, 'X', 2); wardrobe(9.17, 8.32, 9.77, 9.05, U, U + .9, 'z', 1); box(10.6, U + .005, 6.2, 12.6, U + .018, 7.8, 'rug', { seg: .3 });
    // walk-in closet: tall units east, open rails, low units under the slope
    wardrobe(8.42, 6.45, 8.99, 7.75, U, U + 2.3, 'x', 3); wardrobe(4.5, 8.46, 8.99, 9.05, U, U + .84, 'z', 6);
    for (let i = 0; i < 16; i++) { const x = 5.3 + i * .09; box(x, U + .85 - (i % 3) * .12, 6.55, x + .04, U + 1.62, 6.95, ['fabric', 'terr', 'linen', 'dark', 'fabric2', 'white', 'cab'][i * 3 % 7]); } rod([5.15, U + 1.66, 6.75], [6.9, U + 1.66, 6.75], .012, 'steel'); for (const x of [5.15, 6.9]) box(x - .015, U, 6.45, x + .015, U + 2.0, 7.0, 'oak'); box(5.135, U + 1.98, 6.45, 6.915, U + 2.0, 7.0, 'oak'); box(5.15, U + .3, 6.45, 6.9, U + .32, 7.0, 'oak'); solid(5.13, 6.92, 6.44, 7.0, U, U + 2); rbox(6.7, U + .05, 7.55, 7.5, U + .42, 7.95, .06, 'terr', so);
    plant(4.72, 5.95, 1.35, U); tag(null);

    /* =================== LAMPS =================== */
    for (const r of rooms) for (const [x, z, hang] of r.lamps) {
      const f = r.floor, c = f ? 5.70 : r.id === 'garage' || r.id === 'boiler' ? 2.68 : 2.85, y = (f ? U : 0) + (hang || 0) || c - .1; group(f ? 'r' : 'u');
      if (hang) { for (const d of [-.5, 0, .5]) { rod([x + d, y + .1, z], [x + d, c, z], .004, 'black', 4); cyl(x + d, z, y - .06, y + .12, .11, .03, 'frame', { n: 18, bottom: false }); cyl(x + d, z, y - .05, y - .045, .09, .09, 'lamp', { n: 16 }); } }
      else { cyl(x, z, c - .06, c, .17, .17, 'white', { n: 24, top: false, bottom: false }); cyl(x, z, c - .062, c - .058, .165, .165, 'lamp', { n: 24 }); }
      lamps.push({ x, y: hang ? y - .1 : c - .12, z, f, p: Math.sqrt(parseFloat(r.area) / r.lamps.length / 8) });
    }
    group('g'); for (const [x, y, z, dx, dz] of [[8.98, 1.95, D + .03, 0, 1], [.7, 1.95, D + .03, 0, 1], [W + .03, 2.45, 8.0, 1, 0], [9.4, 2.05, -.03, 0, -1], [-.0, 2.0, 6.2, -1, 0]]) { box(x - .05 + Math.min(dx * .1, 0) * .5, y, z - .05 + Math.min(dz * .1, 0) * .5, x + .05, y + .16, z + .05, 'frame'); const o = [x + dx * .02, z + dz * .02]; quad([o[0] - .035, y - .002, o[1] - .035], [.07, 0, 0], [0, 0, .07], [0, -1, 0], 'lamp', 1); quad([o[0] - .035, y + .162, o[1] - .035], [.07, 0, 0], [0, 0, .07], [0, 1, 0], 'lamp', 1); lamps.push({ x: x + dx * .16, y: y - .05, z: z + dz * .16, f: 2, p: .55 }); }
    group('u'); for (const x of [6.25, 7.9]) { cyl(x, .4, 2.494, 2.5, .05, .05, 'lamp', { n: 14 }); lamps.push({ x, y: 2.44, z: .4, f: 2, p: .5 }); }

    /* =================== TERRACE, PERGOLA, PLOT =================== */
    group('s');
    box(-2.0, -.2, D, 9.31, -.02, 13.52, 'terrace', { seg: .4 }); box(-2.0, -.2, 3.53, 0, -.02, D, 'terrace', { seg: .4 });
    box(W, -.2, 5.49, 15.5, -.02, 9.1, 'terrace', { seg: .4 }); box(15.5, -.2, 5.49, 15.8, -.11, 9.1, 'terrace');
    box(5.19, -.2, -1.2, 8.81, -.02, .82, 'paving', { seg: .3 }); box(5.0, -.2, -1.5, 9.0, -.11, -1.2, 'paving');
    { const y0 = -.195; quad([9.6, -.02, 0], [4.0, 0, 0], [0, y0 + .02, -1.3], [0, 1, -.13], 'paving', .4, null); box(9.0, y0 - .1, -5.65, 14.5, y0 + .006, -1.3, 'paving', { faces: 'Y', seg: .5 }); box(5.6, y0 - .1, -5.65, 7.6, y0 + .006, -1.5, 'paving', { faces: 'Y', seg: .5 }); box(14.5, y0 - .1, -2.0, 15.8, y0 + .006, 5.49, 'paving', { faces: 'Y', seg: .5 }); box(13.6, y0 - .1, -1.3, 14.5, y0 + .005, 0, 'paving', { faces: 'Y' }); box(9.0, y0 - .1, -1.3, 9.6, y0 + .005, 0, 'paving', { faces: 'Y' }); }
    const po = 'pergola', post = (x, z) => box(x - .1, -.02, z - .1, x + .1, 2.72, z + .1, po, { ...so, seg: .5 });
    for (const [x, z] of [[.34, 9.70], [4.98, 9.70], [9.14, 9.70], [.34, 11.83], [9.14, 11.83], [.34, 13.32], [1.85, 13.32], [4.98, 13.32], [6.49, 13.32], [9.14, 13.32]]) post(x, z);
    box(.24, 2.72, 9.60, 9.24, 2.88, 9.78, po, { seg: .5 }); box(.24, 2.72, 13.23, 9.24, 2.88, 13.42, po, { seg: .5 }); for (const x of [.34, 4.98, 9.14]) box(x - .08, 2.72, 9.78, x + .08, 2.88, 13.23, po, { seg: .5 }); for (let x = 1.0; x < 9; x += .66) if (Math.abs(x - 4.98) > .25) box(x - .035, 2.74, 9.78, x + .035, 2.86, 13.23, po, { seg: .8 });
    for (let y = .18; y < 2.5; y += .205) { box(.31, y, 11.93, .37, y + .09, 13.22, po); box(9.11, y, 11.93, 9.17, y + .09, 13.22, po); box(.44, y, 13.29, 1.75, y + .09, 13.35, po); box(5.08, y, 13.29, 6.39, y + .09, 13.35, po); }
    solid(.28, .4, 11.9, 13.3, 0, 2.5); solid(9.08, 9.2, 11.9, 13.3, 0, 2.5); solid(.4, 1.8, 13.26, 13.38, 0, 2.5); solid(5, 6.4, 13.26, 13.38, 0, 2.5);
    tag('gf'); group('gf');
    at(0, 0, 0, () => { table(.87, 10.79, 2.68, 11.69, 'pergola'); for (const x of [1.4, 2.15]) { chair(x, 10.68, 180, 'linen'); chair(x, 11.80, 0, 'linen'); }
      const lounge = (x0, z0, x1, z1, back) => { rbox(x0, .12, z0, x1, .30, z1, .02, 'pergola'); rbox(x0 + .04, .29, z0 + .04, x1 - .04, .44, z1 - .04, .05, 'linen'); const b = { n: [x0, z0, x1, z0 + .16], e: [x1 - .16, z0, x1, z1], w: [x0, z0, x0 + .16, z1] }[back]; rbox(b[0], .3, b[1], b[2], .74, b[3], .05, 'linen'); solid(x0, x1, z0, z1, 0, .7); };
      lounge(5.83, 9.95, 7.63, 10.6, 'n'); lounge(7.6, 10.65, 8.22, 12.45, 'e'); lounge(5.2, 10.76, 5.85, 11.5, 'w'); lounge(5.2, 11.64, 5.85, 12.38, 'w'); box(6.35, .28, 11.1, 7.17, .32, 11.92, 'pergola', { seg: .3 }); for (const x of [6.4, 7.08]) for (const z of [11.15, 11.83]) box(x, 0, z, x + .04, .28, z + .04, 'frame'); solid(6.35, 7.17, 11.1, 11.92, 0, .32); }, -.02);
    tag(null); group('s');
    // ground and boundary fence
    const g = (x0, z0, x1, z1, s) => quad([x0, -.2, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], 'grass', s);
    g(-10.5, -5.65, 19.3, 27.3, .6); g(-90, -5.65, -10.5, 27.3, 12); g(19.3, -5.65, 100, 27.3, 12); g(-90, 27.3, 100, 110, 12); g(-90, -100, 100, -11.5, 12);
    quad([-90, -.21, -11.5], [190, 0, 0], [0, 0, 5.85], [0, 1, 0], 'road', 6);
    // welded-mesh panels, 2.5 m x 1.53 m with three pressed folds, between 60 x 40 posts on a concrete base board (as in a photo of the real fence)
    const posts = new Set(), folds = [.16, .76, 1.36], PB = .07, rib = [[0, 0], ...folds.flatMap(y => [[y - .05, 0], [y, .03], [y + .05, 0]]), [1.53, 0]];
    const fence = (a, b) => {
      const Lf = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(Lf / 2.5)), L = Lf / n, d = [(b[0] - a[0]) / Lf, (b[1] - a[1]) / Lf], ax = Math.abs(d[0]) > .5, at = (i, s = 0) => [a[0] + d[0] * (L * i + s), a[1] + d[1] * (L * i + s)];
      const o = ax ? [0, a[1] < 10 ? -1 : 1] : [a[0] < 5 ? -1 : 1, 0], bar = (p, q, y0, y1, t, mat, seg) => box(Math.min(p[0], q[0]) - (ax ? 0 : t), y0, Math.min(p[1], q[1]) - (ax ? t : 0), Math.max(p[0], q[0]) + (ax ? 0 : t), y1, Math.max(p[1], q[1]) + (ax ? t : 0), mat, { seg });
      for (let i = 0; i <= n; i++) {
        const p = at(i), k = p.map(v => v.toFixed(2)).join(); if (posts.has(k)) continue; posts.add(k);
        bar(at(i, -.02), at(i, .02), -.2, 1.63, .03, 'fence', .9); bar(at(i, -.023), at(i, .023), 1.63, 1.645, .033, 'fence', 1);
        for (const y of folds) bar(at(i, -.034), at(i, .034), PB + y - .02, PB + y + .02, .036, 'fence', 1); // clips
      }
      for (let i = 0; i < n; i++) {
        const p = at(i, .02), q = at(i, L - .02), w = L - .04; bar(p, q, -.3, .05, .025, 'concrete', .7);
        for (let k = 0; k < rib.length - 1; k++) { const [y0, w0] = rib[k], [y1, w1] = rib[k + 1], h = y1 - y0, s = w1 - w0, l = Math.hypot(h, s); quad([p[0] + o[0] * w0, PB + y0, p[1] + o[1] * w0], [d[0] * w, 0, d[1] * w], [o[0] * s, h, o[1] * s], [o[0] * h / l, -s / l, o[1] * h / l], 'mesh', .9, (u, v) => [u * w, y0 + v * h]); }
      }
      solid(Math.min(a[0], b[0]) - .05, Math.max(a[0], b[0]) + .05, Math.min(a[1], b[1]) - .05, Math.max(a[1], b[1]) + .05, -.2, 1.65);
    };
    fence([-10.5, -5.65], [-10.5, 27.3]); fence([19.3, -5.65], [19.3, 27.3]); fence([-10.5, 27.3], [19.3, 27.3]); fence([-10.5, -5.65], [5.2, -5.65]); fence([14.9, -5.65], [19.3, -5.65]); fence([7.9, -5.65], [8.8, -5.65]);
    // garden (illustrative)
    const tree = (x, z, h, s, m = 'leaf') => { cyl(x, z, -.25, h * .55, .13 * h / 5, .07 * h / 5, 'trunk', { n: 8 }); const r = h * .23; blob(x, h * .62, z, r * 1.15, m, s); blob(x + r * .6, h * .50, z + r * .3, r * .8, m, s + 2); blob(x - r * .55, h * .54, z - r * .35, r * .85, m, s + 4); blob(x + r * .1, h * .82, z - r * .1, r * .8, m, s + 6); solid(x - .15, x + .15, z - .15, z + .15, -.2, 2); };
    tree(-7.6, 18.5, 6.0, 1); tree(-8.0, 1.5, 4.6, 2); tree(4.5, 24.6, 5.0, 4); tree(10.2, 21.5, 4.2, 5); tree(-4.8, -3.6, 3.8, 6);
    for (const [x, z, h, s] of [[-24, -24, 11, 1], [-14, -27, 13, 2], [-3, -23, 12, 3], [8, -26, 14, 4], [18, -24, 12, 5], [29, -27, 13, 6], [41, -23, 11, 7], [-36, -26, 13, 8], [-30, 34, 10, 9], [48, 30, 12, 10], [38, 44, 11, 11], [-14, 52, 12, 12], [12, 58, 13, 13], [-48, 20, 12, 14], [58, 4, 12, 15]]) tree(x, z, h, s, 'leaf2');
    for (let i = 0; i < 9; i++) blob(1.0 + i * .46, -.02, -.55, .26 + .05 * (i % 3), 'leaf', i, .9); for (let i = 0; i < 7; i++) blob(10 + i * .6, 0, D + .6, .26 + .06 * (i % 3), 'leaf', i + 3, .9);
    // detached garage in the south-east corner: walls 2.5 m from both boundaries, size from the orthophoto, front from a photo. Closed, no interior
    {
      const x0 = 12.7, x1 = 16.8, z0 = 17.85, z1 = 24.8, e = 2.32, t = .25, m = (x0 + x1) / 2, hw = m - x0, over = .3, end = .25, th = .11, l = Math.hypot(1, t);
      const top = x => e + t * (hw - Math.abs(x - m)), U = K.cuts([x0, m, x1], .35), V = K.cuts([-.1, e, top(m)], .35), sid = 'siding', br = 'brown';
      for (const [z, n] of [[z0, -1], [z1, 1]]) K.panel((x, y) => [x, y, z], [0, 0, n], sid, U, V, [], top);
      for (const [x, n] of [[x0, -1], [x1, 1]]) quad([x, -.1, z0], [0, 0, z1 - z0], [0, e + .1, 0], [n, 0, 0], sid, .35);
      box(x0 - .02, -.3, z0 - .02, x1 + .02, -.1, z1 + .02, 'concrete', { seg: .5 });
      // roof: two sheet-metal slopes, ridge running north-south, gutters along the eaves
      const a = z0 - end, L = z1 - z0 + 2 * end, w = hw + over;
      for (const s of [-1, 1]) {
        const yr = e + t * hw, run = [s * w, -t * w, 0], xe = m + s * w, ye = yr - t * w;
        quad([m, yr + th, a], run, [0, 0, L], [s * t / l, 1 / l, 0], 'sheet', .4); quad([m, yr, a], run, [0, 0, L], [-s * t / l, -1 / l, 0], br, .4);
        for (const [z, n] of [[a, -1], [a + L, 1]]) quad([m, yr, z], run, [0, th, 0], [0, 0, n], br, .4);
        quad([xe, ye, a], [0, 0, L], [0, th, 0], [s, 0, 0], br, .4); box(Math.min(xe, xe + s * .1), ye - .03, a - .02, Math.max(xe, xe + s * .1), ye + .07, a + L + .02, br, { seg: .5 });
      }
      box(m - .09, top(m) + th - .03, a - .005, m + .09, top(m) + th + .012, a + L + .005, br, { seg: .5 });
      box(m - .02, -.17, z0 - .02, m + .02, e, z0 - .005, 'black', { faces: 'z' });
      // double gate across the whole front, cream corner trims, louvred vent above
      box(x0 + .06, -.17, z0 - .045, m - .005, e, z0, 'ribs', { seg: .35 }); box(m + .005, -.17, z0 - .045, x1 - .06, e, z0, 'ribs', { seg: .35 });
      for (const x of [x0 - .01, x1 - .06]) box(x, -.17, z0 - .055, x + .07, e, z0 + .05, 'cream', { seg: .35 });
      for (const x of [m - .25, m + .25]) { rod([x, .94, z0 - .09], [x, 1.18, z0 - .09], .012, 'black'); for (const y of [.96, 1.16]) rod([x, y, z0 - .09], [x, y, z0 - .045], .01, 'black'); }
      box(m - .19, e + .03, z0 - .02, m + .19, e + .36, z0, 'black'); for (let i = 0; i < 6; i++) box(m - .165, e + .06 + i * .047, z0 - .035, m + .165, e + .08 + i * .047, z0 - .02, 'dark');
      for (const [x, k] of [[13.0, .3], [13.75, .55], [14.45, .5], [15.5, .5], [16.2, .6]]) box(x, -.3, z0 - .38, x + k, -.175, z0 - .06, 'concrete');
      solid(x0, x1, z0 - .05, z1, -.3, 2.6);
    }
    // proposed paved drive to the back: 3.2 m lane between the side terrace and the east fence, widening into a yard in front of the detached garage
    {
      const y = -.189, xe = 19.0, xw = 12.5, zs = 17.8, n = 10, q = i => i / n * Math.PI / 2;
      const front = Array.from({ length: n + 1 }, (_, i) => [15.2 + 3.8 * Math.sin(q(i)), -1.6 - 3.8 * Math.cos(q(i))]); // rounded corner inside the gate
      const inner = Array.from({ length: n + 1 }, (_, i) => [14.3 + 1.5 * Math.cos(q(i)), 9.4 + 1.5 * Math.sin(q(i))]); // lawn corner behind the terrace
      const along = (e, z) => { const i = Math.max(1, e.findIndex(p => p[1] >= z - 1e-6)), [a, b] = [e[i - 1], e[i]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
      const slab = (z0, z1, l, r, zz = []) => K.panel((u, z) => [l(z) + (r(z) - l(z)) * u, y, z], [0, 1, 0], 'paving', K.cuts([0, 1], .125), K.cuts([z0, z1, ...zz], .5), []);
      slab(-5.65, -5.4, () => 14.5, () => 14.9); slab(-5.4, -2, () => 14.5, z => z < -1.6 ? along(front, z) : xe, front.map(p => p[1]).filter(z => z < -2));
      slab(-2, -1.6, () => 15.8, z => along(front, z), front.map(p => p[1]).filter(z => z > -2)); slab(-1.6, 9.4, () => 15.8, () => xe);
      slab(9.4, 10.9, z => along(inner, z), () => xe, inner.map(p => p[1])); slab(10.9, zs, () => xw, () => xe);
      // concrete edging where the paving meets grass
      const edging = pts => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / l * .08, (a[0] - b[0]) / l * .08]; prism([a, b, [b[0] + o[0], b[1] + o[1]], [a[0] + o[0], a[1] + o[1]]], -.3, -.18, 'concrete'); } };
      edging([[14.9, -5.4], ...front, [xe, zs]]); edging([[xw, zs], [xw, 10.9], ...inner.slice().reverse(), [15.8, 9.1]]);
    }
    // neighbouring houses, simplified from the site plan
    const nb = (x0, z0, x1, z1, h, r) => { box(x0, -.3, z0, x1, h, z1, X, { seg: 6 }); const m = (z0 + z1) / 2; extrude([[z0 - .5, h - .3], [m, r], [z1 + .5, h - .3]], x0 - .5, x1 + .5, 'roof2'); solid(x0, x1, z0, z1, -.3, h); for (let x = x0 + 1.4; x < x1 - 1.5; x += 3) for (const z of [z0 - .02, z1 + .02]) quad([x, .8, z], [1.4, 0, 0], [0, 1.4, 0], [0, 0, z < m ? -1 : 1], 'pane', 9); };
    nb(-36, -.5, -23.5, 12, 3.3, 8.4); nb(23.8, -.8, 35.5, 8.4, 3.2, 7.6);

    /* ---------- walking surface ---------- */
    const wedge = (x, z) => 8 + Math.min(7, Math.max(0, Math.floor(Math.atan2(x - cx, z - cz) / (Math.PI / 8))));
    const inR = (x, z, a) => x > a[0] && z > a[1] && x < a[2] && z < a[3];
    const surfaces = (x, z) => {
      const o = [];
      if (inR(x, z, [0, 0, W, D])) {
        if (!inR(x, z, [5.19, -1, 8.81, .85])) o.push(0);
        const w1 = inR(x, z, [5.98, 5.24, 9.0, 6.21]), w2 = inR(x, z, [7.54, 4.22, 9.0, 5.24]);
        if (w1 && x < cx) o.push(R * (1 + Math.floor((x - 5.98) / .26))); else if ((w1 || w2) && x >= cx) o.push(R * wedge(x, z)); else if (w2) o.push(UP - R); else o.push(UP);
      }
      if (inR(x, z, [-1.42, 2.06, .1, 7.49])) o.push(UP);
      if (inR(x, z, [-2, D, 9.31, 13.52]) || inR(x, z, [-2, 3.53, .02, D]) || inR(x, z, [5.19, -1.2, 8.81, .9]) || inR(x, z, [W - .02, 5.49, 15.5, 9.1])) o.push(-.02);
      if (inR(x, z, [9.6, -1.3, 13.6, 0])) o.push(-.02 + z * .135);
      o.push(-.2); return o;
    };
    const ceiling = (x, z, y) => y > 2.6 ? (inR(x, z, [.49, .49, 13.5, 9.06]) ? ceilUp(z) : 99) : 99;
    return { K, lamps, rooms, surfaces, ceiling, UP, W, D };
  }
  root.House = { build: house, rooms, UP };
})(typeof self !== 'undefined' ? self : globalThis);
