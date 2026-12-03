// Procedural ingredient models: shrimp, lime, peanuts, chilli, bean sprouts, egg, chives.
import * as THREE from 'three';

const physical = (opts) => new THREE.MeshPhysicalMaterial({ roughness: 0.45, metalness: 0, ...opts });

/* ---------- Tiger shrimp: a tapered, banded C-curl with a tail fan ---------- */
function shrimpProfile(t) {
  const head = Math.sqrt(THREE.MathUtils.smoothstep(t, 0, 0.12));
  return Math.max(0.004, 0.155 * head * (1 - 0.66 * t));
}

function buildShrimpBody() {
  const pts = Array.from({ length: 10 }, (_, k) => {
    const u = k / 9;
    const ang = THREE.MathUtils.lerp(-0.35, 4.25, u);
    const rad = 0.27 * (1 - 0.22 * u);
    return new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, u * 0.06);
  });
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubular = 60;
  const radial = 16;
  const geo = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const coral = new THREE.Color('#F2774A');
  const blush = new THREE.Color('#FFD3B4');
  const deep = new THREE.Color('#D9502B');
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i <= tubular; i += 1) {
    const t = i / tubular;
    curve.getPointAt(t, c);
    const f = shrimpProfile(t);
    for (let j = 0; j <= radial; j += 1) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c);
      const outward = v.dot(new THREE.Vector3(c.x, c.y, 0).normalize());
      v.multiplyScalar(f).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
      const band = Math.pow(0.5 + 0.5 * Math.cos(t * Math.PI * 15), 6);
      col.copy(coral).lerp(deep, Math.max(0, outward) * 0.5).lerp(blush, band * 0.75 + Math.max(0, -outward) * 0.45);
      colors.set([col.r, col.g, col.b], idx * 3);
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return { geo, curve };
}

export function makeShrimpFactory() {
  const { geo, curve } = buildShrimpBody();
  const bodyMat = physical({ vertexColors: true, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const tailMat = physical({ color: '#D8452A', roughness: 0.35, clearcoat: 0.6 });
  const fin = new THREE.ConeGeometry(0.075, 0.22, 12);
  fin.scale(1, 1, 0.3);
  const end = curve.getPointAt(1);
  const tangent = curve.getTangentAt(1);
  const base = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);

  return () => {
    const shrimp = new THREE.Group();
    shrimp.add(new THREE.Mesh(geo, bodyMat));
    [-0.5, 0.5].forEach((splay) => {
      const tail = new THREE.Mesh(fin, tailMat);
      tail.quaternion.copy(base).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), splay));
      tail.position.copy(end).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(tail.quaternion), 0.09);
      shrimp.add(tail);
    });
    return shrimp;
  };
}

