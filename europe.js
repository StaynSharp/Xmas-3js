import * as T from './assets/three.module.js';

function surface(color, emissive) {
  return new T.MeshStandardMaterial({ color, emissive, roughness: 0.8 });
}

const stone = surface(0xc3ae8b, 0x403323);
const pale = surface(0xe9d5aa, 0x68512d);
const roof = surface(0x3c5362, 0x1b313a);
const recess = surface(0x233344, 0x101c29);
const bronze = surface(0x466b61, 0x24443a);
const gold = new T.MeshBasicMaterial({ color: 0xffce7d });
const boxGeometry = new T.BoxGeometry();

function mesh(group, geometry, material, x, y, z) {
  const piece = new T.Mesh(geometry, material);
  piece.position.set(x, y, z);
  group.add(piece);
  return piece;
}

function box(group, x, y, z, width, height, depth, material = stone) {
  const piece = mesh(group, boxGeometry, material, x, y, z);
  piece.scale.set(width, height, depth);
  return piece;
}

function cylinder(group, x, y, z, top, bottom, height, material = stone, sides = 12) {
  return mesh(group, new T.CylinderGeometry(top, bottom, height, sides), material, x, y + height / 2, z);
}

function ball(group, x, y, z, radius, material = gold) {
  return mesh(group, new T.SphereGeometry(radius, 10, 8), material, x, y, z);
}

function beam(group, a, b, radius, material) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b);
  const direction = end.clone().sub(start);
  const piece = cylinder(group, 0, 0, 0, radius, radius, direction.length(), material, 6);
  piece.position.copy(start.add(end).multiplyScalar(0.5));
  piece.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
  return piece;
}

function profile(group, points, z, depth, material) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(group, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), material, 0, 0, z);
}

function arch(group, x, y, z, width, height, material = recess) {
  const r = width / 2;
  const shape = new T.Shape();
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, height - r);
  shape.absarc(0, height - r, r, 0, Math.PI, false);
  shape.lineTo(-r, 0);
  return mesh(group, new T.ShapeGeometry(shape, 8), material, x, y, z);
}

function paris() {
  const group = new T.Group();
  const iron = surface(0x947149, 0x66401f);
  const rib = surface(0xcc9e5a, 0x9f5b26);
  const levels = [
    [0, 6.9],
    [3, 5.6],
    [6.2, 4.35],
    [9.6, 3.3],
    [12.8, 2.3],
    [16, 1.5],
    [19, 1.02],
    [22.1, 0.67],
    [24.2, 0.37],
  ];
  for (let i = 1; i < levels.length; i++) {
    const [low, a] = levels[i - 1],
      [high, b] = levels[i];
    const corners = (y, spread) => [
      [-spread, y, spread * 0.59],
      [spread, y, spread * 0.59],
      [spread, y, -spread * 0.59],
      [-spread, y, -spread * 0.59],
    ];
    const bottom = corners(low, a),
      top = corners(high, b);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      beam(group, bottom[j], top[j], i < 5 ? 0.22 : 0.13, rib);
      if (i > 3) {
        beam(group, bottom[j], top[k], 0.075, iron);
        beam(group, bottom[k], top[j], 0.075, rib);
        beam(group, top[j], top[k], 0.09, rib);
      }
    }
    if (i < 5)
      for (const side of [-1, 1]) {
        beam(group, [side * a, low, a * 0.59], [side * b, high, b * 0.59 - 0.43], 0.08, iron);
        beam(group, [side * a, low, a * 0.59 - 0.43], [side * b, high, b * 0.59], 0.08, rib);
      }
  }
  for (const front of [-1, 1]) {
    let previous = [-5.6, 3, front * 2.45];
    for (let i = 1; i <= 16; i++) {
      const theta = Math.PI * (1 - i / 16);
      const point = [5.6 * Math.cos(theta), 3 + 6.2 * Math.sin(theta), front * 2.45];
      beam(group, previous, point, 0.16, rib);
      previous = point;
    }
  }
  for (const [y, w, d] of [
    [9.6, 7.4, 4.6],
    [13, 5.2, 3.2],
    [23.2, 1.53, 1.18],
  ]) {
    box(group, 0, y, 0, w, 0.38, d, iron);
    box(group, 0, y + 0.23, d / 2, w, 0.08, 0.06, gold);
  }
  // Riveted cross-braces follow each widening pier below the first platform.
  for (const side of [-1, 1]) {
    for (let n = 0; n < 9; n++) {
      const edge = y => 6.92 - y * .37;
      const a = n * 1.04, b = a + 1.04;
      for (const inner of [0, 1]) {
        beam(group, [side * (edge(a) - inner), a, edge(a)*.59],
          [side * (edge(b) - (1-inner)), b, edge(b)*.59], .064, rib);
      }
    }
  }
  for (const y of [9.1, 12.65, 22.82]) {
    const width = y < 10 ? 6.92 : y < 14 ? 4.66 : 1.23;
    for (let j=0; j<=12; j++) ball(group, width*(j/12-.5), y, width*.33, .078, gold);
  }
  cylinder(group, 0, 24.1, 0, 0.12, 0.37, 1.05, rib);
  cylinder(group, 0, 25.1, 0, 0.035, 0.1, 1.5, gold);
  return group;
}

