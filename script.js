const cv = document.getElementById("c");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
R.setClearColor(0x0a2b34, 1);
const S = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
const uT = { value: 0 },
  uP = { value: 900 },
  G = -2.4;
function makeMat(al) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: uT, uPx: uP, uAlpha: { value: al } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute float size,alpha,drift,phase;attribute vec3 color;uniform float uTime,uPx,uAlpha;varying vec3 vC;varying float vA;
void main(){vec3 p=position;float tw=.8+.2*sin(uTime*1.4+phase*40.);
if(drift>0.){p+=drift*vec3(sin(uTime*.25+phase*6.28),sin(uTime*.2+phase*9.),cos(uTime*.22+phase*5.));tw=.35+.65*pow(sin(uTime*.9+phase*30.),2.);}
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.,size*uPx/-mv.z*tw);vC=color;vA=alpha*tw*uAlpha;}`,
    fragmentShader: `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(0.,1.,d);a*=a;gl_FragColor=vec4(vC,a*vA);}`,
  });
}
const mat = makeMat(1),
  matRef = makeMat(0.2);
function Cloud() {
  return {
    p: [],
    c: [],
    s: [],
    a: [],
    d: [],
    h: [],
    add(x, y, z, col, s, a, d) {
      this.p.push(x, y, z);
      this.c.push(col[0], col[1], col[2]);
      this.s.push(s);
      this.a.push(a);
      this.d.push(d || 0);
      this.h.push(Math.random());
    },
    geo() {
      const g = new THREE.BufferGeometry(),
        F = (k, n, i) =>
          g.setAttribute(
            k,
            new THREE.BufferAttribute(new Float32Array(this[n]), i),
          );
      F("position", "p", 3);
      F("color", "c", 3);
      F("size", "s", 1);
      F("alpha", "a", 1);
      F("drift", "d", 1);
      F("phase", "h", 1);
      return g;
    },
  };
}
const rnd = Math.random,
  lerp = (a, b, t) => a + (b - a) * t,
  mix = (a, b, t) => [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
  ];
let head, body;

function petal(a, th0, th1, L, W, n) {
  const N = 80,
    tab = [];
  let r = 0.04,
    y = 0;
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      th = th0 + (th1 - th0) * Math.pow(u, 1.5);
    tab.push([r, y, th]);
    r += (Math.sin(th) * L) / N;
    y += (Math.cos(th) * L) / N;
  }
  const ca = Math.cos(a),
    sa = Math.sin(a);
  for (let k = 0; k < n; k++) {
    const u = Math.pow(rnd(), 0.85),
      v = rnd() * 2 - 1,
      f = u * N,
      i = Math.min(N - 1, f | 0),
      t = f - i,
      A = tab[i],
      B = tab[i + 1];
    const r0 = lerp(A[0], B[0], t),
      y0 = lerp(A[1], B[1], t),
      th = lerp(A[2], B[2], t);
    const w = W * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * u)), 0.75),
      off = v * w,
      e = Math.abs(v);
    const lift =
      0.5 * e * e * w + 0.05 * Math.sin(u * 16 + a * 2) * Math.pow(e, 1.5) * u;
    const rr = r0 - Math.cos(th) * lift,
      yy = y0 + Math.sin(th) * lift;
    let col = mix([0.8, 0.95, 0.55], [1, 0.97, 0.78], Math.min(1, u * 3.5));
    col = mix(col, [1, 0.9, 0.5], e * e * 0.6);
    if (u < 0.35 && rnd() < 0.05) col = [1, 0.55, 0.2];
    const br = (e < 0.05 ? 1 : 0.6 + 0.4 * rnd()) * (0.85 + 0.3 * u);
    head.add(
      ca * rr - sa * off,
      yy,
      sa * rr + ca * off,
      [col[0] * br, col[1] * br, col[2] * br],
      0.03 + 0.02 * rnd(),
      0.7,
      0,
    );
  }
}
const bez = (t) => {
  const P0 = [0.5, -3.6],
    P1 = [0.45, -1.6],
    P2 = [0, 0],
    m = 1 - t;
  return [
    m * m * P0[0] + 2 * m * t * P1[0] + t * t * P2[0],
    m * m * P0[1] + 2 * m * t * P1[1] + t * t * P2[1],
  ];
};
function genLily() {
  head = Cloud();
  body = Cloud();
  for (let k = 0; k < 3; k++) {
    petal(k * 2.094 + rnd() * 0.3, 0.75, 1.9, 2, 0.36, 2000);
    petal(k * 2.094 + 1.047 + rnd() * 0.3, 0.5, 1.7, 2, 0.46, 2300);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 + 0.2,
      ca = Math.cos(a),
      sa = Math.sin(a);
    for (let j = 0; j < 40; j++) {
      const t = rnd(),
        r = 0.9 * Math.pow(t, 1.4),
        y = 0.2 + 0.75 * t * (1 - 0.3 * t);
      head.add(ca * r, y, sa * r, [0.9, 0.95, 0.65], 0.022, 0.6, 0);
    }
    const tx = ca * 0.9,
      ty = 0.2 + 0.75 * 0.7,
      tz = sa * 0.9;
    for (let j = 0; j < 70; j++) {
      const q = rnd() * 2 - 1;
      head.add(
        tx - sa * 0.1 * q + (rnd() - 0.5) * 0.05,
        ty + (rnd() - 0.5) * 0.05,
        tz + ca * 0.1 * q + (rnd() - 0.5) * 0.05,
        [1, 0.5 + 0.2 * rnd(), 0.15],
        0.035,
        0.9,
        0,
      );
    }
  }
  for (let j = 0; j < 60; j++) {
    const t = rnd();
    head.add(
      0.55 * Math.pow(t, 1.3),
      0.15 + 0.95 * t,
      0.1 * t,
      [0.8, 0.95, 0.6],
      0.022,
      0.6,
      0,
    );
  }
  for (let j = 0; j < 40; j++)
    head.add(
      0.55 + (rnd() - 0.5) * 0.12,
      1.1 + (rnd() - 0.5) * 0.1,
      0.1 + (rnd() - 0.5) * 0.12,
      [0.95, 1, 0.6],
      0.034,
      0.9,
      0,
    );
  for (let j = 0; j < 1500; j++) {
    const t = rnd(),
      [x, y] = bez(t),
      an = rnd() * 6.28,
      rad = 0.04 * (1 - 0.3 * t),
      br = 0.5 + 0.5 * rnd();
    body.add(
      x + Math.cos(an) * rad,
      y,
      Math.sin(an) * rad,
      [0.35 * br + 0.1, 0.8 * br, 0.35 * br],
      0.026,
      0.6,
      0,
    );
  }
  [
    [0.12, 0.4, 1.5],
    [0.22, 3.1, 1.3],
    [0.34, 4.8, 1.1],
  ].forEach(([t, az, L]) => {
    const [bx, by] = bez(t),
      dx = Math.cos(az) * 0.8,
      dy = 0.55,
      dz = Math.sin(az) * 0.8,
      ln = Math.hypot(dx, dy, dz),
      d = [dx / ln, dy / ln, dz / ln],
      wl = Math.hypot(d[2], d[0]);
    for (let j = 0; j < 500; j++) {
      const u = rnd(),
        v = rnd() * 2 - 1,
        w = 0.13 * Math.pow(Math.sin(Math.PI * u), 0.8) * v,
        dr = 0.5 * u * u * L,
        br = 0.55 + 0.45 * rnd();
      body.add(
        bx + d[0] * u * L - (d[2] / wl) * w,
        by + d[1] * u * L - dr + 0.04,
        d[2] * u * L + (d[0] / wl) * w,
        [0.3 * br + 0.1 * u, 0.75 * br + 0.1 * u, 0.3 * br],
        0.026,
        0.55,
        0,
      );
    }
  });
  return [head.geo(), body.geo()];
}
function glowTex(c) {
  const k = document.createElement("canvas");
  k.width = k.height = 128;
  const x = k.getContext("2d"),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${c},.6)`);
  g.addColorStop(0.4, `rgba(${c},.18)`);
  g.addColorStop(1, `rgba(${c},0)`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(k);
}
const haloTex = glowTex("255,240,170"),
  bgTex = glowTex("120,230,230");
