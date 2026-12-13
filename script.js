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