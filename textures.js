// Surface patterns, drawn by the graphics card at start-up: a colour map and a relief map (surface slope, roughness, height) for each.
// size = metres covered by one repeat [across, up]; px = resolution. In the code: u = position 0..1 (v up), c = colour, h = height in metres, r = roughness factor.
(function (root) {
  const LIB = `
precision highp float; precision highp int;
in vec2 vUv; uniform vec2 uPx; layout(location=0) out vec4 o;
float hash(ivec2 p,int s){uvec3 v=uvec3(p.x,p.y,s)*uvec3(1597334677u,3812015801u,2798796415u);uint n=(v.x^v.y^v.z)*1597334677u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n&0xffffffu)/16777215.;}
float rnd(float i){return hash(ivec2(int(i),7),3);}
ivec2 wrap(ivec2 i,ivec2 m){return (i%m+m)%m;}
float vn(vec2 u,vec2 cells,int s){vec2 p=u*cells;ivec2 i=ivec2(floor(p)),m=ivec2(cells);vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(wrap(i,m),s),hash(wrap(i+ivec2(1,0),m),s),f.x),mix(hash(wrap(i+ivec2(0,1),m),s),hash(wrap(i+ivec2(1,1),m),s),f.x),f.y);}
float fb(vec2 u,vec2 cells,int s,int oct){float a=.5,t=0.,n=0.;for(int k=0;k<oct;k++){t+=a*vn(u,cells,s+k*17);n+=a;a*=.55;cells*=2.;}return t/n;}
// distance to the nearest of scattered points, and that point's own random number
vec2 cell(vec2 u,vec2 cells,int s){vec2 p=u*cells;ivec2 i=ivec2(floor(p)),m=ivec2(cells);vec2 f=fract(p);float d=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 g=ivec2(x,y),w=wrap(i+g,m);vec2 q=vec2(g)+vec2(hash(w,s),hash(w,s+1))-f;float e=dot(q,q);if(e<d){d=e;id=hash(w,s+2);}}return vec2(sqrt(d),id);}
float edge(float f,float w){return smoothstep(0.,1.,min(f,1.-f)/w);}
// wood: growth rings (x), fine fibres (y), dark pores (z). The grain runs along u; k = rings across one repeat
vec3 grain(vec2 u,float k,vec2 fine,int s){float w=vn(u,vec2(1,5),s)*.62+vn(u,vec2(3,9),s+3)*.26+vn(u,vec2(5,40),s+5)*.12;float a=fract(u.y*k+w*k*.30);float ring=smoothstep(0.,.72,a)*(1.-smoothstep(.80,1.,a));float fib=vn(u,fine,s+7)*.55+vn(u,fine*vec2(2,2),s+8)*.45;float por=smoothstep(.70,.86,vn(u,fine*vec2(1.5,1.4),s+9))*(.35+.65*ring);return vec3(ring,fib,por);}
vec3 rgb(float a,float b,float d){return vec3(a,b,d)/255.;}
`;
  const defs = {
    // herringbone parquet, boards of 12 x 60 cm at 45 degrees to the walls; the rows of points run along v. k = place in the zigzag, B = position along and across one board
    herring: { tone: [1.052, 1.107, 1.186], size: [3.39411, 4.07294], px: [2048, 2048], f: `vec2 m=u*SIZE/.12*.70710678,q=vec2(m.y+m.x,m.y-m.x);ivec2 i=ivec2(floor(q));vec2 f=fract(q);int k=(i.x-i.y+400)%10;bool lie=k<5;vec2 B=lie?vec2(float(k)+f.x,f.y):vec2(float(9-k)+f.y,f.x);ivec2 o=lie?ivec2(i.x-k,i.y):ivec2(i.x,i.y-9+k),id=ivec2((o.x+o.y+480)%48,(o.x-o.y+400)%40+(lie?0:50));
      float t=hash(id,430),t2=hash(id,431);vec3 g=grain(vec2(B.x*.025+t,B.y*.05+t2),52.,vec2(20,620),int(t*900.));float px=SIZE.x/uPx.x,j=max(.00144,px*1.25),e=1.-(1.-smoothstep(0.,j,.12*min(min(B.y,1.-B.y),min(B.x,5.-B.x))))*min(1.,.0021/j);c=mix(rgb(214.,178.,134.),rgb(176.,133.,90.),g.x*.42+(1.-g.y)*.34);c*=(.86+t*.20)*mix(vec3(1),vec3(1.03,.985,.94),t2)*(lie?1.02:.98);c*=1.-.18*g.z;c*=mix(.42,1.,e);h=e*.0011-g.z*.00010+g.x*.00006;r=.92+g.z*.5-g.y*.12+(1.-e)*.6;` },
    // OSB boards of 62.5 x 250 cm, laid in half bond, with a thin joint: six layers of flat strands lying every way, the upper ones mostly along the board
    osb: { size: [5, 2.5], px: [2048, 1024], f: `vec2 m=u*SIZE;float row=floor(u.y*4.),bx=m.x+mod(row,2.)*1.25,by=fract(u.y*4.)*.625;float px=SIZE.x/uPx.x,d=min(min(by,.625-by),min(mod(bx,2.5),2.5-mod(bx,2.5))),t=hash(ivec2(int(mod(floor(bx/2.5),2.)),int(row)),470);c=rgb(150.,112.,66.);h=0.;
      for(int l=0;l<6;l++){vec2 n=vec2(100.,50.)-float(l%3)*vec2(8.,4.),p=u*n+float(l)*.37;ivec2 i=ivec2(floor(p));vec2 f=fract(p);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 g=ivec2(x,y),w=wrap(i+g,ivec2(n));int s=480+l*7;vec2 q=(f-vec2(g)-vec2(hash(w,s),hash(w,s+1)))*(SIZE/n);float a=(hash(w,s+2)-.5)*(l<3?3.1:1.7),z=.030+hash(w,s+3)*.030,b=.006+hash(w,s+4)*.009;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float k=(1.-smoothstep(z-.004,z,abs(q.x)))*(1.-smoothstep(b-px*.7,b+px*.7,abs(q.y)));if(k>0.){float v=hash(w,s+5),fib=vn(vec2(q.y*9.+v,q.x*.8+v),vec2(60,6),s+6);vec3 e=mix(rgb(178.,134.,80.),rgb(232.,198.,140.),v*.7+fib*.3);e=mix(e,rgb(128.,86.,48.),step(.93,v)*.8);e*=.90+.10*smoothstep(0.,.0035,b-abs(q.y));c=mix(c,e,k*.94);h=mix(h,float(l)*.00012+v*.0003,k);}}}
      float j=max(.0016,px*1.1),e=1.-(1.-smoothstep(0.,j,d))*min(1.,.0024/j);c*=(.95+t*.08)*mix(.35,1.,e);h-=(1.-e)*.0015;r=1.05;` },
    oak: { tone: [1.054, 1.074, 1.104], size: [2.4, 1.2], px: [2048, 1024], f: `vec3 g=grain(u,22.,vec2(14,330),5);float b=vn(u,vec2(1,3),60);c=mix(rgb(205.,165.,121.),rgb(160.,117.,77.),g.x*.42+(1.-g.y)*.34);c*=.92+b*.14;c*=1.-.17*g.z;h=-g.z*.00012+g.x*.00006;r=.95+g.z*.4;` },
    // golden oak foil of the garage door and front door, matched to a photo of the house
    goldoak: { tone: [1.159, 1.209, 1.274], size: [2.4, 1.6], px: [2048, 1024], f: `vec3 g=grain(u,20.,vec2(12,300),11);float b=vn(u,vec2(2,6),12);c=mix(rgb(226.,164.,114.),rgb(158.,98.,60.),g.x*.42+(1.-g.y)*.30);c*=.88+b*.22;c*=1.-.18*g.z;h=-g.z*.00016+g.x*.00008;r=.95+g.z*.3;` },
    goldv: { tone: [1.159, 1.209, 1.274], size: [1.6, 2.4], px: [1024, 2048], f: `u=u.yx;vec3 g=grain(u,20.,vec2(12,300),11);float b=vn(u,vec2(2,6),12);c=mix(rgb(226.,164.,114.),rgb(158.,98.,60.),g.x*.42+(1.-g.y)*.30);c*=.88+b*.22;c*=1.-.18*g.z;h=-g.z*.00016+g.x*.00008;r=.95+g.z*.3;` },
    pergola: { tone: [1.082, 1.133, 1.188], size: [2.4, 1.2], px: [2048, 1024], f: `vec3 g=grain(u,17.,vec2(12,260),23);float b=vn(u,vec2(1,4),24);vec2 k=cell(u,vec2(3,5),25);float knot=k.y>.62?1.-smoothstep(.03,.12,k.x):0.;c=mix(rgb(158.,112.,78.),rgb(104.,68.,44.),g.x*.42+(1.-g.y)*.34+knot*.6);c*=.88+b*.24;c*=1.-.35*g.z;h=-g.z*.0003+g.x*.00015;r=1.+g.z*.2;` },
    clad: { tone: [1.159, 1.209, 1.274], size: [2.4, 1.12], px: [2048, 1024], f: `float row=floor(u.y*8.),t=rnd(row+20.),a=fract(u.y*8.),e=smoothstep(0.,.045,a)*(1.-smoothstep(.985,1.,a)*.5);vec3 g=grain(vec2(u.x+t,u.y),24.,vec2(12,300),int(row)+70);c=mix(rgb(216.,157.,109.),rgb(173.,110.,68.),g.x*.45+(1.-g.y)*.32);c*=.92+t*.13;c*=1.-.17*g.z;c*=.16+.84*e;h=e*.006-g.z*.0002;r=1.;` },
    tile: { tone: [0.94, 0.94, 0.94], size: [2.4, 2.4], px: [1024, 1024], f: `vec2 a=fract(u*4.),q=floor(u*4.);float t=rnd(q.x+4.*q.y),g=min(edge(a.x,.0045),edge(a.y,.0045)),b=fb(u+t,vec2(5),30,5),v=fb(u+t*3.,vec2(3,6),34,4);float vein=1.-smoothstep(0.,.045,abs(v-.5));c=rgb(228.,225.,218.)*(.955+t*.03-(b-.5)*.10-vein*.035);c*=mix(.70,1.,g);h=g*.0012;r=mix(2.,.9+b*.2,g);` },
    terrace: { tone: [0.985, 0.985, 0.985], size: [2.4, 2.4], px: [1024, 1024], f: `vec2 a=fract(u*4.),q=floor(u*4.);float t=rnd(q.x+4.*q.y+60.),g=min(edge(a.x,.008),edge(a.y,.008)),b=fb(u+t,vec2(6),40,6),n=vn(u,vec2(400),41),s=smoothstep(.8,.95,vn(u,vec2(230),42));c=rgb(186.,184.,178.)*(.80+t*.09+n*.10-(b-.5)*.26-s*.12);c*=mix(.5,1.,g);h=g*.004+n*.0004+b*.0008;r=.9+.2*n;` },
    paving: { tone: [1.108, 1.109, 1.113], size: [1.6, 1.6], px: [1024, 1024], f: `float row=floor(u.y*16.),x=mod(u.x*8.+mod(row,2.)*.5,8.),t=rnd(row*9.+floor(x)),b=fb(u,vec2(6),50,5),n=vn(u,vec2(320),51);float g=min(edge(fract(x),.07),edge(fract(u.y*16.),.13));c=rgb(178.,176.,172.)*(.74+t*.20+(n-.5)*.16-(b-.5)*.22);c=mix(rgb(84.,82.,74.)*(.7+.5*n),c,smoothstep(.15,.6,g));h=g*.006+n*.0007;r=.95+.15*n;` },
    concrete: { tone: [0.967, 0.967, 0.967], size: [2.4, 2.4], px: [1024, 1024], f: `float b=fb(u,vec2(3),60,7),n=vn(u,vec2(420),61);vec2 k=cell(u,vec2(34),62);float pit=k.y>.8?1.-smoothstep(.06,.15,k.x):0.;c=rgb(150.,150.,147.)*(.66+b*.60-(pit*.16)+(n-.5)*.05);h=b*.002-pit*.0012+n*.00012;r=.85+.4*b;` },
    gfloor: { tone: [0.997, 0.997, 0.997], size: [2, 2], px: [1024, 1024], f: `float b=fb(u,vec2(4),70,6),n=vn(u,vec2(300),71);c=rgb(158.,160.,161.)*(.84+b*.18+(n-.5)*.10);h=n*.0001;r=.75+b*.5;` },
    render: { tone: [1.001, 1.001, 1.001], size: [1.2, 1.2], px: [1024, 1024], f: `float n=vn(u,vec2(300),80),m=vn(u,vec2(170),81),b=fb(u,vec2(4),82,4);vec2 k=cell(u,vec2(190),83);float gr=1.-smoothstep(.15,.62,k.x);c=rgb(240.,239.,235.)*(.955+(gr-.5)*.055+(b-.5)*.04);h=gr*.0011+m*.0006+n*.0003;r=1.;` },
    plaster: { tone: [1.011, 1.011, 1.011], size: [1.6, 1.6], px: [1024, 1024], f: `float a=fb(u,vec2(90),90,3),b=fb(u,vec2(5),91,4);c=rgb(243.,241.,236.)*(.99+(b-.5)*.025);h=a*.00022+b*.0010;r=1.;` },
    grass: { tone: [1.244, 1.091, 1.302], size: [6, 6], px: [2048, 2048], f: `float a=fb(u,vec2(5),100,7),b=vn(u,vec2(330),101)*.6+vn(u,vec2(700),102)*.4,m=fb(u,vec2(14),103,4);float k=.44+a*.42+b*.44;c=mix(rgb(108.,136.,62.),rgb(142.,146.,84.),smoothstep(.48,.72,m)*.35)*k;c*=mix(vec3(1),vec3(.86,.96,.92),smoothstep(.55,.35,a));h=b*.012+a*.01;r=1.;` },
    road: { tone: [1.135, 1.135, 1.135], size: [4, 4], px: [1024, 1024], f: `float b=fb(u,vec2(3),110,6);vec2 k=cell(u,vec2(150),111);float s=1.-smoothstep(.2,.6,k.x);c=rgb(150.,145.,136.)*(.60+b*.40+s*(k.y-.35)*.30);h=s*.004+b*.01;r=1.;` },
    // detached garage: cream lap boards, brown ribbed gate, weathered brown roof sheets (ribs down the slope)
    siding: { tone: [0.935, 0.935, 0.935], size: [2.4, 1.2], px: [1024, 1024], f: `float a=fract(u.y*8.),b=fb(u,vec2(4),120,5);c=rgb(226.,216.,188.)*(mix(.55,1.,smoothstep(0.,.07,a))-(b-.5)*.09);h=(1.-a)*.008*smoothstep(0.,.05,a);r=1.;` },
    ribs: { tone: [1.07, 1.069, 1.069], size: [1.24, 1.24], px: [1024, 1024], f: `float a=fract(u.x*8.),b=fb(u,vec2(5),130,5),p=smoothstep(0.,.10,a)*(1.-smoothstep(.55,.65,a));c=rgb(98.,66.,60.)*(.84+b*.30)*(.72+.28*p);h=p*.010;r=.9+b*.3;` },
    sheet: { tone: [1.1, 1.1, 1.098], size: [2.4, 2.4], px: [1024, 1024], f: `float a=fract(u.y*12.),b=fb(u,vec2(4),140,6),p=smoothstep(0.,.10,a)*(1.-smoothstep(.22,.32,a));c=rgb(138.,100.,78.)*(.70+b*.55)*(.86+.18*p);h=p*.014;r=.85+b*.4;` },
    // fence panel: upright wires every 5 cm, horizontal ones at the folds and between; the rest is see-through. v runs once up the panel
    mesh: { size: [.05, 1.6], raw: [64, 2048], f(u, v) { const w = (d, r) => Math.max(0, Math.min(1, (r - d) / .0008 + .5)), y = v * 1.6; let a = y < 1.528 ? w(Math.abs(u - .5) * .05, .0025) : 0; for (const h of [.012, .11, .21, .46, .71, .81, 1.06, 1.31, 1.41, 1.50]) a = Math.max(a, w(Math.abs(y - h), .003)); return [255, 255, 255, 255 * a]; } },
    fabric: { tone: [1.025, 1.025, 1.025], size: [.4, .4], px: [512, 512], f: `vec2 p=u*64.;float a=sin(p.x*6.2832),b=sin(p.y*6.2832),ch=mod(floor(p.x)+floor(p.y),2.),n=vn(u,vec2(128),150),m=fb(u,vec2(6),151,4);float w=ch>.5?abs(a):abs(b);c=vec3(.84+.15*w*n+.08*(m-.5)+(n-.5)*.12);h=w*.0006+n*.0003;r=1.;` },
    rug: { tone: [1.061, 1.06, 1.058], size: [1.2, 1.2], px: [1024, 1024], f: `float q=u.y*46.,row=floor(q),a=abs(sin((u.x*90.+mod(row,2.)*.5)*3.14159)),b=sin(fract(q)*3.14159),n=vn(u,vec2(260),160),m=fb(u,vec2(5),161,4);c=rgb(222.,210.,192.)*(.72+.20*b*(.5+.5*a)+(n-.5)*.16+(m-.5)*.10);h=b*(.5+.5*a)*.004+n*.001;r=1.;` },
    stone: { tone: [0.959, 0.959, 0.958], size: [2, 2], px: [1024, 1024], f: `float b=fb(u,vec2(3),170,7),n=0.;vec2 k=cell(u,vec2(160),172);c=rgb(214.,211.,205.)*(.88+b*.18-(k.y>.72?.13:k.y<.12?-.05:0.)*(1.-smoothstep(.2,.45,k.x)));h=0.;r=.85+b*.3;` },
    trunk: { size: [.8, 1.6], px: [512, 1024], f: `float a=fb(u,vec2(16,5),180,5),b=fb(u,vec2(40,9),181,4);float k=smoothstep(.3,.7,a);c=mix(rgb(52.,42.,34.),rgb(132.,114.,94.),k)*(.7+b*.5);h=k*.012+b*.004;r=1.;` },
    steel: { tone: [0.859, 0.866, 0.867], size: [.6, .6], px: [512, 512], f: `float a=vn(u,vec2(4,256),190);c=rgb(200.,203.,204.)*(.94+a*.08);h=a*.000012;r=.8+a*.4;` },
    rooftile: { tone: [0.978, 0.978, 0.966], size: [2.1370, 2.401], px: [1024, 1024], f: `vec2 q=floor(vec2(u.x*10.,u.y*7.));float t=hash(ivec2(q),200),b=fb(u,vec2(7),201,5),n=vn(u,vec2(500),202);c=rgb(92.,92.,92.)*(.86+t*.16+(b-.5)*.30+(n-.5)*.08);h=n*.00025;r=.8+b*.4;` },
    // birch bark, one repeat around the trunk: white and peeling, and the first two metres above the ground with black furrows that thin out upwards
    birch: { size: [1, 2], px: [512, 1024], f: `float b=fb(u,vec2(4,6),310,5),p=vn(u,vec2(3,70),311),l=smoothstep(.70,.80,vn(u,vec2(11,95),312)),s=smoothstep(.76,.86,fb(u,vec2(5,14),313,3));c=mix(rgb(236.,233.,225.),rgb(196.,189.,178.),b*.9);c=mix(c,rgb(214.,190.,168.),smoothstep(.62,.9,p)*.45);c=mix(c,rgb(92.,84.,78.),l*.75);c=mix(c,rgb(46.,42.,40.),s*.85);h=-l*.0012-s*.003+p*.0006;r=1.;` },
    birchlow: { size: [1, 2], px: [1024, 2048], f: `float b=fb(u,vec2(4,6),310,5),p=vn(u,vec2(3,70),311),l=smoothstep(.70,.80,vn(u,vec2(11,95),312)),s=smoothstep(.76,.86,fb(u,vec2(5,14),313,3));c=mix(rgb(236.,233.,225.),rgb(196.,189.,178.),b*.9);c=mix(c,rgb(214.,190.,168.),smoothstep(.62,.9,p)*.45);c=mix(c,rgb(92.,84.,78.),l*.75);c=mix(c,rgb(46.,42.,40.),s*.85);h=-l*.0012-s*.003+p*.0006;r=1.;float t=u.y,w=(fb(u,vec2(7,9),320,3)-.5)*.10,q=cell(u+vec2(w,w*.5),vec2(8,14),321).x,d=q*.75+fb(u,vec2(12,20),322,4)*.55,k=mix(.34,1.14,pow(t,.72)),f=smoothstep(k-.05,k+.05,d)*(1.-smoothstep(.86,.99,t)),g=vn(u,vec2(60,40),323);c=mix(c,rgb(50.,45.,42.)*(.55+.9*g),f);c=mix(c,rgb(96.,102.,78.),(1.-smoothstep(.0,.22,t))*.25);h=mix(h,-.006-.004*g,f);` },
    // a spray of leaves, see-through between them: coordinates 0..1 cover the whole card
    leaves: { size: [1, 1], px: [512, 512], card: 1, f: `c=rgb(92.,122.,56.);a=0.;float z=-1.;for(int i=0;i<34;i++){float f=float(i),q=rnd(f+1.)*6.2832,d=sqrt(rnd(f+50.))*.37,w=q+(rnd(f+100.)-.5)*2.2,l=.085+rnd(f+150.)*.045;vec2 p=u-.5-vec2(cos(q),sin(q))*d;p=mat2(cos(w),-sin(w),sin(w),cos(w))*p;float x=p.x/l,y=abs(p.y)/(l*.46*sqrt(max(0.,1.-x*x))*(1.-.35*x)+1e-5);if(abs(x)<1.&&y<1.&&f>z){z=f;float rib=1.-smoothstep(.0,.10,y);a=1.;c=mix(rgb(70.,98.,40.),rgb(134.,160.,78.),rnd(f+200.)*.75+.25*y)*(1.+.22*rib)*(.80+.2*f/34.);h=(1.-y)*.004;}}r=1.;` }
  };
  root.TEXTURES = defs;
  root.makeTextures = (renderer, small) => {
    const aniso = Math.min(small ? 4 : 8, renderer.capabilities.getMaxAnisotropy()), made = {}, cam = new THREE.Camera(), tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const vs = 'in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position,1.);}', q = new THREE.Mesh(tri); q.frustumCulled = false;
    const finish = (t, d) => { t.wrapS = t.wrapT = d.card ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.repeat.set(1 / d.size[0], 1 / d.size[1]); return t; };
    // one program per surface: the first pass writes its colours, the second its relief. Slope is stored on a square-root scale, so that shallow relief on glossy surfaces stays smooth
    const program = d => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uPx: { value: new THREE.Vector2() }, uRelief: { value: 0 } }, vertexShader: vs, depthTest: false, depthWrite: false, blending: THREE.NoBlending, fragmentShader: LIB + `const vec2 SIZE=vec2(${d.size.map(v => v.toFixed(5))});
void tex(vec2 u,out vec3 c,out float h,out float r,out float a){c=vec3(1);h=0.;r=1.;a=1.;{${d.f}}c*=vec3(${(d.tone || [1, 1, 1]).map(v => v.toFixed(3))});}
uniform float uRelief;void main(){vec3 c;float h0,h1,h2,r,q,a,al;tex(vUv,c,h0,r,al);if(uRelief<.5){c=clamp(c,0.,1.);o=vec4(mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)),al);return;}
vec2 e=1./uPx;tex(vUv+vec2(e.x,0),c,h1,q,a);tex(vUv+vec2(0,e.y),c,h2,q,a);vec2 s=clamp(vec2(h0-h1,h0-h2)/(SIZE*e),-1.,1.);s=sign(s)*sqrt(abs(s));o=vec4(s*.5+.5,clamp(r*.5,0.,1.),1.);}` });
    const draw = (m, d, w, h, relief) => {
      const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, colorSpace: relief ? THREE.NoColorSpace : THREE.SRGBColorSpace }); finish(rt.texture, d);
      m.uniforms.uPx.value.set(w, h); m.uniforms.uRelief.value = relief; q.material = m; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(q, cam); renderer.setRenderTarget(old); return rt.texture;
    };
    // hand all programs to the driver at once, so that it can compile them side by side
    const programs = {}, all = new THREE.Scene(), first = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); for (const n in defs) if (!defs[n].raw) { const x = new THREE.Mesh(tri, programs[n] = program(defs[n])); x.frustumCulled = false; all.add(x); }
    renderer.setRenderTarget(first); renderer.compile(all, cam); renderer.setRenderTarget(null); first.dispose();
    return name => made[name] ??= (() => {
      const d = defs[name]; if (!d) return {};
      if (d.raw) { // raw pixels: a canvas would turn the colour of see-through pixels black
        const [w, h] = d.raw, D = new Uint8Array(w * h * 4); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) D.set(d.f((k + .5) / w, (j + .5) / h), i);
        const t = finish(new THREE.DataTexture(D, w, h), d); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return { map: t };
      }
      const [w, h] = d.px.map(p => small ? Math.max(512, p / 2) : p);
      const m = programs[name], out = { map: draw(m, d, w, h, 0), relief: draw(m, d, w, h, 1) }; m.dispose(); return out;
    })();
  };
})(self);