function sprite(tex, op, sc, y) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: op,
    }),
  );
  s.position.set(0, y, 0);
  s.scale.set(sc, sc, 1);
  return s;
}
function assemble(geos, m, halo) {
  const g = new THREE.Group(),
    hg = new THREE.Group();
  hg.add(new THREE.Points(geos[0], m));
  hg.rotation.x = 0.35;
  if (halo) hg.add(sprite(haloTex, 0.6, 6, 0.7));
  g.add(hg, new THREE.Points(geos[1], m));
  g.userData.hg = hg;
  return g;
}
const root = new THREE.Group();
S.add(root);
const variants = [genLily(), genLily(), genLily()],
  flowers = [];
[
  [-3.8, 1.2, 0.6],
  [3.9, 1.3, 0.6],
  [-2.7, 0.4, 0.8],
  [2.8, 0.2, 0.85],
  [-4.8, -1.2, 0.7],
  [5, -1, 0.72],
  [-3, -2, 0.6],
  [3.1, -2.2, 0.65],
  [-3.5, -4, 0.55],
  [3.7, -4.2, 0.55],
  [0, -4.6, 0.5],
  [-5.8, 1.2, 0.75],
  [5.9, 1.4, 0.7],
].forEach(([x, z, s], i) => {
  const geos = variants[i % 3],
    sx = i % 2 ? 1 : -1,
    ry = (rnd() - 0.5) * 1.1,
    tz = 0.25 + rnd() * 0.3;
  const g = assemble(geos, mat, true);
  g.position.set(x, G + 3.6 * s, z);
  g.scale.set(s * sx, s, s);
  g.rotation.y = ry;
  const r = assemble(geos, matRef, false);
  r.position.set(x, G - 3.6 * s, z);
  r.scale.set(s * sx, -s, s);
  r.rotation.y = ry;
  g.userData.hg.rotation.z = tz;
  r.userData.hg.rotation.z = tz;
  root.add(g, r);
  flowers.push({ g, r, tz, ph: rnd() * 6 });
});
const amb = Cloud();
for (let j = 0; j < 2600; j++) {
  const br = 0.4 + 0.6 * rnd();
  amb.add(
    (rnd() - 0.5) * 20,
    G,
    rnd() * 12 - 8,
    [0.5 * br, 0.95 * br, 1 * br],
    0.02 + 0.03 * rnd(),
    0.55,
    0,
  );
}
[2, 3.5, 5.5, 7.5].forEach((rad) => {
  for (let j = 0; j < 320; j++) {
    const an = rnd() * 6.28;
    amb.add(
      Math.cos(an) * rad,
      G,
      -1.5 + Math.sin(an) * rad * 0.7,
      [0.5, 0.9, 1],
      0.025,
      0.6,
      0,
    );
  }
});
for (let r = 0; r < 6; r++) {
  const y0 = rnd() * 3 - 0.5,
    zz = -5 - r * 0.6;
  for (let j = 0; j < 420; j++) {
    const t = -11 + (22 * j) / 420;
    amb.add(
      t,
      y0 + Math.sin(t * 0.55 + r * 1.7) * 0.6 + t * 0.03,
      zz,
      r % 2 ? [1, 0.92, 0.6] : [0.7, 1, 0.95],
      0.03,
      0.8,
      0.12,
    );
  }
}
for (let j = 0; j < 300; j++)
  amb.add(
    (rnd() - 0.5) * 14,
    rnd() * 5 - 2.2,
    rnd() * 10 - 6,
    [1, 0.9, 0.55],
    0.05 + 0.05 * rnd(),
    0.8,
    0.25 + 0.5 * rnd(),
  );


