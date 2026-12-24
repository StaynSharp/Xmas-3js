import * as T from './assets/three.module.js';

export const zh = {
  'Canada Place': '加拿大广场',
  'Olympic Stadium Tower': '蒙特利尔奥林匹克体育场',
  'Zakim Bridge': '扎基姆大桥',
  'Freedom Tower': '自由塔',
  'Frost Bank Tower': '奥斯汀冰霜银行大厦',
  'Obelisco de Buenos Aires': '布宜诺斯艾利斯方尖碑',
  'Aloha Tower & Diamond Head': '阿罗哈塔与钻石山',
  'The STRAT Tower': '拉斯维加斯云霄塔',
};

const gold = 0xffcc71,
  amber = 0xff9236,
  ice = 0x97ebff,
  ivory = 0xffe6b2,
  red = 0xe44427,
  sailWhite = 0xf4f3e3,
  dark = 0x192139,
  slate = 0x2b3650,
  concrete = 0x7b869c,
  limestone = 0xd8cdb8,
  cream = 0xe6c896,
  terracotta = 0xc26a40,
  steel = 0x5c6f89,
  volcanic = 0x23293a;

const tau = Math.PI * 2;
const { cos, sin, abs, PI } = Math;

const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 10, 6);
const cylCache = new Map();
function getCyl(rt, rb, n) {
  const key = `${rt.toFixed(3)}_${rb.toFixed(3)}_${n}`;
  let g = cylCache.get(key);
  if (!g) {
    g = new T.CylinderGeometry(rt, rb, 1, n);
    cylCache.set(key, g);
  }
  return g;
}

const emissiveSet = new Set([gold, amber, ice, ivory, red, sailWhite]);

