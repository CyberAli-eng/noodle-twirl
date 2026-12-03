// Scroll progress → scene drivers, and per-frame blending of every ingredient between poses.
import * as THREE from 'three';
import { clamp, lerp, window01, stagger, easeInOut } from './util.js';

export const KEYS = Object.freeze({
  bStart: 0.1, bEnd: 0.42,
  cStart: 0.6, cEnd: 0.86,
  bgStart: 0.11, bgEnd: 0.3,
});

const EMBER = new THREE.Color('#B4471C');
const CREAM = new THREE.Color('#FBF1DC');

/** Everything the scene and UI need from a single 0..1 scroll progress. */
export function drivers(p) {
  const uB = window01(p, KEYS.bStart, KEYS.bEnd);
  const uC = window01(p, KEYS.cStart, KEYS.cEnd);
  const bg = window01(p, KEYS.bgStart, KEYS.bgEnd, (t) => t);
  let chapter = 'hero';
  if (p > 0.66) chapter = 'plate';
  else if (p > 0.16) chapter = 'ballet';
  const labels = window01(p, 0.36, 0.44, (t) => t) * (1 - window01(p, 0.58, 0.64, (t) => t));
  return { p, uB, uC, bg, chapter, labels };
}

export const backgroundAt = (t) => EMBER.clone().lerp(CREAM, t);

/** Where the whole dish sits in each pose, sized to the viewport. */
export function layouts({ width, height }, camZ, fov) {
  const aspect = width / height;
  const vh = 2 * camZ * Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const vw = vh * aspect;
  const narrow = aspect < 0.85;
  const helixScale = Math.min(1.05, (vh * 0.8) / 5.7, (vw * 0.92) / 5.2);
  return {
    vw,
    vh,
    narrow,
    A: narrow
      ? { x: 0.25, y: -vh * 0.2, s: Math.min(0.95, vw / 4.2), rx: 0.12, ry: -0.3, rz: -0.22 }
      : { x: vw * 0.17, y: -0.3, s: Math.min(1.3, vh / 5.6), rx: 0.12, ry: -0.3, rz: -0.26 },
    B: { x: 0, y: narrow ? -0.5 : -0.25, s: helixScale, rx: 0.05, ry: 0, rz: 0 },
    C: narrow
      ? { x: 0, y: -0.55, s: (vw * 0.94) / 4.9, rx: 0.5, ry: 0, rz: 0 }
      : { x: 0, y: -0.6, s: Math.min(1.3, (vw * 0.52) / 4.9, vh / 5.8), rx: 0.44, ry: 0, rz: 0 },
  };
}

const mixLayout = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));

/** Group transform for the current drivers. */
export function groupLayout(lay, { uB, uC }) {
  return mixLayout(mixLayout(lay.A, lay.B, uB), lay.C, uC);
}

/* ---------- Ingredient blending (render-loop: reuses scratch objects) ---------- */
const tmpP = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const spinQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpM = new THREE.Matrix4();

function blend(it, uB, uC, dt) {
  const [A, B, C] = it.states;
  const kB = stagger(uB, it.delay * 0.55);
  const kC = stagger(uC, it.delay * 0.55);
  const arc = Math.sin(kB * Math.PI) + Math.sin(kC * Math.PI) * 0.7;
  tmpP.copy(A.p).lerp(B.p, kB).lerp(C.p, kC).addScaledVector(it.lift, arc);
  tmpQ.copy(A.q).slerp(B.q, kB).slerp(C.q, kC);
  const airborne = kB * (1 - kC);
  it.spinAngle += dt * it.spinSpeed * airborne + dt * arc * 2.2;
  // keep the angle bounded while fully airborne (where wrapping is invisible)
  if (airborne > 0.999) it.spinAngle %= Math.PI * 2;
  spinQ.setFromAxisAngle(it.spin, it.spinAngle * clamp(airborne + arc));
  tmpQ.premultiply(spinQ);
  const s = lerp(lerp(A.s, B.s, kB), C.s, kC);
  return s;
}

export function updateIngredients(ing, d, dt) {
  ing.items.forEach((it) => {
    const s = blend(it, d.uB, d.uC, dt);
    it.object.position.copy(tmpP);
    it.object.quaternion.copy(tmpQ);
    it.object.scale.setScalar(s);
  });
  const { mesh, items } = ing.peanuts;
  items.forEach((it) => {
    const s = blend(it, d.uB, d.uC, dt);
    tmpM.compose(tmpP, tmpQ, tmpS.setScalar(s));
    mesh.setMatrixAt(it.index, tmpM);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/** Chopsticks slide out along their own axis as the twirl unwinds. */
export function updateChopsticks(sticks, uB) {
  const k = easeInOut(clamp(uB / 0.55));
  sticks.position.copy(sticks.userData.exit).multiplyScalar(k * 7);
  sticks.visible = k < 0.999;
}

/** Plate rises in from below as the noodles settle. */
export function updatePlate(plateGroup, uC) {
  const k = easeInOut(clamp((uC - 0.05) / 0.75));
  plateGroup.visible = uC > 0.001;
  plateGroup.position.y = -5.5 * (1 - k);
  plateGroup.scale.setScalar(0.75 + 0.25 * k);
}
