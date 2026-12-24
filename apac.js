import * as T from './assets/three.module.js';

export const zh = {
  'Rizal Monument': '黎刹纪念碑',
  'Museum of Islamic Art': '伊斯兰艺术博物馆',
  'Sheikh Zayed Grand Mosque': '谢赫扎耶德大清真寺',
  'Penang Bridge & Komtar': '槟威大桥与光大摩天楼',
  'Big Buddha & Old Town': '普吉大佛与老街',
  'Story Bridge': '故事桥',
  'Cardboard Cathedral': '纸板大教堂',
};

const gold = 0xffcc71;
const amber = 0xff9236;
const ice = 0x97ebff;
const ivory = 0xffe6b2;
const red = 0xe44427;

const dark = 0x192139;
const teal = 0x267172;
const ochre = 0xc26a40;
const brick = 0xb44229;
const cream = 0xf1cc90;
const grey = 0x828da2;
const marble = 0xf2efe9;
const limestone = 0xe8d5b5;
const water = 0x16324a;
const steel = 0x5c7391;
const foliage = 0x264a3e;
const warmTube = 0xd8a468;

const EMISSIVE = new Set([gold, amber, ice, ivory, red]);
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 8, 6);
const cylCache = new Map();

function getCyl(sides) {
  let g = cylCache.get(sides);
  if (!g) {
    g = new T.CylinderGeometry(1, 1, 1, sides);
    cylCache.set(sides, g);
  }
  return g;
}