export function americas(name) {
  const group = new T.Group();
  const batches = [[], []];
  const tints = [[], []];
  const axis = new T.Vector3(0, 1, 0);
  const scratch = new T.Vector3();
  const pose = new T.Object3D();

  function add(geo, x, y, z, w, h, d, c, rotation = 0) {
    const b = emissiveSet.has(c) ? 1 : 0;
    const rgb = new T.Color(c);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (typeof rotation === 'number') {
      pose.rotation.set(0, 0, rotation);
    } else if (Array.isArray(rotation)) {
      pose.rotation.set(rotation[0], rotation[1], rotation[2]);
    } else {
      pose.quaternion.setFromUnitVectors(axis, rotation);
    }
    pose.updateMatrix();
    const p = geo.attributes.position;
    const idx = geo.index;
    const count = idx ? idx.count : p.count;
    for (let n = 0; n < count; n++) {
      scratch.fromBufferAttribute(p, idx ? idx.getX(n) : n).applyMatrix4(pose.matrix);
      batches[b].push(scratch.x, scratch.y, scratch.z);
      tints[b].push(rgb.r, rgb.g, rgb.b);
    }
  }

  const box = (x, y, z, w, h, d, c, rot = 0) => add(cube, x, y + h / 2, z, w, h, d, c, rot);
  const orb = (x, y, z, r, h, c) => add(ball, x, y, z, r, h, r, c);
  const round = (x, y, z, rb, rt, h, c, n = 16, depth = 1, rot = 0) =>
    add(getCyl(rt, rb, n), x, y + h / 2, z, 1, h, depth, c, rot);

  function line(a, b, w, c) {
    const p = new T.Vector3(...a);
    const q = new T.Vector3(...b);
    const v = q.clone().sub(p);
    const len = v.length();
    if (len < 1e-5) return;
    add(cube, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, len, w, c, v.normalize());
  }

  function tri(a, b, c, color) {
    const batch = emissiveSet.has(color) ? 1 : 0;
    const rgb = new T.Color(color);
    batches[batch].push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) tints[batch].push(rgb.r, rgb.g, rgb.b);
  }

  function quad(a, b, c, d, color) {
    tri(a, b, c, color);
    tri(a, c, d, color);
  }

  function panel(x, y, z, w, h, cols, rows, lit = gold, d = 0.08) {
    for (let j = 0; j < cols; j++) {
      for (let k = 0; k < rows; k++) {
        const xx = x + w * ((j + 0.5) / cols - 0.5);
        const yy = y + (k + 0.22) * (h / rows);
        box(xx, yy, z, (w / cols) * 0.52, (h / rows) * 0.58, d, (j + 3 * k) % 7 === 2 ? dark : lit);
      }
    }
  }

  function vancouver() {
    // Waterfront pier deck & harbour pilings
    box(0, 0, 0.5, 22, 1.3, 8.2, dark);
    box(0, 1.3, 0.5, 22.3, 0.28, 8.5, slate);
    box(0, 1.35, 4.78, 22.2, 0.14, 0.12, amber);
    box(0, 0.2, 4.65, 22, 0.1, 0.1, ice);
    for (let i = -9; i <= 9; i += 2) {
      box(i, 1.58, 4.5, 0.12, 0.45, 0.12, gold);
    }

    // 5 iconic white glowing fabric sails of Canada Place
    const sailXs = [-7.2, -3.6, 0, 3.6, 7.2];
    for (let s = 0; s < sailXs.length; s++) {
      const sx = sailXs[s];
      const peakY = s === 2 ? 13.6 : s === 1 || s === 3 ? 12.8 : 11.8;
      const baseY = 1.6;
      const hw = 1.65;
      const hd = 2.6;
      const cz = 1.3;

      // Central mast & glowing finial
      line([sx, baseY, cz], [sx, peakY + 0.7, cz], 0.12, steel);
      orb(sx, peakY + 0.85, cz, 0.16, 0.16, gold);

      // Swept 4-quadrant hyperbolic tented sail with curved ribs
      const corners = [
        [sx - hw, baseY + 0.4, cz + hd],
        [sx + hw, baseY + 0.4, cz + hd],
        [sx + hw, baseY + 0.4, cz - hd],
        [sx - hw, baseY + 0.4, cz - hd],
      ];
      const mids = [
        [sx, baseY + 1.5, cz + hd * 0.92],
        [sx + hw * 0.92, baseY + 1.5, cz],
        [sx, baseY + 1.5, cz - hd * 0.92],
        [sx - hw * 0.92, baseY + 1.5, cz],
      ];
      const peak = [sx, peakY, cz];

      for (let q = 0; q < 4; q++) {
        const c1 = corners[q];
        const m = mids[q];
        const c2 = corners[(q + 1) % 4];
        // Subdivide each sail lobe for crisp curved sheen
        const mid1 = [
          (c1[0] + peak[0]) * 0.5,
          (c1[1] + peak[1]) * 0.5 - 0.55,
          (c1[2] + peak[2]) * 0.5,
        ];
        const midM = [
          (m[0] + peak[0]) * 0.5,
          (m[1] + peak[1]) * 0.5 - 0.25,
          (m[2] + peak[2]) * 0.5,
        ];
        const mid2 = [
          (c2[0] + peak[0]) * 0.5,
          (c2[1] + peak[1]) * 0.5 - 0.55,
          (c2[2] + peak[2]) * 0.5,
        ];
        quad(c1, m, midM, mid1, sailWhite);
        quad(m, c2, mid2, midM, ivory);
        tri(mid1, midM, peak, sailWhite);
        tri(midM, mid2, peak, ivory);
        line(c1, peak, 0.06, ice);
      }
    }

    // Harbour skyline backdrop towers
    const towers = [
      [-8.5, -4.2, 3.2, 13.5, 2.6, 3, 5],
      [-4.2, -4.6, 3.6, 17.5, 3.0, 3, 6],
      [0.4, -5.0, 3.8, 19.0, 3.2, 3, 7],
      [5.0, -4.5, 3.4, 16.0, 2.8, 3, 6],
      [9.0, -4.1, 3.0, 12.5, 2.5, 3, 4],
    ];
    for (const [tx, tz, tw, th, td, cols, rows] of towers) {
      box(tx, 1.3, tz, tw, th - 1.3, td, slate);
      panel(tx, 2.2, tz + td / 2 + 0.05, tw * 0.8, th - 3.0, cols, rows, ice);
      box(tx, th, tz, tw * 0.72, 0.45, td * 0.72, gold);
    }
  }

  function montreal() {
    // Oval Olympic Stadium bowl centered slightly left so the overhanging tower balances at x=0
    const ox = -1.6;
    const oz = 0;
    const rx = 8.4;
    const rz = 5.0;
    const bowlH = 4.2;

    round(ox, 0, oz, rx * 0.86, rx, bowlH, concrete, 36, rz / rx);
    round(ox, 2.0, oz, rx * 0.94, rx * 0.95, 0.22, ice, 36, rz / rx);
    round(ox, bowlH, oz, rx * 1.01, rx * 1.01, 0.28, amber, 36, rz / rx);

    // Exterior concrete ribs around the stadium
    for (let j = 0; j < 28; j++) {
      const a = (j * tau) / 28;
      const lx = ox + rx * 0.88 * cos(a);
      const lz = oz + rz * 0.88 * sin(a);
      const ux = ox + rx * 1.05 * cos(a);
      const uz = oz + rz * 1.05 * sin(a);
      line([lx, 0.15, lz], [ux, bowlH + 1.1, uz], 0.18, concrete);
      const ix = ox + rx * 0.68 * cos(a);
      const iz = oz + rz * 0.68 * sin(a);
      line([ux, bowlH + 1.1, uz], [ix, bowlH + 1.5, iz], 0.24, slate);
    }

    // Dramatic 45-degree inclined curved Olympic Tower soaring over the bowl
    const segs = 14;
    const spine = [];
    for (let k = 0; k <= segs; k++) {
      const t = k / segs;
      const y = t * 23.6;
      // Curves smoothly from vertical base at x=6.8 to ~45 deg overhang leaning left to x=-1.4
      const x = 6.8 - 8.2 * Math.pow(t, 1.45);
      const z = 0;
      const w = 3.0 - 1.3 * t;
      const d = 2.4 - 0.9 * t;
      spine.push([x, y, z, w, d]);
    }

    for (let k = 0; k < segs; k++) {
      const [x1, y1, z1, w1, d1] = spine[k];
      const [x2, y2, z2, w2, d2] = spine[k + 1];
      const p1 = [x1, y1, z1 + d1 * 0.5];
      const p2 = [x1 + w1 * 0.5, y1, z1];
      const p3 = [x1, y1, z1 - d1 * 0.5];
      const p4 = [x1 - w1 * 0.5, y1, z1];
      const q1 = [x2, y2, z2 + d2 * 0.5];
      const q2 = [x2 + w2 * 0.5, y2, z2];
      const q3 = [x2, y2, z2 - d2 * 0.5];
      const q4 = [x2 - w2 * 0.5, y2, z2];

      quad(p1, p2, q2, q1, concrete);
      quad(p2, p3, q3, q2, slate);
      quad(p3, p4, q4, q3, concrete);
      quad(p4, p1, q1, q4, slate);

      // Glowing vertical spine ribs
      line([p1[0], Math.max(p1[1], 0.08), p1[2]], q1, 0.11, gold);
      line([p4[0], Math.max(p4[1], 0.08), p4[2]], q4, 0.11, ivory);
    }

    // Observation deck & crown mast at the top of the inclined tower
    const [tx, ty, tz, tw, td] = spine[segs];
    box(tx, ty - 1.2, tz, tw * 1.25, 1.1, td * 1.25, ice);
    box(tx, ty, tz, tw * 0.9, 0.5, td * 0.9, gold);
    line([tx, ty + 0.5, tz], [tx - 0.3, 25.2, tz], 0.1, ivory);
    orb(tx - 0.3, 25.3, tz, 0.18, 0.18, red);

    // Suspension cables from upper tower to stadium roof ring
    for (let j = -3; j <= 3; j++) {
      const a = PI + j * 0.32;
      const rxPt = [ox + rx * 0.96 * cos(a), bowlH + 1.1, oz + rz * 0.96 * sin(a)];
      const anchor = spine[10 + (Math.abs(j) % 3)];
      line([anchor[0] - 0.5, anchor[1], anchor[2]], rxPt, 0.06, gold);
    }
  }

  function boston() {
    // River waterline & bridge piers
    box(0, 0, 0, 26, 0.2, 4.5, dark);
    box(0, 0.18, 2.2, 26, 0.08, 0.1, ice);
    box(0, 0.18, -2.2, 26, 0.08, 0.1, ice);

    const deckY = 5.4;
    // Bridge deck & glowing roadway edge ribbons
    box(0, deckY, 0, 26, 0.65, 3.3, concrete);
    box(0, deckY + 0.65, 1.62, 26, 0.12, 0.12, amber);
    box(0, deckY + 0.65, -1.62, 26, 0.12, 0.12, amber);

    // Piers under deck
    for (const px of [-10.5, -5.5, 5.5, 10.5]) {
      box(px, 0, 1.2, 0.9, deckY, 0.9, concrete);
      box(px, 0, -1.2, 0.9, deckY, 0.9, concrete);
    }

    // Twin inverted-Y cable-stayed towers
    for (const tx of [-5.5, 5.5]) {
      // Splayed lower legs from y=0 to y=12.0
      for (const s of [-1, 1]) {
        line([tx, 0.25, s * 2.3], [tx, 12.0, s * 0.35], 0.52, concrete);
        line([tx + 0.22, 0.2, s * 2.3], [tx + 0.22, 12.0, s * 0.35], 0.1, ice);
      }
      // Crossbeam at deck level
      box(tx, deckY - 0.3, 0, 0.7, 0.6, 3.6, concrete);
      // Upper central pylon from y=11.6 to y=22.4
      round(tx, 11.6, 0, 0.58, 0.36, 10.8, concrete, 8, 1.1);
      // Floodlit upper pylon faces & spire
      box(tx, 12.0, 0.42, 0.22, 9.8, 0.12, ice);
      box(tx, 12.0, -0.42, 0.22, 9.8, 0.12, ice);
      round(tx, 22.4, 0, 0.34, 0.04, 1.1, gold, 8);
      orb(tx, 23.6, 0, 0.15, 0.15, ivory);

      // Taut illuminated golden fan cables on both sides of each tower
      const cableOffsets = [1.4, 2.5, 3.6, 4.7, 5.8, 6.9];
      for (let c = 0; c < cableOffsets.length; c++) {
        const dx = cableOffsets[c];
        const anchorY = 15.2 + c * 1.15;
        for (const dir of [-1, 1]) {
          const deckX = tx + dir * dx;
          if (abs(deckX) <= 12.8) {
            line([tx, anchorY, 0.25], [deckX, deckY + 0.65, 1.45], 0.055, gold);
            line([tx, anchorY, -0.25], [deckX, deckY + 0.65, -1.45], 0.055, ivory);
          }
        }
      }
    }
  }

  function miami() {
    // Mediterranean Revival stepped base & flanking wings
    box(0, 0, 0, 15.0, 1.0, 6.2, terracotta);
    box(0, 1.0, 0, 14.2, 3.6, 5.6, cream);
    for (const s of [-1, 1]) {
      box(s * 5.2, 4.6, 0, 3.8, 1.8, 4.8, cream);
      box(s * 5.2, 6.4, 0, 4.1, 0.45, 5.1, terracotta);
    }

    // Glowing arched loggia across the front facade
    for (let i = -2; i <= 2; i++) {
      const ax = i * 2.1;
      box(ax, 1.3, 2.82, 1.25, 2.1, 0.14, amber);
      orb(ax, 3.4, 2.82, 0.62, 0.62, gold);
      box(ax - 0.85, 1.0, 2.9, 0.28, 3.4, 0.28, cream);
    }
    box(2.1 * 2 + 0.85, 1.0, 2.9, 0.28, 3.4, 0.28, cream);

    // Main stepped terracotta-and-ivory tower shaft
    box(0, 4.6, 0, 4.8, 11.8, 4.8, cream);
    for (const sx of [-2.25, 2.25]) {
      for (const sz of [-2.25, 2.25]) {
        box(sx, 4.6, sz, 0.48, 11.8, 0.48, terracotta);
      }
    }
    // Vertical lit window strips & cornices
    panel(0, 5.5, 2.44, 3.2, 9.8, 3, 7, ivory);
    panel(0, 5.5, -2.44, 3.2, 9.8, 3, 7, gold);
    for (const cy of [8.2, 12.2, 16.4]) {
      box(0, cy, 0, 5.3, 0.35, 5.3, terracotta);
    }

    // Belfry / loggia stage
    box(0, 16.75, 0, 4.2, 2.2, 4.2, cream);
    for (const s of [-1, 1]) {
      box(s * 0.9, 17.0, 2.14, 0.95, 1.5, 0.12, gold);
      box(s * 0.9, 17.0, -2.14, 0.95, 1.5, 0.12, gold);
    }

    // Ornate octagonal cupola lantern
    round(0, 18.95, 0, 1.75, 1.75, 1.9, cream, 8);
    round(0, 19.3, 0, 1.82, 1.82, 1.1, gold, 8);
    round(0, 20.85, 0, 1.9, 1.25, 0.85, terracotta, 8);
    round(0, 21.7, 0, 1.05, 1.05, 1.0, ivory, 8);
    round(0, 22.7, 0, 1.1, 0.06, 1.05, terracotta, 8);
    orb(0, 23.95, 0, 0.18, 0.18, gold);
  }

  function austin() {
    // Frost Bank Tower (slightly right at x = 2.6)
    const fx = 2.6;
    box(fx, 0, 0, 6.6, 4.5, 5.4, dark);
    panel(fx, 0.6, 2.74, 5.6, 3.3, 6, 3, gold);

    // Stepped crystalline skyscraper shaft
    box(fx, 4.5, 0, 5.4, 9.2, 4.8, slate);
    panel(fx, 5.0, 2.44, 4.6, 8.2, 5, 8, ice);
    box(fx, 13.7, 0, 4.4, 4.6, 4.0, slate);
    panel(fx, 14.1, 2.04, 3.6, 3.8, 4, 4, ice);

    // Iconic glowing faceted "owl" crown peak (y = 18.3 to 25.0)
    const cy = 18.3;
    // Two flanking crystalline owl-ear gables
    for (const s of [-1, 1]) {
      const ex = fx + s * 1.45;
      box(ex, cy, 0, 1.45, 3.2, 3.0, slate);
      // Glowing diagonal faceted ear peak
      tri([ex - s * 0.7, cy + 3.2, 1.5], [ex + s * 0.7, cy + 3.2, 1.5], [ex + s * 0.3, cy + 4.8, 0], ice);
      tri([ex - s * 0.7, cy + 3.2, -1.5], [ex + s * 0.7, cy + 3.2, -1.5], [ex + s * 0.3, cy + 4.8, 0], ice);
      line([ex - s * 0.7, cy + 3.2, 1.5], [ex + s * 0.3, cy + 4.8, 0], 0.1, ivory);
      line([ex + s * 0.7, cy + 3.2, 1.5], [ex + s * 0.3, cy + 4.8, 0], 0.1, ivory);
    }
    // Central taller faceted crystalline peak
    box(fx, cy, 0, 2.2, 4.0, 3.4, ice);
    const pBase = cy + 4.0;
    const pTop = [fx, 25.0, 0];
    const pts = [
      [fx - 1.1, pBase, 1.7],
      [fx + 1.1, pBase, 1.7],
      [fx + 1.1, pBase, -1.7],
      [fx - 1.1, pBase, -1.7],
    ];
    for (let k = 0; k < 4; k++) {
      tri(pts[k], pts[(k + 1) % 4], pTop, k % 2 ? ivory : ice);
      line(pts[k], pTop, 0.09, gold);
    }

    // Flanking Texas State Capitol limestone dome (x = -6.0)
    const kx = -6.0;
    box(kx, 0, 0, 9.6, 4.8, 4.4, limestone);
    panel(kx - 2.8, 0.8, 2.24, 2.6, 3.2, 3, 2, amber);
    panel(kx + 2.8, 0.8, 2.24, 2.6, 3.2, 3, 2, amber);
    box(kx, 0, 0.4, 3.0, 5.4, 4.6, limestone);
    box(kx, 5.4, 0.4, 3.3, 0.7, 4.8, cream);
    // Drum, ribbed dome, lantern & star
    round(kx, 4.8, 0, 2.1, 2.1, 2.6, limestone, 16);
    round(kx, 5.6, 0, 2.15, 2.15, 0.9, gold, 16);
    orb(kx, 8.1, 0, 2.0, 1.9, limestone);
    round(kx, 9.8, 0, 0.55, 0.45, 1.4, ivory, 12);
    round(kx, 11.2, 0, 0.5, 0.05, 1.4, gold, 12);
    orb(kx, 12.8, 0, 0.2, 0.2, gold);
  }

  function buenosAires() {
    // Plaza de la República base & broad avenue light ribbons
    box(0, 0, 0, 22, 0.45, 12, dark);
    round(0, 0.45, 0, 6.2, 5.8, 0.65, slate, 24);
    round(0, 1.1, 0, 5.9, 5.9, 0.14, amber, 24);

    // Broad avenue light ribbons radiating along Avenida 9 de Julio & Corrientes
    for (const z of [-4.4, -2.2, 2.2, 4.4]) {
      box(0, 0.48, z, 21.6, 0.1, 0.22, abs(z) > 3 ? amber : gold);
    }
    for (const s of [-1, 1]) {
      box(s * 8.6, 0.45, -3.5, 3.6, 4.8, 3.4, slate);
      panel(s * 8.6, 1.0, -1.75, 2.8, 3.6, 3, 4, ivory);
    }

    // Stepped classical obelisk pedestal
    box(0, 1.1, 0, 3.4, 1.4, 3.4, cream);
    box(0, 2.5, 0, 2.8, 0.6, 2.8, limestone);

    // Tall slender ivory-lit classical obelisk shaft (y = 3.1 to 23.4)
    round(0, 3.1, 0, 1.65, 0.92, 20.3, limestone, 4, 1, [0, PI / 4, 0]);
    // Warm ivory/gold uplight corner strips
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        line([sx * 1.12, 3.1, sz * 1.12], [sx * 0.62, 23.4, sz * 0.62], 0.08, ivory);
      }
    }
    // Iconic upper observation windows on the 4 faces
    for (const s of [-1, 1]) {
      box(0, 21.6, s * 0.72, 0.42, 0.7, 0.12, gold);
      box(s * 0.72, 21.6, 0, 0.12, 0.7, 0.42, gold);
    }

    // Pyramidal apex (y = 23.4 to 26.0)
    round(0, 23.4, 0, 0.92, 0.02, 2.6, ivory, 4, 1, [0, PI / 4, 0]);
    orb(0, 26.05, 0, 0.14, 0.14, gold);
  }

  function honolulu() {
    // Sweeping dark volcanic ridge of Diamond Head in the background
    const ridgePts = [
      [-13.0, 0, -4.5],
      [-11.2, 5.5, -4.2],
      [-8.5, 11.8, -3.8],
      [-6.2, 15.2, -3.6], // Main crater peak
      [-3.2, 12.2, -3.4],
      [-0.5, 10.2, -3.5], // Crater saddle
      [2.8, 11.6, -3.8],
      [6.2, 8.0, -4.2],
      [10.5, 3.5, -4.5],
      [13.0, 0, -4.8],
    ];
    for (let i = 0; i < ridgePts.length - 1; i++) {
      const a = ridgePts[i];
      const b = ridgePts[i + 1];
      const fa = [a[0], 0, a[2] + 2.6];
      const fb = [b[0], 0, b[2] + 2.6];
      const ba = [a[0], 0, a[2] - 2.2];
      const bb = [b[0], 0, b[2] - 2.2];
      quad(fa, fb, b, a, volcanic);
      quad(a, b, bb, ba, dark);
      line([a[0], Math.max(a[1], 0.06), a[2]], [b[0], Math.max(b[1], 0.06), b[2]], 0.09, slate);
    }

    // Waterfront pier & Aloha Tower foreground (x = 3.2, z = 1.6)
    const tx = 3.2;
    const tz = 1.6;
    box(0, 0, tz, 18.0, 0.4, 5.0, dark);
    box(0, 0.4, tz + 2.5, 18.0, 0.1, 0.1, ice);
    box(tx, 0.4, tz, 7.2, 2.8, 3.6, cream);
    panel(tx, 0.8, tz + 1.84, 5.8, 2.0, 5, 2, amber);

    // Art Deco Aloha Tower shaft
    box(tx, 3.2, tz, 2.9, 12.0, 2.9, limestone);
    for (const s of [-1, 1]) {
      box(tx + s * 0.65, 4.2, tz + 1.48, 0.3, 9.8, 0.1, gold);
      box(tx + s * 0.65, 4.2, tz - 1.48, 0.3, 9.8, 0.1, gold);
    }

    // Glowing 4-sided clock face gallery (y = 15.2 to 18.4)
    box(tx, 15.2, tz, 3.4, 3.2, 3.4, cream);
    box(tx, 15.0, tz, 3.8, 0.3, 3.8, terracotta);
    box(tx, 18.4, tz, 3.8, 0.3, 3.8, terracotta);
    for (const [dx, dz, rw, rd] of [
      [0, 1.75, 1.35, 0.12],
      [0, -1.75, 1.35, 0.12],
      [1.75, 0, 0.12, 1.35],
      [-1.75, 0, 0.12, 1.35],
    ]) {
      add(ball, tx + dx, 16.8, tz + dz, rw, 1.35, rd, ivory);
      box(tx + dx, 16.8, tz + dz, rw * 0.12, 0.7, rd * 1.2, dark);
    }

    // Hipped terracotta roof & golden beacon lantern (y = 18.7 to 22.0)
    round(tx, 18.7, tz, 2.55, 0.2, 2.2, terracotta, 4, 1, [0, PI / 4, 0]);
    round(tx, 20.8, tz, 0.35, 0.2, 0.85, gold, 8);
    orb(tx, 21.85, tz, 0.2, 0.2, ivory);
  }

  function lasVegas() {
    // Strip casino podium with neon marquee ribbons
    box(0, 0, 0, 12.6, 2.3, 6.0, dark);
    box(0, 2.3, 0, 13.0, 0.32, 6.4, slate);
    box(0, 2.1, 3.08, 12.6, 0.16, 0.12, amber);
    box(0, 1.4, 3.08, 12.2, 0.14, 0.12, red);
    panel(0, 0.4, 3.04, 10.6, 1.0, 8, 1, gold);

    // 3-legged flared concrete tower rising from y=2.6 to y=9.0
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg * tau) / 3 + PI / 6;
      const segs = 6;
      for (let k = 0; k < segs; k++) {
        const t1 = k / segs;
        const t2 = (k + 1) / segs;
        const y1 = 2.6 + t1 * 6.4;
        const y2 = 2.6 + t2 * 6.4;
        const r1 = 3.2 * (1 - 0.72 * Math.pow(t1, 0.75));
        const r2 = 3.2 * (1 - 0.72 * Math.pow(t2, 0.75));
        line([r1 * cos(a), y1, r1 * sin(a)], [r2 * cos(a), y2, r2 * sin(a)], 0.56 - 0.18 * t1, concrete);
        line([r1 * cos(a), y1, r1 * sin(a)], [r2 * cos(a), y2, r2 * sin(a)], 0.12, ice);
      }
    }

    // Ultra-slender central triangular/3-ribbed shaft (y=8.8 to y=18.5)
    round(0, 8.8, 0, 0.95, 0.76, 9.7, concrete, 6);
    for (let leg = 0; leg < 3; leg++) {
      const a = (leg * tau) / 3 + PI / 6;
      line([0.92 * cos(a), 8.8, 0.92 * sin(a)], [0.74 * cos(a), 18.5, 0.74 * sin(a)], 0.1, gold);
    }

    // Wide glowing circular observation pod (y=18.5 to y=21.9)
    round(0, 18.5, 0, 1.0, 3.1, 1.1, slate, 24);
    round(0, 19.6, 0, 3.15, 3.45, 0.95, ice, 24);
    round(0, 20.55, 0, 3.45, 3.0, 0.55, amber, 24);
    round(0, 21.1, 0, 3.0, 1.4, 0.8, concrete, 24);
    round(0, 20.5, 0, 3.52, 3.52, 0.14, red, 24);

    // Tall needle spire (y=21.9 to y=27.2)
    round(0, 21.9, 0, 0.65, 0.22, 2.4, steel, 8);
    round(0, 24.3, 0, 0.2, 0.04, 2.8, ivory, 8);
    orb(0, 27.15, 0, 0.16, 0.16, red);
  }

  const builders = {
    vancouver,
    montreal,
    boston,
    miami,
    austin,
    'buenos-aires': buenosAires,
    honolulu,
    'las-vegas': lasVegas,
  };

  const fn = builders[name];
  if (fn) fn();

  for (const b of [0, 1]) {
    if (!batches[b].length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(batches[b], 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(tints[b], 3));
    geo.computeVertexNormals();
    const options = { vertexColors: true, side: T.DoubleSide };
    group.add(
      new T.Mesh(
        geo,
        b
          ? new T.MeshBasicMaterial(options)
          : new T.MeshStandardMaterial({
              ...options,
              roughness: 0.78,
              metalness: 0.15,
              emissive: 0x1a1626,
            }),
      ),
    );
  }

  return group;
}
