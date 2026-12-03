// Rice-noodle strands built entirely on the GPU.
// Each strand's centreline is described in cylindrical coordinates for three poses —
// A: twirled round the chopsticks, B: unwound into a tall spiral, C: a nest on the plate —
// and the vertex shader blends between them, then extrudes a flat ribbon around the curve.
import * as THREE from 'three';

const STRANDS = 58;
const SEGMENTS = 180;
const RADIAL = 8;

const SAUCE = ['#E39A3E', '#D9852F', '#EDB25A', '#CF7A2A', '#E8A64B', '#C96E25'];

const GLSL_HEADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpin;
  uniform float uB;
  uniform float uC;
  uniform float uIdle;
  attribute float aT;
  attribute float aAng;
  attribute vec4 aSeed;

  // Pose A: a tight twirl hanging from the chopsticks, loose tails swinging below.
  vec3 poseA(float t, vec4 s) {
    float tw = 0.7 + s.z * 0.14;
    float u = min(t / tw, 1.0);
    float a = u * (4.6 + s.y * 2.2) * PI2 + s.x * PI2;
    float r = 0.36 + 0.18 * sin(u * PI) + (s.z - 0.5) * 0.2 + 0.05 * sin(a * 0.5 + s.w * 9.0);
    // each wrap is a tilted loop, so the twirl reads as wound rather than stacked
    float y = 1.25 - u * 1.5 + (s.y - 0.5) * 0.2 + sin(a + s.w * PI2) * (0.07 + s.z * 0.08);
    if (t > tw) {
      float v = (t - tw) / (1.0 - tw);
      a += v * (0.9 + s.x) + sin(uTime * 1.4 + v * 3.5 + s.x * 6.0) * 0.18 * v * uIdle;
      r = r * (1.0 - 0.5 * v) + sin(v * 9.0 + s.y * 7.0) * 0.05;
      y -= v * (0.45 + s.w * 1.15);
    }
    return vec3(a, r, y);
  }

  // Pose B: one long, loose spring — the "ingredient ballet".
  vec3 poseB(float t, vec4 s) {
    float a = t * 2.6 * PI2 + uSpin + (s.x - 0.5) * 0.3;
    float r = 0.82 + 0.38 * sin(t * PI) + (s.y - 0.5) * 0.36;
    float y = mix(2.55, -2.55, t) + (s.z - 0.5) * 0.44
            + sin(t * 31.0 + s.w * 6.0) * 0.02
            + sin(uTime * 1.1 + t * 6.0) * 0.05 * uIdle;
    return vec3(a, r, y);
  }

  // Pose C: a swirled nest heaped on the plate.
  vec3 poseC(float t, vec4 s) {
    float a = t * (1.3 + s.y * 1.3) * PI2 + s.x * PI2;
    float r = 0.12 + 1.22 * (0.5 + 0.5 * sin(t * PI * (1.1 + s.z * 1.7) + s.w * PI2));
    float dome = 0.34 * max(0.0, 1.0 - (r * r) / 2.3);
    float y = 0.05 + dome + s.z * 0.07 + 0.025 * sin(a * 3.0 + s.w * 5.0);
    return vec3(a, r, y);
  }

  vec3 noodleCentre(float t, vec4 s) {
    float d = s.w * 0.35;
    float kB = smoothstep(d, d + 0.65, uB);
    float kC = smoothstep(d, d + 0.65, uC);
    vec3 c = mix(poseA(t, s), poseB(t, s), kB);
    c = mix(c, poseC(t, s), kC);
    return vec3(cos(c.x) * c.y, c.z, sin(c.x) * c.y);
  }
`;

const GLSL_NORMAL = /* glsl */ `
  float eps = 0.0035;
  vec3 noodlePos = noodleCentre(aT, aSeed);
  vec3 tangent = normalize(noodleCentre(min(aT + eps, 1.0), aSeed) - noodleCentre(max(aT - eps, 0.0), aSeed));
  vec3 refAxis = abs(tangent.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 sideN = normalize(cross(tangent, refAxis));
  vec3 sideB = cross(tangent, sideN);
  float taper = smoothstep(0.0, 0.02, aT) * smoothstep(1.0, 0.98, aT);
  float rad = 0.033 * (0.82 + aSeed.y * 0.36) * taper;
  float ca = cos(aAng);
  float sa = sin(aAng);
  noodlePos += sideN * ca * rad * 1.3 + sideB * sa * rad * 0.68;
  vec3 objectNormal = normalize(sideN * ca / 1.3 + sideB * sa / 0.68);
`;

function buildGeometry(rand) {
  const ring = RADIAL;
  const perStrand = (SEGMENTS + 1) * ring;
  const total = STRANDS * perStrand;
  const aT = new Float32Array(total);
  const aAng = new Float32Array(total);
  const aSeed = new Float32Array(total * 4);
  const color = new Float32Array(total * 3);
  const index = new Uint32Array(STRANDS * SEGMENTS * ring * 6);
  const tint = new THREE.Color();
  let v = 0;
  let k = 0;

  for (let s = 0; s < STRANDS; s += 1) {
    const seed = [rand(), rand(), rand(), rand()];
    tint.set(SAUCE[Math.floor(rand() * SAUCE.length)]).offsetHSL(0, 0, (rand() - 0.5) * 0.06);
    const base = s * perStrand;
    for (let i = 0; i <= SEGMENTS; i += 1) {
      for (let j = 0; j < ring; j += 1) {
        aT[v] = i / SEGMENTS;
        aAng[v] = (j / ring) * Math.PI * 2;
        aSeed.set(seed, v * 4);
        color.set([tint.r, tint.g, tint.b], v * 3);
        v += 1;
      }
    }
    for (let i = 0; i < SEGMENTS; i += 1) {
      for (let j = 0; j < ring; j += 1) {
        const a = base + i * ring + j;
        const b = base + i * ring + ((j + 1) % ring);
        const c = a + ring;
        const d = b + ring;
        index.set([a, b, c, b, d, c], k);
        k += 6;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3));
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geo.setAttribute('aAng', new THREE.BufferAttribute(aAng, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

export function createNoodles(rand) {
  const uniforms = {
    uTime: { value: 0 },
    uSpin: { value: 0 },
    uB: { value: 0 },
    uC: { value: 0 },
    uIdle: { value: 1 },
  };
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.55,
    clearcoatRoughness: 0.32,
    sheen: 0.35,
    sheenColor: new THREE.Color('#ffd9a0'),
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_HEADER}`)
      .replace('#include <beginnormal_vertex>', GLSL_NORMAL)
      .replace('#include <begin_vertex>', 'vec3 transformed = noodlePos;');
  };

  const mesh = new THREE.Mesh(buildGeometry(rand), material);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
