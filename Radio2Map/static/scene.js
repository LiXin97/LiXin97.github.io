// Radio2Map hero scene: the held-out Paris tile of Figure 1 in 3D.
// Data (static/scene/): true building heights, the ray-traced power of the true city,
// the four given drives and the transmitter.
import * as THREE from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';

const BASE = new URL('./scene/', import.meta.url);
const get = (f, kind) => fetch(new URL(f, BASE)).then(r => { if (!r.ok) throw new Error(f); return r[kind](); });

// paper colours: power ramp light -> dark orange; heights slate
const POW_LO = new THREE.Color('#fdebd6'), POW_HI = new THREE.Color('#b6410f');
const H_LO = new THREE.Color('#f3f6f9'), H_HI = new THREE.Color('#8aa0b8');

export async function mount(host, ui) {
  const withSample = !!ui;                      // the sample toggle is off on the page; its data is not published
  const [hT, hO, drv, meta, img] = await Promise.all([
    get('h_true.u8', 'arrayBuffer'), withSample ? get('h_ours.u8', 'arrayBuffer') : Promise.resolve(null), get('drives.i16', 'arrayBuffer'),
    get('meta.json', 'json'),
    new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = new URL('power.png', BASE).href; })
  ]);
  const N = meta.cells, CELL = meta.cell_m, HALF = N * CELL / 2, STEP = meta.height_step_m;
  const hTrue = new Uint8Array(hT), hOurs = hO ? new Uint8Array(hO) : new Uint8Array(hTrue.length);
  const toX = c => c * (CELL / 2) - HALF + 0.5, toZ = r => r * (CELL / 2) - HALF + 0.5;   // pixel (1 m) -> world
  const [txR, txC] = meta.tx_rc, TX = new THREE.Vector3(toX(txC), meta.tx_z_m, toZ(txR));

  // renderer / scene / camera
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 3000);
  camera.position.set(300, 285, 365);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.enableZoom = false;
  controls.minDistance = 260; controls.maxDistance = 820; controls.maxPolarAngle = Math.PI * 0.46;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.55; controls.target.set(0, 4, 0);
  renderer.domElement.addEventListener('pointerdown', () => { controls.autoRotate = false; }, { once: true });

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9d4df, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-160, 260, 120); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 10, far: 700 });
  sun.shadow.bias = -0.0004; scene.add(sun);

  // ground: ray-traced power of the true city, revealed outward from the transmitter
  const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.colorSpace = THREE.NoColorSpace;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF), new THREE.ShaderMaterial({
    uniforms: { uPow: { value: tex }, uR: { value: 0 }, uTx: { value: new THREE.Vector2((txC + 0.5) / 256, 1 - (txR + 0.5) / 256) },
      uLo: { value: POW_LO }, uHi: { value: POW_HI }, uBase: { value: new THREE.Color('#f1f4f8') }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uPow; uniform float uR, uT; uniform vec2 uTx; uniform vec3 uLo, uHi, uBase; varying vec2 vUv;
      void main(){
        float p = texture2D(uPow, vUv).r;
        vec3 c = mix(uLo, uHi, pow(p, 1.15));
        float d = distance(vUv, uTx);
        float m = 1. - smoothstep(uR - 0.06, uR, d);
        float front = exp(-pow((d - uR) * 38., 2.)) * step(0.001, uR) * (1. - step(1.45, uR));
        vec3 col = mix(uBase, c, m) + front * vec3(0.95, 0.55, 0.25) * 0.55;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`
  }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // shadow catcher on top of the shader ground
  const shadowCatch = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF), new THREE.ShadowMaterial({ opacity: 0.16 }));
  shadowCatch.rotation.x = -Math.PI / 2; shadowCatch.position.y = 0.05; shadowCatch.receiveShadow = true; scene.add(shadowCatch);
  // tile frame
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2 * HALF, 0.01, 2 * HALF)),
    new THREE.LineBasicMaterial({ color: 0x9fb0c2, transparent: true, opacity: 0.8 }));
  frame.position.y = 0.1; scene.add(frame);

  // buildings: one box per 2 m cell that is built in the true city or in the sample
  const cells = [];
  for (let i = 0; i < N * N; i++) if (hTrue[i] || hOurs[i]) cells.push(i);
  const geo = new THREE.BoxGeometry(CELL, 1, CELL); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.0 });
  const city = new THREE.InstancedMesh(geo, mat, cells.length);
  city.castShadow = true; city.receiveShadow = false; scene.add(city);
  const cur = new Float32Array(cells.length), from = new Float32Array(cells.length), to = new Float32Array(cells.length);
  const delay = new Float32Array(cells.length);
  cells.forEach((i, j) => {
    const r = (i / N) | 0, c = i % N;
    to[j] = hTrue[i] * STEP;
    const x = c * CELL - HALF + CELL / 2, z = r * CELL - HALF + CELL / 2;
    delay[j] = Math.hypot(x - TX.x, z - TX.z) / (2 * HALF) * 1.3 + Math.random() * 0.15;
  });
  const M = new THREE.Matrix4(), col = new THREE.Color();
  function writeCity(scaleIn) {
    for (let j = 0; j < cells.length; j++) {
      const i = cells[j], r = (i / N) | 0, c = i % N;
      const h = Math.max(0.0001, cur[j] * (scaleIn ? scaleIn[j] : 1));
      M.makeScale(1, h, 1); M.setPosition(c * CELL - HALF + CELL / 2, 0, r * CELL - HALF + CELL / 2);
      city.setMatrixAt(j, M);
      col.copy(H_LO).lerp(H_HI, Math.min(1, cur[j] / 40)); city.setColorAt(j, col);
    }
    city.instanceMatrix.needsUpdate = true; if (city.instanceColor) city.instanceColor.needsUpdate = true;
  }
  cur.set(to);

  // drives: the measured points, coloured by power, drawn in order along each drive
  const D = new Int16Array(drv), nP = D.length / 4;
  const byDrive = [[], [], [], []];
  for (let k = 0; k < nP; k++) byDrive[D[4 * k]].push([D[4 * k + 1], D[4 * k + 2], D[4 * k + 3]]);
  const ordered = [];
  byDrive.forEach(pts => {                      // nearest-neighbour chain from the point farthest from the centroid
    if (!pts.length) return;
    const cr = pts.reduce((a, p) => a + p[0], 0) / pts.length, cc = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    let k0 = 0, best = -1; pts.forEach((p, k) => { const d = (p[0] - cr) ** 2 + (p[1] - cc) ** 2; if (d > best) { best = d; k0 = k; } });
    const left = pts.slice(); let p = left.splice(k0, 1)[0]; ordered.push(p);
    while (left.length) { let bi = 0, bd = 1e9; left.forEach((q, k) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; bi = k; } }); p = left.splice(bi, 1)[0]; ordered.push(p); }
  });
  const pPos = new Float32Array(ordered.length * 3), pCol = new Float32Array(ordered.length * 3);
  ordered.forEach(([r, c, v], k) => {
    pPos.set([toX(c), 2.2, toZ(r)], 3 * k);
    col.copy(POW_LO).lerp(POW_HI, Math.pow(v / 255, 1.15)); pCol.set([col.r, col.g, col.b], 3 * k);
  });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  const g2 = dot.getContext('2d'); const grd = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.55, 'rgba(255,255,255,1)'); grd.addColorStop(0.7, 'rgba(255,255,255,.35)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = grd; g2.fillRect(0, 0, 64, 64);
  const drives = new THREE.Points(pg, new THREE.PointsMaterial({ size: 7.5, vertexColors: true, map: new THREE.CanvasTexture(dot),
    transparent: true, depthWrite: false, sizeAttenuation: true }));
  pg.setDrawRange(0, 0);
  const halo = new THREE.Points(pg, new THREE.PointsMaterial({ size: 11, color: 0x5a1d04, map: drives.material.map,
    transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }));
  halo.renderOrder = 1; drives.renderOrder = 2; scene.add(halo); scene.add(drives);

  // transmitter: mast, beacon and rings on the ground
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, TX.y, 8), new THREE.MeshStandardMaterial({ color: 0x0b6c64 }));
  mast.position.set(TX.x, TX.y / 2, TX.z); scene.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 16), new THREE.MeshBasicMaterial({ color: 0x148f86 }));
  beacon.position.copy(TX); scene.add(beacon);
  const rings = [0, 1, 2].map(k => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), new THREE.MeshBasicMaterial({ color: 0x148f86, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(TX.x, TX.y, TX.z); m.userData.phase = k / 3; scene.add(m); return m;
  });

  // timeline
  const T = { drives: [0.2, 2.6], rise: [1.6, 4.4], field: [3.2, 6.4] };
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3);
  const span = (t, [a, b]) => ease((t - a) / (b - a));
  let t0 = null, running = true, visible = true, morph = null;
  const rise = new Float32Array(cells.length);

  function setMode(mode) {
    from.set(cur);
    cells.forEach((i, j) => { to[j] = (mode === 'ours' ? hOurs[i] : hTrue[i]) * STEP; });
    morph = { t: null };
  }
  ui && ui(setMode);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });

  // slow machine (software rendering): stop and give the static poster back
  const dts = []; let last = null, dead = false;
  function giveUp() {
    dead = true; host.classList.remove('live'); controls.dispose(); renderer.dispose(); renderer.domElement.remove();
    const box = document.getElementById('scene-mode'); if (box) box.hidden = true;
  }
  function frameLoop(now) {
    if (dead) return;
    requestAnimationFrame(frameLoop);
    if (!running || !visible) { last = null; return; }
    if (last !== null && dts.length < 7) {          // frame interval of the first frames: a software renderer shows here
      dts.push(now - last);
      if (dts.length === 7) { const m = dts.slice(1).sort((a, b) => a - b)[3]; if (m > 80) return giveUp(); }
    }
    last = now;
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000;
    pg.setDrawRange(0, Math.floor(ordered.length * span(t, T.drives)));
    const rp = (t - T.rise[0]) / (T.rise[1] - T.rise[0]);
    for (let j = 0; j < cells.length; j++) rise[j] = ease((rp * 1.6 - delay[j]) / 0.6);
    if (morph) {
      if (morph.t === null) morph.t = now;
      const k = ease((now - morph.t) / 1200);
      for (let j = 0; j < cells.length; j++) cur[j] = from[j] + (to[j] - from[j]) * k;
      if (k >= 1) morph = null;
    }
    writeCity(rise);
    ground.material.uniforms.uR.value = 1.5 * span(t, T.field);
    rings.forEach(m => {
      const p = ((t * 0.45 + m.userData.phase) % 1);
      const s = 4 + p * 120; m.scale.set(s, s, s); m.material.opacity = 0.42 * (1 - p) * span(t, [0.4, 1.2]);
    });
    beacon.scale.setScalar(1 + 0.18 * Math.sin(t * 4));
    controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frameLoop);
  return { setMode };
}
