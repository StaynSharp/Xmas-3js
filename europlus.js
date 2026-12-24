import * as T from './assets/three.module.js';

export const zh = {
  'Grossmünster': '苏黎世大教堂',
  'St. Mark’s Campanile': '圣马可钟楼',
  "St. Mark's Campanile": '圣马可钟楼',
  'Florence Cathedral': '圣母百花大教堂',
  'Duomo di Milano': '米兰大教堂',
  'Atomium': '原子球塔',
  'Hungarian Parliament Building': '匈牙利国会大厦',
  'Hallgrímskirkja': '哈尔格林姆斯教堂',
  'Jet d’Eau': '日内瓦大喷泉',
  "Jet d'Eau": '日内瓦大喷泉',
};

const gold = 0xffcc71,
  amber = 0xff9236,
  ice = 0x97ebff,
  ivory = 0xffe6b2,
  red = 0xe44427,
  dark = 0x192139,
  teal = 0x267172,
  ochre = 0xc26a40,
  brick = 0xb44229,
  cream = 0xf1cc90,
  grey = 0x828da2,
  marble = 0xdfe4ee,
  silver = 0xa9c3db,
  water = 0x1e4b6e;

const EMISSIVE = new Set([gold, amber, ice, ivory, red]);
const tau = Math.PI * 2;
const { cos, sin, sqrt } = Math;

const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 10, 6);
const dot = new T.SphereGeometry(1, 8, 5);
const archCap = new T.CylinderGeometry(1, 1, 1, 6);
archCap.rotateX(Math.PI / 2);
const cylCache = new Map();
function getCyl(sides) {
  let g = cylCache.get(sides);
  if (!g) {
    g = new T.CylinderGeometry(1, 1, 1, sides);
    cylCache.set(sides, g);
  }
  return g;
}

