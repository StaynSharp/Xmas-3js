// Procedural Three.js skylines for Nordic & UK cities using the 2-draw-call merged BufferGeometry pattern.
import * as T from './assets/three.module.js';

export const zh = {
  'Stockholm City Hall': '斯德哥尔摩市政厅',
  'Oslo Opera House': '奥斯陆歌剧院',
  'Nyhavn & Round Tower': '新港与圆塔',
  'Helsinki Cathedral': '赫尔辛基大教堂',
  'Samuel Beckett Bridge': '塞缪尔·贝克特桥',
  'Beetham Tower': '比瑟姆塔',
  'Edinburgh Castle': '爱丁堡城堡',
};

const gold = 0xffcc71,
  amber = 0xff9236,
  ice = 0x97ebff,
  ivory = 0xffe6b2,
  red = 0xe44427;

const dark = 0x192139,
  slate = 0x263148,
  basalt = 0x232938,
  basaltHi = 0x333c4f,
  stone = 0x8e8474,
  granite = 0x6b7487,
  grey = 0x828da2,
  marble = 0xebf1f7,
  marbleShade = 0xd3deeb,
  white = 0xe7ecf2,
  cream = 0xf1cc90,
  brick = 0x9c392b,
  brickDark = 0x7d2c22,
  ochre = 0xd1863c,
  harbourBlue = 0x3c6f7e,
  sage = 0x547b69,
  teal = 0x2b7873,
  roofSlate = 0x3a4d5c;

const EMISSIVE = new Set([gold, amber, ice, ivory, red]);
const tau = Math.PI * 2;
const { cos, sin, PI } = Math;

const cubeGeo = new T.BoxGeometry();
const ballGeo = new T.SphereGeometry(1, 8, 6);
const cylCache = new Map();

function getCylGeo(rb, rt, n, openEnded = false) {
  const key = `${rb.toFixed(3)}:${rt.toFixed(3)}:${n}:${openEnded ? 1 : 0}`;
  let geo = cylCache.get(key);
  if (!geo) {
    geo = new T.CylinderGeometry(rt, rb, 1, n, 1, openEnded);
    cylCache.set(key, geo);
  }
  return geo;
}