function amsterdam() {
  const group = new T.Group();
  const houses = [
    [9.9, 0xa75b43, 'step'],
    [12.3, 0x65504a, 'bell'],
    [14.6, 0xaa7854, 'step'],
    [11.8, 0x733b37, 'neck'],
    [13.3, 0xac7a4c, 'bell'],
    [10.7, 0x634c54, 'step'],
  ];
  houses.forEach(([height, color, crown], i) => {
    const x = (i - 2.5) * 2.72,
      z = (i % 2) * 0.16;
    const brick = surface(color, 0x493025);
    box(group, x, height / 2, z, 2.63, height, 2.55, brick);
    if (crown === 'step') {
      for (let step = 0; step < 5; step++) {
        const w = 2.58 - step * 0.47,
          y = height + step * 0.49;
        box(group, x, y + 0.24, z, w, 0.49, 2.21, brick);
        box(group, x, y + 0.48, z + 1.14, w + 0.08, 0.12, 0.23, pale);
      }
    } else {
      const outline = [
        [-1.29, 0],
        [-1.29, 0.21],
        [-0.98, 0.36],
        [-0.7, 0.7],
        [-0.59, 1.15],
        [-0.52, 1.62],
        [-0.28, 1.93],
        [0, 2.02],
        [0.28, 1.93],
        [0.52, 1.62],
        [0.59, 1.15],
        [0.7, 0.7],
        [0.98, 0.36],
        [1.29, 0.21],
        [1.29, 0],
      ];
      const points = outline.map(([dx, y]) => [
        x + (crown === 'neck' && y > 0.7 ? dx * 0.68 : dx),
        height + y,
      ]);
      profile(group, points, z - 1.1, 2.45, brick);
      points.slice(1).forEach(([px, py], j) => {
        beam(group, [...points[j], z + 1.37], [px, py, z + 1.37], 0.059, pale);
      });
    }
    box(group, x, height + 2.17, z + 1.13, 0.36, 0.25, 0.38, pale);
    // The hoist projects from each attic gable above a dark loading hatch.
    box(group,x,height+1.22,z+1.71,.13,.16,1.11,recess);
    box(group,x,height+.92,z+2.19,.055,.51,.055,gold);
    box(group,x,height+2.36,z+1.07,.54,.07,.42,pale);
    arch(group, x, height + 0.26, z + 1.41, 0.43, 0.75, gold);
    for (let y = 2.3; y < height - 1; y += 1.73)
      for (const dx of [-0.64, 0, 0.64]) {
        box(group, x + dx, y, z + 1.31, 0.46, 0.96, 0.11, pale);
        box(group, x + dx, y, z + 1.38, 0.32, 0.77, 0.03, Math.round(y + i) % 4 === 0 ? recess : gold);
        box(group, x + dx, y, z + 1.41, 0.033, 0.75, 0.025, brick);
      }
  });
  return group;
}

