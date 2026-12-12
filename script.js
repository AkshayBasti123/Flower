const cv = document.getElementById("c");
const R = new THREE.WebGLRenderer(
    {
  canvas: cv,
  antialias: true,
  alpha: false,
}
);
R.setClearColor(0x06080b, 1);
const S = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
cam.position.set(0, 0.3, 7.8);
cam.lookAt(0, -1.3, 0);
const uni = { uTime: { value: 0 }, uPx: { value: 900 } };