function createBuilder() {
  const batches = [[], []];
  const tints = [[], []];
  const axis = new T.Vector3(0, 1, 0);
  const scratch = new T.Vector3();
  const pose = new T.Object3D();

  function add(geo, x, y, z, sx, sy, sz, color, rot = 0) {
    const b = EMISSIVE.has(color) ? 1 : 0;
    const rgb = new T.Color(color);
    pose.position.set(x, y, z);
    pose.scale.set(sx, sy, sz);
    if (typeof rot === 'number') {
      pose.rotation.set(0, 0, rot);
    } else if (Array.isArray(rot)) {
      pose.rotation.set(rot[0], rot[1], rot[2]);
    } else {
      pose.quaternion.setFromUnitVectors(axis, rot);
    }
    pose.updateMatrix();
    const pos = geo.attributes.position;
    const idx = geo.index;
    const count = idx ? idx.count : pos.count;
    for (let i = 0; i < count; i++) {
      scratch.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(pose.matrix);
      batches[b].push(scratch.x, scratch.y, scratch.z);
      tints[b].push(rgb.r, rgb.g, rgb.b);
    }
  }

  function box(x, y, z, w, h, d, c, rot = 0) {
    add(cubeGeo, x, y + h / 2, z, w, h, d, c, rot);
  }

  function orb(x, y, z, rx, ry, rz, c) {
    add(ballGeo, x, y, z, rx, ry, rz, c);
  }

  function cyl(x, y, z, rb, rt, h, c, n = 12, depthScale = 1, rot = 0) {
    const maxR = Math.max(rb, rt, 1e-4);
    const geo = getCylGeo(rb / maxR, rt / maxR, n);
    add(geo, x, y + h / 2, z, maxR, h, maxR * depthScale, c, rot);
  }

  function line(a, b, w, c, d = w) {
    const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = v.length();
    if (len < 1e-5) return;
    add(cubeGeo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, len, d, c, v.normalize());
  }

  function prism(points, z0, depth, c) {
    const shape = new T.Shape(points.map(([px, py]) => new T.Vector2(px, py)));
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    add(geo, 0, 0, z0 - depth / 2, 1, 1, 1, c);
  }

  function panel(x, y, z, w, h, cols, rows, lit = gold, d = 0.12) {
    for (let j = 0; j < cols; j++) {
      for (let k = 0; k < rows; k++) {
        const xx = x + w * ((j + 0.5) / cols - 0.5);
        const yy = y + (k + 0.22) * (h / rows);
        const c = (j + 3 * k) % 7 === 2 ? dark : lit;
        box(xx, yy, z, (w / cols) * 0.54, (h / rows) * 0.58, d, c);
      }
    }
  }

  function archWin(x, y, z, w, h, c = gold, d = 0.14) {
    const r = w / 2;
    box(x, y, z, w, Math.max(0.1, h - r), d, c);
    orb(x, y + Math.max(0.1, h - r), z, r, r, d * 0.6, c);
  }

  function finalize() {
    const group = new T.Group();
    let minY = Infinity;
    for (const arr of batches) {
      for (let i = 1; i < arr.length; i += 3) {
        if (arr[i] < minY) minY = arr[i];
      }
    }
    if (Number.isFinite(minY) && minY !== 0) {
      for (const arr of batches) {
        for (let i = 1; i < arr.length; i += 3) arr[i] -= minY;
      }
    }
    for (const b of [0, 1]) {
      if (!batches[b].length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(batches[b], 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(tints[b], 3));
      geo.computeVertexNormals();
      const options = { vertexColors: true, side: T.DoubleSide };
      const mat = b
        ? new T.MeshBasicMaterial(options)
        : new T.MeshStandardMaterial({ ...options, roughness: 0.8, emissive: 0x211927 });
      group.add(new T.Mesh(geo, mat));
    }
    return group;
  }

  return { add, box, orb, cyl, line, prism, panel, archWin, finalize };
}

function buildStockholm(b) {
  // Waterfront granite quay
  b.box(0, 0, 0, 21.5, 1.3, 6.4, dark);
  b.box(0, 1.3, 0, 21.7, 0.25, 6.6, granite);
  b.box(-1.5, 0.35, 3.22, 18.0, 0.14, 0.08, amber);

  // Main warm dark-red brick waterfront hall
  b.box(-2.2, 1.55, 0, 13.6, 8.2, 4.8, brick);
  b.box(-2.2, 9.55, 0, 13.9, 0.3, 5.1, brickDark);
  // Steep copper-slate pitched roof
  b.prism(
    [
      [-9.0, 9.85],
      [4.6, 9.85],
      [3.9, 12.1],
      [-8.3, 12.1],
    ],
    0,
    4.6,
    roofSlate
  );
  // Roof ridge flèche
  b.cyl(-2.2, 12.1, 0, 0.38, 0.22, 1.6, teal, 8);
  b.cyl(-2.2, 13.7, 0, 0.12, 0.02, 1.4, gold, 6);

  // Waterfront arcade (8 bays)
  for (let i = 0; i < 8; i++) {
    const ax = -7.8 + i * 1.6;
    b.archWin(ax, 1.6, 2.42, 1.05, 2.75, dark, 0.16);
    b.box(ax, 1.75, 2.38, 0.62, 1.9, 0.1, i % 2 === 0 ? amber : gold);
    b.box(ax + 0.8, 1.55, 2.46, 0.28, 3.2, 0.25, brickDark);
  }
  // Upper gallery windows
  b.panel(-2.2, 5.5, 2.44, 12.0, 2.9, 8, 2, gold, 0.12);

  // Left corner gable wing
  b.box(-8.4, 1.55, 0.3, 2.6, 9.2, 5.2, brickDark);
  b.prism(
    [
      [-9.7, 10.75],
      [-7.1, 10.75],
      [-8.4, 12.8],
    ],
    0.3,
    5.0,
    brick
  );
  b.archWin(-8.4, 6.2, 2.93, 0.9, 2.2, ivory, 0.12);

  // Soaring square corner bell tower (right)
  const tx = 6.2,
    tz = 0.2;
  b.box(tx, 1.55, tz, 3.8, 12.8, 3.8, brick);
  b.box(tx, 14.35, tz, 3.35, 4.4, 3.35, brickDark);
  b.box(tx, 14.2, tz, 3.95, 0.32, 3.95, granite);
  b.box(tx, 18.65, tz, 3.65, 0.35, 3.65, teal);

  // Vertical tower window slits & belfry arches
  for (let row = 0; row < 3; row++) {
    b.box(tx - 0.6, 4.8 + row * 3.1, tz + 1.92, 0.28, 1.6, 0.1, amber);
    b.box(tx + 0.6, 4.8 + row * 3.1, tz + 1.92, 0.28, 1.6, 0.1, gold);
  }
  b.archWin(tx - 0.65, 15.3, tz + 1.7, 0.72, 2.3, gold, 0.12);
  b.archWin(tx + 0.65, 15.3, tz + 1.7, 0.72, 2.3, ivory, 0.12);

  // Open copper lantern (8 pillars around glowing core)
  b.cyl(tx, 19.0, tz, 1.05, 0.95, 2.6, gold, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const px = tx + 1.38 * cos(a);
    const pz = tz + 1.38 * sin(a);
    b.cyl(px, 19.0, pz, 0.13, 0.11, 2.75, teal, 6);
  }
  // Ribbed copper lantern dome
  b.cyl(tx, 21.75, tz, 1.55, 1.35, 0.45, teal, 10);
  b.orb(tx, 22.4, tz, 1.28, 0.9, 1.28, teal);
  b.cyl(tx, 22.9, tz, 0.5, 0.16, 0.9, gold, 8);

  // Gleaming golden Three Crowns (Tre Kronor) spire
  b.cyl(tx, 23.6, tz, 0.11, 0.03, 2.5, gold, 6);
  b.orb(tx, 24.45, tz, 0.24, 0.16, 0.24, gold);
  b.orb(tx - 0.24, 25.05, tz, 0.18, 0.15, 0.18, gold);
  b.orb(tx + 0.24, 25.05, tz, 0.18, 0.15, 0.18, gold);
  b.orb(tx, 25.55, tz, 0.2, 0.18, 0.2, ivory);
}

function buildOslo(b) {
  // Fjord waterfront plinth
  b.box(0, 0, 0, 23.6, 0.9, 11.4, dark);
  b.box(0, 0.18, 5.74, 23.4, 0.14, 0.08, ice);
  b.box(-3.0, 0.9, 3.8, 16.5, 0.3, 3.4, marbleShade);

  // Iconic wide angled snow-white marble roof ramp
  b.prism(
    [
      [-11.4, 0.9],
      [8.6, 0.9],
      [8.6, 7.6],
      [0.2, 7.6],
      [-5.2, 4.4],
    ],
    -0.2,
    8.2,
    marble
  );
  // Secondary diagonal marble terrace fold on right side
  b.prism(
    [
      [2.2, 0.9],
      [11.4, 0.9],
      [11.4, 4.3],
      [6.4, 6.2],
      [2.2, 4.2],
    ],
    1.8,
    6.4,
    marbleShade
  );
  // Sculptural stepped marble terraces rising from the fjord
  for (let s = 0; s < 8; s++) {
    const sx = -10.8 + s * 1.45;
    const sy = 1.0 + s * 0.45;
    b.box(sx, sy, 4.55, 1.55, 0.22, 1.7, s % 2 === 0 ? marble : marbleShade);
  }
  // Crisp ice edge accent along the main ramp spine
  b.line([-11.3, 1.05, 3.92], [0.2, 7.68, 3.92], 0.12, ice);
  b.line([0.2, 7.68, 3.92], [8.6, 7.68, 3.92], 0.12, ice);
  b.line([2.2, 4.25, 5.02], [11.3, 0.98, 5.02], 0.1, ice);

  // Glowing glass curtain wall tucked beneath the lifted marble canopy
  b.box(2.8, 1.2, 3.85, 8.8, 6.1, 0.35, amber);
  b.box(2.8, 2.2, 3.95, 8.4, 4.5, 0.18, gold);
  for (let i = 0; i < 11; i++) {
    const mx = -1.4 + i * 0.84;
    b.box(mx, 1.2, 4.06, 0.11, 6.2, 0.16, dark);
  }
  for (const ty of [2.6, 4.1, 5.6]) {
    b.box(2.8, ty, 4.06, 8.8, 0.12, 0.16, dark);
  }

  // Tall fly-tower box behind
  b.box(2.2, 1.2, -2.5, 9.2, 16.8, 5.2, granite);
  b.box(2.2, 17.7, -2.5, 9.4, 0.35, 5.4, slate);
  // Vertical metallic relief fins & horizontal louvers on fly-tower
  for (let i = 0; i < 10; i++) {
    const fx = -1.85 + i * 0.9;
    b.box(fx, 7.8, 0.15, 0.2, 9.8, 0.22, grey);
  }
  for (let row = 0; row < 4; row++) {
    b.box(2.2, 9.2 + row * 2.1, 0.14, 8.8, 0.12, 0.14, slate);
  }
  // Upper beacon & cornice glow
  b.box(2.2, 17.25, 0.14, 8.8, 0.14, 0.1, ice);
  b.box(2.2, 13.5, 0.14, 8.8, 0.12, 0.1, ivory);
}

function buildCopenhagen(b) {
  // Canal granite quay
  b.box(0, 0, 0, 22.8, 1.2, 6.4, dark);
  b.box(0, 1.2, 0, 23.0, 0.24, 6.6, granite);
  b.box(0, 0.32, 3.24, 21.8, 0.14, 0.08, amber);

  // Row of colorful Danish canal townhouses flanking Rundetaarn
  const houses = [
    { x: -9.5, w: 2.3, h: 7.4, gh: 2.6, c: ochre, stepped: true },
    { x: -7.1, w: 2.3, h: 8.4, gh: 2.9, c: harbourBlue, stepped: false },
    { x: -4.7, w: 2.3, h: 7.8, gh: 2.5, c: cream, stepped: true },
    { x: -2.3, w: 2.3, h: 8.8, gh: 2.8, c: brick, stepped: false },
    { x: 5.5, w: 2.4, h: 8.2, gh: 2.7, c: sage, stepped: true },
    { x: 8.0, w: 2.4, h: 7.5, gh: 2.5, c: ochre, stepped: false },
  ];

  for (const h of houses) {
    b.box(h.x, 1.44, 0, h.w, h.h, 3.6, h.c);
    b.panel(h.x, 2.3, 1.82, h.w * 0.78, h.h - 1.4, 3, 3, gold, 0.1);
    const topY = 1.44 + h.h;
    if (h.stepped) {
      for (let s = 0; s < 3; s++) {
        const sw = h.w * (0.78 - s * 0.24);
        b.box(h.x, topY + s * (h.gh / 3), 0, sw, h.gh / 3, 3.4, h.c);
      }
    } else {
      b.prism(
        [
          [h.x - h.w / 2, topY],
          [h.x + h.w / 2, topY],
          [h.x, topY + h.gh],
        ],
        0,
        3.5,
        roofSlate
      );
    }
    // Glowing attic window
    b.box(h.x, topY + h.gh * 0.28, 1.78, 0.48, 0.68, 0.14, ivory);
  }

  // Tall cylindrical red-brick Rundetaarn (Round Tower)
  const rx = 1.6,
    rz = 0.15;
  b.cyl(rx, 1.44, rz, 2.55, 2.42, 16.5, brick, 16);
  // Classical cream cornice & balustrade deck
  b.cyl(rx, 17.94, rz, 2.72, 2.75, 0.48, cream, 16);
  b.cyl(rx, 18.42, rz, 2.65, 2.65, 0.52, dark, 16);
  // Spiral/vertical slit windows climbing the tower
  for (let i = 0; i < 6; i++) {
    const a = -0.85 + i * 0.34;
    const wx = rx + 2.46 * sin(a);
    const wz = rz + 2.46 * cos(a);
    b.box(wx, 4.0 + i * 2.15, wz, 0.34, 0.85, 0.16, gold);
  }
  // Observatory dome on top
  b.cyl(rx, 18.94, rz, 1.55, 1.5, 1.35, teal, 14);
  b.orb(rx, 20.3, rz, 1.5, 1.15, 1.5, teal);
  b.box(rx, 20.1, rz + 1.45, 0.32, 1.05, 0.22, ivory);
  b.cyl(rx, 21.35, rz, 0.08, 0.02, 0.85, gold, 6);
}

function buildHelsinki(b) {
  // Elevated granite stair plinth (Senate Square steps)
  b.box(0, 0, -0.5, 21.2, 4.4, 9.6, granite);
  for (let s = 0; s < 6; s++) {
    const y = s * 0.7;
    const w = 15.8 - s * 0.6;
    const z = 4.6 - s * 0.42;
    b.box(0, y, z, w, 0.7, 0.9, s % 2 === 0 ? granite : grey);
  }
  // Warm stair lanterns
  for (const sx of [-7.4, 7.4]) {
    b.cyl(sx, 0.7, 4.7, 0.12, 0.1, 1.4, dark, 6);
    b.orb(sx, 2.25, 4.7, 0.24, 0.28, 0.24, amber);
  }

  // Grand white neoclassical cruciform cathedral
  const base = 4.4;
  b.box(0, base, -0.5, 13.6, 7.6, 8.0, white);
  b.box(0, base, -0.5, 8.4, 7.6, 11.4, white);
  b.box(0, base + 7.4, -0.5, 14.0, 0.42, 8.4, marbleShade);

  // Front Corinthian portico + triangular pediment
  for (let i = 0; i < 6; i++) {
    const cx = -3.0 + i * 1.2;
    b.cyl(cx, base, 5.2, 0.22, 0.19, 6.2, white, 8);
  }
  b.prism(
    [
      [-3.8, base + 6.2],
      [3.8, base + 6.2],
      [0, base + 8.3],
    ],
    5.1,
    1.1,
    marbleShade
  );
  // Glowing sanctuary doors & side windows
  b.archWin(0, base + 0.2, 4.75, 1.4, 3.2, gold, 0.15);
  for (const sx of [-5.2, -3.9, 3.9, 5.2]) {
    b.archWin(sx, base + 2.1, 3.54, 0.72, 2.6, gold, 0.12);
  }

  // 4 corner domes
  for (const sx of [-4.6, 4.6]) {
    for (const sz of [-3.3, 2.3]) {
      b.cyl(sx, base + 7.8, sz, 1.05, 1.0, 1.75, white, 10);
      b.orb(sx, base + 9.6, sz, 1.02, 0.9, 1.02, teal);
      b.cyl(sx, base + 10.4, sz, 0.06, 0.02, 0.9, gold, 6);
    }
  }

  // Towering central drum dome & golden cross
  const drumBase = base + 7.8;
  b.cyl(0, drumBase, -0.5, 2.9, 2.8, 4.8, white, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.cyl(2.92 * cos(a), drumBase + 0.4, -0.5 + 2.92 * sin(a), 0.13, 0.11, 3.9, marbleShade, 6);
    if (i % 2 === 0) {
      b.box(2.75 * cos(a + 0.15), drumBase + 1.5, -0.5 + 2.75 * sin(a + 0.15), 0.36, 1.5, 0.36, ivory);
    }
  }
  b.cyl(0, drumBase + 4.8, -0.5, 3.05, 3.05, 0.45, marbleShade, 16);
  b.orb(0, drumBase + 5.3, -0.5, 2.8, 3.0, 2.8, teal);
  // Lantern cupola & golden cross
  b.cyl(0, drumBase + 8.1, -0.5, 0.65, 0.55, 1.5, gold, 10);
  b.cyl(0, drumBase + 9.6, -0.5, 0.09, 0.07, 2.1, gold, 6);
  b.box(0, drumBase + 10.9, -0.5, 1.15, 0.14, 0.14, gold);
}

function buildDublin(b) {
  // Liffey waterline & dark river piers
  b.box(0, 0, 0, 24.4, 0.22, 4.6, ice);
  for (const px of [-7.5, 5.5]) {
    b.box(px, 0.2, 0, 1.5, 3.1, 3.6, granite);
  }

  // Sleek dark river deck
  b.box(0, 3.2, 0, 25.0, 0.75, 4.2, dark);
  b.box(0, 3.95, 0, 25.0, 0.18, 4.35, slate);
  b.box(0, 3.45, 2.14, 24.8, 0.14, 0.08, amber);
  b.box(0, 4.08, 2.08, 24.8, 0.1, 0.06, ivory);

  // Sweeping curved white harp-shaped inclined steel pylon
  const spine = [
    [-4.8, 3.6],
    [-4.5, 6.8],
    [-3.7, 10.2],
    [-2.4, 13.6],
    [-0.6, 16.7],
    [1.6, 19.3],
    [3.8, 21.0],
  ];
  const innerChord = [
    [-3.3, 3.6],
    [-2.8, 6.4],
    [-1.9, 9.5],
    [-0.7, 12.6],
    [0.8, 15.6],
    [2.3, 18.4],
    [3.8, 21.0],
  ];

  for (let i = 0; i < spine.length - 1; i++) {
    const t = i / (spine.length - 1);
    const w = 0.68 - t * 0.34;
    b.line([spine[i][0], spine[i][1], 0], [spine[i + 1][0], spine[i + 1][1], 0], w, marble, 0.72);
    b.line(
      [innerChord[i][0], innerChord[i][1], 0],
      [innerChord[i + 1][0], innerChord[i + 1][1], 0],
      w * 0.75,
      marbleShade,
      0.56
    );
    b.line(
      [spine[i + 1][0], spine[i + 1][1], 0],
      [innerChord[i + 1][0], innerChord[i + 1][1], 0],
      0.2,
      marble
    );
  }
  // Subtle ice highlight on outer harp curve
  for (let i = 0; i < spine.length - 1; i++) {
    b.line([spine[i][0] - 0.36, spine[i][1], 0.25], [spine[i + 1][0] - 0.36, spine[i + 1][1], 0.25], 0.08, ice);
  }

  // Glowing golden fan cables spanning the deck
  for (let i = 0; i < 14; i++) {
    const t = (i + 1) / 14;
    const idx = Math.min(spine.length - 2, Math.floor(t * (spine.length - 1)));
    const local = t * (spine.length - 1) - idx;
    const ax = spine[idx][0] + (spine[idx + 1][0] - spine[idx][0]) * local;
    const ay = spine[idx][1] + (spine[idx + 1][1] - spine[idx][1]) * local;
    const deckX = -11.6 + i * 1.78;
    const c = i % 3 === 0 ? ivory : gold;
    b.line([ax, ay, 0.1], [deckX, 3.95, 1.85], 0.06, c);
    b.line([ax, ay, -0.1], [deckX, 3.95, -1.85], 0.06, c);
  }
}

function buildManchester(b) {
  // Podium base
  b.box(-0.4, 0, 0, 12.2, 3.1, 5.4, dark);
  b.box(-0.4, 3.0, 0, 12.4, 0.24, 5.6, granite);
  b.panel(-0.4, 0.4, 2.74, 10.6, 2.1, 8, 2, amber, 0.1);

  // Lower slender shaft
  b.box(-1.2, 3.24, 0, 5.4, 10.4, 3.8, slate);
  b.panel(-1.2, 3.9, 1.94, 4.8, 9.2, 5, 7, ice, 0.1);
  // Vertical mullions
  for (const mx of [-3.4, -2.3, -1.2, -0.1, 1.0]) {
    b.box(mx, 3.24, 1.96, 0.12, 10.4, 0.14, dark);
  }

  // Upper cantilevered shaft (cantilevers outward on +x side)
  b.box(0.55, 13.64, 0, 7.6, 10.3, 3.8, slate);
  // Glowing soffit under the cantilever overhang
  b.box(2.9, 13.56, 0, 2.8, 0.16, 3.7, amber);
  // Alternating warm gold & cool ice floor bands on upper tower
  for (let row = 0; row < 8; row++) {
    const wy = 14.3 + row * 1.18;
    b.box(0.55, wy, 1.94, 6.8, 0.56, 0.1, row % 2 === 0 ? gold : ice);
  }
  for (const mx of [-2.6, -1.0, 0.6, 2.2, 3.8]) {
    b.box(mx, 13.64, 1.96, 0.12, 10.3, 0.14, dark);
  }

  // Iconic glowing vertical roof blade fin
  b.box(3.35, 23.94, 0, 0.34, 3.55, 3.6, ivory);
  b.box(3.35, 23.94, 1.82, 0.36, 3.55, 0.14, ice);
  b.box(-1.1, 23.94, 0, 4.2, 0.45, 3.6, dark);
}

function buildEdinburgh(b) {
  // Rugged stepped dark volcanic basalt crag cliff (Castle Rock)
  b.prism(
    [
      [-11.2, 0],
      [11.4, 0],
      [9.6, 5.2],
      [7.4, 9.2],
      [5.4, 11.2],
      [-7.8, 11.5],
      [-9.8, 8.2],
      [-10.4, 3.9],
    ],
    0,
    7.8,
    basalt
  );
  // Secondary rocky crag buttresses for depth & angular shadow facets
  b.prism(
    [
      [-9.8, 0],
      [5.8, 0],
      [4.2, 8.4],
      [2.6, 11.2],
      [-6.8, 11.8],
      [-8.8, 7.6],
    ],
    1.8,
    5.4,
    basaltHi
  );
  b.box(4.8, 0, 1.6, 6.4, 7.6, 4.6, dark);

  // Medieval stone battlements & Half-Moon Battery bastion (deeply seated into rock)
  b.box(-1.5, 9.4, 0.2, 11.8, 5.6, 5.0, stone);
  b.cyl(5.2, 6.8, 0.6, 2.4, 2.25, 7.0, stone, 12);
  // Crenellations along curtain wall
  for (let i = 0; i < 8; i++) {
    b.box(-6.6 + i * 1.45, 15.0, 2.55, 0.72, 0.65, 0.45, stone);
  }
  for (const bx of [-4.5, 0.2, 5.2]) {
    b.box(bx, 13.6, 2.74, 0.34, 0.55, 0.14, amber);
  }

  // Great Hall & Royal Palace block
  b.box(-1.2, 15.0, -0.3, 7.6, 4.6, 4.0, stone);
  b.prism(
    [
      [-5.1, 19.6],
      [2.7, 19.6],
      [-1.2, 21.8],
    ],
    -0.3,
    4.1,
    roofSlate
  );
  // Glowing arched palace windows
  for (let i = 0; i < 4; i++) {
    b.archWin(-3.6 + i * 1.6, 16.0, 1.74, 0.68, 2.1, gold, 0.14);
  }

  // Corner watchtower & spirelet (left)
  b.box(-5.2, 14.8, 0.5, 2.4, 5.8, 2.4, stone);
  b.cyl(-5.2, 20.6, 0.5, 1.45, 0.05, 2.7, roofSlate, 8);
  b.cyl(-5.2, 23.1, 0.5, 0.07, 0.02, 0.75, gold, 6);
  b.archWin(-5.2, 17.5, 1.74, 0.48, 1.4, ivory, 0.12);

  // Secondary turret (right)
  b.cyl(3.1, 14.8, 0.4, 1.25, 1.2, 4.8, stone, 10);
  b.cyl(3.1, 19.6, 0.4, 1.45, 0.05, 2.2, roofSlate, 8);
  b.box(3.1, 17.2, 1.64, 0.34, 1.1, 0.12, amber);
}

const BUILDERS = {
  stockholm: buildStockholm,
  oslo: buildOslo,
  copenhagen: buildCopenhagen,
  helsinki: buildHelsinki,
  dublin: buildDublin,
  manchester: buildManchester,
  edinburgh: buildEdinburgh,
};

export function nordics(name) {
  const fn = BUILDERS[name];
  if (!fn) throw new Error(`Unknown nordics skyline: ${name}`);
  const builder = createBuilder();
  fn(builder);
  return builder.finalize();
}