/* ---------- Lime: a half wheel with painted segments ---------- */
function limeCapTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size / 2;
  ctx.translate(r, r);
  ctx.fillStyle = '#4C8A27';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F4F5DC';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2); ctx.fill();
  const segs = 10;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2 + 0.05;
    const a1 = ((i + 1) / segs) * Math.PI * 2 - 0.05;
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.82);
    g.addColorStop(0, '#E9F2B4');
    g.addColorStop(1, '#B9D45E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos((a0 + a1) / 2) * r * 0.12, Math.sin((a0 + a1) / 2) * r * 0.12);
    ctx.arc(0, 0, r * 0.8, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,240,0.55)';
  for (let i = 0; i < 160; i += 1) {
    const a = (i * 2.399) % (Math.PI * 2);
    const d = Math.sqrt((i + 0.5) / 160) * r * 0.75;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 5, 2.4, a, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeLime() {
  const R = 0.44;
  const H = 0.14;
  const lime = new THREE.Group();
  const peel = new THREE.CylinderGeometry(R, R, H, 48, 1, true, Math.PI / 2, Math.PI);
  peel.rotateX(Math.PI / 2);
  lime.add(new THREE.Mesh(peel, physical({ color: '#5E9C2F', roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide })));

  const capMat = physical({ map: limeCapTexture(), roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const front = new THREE.CircleGeometry(R, 48, 0, Math.PI);
  front.translate(0, 0, H / 2);
  const back = new THREE.CircleGeometry(R, 48, 0, Math.PI);
  back.rotateY(Math.PI).translate(0, 0, -H / 2);
  lime.add(new THREE.Mesh(front, capMat), new THREE.Mesh(back, capMat));

  const cut = new THREE.PlaneGeometry(R * 2, H);
  cut.rotateX(Math.PI / 2);
  lime.add(new THREE.Mesh(cut, physical({ color: '#DCEB9C', roughness: 0.35, clearcoat: 0.6 })));
  lime.children.forEach((m) => { m.position.y -= R * 0.42; });
  return lime;
}

/* ---------- Crushed roasted peanuts (instanced) ---------- */
export function makePeanuts(count, rand) {
  const geo = new THREE.IcosahedronGeometry(0.058, 0);
  geo.scale(1, 0.72, 0.86);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.72, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const tans = ['#D9A764', '#C98F4B', '#E6BE82', '#B97E3E'].map((h) => new THREE.Color(h));
  for (let i = 0; i < count; i += 1) {
    mesh.setColorAt(i, tans[Math.floor(rand() * tans.length)]);
  }
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}

/* ---------- Bird-eye chilli: whole pods and sliced rings ---------- */
const chilliMat = physical({ color: '#D2251A', roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12 });
const stemMat = physical({ color: '#4E7F25', roughness: 0.6 });

export function makeChilliPod() {
  const profile = [
    [0, -0.26], [0.012, -0.22], [0.026, -0.14], [0.04, -0.02], [0.048, 0.1], [0.045, 0.17], [0.03, 0.2], [0, 0.21],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(profile, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) + 0.9 * (y - 0.2) * (y - 0.2) - 0.02);
  }
  geo.computeVertexNormals();
  const pod = new THREE.Group();
  pod.add(new THREE.Mesh(geo, chilliMat));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.017, 0.1, 8), stemMat);
  stem.position.set(-0.02, 0.25, 0);
  stem.rotation.z = 0.35;
  pod.add(stem);
  return pod;
}

const ringGeo = new THREE.TorusGeometry(0.052, 0.02, 10, 22);
const ringSeedMat = physical({ color: '#F6D7A0', roughness: 0.6 });
const seedGeo = new THREE.SphereGeometry(0.011, 6, 4);

export function makeChilliRing(rand) {
  const ring = new THREE.Group();
  ring.add(new THREE.Mesh(ringGeo, chilliMat));
  for (let i = 0; i < 3; i += 1) {
    const s = new THREE.Mesh(seedGeo, ringSeedMat);
    s.position.set((rand() - 0.5) * 0.04, (rand() - 0.5) * 0.04, 0);
    ring.add(s);
  }
  return ring;
}

/* ---------- Bean sprouts ---------- */
const sproutMat = physical({ color: '#F4EEDA', roughness: 0.4, clearcoat: 0.4, sheen: 0.5, sheenColor: new THREE.Color('#ffffff') });
const sproutHeadMat = physical({ color: '#DCD27A', roughness: 0.45 });
const sproutHeadGeo = new THREE.SphereGeometry(0.04, 12, 8).scale(1, 1.35, 1);

export function makeSprout(rand) {
  const bend = (rand() - 0.5) * 0.18;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05 + bend, -0.22, 0.02),
    new THREE.Vector3(0.02 - bend, -0.46, -0.03),
    new THREE.Vector3(0.08 + bend * 1.5, -0.7, 0.01),
  ]);
  const sprout = new THREE.Group();
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.018, 7, false), sproutMat));
  const head = new THREE.Mesh(sproutHeadGeo, sproutHeadMat);
  head.position.y = 0.02;
  sprout.add(head);
  return sprout;
}

/* ---------- Wok-scrambled egg curds ---------- */
const eggMat = physical({ vertexColors: true, roughness: 0.55, clearcoat: 0.25 });

export function makeEgg(rand) {
  const geo = new THREE.IcosahedronGeometry(0.13, 3);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const yolk = new THREE.Color('#F1C443');
  const white = new THREE.Color('#FFF4D6');
  const browned = new THREE.Color('#D79A3A');
  const k = [rand() * 6, rand() * 6, rand() * 6];
  const n = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    n.fromBufferAttribute(pos, i).normalize();
    const noise = Math.sin(n.x * 5.3 + k[0]) * Math.sin(n.y * 4.1 + k[1]) * Math.sin(n.z * 6.2 + k[2]);
    const r = 0.13 * (1 + 0.28 * noise);
    pos.setXYZ(i, n.x * r * 1.3, n.y * r * 0.72, n.z * r);
    col.copy(yolk).lerp(white, Math.max(0, noise) * 1.2).lerp(browned, Math.max(0, -noise - 0.4));
    colors.set([col.r, col.g, col.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, eggMat);
}

/* ---------- Garlic chives ---------- */
const chiveGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.56, 8);
const chiveMat = physical({ color: '#3F7E2B', roughness: 0.4, clearcoat: 0.5 });

export const makeChive = () => new THREE.Mesh(chiveGeo, chiveMat);
