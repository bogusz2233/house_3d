// The person you walk as: 1.76 m tall, built from smooth tapered shapes, with a walk that follows the ground and bends the knees where the ceiling is low.
(function (root) {
  const V3 = THREE.Vector3, TALL = 1.76, HIP = .915, THIGH = .425, SHIN = .415, ANKLE = .085;
  // a closed tube through rings [height, half width, half depth, shift in x, shift in z]; k > 2 makes the cross-section squarer
  function loft(rows, k = 2, n = 26, sub = 4) {
    const R = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), g = i => rows[Math.min(rows.length - 1, Math.max(0, i))];
    for (let i = 0; i < rows.length - 1; i++) for (let s = 0; s < sub; s++) R.push([0, 1, 2, 3, 4].map(c => cr(g(i - 1)[c] || 0, g(i)[c] || 0, g(i + 1)[c] || 0, g(i + 2)[c] || 0, s / sub))); R.push([0, 1, 2, 3, 4].map(c => g(rows.length - 1)[c] || 0));
    if (R[0][0] > R[R.length - 1][0]) R.reverse(); const P = [], U = [], I = []; for (const [y, a, b, x, z] of R) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = Math.pow(Math.pow(Math.abs(c), k) + Math.pow(Math.abs(s), k), -1 / k); P.push(x + Math.max(a, .0005) * c * q, y, z + Math.max(b, .0005) * s * q); U.push(i / n * 1.2, y * 1.6); }
    const m = R.length; for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
    for (const [j, f] of [[0, 1], [m - 1, -1]]) { const c = P.length / 3; P.push(R[j][3], R[j][0], R[j][4]); U.push(0, 0); for (let i = 0; i < n; i++) f > 0 ? I.push(c, j * n + i, j * n + (i + 1) % n) : I.push(c, j * n + (i + 1) % n, j * n + i); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); G.setIndex(I); G.computeVertexNormals(); return G;
  }
  const ball = (x, y, z, a, b, c, n = 18) => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)); g.scale(a, b, c); g.translate(x, y, z); return g; };

  root.Person = {
    TALL,
    build(U, texture) {
      const uMe = { value: new THREE.Vector2(.3, .5) }, lamp = { value: new THREE.Color() }, V = { ...U, uLamp: lamp }, extra = { key: 'person', uniforms: { uMe }, vertexHead: 'uniform vec2 uMe;\n', vertex: 'bq*=uMe;' }, cloth = texture('fabric');
      const M = (tex, color, roughness) => Look.surface('fabric', V, tex, { color, roughness }, extra), knit = M(cloth, '#6f8278', .96), denim = M(cloth, '#33415a', .9), skin = M({}, '#d9a585', .55), hair = M({}, '#3a2a20', .6), shoe = M({}, '#e4e2dc', .55), sole = M({}, '#b9b6ae', .8), dark = M({}, '#1c1815', .3), lip = M({}, '#b06f62', .55);
      const all = new THREE.Group(), body = new THREE.Group(), meshes = []; all.add(body);
      const put = (to, g, m) => { const n = g.attributes.normal, b = new Float32Array(n.count * 2); for (let i = 0; i < n.count; i++) { const y = n.getY(i); b[i * 2] = .82 + .18 * y; b[i * 2 + 1] = .84 + .16 * y; } g.setAttribute('bk', new THREE.BufferAttribute(b, 2)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; meshes.push(o); to.add(o); return o; };
      const joint = (to, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
      // x = right, y = up, facing -z. Trunk measured from the hips
      const trunk = joint(body, 0, HIP, 0), h = y => y - HIP;
      put(trunk, loft([[h(.80), .075, .075], [h(.835), .135, .105], [h(.88), .165, .120, 0, .006], [h(.94), .168, .118, 0, .006], [h(1.0), .155, .105]], 2.3), denim);
      put(trunk, loft([[h(.905), .172, .122, 0, .004], [h(.93), .176, .126, 0, .004], [h(1.0), .168, .118], [h(1.09), .158, .112], [h(1.2), .168, .120, 0, -.004], [h(1.31), .186, .124, 0, -.004], [h(1.385), .194, .108, 0, .004], [h(1.435), .152, .086, 0, .010], [h(1.465), .088, .068, 0, .012], [h(1.492), .064, .062, 0, .008]], 2.5), knit);
      put(trunk, loft([[h(1.43), .056, .056, 0, .012], [h(1.49), .052, .054, 0, .006], [h(1.56), .053, .058, 0, 0]]), skin);
      const head = joint(trunk, 0, h(1.52), 0), e = y => y - 1.52;
      put(head, loft([[e(1.522), .018, .018, 0, -.050], [e(1.530), .036, .040, 0, -.040], [e(1.550), .052, .066, 0, -.022], [e(1.585), .063, .083, 0, -.010], [e(1.625), .070, .092, 0, -.002], [e(1.665), .073, .096, 0, 0], [e(1.700), .070, .092, 0, .002], [e(1.728), .056, .074, 0, .004], [e(1.745), .032, .044, 0, .004], [e(1.750), .004, .006, 0, .004]], 2.15), skin);
      put(head, ball(0, e(1.620), -.096, .0115, .020, .016), skin); put(head, ball(0, e(1.609), -.103, .0135, .0095, .012), skin); // nose
      for (const s of [-1, 1]) { put(head, ball(s * .0725, e(1.628), .006, .010, .030, .019), skin); put(head, ball(s * .029, e(1.643), -.0835, .0125, .0075, .008), shoe); put(head, ball(s * .029, e(1.643), -.0885, .0058, .0062, .0045), dark); put(head, ball(s * .030, e(1.661), -.0885, .017, .0035, .006), hair); }
      put(head, ball(0, e(1.577), -.0865, .021, .0050, .007), lip);
      { const g = new THREE.SphereGeometry(1, 34, 20, 0, Math.PI * 2, 0, Math.PI * .56), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + .02 * Math.sin(x * 9 + z * 5) + .015 * Math.sin(z * 14 + y * 6); p.setXYZ(i, x * .0835 * w, y * .080 * w, z * .108 * w); } g.rotateX(.50); g.translate(0, e(1.682), .010); g.computeVertexNormals(); put(head, g, hair); put(head, loft([[e(1.560), .030, .020, 0, .062], [e(1.575), .052, .036, 0, .054], [e(1.61), .068, .054, 0, .044], [e(1.645), .0775, .066, 0, .036], [e(1.69), .080, .072, 0, .032]]), hair); }
      const arm = s => { const up = joint(trunk, s * .188, h(1.40), .004), fore = joint(up, 0, -.285, 0), hand = joint(fore, 0, -.255, 0);
        put(up, loft([[.034, .016, .024, -s * .040], [.022, .040, .046, -s * .024], [-.02, .056, .058, -s * .006], [-.10, .052, .055], [-.20, .046, .049], [-.30, .043, .045]]), knit); put(fore, loft([[.025, .034, .036], [0, .044, .046], [-.09, .042, .044], [-.19, .034, .036], [-.250, .032, .035], [-.262, .030, .033]]), knit);
        put(hand, loft([[.02, .021, .026], [-.02, .021, .034], [-.06, .019, .042], [-.10, .017, .040], [-.145, .013, .032], [-.170, .007, .020]]), skin); const t = loft([[0, .012, .012], [-.035, .011, .012], [-.065, .007, .008]], 2, 12); t.rotateX(-.55); t.translate(0, -.03, -.034); put(hand, t, skin); return { up, fore, hand }; };
      const leg = s => { const up = joint(body, s * .088, HIP, 0), low = joint(up, 0, -THIGH, 0), foot = joint(low, 0, -SHIN, 0);
        put(up, loft([[.03, .072, .085], [-.03, .086, .098], [-.12, .083, .094], [-.24, .070, .079], [-.36, .060, .068], [-.44, .056, .064]]), denim); put(low, loft([[.03, .050, .056], [-.02, .056, .064], [-.11, .056, .066, 0, .006], [-.24, .050, .056, 0, .004], [-.35, .052, .058], [-.395, .054, .062]]), denim);
        const f = loft([[-.115, .020, .020], [-.105, .036, .032, 0, .006], [-.06, .041, .040, 0, .004], [0, .041, .043, 0, 0], [.06, .044, .036, 0, -.008], [.12, .045, .028, 0, -.016], [.155, .036, .021, 0, -.021], [.172, .015, .012, 0, -.026]], 2.6); f.rotateX(-Math.PI / 2); f.translate(0, -.042, -.045); put(foot, f, shoe); put(foot, loft([[-.02, .036, .042], [.035, .040, .047]]), shoe);
        const b = loft([[-.118, .024, .011], [-.10, .040, .012], [0, .043, .012], [.11, .048, .012], [.16, .036, .012], [.176, .014, .011]], 3); b.rotateX(-Math.PI / 2); b.translate(0, -ANKLE + .012, -.045); put(foot, b, sole); return { up, low, foot, s }; };
      const arms = [arm(-1), arm(1)], legs = [leg(-1), leg(1)]; let phase = 0, go = 0, facing = null, low = 0;
      const me = { all, meshes, uMe, lamp, height: TALL,
        /* moved: metres since the last picture; heading: way it faces, in radians, or null; room: height above the floor; ground(dx, dz): floor height there, compared with here. Returns true while still changing */
        pose(dt, moved, heading, room, ground) {
          const speed = dt > 0 ? moved / dt : 0, want = speed > .12 ? Math.min(1, speed / 1.3) : 0, was = go; go += (want - go) * Math.min(1, dt * 9); if (!want && go < .015) go = 0; phase += moved / 1.42 * Math.PI * 2 * (speed > 2.6 ? .8 : 1);
          if (facing === null) facing = heading ?? 0; let turn = 0; if (heading !== null) { turn = Math.atan2(Math.sin(heading - facing), Math.cos(heading - facing)); facing += turn * Math.min(1, dt * 10); }
          const need = Math.min(.62, Math.max(0, TALL + .05 - room)), d = need - low; low += d * Math.min(1, dt * 8); if (Math.abs(d) < .003) low = need;
          all.rotation.y = -facing; const lean = low * 1.05 + go * .05, drop = low * .52 + go * .018 + .012, bob = go * .014 * Math.cos(phase * 2); body.position.y = -drop + bob;
          trunk.position.y = HIP; trunk.rotation.set(-lean, go * .07 * Math.sin(phase), 0); head.rotation.set(lean * .75, -go * .05 * Math.sin(phase), 0);
          const c = Math.cos(facing), s = Math.sin(facing);
          legs.forEach((l, i) => {
            const p = phase + i * Math.PI, fwd = go * .33 * Math.sin(p), lift = go * .10 * Math.max(0, Math.cos(p)) ** 1.5, x = l.s * .088, gx = x * c + fwd * s, gz = x * s - fwd * c, g = Math.max(-.22, Math.min(.22, ground ? ground(gx, gz) : 0));
            const ty = g + ANKLE + lift - (HIP - drop + bob), tz = -fwd + low * .06, r = Math.min(THIGH + SHIN - .002, Math.hypot(ty, tz)), a = Math.atan2(-tz, -ty), k = Math.acos(Math.min(1, Math.max(-1, (THIGH * THIGH + r * r - SHIN * SHIN) / (2 * THIGH * r)))), n = Math.acos(Math.min(1, Math.max(-1, (THIGH * THIGH + SHIN * SHIN - r * r) / (2 * THIGH * SHIN))));
            l.up.rotation.x = a + k; l.low.rotation.x = -(Math.PI - n); l.foot.rotation.x = -(l.up.rotation.x + l.low.rotation.x) + go * (.30 * Math.max(0, Math.sin(p)) - .45 * Math.max(0, -Math.sin(p)));
          });
          arms.forEach((a, i) => { const w = go * .42 * Math.sin(phase + (1 - i) * Math.PI); a.up.rotation.set(w + lean * .8, 0, (i ? 1 : -1) * .07); a.fore.rotation.x = .16 + go * .22 + Math.max(0, w) * .5; });
          return go > 0 || was !== go || Math.abs(turn) > .02 || Math.abs(need - low) > .002;
        },
        face(a) { facing = a; } };
      me.pose(0, 0, 0, 3); return me;
    }
  };
})(self);
