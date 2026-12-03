// Chopsticks for the hero, a speckled stoneware plate for the finale, and soft contact shadows.
import * as THREE from 'three';

/* ---------- Chopsticks ---------- */
export function createChopsticks() {
  const group = new THREE.Group();
  const wood = new THREE.MeshPhysicalMaterial({ color: '#3A2214', roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.3 });
  const band = new THREE.MeshPhysicalMaterial({ color: '#B8894A', roughness: 0.35, metalness: 0.3 });
  const length = 4.4;
  const stick = new THREE.CylinderGeometry(0.022, 0.05, length, 16);
  const ring = new THREE.CylinderGeometry(0.052, 0.052, 0.09, 16);

  const sticks = [
    { tip: [-0.04, 1.02, 0.16], dir: [0.74, 0.64, -0.18] },
    { tip: [0.14, 1.12, -0.06], dir: [0.8, 0.56, -0.22] },
  ];
  sticks.forEach(({ tip, dir }) => {
    const d = new THREE.Vector3(...dir).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate());
    const body = new THREE.Mesh(stick, wood);
    body.quaternion.copy(q);
    body.position.set(...tip).addScaledVector(d, length / 2);
    const collar = new THREE.Mesh(ring, band);
    collar.quaternion.copy(q);
    collar.position.set(...tip).addScaledVector(d, length * 0.78);
    group.add(body, collar);
  });
  group.userData.exit = new THREE.Vector3(0.77, 0.6, -0.2).normalize();
  return group;
}

/* ---------- Plate ---------- */
function plateTexture() {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#EFE7D8';
  ctx.fillRect(0, 0, w, h);
  // rim glaze breaking to brown at the lip (v ≈ 0.5–0.66 along the profile)
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, 'rgba(0,0,0,0)');
  g.addColorStop(0.44, 'rgba(0,0,0,0)');
  g.addColorStop(0.52, 'rgba(120,78,46,0.55)');
  g.addColorStop(0.58, 'rgba(92,58,34,0.95)');
  g.addColorStop(0.66, 'rgba(120,80,48,0.6)');
  g.addColorStop(0.74, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i += 1) {
    const x = (i * 7919) % w;
    const y = (i * 104729) % h;
    const r = ((i * 31) % 10) / 10 * 1.4 + 0.3;
    ctx.fillStyle = `rgba(70,52,38,${0.18 + ((i * 13) % 10) / 30})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function createPlate() {
  const profile = [
    [0.001, 0], [0.8, 0], [1.5, 0.005], [1.8, 0.04], [2.05, 0.12], [2.25, 0.22], [2.38, 0.29],
    [2.43, 0.305], [2.46, 0.275], [2.37, 0.2], [2.1, 0.06], [1.7, -0.06], [1.3, -0.1], [0.001, -0.1],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(profile, 96);
  const mat = new THREE.MeshPhysicalMaterial({
    map: plateTexture(),
    roughness: 0.32,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
    side: THREE.DoubleSide,
  });
  const plate = new THREE.Mesh(geo, mat);
  plate.position.y = -0.02;
  return plate;
}

/* ---------- Soft shadows ---------- */
function blobTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(60,34,16,0.75)');
  g.addColorStop(0.55, 'rgba(60,34,16,0.32)');
  g.addColorStop(1, 'rgba(60,34,16,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShadow(radius, opacity) {
  const mat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.userData.baseOpacity = opacity;
  mesh.renderOrder = -1;
  return mesh;
}
