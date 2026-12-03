// Places every ingredient in its three poses: A on the twirl, B flying in the ballet, C plated.
import * as THREE from 'three';
import { pose, scatter, randomEuler, onCoil, onNest } from './util.js';
import { makeShrimpFactory, makeLime, makePeanuts, makeChilliPod, makeChilliRing, makeSprout, makeEgg, makeChive } from './meshes.js';

const PEANUTS = 72;
const HALF_PI = Math.PI / 2;

/** Ballet cluster centres; the callout labels point at these. */
export const CLUSTERS = Object.freeze({
  lime: [1.6, 2.2, 0.5],
  peanuts: [1.8, 1.2, 0.35],
  chilli: [2.0, 0.1, 0.45],
  shrimp: [1.95, -1.3, 0.5],
  chives: [-0.55, 2.85, 0.5],
  sprouts: [-1.85, 0.95, 0.3],
  egg: [-1.75, -0.3, 0.6],
  noodles: [-1.02, -2.15, 0.55],
});

const item = (object, states, rand, extra = {}) => ({
  object,
  states,
  delay: rand(),
  spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
  spinSpeed: 0.25 + rand() * 0.5,
  spinAngle: 0,
  lift: new THREE.Vector3((rand() - 0.5) * 1.4, 0.4 + rand() * 0.9, rand() * 0.9),
  ...extra,
});

const frontAngle = (rand) => Math.PI * (0.18 + rand() * 0.64);

function shrimpItems(rand) {
  const makeShrimp = makeShrimpFactory();
  const A = [
    pose(onCoil(HALF_PI, 0.55, 0.64), [0.25, 0.1, 0.35]),
    pose(onCoil(0.3, 0.02, 0.6), [0.1, 1.0, -0.4]),
    pose(onCoil(2.45, 0.98, 0.58), [0.3, -0.9, 0.7]),
  ];
  const B = [
    pose([0.5, 2.45, 0.85], [0.4, 0.3, -0.5], 1.15),
    pose(CLUSTERS.shrimp, [0.2, -0.4, 0.3], 1.2),
    pose([-1.5, -1.25, 0.7], [-0.3, 0.6, 2.4], 1.05),
  ];
  const C = [
    pose(onNest(0.7, 0.42, 0.06), [-HALF_PI + 0.2, 0, 0.6]),
    pose(onNest(2.9, 0.48, 0.04), [-HALF_PI + 0.15, 0, 2.8]),
    pose(onNest(4.6, 0.5, 0.03), [-HALF_PI + 0.3, 0, 4.4]),
  ];
  return A.map((a, i) => item(makeShrimp(), [a, B[i], C[i]], rand, i === 1 ? { anchor: 'shrimp' } : {}));
}

function limeItem(rand) {
  return item(makeLime(), [
    pose([0.12, 1.52, 0.3], [0.3, 0.4, 0.4]),
    pose(CLUSTERS.lime, [0.5, 0.8, 0.25], 1.15),
    pose([1.32, 0.42, 0.95], [-0.1, -0.7, 0.05]),
  ], rand, { anchor: 'lime' });
}

function peanutItems(rand) {
  const mesh = makePeanuts(PEANUTS, rand);
  const items = Array.from({ length: PEANUTS }, (_, i) => {
    const clustered = i < 30;
    const a = frontAngle(rand);
    const helixA = rand() * Math.PI * 2;
    const helixR = 1.5 + rand() * 0.9;
    const b = clustered
      ? scatter(rand, CLUSTERS.peanuts, 0.42)
      : [Math.cos(helixA) * helixR, (rand() - 0.5) * 4.6, Math.sin(helixA) * helixR * 0.7];
    const s = 0.8 + rand() * 0.6;
    return item(null, [
      pose(onCoil(a, -0.1 + rand() * 1.35, 0.6 + rand() * 0.05), randomEuler(rand), s),
      pose(b, randomEuler(rand), s * 1.1),
      pose(onNest(rand() * Math.PI * 2, Math.sqrt(rand()) * 0.78, 0.02), randomEuler(rand), s),
    ], rand, { index: i });
  });
  return { mesh, items };
}