function berlin() {
  const group = new T.Group();
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 2.44;
    for (const z of [-1.65, 1.45]) {
      box(group, x, 0.51, z, 1.5, 0.56, 1.55, stone);
      cylinder(group, x, 0.79, z, 0.46, 0.62, 10.3, stone, 16);
      cylinder(group, x, 11.08, z, 0.75, 0.46, 0.37, pale);
      box(group, x, 11.54, z, 1.45, 0.26, 1.4, pale);
    }
  }
  box(group, 0, 12.14, -0.1, 14.6, 1.08, 4.5);
  box(group, 0, 12.72, -0.1, 15, 0.24, 4.78, pale);
  box(group, 0, 13.13, -0.1, 14.27, 0.62, 4.15, stone);
  for (let x = -6.8; x <= 6.8; x += 0.43) box(group, x, 12.2, 2.21, 0.15, 0.49, 0.14, pale);
  // Backlit entablature and the Victory wreath above the four horses.
  box(group,0,12.78,2.32,15,.103,.16,gold);
  for(let i=-2; i<=2; i++)box(group,2.44*i,11.39,1.52,1.16,.2,.52,gold);
  mesh(group,new T.TorusGeometry(.49,.082,5,16),gold,.47,16.42,-.6);
  box(group,.47,17.03,-.6,.09,.52,.11,bronze);
  box(group,.47,17.07,-.6,.42,.09,.11,bronze);
  box(group, 0, 13.63, 0, 4.72, 0.36, 2.6, bronze);
  for (const x of [-1.73, -0.58, 0.58, 1.73]) {
    ball(group, x, 14.23, 0.29, 0.45, bronze).scale.set(0.72, 0.73, 1.55);
    beam(group, [x, 14.25, 0.53], [x, 15.18, 0.84], 0.19, bronze);
    ball(group, x, 15.2, 0.97, 0.22, bronze).scale.z = 1.57;
    for (const dx of [-0.21, 0.21]) beam(group, [x + dx, 14.3, 0.55], [x + dx, 13.82, 1.13], 0.085, bronze);
  }
  box(group, 0, 14.54, -0.76, 0.53, 1.18, 0.47, bronze);
  ball(group, 0, 15.27, -0.76, 0.22, bronze);
  beam(group, [0, 14.18, -0.71], [0.47, 16.15, -0.61], 0.067, bronze);
  return group;
}