export function europlus(name) {
  const group = new T.Group();
  const batches = [[], []];
  const tints = [[], []];
  const axis = new T.Vector3(0, 1, 0);
  const scratch = new T.Vector3();
  const pose = new T.Object3D();

  function add(geo, x, y, z, w, h, d, c, rot = 0) {
    const b = EMISSIVE.has(c) ? 1 : 0;
    const rgb = new T.Color(c);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (typeof rot === 'number') {
      pose.rotation.set(0, 0, rot);
    } else if (rot.isEuler) {
      pose.rotation.copy(rot);
    } else {
      pose.quaternion.setFromUnitVectors(axis, rot);
    }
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
  const orb = (x, y, z, r, h, c) => add(r > 1.2 ? ball : dot, x, y, z, r, h, r, c);
  const cyl = (x, y, z, r, h, c, sides = 12, depthScale = 1, ry = 0) =>
    add(
      getCyl(sides),
      x,
      y + h / 2,
      z,
      r,
      h,
      r * depthScale,
      c,
      ry ? new T.Euler(0, ry, 0) : 0
    );

  function cone(x, y, z, rb, rt, h, c, sides = 8, ry = 0) {
    const geo = new T.CylinderGeometry(rt, rb, 1, sides);
    add(geo, x, y + h / 2, z, 1, h, 1, c, ry ? new T.Euler(0, ry, 0) : 0);
  }

  function tube(a, b, r, c, sides = 8) {
    const va = new T.Vector3(...a);
    const vb = new T.Vector3(...b);
    const dir = vb.clone().sub(va);
    const len = dir.length();
    if (len < 1e-5) return;
    add(getCyl(sides), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, len, r, c, dir.normalize());
  }

  function arch(x, y, z, w, h, c = gold, d = 0.16) {
    const r = w / 2;
    box(x, y, z, w, Math.max(0.1, h - r), d, c);
    add(archCap, x, y + h - r, z, r, r, d, c);
  }

  function cross(x, y, z, h, c = gold) {
    box(x, y, z, 0.14, h, 0.14, c);
    box(x, y + h * 0.62, z, h * 0.56, 0.14, 0.14, c);
  }

  function zurich() {
    // Grossmünster: Romanesque stone nave + twin towers with tiered octagonal Neo-Gothic helmets
    box(0, 0, 0, 17, 0.7, 10.5, dark);
    box(0, 0.7, -0.8, 12.6, 8.8, 7.6, cream);
    // Pitched nave roof
    cone(0, 9.5, -0.8, 4.4, 0.15, 3.6, teal, 4, Math.PI / 4);
    box(0, 9.5, -0.8, 10.4, 2.2, 5.2, teal);
    // West facade portal & rose window
    arch(0, 0.7, 3.05, 2.2, 3.6, amber);
    orb(0, 6.2, 3.05, 1.05, 1.05, gold);
    for (const dx of [-4.2, -2.1, 2.1, 4.2]) {
      arch(dx, 5.0, 3.05, 0.75, 2.2, gold);
    }
    // Twin towers (Karlsturm & Glockenturm)
    for (const sx of [-3.9, 3.9]) {
      box(sx, 0.7, 1.5, 3.4, 14.8, 3.4, cream);
      for (const y of [4.2, 8.0, 11.8, 15.2]) {
        box(sx, y, 1.5, 3.65, 0.28, 3.65, grey);
      }
      for (const y of [5.2, 9.0, 12.6]) {
        for (const dx of [-0.65, 0.65]) {
          arch(sx + dx, y, 3.22, 0.65, 1.85, gold);
          arch(sx + dx, y, -0.22, 0.65, 1.85, amber);
        }
      }
      // Octagonal belfry drum
      cone(sx, 15.5, 1.5, 1.65, 1.55, 2.6, cream, 8);
      for (const a of [0, 1, 2, 3]) {
        const ang = (a * Math.PI) / 2;
        arch(sx + sin(ang) * 1.48, 16.0, 1.5 + cos(ang) * 1.48, 0.55, 1.5, gold);
      }
      // Tiered octagonal Neo-Gothic spire helmet
      cone(sx, 18.1, 1.5, 1.72, 1.05, 2.3, teal, 8);
      cone(sx, 20.4, 1.5, 1.15, 0.85, 0.55, ivory, 8);
      cone(sx, 20.95, 1.5, 0.85, 0.08, 3.4, brick, 8);
      orb(sx, 24.45, 1.5, 0.24, 0.24, gold);
      cross(sx, 24.55, 1.5, 0.9, gold);
    }
  }

  function venice() {
    // St. Mark's Campanile + low Doge's Palace arcaded wing
    box(0, 0, 0, 19.5, 0.7, 9.0, dark);
    box(0, 0.5, 4.1, 19.5, 0.25, 1.4, water);
    // Doge's Palace wing on the left
    box(-4.2, 0.7, -0.4, 9.6, 5.4, 5.4, marble);
    box(-4.2, 3.2, -0.4, 9.7, 2.8, 5.5, cream);
    box(-4.2, 6.1, -0.4, 9.8, 0.35, 5.6, ivory);
    for (let j = -3; j <= 3; j++) {
      arch(-4.2 + j * 1.25, 0.8, 2.34, 0.82, 2.1, amber);
      arch(-4.2 + j * 1.25, 3.5, 2.34, 0.55, 1.4, gold);
    }
    // Campanile shaft
    const cx = 3.2;
    box(cx, 0.7, 0.4, 3.5, 15.2, 3.5, brick);
    // Vertical pilasters
    for (const dx of [-1.35, -0.45, 0.45, 1.35]) {
      box(cx + dx, 0.7, 2.18, 0.28, 15.2, 0.14, ochre);
      box(cx + dx, 0.7, -1.38, 0.28, 15.2, 0.14, ochre);
    }
    for (const y of [4.2, 7.8, 11.4, 14.5]) {
      arch(cx, y, 2.2, 0.45, 1.15, amber);
    }
    // Loggetta at base
    box(cx, 0.7, 2.45, 3.6, 2.4, 1.1, marble);
    for (const dx of [-1.0, 0, 1.0]) arch(cx + dx, 0.8, 3.03, 0.65, 1.65, gold);
    // White marble belfry loggia
    box(cx, 15.9, 0.4, 3.7, 0.32, 3.7, ivory);
    box(cx, 16.2, 0.4, 3.3, 3.4, 3.3, marble);
    for (const dx of [-0.95, 0, 0.95]) {
      arch(cx + dx, 16.5, 2.08, 0.68, 2.5, gold);
      arch(cx + dx, 16.5, -1.28, 0.68, 2.5, gold);
    }
    // Attic storey
    box(cx, 19.6, 0.4, 3.55, 1.85, 3.55, cream);
    box(cx, 21.45, 0.4, 3.75, 0.28, 3.75, ivory);
    // Steep pyramidal spire
    cone(cx, 21.7, 0.4, 2.45, 0.08, 4.7, teal, 4, Math.PI / 4);
    orb(cx, 26.55, 0.4, 0.28, 0.28, gold);
    box(cx, 26.6, 0.4, 0.95, 0.45, 0.14, gold);
  }

  function florence() {
    // Florence Cathedral (Duomo) + Giotto's Campanile
    box(0, 0, 0, 21.0, 0.65, 11.5, dark);
    const dx = -1.6;
    // Cathedral nave & facade
    box(dx, 0.65, -0.6, 11.2, 8.2, 8.2, marble);
    for (const y of [3.2, 6.2, 8.6]) {
      box(dx, y, -0.6, 11.4, 0.26, 8.4, teal);
    }
    arch(dx, 0.65, 3.55, 2.2, 3.6, amber);
    arch(dx - 3.4, 0.65, 3.55, 1.4, 2.7, gold);
    arch(dx + 3.4, 0.65, 3.55, 1.4, 2.7, gold);
    orb(dx, 6.2, 3.56, 1.05, 1.05, gold);
    // Octagonal drum
    cone(dx, 8.85, -1.2, 4.75, 4.75, 3.8, marble, 8, Math.PI / 8);
    cone(dx, 12.5, -1.2, 4.95, 4.95, 0.35, ivory, 8, Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8;
      orb(dx + cos(a) * 4.42, 10.8, -1.2 + sin(a) * 4.42, 0.55, 0.55, amber);
    }
    // Brunelleschi's pointed octagonal dome
    const tiers = [
      [12.85, 4.85, 4.35, 2.2],
      [15.05, 4.35, 3.45, 2.1],
      [17.15, 3.45, 2.25, 2.0],
      [19.15, 2.25, 1.15, 1.6],
    ];
    for (const [y0, rb, rt, h] of tiers) {
      cone(dx, y0, -1.2, rb, rt, h, brick, 8, Math.PI / 8);
    }
    // 8 white marble ribs
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8 + Math.PI / 8;
      tube(
        [dx + cos(a) * 4.82, 12.85, -1.2 + sin(a) * 4.82],
        [dx + cos(a) * 1.15, 20.75, -1.2 + sin(a) * 1.15],
        0.16,
        ivory,
        6
      );
    }
    // White marble lantern cupola
    cone(dx, 20.75, -1.2, 1.15, 0.95, 2.5, marble, 8);
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4;
      box(dx + cos(a) * 0.98, 21.1, -1.2 + sin(a) * 0.98, 0.34, 1.6, 0.34, gold);
    }
    cone(dx, 23.25, -1.2, 1.0, 0.08, 1.35, ivory, 8);
    orb(dx, 24.7, -1.2, 0.25, 0.25, gold);
    cross(dx, 24.8, -1.2, 0.7, gold);

    // Giotto's Campanile
    const gx = 6.9;
    box(gx, 0.65, 1.8, 2.8, 20.6, 2.8, marble);
    for (const y of [4.5, 9.0, 13.5, 17.5]) {
      box(gx, y, 1.8, 2.95, 0.26, 2.95, teal);
    }
    for (const y of [10.0, 14.2]) {
      for (const sx of [-0.55, 0.55]) arch(gx + sx, y, 3.24, 0.52, 1.8, gold);
    }
    arch(gx, 18.0, 3.24, 1.15, 2.5, amber);
    box(gx, 21.25, 1.8, 3.35, 0.75, 3.35, ivory);
  }

  function milan() {
    // Duomo di Milano: broad stepped Gothic marble facade + forest of pinnacles + Madonnina spire
    box(0, 0, 0, 21.5, 0.65, 11.0, dark);
    // 5-bay stepped Gothic facade
    box(0, 0.65, -0.5, 18.2, 7.2, 8.6, marble);
    box(0, 0.65, -0.5, 11.4, 9.8, 8.8, marble);
    box(0, 0.65, -0.5, 4.6, 12.2, 9.0, marble);
    // Triangular stepped gable crown
    for (let j = 0; j < 6; j++) {
      const w = 17.8 - j * 2.7;
      box(0, 7.85 + j * 0.95, 3.7, w, 0.95, 0.75, marble);
    }
    // 5 glowing Gothic portals + upper lancet & rose windows
    for (const [px, h] of [
      [-6.8, 2.8],
      [-3.5, 3.4],
      [0, 4.2],
      [3.5, 3.4],
      [6.8, 2.8],
    ]) {
      arch(px, 0.65, 4.05, 1.25, h, amber);
    }
    for (const [wx, wy, wh] of [
      [-3.5, 5.4, 3.0],
      [0, 5.8, 3.2],
      [3.5, 5.4, 3.0],
      [-6.8, 4.4, 2.2],
      [6.8, 4.4, 2.2],
    ]) {
      arch(wx, wy, 4.05, 0.85, wh, gold);
    }
    orb(0, 10.6, 4.08, 0.95, 0.95, ice);
    // Forest of Gothic buttress piers & pinnacle spires
    const pinnacles = [
      [-8.7, 7.85, 3.6, 3.8],
      [-5.3, 10.45, 3.6, 4.2],
      [-2.1, 12.85, 3.7, 4.6],
      [2.1, 12.85, 3.7, 4.6],
      [5.3, 10.45, 3.6, 4.2],
      [8.7, 7.85, 3.6, 3.8],
      [-8.7, 7.85, -2.5, 3.4],
      [-5.3, 10.45, -2.5, 3.8],
      [5.3, 10.45, -2.5, 3.8],
      [8.7, 7.85, -2.5, 3.4],
    ];
    for (const [px, py, pz, ph] of pinnacles) {
      box(px, 0.65, pz, 0.72, py - 0.65, 0.72, cream);
      cone(px, py, pz, 0.42, 0.05, ph, marble, 6);
      orb(px, py + ph + 0.1, pz, 0.16, 0.16, gold);
    }
    // Central tiburio octagon & Madonnina spire
    cone(0, 12.8, -1.6, 2.35, 2.15, 3.8, marble, 8);
    for (let k = 0; k < 4; k++) {
      const a = (k * tau) / 4;
      box(cos(a) * 2.15, 13.4, -1.6 + sin(a) * 2.15, 0.5, 2.2, 0.5, gold);
    }
    cone(0, 16.6, -1.6, 1.55, 0.12, 6.4, marble, 8);
    // Golden Madonnina statue
    cyl(0, 23.0, -1.6, 0.18, 0.95, gold, 8);
    orb(0, 24.05, -1.6, 0.22, 0.22, gold);
  }

  function brussels() {
    // Atomium: 9 spheres in tilted BCC crystal + diagonal tubes + base bipods
    cyl(0, 0, 0, 5.2, 0.6, dark, 16);
    cyl(0, 0.6, 0, 4.4, 0.25, grey, 16);

    const side = 9.6;
    const diag = sqrt(3) * side; // ~16.63
    const y0 = 4.2;
    const rRing = sqrt(2 / 3) * side; // ~7.84
    const pts = [];
    pts.push([0, y0, 0]); // 0: bottom
    for (let k = 0; k < 3; k++) {
      const a = (k * tau) / 3 + 0.35;
      pts.push([rRing * cos(a), y0 + diag / 3, rRing * sin(a)]); // 1,2,3: lower-mid
    }
    for (let k = 0; k < 3; k++) {
      const a = (k * tau) / 3 + Math.PI / 3 + 0.35;
      pts.push([rRing * cos(a), y0 + (2 * diag) / 3, rRing * sin(a)]); // 4,5,6: upper-mid
    }
    pts.push([0, y0 + diag, 0]); // 7: top
    pts.push([0, y0 + diag / 2, 0]); // 8: center

    // 12 cube edges
    const edges = [
      [0, 1], [0, 2], [0, 3],
      [7, 4], [7, 5], [7, 6],
      [1, 4], [1, 6],
      [2, 4], [2, 5],
      [3, 5], [3, 6],
    ];
    for (const [i, j] of edges) tube(pts[i], pts[j], 0.44, silver, 8);
    // Internal radial struts to center sphere
    for (let i = 0; i < 8; i++) tube(pts[8], pts[i], 0.36, grey, 8);
    // Central elevator column + 3 support bipods under lower-mid spheres
    tube([0, 0.7, 0], pts[0], 0.62, grey, 10);
    for (const idx of [1, 2, 3]) {
      const [sx, sy, sz] = pts[idx];
      tube([sx * 0.72, 0.7, sz * 0.72], [sx, sy - 0.8, sz], 0.34, grey, 8);
      tube([sx * 1.08, 0.7, sz * 1.08], [sx, sy - 0.8, sz], 0.34, grey, 8);
    }
    // 9 gleaming spheres with glowing ice window rings
    for (const [sx, sy, sz] of pts) {
      orb(sx, sy, sz, 1.55, 1.55, silver);
      cyl(sx, sy - 0.13, sz, 1.59, 0.26, ice, 10);
    }
  }

  function budapest() {
    // Hungarian Parliament Building: symmetrical Neo-Gothic Danube palace + central dome
    box(0, 0, 0, 25.0, 0.7, 8.6, dark);
    box(0, 0.5, 3.8, 25.0, 0.25, 1.4, water);
    // Long symmetrical riverside wings
    box(0, 0.7, -0.4, 22.8, 5.8, 5.0, cream);
    box(0, 6.5, -0.4, 23.0, 0.3, 5.2, ivory);
    // Steep pitched roofs on wings
    box(-6.8, 6.8, -0.4, 8.4, 1.8, 3.8, brick);
    box(6.8, 6.8, -0.4, 8.4, 1.8, 3.8, brick);
    // Glowing arcade windows along both wings
    for (let j = -9; j <= 9; j++) {
      if (Math.abs(j) <= 1) continue;
      arch(j * 1.12, 1.3, 2.15, 0.58, 1.8, amber);
      arch(j * 1.12, 3.8, 2.15, 0.52, 1.7, gold);
    }
    // Corner & mid-wing Neo-Gothic pavilions + pinnacles
    for (const px of [-10.4, -5.8, 5.8, 10.4]) {
      box(px, 0.7, 0.1, 2.3, 7.6, 4.6, cream);
      cone(px, 8.3, 0.1, 1.45, 0.08, 3.8, teal, 4, Math.PI / 4);
      orb(px, 12.2, 0.1, 0.18, 0.18, gold);
    }
    // Twin tall spires flanking the central dome
    for (const sx of [-3.6, 3.6]) {
      box(sx, 0.7, 0.3, 1.9, 10.8, 2.4, cream);
      arch(sx, 7.5, 1.54, 0.65, 2.2, gold);
      cone(sx, 11.5, 0.3, 1.15, 0.08, 6.2, teal, 8);
      orb(sx, 17.8, 0.3, 0.18, 0.18, gold);
    }
    // Central octagonal drum & steep ribbed Renaissance dome
    cone(0, 6.5, -0.4, 3.2, 3.1, 5.6, cream, 12);
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6;
      box(cos(a) * 3.0, 7.4, -0.4 + sin(a) * 3.0, 0.42, 3.4, 0.42, gold);
    }
    const domeTiers = [
      [12.1, 3.15, 2.75, 2.0],
      [14.1, 2.75, 1.95, 2.1],
      [16.2, 1.95, 0.85, 1.8],
    ];
    for (const [y0, rb, rt, h] of domeTiers) {
      cone(0, y0, -0.4, rb, rt, h, brick, 12);
    }
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8;
      tube(
        [cos(a) * 3.12, 12.1, -0.4 + sin(a) * 3.12],
        [cos(a) * 0.85, 18.0, -0.4 + sin(a) * 0.85],
        0.13,
        ivory,
        6
      );
    }
    // Lantern & finial spire
    cone(0, 18.0, -0.4, 0.85, 0.65, 2.0, ivory, 8);
    cone(0, 20.0, -0.4, 0.5, 0.05, 2.8, gold, 8);
  }

  function reykjavik() {
    // Hallgrímskirkja: stepped symmetrical basalt-column organ-pipe wings + towering central spire
    box(0, 0, 0, 21.5, 0.65, 10.0, dark);
    // Central nave body behind
    box(0, 0.65, -1.8, 7.4, 10.6, 7.2, marble);
    cone(0, 11.25, -1.8, 3.9, 0.15, 3.2, grey, 4, Math.PI / 4);
    // Symmetrical stepped basalt organ-pipe columns
    for (let k = 1; k <= 9; k++) {
      const h = 20.6 - k * 1.72;
      const x = 1.15 + k * 0.92;
      const d = Math.max(1.8, 4.0 - k * 0.22);
      for (const s of [-1, 1]) {
        box(s * x, 0.65, 0.6, 0.82, h, d, marble);
        box(s * x, 0.65, 0.6 + d / 2 + 0.03, 0.18, h * 0.92, 0.08, k % 2 ? amber : grey);
      }
    }
    // Towering central modernist spire
    box(0, 0.65, 1.0, 2.6, 22.4, 3.0, marble);
    // Glowing tall lancet portal & clock
    arch(0, 0.65, 2.55, 1.35, 6.4, amber);
    orb(0, 14.5, 2.56, 0.82, 0.82, gold);
    // Upper belfry & observation slots
    for (const dx of [-0.55, 0.55]) {
      box(dx, 17.2, 2.55, 0.42, 3.4, 0.16, gold);
    }
    box(0, 22.2, 1.0, 2.9, 0.45, 3.3, ivory);
    box(0, 22.65, 1.0, 1.7, 1.9, 1.9, marble);
    cross(0, 24.55, 1.0, 1.95, gold);
  }

  function geneva() {
    // Jet d'Eau: towering luminous ice-blue & ivory fountain plume from harbour jetty
    box(0, 0, 0, 23.0, 0.3, 11.5, water);
    // Harbour stone jetty
    box(-1.5, 0.3, 0.2, 19.0, 0.85, 4.2, grey);
    box(-1.5, 1.15, 0.2, 19.2, 0.22, 4.4, dark);
    // Waterfront promenade lamps
    for (let j = -4; j <= 3; j++) {
      const lx = j * 2.1 - 1.2;
      if (Math.abs(lx - 1.5) < 1.8) continue;
      cyl(lx, 1.37, 2.1, 0.08, 1.2, grey, 6);
      orb(lx, 2.65, 2.1, 0.24, 0.24, amber);
    }
    // Classic Genevan harbour lighthouse (Phare des Pâquis) on the left
    const lh = -8.2;
    cyl(lh, 1.37, 0.2, 0.85, 4.2, marble, 12);
    cone(lh, 5.57, 0.2, 0.95, 0.65, 0.7, red, 12);
    cyl(lh, 6.27, 0.2, 0.55, 0.75, gold, 10);
    cone(lh, 7.02, 0.2, 0.62, 0.06, 0.9, red, 10);

    // Jet d'Eau plume centered at x = 1.6
    const jx = 1.6;
    // Concentric foaming mist rings at base
    for (const [y, r, h, c] of [
      [0.35, 3.3, 0.55, ice],
      [0.85, 2.5, 0.75, ivory],
      [1.55, 1.8, 0.95, ice],
      [2.45, 1.25, 1.2, ivory],
    ]) {
      cyl(jx, y, 0.2, r, h, c, 14);
    }
    // Core high-pressure vertical jet + flaring feathery plume segments
    cone(jx, 1.1, 0.2, 0.95, 0.38, 11.5, ice, 12);
    cone(jx, 11.8, 0.2, 0.48, 0.82, 8.2, ivory, 12);
    cone(jx, 19.5, 0.2, 0.82, 0.14, 5.6, ice, 12);
    // Feathery spray ribs flaring outward for unmistakable fountain silhouette
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6;
      tube(
        [jx + cos(a) * 0.35, 13.5, 0.2 + sin(a) * 0.35],
        [jx + cos(a) * 1.45, 21.8, 0.2 + sin(a) * 1.45],
        0.22,
        ice,
        6
      );
      orb(jx + cos(a) * 1.5, 22.0, 0.2 + sin(a) * 1.5, 0.38, 0.45, ivory);
    }
    orb(jx, 25.4, 0.2, 0.55, 0.75, ivory);
    orb(jx, 26.25, 0.2, 0.32, 0.42, ice);
  }

  const builders = {
    zurich,
    venice,
    florence,
    milan,
    brussels,
    budapest,
    reykjavik,
    geneva,
  };
  const fn = builders[name];
  if (!fn) return group;
  fn();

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
          : new T.MeshStandardMaterial({ ...options, roughness: 0.8, emissive: 0x211927 })
      )
    );
  }

  return group;
}
