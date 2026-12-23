/*
 * A small, asset-free snowflake generator for Little Light.
 *
 * `points` is a single finger stroke in normalised, y-up coordinates.  The
 * stroke is repeated around a six-fold ice crystal so every greeting has its
 * own recognisable centre motif.
 */
export function crystal(T, points = []) {
  const group = new T.Group();
  group.name = 'little-light-snowflake';

  const finitePoints = Array.isArray(points)
    ? points.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
    : [];
  const source = finitePoints.length > 1 ? finitePoints : fallbackHeart();
  const strokes=[[]]
  for(const p of source){
    if(p[0]>1){if(strokes.at(-1).length)strokes.push([])}
    else strokes.at(-1).push(p)
  }
  const normalized=normaliseStroke(strokes.flat())
  let cursor=0
  const lines=strokes.map(path=>normalized.slice(cursor,cursor+=path.length))

  const ice = [];
  const facets = [];
  const gold = [];
  const goldDots = [];
  const armCount = 6;
  const turn = Math.PI * 2 / armCount;
  const rotate = (x, y, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [x * c - y * s, x * s + y * c];
  };
  const addSegment = (target, a, b, z = 0) => target.push(a[0], a[1], z, b[0], b[1], z);

  // Branching arms are batched into one line object.  A second, faint set of
  // lines gives the crystal a cold inner glow without a texture or asset.
  for (let arm = 0; arm < armCount; arm += 1) {
    const angle = arm * turn;
    const direction = (r) => rotate(r, 0, angle);
    addSegment(ice, direction(.13), direction(.91), .005);
    addSegment(ice, direction(.18), direction(.73), .008);
    for(let j=0;j<9;j++){
      const r=.34+j*.063, length=.13+.11*Math.sin(j*.37);
      for(const side of [-1,1]){
        const branch=t=>rotate(r+t*.71,side*t*.71,angle);
        addSegment(ice,direction(r),branch(length));
        for(let k=1;k<6;k++){
          const t=k*length/6;
          addSegment(ice,branch(t),rotate(r+t*.71+.048,side*t*.71,angle));
          addSegment(ice,branch(t),rotate(r+t*.71,side*(t*.71+.048),angle));
        }
      }
    }
    const tip=direction(.99),left=rotate(.86,.049,angle),right=rotate(.86,-.049,angle);
    for(const point of [left,right]){
      addSegment(ice,direction(.75),point);
      addSegment(ice,point,tip);
    }
    const shoulder = direction(.82);
    const behind = direction(.88);
    facets.push(
      shoulder[0], shoulder[1], .018, left[0], left[1], .018, tip[0], tip[1], .018,
      shoulder[0], shoulder[1], .018, tip[0], tip[1], .018, right[0], right[1], .018,
      behind[0], behind[1], -.018, tip[0], tip[1], -.018, left[0], left[1], -.018,
      behind[0], behind[1], -.018, right[0], right[1], -.018, tip[0], tip[1], -.018,
    );

    // The sender's gesture sits on each arm as a small golden ornament.
    for(const stroke of lines){
    for (const [x, y] of stroke) {
      const [px, py] = rotate(x + .42, y, angle);
      goldDots.push(px, py, .045);
    }
    for (let i = 1; i < stroke.length; i += 1) {
      const a = rotate(stroke[i - 1][0] + .42, stroke[i - 1][1], angle);
      const b = rotate(stroke[i][0] + .42, stroke[i][1], angle);
      addSegment(gold, a, b, .045);
    }
    }
  }

  const iceMaterial = new T.LineBasicMaterial({
    color: 0x9feaff,
    transparent: true,
    opacity: .94,
    depthWrite: false,
  });
  const iceGlowMaterial = new T.LineBasicMaterial({
    color: 0x355d9b,
    transparent: true,
    opacity: .30,
    depthWrite: false,
  });
  const goldMaterial = new T.LineBasicMaterial({
    color: 0xffd477,
    transparent: true,
    opacity: .98,
    depthWrite: false,
  });
  const dotMaterial = new T.PointsMaterial({
    color: 0xffedaa,
    size: 2.5,
    transparent: true,
    opacity: .95,
    depthWrite: false,
    sizeAttenuation: false,
  });
  const facetMaterial = new T.MeshBasicMaterial({
    color: 0xa9eaff,
    transparent: true,
    opacity: .26,
    side: T.DoubleSide,
    depthWrite: false,
  });

  group.add(lineSegments(T, ice, iceMaterial));
  group.add(lineSegments(T, ice, iceGlowMaterial, .012));
  group.add(lineSegments(T, gold, goldMaterial));
  group.add(pointsObject(T, goldDots, dotMaterial));
  const facetGeometry = new T.BufferGeometry();
  facetGeometry.setAttribute('position', new T.Float32BufferAttribute(facets, 3));
  group.add(new T.Mesh(facetGeometry, facetMaterial));

  const core = new T.Mesh(
    new T.IcosahedronGeometry(.12, 1),
    new T.MeshBasicMaterial({ color: 0xcaf4ff, transparent: true, opacity: .48, wireframe: true, depthWrite: false }),
  );
  core.position.z = .035;
  group.add(core);

  // The caller may animate rotation and scale.  Keep this object centred and
  // make the furthest crystal tip exactly one unit from the origin.
  group.scale.setScalar(.99);
  return group;
}

