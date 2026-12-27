// The two cars parked in the yard (the Audi in the garage is in car.js): a smooth body lofted from side, plan and roof outlines, with lamps, glass, grille and door gaps painted on from the side, top, front and back.
// Kept apart from house.js, so the baked light still fits. Lengths in metres; f = distance back from the front bumper, y = height, z = across.
(function (root) {
  const RAV4 = { // Toyota RAV4, third generation, 2007: 4.395 with the spare wheel x 1.815 x 1.685, wheelbase 2.56
    L: 4.25, axles: [.87, 3.43], wheel: .362, rim: .222, spokes: 5, width: .9075, paint: '#07080a', shine: .10, metal: 0, sweep: [.25, .13],
    top: [[0, .60], [.03, .74], [.09, .85], [.2, .925], [.6, 1.01], [1.05, 1.075], [1.24, 1.115], [1.65, 1.36], [2.0, 1.565], [2.3, 1.65], [2.7, 1.678], [3.2, 1.672], [3.7, 1.63], [3.88, 1.585], [4.02, 1.33], [4.13, 1.08], [4.2, .92], [4.25, .70]],
    belt: [[0, .56], [.09, .77], [.3, .875], [.8, .965], [1.24, 1.03], [2, 1.07], [3, 1.12], [3.7, 1.165], [4.02, 1.13], [4.13, 1.0], [4.25, .66]],
    low: [[0, .30], [.3, .25], [1.4, .27], [3, .28], [3.9, .33], [4.25, .40]],
    wide: [[0, .72], [.08, .80], [.25, .865], [.6, .895], [1.2, .888], [2.2, .89], [3.0, .895], [3.6, .900], [3.95, .875], [4.15, .83], [4.25, .77]],
    roof: [[0, .60], [.2, .70], [1.05, .76], [1.24, .745], [2.0, .625], [2.8, .635], [3.7, .60], [3.95, .60], [4.13, .68], [4.25, .66]], flare: .030, rails: [1.98, 3.62, .60], mirror: [1.60, 1.10], handles: [[2.30, .955], [3.16, .985]] };
  const OUTLANDER = { // Mitsubishi Outlander, second generation after the 2010 facelift: 4.665 x 1.80 x 1.68, wheelbase 2.67
    L: 4.665, axles: [.95, 3.62], wheel: .352, rim: .236, spokes: 7, width: .90, paint: '#c3b9a4', shine: .24, metal: .6, sweep: [.26, .17],
    top: [[0, .66], [.025, .80], [.07, .895], [.16, .955], [.6, 1.03], [1.1, 1.085], [1.32, 1.12], [1.75, 1.365], [2.12, 1.565], [2.45, 1.64], [2.8, 1.665], [3.4, 1.66], [4.0, 1.615], [4.2, 1.565], [4.38, 1.33], [4.52, 1.10], [4.6, .98], [4.665, .74]],
    belt: [[0, .62], [.07, .80], [.3, .90], [.8, .985], [1.32, 1.035], [2.1, 1.065], [3.2, 1.10], [4.0, 1.14], [4.38, 1.12], [4.52, 1.03], [4.665, .70]],
    low: [[0, .27], [.3, .235], [1.5, .27], [3.2, .28], [4.2, .33], [4.665, .40]],
    wide: [[0, .74], [.08, .815], [.25, .865], [.6, .885], [1.3, .878], [2.4, .88], [3.4, .885], [3.9, .885], [4.3, .865], [4.55, .82], [4.665, .76]],
    roof: [[0, .62], [.2, .72], [1.1, .77], [1.32, .75], [2.12, .625], [3.0, .635], [4.0, .60], [4.25, .60], [4.52, .69], [4.665, .66]], flare: .024, crease: .014, rails: [2.12, 3.95, .60], mirror: [1.70, 1.09], handles: [[2.42, .93], [3.32, .955]] };

  // smooth curve through [x, y] points that never overshoots
  const curve = P => { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = Math.min(1, Math.max(0, (x - P[i][0]) / h)), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; }; };
  const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const daylight = (ny, y) => Math.sqrt(Math.min(1, (.30 + .62 * (.5 + .5 * ny)) * (.35 + .65 * step(.05, .7, y))) / 1.2); // stands in for baked light

  // One picture holds all views: side, half of the top, front, back
  const PX = 2048, side = (f, y) => [60 + f * 400, 20 + (1.78 - y) * 400], top = (f, z) => [60 + f * 400, 752 + z * 400], front = (z, y) => [510 + z * 500, 1150 + (1.76 - y) * 500], back = (z, y) => [1510 + z * 500, 1150 + (1.76 - y) * 500];
  function artwork(c, draw) {
    const A = document.createElement('canvas'), B = document.createElement('canvas'); A.width = A.height = B.width = B.height = PX; const a = A.getContext('2d'), b = B.getContext('2d');
    const tone = (r, m) => `rgb(${Math.round(m * 255)},128,${Math.round(Math.max(.03, r) * 127)})`, both = (col, r, m, f) => { a.fillStyle = a.strokeStyle = col; b.fillStyle = b.strokeStyle = tone(r, m); f(a); f(b); };
    both(c.paint, c.shine, c.metal, g => g.fillRect(0, 0, PX, PX));
    a.fillStyle = '#060606'; a.fillRect(2024, 2024, 24, 24); // underneath
    const path = (g, P, open) => { g.beginPath(); P.forEach((p, i) => { if (open) return i ? g.lineTo(...p) : g.moveTo(...p); const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) g.moveTo(...m); g.arcTo(...q, ...(k => [(q[0] + k[0]) / 2, (q[1] + k[1]) / 2])(P[(i + 2) % P.length]), draw.r); }); if (!open) g.closePath(); };
    const M = { // material: colour, roughness, metal
      glass: ['#0b0f12', .035, 0], black: ['#0c0d0e', .55, 0], gloss: ['#08090a', .12, 0], gap: ['#040404', .9, 0], chrome: ['#d5d8da', .10, .95], silver: ['#a9acae', .32, .6], lens: ['#878f95', .05, .35], clear: ['#a08f8f', .06, .1], dark: ['#33383c', .08, .5], red: ['#8d0d10', .06, 0], amber: ['#c8641a', .08, 0], white: ['#eceeee', .3, 0], blue: ['#1c3f94', .4, 0], paint: [c.paint, c.shine, c.metal] };
    draw({ poly: (m, V, P, r = 10) => { draw.r = r; both(...M[m], g => { path(g, P.map(p => V(...p))); g.fill(); }); }, line: (m, V, P, w = 3) => both(...M[m], g => { g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; path(g, P.map(p => V(...p)), 1); g.stroke(); }),
      ring: (m, V, x, y, rx, ry, w) => { const k = V === front || V === back ? 500 : 400, [u, v] = V(x, y); both(...M[m], g => { g.beginPath(); g.ellipse(u, v, rx * k, ry * k, 0, 0, 7); if (w) { g.lineWidth = w; g.stroke(); } else g.fill(); }); },
      text: (V, s, z, y, h) => both(...M.chrome, g => { const [u, v] = V(z, y); g.save(); g.translate(u, v); if (V === back) g.scale(-1, 1); g.font = `600 ${h * 500}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText(s, 0, 0); g.restore(); }),
      cut: (f, y, r) => { const [u, v] = side(f, y); a.globalCompositeOperation = 'destination-out'; a.beginPath(); a.arc(u, v, r * 400, 0, 7); a.fill(); a.fillRect(u - r * 400, v, r * 800, 664 - v); a.globalCompositeOperation = 'source-over'; } });
    const T = (k, s) => { const t = new THREE.CanvasTexture(k); t.colorSpace = s ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; }; return { map: T(A, 1), relief: T(B) };
  }
  const mirrored = (g, P) => { for (const s of [-1, 1]) g(P.map(p => [p[0] * s, p[1]])); };
  const plate = (d, V, y) => { d.poly('black', V, [[-.27, y - .065], [.27, y - .065], [.27, y + .065], [-.27, y + .065]], 6); d.poly('white', V, [[-.255, y - .052], [.255, y - .052], [.255, y + .052], [-.255, y + .052]], 5); d.poly('blue', V, V === back ? [[.255, y - .052], [.215, y - .052], [.215, y + .052], [.255, y + .052]] : [[-.255, y - .052], [-.215, y - .052], [-.215, y + .052], [-.255, y + .052]], 2); };
  const gaps = (d, L) => L.forEach(P => d.line('gap', side, P, 2.6));

  const drawRav = d => {
    // side
    d.poly('gloss', side, [[1.50, 1.085], [2.10, 1.50], [2.45, 1.555], [3.30, 1.565], [3.86, 1.50], [3.90, 1.235], [3.3, 1.155], [2.4, 1.115]], 24);
    d.poly('glass', side, [[1.60, 1.115], [2.13, 1.48], [2.41, 1.528], [2.41, 1.135]], 12); d.poly('glass', side, [[2.50, 1.14], [2.50, 1.535], [3.24, 1.542], [3.27, 1.175]], 14); d.poly('glass', side, [[3.36, 1.185], [3.34, 1.535], [3.80, 1.485], [3.84, 1.25]], 22);
    d.line('gap', side, [[1.50, 1.072], [2.4, 1.10], [3.3, 1.142], [3.9, 1.222]], 3);
    gaps(d, [[[1.44, 1.07], [1.40, .90], [1.42, .40], [1.47, .345], [2.42, .345]], [[2.46, 1.10], [2.46, .40], [2.42, .345], [2.95, .35], [3.02, .47], [3.10, .70], [3.30, .86], [3.36, 1.0], [3.33, 1.16]], [[.50, .93], [1.05, 1.0], [1.36, 1.04]], [[.30, .70], [.52, .66]], [[3.86, .74], [4.10, .74]]]);
    d.poly('black', side, [[1.30, .245], [1.30, .325], [2.98, .335], [2.98, .255]], 4); d.line('gap', side, [[1.44, .62], [2.42, .64], [3.02, .66]], 2);
    d.poly('lens', side, [[-.1, .712], [-.1, .905], [.28, .917], [.62, .945], [.70, .925], [.52, .81], [.40, .75], [.26, .717]], 10); d.poly('amber', side, [[.55, .885], [.63, .925], [.66, .915], [.59, .87]], 5);
    d.poly('red', side, [[3.93, .90], [3.90, 1.20], [3.98, 1.36], [4.30, 1.36], [4.30, .88]], 14); d.poly('clear', side, [[3.95, .925], [3.945, .985], [4.3, .985], [4.3, .925]], 6);
    for (const f of [.87, 3.43]) d.cut(f, .362, .405);
    // top: windscreen, bonnet, roof
    d.poly('gloss', top, [[1.215, -.05], [1.22, .60], [1.30, .72], [2.0, .605], [2.03, -.05]], 14); d.poly('glass', top, [[1.31, -.07], [1.33, .58], [1.40, .655], [1.95, .555], [1.965, -.07]], 20); d.line('gap', top, [[1.23, .30], [1.20, .62], [1.05, .725], [.42, .69], [.25, .60], [.16, .40], [.14, 0]], 2.6); d.line('paint', top, [[.3, .36], [1.1, .46]], 3);
    d.line('black', top, [[1.30, .06], [1.36, .60]], 5); d.line('black', top, [[2.05, .585], [3.7, .565]], 4); d.poly('gloss', top, [[2.18, -.1], [2.18, .40], [2.74, .40], [2.74, -.1]], 16);
    // front
    d.poly('gloss', front, [[-.47, .885], [.47, .885], [.40, .70], [-.40, .70]], 14); for (const y of [.745, .792, .84]) d.line('silver', front, [[-.42, y], [.42, y]], 7); d.line('chrome', front, [[-.465, .882], [.465, .882]], 8);
    d.ring('chrome', front, 0, .792, .082, .056, 7); d.ring('chrome', front, 0, .80, .026, .048, 5); d.ring('chrome', front, 0, .822, .050, .020, 5);
    mirrored(P => d.poly('gloss', front, P, 14), [[.42, .69], [.50, .895], [.80, .94], [1.0, .96], [1.0, .71], [.72, .695]]); mirrored(P => d.poly('lens', front, P, 14), [[.45, .705], [.52, .88], [.77, .917], [1.0, .94], [1.0, .73], [.71, .712]]);
    for (const s of [-1, 1]) { d.ring('dark', front, s * .578, .80, .070, .070); d.ring('chrome', front, s * .578, .80, .042, .042); d.ring('dark', front, s * .702, .822, .050, .050); d.ring('chrome', front, s * .702, .822, .029, .029); }
    d.poly('black', front, [[-.56, .52], [.56, .52], [.62, .355], [-.62, .355]], 16); for (const y of [.40, .44, .48]) d.line('gap', front, [[-.56, y], [.56, y]], 3); for (const s of [-1, 1]) { d.poly('black', front, [[s * .64, .54], [s * .82, .56], [s * .82, .40], [s * .66, .38]], 14); d.ring('chrome', front, s * .735, .47, .055, .055); d.ring('lens', front, s * .735, .47, .046, .046); } d.poly('black', front, [[-.80, .325], [.80, .325], [.80, .2], [-.80, .2]], 4); plate(d, front, .59); d.line('gap', front, [[-.9, .665], [-.4, .672], [.4, .672], [.9, .665]], 2.4);
    // back: side-hinged tailgate with the spare wheel on it
    d.poly('gloss', back, [[-.62, 1.16], [-.545, 1.555], [.545, 1.555], [.62, 1.16]], 22); d.poly('glass', back, [[-.575, 1.185], [-.51, 1.525], [.51, 1.525], [.575, 1.185]], 20); d.line('gap', back, [[-.68, .60], [-.66, 1.12], [-.60, 1.57], [.60, 1.57], [.66, 1.12], [.68, .60], [-.68, .60]], 3);
    mirrored(P => d.poly('red', back, P, 12), [[.695, .88], [.685, 1.12], [.645, 1.36], [.76, 1.36], [.90, 1.1], [.90, .88]]); mirrored(P => d.poly('clear', back, P, 8), [[.71, .925], [.705, .985], [.90, .985], [.90, .925]]); mirrored(P => d.poly('red', back, P, 5), [[.60, .47], [.80, .47], [.80, .51], [.60, .51]]); d.poly('black', back, [[-.9, .42], [.9, .42], [.9, .3], [-.9, .3]], 4); d.line('red', back, [[-.13, 1.60], [.13, 1.60]], 8); plate(d, back, .465); d.text(back, 'RAV4', -.44, .70, .055); d.line('black', back, [[-.02, 1.20], [.30, 1.235]], 6);
  };
  const drawOut = d => {
    d.poly('gloss', side, [[1.58, 1.085], [2.22, 1.50], [2.6, 1.555], [3.5, 1.555], [4.16, 1.495], [4.25, 1.30], [4.10, 1.185], [3.4, 1.13], [2.5, 1.095]], 22);
    d.poly('glass', side, [[1.70, 1.115], [2.26, 1.482], [2.54, 1.527], [2.54, 1.118]], 12); d.poly('glass', side, [[2.63, 1.122], [2.63, 1.532], [3.40, 1.53], [3.47, 1.158]], 14); d.poly('glass', side, [[3.56, 1.168], [3.49, 1.525], [4.10, 1.472], [4.17, 1.31], [4.05, 1.21]], 18);
    d.line('chrome', side, [[1.58, 1.072], [2.5, 1.082], [3.4, 1.117], [4.10, 1.170], [4.25, 1.285]], 5);
    gaps(d, [[[1.54, 1.07], [1.49, .90], [1.51, .40], [1.56, .345], [2.55, .345]], [[2.585, 1.08], [2.585, .40], [2.55, .345], [3.12, .35], [3.20, .47], [3.28, .70], [3.48, .86], [3.55, 1.0], [3.53, 1.13]], [[.58, .95], [1.15, 1.02], [1.46, 1.05]], [[.34, .70], [.60, .64]], [[4.02, .72], [4.45, .72]]]);
    d.poly('black', side, [[1.36, .235], [1.36, .315], [3.20, .325], [3.20, .245]], 4); d.line('silver', side, [[1.40, .322], [3.18, .332]], 5);
    d.poly('gloss', side, [[-.1, .773], [-.1, .915], [.26, .928], [.74, .985], [.82, .97], [.62, .87], [.42, .80], [.25, .776]], 6); d.poly('lens', side, [[-.1, .789], [-.1, .90], [.26, .913], [.72, .97], [.76, .96], [.60, .878], [.42, .817], [.25, .792]], 6); d.poly('amber', side, [[.62, .918], [.70, .952], [.735, .948], [.65, .90]], 3);
    d.poly('red', side, [[4.22, .985], [4.20, 1.06], [4.34, 1.16], [4.7, 1.16], [4.7, .96]], 10); d.poly('clear', side, [[4.30, 1.02], [4.32, 1.075], [4.7, 1.075], [4.7, 1.015]], 5); d.poly('red', side, [[4.35, .50], [4.6, .50], [4.6, .53], [4.35, .53]], 3);
    for (const f of [.95, 3.62]) d.cut(f, .352, .395);
    d.poly('gloss', top, [[1.29, -.05], [1.30, .60], [1.38, .72], [2.12, .605], [2.15, -.05]], 14); d.poly('glass', top, [[1.39, -.07], [1.41, .58], [1.48, .655], [2.07, .555], [2.085, -.07]], 20); d.line('gap', top, [[1.31, .30], [1.28, .62], [1.12, .735], [.45, .71], [.22, .62], [.12, .42], [.10, 0]], 2.6); d.line('black', top, [[1.38, .06], [1.44, .60]], 5); d.line('black', top, [[2.18, .585], [3.95, .565]], 4);
    // front: the large trapezoid grille of the facelift
    d.poly('chrome', front, [[-.475, .885], [.475, .885], [.655, .335], [-.655, .335]], 20); d.poly('black', front, [[-.455, .868], [.455, .868], [.630, .352], [-.630, .352]], 18); for (let i = 0; i < 3; i++) d.line('dark', front, [[-.47 - i * .012, .825 - i * .042], [.47 + i * .012, .825 - i * .042]], 6);
    d.poly('paint', front, [[-.545, .665], [.545, .665], [.585, .53], [-.585, .53]], 8); for (const y of [.395, .435, .475]) d.line('gap', front, [[-.6, y], [.6, y]], 4);
    { const D = (x, y) => d.poly('chrome', front, [[x, y + .046], [x + .028, y], [x, y - .046], [x - .028, y]], 1); D(0, .825); const R = s => d.poly('chrome', front, [[0, .779], [s * .030, .779], [s * .062, .737], [s * .032, .737]], 1); R(1); R(-1); }
    mirrored(P => d.poly('gloss', front, P, 8), [[.475, .755], [.50, .885], [.76, .928], [1.0, .96], [1.0, .79], [.70, .768]]); mirrored(P => d.poly('lens', front, P, 7), [[.500, .772], [.522, .868], [.76, .912], [1.0, .945], [1.0, .81], [.69, .784]]); for (const s of [-1, 1]) { d.ring('dark', front, s * .585, .825, .050, .044); d.ring('chrome', front, s * .585, .825, .027, .027); d.ring('dark', front, s * .698, .846, .048, .046); d.ring('chrome', front, s * .698, .846, .027, .027); }
    for (const s of [-1, 1]) { d.poly('black', front, [[s * .69, .55], [s * .84, .57], [s * .84, .42], [s * .72, .40]], 10); d.ring('chrome', front, s * .765, .485, .048, .048); d.ring('lens', front, s * .765, .485, .040, .040); } d.poly('silver', front, [[-.50, .335], [.50, .335], [.56, .24], [-.56, .24]], 8); plate(d, front, .598);
    d.poly('gloss', back, [[-.635, 1.175], [-.55, 1.52], [.55, 1.52], [.635, 1.175]], 20); d.poly('glass', back, [[-.60, 1.195], [-.52, 1.495], [.52, 1.495], [.60, 1.195]], 18); d.line('gap', back, [[-.68, .70], [-.68, 1.0], [-.60, 1.545], [.60, 1.545], [.68, 1.0], [.68, .70], [-.68, .70]], 3); d.line('gap', back, [[-.68, .80], [.68, .80]], 3);
    mirrored(P => d.poly('red', back, P, 9), [[.42, .985], [.44, 1.115], [.76, 1.155], [.9, 1.13], [.9, .96], [.66, .965]]); mirrored(P => d.poly('clear', back, P, 6), [[.45, 1.02], [.46, 1.065], [.9, 1.075], [.9, 1.015]]); d.line('chrome', back, [[-.40, 1.005], [.40, 1.005]], 12); { const D = (x, y) => d.poly('chrome', back, [[x, y + .036], [x + .022, y], [x, y - .036], [x - .022, y]], 1); D(0, 1.115); for (const s of [-1, 1]) d.poly('chrome', back, [[0, 1.079], [s * .024, 1.079], [s * .048, 1.046], [s * .025, 1.046]], 1); }
    mirrored(P => d.poly('red', back, P, 4), [[.56, .50], [.82, .50], [.82, .535], [.56, .535]]); d.poly('black', back, [[-.9, .43], [.9, .43], [.9, .3], [-.9, .3]], 4); d.poly('silver', back, [[-.42, .42], [.42, .42], [.38, .34], [-.38, .34]], 6); d.line('red', back, [[-.14, 1.565], [.14, 1.565]], 7); plate(d, back, .905); d.text(back, 'OUTLANDER', .40, .835, .042); d.line('black', back, [[0, 1.20], [.34, 1.225]], 6);
  };

  function body(c) {
    const T = curve(c.top), B = curve(c.belt), S = curve(c.low), W = curve(c.wide), R = curve(c.roof), NF = 150, NV = 46, NC = 8, P = [], I = [], F = [];
    for (let i = 0; i <= NF; i++) { const t = i / NF; F.push(c.L * (t - .13 * Math.sin(2 * Math.PI * t))); } // closer together at the ends
    const half = f => { // half section from the sill to the middle of the roof
      const t = T(f), b = Math.min(B(f), t - .03), s = S(f), w = W(f), r = Math.min(R(f), w), cab = step(.10, .32, t - b), Q = [[w * .86, s], [w * .955, s + .035], [w * .985, s + (b - s) * .22], [w, s + (b - s) * .55], [w * .995, s + (b - s) * .80], [w * .965, b - .012], [w * .935, b + .012 + .012 * cab], [mixv(r + (w * .935 - r) * .45, r + (w * .935 - r) * .50, cab), mixv(b + (t - b) * .62, b + (t - b) * .48, cab)], [r + .012 * cab, t - mixv(.018, .088, cab)], [r * .90, t - mixv(.010, .034, cab)], [r * .66, t - mixv(.006, .013, cab)], [r * .33, t - .003], [0, t]];
      const out = [], n = Q.length - 1; for (let j = 0; j <= NV; j++) { const u = j / NV * n, k = Math.min(n - 1, Math.floor(u)), v = u - k, g = i => Q[Math.max(0, Math.min(n, i))], a = i => i < 0 ? Q[0] : i > n ? [-Q[n - 1][0], Q[n - 1][1]] : Q[i], [p0, p1, p2, p3] = [a(k - 1), g(k), g(k + 1), a(k + 2)]; out.push([0, 1].map(h => .5 * (2 * p1[h] + (p2[h] - p0[h]) * v + (2 * p0[h] - 5 * p1[h] + 4 * p2[h] - p3[h]) * v * v + (3 * p1[h] - p0[h] - 3 * p2[h] + p3[h]) * v * v * v))); } return out; };
    const put = (f, z, y) => { const a = Math.abs(z);
      if (a > .5) { for (const x of c.axles) { const d = Math.hypot(f - x, y - c.wheel); z += Math.sign(z) * c.flare * step(.62, .43, d) * step(.5, .8, a); } if (c.crease && y > .5) z += Math.sign(z) * c.crease * Math.exp(-(((y - (c.creaseY ?? .90) - .02 * f) / .035) ** 2)); if (!c.creaseY && y > .4 && y < .8) z -= Math.sign(z) * .012 * Math.exp(-(((y - .60) / .10) ** 2)) * step(1.3, 1.6, f) * step(3.1, 2.8, f); }
      const k = Math.pow(a / c.width, 2.5), g = f + c.sweep[0] * k * (1 - step(0, 1.0, f)) - c.sweep[1] * k * step(c.L - .8, c.L, f); P.push(g, y, z); return P.length / 3 - 1; };
    const rows = F.map(f => { const h = half(f), row = []; for (let j = 0; j <= NV; j++) row.push(put(f, -h[j][0], h[j][1])); for (let j = NV - 1; j >= 0; j--) row.push(put(f, h[j][0], h[j][1])); return row; }), m = rows[0].length;
    for (let i = 0; i < NF; i++) for (let j = 0; j < m - 1; j++) { const [a, b, d, e] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]; I.push(a, d, b, a, e, d); }
    for (const [row, f, s] of [[rows[0], 0, 1], [rows[NF], c.L, -1]]) { const h = half(f); let prev = null; for (let j = 0; j <= NV; j++) { const line = [row[j]]; for (let k = 1; k < NC * 2; k++) line.push(put(f, h[j][0] * (k / NC - 1), h[j][1])); line.push(row[m - 1 - j]); if (prev) for (let k = 0; k < NC * 2; k++) { const [a, b, d, e] = [prev[k], prev[k + 1], line[k + 1], line[k]]; s > 0 ? I.push(a, b, d, a, d, e) : I.push(a, d, b, a, e, d); } prev = line; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals();
    const n = g.toNonIndexed(), p = n.attributes.position, N = n.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let t = 0; t < p.count; t += 3) { const s = a => N[a](t) + N[a](t + 1) + N[a](t + 2), x = s('getX'), y = s('getY') * 1.02, z = s('getZ'), a = Math.abs(x) * 1.08, b = Math.abs(y), e = Math.abs(z), mx = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3, my = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3, ledge = mx > c.mirror[0] && mx < c.L - .5 && my < B(mx) + .15; for (let k = t; k < t + 3; k++) { const X = p.getX(k), Y = p.getY(k), Z = p.getZ(k), q = y < 0 && b > e && b > a ? [2036, 2036] : (e >= a && e >= b) || ledge ? side(X, Y) : y > a ? top(X, Math.abs(Z)) : X < c.L / 2 ? front(Z, Y) : back(Z, Y); uv[k * 2] = q[0] / PX; uv[k * 2 + 1] = 1 - q[1] / PX; } }
    n.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return n;
  }
  // clear lacquer: a sharp reflection of the surroundings over whatever lies beneath
  const COAT = '{vec3 cw=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix)+1e-5;float cf=(.04+.90*pow(1.-saturate(dot(normal,geometryViewDir)),5.))*smoothstep(.45,.2,material.roughness)*mix(.3,1.,smoothstep(.2,.5,metalnessFactor));reflectedLight.indirectSpecular+=around(vW,cw,.015,amb,vBk.x)*cf*ao;}';
  const mixv = (a, b, t) => a + (b - a) * t;

  // Everything that is not the painted shell, gathered by material
  function fittings(c, spare) {
    const L = {}, X = new THREE.Matrix4(), add = (m, g, x = 0, y = 0, z = 0, r) => { if (r) g.applyMatrix4(X.makeRotationFromEuler(new THREE.Euler(...r))); g.translate(x, y, z); (L[m] ??= []).push(g.index ? g.toNonIndexed() : g); }, lathe = (P, n = 40) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tube = (P, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), 40, r, 8);
    const w = c.wheel, r = c.rim, H = .112; // wheel turned on the y axis, outside face up
    for (const f of c.axles) for (const s of [-1, 1]) {
      const at = g => [g, f, w, s * (c.width - .125), [s * Math.PI / 2, 0, 0]], put = (m, g) => { const [a, ...b] = at(g); add(m, a, ...b); };
      put('tyre', lathe([[r - .004, -H], [r + .03, -H - .006], [w - .03, -H + .006], [w - .006, -H + .03], [w, -.05], [w, .05], [w - .006, H - .03], [w - .03, H - .006], [r + .03, H + .006], [r - .004, H]], 48)); for (const a of [-.045, 0, .045]) put('gap', new THREE.TorusGeometry(w + .0005, .003, 5, 48).rotateX(Math.PI / 2).translate(0, a, 0));
      put('alloy', lathe([[r - .03, -.09], [r - .035, .06], [r - .022, H - .012], [r - .004, H + .004], [r + .004, H - .004]], 48)); put('gap', lathe([[0, .012], [r - .03, .012]], 30)); put('disc', lathe([[.05, .030], [.150, .030], [.152, .022]], 36));
      for (let k = 0; k < c.spokes; k++) for (const q of c.spokes === 5 ? [-.13, .13] : [0]) { const g = box(r - .055, .022, c.spokes === 5 ? .030 : .046), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < 0) { p.setZ(i, p.getZ(i) * .8); p.setY(i, p.getY(i) - .012); } g.computeVertexNormals(); g.translate((r - .055) / 2 + .03, H - .030, 0); g.rotateY(k / c.spokes * Math.PI * 2 + q + .3); put('alloy', g); }
      put('alloy', lathe([[0, H - .018], [.030, H - .020], [.052, H - .030], [.060, H - .055]], 24));
      // dark inside of the wheel arch
      const arch = new THREE.CylinderGeometry(w + .055, w + .055, .30, 32, 1, true, Math.PI / 2 - .46, Math.PI + .92).rotateX(Math.PI / 2); arch.index.array.reverse(); arch.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); add('gap', arch, f, w, s * (c.width - .19));
    }
    const [cy, ch, cb] = c.core || [.53, .50, .27]; add('gap', box(c.L - .55, ch, 1.12), c.L / 2, cy, 0); add('gap', box(c.L - 2.1, .05, 1.46), c.L / 2, cb, 0);
    for (const s of [-1, 1]) {
      const [mf, my] = c.mirror, z = s * (c.width + .075), g = new THREE.SphereGeometry(1, 20, 14); g.scale(.075, .078, .118); add('paint', g, mf + .02, my + .035, z); add('mirrorglass', box(.004, .11, .175), mf + .083, my + .035, z); add('black', box(.07, .03, .16), mf + .03, my - .02, s * (c.width - .03));
      for (const [f, y] of c.handles) { const h = new THREE.CapsuleGeometry(.0125, .15, 4, 10).rotateZ(Math.PI / 2); h.scale(1, 1.15, .9); add('paint', h, f, y, s * (c.width - .002)); }
      const T = curve(c.top), [a, b, zr] = c.rails, zz = s * (zr - .03); add('rail', tube([[a, T(a) - .065, zz], [a + .12, T(a + .12) - .012, zz], [(a + b) / 2, T((a + b) / 2) + .006, zz], [b - .14, T(b - .14) - .010, zz], [b, T(b) - .06, zz]], .0145)); for (const f of [a + .1, (a + b) / 2, b - .12]) add('rail', box(.06, .06, .024), f, T(f) - .035, zz);
      add('steel', new THREE.CylinderGeometry(.028, .028, .16, 16, 1, true).rotateZ(Math.PI / 2), c.L - .13, curve(c.low)(c.L - .1) - .015, s * .50);
    }
    { const f = c.L - .62, y = curve(c.top)(f); add('black', box(.10, .03, .05), f, y, 0); add('black', new THREE.CylinderGeometry(.0025, .004, .26, 6).rotateZ(-1.0), f + .13, y + .08, 0); }
    if (spare) { const x = c.L - .045, y = .885, z = .06; add('paint', lathe([[.335, -.02], [.352, .02], [.352, .135], [.335, .172], [.29, .186], [.16, .192], [.0, .194]], 56), x, y, z, [0, 0, -Math.PI / 2]); add('gap', new THREE.TorusGeometry(.353, .004, 6, 56).rotateY(Math.PI / 2), x + .08, y, z); }
    return L;
  }

  root.Cars = {
    // the middle of each car; both noses point west
    list: [{ model: 'rav4', x: 12.85, z: 12.5 }, { model: 'outlander', x: 12.5, z: 15.8 }],
    build(U, solids) {
      const yard = new THREE.Group();
      const finish = (g, m) => { const n = g.attributes.normal, p = g.attributes.position, b = new Float32Array(p.count * 2), k = m === 'gap' ? .25 : 1; for (let i = 0; i < p.count; i++) { const d = daylight(n.getY(i), p.getY(i)) * k; b[i * 2] = d; } g.setAttribute('bk', new THREE.BufferAttribute(b, 2)); return g; };
      const join = L => { const n = L.reduce((s, g) => s + g.attributes.position.count, 0), o = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) { const D = new Float32Array(n * 3); let k = 0; for (const g of L) { D.set(g.attributes[a].array, k); k += g.attributes[a].count * 3; } o.setAttribute(a, new THREE.BufferAttribute(D, 3)); } return o; };
      const plain = { tyre: ['#17181a', .85, 0], gap: ['#050505', .95, 0], alloy: ['#b4b8bb', .28, .75], disc: ['#85888a', .35, .8], black: ['#0d0e0f', .5, 0], rail: ['#8d9194', .35, .7], steel: ['#b9bcbe', .25, .9], mirrorglass: ['#aebac0', .04, .95] }, mats = {};
      const mat = m => mats[m] ??= Look.surface('car', U, {}, { color: plain[m][0], roughness: plain[m][1], metalness: plain[m][2], side: THREE.DoubleSide });
      // soft dark patch under the car
      const k = document.createElement('canvas'); k.width = 256; k.height = 128; const x = k.getContext('2d'); x.filter = 'blur(9px)'; x.fillStyle = '#000'; x.fillRect(22, 22, 212, 84); const shade = new THREE.CanvasTexture(k);
      for (const s of root.Cars.list) {
        const rav = s.model === 'rav4', [c, art] = { rav4: [RAV4, drawRav], outlander: [OUTLANDER, drawOut] }[s.model], g = new THREE.Group(); g.name = s.model; g.position.set(s.x - c.L / 2, -.19, s.z);
        const add = (geo, m, name) => { const o = new THREE.Mesh(finish(geo, name), m); o.castShadow = o.receiveShadow = true; o.layers.enable(1); g.add(o); };
        const shell = Look.surface('car', U, artwork(c, art), { color: '#ffffff', roughness: 1, metalness: 1, alphaTest: .5, side: THREE.DoubleSide }, { key: 'shell', shell: true, light: COAT }); add(body(c), shell, 'paint');
        const L = fittings(c, rav), paint = Look.surface('car', U, {}, { color: c.paint, roughness: c.shine, metalness: c.metal, side: THREE.DoubleSide }, { key: 'coat', light: COAT }); for (const m in L) add(join(L[m]), m === 'paint' ? paint : mat(m), m);
        const u = new THREE.Mesh(new THREE.PlaneGeometry(c.L + .35, 2.15), new THREE.MeshBasicMaterial({ map: shade, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); u.rotation.x = -Math.PI / 2; u.position.set(c.L / 2, .004, 0); u.renderOrder = 1; g.add(u);
        yard.add(g); solids.push({ x0: s.x - c.L / 2, x1: s.x + c.L / 2 + (rav ? .15 : 0), z0: s.z - .92, z1: s.z + .92, y0: -.3, y1: 1.5, wall: false, group: 's' });
      }
      return yard;
    }
  };
})(self);
