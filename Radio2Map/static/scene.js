// Radio2Map hero scene: held-out Paris tile (paris/paris_00611, Figure 1) in 3D.
// Supports toggling between the true 3D city and Radio2Map sample (k = 2) with
// synchronized building height morphing and ray-traced ground power cross-fade.
import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';

const BASE = new URL('./scene/', import.meta.url);
const get = (f, kind) =>
  fetch(new URL(f, BASE)).then(r => {
    if (!r.ok) throw new Error(f);
    return r[kind]();
  });

const loadImg = f =>
  new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = new URL(f, BASE).href;
  });

// OpenMaxwell editorial palette + paper power ramp
const POW_LO = new THREE.Color('#fdebd6');
const POW_HI = new THREE.Color('#b6410f');
const H_LO = new THREE.Color('#e6edf5');
const H_HI = new THREE.Color('#1f4c8f');

export async function mount(host, ui) {
  const [hT, hO, drv, meta, imgTrue, imgOurs] = await Promise.all([
    get('h_true.u8', 'arrayBuffer'),
    get('h_ours.u8', 'arrayBuffer').catch(() => null),
    get('drives.i16', 'arrayBuffer'),
    get('meta.json', 'json'),
    loadImg('power.png'),
    loadImg('power_ours.png').catch(() => null)
  ]);

  const N = meta.cells;
  const CELL = meta.cell_m;
  const HALF = (N * CELL) / 2;
  const STEP = meta.height_step_m;
  const hTrue = new Uint8Array(hT);
  const hOurs = hO ? new Uint8Array(hO) : new Uint8Array(hTrue.length);
  const hasOurs = !!hO;

  const toX = c => c * (CELL / 2) - HALF + 0.5;
  const toZ = r => r * (CELL / 2) - HALF + 0.5;
  const [txR, txC] = meta.tx_rc;
  const TX = new THREE.Vector3(toX(txC), meta.tx_z_m, toZ(txR));

  // Renderer / Scene / Camera
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 3000);
  const INIT_POS = new THREE.Vector3(300, 285, 365);
  camera.position.copy(INIT_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 260;
  controls.maxDistance = 820;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.48;
  controls.target.set(0, 4, 0);
  renderer.domElement.addEventListener(
    'pointerdown',
    () => {
      controls.autoRotate = false;
    },
    { once: true }
  );

  scene.add(new THREE.HemisphereLight(0xfffdf8, 0xc3cfdf, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.85);
  sun.position.set(-160, 260, 120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -170,
    right: 170,
    top: 170,
    bottom: -170,
    near: 10,
    far: 700
  });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  // Ground: ray-traced power (cross-fades between True City & Radio2Map sample)
  const texTrue = new THREE.Texture(imgTrue);
  texTrue.needsUpdate = true;
  texTrue.colorSpace = THREE.NoColorSpace;
  texTrue.magFilter = THREE.LinearFilter;
  texTrue.minFilter = THREE.LinearMipmapLinearFilter;

  const texOurs = new THREE.Texture(imgOurs || imgTrue);
  texOurs.needsUpdate = true;
  texOurs.colorSpace = THREE.NoColorSpace;
  texOurs.magFilter = THREE.LinearFilter;
  texOurs.minFilter = THREE.LinearMipmapLinearFilter;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * HALF, 2 * HALF),
    new THREE.ShaderMaterial({
      uniforms: {
        uPowTrue: { value: texTrue },
        uPowOurs: { value: texOurs },
        uMix: { value: 0 },
        uR: { value: 1.5 },
        uTx: { value: new THREE.Vector2((txC + 0.5) / 256, 1 - (txR + 0.5) / 256) },
        uLo: { value: POW_LO },
        uHi: { value: POW_HI },
        uBase: { value: new THREE.Color('#f3f0e7') }
      },
      vertexShader:
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        uniform sampler2D uPowTrue, uPowOurs;
        uniform float uMix, uR;
        uniform vec2 uTx;
        uniform vec3 uLo, uHi, uBase;
        varying vec2 vUv;
        void main(){
          float p0 = texture2D(uPowTrue, vUv).r;
          float p1 = texture2D(uPowOurs, vUv).r;
          float p = mix(p0, p1, uMix);
          vec3 c = mix(uLo, uHi, pow(p, 1.15));
          float d = distance(vUv, uTx);
          float m = 1. - smoothstep(uR - 0.06, uR, d);
          float front = exp(-pow((d - uR) * 38., 2.)) * step(0.001, uR) * (1. - step(1.45, uR));
          vec3 col = mix(uBase, c, m) + front * vec3(0.18, 0.48, 0.85) * 0.45;
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const shadowCatch = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * HALF, 2 * HALF),
    new THREE.ShadowMaterial({ opacity: 0.17 })
  );
  shadowCatch.rotation.x = -Math.PI / 2;
  shadowCatch.position.y = 0.05;
  shadowCatch.receiveShadow = true;
  scene.add(shadowCatch);

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * HALF, 0.01, 2 * HALF)),
    new THREE.LineBasicMaterial({ color: 0x16325c, transparent: true, opacity: 0.35 })
  );
  frame.position.y = 0.1;
  scene.add(frame);

  // Buildings: union of cells built in true city or Radio2Map sample
  const cells = [];
  for (let i = 0; i < N * N; i++) {
    if (hTrue[i] || hOurs[i]) cells.push(i);
  }
  const geo = new THREE.BoxGeometry(CELL, 1, CELL);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.0 });
  const city = new THREE.InstancedMesh(geo, mat, cells.length);
  city.castShadow = true;
  city.receiveShadow = false;
  scene.add(city);

  const cur = new Float32Array(cells.length);
  const from = new Float32Array(cells.length);
  const to = new Float32Array(cells.length);
  cells.forEach((i, j) => {
    to[j] = hTrue[i] * STEP;
  });
  cur.set(to);

  const M = new THREE.Matrix4();
  const col = new THREE.Color();
  function writeCity() {
    for (let j = 0; j < cells.length; j++) {
      const i = cells[j];
      const r = (i / N) | 0;
      const c = i % N;
      const h = Math.max(0.0001, cur[j]);
      M.makeScale(1, h, 1);
      M.setPosition(c * CELL - HALF + CELL / 2, 0, r * CELL - HALF + CELL / 2);
      city.setMatrixAt(j, M);
      col.copy(H_LO).lerp(H_HI, Math.min(1, cur[j] / 38));
      city.setColorAt(j, col);
    }
    city.instanceMatrix.needsUpdate = true;
    if (city.instanceColor) city.instanceColor.needsUpdate = true;
  }
  writeCity();

  // Drives: 4 given routes colored by measured power
  const D = new Int16Array(drv);
  const nP = D.length / 4;
  const byDrive = [[], [], [], []];
  for (let k = 0; k < nP; k++) {
    byDrive[D[4 * k]].push([D[4 * k + 1], D[4 * k + 2], D[4 * k + 3]]);
  }
  const ordered = [];
  byDrive.forEach(pts => {
    if (!pts.length) return;
    const cr = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cc = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    let k0 = 0;
    let best = -1;
    pts.forEach((p, k) => {
      const d = (p[0] - cr) ** 2 + (p[1] - cc) ** 2;
      if (d > best) {
        best = d;
        k0 = k;
      }
    });
    const left = pts.slice();
    let p = left.splice(k0, 1)[0];
    ordered.push(p);
    while (left.length) {
      let bi = 0;
      let bd = 1e9;
      left.forEach((q, k) => {
        const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        if (d < bd) {
          bd = d;
          bi = k;
        }
      });
      p = left.splice(bi, 1)[0];
      ordered.push(p);
    }
  });

  const pPos = new Float32Array(ordered.length * 3);
  const pCol = new Float32Array(ordered.length * 3);
  ordered.forEach(([r, c, v], k) => {
    pPos.set([toX(c), 2.3, toZ(r)], 3 * k);
    col.copy(POW_LO).lerp(POW_HI, Math.pow(v / 255, 1.15));
    pCol.set([col.r, col.g, col.b], 3 * k);
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));

  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  const g2 = dot.getContext('2d');
  const grd = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.55, 'rgba(255,255,255,1)');
  grd.addColorStop(0.7, 'rgba(255,255,255,.35)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = grd;
  g2.fillRect(0, 0, 64, 64);

  const drives = new THREE.Points(
    pg,
    new THREE.PointsMaterial({
      size: 7.5,
      vertexColors: true,
      map: new THREE.CanvasTexture(dot),
      transparent: true,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  const halo = new THREE.Points(
    pg,
    new THREE.PointsMaterial({
      size: 11,
      color: 0x16325c,
      map: drives.material.map,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  halo.renderOrder = 1;
  drives.renderOrder = 2;
  scene.add(halo);
  scene.add(drives);

  // Transmitter mast + OpenMaxwell electric-blue beacon & wave rings
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, TX.y, 8),
    new THREE.MeshStandardMaterial({ color: 0x16325c })
  );
  mast.position.set(TX.x, TX.y / 2, TX.z);
  scene.add(mast);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x2f7bd8 })
  );
  beacon.position.copy(TX);
  scene.add(beacon);

  const rings = [0, 1, 2].map(k => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1, 96),
      new THREE.MeshBasicMaterial({
        color: 0x2f7bd8,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(TX.x, TX.y, TX.z);
    m.userData.phase = k / 3;
    scene.add(m);
    return m;
  });

  const ease = t => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3));
  let t0 = null;
  let running = true;
  let visible = true;
  let morph = null;
  let mixFrom = 0;
  let mixTo = 0;

  function setMode(mode) {
    if (!hasOurs && mode === 'ours') return;
    from.set(cur);
    mixFrom = ground.material.uniforms.uMix.value;
    mixTo = mode === 'ours' ? 1 : 0;
    cells.forEach((i, j) => {
      to[j] = (mode === 'ours' ? hOurs[i] : hTrue[i]) * STEP;
    });
    morph = { t: null };
  }

  function resetCamera() {
    camera.position.copy(INIT_POS);
    controls.target.set(0, 4, 0);
    controls.autoRotate = true;
    controls.update();
  }

  if (ui) ui({ setMode, resetCamera, hasOurs });

  function resize() {
    const w = host.clientWidth || 500;
    const h = host.clientHeight || 500;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
  }).observe(host);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
  });

  // Software renderer guard: restore clean poster if frame times exceed 85ms
  const dts = [];
  let last = null;
  let dead = false;
  function giveUp() {
    dead = true;
    host.classList.remove('live');
    controls.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    const ctrl = document.getElementById('scene-controls');
    if (ctrl) ctrl.hidden = true;
  }

  function frameLoop(now) {
    if (dead) return;
    requestAnimationFrame(frameLoop);
    if (!running || !visible) {
      last = null;
      return;
    }
    if (last !== null && dts.length < 7) {
      dts.push(now - last);
      if (dts.length === 7) {
        const med = dts.slice(1).sort((a, b) => a - b)[3];
        if (med > 85) return giveUp();
      }
    }
    last = now;
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000;

    if (morph) {
      if (morph.t === null) morph.t = now;
      const k = ease((now - morph.t) / 900);
      for (let j = 0; j < cells.length; j++) {
        cur[j] = from[j] + (to[j] - from[j]) * k;
      }
      ground.material.uniforms.uMix.value = mixFrom + (mixTo - mixFrom) * k;
      writeCity();
      if (k >= 1) morph = null;
    }

    rings.forEach(m => {
      const p = (t * 0.4 + m.userData.phase) % 1;
      const s = 4 + p * 118;
      m.scale.set(s, s, s);
      m.material.opacity = 0.42 * (1 - p);
    });
    beacon.scale.setScalar(1 + 0.16 * Math.sin(t * 3.8));
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frameLoop);
  return { setMode, resetCamera, hasOurs };
}