export const SPARKLE_SHAPES = Object.freeze(['heart', 'star', 'infinity', 'initial', 'tree', 'snowflake']);

/**
 * Build a small, deterministic outline for the recipient-only sparkle. These
 * are intentionally points rather than assets: the phone can draw the same
 * little gesture at any size, and no recipient data needs to leave the URL
 * fragment.
 */
export function sparklePoints(shape = 'star', label = '') {
  const kind = SPARKLE_SHAPES.includes(shape) ? shape : 'star';
  if (kind === 'heart') {
    return [Array.from({ length: 121 }, (_, i) => {
      const a = i * Math.PI * 2 / 120;
      return [.78 * Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 21];
    })];
  }
  if (kind === 'infinity') {
    return [Array.from({ length: 161 }, (_, i) => {
      const a = i * Math.PI * 2 / 160;
      return [.82 * Math.sin(a), .5 * Math.sin(a) * Math.cos(a)];
    })];
  }
  if (kind === 'tree') {
    return [
      [[0, .88], [-.18, .56], [.16, .56], [-.35, .17], [.31, .17], [-.55, -.28], [.5, -.28], [-.72, -.69], [.67, -.69]],
      [[-.1, -.69], [-.1, -.92], [.1, -.92], [.1, -.69]],
      [[-.15, .9], [0, 1.06], [.15, .9], [-.15, .9]],
    ];
  }
  if (kind === 'initial') return [initialPoints(label)];
  if (kind === 'snowflake') {
    const arms = [];
    for (let i = 0; i < 6; i += 1) {
      const a = i * Math.PI / 3;
      const c = Math.cos(a), s = Math.sin(a);
      arms.push([[0, 0], [.86 * c, .86 * s]]);
      for (const side of [-1, 1]) {
        const r = .56, branch = .23;
        arms.push([[r * c, r * s], [(r - branch * .45) * c - side * branch * s, (r - branch * .45) * s + side * branch * c]]);
      }
    }
    return arms;
  }
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? .36 : .86;
    points.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return [points];
}

export function sparkle(T, shape = 'star', label = '') {
  const kind = SPARKLE_SHAPES.includes(shape) ? shape : 'star';
  if (kind === 'snowflake') return crystal(T, []);
  const group = new T.Group();
  group.name = `recipient-sparkle-${kind}`;
  const paths = sparklePoints(kind, label);
  const vertices = paths.flatMap(path => path.map(([x, y]) => new T.Vector3(x, y, .03)));
  const lineMaterial = new T.LineBasicMaterial({ color: 0xffd477, transparent: true, opacity: .98, depthWrite: false });
  const glowMaterial = new T.LineBasicMaterial({ color: 0x8cddff, transparent: true, opacity: .35, depthWrite: false });
  let cursor = 0;
  for (const path of paths) {
    const count = path.length;
    const geometry = new T.BufferGeometry().setFromPoints(vertices.slice(cursor, cursor + count));
    const glow = new T.Line(geometry.clone(), glowMaterial);
    const line = new T.Line(geometry, lineMaterial);
    group.add(glow, line);
    cursor += count;
  }
  const dotGeometry = new T.BufferGeometry().setFromPoints(vertices);
  group.add(new T.Points(dotGeometry, new T.PointsMaterial({
    color: 0xffefb1, size: 4.2, sizeAttenuation: false, transparent: true, opacity: .92, depthWrite: false,
  })));
  group.scale.setScalar(.99);
  return group;
}

const INITIALS = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};

function initialPoints(label) {
  const rows = INITIALS[(String(label).trim()[0] || '?').toUpperCase()] || ['11111', '00001', '00110', '00100', '00110', '00001', '11111'];
  const points = [];
  rows.forEach((row, y) => [...row].forEach((on, x) => {
    if (on === '1') points.push([(x - 2) * .31, (.5 - y / 6) * .31]);
  }));
  return points;
}

function normaliseStroke(source) {
  let cx = 0, cy = 0;
  for (const [x, y] of source) { cx += x; cy += y; }
  cx /= source.length;
  cy /= source.length;
  const centred = source.map(([x, y]) => [x - cx, y - cy]);
  let extent = 0;
  for (const [x, y] of centred) extent = Math.max(extent, Math.hypot(x, y));
  const scale = extent > 0 ? .19 / extent : .19;
  return centred.map(([x, y]) => [y * scale*1.38, -x * scale*1.13]);
}

function lineSegments(T, values, material, zOffset = 0) {
  const geometry = new T.BufferGeometry();
  if (zOffset) {
    for (let i = 2; i < values.length; i += 3) values[i] += zOffset;
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3));
  return new T.LineSegments(geometry, material);
}

function pointsObject(T, values, material) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(values, 3));
  return new T.Points(geometry, material);
}

function fallbackHeart() {
  const result = [];
  for (let i = 0; i <= 32; i += 1) {
    const t = Math.PI * 2 * i / 32;
    result.push([.46 * 16 * Math.sin(t) ** 3, .46 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
  }
  return result;
}
