import * as T from './assets/three.module.js';

// Compact, luminous silhouettes tuned to read above the snowy roofline.
const mat = (color, emissive = 0x000000, metalness = 0.25, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.55, metalness, roughness });
const ivory = mat(0xf3f4ed, 0x526a7c),
  stone = mat(0xc4d4d8, 0x29485d, 0.55, 0.3),
  dark = mat(0x30485a, 0x10283c, 0.65, 0.28),
  gold = mat(0xffd06a, 0x9d4a14, 0.55, 0.25),
  glow = mat(0x78eaff, 0x1685ad, 0.35, 0.2),
  red = mat(0xe84d46, 0x6f1015, 0.35, 0.3);
function box(g, x, y, z, w, h, d, m) {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function cyl(g, x, y, z, r1, r2, h, m, n = 10) {
  const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function sphere(g, x, y, z, r, m) {
  const o = new T.Mesh(new T.SphereGeometry(r, 12, 8), m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function beam(g, a, b, r, m, radial = 6) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b),
    v = q.clone().sub(p);
  const o = new T.Mesh(new T.CylinderGeometry(r, r, v.length(), radial), m);
  o.position.copy(p.add(q).multiplyScalar(0.5));
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  g.add(o);
  return o;
}
const warm = new T.MeshBasicMaterial({ color: 0xffdd99 });
const white = new T.MeshBasicMaterial({ color: 0xf4f3e3 });
const beacon = new T.MeshBasicMaterial({ color: 0xff4031 });
const steelBlue = new T.MeshBasicMaterial({ color: 0x8ac9fa });
// Reuse unit geometry across repeated facade details. Keep custom sails, domes and tubing intact.
function batchBoxes(g) {
  const sets = new Map();
  for (const child of g.children) {
    if (child.geometry?.type !== 'BoxGeometry') continue;
    if (!sets.has(child.material)) sets.set(child.material, []);
    sets.get(child.material).push(child);
  }
  for (const [material, pieces] of sets) {
    if (pieces.length < 4) continue;
    const batch = new T.InstancedMesh(new T.BoxGeometry(), material, pieces.length);
    pieces.forEach((child, index) => {
      const { width, height, depth } = child.geometry.parameters;
      child.scale.multiply(new T.Vector3(width, height, depth));
      child.updateMatrix();
      batch.setMatrixAt(index, child.matrix);
      child.geometry.dispose();
      g.remove(child);
    });
    g.add(batch);
  }
}
function bridge(g) {
  const orange = mat(0xff4822, 0xeb421a);
  box(g, 0, 10, 0, 32, 0.52, 1.8, orange);
  box(g, 0, 10.25, 1, 32, 0.1, 0.12, warm);
  for (const x of [-4.6, 4.6]) {
    for (const dx of [-0.54, 0.54]) box(g, x + dx, 10.7, 0, 0.34, 21.4, 0.9, orange);
    for (const y of [6, 9, 12, 14, 16, 18, 20, 21]) box(g, x, y, 0, 1.28, 0.32, 0.85, orange);
    // Golden Gate tower batten openings, recessed struts and paired navigation lights.
    for (const dx of [-0.54, 0.54]) {
      sphere(g, x + dx, 21.45, 0, 0.13, beacon);
      box(g, x + dx - 0.08, 15.7, 0.46, 0.065, 11.2, 0.04, warm);
    }
    for (const y of [12, 14, 16, 18]) {
      for (const s of [-1, 1]) {
        beam(g, [x + s * 0.42, y - 0.5, 0.41], [x, y, 0.41], 0.08, orange);
      }
    }
  }
  for (const side of [-1, 1]) {
    let last = [0, 11.1, 0.5];
    for (let i = 1; i <= 40; i++) {
      const x = i * 0.23;
      const h = x <= 4.6 ? 11.1 + 10 * (x / 4.6) ** 2 : 10 + 11.1 * Math.max(0, (9.2 - x) / 4.6) ** 1.3;
      const next = [side * x, h, 0.5];
      beam(g, last, next, 0.085, orange);
      if (i % 2 === 0) beam(g, [side * x, 10.1, 0.5], next, 0.025, warm);
      last = next;
    }
  }
}
function tower(g) {
  // The Space Needle tripod pinches at its waist before flaring into the saucer.
  for (const s of [-1, 1]) {
    beam(g, [s * 2, 1, 0], [s * 0.39, 11.9, 0], 0.22, ivory, 10);
    beam(g, [s * 0.39, 11.9, 0], [s * 1.48, 17, 0], 0.19, ivory, 10);
    beam(g, [s * 0.18, 1, 0.17], [s * 0.18, 17, 0.17], 0.068, warm);
  }
  cyl(g, 0, 16.64, 0, 1.75, 1.43, 0.32, steelBlue, 24);
  cyl(g, 0, 16.41, 0, 1.55, 1.37, 0.15, white, 24);
  beam(g, [0, 1, -1.8], [0, 16.9, 0], 0.23, ivory, 10);
  cyl(g, 0, 17, 0, 1.75, 1.35, 0.48, dark, 20);
  cyl(g, 0, 17.3, 0, 2.55, 1.75, 0.28, gold, 24);
  cyl(g, 0, 17.58, 0, 2.45, 2.55, 0.2, ivory, 24);
  cyl(g, 0, 18.2, 0, 1.15, 0.42, 1.05, ivory, 16);
  cyl(g, 0, 20.38, 0, 0.06, 0.13, 3.6, ivory, 8);
  cyl(g, 0, 22.23, 0, 0.1, 0.08, 0.2, beacon, 8);
  cyl(g, 0, 17.6, 0, 2.5, 2.6, 0.15, warm, 28);
  cyl(g, 0, 17.98, 0, 0.75, 2.1, 0.64, ivory, 28);
}
function opera(g) {
  box(g, 0, 4, 0, 17, 8, 4, dark);
  for (let i = 0; i < 4; i++) box(g, 0, 6 + i * 0.44, 2.2, 17, 0.12, 0.34, stone);
  box(g, 0, 8.6, 0, 16, 1.6, 3, dark);
  for (let i = -7; i <= 7; i++) box(g, i, 8.8, 1.55, 0.12, 1.3, 0.1, warm);
  for (const [x, y, w, h, lean] of [
    [-1, 9, 6.8, 10, -1],
    [3, 9, 5.9, 8, -1],
    [-4, 9, 5.8, 7, -1],
    [5, 9, 5.3, 5.7, 1],
    [-5, 9, 4.4, 4.2, -1],
  ]) {
    const shape = new T.Shape();
    shape.moveTo(-w / 2, 0);
    shape.quadraticCurveTo(-w * 0.25, h * 0.79, w * 0.62, h);
    shape.quadraticCurveTo(w * 0.2, h * 0.44, w / 2, 0);
    shape.closePath();
    const sail = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false }),
      mat(0xfff5db, 0xc1c3c2),
    );
    sail.position.set(x, y, 5 - h * 0.34);
    sail.scale.x = lean;
    g.add(sail);
    // Each Opera House shell fans into a ribbed tiled vault, with a thin blue shadow.
    for (let rib = 1; rib < 5; rib++) {
      const path = new T.QuadraticBezierCurve3(
        new T.Vector3(x + lean * w * 0.62, y + h, sail.position.z + 0.38),
        new T.Vector3(x + lean * w * (0.09 + rib * 0.045), y + h * 0.52, sail.position.z + 0.42),
        new T.Vector3(x + lean * w * (-0.48 + rib * 0.19), y, sail.position.z + 0.38),
      );
      g.add(new T.Mesh(new T.TubeGeometry(path, 10, 0.034, 4), rib === 1 ? glow : white));
    }
    beam(
      g,
      [x + lean * w * 0.62, y + h, sail.position.z + 0.4],
      [x - lean * w * 0.5, y, sail.position.z + 0.4],
      0.055,
      warm,
    );
  }
}
function willis(g) {
  const xs = [-1.35, -0.45, 0.45, 1.35],
    hs = [13, 19, 19, 16];
  for (let i = 0; i < 4; i++) {
    box(g, xs[i], hs[i] / 2 + 0.5, 0, 0.9, hs[i], 0.82, dark);
    for (let y = 2; y < hs[i]; y += 1.15) box(g, xs[i], y, 0.43, 0.55, 0.09, 0.08, glow);
  }
  for (const x of [-0.55, 0.55]) {
    cyl(g, x, 21.4, 0, 0.048, 0.095, 4.1, white, 8);
    sphere(g, x, 23.48, 0, 0.105, beacon);
  }
  // Bundled tubes step down to the side annexes. Dark mechanical belts interrupt the glass.
  for (let i = 0; i < 4; i++) {
    box(g, xs[i] - 0.39, hs[i] / 2 + 0.5, 0.44, 0.08, hs[i], 0.06, stone);
    for (const level of [7, 11, 15, 18]) {
      if (level < hs[i]) box(g, xs[i], level, 0.48, 0.87, 0.42, 0.08, dark);
    }
    for (let j = 0; j < hs[i] - 2; j++) {
      if ((j + i) % 3) box(g, xs[i] + 0.15, j + 2.3, 0.48, 0.15, 0.21, 0.05, warm);
    }
  }
  for (let i = 0; i < 4; i++) box(g, xs[i], hs[i] + 0.55, 0, 0.82, 0.16, 0.9, gold);
}
function capitol(g) {
  box(g, 0, 5, 0, 18, 10, 4, ivory);
  box(g, 0, 7.4, 2.1, 17, 4.8, 0.1, dark);
  for (let x = -8; x <= 8; x += 0.8) cyl(g, x, 7.35, 2.25, 0.12, 0.17, 5.1, ivory);
  for (const y of [5, 9.8, 10.2]) box(g, 0, y, 0, 18, 0.16, 5, warm);
  for (const side of [-1, 1]) beam(g, [0, 11.65, 2.62], [side * 3.8, 9.97, 2.62], 0.17, white);
  cyl(g, 0, 11.8, 0, 2.7, 2.7, 3.4, dark, 32);
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14;
    cyl(g, Math.sin(a) * 2.74, 11.8, Math.cos(a) * 2.74, 0.14, 0.14, 3.4, ivory);
  }
  for (const y of [10.45, 13.3, 13.65]) cyl(g, 0, y, 0, 3.05, 3.05, 0.18, white, 32);
  const dome = sphere(g, 0, 13.6, 0, 2.67, ivory);
  dome.scale.y = 1.4;
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 12;
    const arc = new T.Mesh(new T.TorusGeometry(2.69, 0.04, 6, 24, Math.PI), white);
    arc.position.y = 13.6;
    arc.scale.y = 1.4;
    arc.rotation.y = a;
    g.add(arc);
  }
  cyl(g, 0, 17.65, 0, 0.5, 0.58, 1.2, ivory);
  cyl(g, 0, 18.6, 0, 0.07, 0.52, 0.8, warm);
  // Lantern, statue and east portico at the centre of the Capitol.
  cyl(g, 0, 19.35, 0, 0.17, 0.3, 0.88, dark);
  sphere(g, 0, 19.92, 0, 0.2, gold);
  for (let x = -3; x <= 3; x++) {
    box(g, x, 7.5, 2.55, 0.25, 4.75, 0.36, white);
    if (x !== 3) box(g, x + 0.5, 7.7, 2.34, 0.25, 1.7, 0.12, warm);
  }
  for (let j = 0; j < 4; j++) box(g, 0, 4.95 - j * 0.24, 2.78 + j * 0.17, 7.5, 0.23, 1, stone);
}
function letter(g, ch, x, y, w, h) {
  const p = (u, v) => [x + (u - 0.5) * w, y + v * h, 0.24],
    s = 0.135,
    b = (a, c) => beam(g, p(...a), p(...c), s, white, 5);
  const L = {
    H: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [0, 0.5],
        [1, 0.5],
      ],
    ],
    O: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [1, 1],
      ],
      [
        [0, 1],
        [1, 1],
      ],
      [
        [0, 0],
        [1, 0],
      ],
    ],
    L: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [1, 0],
      ],
    ],
    Y: [
      [
        [0, 1],
        [0.5, 0.52],
      ],
      [
        [1, 1],
        [0.5, 0.52],
      ],
      [
        [0.5, 0.52],
        [0.5, 0],
      ],
    ],
    W: [
      [
        [0, 1],
        [0.2, 0],
      ],
      [
        [0.2, 0],
        [0.5, 0.55],
      ],
      [
        [0.5, 0.55],
        [0.8, 0],
      ],
      [
        [0.8, 0],
        [1, 1],
      ],
    ],
    D: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 1],
        [0.65, 0.9],
      ],
      [
        [0.65, 0.9],
        [1, 0.68],
      ],
      [
        [1, 0.68],
        [1, 0.28],
      ],
      [
        [1, 0.28],
        [0.65, 0.08],
      ],
      [
        [0.65, 0.08],
        [0, 0],
      ],
    ],
  }[ch];
  for (const [a, c] of L) b(a, c);
}
function sign(g) {
  for (const x of [-6, 0, 6]) {
    const hill = sphere(g, x, 0, -3, 1, mat(0x264236, 0x0e3027));
    hill.scale.set(11, 15.8 - Math.abs(x) * 0.22, 3.3);
  }
  // Mount Lee radio mast and neighbourhood lights beneath the letters.
  const mast = 4.35;
  for (const s of [-1, 1]) beam(g, [mast + s * 0.48, 14.3, -4], [mast, 20.7, -4], 0.062, stone);
  for (const y of [17.9, 18.4, 19.4, 20.4]) box(g, mast, y, -4, 1.02, 0.11, 0.1, ivory);
  sphere(g, mast, 20.8, -4, 0.12, beacon);
  for (let j = 0; j < 55; j++) {
    const x = 9 * Math.sin(7.1 * j), y = 9.7 + 2.5 * Math.cos(j * 0.37);
    box(g, x, y, 0.54, 0.13 + 0.065 * (j % 4), 0.095, 0.08, j % 6 ? warm : steelBlue);
  }
  const word = 'HOLLYWOOD';
  for (let i = 0; i < word.length; i++) {
    const x = (i - 4) * 1.74;
    const y = 15.46 - 0.019 * x * x;
    box(g, x, y - 1.3, 0, 0.09, 2.7, 0.1, stone);
    letter(g, word[i], x, y, 1.23, 2.36);
  }
}
export function world(city) {
  const g = new T.Group();
  switch (city) {
    case 'sydney':
      opera(g);
      break;
    case 'san-francisco':
      bridge(g);
      break;
    case 'seattle':
      tower(g);
      break;
    case 'chicago':
      willis(g);
      break;
    case 'washington':
      capitol(g);
      break;
    case 'los-angeles':
      sign(g);
      break;
    default:
      return null;
  }
  if (city === 'sydney' || city === 'san-francisco') {
    const level = city === 'sydney' ? 5.8 : 3.4;
    box(g, 0, level - 3.5, 1.7, 42, 7, 0.4, mat(0x153455, 0x112747));
    for (let i = 0; i < 100; i++) {
      const x = Math.sin(i * 53.9) * 16;
      box(
        g,
        x,
        level - ((i * 1.19) % 6),
        1.95,
        0.25 + Math.cos(i) * 0.19,
        0.052,
        0.05,
        i % 6 === 0 ? warm : glow,
      );
    }
  }
  batchBoxes(g);
  return g;
}
