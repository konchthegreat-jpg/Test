import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ---------- palette (from the project swatch) ---------- */
const C = {
  black: 0x121212,
  white: 0xf0f1f2,
  sky: 0x70a6c1,
  blue: 0x315594,
  navy: 0x2f3675,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- renderer / scene ---------- */
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.background = new THREE.Color(C.black);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 10, 8000);

/* light from one source, cool fill from behind */
const hemi = new THREE.HemisphereLight(C.sky, C.black, 0.55);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(-600, 900, 700);
scene.add(key);

const rim = new THREE.DirectionalLight(C.sky, 0.9);
rim.position.set(700, -200, -800);
scene.add(rim);

/* ---------- material by part family ---------- */
function matFor(name) {
  const flat = { flatShading: true, metalness: 0.12, roughness: 0.58 };
  if (/Prop/.test(name)) return new THREE.MeshStandardMaterial({ color: 0x24314f, ...flat });
  if (/(TE|Aileron)/.test(name)) return new THREE.MeshStandardMaterial({ color: C.sky, ...flat });
  if (/Wing/.test(name)) return new THREE.MeshStandardMaterial({ color: C.blue, ...flat });
  if (/Arm/.test(name)) return new THREE.MeshStandardMaterial({ color: 0x274069, ...flat });
  if (/(Payload_Door|Turn_Button|Electronics_Tray)/.test(name))
    return new THREE.MeshStandardMaterial({ color: 0x3d4a78, ...flat });
  return new THREE.MeshStandardMaterial({ color: 0xd7dade, ...flat });
}

/* ---------- explode choreography ---------- */
/* model space: x nose->tail (mm), y span, z up. aircraft centre ~ (196, 0, 0) */
const CENTER = new THREE.Vector3(196, 0, 0);
const DIRS = {
  N1_Nose:              [[-1, 0, 0.18], 95],
  N2_Electronics_Bay:   [[0, 0, 1], 62],
  W_Wing_Center:        [[0, 0, 1], 96],
  Hatch_Lid:            [[0.1, 0, 1], 150],
  Electronics_Tray_Uno: [[0, 0, -1], 82],
  Payload_Door:         [[0, 0, -1], 112],
  Door_Turn_Button:     [[0, 0, -1], 142],
  R1_Rear_Body:         [[0.6, 0, 0.5], 72],
  R2_Tail_VTail:        [[1, 0, 0.35], 122],
  Rear_Pusher_Prop:     [[1, 0, 0], 112],
};
const span = (n, d, lift) => [[0, n.includes('Left') ? -1 : 1, lift], d];
DIRS.Right_Wing_Root = span('Right', 82, 0.1);
DIRS.Left_Wing_Root = span('Left', 82, 0.1);
DIRS.Right_Wing_Inner = span('Right', 112, 0);
DIRS.Left_Wing_Inner = span('Left', 112, 0);
DIRS.Right_Wing_Outer = span('Right', 142, 0);
DIRS.Left_Wing_Outer = span('Left', 142, 0);
DIRS.Right_Inner_TE = span('Right', 132, 0);
DIRS.Left_Inner_TE = span('Left', 132, 0);
DIRS.Right_Middle_TE = span('Right', 152, 0);
DIRS.Left_Middle_TE = span('Left', 152, 0);
DIRS.Right_Outer_Aileron = span('Right', 172, 0);
DIRS.Left_Outer_Aileron = span('Left', 172, 0);
for (const side of ['Right', 'Left']) {
  const s = side === 'Left' ? -1 : 1;
  for (const pos of ['Front', 'Rear']) {
    DIRS[`${pos}_${side}_Arm_Upper`] = [[0, s, -0.32], 92];
    DIRS[`${pos}_${side}_Arm_Lower`] = [[0, s, -0.32], 92];
    DIRS[`${pos}_${side}_Prop`] = [[0, s, 0.3], 152];
  }
}
/* stagger windows over explode progress 0..1, evenly spaced cascades */
const WINDOW = (name) => {
  if (/(Prop)/.test(name)) return [0.5, 0.88];
  if (/Arm/.test(name)) return [0.38, 0.76];
  if (/(TE|Aileron)/.test(name)) return [0.3, 0.68];
  if (/Wing/.test(name)) return [0.16, 0.56];
  if (/(Payload_Door|Turn_Button|Electronics_Tray)/.test(name)) return [0.56, 0.92];
  return [0.06, 0.46];
};

const parts = []; // { name, node, home:Vector3, dir:Vector3, dist, win, spin }