function chilliItems(rand) {
  const pods = [
    [pose([0.32, -0.45, 0.42], [0.2, 0.3, 2.9]), pose([2.15, 0.35, 0.25], [0.4, 0.2, -0.9], 1.25), pose(onNest(1.9, 0.3, 0.07), [HALF_PI, 0.3, 0.4])],
    [pose(onCoil(2.0, 0.3, 0.62), [0.1, 0.4, 1.3]), pose([-0.85, 1.6, 1.05], [0.6, -0.3, 0.8], 1.2), pose([-1.25, 0.16, 1.15], [HALF_PI, 0, 1.2])],
    [pose(onCoil(1.1, 1.1, 0.6), [0.4, 0.2, -1.1]), pose([0.95, -2.35, 0.85], [-0.4, 0.6, 2.2], 1.2), pose(onNest(5.4, 0.75, 0.04), [HALF_PI, 0, -0.6])],
  ].map(([a, b, c], i) => item(makeChilliPod(), [a, b, c], rand, i === 0 ? { anchor: 'chilli' } : {}));

  const rings = Array.from({ length: 11 }, (_, i) => item(makeChilliRing(rand), [
    pose(onCoil(frontAngle(rand), rand() * 1.2, 0.63), randomEuler(rand)),
    pose(i < 6 ? scatter(rand, CLUSTERS.chilli, 0.4) : scatter(rand, [0, 0, 0.8], 2.2), randomEuler(rand), 1.2),
    pose(onNest(rand() * Math.PI * 2, 0.2 + rand() * 0.9, 0.02), [HALF_PI + (rand() - 0.5) * 0.6, 0, rand() * 3]),
  ], rand));
  return [...pods, ...rings];
}

function sproutItems(rand) {
  return Array.from({ length: 12 }, (_, i) => {
    const fan = (i / 11 - 0.5) * 2.4;
    return item(makeSprout(rand), [
      pose([(rand() - 0.5) * 0.5, -0.25 - rand() * 0.35, 0.15 + rand() * 0.35], [(rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.5]),
      pose(scatter(rand, CLUSTERS.sprouts, 0.18), [0.2, rand(), Math.PI + fan], 1.1),
      pose([-1.55 + (rand() - 0.5) * 0.35, 0.12 + i * 0.012, 0.45 + (rand() - 0.5) * 0.4], [HALF_PI, 0, 0.6 + (rand() - 0.5) * 0.9]),
    ], rand, i === 0 ? { anchor: 'sprouts' } : {});
  });
}

function eggItems(rand) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = rand() * Math.PI * 2;
    return item(makeEgg(rand), [
      pose(onCoil(frontAngle(rand), 0.1 + rand() * 1.0, 0.6), randomEuler(rand), 0.85),
      pose(scatter(rand, CLUSTERS.egg, 0.38), randomEuler(rand), 1.1),
      pose(onNest(a, 0.55 + rand() * 0.55, -0.05), [rand() * 0.4, rand() * 3, rand() * 0.4], 0.95),
    ], rand, i === 0 ? { anchor: 'egg' } : {});
  });
}

function chiveItems(rand) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = frontAngle(rand);
    const yaw = rand() * Math.PI;
    return item(makeChive(), [
      pose(onCoil(a, rand() * 1.2, 0.58), [(rand() - 0.5) * 1.6, rand() * 3, 0.9 + rand() * 0.8]),
      pose(scatter(rand, CLUSTERS.chives, 0.55), randomEuler(rand), 1.1),
      pose(onNest(rand() * Math.PI * 2, 0.3 + rand() * 0.8, 0.05), [0, yaw, HALF_PI]),
    ], rand, i === 0 ? { anchor: 'chives' } : {});
  });
}

/** Invisible points that callouts can aim at when no single mesh represents the group. */
function clusterAnchor(key, rand) {
  const empty = new THREE.Object3D();
  return item(empty, [pose([0, 0.6, 0.5]), pose(CLUSTERS[key]), pose([0, 0.3, 0])], rand, { anchor: key, delay: 0 });
}

export function createIngredients(rand) {
  const group = new THREE.Group();
  const peanuts = peanutItems(rand);
  const meshItems = [
    ...shrimpItems(rand), limeItem(rand), ...chilliItems(rand),
    ...sproutItems(rand), ...eggItems(rand), ...chiveItems(rand),
    clusterAnchor('noodles', rand), clusterAnchor('peanuts', rand),
  ];
  meshItems.forEach((it) => group.add(it.object));
  group.add(peanuts.mesh);

  const anchors = Object.fromEntries(meshItems.filter((it) => it.anchor).map((it) => [it.anchor, it.object]));
  return { group, items: meshItems, peanuts, anchors };
}