const matSolid = new THREE.ShaderMaterial({
  transparent: true,
  uniforms: { uPx: uP },
  vertexShader: `attribute float size;attribute vec3 color;uniform float uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(2.,size*uPx/-mv.z);vC=color;}`,
  fragmentShader: `varying vec3 vC;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(vC,.62);}`,
});
const fig = Cloud(),
  nrm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
const LT = nrm([-0.5, 0.7, 0.6]),
  RM = nrm([0.6, 0.2, -0.6]);
const SKM = [0.82, 0.5, 0.32],
  SKF = [0.93, 0.7, 0.57],
  INK = [0.26, 0.28, 0.5],
  BRN = [0.36, 0.25, 0.34],
  BLZ = [0.84, 0.9, 1],
  PINK = [1, 0.62, 0.74],
  SHW = [1, 0.8, 0.88],
  WHT = [1, 1, 1];
function put(p, n, b, sz, gl) {
  const d = Math.max(0, n[0] * LT[0] + n[1] * LT[1] + n[2] * LT[2]),
    rm = Math.max(0, n[0] * RM[0] + n[1] * RM[1] + n[2] * RM[2]),
    k = (0.42 + 0.8 * d) * (0.9 + 0.2 * rnd()) * (gl && rnd() < 0.08 ? 1.5 : 1);
  fig.add(
    p[0],
    p[1],
    p[2],
    [
      Math.min(1, b[0] * k + 0.05 * rm),
      Math.min(1, b[1] * k + 0.22 * rm),
      Math.min(1, b[2] * k + 0.22 * rm),
    ],
    sz,
    1,
    0,
  );
}
function ell(c, r, n, b, o) {
  o = o || {};
  for (let i = 0; i < n; i++) {
    const z = 2 * rnd() - 1,
      a = rnd() * 6.283,
      q = Math.sqrt(1 - z * z),
      u = [q * Math.cos(a), z, q * Math.sin(a)],
      j = o.j || 0;
    const p = [
      c[0] + r[0] * u[0] + (rnd() - 0.5) * j,
      c[1] + r[1] * u[1] + (rnd() - 0.5) * j,
      c[2] + r[2] * u[2] + (rnd() - 0.5) * j,
    ];
    if (o.f && !o.f(p)) continue;
    put(p, nrm([u[0] / r[0], u[1] / r[1], u[2] / r[2]]), b, o.s || 0.05, o.g);
  }
}
function tube(A, B, r0, r1, n, b, o) {
  o = o || {};
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  let e1 = cross(d, [0, 0, 1]);
  if (Math.hypot(e1[0], e1[1], e1[2]) < 0.01) e1 = cross(d, [1, 0, 0]);
  e1 = nrm(e1);
  const e2 = nrm(cross(d, e1));
  for (let i = 0; i < n; i++) {
    const t = rnd(),
      r = lerp(r0, r1, t),
      a = rnd() * 6.283,
      c = Math.cos(a),
      s = Math.sin(a),
      nn = [
        c * e1[0] + s * e2[0],
        c * e1[1] + s * e2[1],
        c * e1[2] + s * e2[2],
      ];
    put(
      [
        A[0] + d[0] * t + nn[0] * r,
        A[1] + d[1] * t + nn[1] * r,
        A[2] + d[2] * t + nn[2] * r,
      ],
      nn,
      b,
      o.s || 0.05,
      o.g,
    );
  }
}
const M = 1.4;

