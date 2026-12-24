// Surface patterns drawn on canvas at start-up. size = metres covered by one repeat [across, up].
(function (root) {
  const N = 512;
  const noise = (cells, seed) => { const g = new Float32Array(cells * cells); let s = seed * 9301 + 49297; for (let i = 0; i < g.length; i++) { s = (s * 1103515245 + 12345) >>> 0; g[i] = (s >>> 8 & 65535) / 65535; } return (u, v, cx = 1, cy = 1) => { const x = u * cells * cx, y = v * cells * cy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), h = b * b * (3 - 2 * b), mu = cx < 1 ? cells * cx : cells, mv = cy < 1 ? cells * cy : cells, G = (p, q) => g[((q % mv + mv) % mv) * cells + (p % mu + mu) % mu]; return (G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h; }; };
  const n8 = noise(8, 1), n16 = noise(16, 2), n32 = noise(32, 3), n64 = noise(64, 4), n128 = noise(128, 5), fbm = (u, v) => n8(u, v) * .4 + n16(u, v) * .25 + n32(u, v) * .18 + n64(u, v) * .1 + n128(u, v) * .07;
  const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const grain = (u, v) => n16(u, v, .25, 4) * .45 + n64(u, v, .125, 4) * .35 + n8(u, v) * .2; // streaks along u
  const edge = (f, w) => Math.min(1, Math.min(f, 1 - f) / w);
  const gold = (u, v) => { const k = .86 + n8(u, v, .5, 2) * .13 + n16(u, v, .25, 4) * .11 + n64(u, v, .125, 4) * .06 - Math.max(0, n16(u, v, .5, 2) - .74) * .4; return [228 * k, 166 * k, 118 * k]; };
  const defs = {
    wood: { size: [2.4, 1.6], f(u, v) { const r = Math.floor(v * 8), x = (u + rnd(r) ) % 1, p = Math.floor(x * 2), t = rnd(r * 3 + p), e = Math.min(edge(v * 8 % 1, .02), edge(x * 2 % 1, .003)), k = (.80 + t * .22) * (.80 + grain(u + t, v + t * .3) * .4) * (.62 + .38 * e); return [208 * k, 172 * k, 131 * k]; } },
    oak: { size: [1.6, 1.6], f(u, v) { const k = .74 + grain(u, v) * .5; return [196 * k, 156 * k, 114 * k]; } },
    // golden oak foil of the garage door and front door, matched to a photo of the house
    goldoak: { size: [2.4, 1.6], f(u, v) { return gold(u, v); } },
    goldv: { size: [1.6, 2.4], f(u, v) { return gold(v, u); } },
    pergola: { size: [1.6, 1.6], f(u, v) { const k = .68 + grain(u, v) * .6; return [146 * k, 106 * k, 76 * k]; } },
    clad: { size: [2.4, 1.12], f(u, v) { const r = Math.floor(v * 8), t = rnd(r + 20), e = Math.min(1, (v * 8 % 1) / .1), k = (.76 + t * .26) * (.72 + grain(u + t, v) * .55) * (.25 + .75 * e); return [176 * k, 130 * k, 92 * k]; } },
    tile: { size: [1.2, 1.2], f(u, v) { const a = u * 2 % 1, b = v * 2 % 1, t = rnd(Math.floor(u * 2) + 2 * Math.floor(v * 2)), g = Math.min(a, b) < .006 || Math.max(a, b) > .994, k = g ? .78 : .96 + t * .03 - fbm(u, v) * .1; return [224 * k, 221 * k, 214 * k]; } },
    terrace: { size: [1.2, 1.2], f(u, v) { const a = u * 2 % 1, b = v * 2 % 1, t = rnd(Math.floor(u * 2) + 2 * Math.floor(v * 2)), g = Math.min(a, b) < .012, k = g ? .55 : .84 + t * .08 + n128(u, v) * .12 - fbm(u, v) * .12; return [186 * k, 184 * k, 178 * k]; } },
    paving: { size: [1.6, 1.6], f(u, v) { const r = Math.floor(v * 16), x = (u * 8 + (r % 2) * .5) % 8, a = x % 1, b = v * 16 % 1, t = rnd(r * 9 + Math.floor(x)), g = a < .04 || b < .08, k = g ? .55 : .78 + t * .2 + n128(u, v) * .08; return [178 * k, 176 * k, 172 * k]; } },
    roof: { size: [1.2, 1.36], f(u, v) { const c = v * 4 % 1, w = u * 4 % 1, wave = .72 + .42 * Math.pow(Math.sin(w * Math.PI), .8), lip = c > .93 ? .42 : c > .86 ? 1.25 : 1, t = rnd(Math.floor(u * 4) + 4 * Math.floor(v * 4)), k = wave * lip * (.92 + t * .14) * (w < .04 ? .55 : 1); return [86 * k, 90 * k, 93 * k]; } },
    concrete: { size: [2.4, 2.4], f(u, v) { const k = .72 + fbm(u, v) * .42 - (n128(u, v) > .93 ? .08 : 0); return [150 * k, 150 * k, 147 * k]; } },
    gfloor: { size: [2, 2], f(u, v) { const k = .86 + fbm(u, v) * .16 + (n128(u, v) - .5) * .08; return [158 * k, 160 * k, 161 * k]; } },
    render: { size: [.9, .9], f(u, v) { const k = .955 + (n128(u, v) * .6 + n64(u, v) * .4 - .5) * .07; return [240 * k, 239 * k, 235 * k]; } },
    grass: { size: [7, 7], f(u, v) { const a = fbm(u, v), b = n128(u, v, 2, 2), k = .55 + a * .5 + b * .28; return [112 * k + a * 14, 134 * k, 74 * k]; } },
    road: { size: [4, 4], f(u, v) { const k = .72 + fbm(u, v) * .35 + n128(u, v) * .1; return [150 * k, 145 * k, 136 * k]; } },
    // detached garage: cream lap boards, brown ribbed gate, weathered brown roof sheets (ribs down the slope)
    siding: { size: [2.4, 1.2], f(u, v) { const b = v * 8 % 1, k = (b < .07 ? .6 : .95 + b * .04) - fbm(u, v) * .07; return [226 * k, 216 * k, 188 * k]; } },
    ribs: { size: [1.24, 1.24], f(u, v) { const a = u * 8 % 1, k = (a < .09 ? .42 : a < .16 ? 1.3 : .97) * (.9 + n16(u, v) * .2); return [98 * k, 66 * k, 60 * k]; } },
    sheet: { size: [2.4, 2.4], f(u, v) { const a = v * 12 % 1, k = (a < .1 ? .66 : a < .22 ? 1.16 : 1) * (.76 + fbm(u, v) * .45); return [138 * k, 100 * k, 78 * k]; } },
    // fence panel: upright wires every 5 cm, horizontal ones at the folds and between; the rest is see-through. v runs once up the panel
    mesh: { size: [.05, 1.6], px: [64, 2048], f(u, v) { const w = (d, r) => Math.max(0, Math.min(1, (r - d) / .0008 + .5)), y = v * 1.6; let a = y < 1.528 ? w(Math.abs(u - .5) * .05, .0025) : 0; for (const h of [.012, .11, .21, .46, .71, .81, 1.06, 1.31, 1.41, 1.50]) a = Math.max(a, w(Math.abs(y - h), .003)); return [255, 255, 255, 255 * a]; } },
    fabric: { size: [.5, .5], f(u, v) { const k = .86 + .1 * Math.sin(u * 6.283 * 48) * Math.sin(v * 6.283 * 48) + n64(u, v) * .1; return [255 * k, 255 * k, 255 * k]; } },
    rug: { size: [1.2, 1.2], f(u, v) { const k = .84 + .1 * Math.sin(v * 6.283 * 40) + n64(u, v) * .1; return [218 * k, 206 * k, 188 * k]; } },
    stone: { size: [2, 2], f(u, v) { const k = .84 + fbm(u, v) * .2 + n128(u, v) * .06; return [205 * k, 202 * k, 196 * k]; } }
  };
  root.makeTexture = (name, aniso) => {
    const d = defs[name]; if (!d) return null;
    if (d.px) { // raw pixels: a canvas would turn the colour of see-through pixels black
      const [w, h] = d.px, D = new Uint8Array(w * h * 4); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) D.set(d.f((k + .5) / w, (j + .5) / h), i);
      const t = new THREE.DataTexture(D, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.repeat.set(1 / d.size[0], 1 / d.size[1]); t.needsUpdate = true; return t;
    }
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), D = im.data;
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i += 4) { const p = d.f((k + .5) / N, 1 - (j + .5) / N); D[i] = p[0]; D[i + 1] = p[1]; D[i + 2] = p[2]; D[i + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.repeat.set(1 / d.size[0], 1 / d.size[1]); return t;
  };
})(self);