function vienna() {
  const group = new T.Group();
  const tiles = [surface(0xb29958, 0x866535), surface(0x7d9c74, 0x467356), roof];
  box(group, -1.63, 5.95, -0.3, 10.95, 11.9, 4.1);
  const base = 11.75,
    ridge = 19.35,
    front = 2.05,
    rear = -1.92;
  profile(
    group,
    [
      [-7.3, base],
      [-7.3, ridge],
      [2.35, ridge],
      [2.35, base],
    ],
    rear,
    0.03,
    roof,
  );
  const shingle = new T.PlaneGeometry(0.56, 0.61);
  for (let row = 0; row < 15; row++) {
    const f = (row + 0.5) / 15;
    for (let col = 0; col < 18; col++) {
      const pattern = (col + Math.abs(row - 7)) % 8;
      const piece = mesh(
        group,
        shingle,
        tiles[pattern < 2 ? 0 : pattern < 5 ? 1 : 2],
        -7.14 + col * 0.536,
        base + f * (ridge - base),
        front + f * (rear - front),
      );
      piece.rotation.x = -0.48;
    }
  }
  const x = 4.23;
  box(group, x, 8.3, 0, 3.12, 16.6, 3.2);
  for (const y of [8, 12.7, 16.6]) box(group, x, y, 0, 3.48, 0.22, 3.48, pale);
  cylinder(group, x, 16.5, 0, 0.62, 1.73, 3.0, stone, 8);
  cylinder(group, x, 19.35, 0, 0.07, 0.69, 6.0, pale, 8);
  for (const dx of [-1.22, 1.22])
    for (const z of [-1.25, 1.25]) {
      cylinder(group, x + dx, 16.3, z, 0.05, 0.35, 3.13, pale, 8);
    }
  for(const dx of [-6.3,-4.6,-2.9,-1.2,.5]){
    arch(group,dx,7.65,1.84,.5,3.47,gold);
    box(group,dx,9.18,1.89,.08,3.17,.12,stone);
  }
  for(let n=-2;n<=2;n++) {
    const a=n*Math.PI/4;
    beam(group,[x+.7*Math.sin(a),19.35,.7*Math.cos(a)],[x,25.36,0],.044,gold);
  }
  cylinder(group, x, 25.25, 0, 0.03, 0.065, 0.85, gold);
  for (const y of [8.6, 13.2]) arch(group, x, y, 1.62, 1.04, 2.74);
  for (const dx of [-6.3, -4.6, -2.9, -1.2, 0.5]) {
    arch(group, dx, 7.5, 1.77, 0.88, 4.0);
    box(group, dx + 0.65, 8.2, 1.81, 0.29, 6.21, 0.34, pale);
  }
  return group;
}

function rome() {
  const group = new T.Group();
  const wall = surface(0xa98e69, 0x5e412b);
  const sections = 19;
  for (let i = 0; i < sections; i++) {
    const angle = (i - 9) * 0.15;
    const bay = new T.Group();
    bay.position.set(7.85 * Math.sin(angle), 0, 3.52 * Math.cos(angle));
    bay.rotation.y = angle * 0.57;
    group.add(bay);
    const width = 1.22;
    const floors = i < 12 ? 4 : i < 15 ? 3 : 2;
    box(bay, 0, floors * 2.9 + 2.85, -0.2, width, 0.25, 0.84, pale);
    box(bay, 0, (floors * 2.9 + 2.8) / 2, -0.22, width, floors * 2.9 + 2.8, 0.7, wall);
    for (let level = 0; level < floors; level++) {
      const y = 3.17 + level * 2.9;
      if (level === 3) box(bay, 0, y + 1.13, 0.145, 0.25, 0.97, 0.06, recess);
      else {
        arch(bay, 0, y, 0.15, 0.72, 2.08);
        if((i+level)%4!==0)arch(bay,0,y,.165,.52,.92+(i%3)*.23,gold);
        box(bay,0,y+2.16,.22,.19,.25,.14,pale);
      }
      box(bay, width * 0.42, y + 1.03, 0.15, 0.16, 2.65, 0.2, pale);
      box(bay, 0, y - 0.15, 0.12, width, 0.23, 0.6, pale);
    }
  }
  // The sheltered back wall peeks over the break in the outer ring.
  for (let i = 0; i < 13; i++) {
    const angle = (i - 6) * 0.17;
    const x = 7.5 * Math.sin(angle),
      z = -3.28 * Math.cos(angle);
    box(group, x, 5.5, z, 1.32, 11, 0.8, wall);
    arch(group, x, 8.1, z + 0.43, 0.58, 1.84);
  }
  box(group, -4.1, 13.59, 1.42, 0.32, 4.2, 1.06, stone);
  return group;
}