export function apac(name) {
  const group = new T.Group();
  const batches = [[], []];
  const tints = [[], []];
  const axis = new T.Vector3(0, 1, 0);
  const scratch = new T.Vector3();
  const pose = new T.Object3D();

  function add(geo, x, y, z, w, h, d, c, rotation = 0) {
    const b = EMISSIVE.has(c) ? 1 : 0;
    const rgb = new T.Color(c);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (typeof rotation === 'number') pose.rotation.set(0, 0, rotation);
    else if (rotation.isEuler) pose.rotation.copy(rotation);
    else pose.quaternion.setFromUnitVectors(axis, rotation);
    pose.updateMatrix();
    const p = geo.attributes.position;
    const count = geo.index ? geo.index.count : p.count;
    for (let n = 0; n < count; n++) {
      scratch.fromBufferAttribute(p, geo.index ? geo.index.getX(n) : n).applyMatrix4(pose.matrix);
      batches[b].push(scratch.x, scratch.y, scratch.z);
      tints[b].push(rgb.r, rgb.g, rgb.b);
    }
  }

  const box = (x, y, z, w, h, d, c, rz = 0) => add(cube, x, y + h / 2, z, w, h, d, c, rz);
  const orb = (x, y, z, rx, ry, rz, c) => add(ball, x, y, z, rx, ry, rz, c);
  const cyl = (x, y, z, r, h, c, sides = 10) => add(getCyl(sides), x, y + h / 2, z, r, h, r, c);

  function coneOrTaper(x, y, z, rBot, rTop, h, c, sides = 8, rotY = 0) {
    const g = new T.CylinderGeometry(rTop, rBot, 1, sides);
    add(g, x, y + h / 2, z, 1, h, 1, c, new T.Euler(0, rotY, 0));
  }

  function line(a, b, w, c) {
    const va = new T.Vector3(...a);
    const vb = new T.Vector3(...b);
    const v = vb.sub(va);
    const len = v.length();
    if (len < 1e-5) return;
    add(cube, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, len, w, c, v.normalize());
  }

  function tri(a, b, cPt, col) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...cPt], 3));
    add(g, 0, 0, 0, 1, 1, 1, col);
  }

  function arch(x, y, z, w, h, d, c = dark) {
    const r = w / 2;
    if (h > r) box(x, y, z, w, h - r, d, c);
    orb(x, y + Math.max(0, h - r), z, r, r, d * 0.55, c);
  }

  function star(x, y, z, r, col = gold) {
    box(x, y - r, z, r * 0.42, r * 2, r * 0.3, col);
    box(x - r * 0.01, y - r * 0.21, z, r * 2, r * 0.42, r * 0.3, col);
    box(x, y - r * 0.72, z, r * 0.36, r * 1.44, r * 0.28, col, Math.PI / 4);
    box(x, y - r * 0.72, z, r * 0.36, r * 1.44, r * 0.28, col, -Math.PI / 4);
  }

  function dome(x, y, z, r, col = marble, finial = gold) {
    cyl(x, y, z, r * 0.8, r * 0.45, col, 8);
    cyl(x, y + r * 0.42, z, r * 0.88, r * 0.12, finial, 8);
    orb(x, y + r * 0.98, z, r, r * 0.88, r, col);
    coneOrTaper(x, y + r * 1.45, z, r * 0.72, 0.04 * r, r * 0.65, col, 8);
    coneOrTaper(x, y + r * 2.05, z, 0.08 * r, 0.02, r * 0.55, finial, 5);
    box(x, y + r * 2.45, z, 0.22 * r, 0.22 * r, 0.22 * r, finial);
  }

  function minaret(x, y, z, r, h, col = marble) {
    box(x, y, z, r * 2.3, r * 2.2, r * 2.3, col);
    coneOrTaper(x, y + r * 2.2, z, r * 0.95, r * 0.68, h, col, 8);
    for (const f of [0.28, 0.62, 0.92]) {
      cyl(x, y + r * 2.2 + h * f, z, r * 1.18, 0.22, gold, 8);
    }
    cyl(x, y + r * 2.2 + h, z, r * 0.82, r * 1.1, col, 8);
    dome(x, y + r * 2.2 + h + r * 1.1, z, r * 0.88, col, gold);
  }

  if (name === 'manila') {
    // Rizal Monument: stepped granite plinth, flanking heritage stone colonnade,
    // Rizal statue silhouette, tall tapering obelisk, and 3 glowing golden stars.
    box(0, 0, 0, 18.5, 0.9, 8.2, dark);
    box(0, 0.9, 0, 16.2, 0.7, 6.8, grey);
    // Ceremonial front steps
    for (let j = 0; j < 4; j++) {
      box(0, j * 0.36, 3.6 + (3 - j) * 0.45, 7.6 + (3 - j) * 0.8, 0.36, 0.5, j % 2 ? grey : cream);
    }
    // Flanking heritage colonnade wings
    for (const side of [-1, 1]) {
      const cx = side * 6.4;
      box(cx, 1.6, -0.4, 5.2, 0.55, 2.8, cream);
      for (let k = 0; k < 4; k++) {
        const px = cx - 1.8 + k * 1.2;
        cyl(px, 2.15, 0.35, 0.24, 3.6, marble, 8);
        cyl(px, 2.15, -1.1, 0.24, 3.6, marble, 8);
        if (k < 3) box(px + 0.6, 2.2, 0.35, 0.28, 0.5, 0.28, amber);
      }
      box(cx, 5.75, -0.4, 5.5, 0.55, 2.9, cream);
      box(cx, 6.3, -0.4, 5.1, 0.32, 2.5, gold);
    }
    // Central granite plinth
    box(0, 1.6, 0, 6.2, 1.5, 4.4, grey);
    box(0, 3.1, 0, 4.4, 2.2, 3.4, cream);
    box(0, 5.3, 0, 3.3, 0.45, 3.3, gold);
    // Rizal statue silhouette in front of the plinth
    box(0, 3.2, 2.05, 1.15, 1.1, 0.85, dark);
    cyl(0, 4.3, 2.05, 0.36, 1.5, dark, 8);
    orb(0, 6.05, 2.05, 0.3, 0.34, 0.3, dark);
    box(0, 4.3, 1.72, 1.4, 1.8, 0.12, amber);
    // Tall slender tapering granite obelisk
    coneOrTaper(0, 5.75, 0, 1.48, 0.52, 15.8, limestone, 4, Math.PI / 4);
    coneOrTaper(0, 21.55, 0, 0.52, 0.04, 1.75, gold, 4, Math.PI / 4);
    // Vertical warm lighting ribs on obelisk corners
    for (const s of [-1, 1]) {
      line([s * 0.98, 5.9, 0.72], [s * 0.35, 21.4, 0.32], 0.09, gold);
    }
    // 3 glowing golden stars crowning the apex
    star(0, 24.15, 0.1, 0.42, gold);
    star(-1.05, 23.35, 0.1, 0.34, gold);
    star(1.05, 23.35, 0.1, 0.34, gold);
  } else if (name === 'doha') {
    // Museum of Islamic Art: waterfront plaza + stepped geometric ivory limestone cubes
    // stacking inward like a desert fortress + tall glowing central arched oculus window.
    box(0, 0, 0, 22, 0.5, 11.5, water);
    box(0, 0.5, 5.5, 22, 0.12, 0.28, ice);
    box(0, 0.5, -0.3, 17.6, 1.5, 8.6, limestone);
    // Flanking courtyard colonnade wings
    for (const s of [-1, 1]) {
      box(s * 8.2, 2.0, -0.6, 4.2, 3.6, 5.2, limestone);
      for (let k = -1; k <= 1; k++) {
        arch(s * 8.2 + k * 1.15, 2.2, 2.05, 0.72, 2.1, 0.22, amber);
      }
      box(s * 8.2, 5.6, -0.6, 4.45, 0.28, 5.45, gold);
    }
    // Stepped geometric fortress cubes stacking inward
    const tiers = [
      [13.6, 5.0, 6.8, limestone],
      [10.2, 4.4, 5.5, marble],
      [7.2, 4.0, 4.4, limestone],
      [4.6, 3.6, 3.6, marble],
    ];
    let cy = 2.0;
    for (let idx = 0; idx < tiers.length; idx++) {
      const [w, h, d, col] = tiers[idx];
      box(0, cy, -0.4, w, h, d, col);
      // Chamfered corner buttresses
      for (const s of [-1, 1]) {
        box(s * (w / 2 - 0.35), cy, d / 2 - 0.25, 0.9, h * 0.96, 0.9, idx % 2 ? limestone : cream);
      }
      box(0, cy + h - 0.22, -0.4, w + 0.25, 0.22, d + 0.25, gold);
      cy += h;
    }
    // Top parapet crown
    box(0, cy, -0.4, 3.4, 0.95, 2.8, limestone);
    box(0, cy + 0.95, -0.4, 3.7, 0.24, 3.1, gold);
    // Tall glowing central arched oculus window on the front atrium
    box(0, 2.4, 3.1, 4.2, 11.4, 0.4, dark);
    arch(0, 2.6, 3.35, 3.1, 10.6, 0.25, ivory);
    // Vertical dark mullions inside the tall glazed atrium
    for (const mx of [-0.95, 0, 0.95]) {
      box(mx, 2.6, 3.52, 0.14, 8.6, 0.12, dark);
    }
    // Glowing oculus ring
    orb(0, 12.6, 3.48, 1.32, 1.32, 0.22, gold);
    orb(0, 12.6, 3.62, 0.88, 0.88, 0.2, ivory);
    // Warm quay lights
    for (let x = -7.5; x <= 7.5; x += 2.5) {
      box(x, 0.7, 4.15, 0.24, 0.65, 0.24, amber);
    }
  } else if (name === 'abu-dhabi') {
    // Sheikh Zayed Grand Mosque: white marble terrace, courtyard arches,
    // central towering onion dome, flanking domes, and 4 slender corner minarets.
    box(0, 0, 0, 22.5, 0.45, 11.5, water);
    box(0, 0.45, 5.5, 22.5, 0.12, 0.25, ice);
    box(0, 0.45, 0, 21.0, 1.45, 9.8, marble);
    box(0, 1.9, 0, 21.3, 0.2, 10.0, gold);
    // Main prayer hall & flanking arcade wings
    box(0, 2.1, -0.5, 12.2, 6.2, 6.4, marble);
    for (const s of [-1, 1]) {
      box(s * 7.8, 2.1, -0.3, 4.8, 4.4, 5.4, marble);
      box(s * 7.8, 6.5, -0.3, 5.0, 0.2, 5.6, gold);
      for (let k = -1; k <= 1; k++) {
        arch(s * 7.8 + k * 1.35, 2.3, 2.48, 0.92, 2.8, 0.2, amber);
      }
      dome(s * 7.8, 6.7, -0.3, 1.25, marble, gold);
      dome(s * 4.2, 8.3, -0.5, 1.72, marble, gold);
    }
    // Warm lit courtyard arches on main facade
    for (const ax of [-4.5, -2.7, 2.7, 4.5]) {
      arch(ax, 2.3, 2.78, 1.15, 3.6, 0.24, amber);
    }
    // Central grand iwan portal
    box(0, 2.1, 2.55, 3.8, 7.2, 1.2, marble);
    arch(0, 2.4, 3.2, 2.4, 5.6, 0.24, gold);
    box(0, 9.3, 2.55, 4.1, 0.25, 1.35, gold);
    // Central towering onion dome
    dome(0, 8.3, -0.5, 3.15, marble, gold);
    // 4 crisp slender corner minarets
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        minaret(sx * 9.8, 2.1, sz * 3.5, 0.62, 17.5, marble);
      }
    }
  } else if (name === 'penang') {
    // Penang Bridge & Komtar: twin cable-stayed H-pylon bridge towers with golden fan cables
    // across water beside the tall cylindrical 65-story Komtar tower.
    box(0, 0, 0, 24.5, 0.45, 9.5, water);
    box(0, 0.45, 4.55, 24.5, 0.12, 0.25, ice);
    // Bridge piers & highway deck
    for (const px of [-10.2, -6.8, -2.5, 1.8]) {
      box(px, 0.45, 0, 0.9, 3.4, 2.4, grey);
    }
    box(-3.8, 3.85, 0, 16.5, 0.55, 2.4, grey);
    box(-3.8, 4.4, 0, 16.5, 0.12, 2.48, ice);
    for (let x = -11.2; x <= 3.6; x += 1.65) {
      box(x, 4.45, 1.05, 0.16, 0.5, 0.16, gold);
    }
    // Twin cable-stayed H-pylon bridge towers
    for (const tx of [-6.8, 1.8]) {
      for (const sz of [-1.05, 1.05]) {
        coneOrTaper(tx, 0.45, sz, 0.45, 0.28, 17.6, cream, 4, Math.PI / 4);
      }
      box(tx, 7.6, 0, 0.55, 0.65, 2.2, grey);
      box(tx, 14.2, 0, 0.5, 0.7, 2.1, cream);
      box(tx, 18.05, 0, 0.62, 0.42, 2.3, gold);
      // Golden fan cables sweeping to the deck
      for (let k = 1; k <= 5; k++) {
        const yTop = 12.2 + k * 1.08;
        const dx = k * 0.78;
        for (const sz of [-0.95, 0.95]) {
          line([tx, yTop, sz], [tx - dx, 4.4, sz], 0.06, gold);
          line([tx, yTop, sz], [tx + dx, 4.4, sz], 0.06, gold);
        }
      }
    }
    // Distinctive tall cylindrical 65-story Komtar tower
    const kx = 8.4;
    const kz = -1.6;
    box(kx, 0.45, kz, 5.2, 3.0, 4.6, dark);
    box(kx, 1.8, kz + 2.32, 4.4, 0.65, 0.15, amber);
    cyl(kx, 3.45, kz, 1.92, 19.2, steel, 14);
    for (let f = 0; f < 10; f++) {
      const fy = 4.6 + f * 1.75;
      cyl(kx, fy, kz, 1.96, 0.24, f % 2 === 0 ? ice : gold, 14);
    }
    // Iconic stepped crown & spire
    cyl(kx, 22.65, kz, 1.45, 0.95, cream, 12);
    cyl(kx, 23.6, kz, 1.55, 0.22, gold, 12);
    coneOrTaper(kx, 23.82, kz, 0.16, 0.03, 1.6, gold, 6);
  } else if (name === 'phuket') {
    // Big Buddha & Old Town: sweeping hillside terrace with golden-ivory seated Big Buddha
    // above colorful Sino-Portuguese shophouse gables with warm lantern arches.
    box(0, 0, 0, 21.5, 0.5, 11.0, dark);
    // Sweeping terraced hillside
    box(0, 0.5, -2.0, 19.5, 2.8, 6.2, foliage);
    box(0, 3.3, -2.2, 14.8, 3.2, 5.2, foliage);
    box(0, 6.5, -2.4, 10.2, 3.2, 4.2, foliage);
    box(0, 9.7, -2.5, 7.2, 1.1, 3.8, cream);
    // Ceremonial hillside staircase
    for (let s = 0; s < 8; s++) {
      box(0, 3.2 + s * 0.85, 0.8 - s * 0.32, 2.8 - s * 0.1, 0.85, 0.6, limestone);
      if (s % 2 === 0) {
        box(-1.35 + s * 0.05, 4.05 + s * 0.85, 0.8 - s * 0.32, 0.2, 0.4, 0.2, gold);
        box(1.35 - s * 0.05, 4.05 + s * 0.85, 0.8 - s * 0.32, 0.2, 0.4, 0.2, gold);
      }
    }
    // Serene seated Big Buddha silhouette
    const bz = -2.5;
    cyl(0, 10.8, bz, 2.95, 0.95, gold, 10);
    cyl(0, 11.75, bz, 2.55, 0.65, ivory, 10);
    // Cross-legged base & torso
    orb(0, 12.85, bz, 2.65, 1.15, 1.75, marble);
    coneOrTaper(0, 13.4, bz, 1.85, 1.32, 4.1, marble, 8);
    // Shoulders, folded arms, head & ushnisha flame
    orb(-1.55, 16.5, bz, 0.72, 0.9, 0.72, marble);
    orb(1.55, 16.5, bz, 0.72, 0.9, 0.72, marble);
    orb(0, 18.75, bz, 1.12, 1.3, 1.12, marble);
    coneOrTaper(0, 20.0, bz, 0.44, 0.05, 1.85, gold, 6);
    // Subtle golden halo behind head
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * Math.PI;
      box(Math.cos(a) * 2.05, 18.55 + Math.sin(a) * 2.05, bz - 0.8, 0.34, 0.34, 0.24, gold);
    }
    // Colorful Sino-Portuguese shophouse gables in foreground
    const palette = [ochre, teal, brick, cream, steel];
    for (let idx = 0; idx < 5; idx++) {
      const sx = -7.2 + idx * 3.6;
      const sz = 2.6;
      const col = palette[idx];
      box(sx, 0.5, sz, 3.35, 4.3, 2.6, col);
      // Warm lantern arch on ground floor
      arch(sx, 0.7, sz + 1.35, 1.55, 2.0, 0.2, amber);
      // Upper shuttered windows
      for (const wx of [-0.75, 0.75]) {
        box(sx + wx, 3.1, sz + 1.34, 0.62, 1.05, 0.12, ivory);
      }
      // Stepped gable & pitched roof
      box(sx, 4.8, sz + 1.15, 3.5, 0.45, 0.35, cream);
      coneOrTaper(sx, 5.25, sz, 1.9, 0.25, 1.4, brick, 4, Math.PI / 4);
      orb(sx, 6.75, sz, 0.16, 0.2, 0.16, gold);
    }
  } else if (name === 'brisbane') {
    // Story Bridge: steel cantilever truss bridge with twin symmetrical peaked main towers,
    // diagonal truss lattice, and glowing gold/cyan night-lit arches.
    box(0, 0, 0, 24.5, 0.45, 9.0, water);
    box(0, 0.45, 4.3, 24.5, 0.12, 0.24, ice);
    // Masonry anchor piers & main tower piers
    for (const ax of [-10.8, 10.8]) {
      box(ax, 0.45, 0, 2.4, 4.0, 3.4, limestone);
    }
    for (const tx of [-4.8, 4.8]) {
      box(tx, 0.45, 0, 2.0, 3.8, 3.2, grey);
    }
    // Bridge deck & night lights
    box(0, 3.9, 0, 23.6, 0.55, 2.8, grey);
    box(0, 4.45, 1.35, 23.6, 0.12, 0.14, ice);
    for (let x = -10.5; x <= 10.5; x += 2.1) {
      box(x, 4.45, -1.2, 0.18, 0.45, 0.18, gold);
    }
    // Cantilever truss profile points (x -> y)
    const upperProfile = [
      [-10.8, 7.6],
      [-7.8, 12.2],
      [-4.8, 19.6],
      [-2.4, 12.8],
      [0, 8.6],
      [2.4, 12.8],
      [4.8, 19.6],
      [7.8, 12.2],
      [10.8, 7.6],
    ];
    for (const sz of [-1.25, 1.25]) {
      // Main vertical tower chords at x = +-4.8
      for (const tx of [-4.8, 4.8]) {
        line([tx, 4.2, sz], [tx, 19.6, sz], 0.34, steel);
      }
      // Upper truss chords + glowing gold/ice accents
      for (let k = 0; k < upperProfile.length - 1; k++) {
        const [x1, y1] = upperProfile[k];
        const [x2, y2] = upperProfile[k + 1];
        line([x1, y1, sz], [x2, y2, sz], 0.24, steel);
        line([x1, y1 + 0.16, sz], [x2, y2 + 0.16, sz], 0.09, k % 2 ? ice : gold);
        // Vertical & diagonal Warren truss members to deck
        line([x1, 4.3, sz], [x1, y1, sz], 0.18, grey);
        line([x1, 4.3, sz], [x2, y2, sz], 0.15, grey);
        line([x1, y1, sz], [x2, 4.3, sz], 0.15, grey);
      }
      line([10.8, 4.3, sz], [10.8, 7.6, sz], 0.18, grey);
    }
    // Cross-bracing between front & back trusses + tower peak beacons
    for (const [x, y] of upperProfile) {
      line([x, y, -1.25], [x, y, 1.25], 0.18, steel);
    }
    for (const tx of [-4.8, 4.8]) {
      orb(tx, 19.95, 0, 0.28, 0.28, 0.28, gold);
    }
  } else if (name === 'christchurch') {
    // Cardboard Cathedral: luminous A-frame triangular pitched cathedral with glowing
    // warm ribbed tube roof & stained-glass triangular facade.
    box(0, 0, 0, 19.0, 0.7, 13.0, grey);
    // Flanking shipping-container side walls
    for (const s of [-1, 1]) {
      box(s * 6.35, 0.7, -0.3, 2.1, 2.6, 9.6, teal);
      box(s * 6.35, 3.3, -0.3, 2.2, 0.2, 9.8, cream);
    }
    // Main A-frame pitched roof shell (matte inner/outer planes)
    const apexY = 19.6;
    const baseW = 6.2;
    const zFront = 4.5;
    const zBack = -5.1;
    // Left and right roof slopes
    for (const s of [-1, 1]) {
      const b1 = [s * baseW, 2.6, zFront];
      const b2 = [s * baseW, 2.6, zBack];
      const t1 = [0, apexY, zFront];
      const t2 = [0, apexY, zBack];
      tri(b1, b2, t1, warmTube);
      tri(b2, t2, t1, warmTube);
    }
    // Glowing warm ribbed cardboard-tube roof ribs & light strips
    for (let k = 0; k <= 10; k++) {
      const z = zBack + (k / 10) * (zFront - zBack);
      for (const s of [-1, 1]) {
        line([s * (baseW + 0.12), 2.6, z], [0, apexY + 0.15, z], 0.26, cream);
        if (k < 10) {
          line([s * (baseW + 0.05), 2.6, z + 0.48], [0, apexY + 0.05, z + 0.48], 0.11, amber);
        }
      }
    }
    // Ridge beam
    line([0, apexY + 0.18, zBack - 0.1], [0, apexY + 0.18, zFront + 0.1], 0.3, gold);
    // Triangular front stained-glass facade
    tri([-5.4, 2.6, zFront + 0.05], [5.4, 2.6, zFront + 0.05], [0, 18.6, zFront + 0.05], dark);
    // Geometric stained-glass triangles
    const glassColors = [gold, amber, ice, red, ivory];
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y0 = 3.0 + (r / rows) * 14.8;
      const y1 = 3.0 + ((r + 1) / rows) * 14.8;
      const w0 = 4.9 * (1 - r / rows);
      const w1 = 4.9 * (1 - (r + 1) / rows);
      const cols = rows - r;
      for (let c = 0; c < cols; c++) {
        const xL0 = -w0 + (2 * w0 * c) / cols;
        const xR0 = -w0 + (2 * w0 * (c + 1)) / cols;
        const xM1 = cols > 1 ? -w1 + (2 * w1 * (c + 0.5)) / (cols - 1 || 1) : 0;
        const col = glassColors[(r * 3 + c) % glassColors.length];
        tri([xL0, y0, zFront + 0.16], [xR0, y0, zFront + 0.16], [xM1, y1, zFront + 0.16], col);
      }
    }
    // Glowing entrance portal & apex cross
    box(0, 0.7, zFront + 0.25, 2.4, 2.6, 0.3, ivory);
    box(0, apexY - 0.2, zFront + 0.22, 0.2, 1.5, 0.2, gold);
    box(0, apexY + 0.55, zFront + 0.22, 0.95, 0.2, 0.2, gold);
  }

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
          : new T.MeshStandardMaterial({ ...options, roughness: 0.8, emissive: 0x211927 }),
      ),
    );
  }

  return group;
}
