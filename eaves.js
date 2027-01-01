// Downlights recessed in the sloping soffit boards: five under each long eave, 3 m apart, and four along each gable, 2.4 m apart and clear of the ridge.
// They follow the Lights button like every other lamp. Their light is worked out in the shader of each surface (Look.surface), because the baked light does not know them.
(function (root) {
  const OUT = .27, W = 13.99, D = 9.55, RZ = 4.775, A = 40 * Math.PI / 180, S = Math.sin(A), C = Math.cos(A), T = Math.tan(A); // OUT: distance from the wall
  const soffit = z => 8.34 - T * Math.abs(z - RZ) - .335 / C + Raise.H, Y = soffit(-OUT); // the underside of the soffit
  const EAVE = { x0: 1, step: 3, n: 5 }, GABLE = { z0: RZ - 3.6, step: 2.4, n: 4 }, f = v => v.toFixed(4);
  const spots = [];
  for (let i = 0; i < EAVE.n; i++) for (const z of [-OUT, D + OUT]) spots.push([EAVE.x0 + i * EAVE.step, z]);
  for (let i = 0; i < GABLE.n; i++) for (const x of [-OUT, W + OUT]) spots.push([x, GABLE.z0 + i * GABLE.step]);
  root.Eaves = {
    spots,
    // q: the point seen from either side alike, its depth behind the face of the wall in z (eaves) or x (gables). Light enters the porch, the gate and the window openings only below their lintels
    shader: `uniform vec3 uEave;
float spot(vec3 l,vec3 n){float d=dot(l,l);l*=inversesqrt(d);return max(dot(n,l),0.)*smoothstep(.70,.95,l.y)/(d+.05);}
vec3 eaves(vec3 p,vec3 n){if(uEave.r<=0.||uLift>.5)return vec3(0);float e=0.;
  {bool back=p.z>${f(RZ)};vec3 q=p,m=n;if(back){q.z=${f(D)}-p.z;m.z=-n.z;}bool lit=q.z>-7.&&q.z<1.05&&p.y<${f(Y)};
  if(lit&&q.z>.03){float y=mix(${f(Y)},q.y,${f(OUT)}/(q.z+${f(OUT)}));if(y>2.42||(q.z>.26&&(back||q.x<5.18||q.x>9.)))lit=false;}
  if(lit)for(int i=0;i<${EAVE.n};i++)e+=spot(vec3(${f(EAVE.x0)}+float(i)*${f(EAVE.step)},${f(Y)},-${f(OUT)})-q,m);}
  {bool east=p.x>7.;vec3 q=p,m=n;if(east){q.x=${f(W)}-p.x;m.x=-n.x;}
  if(q.x>-7.&&q.x<.26)for(int i=0;i<${GABLE.n};i++){float z=${f(GABLE.z0)}+float(i)*${f(GABLE.step)};vec3 l=vec3(-${f(OUT)},${f(8.34 - .335 / C + Raise.H)}-${f(T)}*abs(z-${f(RZ)}),z);
    if(q.x>.03&&mix(l.y,q.y,${f(OUT)}/(q.x+${f(OUT)}))>(q.y<3.1?2.42:5.2))continue;
    if(!east&&q.y<3.1){vec3 c=mix(l,q,(l.y-3.16)/(l.y-q.y));if(c.x>-1.52&&c.z>1.96&&c.z<7.59)continue;} // the balcony keeps the light off the wall and the ground below it
    e+=spot(l-q,m);}}
  return e*uEave;}\n`,
    build() {
      const out = [];
      for (const [mat, r0, r1, drop] of [['lamp', 0, .042, .004], ['frame', .040, .058, .007]]) {
        const p = { mat, group: 'r', pos: [], nor: [], uv: [], idx: [] }, M = 20; out.push(p);
        for (const [x, z] of spots) {
          const s = z < RZ ? -1 : 1, n = [0, -C, -s * S], t = [0, -S, s * C], c = [x, soffit(z) + n[1] * drop, z + n[2] * drop], st = p.pos.length / 3; // t runs down the slope
          for (let k = 0; k <= M; k++) { const a = k / M * Math.PI * 2; for (const r of [r0, r1]) { p.pos.push(c[0] + Math.cos(a) * r, c[1] + t[1] * Math.sin(a) * r, c[2] + t[2] * Math.sin(a) * r); p.nor.push(...n); p.uv.push(k / M, r); } }
          for (let k = 0; k < M; k++) { const a = st + k * 2; s < 0 ? p.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : p.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        }
      }
      return out;
    }
  };
})(self);
