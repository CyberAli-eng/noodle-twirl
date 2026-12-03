// Small, pure helpers shared across modules.
import * as THREE from 'three';

/** Deterministic PRNG so the dish looks identical on every visit. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** Maps v from [a, b] to an eased 0..1. */
export const window01 = (v, a, b, ease = easeInOut) => ease(clamp((v - a) / (b - a)));

/** Stagger a shared 0..1 driver for one element: each starts later by `delay`. */
export const stagger = (u, delay, span = 0.65) => smooth(clamp((u - delay * (1 - span)) / span));

/** A frozen transform snapshot: position, rotation (Euler XYZ, radians) and uniform scale. */
export function pose(p, r = [0, 0, 0], s = 1) {
  return Object.freeze({
    p: new THREE.Vector3(...p),
    q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    s,
  });
}

/** Random point inside a sphere of radius `spread` around `centre`. */
export function scatter(rand, centre, spread) {
  const u = rand() * Math.PI * 2;
  const v = Math.acos(2 * rand() - 1);
  const r = Math.cbrt(rand()) * spread;
  return [
    centre[0] + r * Math.sin(v) * Math.cos(u),
    centre[1] + r * Math.cos(v) * 0.8,
    centre[2] + r * Math.sin(v) * Math.sin(u) * 0.6,
  ];
}

export const randomEuler = (rand) => [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2];

/** Point on the twirled noodle bundle (pose A), in cylindrical terms. */
export const onCoil = (angle, y, r = 0.6) => [Math.cos(angle) * r, y, Math.sin(angle) * r];

/** Height of the noodle nest (pose C) at a given radius. */
export const nestHeight = (r) => 0.05 + 0.34 * Math.max(0, 1 - (r * r) / 2.3) + 0.09;

/** Point on top of the nest (pose C). */
export function onNest(angle, r, lift = 0) {
  return [Math.cos(angle) * r, nestHeight(r) + lift, Math.sin(angle) * r];
}