const BLK = [0.24, 0.24, 0.3],
  HAIR = [0.12, 0.12, 0.18],
  BLZ2 = [0.9, 0.94, 1];
[-0.2, 0.2].forEach((dx) => {
  tube([M + dx, 0.14, 0.18], [M + dx, 1.2, 0], 0.14, 0.13, 1200, BLK);
  tube([M + dx, 0.13, 0.18], [M + dx, 0.13, -0.8], 0.12, 0.11, 900, BLK);
  ell([M + dx, 0.08, -0.95], [0.12, 0.07, 0.24], 250, BLK);
});
ell([M, 1.3, 0], [0.34, 0.28, 0.21], 1500, BLZ2);
ell([M, 1.95, 0], [0.44, 0.62, 0.24], 4200, BLZ2);
[-1, 1].forEach((sd) =>
  ell([M + sd * 0.42, 2.42, 0], [0.15, 0.13, 0.15], 300, BLZ2),
);
ell([M, 2.15, 0.22], [0.12, 0.38, 0.04], 700, BLK);
[-1, 1].forEach((sd) =>
  tube(
    [M + sd * 0.13, 2.52, 0.23],
    [M + sd * 0.06, 1.62, 0.255],
    0.022,
    0.022,
    260,
    BLK,
  ),
);
ell([M, 1.95, 0.27], [0.05, 0.45, 0.022], 600, PINK, { g: 1 });
ell([M, 1.6, 0.26], [0.025, 0.025, 0.02], 25, BLK, { s: 0.04 });
ell([M + 0.25, 2.25, 0.25], [0.06, 0.06, 0.05], 140, PINK);
ell([M + 0.27, 2.28, 0.27], [0.035, 0.035, 0.03], 60, WHT);
tube([M - 0.42, 2.4, 0], [M - 0.55, 1.75, 0], 0.11, 0.095, 800, BLZ2);
tube([M - 0.55, 1.75, 0], [M - 0.95, 1.45, 0.05], 0.095, 0.08, 800, BLZ2);
ell([M - 1, 1.43, 0.08], [0.08, 0.07, 0.06], 200, SKM);
tube([M + 0.42, 2.4, 0], [M + 0.27, 1.8, 0.32], 0.11, 0.095, 800, BLZ2);
tube([M + 0.27, 1.8, 0.32], [M - 0.55, 1.52, 0.62], 0.095, 0.08, 1000, BLZ2);
ell([M - 0.62, 1.5, 0.64], [0.08, 0.07, 0.06], 200, SKM);
tube([M, 2.55, 0], [M - 0.08, 2.72, 0.07], 0.095, 0.09, 300, SKM);
const HM = [M - 0.2, 2.93, 0.22];
ell(HM, [0.25, 0.32, 0.27], 3200, SKM);
const px = HM[0],
  py = HM[1],
  pz = HM[2],
  part = (p) => Math.abs(p[0] - px) > 0.022 || p[1] < py + 0.1;
