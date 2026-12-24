// Carries the baked light in bake.js over to a changed house.js, without a full re-bake.
//   node tools/carry-bake.js <old house.js> <old bake.js>     (writes ./bake.js)
// Vertices that did not move keep their light. New ones take it from the nearest old surface facing the same way
// (small outdoor parts on the front: from the front wall; fence mesh: from upright surfaces). Good for finishes and trim; not for moved walls or windows.
const fs = require('fs'), path = require('path'), vm = require('vm'), dir = path.join(__dirname, '..');
const run = (...files) => { const c = vm.createContext({ console }); c.self = c; for (const f of files) vm.runInContext(fs.readFileSync(f, 'utf8'), c); return c; };
const [oldHouse, oldBake] = process.argv.slice(2), kit = path.join(dir, 'build.js');
const car = path.join(dir, 'car.js'), was = run(kit, car, oldHouse, oldBake), now = run(kit, car, path.join(dir, 'house.js')), B = was.BAKE, L = Buffer.from(B.data, 'base64');
const verts = c => { const o = []; for (const [key, p] of c.House.build().K.parts) for (let i = 0; i < p.pos.length; i += 3) o.push({ key, mat: p.mat, p: p.pos.slice(i, i + 3), n: p.nor.slice(i, i + 3) }); return o; };
const id = v => v.key + '|' + v.p.map(x => x.toFixed(3)) + '|' + v.n.map(x => x.toFixed(2));
const a = verts(was), b = verts(now); if (a.length !== B.n) throw Error(`old bake has ${B.n} vertices, old house ${a.length}`);
const seen = new Map(); a.forEach((v, i) => { v.l = [L[i * 2], L[i * 2 + 1]]; const k = id(v); (seen.get(k) || seen.set(k, []).get(k)).push(v.l); });
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], sub = (p, q) => p.map((x, k) => x - q[k]);
// vertices in 0.5 m cells, so lookups only touch the neighbourhood
const C = .5, cell = (x, y, z) => x + ',' + y + ',' + z, grid = list => { const g = new Map(); for (const v of list) { const k = cell(...v.p.map(x => Math.floor(x / C))); (g.get(k) || g.set(k, []).get(k)).push(v); } return g; };
const around = (g, p, r) => { const [x, y, z] = p.map(c => Math.floor(c / C)), o = []; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const q = g.get(cell(x + i, y + j, z + k)); if (q) o.push(...q); } return o; };
// a finish that is now gone used to shade the surface right behind it: that old light is not reused
const kept = new Set(b.map(id)), gone = grid(a.filter(v => !v.key.startsWith('d') && !kept.has(id(v))));
const covered = v => !v.key.startsWith('d') && around(gone, v.p, 1).some(g => { if (dot(g.n, v.n) < .9) return false; const d = sub(g.p, v.p), h = dot(d, v.n); return h > .001 && h < .05 && Math.hypot(...d) < .2; });
const live = grid(a.filter(v => v.l[0] > 0 && !v.key.startsWith('d') && !covered(v)));
const near = (v, n) => { let best = []; for (let r = 1; r < 12 && best.length < 4; r++) best = around(live, v.p, r).filter(g => dot(g.n, n) > .9).map(g => ({ d: Math.hypot(...sub(g.p, v.p)), l: g.l })).sort((x, y) => x.d - y.d).slice(0, 4); let w = 0, s = [0, 0]; for (const { d, l } of best) { const k = 1 / (d * d + 1e-4); w += k; s[0] += l[0] * k; s[1] += l[1] * k; } return w ? s.map(x => Math.round(x / w)) : [120, 0]; };
// the car is small, curved and glossy, so patchy estimates show: it gets the average light of the old car's top, sides and underside, blended by direction
const CAR = new Set(['carp', 'cargl', 'chrome', 'alloy', 'tyre', 'grl', 'lampg', 'amber', 'tail', 'plate', 'eu']), body = a.filter(v => (v.mat === 'car' || v.mat === 'carp') && v.l[0] > 0);
const mean = [[0, 1], [1, 1], [2, 1], [0, -1], [1, -1], [2, -1]].map(([k, s]) => { const q = body.filter(v => v.n[k] * s > .8); return q.length ? [0, 1].map(c => q.reduce((t, v) => t + v.l[c], 0) / q.length) : null; });
const onCar = n => { let w = 0, s = [0, 0]; n.forEach((c, k) => { const m = mean[k + (c < 0 ? 3 : 0)]; if (m) { w += c * c; s[0] += m[0] * c * c; s[1] += m[1] * c * c; } }); return w > .05 ? s.map(x => Math.round(x / w)) : null; };
const out = Buffer.alloc(b.length * 2); let same = 0, fresh = 0;
b.forEach((v, i) => { const q = seen.get(id(v)); let l = q && (q.length > 1 ? q.shift() : q[0]); if (!l || covered(v)) { l = CAR.has(v.mat) && onCar(v.n) || near(v, v.p[2] < .001 && v.p[2] > -2 ? [0, 0, -1] : v.mat === 'mesh' ? (Math.abs(v.n[0]) > Math.abs(v.n[2]) ? [Math.sign(v.n[0]), 0, 0] : [0, 0, Math.sign(v.n[2])]) : v.n); fresh++; } else same++; out[i * 2] = l[0]; out[i * 2 + 1] = l[1]; });
fs.writeFileSync(path.join(dir, 'bake.js'), fs.readFileSync(oldBake, 'utf8').split('\n')[0] + '\nself.BAKE=' + JSON.stringify({ n: b.length, rooms: B.rooms, data: out.toString('base64') }) + ';\n');
console.log(`${b.length} vertices: ${same} kept, ${fresh} estimated`);