new GLTFLoader().load('./assets/steady_v10.glb', (gltf) => {
  const model = gltf.scene;
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const nm = o.name || o.parent.name || '';
    o.material = matFor(nm);
    const [d, dist] = DIRS[nm] || [[0, 0, 1], 60];
    const home = new THREE.Vector3();
    o.getWorldPosition(home);
    const spin = /Prop/.test(nm)
      ? (/Rear_Pusher/.test(o.name)
          ? { axis: new THREE.Vector3(1, 0, 0), rate: 2.2 }
          : { axis: new THREE.Vector3(0, 0, 1), rate: 2.2 })
      : null;
    /* detach into world space so explode offsets are simple translations */
    scene.attach(o);
    parts.push({
      name: nm,
      node: o,
      home,
      dir: new THREE.Vector3(...d).normalize(),
      dist,
      win: WINDOW(o.name),
      spin,
    });
  });
  scene.remove(model);
  ready = true;
});

/* ---------- scroll progress ---------- */
const story = document.getElementById('story');
const progressBar = document.getElementById('progressBar');
let target = 0;
let progress = 0;

function readScroll() {
  const max = story.scrollHeight - window.innerHeight;
  target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}
window.addEventListener('scroll', readScroll, { passive: true });
readScroll();

/* ---------- camera: one continuous move, angle never reverses ---------- */
const deg = (d) => (d * Math.PI) / 180;
function cameraAt(p) {
  const az = deg(-38 + 70 * p);      /* high-left swinging to high-right, one way */
  const el = deg(15 - 7 * p);
  const r = 1150 + 720 * p;          /* pull back as the drone opens up */
  const cx = Math.cos(el) * Math.cos(az) * r;
  const cy = Math.sin(el) * r + 40;
  const cz = Math.cos(el) * Math.sin(az) * r;
  camera.position.set(cx, cy, cz);
  camera.lookAt(196, 10 - 10 * p, 0);
}

/* ---------- callouts ---------- */
const CALLOUTS = [
  { part: 'Right_Wing_Outer', label: 'Morphing outer panel', side: 'right' },
  { part: 'Front_Right_Arm_Upper', label: 'Vectoring pod', side: 'left' },
  { part: 'Payload_Door', label: 'Drop door', side: 'right' },
  { part: 'R2_Tail_VTail', label: 'Pusher + V-tail', side: 'left' },
];
const calloutEls = new Map();
const calloutHost = document.getElementById('callouts');
for (const c of CALLOUTS) {
  const el = document.createElement('span');
  el.className = 'callout';
  el.dataset.side = c.side;
  el.textContent = c.label;
  calloutHost.appendChild(el);
  calloutEls.set(c.part, el);
}
const v = new THREE.Vector3();
function placeCallouts(explode) {
  const show = explode > 0.72 && window.innerWidth > 720;
  for (const [name, el] of calloutEls) {
    const part = parts.find((p) => p.name === name);
    if (!part) continue;
    const off = part.dir.clone().multiplyScalar(part.dist * explode);
    v.copy(part.home).add(off).project(camera);
    const inside = v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.9;
    el.classList.toggle('on', show && inside);
    if (show && inside) {
      el.style.left = `${(v.x * 0.5 + 0.5) * 100}%`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`;
    }
  }
}

/* ---------- word reveal ---------- */
document.querySelectorAll('.reveal').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  const isDeep = el.classList.contains('headline') || el.classList.contains('display');
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w;
    s.style.setProperty('--wd', `${(i * (isDeep ? 0.05 : 0.035)).toFixed(2)}s`);
    el.appendChild(s);
    el.appendChild(document.createTextNode(' '));
  });
});
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) if (e.isIntersecting) e.target.classList.add('on');
  },
  { threshold: 0.3 }
);
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

document.querySelector('[data-scroll-top]').addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
});

/* ---------- main loop ---------- */
let ready = false;
let last = performance.now();
const ease = (x) => x * x * (3 - 2 * x);

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  progress = reducedMotion ? target : progress + (target - progress) * Math.min(1, dt * 4.2);
  progressBar.style.transform = `scaleX(${progress})`;

  if (ready) {
    const idle = reducedMotion ? 0 : Math.sin(now / 4200) * 0.012 * (1 - progress);
    cameraAt(Math.min(1, progress + idle));

    let explode = 0;
    for (const p of parts) {
      const [a, b] = p.win;
      const t = ease(Math.min(1, Math.max(0, (progress - a) / (b - a))));
      explode = Math.max(explode, t);
      p.node.position.copy(p.home).addScaledVector(p.dir, p.dist * t);
      if (p.spin && !reducedMotion) {
        p.node.rotateOnAxis(p.spin.axis, p.spin.rate * dt * (1 - t));
      }
    }
    placeCallouts(explode);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  readScroll();
});
