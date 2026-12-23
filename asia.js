import * as T from './assets/three.module.js';

const box = new T.BoxGeometry(1, 1, 1);
const stone = (c, e = 0x241b10) =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.15, emissive: e });
const glass = (c, e = 0x112638) =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.5, emissive: e });
const glow = (c) => new T.MeshBasicMaterial({ color: c });
const gold = glow(0xffd77e),
  ice = glow(0x8feaff),
  rose = glow(0xff8fbb);
function block(g, x, y, z, w, h, d, m) {
  const o = new T.Mesh(box, m);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
function cyl(g, x, y, z, rt, rb, h, m, n = 12) {
  const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, n), m);
  o.position.set(x, y + h / 2, z);
  g.add(o);
  return o;
}
function sphere(g, x, y, z, r, m) {
  const o = new T.Mesh(new T.SphereGeometry(r, 18, 12), m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
function cone(g, x, y, z, r, h, m, n = 8) {
  const o = new T.Mesh(new T.ConeGeometry(r, h, n), m);
  o.position.set(x, y + h / 2, z);
  g.add(o);
  return o;
}
function beam(g, a, b, r, m) {
  const d = new T.Vector3().subVectors(b, a),
    o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 6), m);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  g.add(o);
  return o;
}
function roundProfile(g, x, y, z, profile, material, segments = 32) {
  const points = profile.map(([radius, height]) => new T.Vector2(radius, height));
  const mesh = new T.Mesh(new T.LatheGeometry(points, segments), material);
  mesh.position.set(x, y, z);
  g.add(mesh);
}
function windows(g, x, y, z, w, h, rows, cols, color = 0xffd18a) {
  const pts = [];
  let s = (Math.abs(x * 71 + y * 19) + 3187) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (rand() < 0.72) pts.push(x - w / 2 + ((c + 0.5) * w) / cols, y + ((r + 0.5) * h) / rows, z);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.add(new T.Points(geo, new T.PointsMaterial({ color, size: 0.12, sizeAttenuation: true })));
}
function taipei(g) {
  const jade = glass(0x286b78, 0x103d48),
    edge = glow(0xa2f0ed),
    x = -0.2,
    z = -1.7;
  // Taipei 101: eight stacked, pagoda-like modules, each flaring at its crown.
  for (let i = 0; i < 8; i++) {
    const y = 1 + i * 2.28,
      w = 3.5 - i * 0.19;
    // Each bamboo section opens outwards, with a thin luminous bevel at each corner.
    const segment = cyl(g, x, y + .1, z, w * .707, w * .53, 2, jade, 4);
    segment.rotation.y = Math.PI / 4;
    segment.scale.z = 3.1 / w;
    for (const side of [-1,1])
      beam(g, new T.Vector3(x + side*w*.375,y+.1,z+1.17),
        new T.Vector3(x + side*w*.5,y+2.1,z+1.55),.046,edge);
    block(g, x, y + 2.13, z, w + 0.42, 0.16, 3.45, stone(0x67aab0, 0x143c3d));
    block(g, x, y + 0.14, z, w * 0.72, 0.09, 3.2, edge);
    windows(g, x, y + 0.27, z + 1.58, w * 0.78, 1.62, 3, 9, 0xffdc99);
  }
  cyl(g, x, 19.15, z, 0.72, 1.34, 1.5, stone(0x8cc6bd));
  cyl(g, x, 20.65, z, 0.06, 0.52, 3.3, edge, 8);
  sphere(g, x, 23.95, z, 0.12, gold);
}
function tokyo(g) {
  const white = stone(0xfff2e0, 0x907765),
    red = stone(0xff4d31, 0x8a2116),
    z = -1;
  const width = (y) => .8 + 3.6 * (1 - y / 19) ** 2;
  const depth = (y) => 2.1 - (1.18 * y) / 16;
  const corner = (sx, sz, y) => new T.Vector3(sx * width(y), y, z + sz * depth(y));
  const corners = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];
  const levels = [0, 2.9, 5.6, 8.25, 10.95, 13.6, 16];
  for (let i = 0; i < levels.length - 1; i++) {
    const y = levels[i],
      top = levels[i + 1],
      main = i % 2 ? white : red;
    for (let j = 0; j < corners.length; j++) {
      const [sx, sz] = corners[j],
        [nx, nz] = corners[(j + 1) % corners.length];
      const a = corner(sx, sz, y),
        b = corner(nx, nz, y);
      const c = corner(sx, sz, top),
        d = corner(nx, nz, top);
      beam(g, a, c, 0.13, main);
      beam(g, a, b, 0.1, main);
      beam(g, c, d, 0.1, main);
      beam(g, a, d, 0.065, main);
      beam(g, b, c, 0.065, main);
    }
  }
  for (const [y, w, h, d] of [
    [9.25, 4.85, 1.15, 3.25],
    [13.2, 3.35, 0.72, 2.4],
  ]) {
    block(g, 0, y, z, w, h, d, white);
    windows(g, 0, y-.19, z+d/2+.05, w-.3, .35, 1, 16);
    block(g, 0, y-.5*h, z, w+.13, .085, d+.1, gold);
    block(g, 0, y, z, w - 0.13, h * 0.45, d + 0.04, glass(0x344b65, 0x605548));
    block(g, 0, y + h * 0.5, z, w + 0.12, 0.14, d + 0.12, red);
  }
  block(g, 0, 16.35, z, 2.5, 0.8, 1.84, red);
  for (let i = 0; i < 5; i++) {
    const base = 16.75 + i * 1.15,
      radius = 0.23 - i * 0.038;
    cyl(g, 0, base, z, radius - 0.026, radius, 1.15, i % 2 ? white : red, 8);
  }
  sphere(g, 0, 22.5, z, 0.14, rose);
}
function seoul(g) {
  const concrete = stone(0xc4c9d2, 0x55596a),
    white = stone(0xf4f3ee, 0x7c8996);
  const red = glow(0xf04d49),
    deck = glass(0x84bad0, 0x35677b),
    x = 0,
    z = -1.5;
  cyl(g, x, 0, z, 3.8, 4.7, 1.05, stone(0x394753, 0x111b22), 8);
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    cone(g, 4.5 * Math.cos(a), 0, z + 3.2 * Math.sin(a), 1.4, 6, stone(0x17342f, 0x09211b), 7);
  }
  cyl(g, x, 1, z, 0.64, 1.24, 13.1, concrete, 20);
  cyl(g, x, 9.15, z, 0.95, 0.96, 0.78, stone(0x9ea8b4, 0x414957), 24);
  for (const y of [9.15,9.84]) cyl(g,x,y,z,1.02,1.02,.075,gold,24);
  // Warm observation windows behind the blue deck bands.
  for(let k=0;k<18;k++){
    const a=(k+.5)*Math.PI/18;
    cyl(g,1.7*Math.cos(a),15.1,z+1.7*Math.sin(a),.07,.07,.35,k%3?gold:white,5);
  }
  cyl(g, x, 13.6, z, 1.55, 0.69, 0.72, white, 32);
  cyl(g, x, 14.31, z, 1.72, 1.55, 1.65, deck, 32);
  for (const y of [14.32, 14.9, 15.54, 15.96]) cyl(g, x, y, z, 1.76, 1.76, 0.16, ice, 32);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      px = 1.65 * Math.cos(a),
      pz = z + 1.65 * Math.sin(a);
    cyl(g, px, 14.47, pz, 0.025, 0.025, 1.48, white, 6);
  }
  cyl(g, x, 16.1, z, 0.52, 1.62, 0.67, concrete, 24);
  cyl(g, x, 16.76, z, 0.25, 0.49, 1.52, white, 16);
  for (let i = 0; i < 6; i++) {
    const radius = 0.24 - i * 0.03;
    cyl(g, x, 18.24 + i * 0.78, z, radius - 0.024, radius, 0.78, i % 2 ? white : red, 10);
  }
  sphere(g, x, 22.92, z, 0.1, rose);
  // Namsan ridge and its octagonal pavilion below the observation deck.
  const hill = sphere(g, 0, 0, -3, 1, stone(0x1a3035, 0x08181c));
  hill.scale.set(13, 8.2, 4.2);
  for (const side of [-1, 1]) {
    const px = side * 4.8;
    cyl(g, px, 6, -3, 0.05, 0.07, 7, white);
    for (let j = 0; j < 4; j++) cyl(g, px, 9 + j, -3, 0.09, 0.09, 0.48, red);
  }
  for (const dx of [-1.1, 0, 1.1]) cyl(g, -3.4 + dx, 7, 0.75, 0.11, 0.11, 2.1, red);
  cyl(g, -3.4, 9, 0.75, 0.65, 2.25, 0.9, stone(0x26514d, 0x164446), 8);
  cyl(g, -3.4, 9.9, 0.75, 0.1, 0.95, 0.66, gold, 8);
}
function singapore(g) {
  const dark = glass(0x334a5d, 0x12283b);
  // Cantilevered, round-ended SkyPark above the three curved slab towers.
  const bow=sphere(g,-6.32,17.53,-1,1,stone(0x93c9dc,0x426178));
  bow.scale.set(2.15,.71,1.83);
  const rim=sphere(g,-6.32,17.89,-1,1,ice);
  rim.scale.set(2.22,.15,1.87);
  for (const x of [-4.4, 0, 4.4]) {
    block(g, x, 8.2, -1, 2.55, 16.4, 2.7, dark);
    for(const side of [-1,1]){
      const xx=x+side*1.21;
      beam(g,new T.Vector3(xx,1,.48),new T.Vector3(xx,16.7,.48),.055,gold);
    }
    windows(g, x, 1.2, 0.38, 2.25, 13.8, 24, 5, 0xffd98b);
    for (let y = 2; y < 17; y += 2) block(g, x, y, 0.43, 2.65, 0.08, 0.08, ice);
  }
  // Three towers carry the long ship-shaped SkyPark, edged in a luminous rim.
  const deck = block(g, 0, 17.15, -0.95, 12.5, 0.74, 3.75, stone(0x9a9d9d, 0x252b30));
  deck.rotation.z = -0.045;
  const hull = new T.Mesh(new T.BoxGeometry(12.9, 0.35, 4.1), glow(0x72dafa));
  hull.position.set(0, 17.65, -0.95);
  hull.rotation.z = -0.045;
  g.add(hull);
  block(g, 0, 17.9, -0.95, 11.9, 0.35, 3.35, stone(0x758982, 0x273c35));
  for (let i = 0; i < 9; i++) cyl(g, -4 + i, 18.05, -0.95, 0.22, 0.22, 0.42, stone(0x54766e), 10);
  block(g, 0, 18.15, -0.95, 10.3, 0.08, 2.2, gold);
  for (const x of [-5.4, 0, 5.4]) cyl(g, x, 18.4, -0.95, 0.025, 0.045, 1.6, ice, 8);
}
function beijing(g) {
  const red = stone(0xce4329, 0x842a17),
    wall = stone(0x72211c, 0x4c1717);
  const roof = stone(0x214da9, 0x132e65),
    rim = stone(0x438dd4, 0x28588e);
  const marble = stone(0xe4dfd6, 0x444653),
    z = -1.4;
  for (const [y, r] of [
    [0, 7.15],
    [2.1, 6.6],
    [4.15, 5.94],
  ]) {
    cyl(g, 0, y, z, r, r + 0.22, 2.14, marble, 48);
    cyl(g, 0, y + 1.98, z, r + 0.16, r + 0.16, 0.17, marble, 48);
  }
  cyl(g, 0, 6.28, z, 4.4, 4.4, 4.56, wall, 48);
  // Luminous lintels under the cobalt triple eaves.
  for(const [y,r] of [[9.87,4.42],[13.65,3.83],[16.65,3.02]]){
    cyl(g,0,y,z,r,r,.11,gold,48);
    cyl(g,0,y+.22,z,r,r,.07,rim,48);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    cyl(g, 4.47 * Math.cos(a), 6.28, z + 4.47 * Math.sin(a), 0.11, 0.14, 4.56, red, 10);
  }
  block(g, 0, 8.25, z + 4.31, 1.75, 3.96, 0.18, red);
  for (const x of [-0.64, -0.32, 0, 0.32, 0.64]) block(g, x, 8.3, z + 4.42, 0.06, 3.8, 0.08, gold);
  for (const [y, r, h, top] of [
    [10.78, 5.92, 2.9, 0.64],
    [14.13, 4.75, 2.45, 0.63],
    [17.02, 3.6, 3.18, 0.15],
  ]) {
    cyl(g, 0, y - 0.19, z, r * 0.79, r * 0.79, 0.36, red, 48);
    roundProfile(
      g,
      0,
      y,
      z,
      [
        [0, -0.15],
        [r * 0.98, -0.15],
        [r, 0.025],
        [r * 0.8, h * 0.12],
        [r * 0.64, h * 0.34],
        [r * 0.48, h * 0.68],
        [r * top, h],
        [0, h],
      ],
      roof,
      64,
    );
    cyl(g, 0, y - 0.04, z, r, r * 0.985, 0.14, rim, 64);
    const edge = glow(0xd8ab68);
    cyl(g, 0, y - 0.17, z, r * 0.96, r * 0.96, 0.045, edge, 64);
    if (top > 0.2) cyl(g, 0, y + h - 0.1, z, r * top, r * top, 0.61, wall, 48);
  }
  cyl(g, 0, 20.16, z, 0.17, 0.56, 0.5, red, 32);
  sphere(g, 0, 20.9, z, 0.29, gold);
  cyl(g, 0, 21.08, z, 0.025, 0.11, 0.4, gold, 12);
}
function osakaRoof(g, y, z, w, d, h, material) {
  const ring = (sx, sz, t) => [
    sx * w * (1 - t * 0.54),
    y + h * t * t + (1 - t) ** 3 * Math.abs(sx) ** 5 * 0.37,
    z + sz * d * (1 - t * 0.985),
  ];
  const positions = [];
  const sections = 16,
    rows = 8;
  for (let face = 0; face < 4; face++) {
    const sample = (s, t) =>
      face === 0
        ? ring(s, -1, t)
        : face === 1
          ? ring(1, s, t)
          : face === 2
            ? ring(-s, 1, t)
            : ring(-1, -s, t);
    for (let row = 0; row < rows; row++)
      for (let i = 0; i < sections; i++) {
        const s = -1 + (2 * i) / sections,
          next = s + 2 / sections,
          t = row / rows,
          upper = (row + 1) / rows;
        const a = sample(s, t),
          b = sample(next, t),
          c = sample(s, upper),
          d = sample(next, upper);
        positions.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  g.add(new T.Mesh(geometry, material));
}
function osaka(g) {
  const white = stone(0xf5eee0, 0x554e44),
    green = stone(0x2e816e, 0x15483a);
  green.side = T.DoubleSide;
  const dark = stone(0x182d2b, 0x142221),
    z = -1.35;
  for (let i = 0; i < 6; i++) {
    block(g, 0, 0.55 + i * 1.08, z, 9.75 - i * 0.33, 1.12, 7.7 - i * 0.29, stone(0x777d81, 0x242b31));
  }
  let base = 6.35;
  const tiers = [
    { w: 8.3, d: 5.9, h: 2.9, gables: [-2.12, 2.12] },
    { w: 6.55, d: 4.7, h: 2.4, gables: [0] },
    { w: 5.2, d: 3.65, h: 2.12, gables: [-1.14, 1.14] },
    { w: 3.85, d: 2.95, h: 1.92, gables: [0] },
    { w: 2.72, d: 2.2, h: 1.76, gables: [0] },
  ];
  for (const [i, t] of tiers.entries()) {
    const eaveY = base + t.h,
      front = z + t.d / 2,
      roofH = i === 4 ? 1.53 : 1.23;
    block(g, 0, base + t.h / 2, z, t.w, t.h, t.d, white);
    block(g, 0, base + 0.23, z, t.w + 0.09, 0.42, t.d + 0.1, dark);
    for (let j = 0; j < Math.max(3, 7 - i); j++) {
      const x = (j / (Math.max(3, 7 - i) - 1) - 0.5) * t.w * 0.78;
      block(g, x, base + t.h * 0.59, front + 0.01, 0.2, 0.49, 0.055, dark);
    }
    osakaRoof(g, eaveY - 0.08, z, t.w * 0.62, t.d * 0.64, roofH, green);
    for(const side of [-1,1]){
      beam(g,new T.Vector3(side*t.w*.4,eaveY-.04,z+t.d*.65),
        new T.Vector3(side*t.w*.62,eaveY+.31,z+t.d*.65),.055,gold);
    }
    for (const x of t.gables) {
      const radius = t.w * (t.gables.length === 1 ? 0.23 : 0.21);
      const gable = new T.Shape();
      gable.moveTo(x - radius, eaveY - 0.74);
      gable.lineTo(x, eaveY + 0.72);
      gable.lineTo(x + radius, eaveY - 0.74);
      gable.closePath();
      const facade = new T.Mesh(new T.ShapeGeometry(gable), white);
      facade.position.z = front + 0.34;
      g.add(facade);
      beam(
        g,
        new T.Vector3(x - radius - 0.13, eaveY - 0.69, front + 0.42),
        new T.Vector3(x, eaveY + 0.84, front + 0.42),
        0.09,
        green,
      );
      beam(
        g,
        new T.Vector3(x, eaveY + 0.84, front + 0.42),
        new T.Vector3(x + radius + 0.13, eaveY - 0.69, front + 0.42),
        0.09,
        green,
      );
      block(g, x, eaveY - 0.45, front + 0.36, 0.19, 0.32, 0.04, dark);
    }
    base = eaveY + roofH - 0.15;
  }
  for (const x of [-0.58, 0.58]) {
    cyl(g, x, base + 0.02, z, 0.12, 0.2, 0.24, gold, 10);
    beam(g, new T.Vector3(x, base + 0.17, z), new T.Vector3(x * 1.42, base + 0.61, z), 0.085, gold);
  }
}
function dubai(g) {
  const silver = glass(0xb9d2d8, 0x30444b),
    x0 = 0,
    z = -1.5;
  // Burj Khalifa: offset wings step down asymmetrically around a tall central core.
  const tiers = [
    { y: 1, h: 2.1, w: 6.6, x: 0, arms: [-2.6, 0, 2.6] },
    { y: 3.1, h: 2.1, w: 5.8, x: 0.15, arms: [-2.2, 0, 2.2] },
    { y: 5.2, h: 2, w: 5.1, x: 0.3, arms: [-1.9, 0, 1.9] },
    { y: 7.2, h: 2, w: 4.5, x: 0.15, arms: [-1.55, 0, 1.55] },
    { y: 9.2, h: 1.9, w: 3.9, x: -0.05, arms: [-1.3, 0, 1.3] },
    { y: 11.1, h: 1.8, w: 3.35, x: -0.25, arms: [-0.95, 0, 0.95] },
    { y: 12.9, h: 1.7, w: 2.8, x: -0.4, arms: [-0.65, 0, 0.65] },
    { y: 14.6, h: 1.6, w: 2.25, x: -0.25, arms: [-0.4, 0, 0.4] },
    { y: 16.2, h: 1.45, w: 1.8, x: 0, arms: [-0.22, 0, 0.22] },
    { y: 17.65, h: 1.35, w: 1.38, x: 0.2, arms: [0] },
    { y: 19, h: 1.2, w: 1.02, x: 0.32, arms: [0] },
  ];
  for (const tier of tiers) {
    for (const arm of tier.arms) {
      const width = tier.arms.length === 1 ? tier.w : tier.w * 0.38;
      const xx = tier.x + arm;
      block(g, xx, tier.y + tier.h / 2, z, width, tier.h, 2.75, silver);
      block(g, xx-.42*width, tier.y+tier.h/2, z+1.39,.06,tier.h,.06,arm>0?gold:ice);
      windows(
        g,
        xx,
        tier.y + 0.12,
        z + 1.4,
        width * 0.8,
        tier.h - 0.24,
        2,
        Math.max(3, Math.floor(width / 0.3)),
        0xffdc9d,
      );
    }
    block(g, tier.x, tier.y + tier.h, z, tier.w, 0.12, 2.9, ice);
  }
  // Offset mast grows directly from the final narrow tower tier.
  cyl(g, 0.32, 20.2, z, 0.13, 0.42, 1.35, silver, 10);
  cyl(g, 0.32, 21.55, z, 0.025, 0.13, 1.35, ice, 8);
  sphere(g, 0.32, 22.9, z, 0.08, gold);
}
function bangkok(g) {
  const ivory = stone(0xe7d9ac, 0x5b4f36),
    shadow = stone(0x927c5b, 0x4e3e28);
  const tileColors = [stone(0x75a392, 0x3a6156), stone(0x9fbacd, 0x365a73), stone(0xb9845d, 0x67432d)];
  const z = -1.15;
  const amberPorcelain=glow(0xffce7a);
  function prang(x, y, depth, scale) {
    const profile = [
      [0, 0],
      [3.2, 0],
      [3.2, 0.45],
      [2.97, 0.62],
      [2.97, 1.25],
      [2.74, 1.41],
      [2.6, 2.82],
      [2.68, 2.89],
      [2.68, 3.15],
      [2.26, 3.32],
      [2.18, 4.31],
      [2.36, 4.52],
      [2.36, 4.86],
      [1.96, 5.14],
      [1.64, 6.11],
      [1.48, 7.45],
      [1.27, 8.74],
      [1.03, 9.88],
      [0.82, 10.86],
      [0.61, 11.72],
      [0.43, 12.28],
      [0.48, 12.51],
      [0.3, 12.91],
      [0.2, 13.48],
      [0, 13.55],
    ];
    roundProfile(
      g,
      x,
      y,
      depth,
      profile.map(([r, h]) => [r * scale, h * scale]),
      ivory,
      12,
    );
    const bands = [
      [0.47, 3.21],
      [1.26, 2.99],
      [2.91, 2.71],
      [3.17, 2.69],
      [4.55, 2.39],
      [4.86, 2.38],
      [5.62, 1.89],
      [6.45, 1.65],
      [7.29, 1.53],
      [8.16, 1.4],
      [9.03, 1.24],
      [9.86, 1.07],
      [10.64, 0.89],
      [11.36, 0.72],
      [12.03, 0.53],
    ];
    for (const [i, [h, r]] of bands.entries()) {
      cyl(g, x, y + h * scale, depth, r * scale, r * scale, 0.13 * scale, i%4===0?amberPorcelain:shadow, 12);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6,
          tile = block(
            g,
            x + Math.sin(a) * r * scale,
            y + (h + 0.23) * scale,
            depth + Math.cos(a) * r * scale,
            0.28 * scale,
            0.28 * scale,
            0.13 * scale,
            tileColors[(i + j) % tileColors.length],
          );
        tile.rotation.order = 'YXZ';
        tile.rotation.set(0, a, Math.PI / 4);
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        dx = Math.sin(a),
        dz = Math.cos(a);
      for (const [h, r, top] of [
        [1.52, 2.53, 2.9],
        [3.28, 2.17, 4.65],
        [4.98, 1.91, 6.5],
      ]) {
        const pier = block(
          g,
          x + dx * r * scale,
          y + ((h + top) * scale) / 2,
          depth + dz * r * scale,
          0.39 * scale,
          (top - h) * scale,
          0.35 * scale,
          ivory,
        );
        pier.rotation.y = a;
      }
    }
    cyl(g, x, y + 13.48 * scale, depth, 0.04 * scale, 0.2 * scale, 1.15 * scale, gold, 10);
  }
  for (let i = 0; i < 4; i++) {
    block(g, 0, 0.85 + i * 1.52, z, 14 - i * 0.85, 1.6, 8.6 - i * 0.62, i % 2 ? ivory : shadow);
  }
  prang(0, 6.17, z, 1.07);
  for (const x of [-4.68, 4.68]) for (const dz of [-2.05, 2.05]) prang(x, 4.6, z + dz, 0.55);
  for (let i = 0; i < 7; i++) {
    block(g, 0, 3.8 + i * 0.54, z + 3.38 - i * 0.29, 1.67, 0.5, 1.25, ivory);
  }
}
export function asia(city) {
  const g = new T.Group();
  switch (city) {
    case 'taipei':
      taipei(g);
      break;
    case 'tokyo':
      tokyo(g);
      break;
    case 'seoul':
      seoul(g);
      break;
    case 'singapore':
      singapore(g);
      break;
    case 'beijing':
      beijing(g);
      break;
    case 'osaka':
      osaka(g);
      break;
    case 'dubai':
      dubai(g);
      break;
    case 'bangkok':
      bangkok(g);
      break;
    default:
      return null;
  }
  // Tile mosaics and facade mullions share their unit cube. Batch by material,
  // keeping every transform, to avoid hundreds of individual submissions on mobile.
  const byMaterial=new Map();
  for (const child of g.children) {
    if(child.geometry!==box)continue;
    if(!byMaterial.has(child.material))byMaterial.set(child.material,[]);
    byMaterial.get(child.material).push(child);
  }
  for(const [material,children] of byMaterial){
    if(children.length<4)continue;
    const tiles=new T.InstancedMesh(box,material,children.length);
    children.forEach((child,i)=>{
      child.updateMatrix();
      tiles.setMatrixAt(i,child.matrix);
      g.remove(child);
    });
    g.add(tiles);
  }
  return g;
}