ell([px, py + 0.1, pz - 0.02], [0.3, 0.3, 0.29], 5200, HAIR, {
  j: 0.08,
  g: 1,
  f: (p) =>
    p[1] > py - 0.06 && (p[2] < pz + 0.12 || p[1] > py + 0.2) && part(p),
});
[-1, 1].forEach((sd) => {
  ell([px + sd * 0.14, py + 0.3, pz + 0.02], [0.2, 0.14, 0.24], 900, HAIR, {
    j: 0.08,
    f: part,
  });
  ell([px + sd * 0.13, py + 0.18, pz + 0.2], [0.14, 0.09, 0.09], 600, HAIR, {
    j: 0.06,
    f: part,
  });
  ell([px + sd * 0.25, py - 0.02, pz], [0.08, 0.2, 0.18], 400, HAIR, {
    j: 0.04,
  });
});

const HD = [M - 0.42, 1.82, 0.3];
tube([M - 0.5, 1.68, 0.3], [M - 0.6, 1.52, 0.3], 0.07, 0.075, 300, SKF);
ell(HD, [0.22, 0.28, 0.23], 3000, SKF);
ell([HD[0], HD[1] + 0.05, HD[2] - 0.05], [0.25, 0.29, 0.26], 3500, BRN, {
  j: 0.06,
  f: (p) => p[2] < HD[2] + 0.05 || p[1] > HD[1] + 0.12,
});
ell([HD[0] - 0.2, HD[1] + 0.12, HD[2] - 0.15], [0.2, 0.2, 0.16], 800, BRN, {
  j: 0.05,
});
tube(
  [HD[0] - 0.15, HD[1] - 0.1, HD[2] - 0.1],
  [M - 0.9, 1.05, 0.1],
  0.045,
  0.03,
  350,
  BRN,
);
tube([M - 0.6, 1.52, 0.3], [M - 1.45, 0.36, 0.34], 0.26, 0.27, 2800, PINK, {
  g: 1,
  s: 0.06,
});
ell([M - 0.63, 1.45, 0.5], [0.1, 0.14, 0.05], 400, SKF);
tube([M - 1.45, 0.36, 0.34], [M - 3, 0.18, 0.5], 0.3, 0.34, 3600, PINK, {
  g: 1,
  s: 0.06,
});
ell([M - 3.1, 0.14, 0.55], [0.45, 0.1, 0.36], 900, PINK, { g: 1, s: 0.06 });
ell([M - 1.9, 0.12, 0.65], [0.9, 0.08, 0.3], 1800, PINK, { g: 1, s: 0.06 });
tube([M - 0.65, 1.45, 0.55], [M - 0.85, 0.9, 0.72], 0.07, 0.06, 500, SKF);
tube([M - 0.85, 0.9, 0.72], [M - 0.95, 0.3, 0.82], 0.06, 0.05, 450, SKF);
ell([M - 0.97, 0.2, 0.84], [0.06, 0.09, 0.05], 160, SKF);
ell([M - 0.95, 0.38, 0.82], [0.08, 0.07, 0.07], 150, PINK, { g: 1 });
ell([M - 0.92, 0.4, 0.86], [0.05, 0.05, 0.05], 100, WHT);
tube([M - 0.6, 1.55, 0.55], [M - 2, 0.2, 0.95], 0.05, 0.08, 700, SHW);
const couple = new THREE.Group(),
  cg = fig.geo();
