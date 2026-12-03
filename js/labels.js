// Italic callouts with leader lines that track ingredients mid-air during the ballet.
import * as THREE from 'three';

const SVG_NS = 'http://www.w3.org/2000/svg';

const LABELS = Object.freeze([
  { key: 'sprouts', text: 'Bean sprouts', side: 'left' },
  { key: 'egg', text: 'Wok egg', side: 'left' },
  { key: 'noodles', text: 'Rice noodles', side: 'left' },
  { key: 'lime', text: 'Fresh lime', side: 'right' },
  { key: 'peanuts', text: 'Roasted peanuts', side: 'right' },
  { key: 'chilli', text: 'Bird-eye chilli', side: 'right' },
  { key: 'shrimp', text: 'Tiger shrimp', side: 'right' },
]);

// position within its own column, used to stagger the reveal
const columnIndex = (l, i) => (l.side === 'left' ? i : i - 3);
const COLUMN_X = 3.2; // group-local x of the label columns
const GAP = 10;

export function createCallouts(root, anchors) {
  const svg = root.querySelector('.callouts__lines');
  const entries = LABELS.filter((l) => anchors[l.key]).map((l, i) => {
    const el = document.createElement('span');
    el.className = 'callout';
    el.textContent = l.text;
    root.appendChild(el);
    const line = document.createElementNS(SVG_NS, 'polyline');
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('r', '2.2');
    svg.append(line, dot);
    return { ...l, el, line, dot, order: columnIndex(l, i), width: 0, anchor: anchors[l.key] };
  });

  const measure = () => entries.forEach((e) => { e.width = e.el.offsetWidth; });
  measure();
  if (document.fonts) document.fonts.ready.then(measure).catch(() => {});

  const world = new THREE.Vector3();
  const column = new THREE.Vector3();

  const toScreen = (v, camera, w, h) => {
    v.project(camera);
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
  };

  /** Called each frame with the dish group so columns follow its position and scale. */
  function update(visibility, camera, group, size) {
    root.style.visibility = visibility > 0.001 ? 'visible' : 'hidden';
    if (visibility <= 0.001) return;
    const { width: w, height: h } = size;
    const margin = Math.max(14, w * 0.03);

    entries.forEach((e) => {
      const local = Math.min(1, Math.max(0, visibility * 1.6 - e.order * 0.15));
      e.anchor.getWorldPosition(world);
      const target = toScreen(world.clone(), camera, w, h);
      const sign = e.side === 'left' ? -1 : 1;
      column.set(sign * COLUMN_X, 0, 0).applyMatrix4(group.matrixWorld);
      const colX = toScreen(column, camera, w, h).x;

      const edge = e.side === 'left'
        ? Math.max(margin + e.width, Math.min(colX, target.x - 40))
        : Math.min(w - margin - e.width, Math.max(colX, target.x + 40));
      const x = e.side === 'left' ? edge - e.width : edge;
      const y = target.y - 36;

      e.el.style.opacity = local.toFixed(3);
      e.el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + (1 - local) * 10).toFixed(1)}px, 0)`;

      const startX = e.side === 'left' ? edge + 2 : edge - 2;
      const startY = y + 28;
      const endX = target.x - sign * GAP;
      const drawX = startX + (endX - startX) * local;
      const drawY = startY + (target.y - startY) * local;
      const textStart = e.side === 'left' ? x : x + e.width;
      e.line.setAttribute('points', [
        `${textStart.toFixed(1)},${startY.toFixed(1)}`,
        `${startX.toFixed(1)},${startY.toFixed(1)}`,
        `${drawX.toFixed(1)},${drawY.toFixed(1)}`,
      ].join(' '));
      e.line.style.opacity = local.toFixed(3);
      e.dot.setAttribute('cx', endX.toFixed(1));
      e.dot.setAttribute('cy', target.y.toFixed(1));
      e.dot.style.opacity = (local > 0.95 ? 1 : 0).toString();
    });
  }

  return { update, measure };
}