function barcelona() {
  const group = new T.Group();
  const sandstone = surface(0xc2a178, 0x624326);
  const mosaic = surface(0x8b9e77, 0x4a674c);
  box(group, 0, 5.4, 0, 11.2, 10.8, 4.2, sandstone);
  profile(
    group,
    [
      [-4.1, 10.4],
      [-2.6, 13.1],
      [-1.2, 13.85],
      [0, 16.32],
      [1.2, 13.85],
      [2.6, 13.1],
      [4.1, 10.4],
    ],
    0.3,
    1.98,
    stone,
  );
  for (const [x, z, height] of [
    [-4.66, 0.1, 20.81],
    [-2.26, 0.23, 23.42],
    [2.26, 0.23, 23.42],
    [4.66, 0.1, 20.81],
    [-1.0, -1.77, 25.75],
    [1.0, -1.77, 25.13],
  ]) {
    cylinder(group, x, 7.5, z, 0.87, 1.22, 4.4, sandstone, 10);
    cylinder(group, x, 11.9, z, 0.27, 0.87, height - 11.9, sandstone, 12);
    for (let y = 12.9; y < height - 0.85; y += 1.22) {
      const r = 0.87 - ((y - 11.9) * 0.6) / (height - 11.9);
      for (const dx of [-0.31, 0.31])
        arch(group, x + dx * r, y, z + r, Math.max(0.11, 0.35 * r), 0.83, recess);
      if (Math.round(y) % 3 === 0) cylinder(group, x, y - 0.2, z, r + 0.045, r + 0.045, 0.11, pale);
    }
    cylinder(group, x, height - 0.34, z, 0.2, 0.37, 0.6, mosaic);
    ball(group, x, height + 0.36, z, 0.31, pale).scale.y = 1.34;
    box(group, x, height + 0.52, z + 0.11, 0.48, 0.1, 0.15, gold);
  }
  for (const x of [-3.08, 0, 3.08]) {
    arch(group, x, 5.3, 2.32, 1.92, 4.3, recess);
    for (const dx of [-1.05, 1.05]) beam(group, [x + dx, 5.3, 2.31], [x, 10.1, 2.55], 0.19, pale);
  }
  // Coloured ceramic pinnacle collars and the glowing rose-window tracery.
  const glass=[surface(0x378aaa,0x196589),surface(0xc33b46,0x99192d),gold];
  for (const [x,h,z] of [[4.66,20.81,.1],[2.26,23.42,.23]]) {
    for(const sign of [-1,1]) for(let j=0;j<3;j++)
      cylinder(group,sign*x,h-.95+j*.24,z,.35,.38,.21,glass[j],9);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    ball(group,Math.cos(a)*.37,12.08+Math.sin(a)*.45,2.33,.15,glass[j%3]);
  }
  const rose = mesh(group, new T.TorusGeometry(0.62, 0.095, 8, 22), gold, 0, 12.08, 2.31);
  rose.scale.y = 1.2;
  return group;
}

const builders = { paris, berlin, rome, barcelona, amsterdam, vienna };

export function europe(city) {
  const source = builders[city]?.();
  if (!source) return null;
  // All these landmarks are static. Bake local transforms into one mesh per
  // material so hundreds of tiles, rails and windows cost only a few draws.
  source.updateMatrixWorld(true);
  const batches = new Map();
  source.traverse(part => {
    if (!part.isMesh) return;
    const {geometry, material} = part;
    const batch = batches.get(material) || {positions:[], normals:[], indices:[]};
    batches.set(material,batch);
    const offset = batch.positions.length / 3;
    const {position,normal} = geometry.attributes;
    const normalMatrix = new T.Matrix3().getNormalMatrix(part.matrixWorld);
    const v = new T.Vector3();
    for(let k=0;k<position.count;k++) {
      v.fromBufferAttribute(position,k).applyMatrix4(part.matrixWorld);
      batch.positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,k).applyNormalMatrix(normalMatrix);
      batch.normals.push(v.x,v.y,v.z);
    }
    if(geometry.index) for(const k of geometry.index.array)batch.indices.push(k+offset);
    else for(let k=0;k<position.count;k++)batch.indices.push(k+offset);
  });
  const assembled=new T.Group();
  for(const [material,{positions,normals,indices}] of batches) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setIndex(indices);
    assembled.add(new T.Mesh(geometry,material));
  }
  return assembled;
}
