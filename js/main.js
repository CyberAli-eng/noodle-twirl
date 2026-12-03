// Bootstrap: renderer, the noodle dish, and the scroll-scrubbed render loop.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { seededRandom, clamp, easeOut } from './util.js';
import { createNoodles } from './noodles.js';
import { createIngredients } from './ingredients.js';
import { createChopsticks, createPlate, createShadow } from './props.js';
import * as C from './choreography.js';
import { createCallouts } from './labels.js';
import { createUI } from './ui.js';

const FOV = 30;
const CAM_Z = 14;
const INTRO_SECONDS = 1.8;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = document.querySelector('.stage');
const track = document.querySelector('.track');
const stageSize = () => ({ width: stage.clientWidth, height: stage.clientHeight });

function scrollProgress() {
  const rect = track.getBoundingClientRect();
  const span = rect.height - stage.clientHeight;
  return span > 0 ? clamp(-rect.top / span) : 0;
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

function createScene(renderer) {
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff1dc', 2.6);
  key.position.set(-4, 7, 8);
  const fill = new THREE.DirectionalLight('#ffe2c2', 0.8);
  fill.position.set(6, 1, 6);
  const rim = new THREE.DirectionalLight('#ffd7a1', 1.8);
  rim.position.set(3, 4, -7);
  scene.add(key, fill, rim, new THREE.HemisphereLight('#fff6e6', '#b87a4a', 0.55));

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);
  return { scene, camera };
}

function buildDish() {
  const rand = seededRandom(20261203);
  const dish = new THREE.Group();
  const noodles = createNoodles(rand);
  const ingredients = createIngredients(rand);
  const chopsticks = createChopsticks();
  const plateGroup = new THREE.Group();
  const nestShadow = createShadow(1.75, 0.55);
  nestShadow.position.y = 0.012;
  const tableShadow = createShadow(3.3, 0.5);
  tableShadow.position.y = -0.14;
  plateGroup.add(tableShadow, createPlate(), nestShadow);
  dish.add(plateGroup, noodles.mesh, ingredients.group, chopsticks);
  return { dish, noodles, ingredients, chopsticks, plateGroup, nestShadow };
}

function startLoop({ renderer, scene, camera, parts, callouts, ui }) {
  const { dish, noodles, ingredients, chopsticks, plateGroup, nestShadow } = parts;
  const clock = new THREE.Clock();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let size = stageSize();
  let lay = C.layouts(size, CAM_Z, FOV);
  let progress = scrollProgress();
  let elapsed = 0;
  let visible = true;

  const resize = () => {
    size = stageSize();
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    lay = C.layouts(size, CAM_Z, FOV);
    callouts.measure();
  };
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(track);

  const frame = () => {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    if (!visible) return;
    elapsed += dt;

    const target = scrollProgress();
    progress = reducedMotion ? target : progress + (target - progress) * (1 - Math.exp(-dt * 7));
    const d = C.drivers(progress);
    const intro = reducedMotion ? 1 : easeOut(clamp(elapsed / INTRO_SECONDS));
    const idle = reducedMotion ? 0 : 1;

    const u = noodles.uniforms;
    u.uTime.value = elapsed;
    u.uB.value = d.uB;
    u.uC.value = d.uC;
    u.uIdle.value = idle;
    u.uSpin.value += dt * 0.32 * d.uB * (1 - d.uC) * idle;

    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3));
    const g = C.groupLayout(lay, d);
    const hero = 1 - d.uB;
    const bob = Math.sin(elapsed * 1.3) * 0.06 * hero * idle;
    dish.position.set(g.x, g.y + bob - (1 - intro) * 1.4, 0);
    dish.scale.setScalar(g.s * (0.86 + 0.14 * intro));
    dish.rotation.set(
      g.rx + pointer.sy * 0.06 * idle,
      g.ry + pointer.sx * 0.12 * idle + Math.sin(elapsed * 0.5) * 0.08 * hero * idle + (1 - intro) * 0.9,
      g.rz,
    );

    C.updateIngredients(ingredients, d, dt);
    C.updateChopsticks(chopsticks, d.uB);
    C.updatePlate(plateGroup, d.uC);
    nestShadow.material.opacity = nestShadow.userData.baseOpacity * clamp((d.uC - 0.6) / 0.4);

    dish.updateMatrixWorld();
    callouts.update(d.labels, camera, dish, size);
    ui.update(d, C.backgroundAt(d.bg).getStyle());
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
}

function startFallback(ui) {
  document.documentElement.classList.add('no-webgl');
  const tick = () => {
    const d = C.drivers(scrollProgress());
    ui.update(d, C.backgroundAt(d.bg).getStyle());
    requestAnimationFrame(tick);
  };
  tick();
}

function init() {
  const ui = createUI();
  if (!hasWebGL()) {
    startFallback(ui);
    return;
  }
  try {
    const canvas = document.getElementById('scene');
    const renderer = createRenderer(canvas);
    const { scene, camera } = createScene(renderer);
    const parts = buildDish();
    scene.add(parts.dish);
    const callouts = createCallouts(document.querySelector('.callouts'), parts.ingredients.anchors);
    startLoop({ renderer, scene, camera, parts, callouts, ui });
    requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));
  } catch (error) {
    console.error('3D scene failed to start; showing the static layout instead.', error);
    startFallback(ui);
  }
}

init();
