// Analytic miniatures. Coordinates are relative to the snow village, not survey measurements.
import * as T from './assets/three.module.js';

export const zh = {
  130: '帕特农神庙',
  131: '老城桥塔',
  132: '圣母教堂',
  133: '贝伦塔',
  134: '天空塔',
  135: '国家纪念碑',
};

const gold = 0xffcc71, amber = 0xff9236, ice = 0x97ebff, ivory = 0xffe6b2, red = 0xe44427,
  dark = 0x192139, slate = 0x35425c, teal = 0x267172, copper = 0x3e8c84,
  brick = 0xb44229, cream = 0xf1cc90, marble = 0xede3d2,
  stone = 0xb8ad98, grey = 0x828da2, rock = 0x5c5852;
const tau = Math.PI * 2, { cos, sin } = Math;
const cube = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 8, 6);
const halfArc = (() => {
  const pos = [], seg = 5;
  for (let k = 0; k < seg; k++) {
    const a0 = k * Math.PI / seg, a1 = (k + 1) * Math.PI / seg;
    const x0 = cos(a0), y0 = sin(a0), x1 = cos(a1), y1 = sin(a1);
    pos.push(0, 0, 0.5, x0, y0, 0.5, x1, y1, 0.5);
    pos.push(0, 0, -0.5, x1, y1, -0.5, x0, y0, -0.5);
    pos.push(x0, y0, 0.5, x0, y0, -0.5, x1, y1, -0.5, x0, y0, 0.5, x1, y1, -0.5, x1, y1, 0.5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  return g;
})();

// Bake colours and transforms into two draw calls, regardless of the number of windows.
export function build(i) {
  const group = new T.Group(), batches = [[], []], tints = [[], []];
  const axis = new T.Vector3(0, 1, 0), scratch = new T.Vector3(), pose = new T.Object3D();

  function add(geo, x, y, z, w, h, d, c, rotation = 0) {
    const b = [gold, amber, ice, ivory, red].includes(c) ? 1 : 0, rgb = new T.Color(c);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (typeof rotation === 'number') pose.rotation.set(0, 0, rotation);
    else pose.quaternion.setFromUnitVectors(axis, rotation);
    pose.updateMatrix();
    const p = geo.attributes.position;
    for (let n = 0; n < (geo.index?.count ?? p.count); n++) {
      scratch.fromBufferAttribute(p, geo.index ? geo.index.getX(n) : n).applyMatrix4(pose.matrix);
      batches[b].push(scratch.x, scratch.y, scratch.z);
      tints[b].push(rgb.r, rgb.g, rgb.b);
    }
  }

  const box = (x, y, z, w, h, d, c, rz = 0) => add(cube, x, y + h / 2, z, w, h, d, c, rz);
  const orb = (x, y, z, r, h, c) => add(ball, x, y, z, r, h, r, c);

  function round(x, y, z, r, rt, h, c, n = 12, depth = 1) {
    add(new T.CylinderGeometry(rt, r, 1, n), x, y + h / 2, z, 1, h, depth, c);
  }

  function line(a, b, w, c) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const len = v.length();
    if (len < 1e-6) return;
    add(cube, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, len, w, c, v.normalize());
  }

  function arch(x, y, z, w, h, d, c = dark) {
    const r = Math.min(w / 2, h * 0.65);
    box(x, y, z, w, Math.max(0.05, h - r), d, c);
    add(halfArc, x, y + Math.max(0.05, h - r), z, w / 2, r, d, c);
  }

  // Axis-aligned square frustum (bottom width wb x db, top width wt x dt, height h).
  function frustum(x, y, z, wb, db, wt, dt, h, c) {
    const hw0 = wb / 2, hd0 = db / 2, hw1 = wt / 2, hd1 = dt / 2;
    const y0 = y, y1 = y + h;
    const v = [
      [-hw0, y0,  hd0], [ hw0, y0,  hd0], [ hw0, y0, -hd0], [-hw0, y0, -hd0],
      [-hw1, y1,  hd1], [ hw1, y1,  hd1], [ hw1, y1, -hd1], [-hw1, y1, -hd1],
    ];
    const faces = [
      [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
      [4, 5, 6, 7], [3, 2, 1, 0],
    ];
    const pos = [];
    for (const [a, b, c0, d] of faces) {
      pos.push(...v[a], ...v[b], ...v[c0], ...v[a], ...v[c0], ...v[d]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    add(geo, x, 0, z, 1, 1, 1, c);
  }

  // Triangular gable prism extruded along Z (width w, height h, depth d).
  function gableZ(x, y, z, w, h, d, c) {
    const hw = w / 2, hd = d / 2;
    const v = [
      [-hw, 0,  hd], [ hw, 0,  hd], [0, h,  hd],
      [-hw, 0, -hd], [ hw, 0, -hd], [0, h, -hd],
    ];
    const pos = [
      ...v[0], ...v[1], ...v[2],
      ...v[4], ...v[3], ...v[5],
      ...v[0], ...v[2], ...v[5], ...v[0], ...v[5], ...v[3],
      ...v[1], ...v[4], ...v[5], ...v[1], ...v[5], ...v[2],
      ...v[0], ...v[3], ...v[4], ...v[0], ...v[4], ...v[1],
    ];
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    add(geo, x, y, z, 1, 1, 1, c);
  }

  if (i === 130) {
    // Athens — Parthenon on stepped Acropolis rock ridge
    box(0, 0, 0, 28, 1.3, 15, rock);
    box(-1.2, 1.3, 0.2, 25.5, 1.3, 13.4, rock);
    box(0.8, 2.6, -0.1, 23.5, 1.2, 12.2, stone);
    box(-9.8, 1.3, 4.2, 6.8, 1.5, 4.8, stone);
    box(9.6, 2.0, 3.8, 6.4, 1.4, 4.5, rock);
    // Warm floodlight wash along rock ridge edge
    for (let k = -3; k <= 3; k++) box(k * 3.4, 3.72, 5.95, 1.8, 0.16, 0.18, amber);

    // 3-stepped stylobate
    for (let s = 0; s < 3; s++) {
      box(0, 3.8 + s * 0.42, 0, 23.6 - s * 1.0, 0.42, 11.4 - s * 0.7, cream);
    }
    const colY = 5.06, colH = 6.9;

    // Inner cella sanctuary with warm floodlit glow
    box(0, colY, 0, 14.4, colH, 5.2, stone);
    box(0, colY + 0.6, 2.64, 3.2, 4.6, 0.12, gold);
    box(0, colY + 5.9, 0, 14.8, 0.55, 5.5, ivory);

    // 8 front & 8 back Doric columns + 3 intermediate columns per side
    for (let j = 0; j < 8; j++) {
      const cx = -9.45 + j * 2.7;
      for (const cz of [-4.25, 4.25]) {
        round(cx, colY, cz, 0.54, 0.42, colH, marble, 10);
        box(cx, colY + colH, cz, 1.22, 0.34, 1.22, cream);
      }
    }
    for (const cz of [-2.12, 0, 2.12]) {
      for (const cx of [-9.45, 9.45]) {
        round(cx, colY, cz, 0.54, 0.42, colH, marble, 10);
        box(cx, colY + colH, cz, 1.22, 0.34, 1.22, cream);
      }
    }

    // Horizontal architrave, triglyph frieze, and low-angle triangular pediment
    const entY = colY + colH + 0.34;
    box(0, entY, 0, 21.4, 0.72, 10.0, marble);
    box(0, entY + 0.72, 0, 21.8, 0.68, 10.3, cream);
    for (let j = -5; j <= 5; j++) box(j * 1.9, entY + 0.85, 5.18, 0.48, 0.42, 0.1, gold);

    const pedY = entY + 1.4;
    gableZ(0, pedY, 0, 22.2, 3.2, 10.4, marble);
    gableZ(0, pedY + 0.28, 0, 18.8, 2.4, 10.55, stone);
    // Illuminated pediment sculptures & apex acroterion
    for (let k = -3; k <= 3; k++) {
      const sh = 1.4 - Math.abs(k) * 0.28;
      box(k * 2.1, pedY + 0.36, 5.3, 0.85, sh, 0.16, ivory);
    }
    box(0, pedY + 3.15, 4.9, 1.1, 0.75, 0.5, gold);
  }

  else if (i === 131) {
    // Prague — Old Town Bridge Tower
    // Side bridge parapet wings & arch stubs
    for (const s of [-1, 1]) {
      box(s * 9.0, 0, 0, 8.6, 4.2, 6.2, stone);
      box(s * 9.0, 4.2, 2.8, 8.6, 0.85, 0.6, cream);
      box(s * 9.0, 4.2, -2.8, 8.6, 0.85, 0.6, cream);
      arch(s * 9.8, 0, 0, 4.0, 3.2, 6.4, dark);
      // Warm bridge lamps
      round(s * 7.6, 5.05, 2.8, 0.12, 0.1, 1.2, slate, 6);
      orb(s * 7.6, 6.4, 2.8, 0.28, 0.32, amber);
    }
    box(0, 0, 0, 9.6, 0.35, 6.6, grey);

    // Tower piers framing wide pointed-arch bridge gateway
    for (const s of [-1, 1]) {
      box(s * 3.15, 0.35, 0, 2.9, 5.2, 7.2, stone);
      box(s * 4.4, 0.35, 3.4, 0.65, 13.8, 0.65, cream);
      box(s * 4.4, 0.35, -3.4, 0.65, 13.8, 0.65, cream);
    }
    // Pointed arch haunches + hanging gateway lantern
    box(-1.6, 3.6, 0, 1.6, 2.1, 7.0, stone, -0.45);
    box(1.6, 3.6, 0, 1.6, 2.1, 7.0, stone, 0.45);
    orb(0, 4.4, 0, 0.3, 0.36, amber);

    // Upper tower masonry body
    box(0, 5.4, 0, 9.1, 8.8, 7.1, stone);
    box(0, 5.4, 3.58, 2.6, 1.4, 0.18, gold); // royal crest plaque

    // Ornate glowing arched upper gallery windows
    for (const wy of [7.3, 10.6]) {
      for (const wx of [-2.4, 0, 2.4]) {
        arch(wx, wy, 3.56, 1.35, 2.35, 0.18, slate);
        arch(wx, wy + 0.12, 3.62, 0.96, 1.95, 0.14, wy > 9 ? gold : ivory);
      }
      for (const wx of [-2.4, 0, 2.4]) {
        arch(wx, wy, -3.56, 1.1, 2.0, 0.18, gold);
      }
    }

    // Corbelled gallery ledge
    box(0, 14.1, 0, 9.8, 0.8, 7.8, cream);
    for (let k = -4; k <= 4; k++) box(k * 1.05, 14.4, 3.92, 0.36, 0.4, 0.12, amber);

    // Steep hipped slate roof
    frustum(0, 14.9, 0, 8.6, 6.8, 2.2, 0.45, 8.4, slate);
    box(0, 23.3, 0, 2.3, 0.35, 0.35, gold);
    for (const s of [-1, 1]) {
      round(s * 0.95, 23.6, 0, 0.08, 0.02, 1.2, gold, 6);
      orb(s * 0.95, 24.4, 0, 0.18, 0.18, gold);
    }

    // Four delicate corner spirelets with gilded finials
    for (const sx of [-4.2, 4.2]) {
      for (const sz of [-3.3, 3.3]) {
        round(sx, 14.7, sz, 0.54, 0.48, 3.1, stone, 8);
        round(sx, 17.8, sz, 0.62, 0.05, 3.9, slate, 8);
        round(sx, 21.6, sz, 0.07, 0.02, 0.9, gold, 6);
        orb(sx, 22.15, sz, 0.16, 0.16, gold);
      }
    }
  }

  else if (i === 132) {
    // Munich — Frauenkirche
    // Wide red-brick Gothic nave hall + steep dark pitched roof behind twin towers
    box(0, 0, -3.2, 14.6, 10.6, 8.4, brick);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const bz = -6.2 + k * 2.7;
        box(s * 7.45, 0, bz, 0.55, 10.2, 0.7, cream);
        arch(s * 7.32, 3.0, bz + 1.35, 0.85, 5.2, 0.16, amber);
      }
    }
    // Front nave gable & rose-lit lancets flanking the towers
    for (const sx of [-5.8, 5.8]) {
      arch(sx, 2.4, 1.02, 1.05, 5.8, 0.18, gold);
    }
    // Steep dark nave roof
    frustum(0, 10.6, -3.2, 15.0, 8.8, 12.2, 0.5, 5.8, slate);
    box(0, 16.4, -3.2, 12.4, 0.25, 0.25, copper);

    // Pair of tall twin brick bell towers right beside each other
    for (const tx of [-3.15, 3.15]) {
      const tz = 2.4;
      box(tx, 0, tz, 4.1, 18.2, 4.1, brick);
      // Cream corner pilasters & horizontal stringcourses
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        box(tx + sx * 1.92, 0, tz + sz * 1.92, 0.36, 18.2, 0.36, cream);
      }
      for (const sy of [5.5, 10.2, 14.6, 17.9]) {
        box(tx, sy, tz, 4.3, 0.32, 4.3, cream);
      }
      // Tall glowing Gothic belfry & facade windows
      arch(tx, 1.8, tz + 2.08, 1.35, 3.2, 0.16, amber);
      arch(tx, 6.4, tz + 2.08, 1.25, 3.2, 0.16, gold);
      arch(tx, 11.1, tz + 2.08, 1.3, 3.0, 0.16, ivory);
      arch(tx, 15.2, tz + 2.08, 1.5, 2.3, 0.16, gold);
      // Side & back belfry lights
      arch(tx, 15.2, tz - 2.08, 1.3, 2.2, 0.16, amber);
      arch(tx + (tx < 0 ? -2.08 : 2.08), 15.2, tz, 0.16, 2.2, 1.3, amber);

      // Octagonal drum + distinctive dark-teal/copper rounded onion dome (Welsch cap)
      round(tx, 18.2, tz, 1.85, 1.85, 1.1, cream, 8);
      orb(tx, 20.6, tz, 2.15, 1.85, copper);
      round(tx, 21.8, tz, 1.45, 0.18, 1.45, teal, 12);
      // Small gold tip finial
      round(tx, 23.2, tz, 0.12, 0.03, 1.5, gold, 8);
      orb(tx, 23.9, tz, 0.24, 0.24, gold);
    }
  }

  else if (i === 133) {
    // Lisbon — Belém Tower
    // Waterfront stone plinth
    box(0, 0, 1.6, 15.2, 0.55, 15.8, slate);

    // Low hexagonal waterfront bastion projecting toward +Z
    round(0, 0.55, 2.8, 6.5, 6.2, 3.6, stone, 6, 0.92);
    round(0, 4.15, 2.8, 6.45, 6.45, 0.35, cream, 6, 0.92);
    // Bastion battlements & cannon embrasure lights
    for (let k = 0; k < 12; k++) {
      const a = k * tau / 12;
      const bx = 5.6 * cos(a), bz = 2.8 + 5.1 * sin(a);
      box(bx, 4.5, bz, 0.72, 0.65, 0.72, cream);
      if (k % 2 === 0 && sin(a) > -0.2) box(bx * 1.02, 2.6, bz * 1.01, 0.45, 0.36, 0.3, amber);
    }
    // Corner Bartizan watch turrets on bastion
    for (const [bx, bz] of [[-5.6, 2.8], [5.6, 2.8], [-2.8, 7.2], [2.8, 7.2]]) {
      round(bx, 2.8, bz, 0.65, 0.65, 2.5, cream, 10);
      orb(bx, 5.4, bz, 0.72, 0.72, stone);
      round(bx, 6.05, bz, 0.08, 0.02, 0.6, gold, 6);
    }

    // Square limestone Manueline fortress tower
    box(0, 0.55, -2.2, 7.8, 18.8, 6.8, cream);
    for (const sy of [5.4, 8.4, 12.2, 16.0, 19.1]) {
      box(0, sy, -2.2, 8.2, 0.34, 7.2, stone);
    }

    // Warm lit arched loggia balcony windows along mid-level facade (+Z)
    box(0, 8.35, 1.8, 6.8, 0.42, 1.35, cream);
    for (let k = -2; k <= 2; k++) {
      arch(k * 1.22, 8.78, 1.24, 0.85, 2.35, 0.22, amber);
      round(k * 1.22 + 0.61, 8.78, 1.95, 0.1, 0.1, 2.1, marble, 6);
    }
    box(0, 11.1, 1.65, 6.6, 0.36, 1.1, stone);

    // Upper & lower Manueline arched windows
    for (const wx of [-1.9, 1.9]) {
      arch(wx, 13.0, 1.24, 1.0, 2.2, 0.18, gold);
      arch(wx, 16.6, 1.24, 0.9, 1.8, 0.18, ivory);
      arch(wx, 5.9, 1.24, 0.9, 1.8, 0.18, amber);
    }
    for (const sx of [-3.95, 3.95]) {
      arch(sx, 13.0, -2.2, 0.18, 2.1, 1.0, gold);
      arch(sx, 16.6, -2.2, 0.18, 1.7, 0.9, amber);
    }

    // Upper corner Bartizan turrets & crenellated battlements along roofline
    for (const sx of [-3.9, 3.9]) {
      for (const sz of [-5.5, 1.1]) {
        round(sx, 17.4, sz, 0.68, 0.68, 2.6, cream, 10);
        orb(sx, 20.1, sz, 0.76, 0.85, stone);
        round(sx, 20.85, sz, 0.08, 0.02, 0.75, gold, 6);
      }
    }
    for (let k = -2; k <= 2; k++) {
      box(k * 1.35, 19.4, 1.05, 0.72, 0.95, 0.45, cream);
      box(k * 1.35, 19.4, -5.45, 0.72, 0.95, 0.45, cream);
    }
    for (let k = -1; k <= 1; k++) {
      box(-3.75, 19.4, -2.2 + k * 1.6, 0.45, 0.95, 0.72, cream);
      box(3.75, 19.4, -2.2 + k * 1.6, 0.45, 0.95, 0.72, cream);
    }
  }

  else if (i === 134) {
    // Auckland — Sky Tower
    // Base plaza & glowing ring
    round(0, 0, 0, 5.2, 4.9, 0.9, slate, 18);
    round(0, 0.9, 0, 4.95, 4.95, 0.2, ice, 18);

    // 3 flaring angled leg fins bracing the base
    for (let j = 0; j < 3; j++) {
      const a = j * tau / 3 + Math.PI / 6;
      const x0 = 4.35 * cos(a), z0 = 4.35 * sin(a);
      const x1 = 1.05 * cos(a), z1 = 1.05 * sin(a);
      line([x0, 0.7, z0], [x1, 5.8, z1], 0.52, cream);
      line([x0 * 0.85, 0.7, z0 * 0.85], [x1 * 0.9, 4.8, z1 * 0.9], 0.22, ice);
    }

    // Ultra-slender cylindrical concrete shaft
    round(0, 0.8, 0, 1.02, 0.86, 14.8, cream, 14);
    for (const sx of [-0.88, 0.88]) {
      box(sx, 2.2, 0, 0.12, 12.6, 0.14, ice);
    }

    // Stacked dual-disc observation pod
    round(0, 15.35, 0, 0.88, 2.85, 0.95, grey, 18);
    // Main wider deck + glowing ring
    round(0, 16.3, 0, 2.95, 2.95, 0.72, cream, 20);
    round(0, 16.45, 0, 3.04, 3.04, 0.42, ice, 20);
    round(0, 16.58, 0, 3.08, 3.08, 0.14, gold, 20);
    // Upper narrow collar
    round(0, 17.02, 0, 1.72, 1.72, 0.85, grey, 16);
    round(0, 17.32, 0, 1.8, 1.8, 0.28, gold, 16);
    // Sloping crown
    round(0, 17.87, 0, 2.28, 0.92, 1.1, cream, 18);
    round(0, 18.02, 0, 2.1, 2.1, 0.2, ice, 18);

    // Tall needle spire with red/amber aviation light tip
    round(0, 18.97, 0, 0.48, 0.22, 2.4, grey, 10);
    round(0, 21.37, 0, 0.16, 0.04, 4.0, ivory, 8);
    orb(0, 23.6, 0, 0.18, 0.18, amber);
    orb(0, 25.45, 0, 0.26, 0.26, red);
  }

  else if (i === 135) {
    // Jakarta — National Monument (Monas)
    // Broad stepped white-marble plaza base
    box(0, 0, 0, 15.6, 0.65, 15.6, stone);
    box(0, 0.65, 0, 13.4, 0.6, 13.4, marble);

    // Elevated square goblet/cup base terrace (flares outward upward)
    frustum(0, 1.25, 0, 6.2, 6.2, 11.2, 11.2, 3.2, marble);
    box(0, 4.45, 0, 11.6, 0.48, 11.6, cream);
    // Warm uplight band under the goblet rim
    box(0, 4.25, 0, 10.8, 0.22, 10.8, amber);
    for (let k = -4; k <= 4; k++) {
      box(k * 1.25, 4.93, 5.65, 0.45, 0.36, 0.18, marble);
      box(k * 1.25, 4.93, -5.65, 0.45, 0.36, 0.18, marble);
    }

    // Tall crisp tapering white obelisk shaft
    frustum(0, 4.93, 0, 2.65, 2.65, 1.32, 1.32, 15.7, marble);
    // Crisp floodlit ivory edge ribs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      line([sx * 1.32, 5.0, sz * 1.32], [sx * 0.66, 20.6, sz * 0.66], 0.14, ivory);
    }

    // Top viewing platform flare
    frustum(0, 20.63, 0, 1.32, 1.32, 2.95, 2.95, 1.35, marble);
    box(0, 21.98, 0, 3.15, 0.45, 3.15, cream);
    box(0, 21.85, 0, 3.22, 0.22, 3.22, ice);

    // Bright sculptural golden flame
    round(0, 22.43, 0, 0.72, 0.88, 0.55, gold, 10);
    orb(0, 23.45, 0, 0.88, 1.05, gold);
    orb(0.24, 23.75, 0.14, 0.56, 0.88, amber);
    orb(-0.22, 23.85, -0.1, 0.52, 0.82, amber);
    round(0, 24.15, 0, 0.58, 0.06, 1.55, ivory, 10);
    round(0.18, 24.3, 0.1, 0.32, 0.04, 1.15, gold, 8);
  }

  for (const b of [0, 1]) {
    if (!batches[b].length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(batches[b], 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(tints[b], 3));
    geo.computeVertexNormals();
    const options = { vertexColors: true, side: T.DoubleSide };
    group.add(new T.Mesh(
      geo,
      b
        ? new T.MeshBasicMaterial(options)
        : new T.MeshStandardMaterial({ ...options, roughness: 0.8, emissive: 0x211927 })
    ));
  }

  return group;
}