couple.add(new THREE.Points(cg, matSolid));
couple.position.set(0, G, 0.6);
couple.scale.setScalar(0.85);
const cref = new THREE.Points(cg, matRef);
cref.position.set(0, G, 0.6);
cref.scale.set(0.85, -0.85, 0.85);
root.add(couple, cref);
const ch = sprite(haloTex, 0.4, 9, G + 1.6);
ch.position.set(0.2, G + 1.6, -0.4);
root.add(ch);
for (let j = 0; j < 600; j++) {
  const an = rnd() * 6.28,
    r = 1.8 + 0.6 * rnd();
  amb.add(
    0.2 + Math.cos(an) * r * 1.4,
    G,
    0.8 + Math.sin(an) * r * 0.5,
    [1, 0.9, 0.55],
    0.03,
    0.7,
    0,
  );
}
root.add(new THREE.Points(amb.geo(), mat));
const back = sprite(bgTex, 0.35, 34, 0.5);
back.position.z = -9;
S.add(back);

let dragY = 0,
  down = false,
  lx = 0;
cv.addEventListener("pointerdown", (e) => {
  down = true;
  lx = e.clientX;
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!down) return;
  dragY = Math.max(-1, Math.min(1, dragY + (e.clientX - lx) * 0.005));
  lx = e.clientX;
});
cv.addEventListener("pointerup", () => (down = false));
function size() {
  const dpr = Math.min(devicePixelRatio || 1, 2),
    w = innerWidth,
    h = innerHeight,
    a = w / h;
  R.setPixelRatio(dpr);
  R.setSize(w, h, false);
  cam.aspect = a;
  cam.position.set(
    0,
    1.1,
    a < 1 ? Math.min(20, 10 * Math.pow(1 / a, 0.7)) : 10,
  );
  cam.lookAt(0, 0.1, 0);
  cam.updateProjectionMatrix();
  uP.value = (h * dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));
}
addEventListener("resize", size);
size();
const clk = new THREE.Clock();
(function loop() {
  const t = clk.getElapsedTime();
  uT.value = t;
  root.rotation.y = dragY + Math.sin(t * 0.2) * 0.1;
  flowers.forEach((f) => {
    const z = f.tz + Math.sin(t * 0.6 + f.ph) * 0.035;
    f.g.userData.hg.rotation.z = z;
    f.r.userData.hg.rotation.z = z;
  });
  R.render(S, cam);
  requestAnimationFrame(loop);
})();
setTimeout(
  () =>
    document
      .querySelectorAll(".cap,.title")
      .forEach((e) => e.classList.add("on")),
  300,
);
