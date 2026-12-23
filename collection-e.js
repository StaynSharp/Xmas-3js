// Analytic miniatures for collection E. Coordinates are bounded to width [-22..22],
// height [0..26], depth [-10..10], centered near x=0, z=0, resting at y=0.
import * as T from './assets/three.module.js';

export const zh = {
  104: '平安金融中心',
  105: '雷峰塔',
  106: '八坂塔',
  107: '澳门旅游塔',
  108: '加拿大国家电视塔',
  109: '圣索菲亚大教堂',
};

const gold = 0xffcc71,
  amber = 0xff9236,
  ice = 0x97ebff,
  ivory = 0xffe6b2,
  red = 0xe44427,
  dark = 0x192139,
  slate = 0x2a3552,
  teal = 0x267172,
  ochre = 0xc26a40,
  brick = 0xb44229,
  cream = 0xf1cc90,
  grey = 0x828da2,
  stone = 0xa99e8d;

const tau = Math.PI * 2;
const { cos, sin } = Math;
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 12, 8);
const GLOW_COLORS = new Set([gold, amber, ice, ivory, red]);

// Bake colours and transforms into two draw calls (matte lit + emissive accent).
export function build(i) {
  const group = new T.Group();
  const batches = [[], []];
  const tints = [[], []];
  const axis = new T.Vector3(0, 1, 0);
  const scratch = new T.Vector3();
  const pose = new T.Object3D();
  const cylCache = new Map();

  function getCyl(rt, rb, n) {
    const key = `${rt.toFixed(4)}_${rb.toFixed(4)}_${n}`;
    let geo = cylCache.get(key);
    if (!geo) {
      geo = new T.CylinderGeometry(rt, rb, 1, n);
      cylCache.set(key, geo);
    }
    return geo;
  }

  function add(geo, x, y, z, w, h, d, c, rotation = 0, ry = 0) {
    const b = GLOW_COLORS.has(c) ? 1 : 0;
    const rgb = new T.Color(c);
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    if (typeof rotation === 'number') {
      pose.rotation.set(0, ry, rotation);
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

  const box = (x, y, z, w, h, d, c, rz = 0, ry = 0) =>
    add(cube, x, y + h / 2, z, w, h, d, c, rz, ry);

  const orb = (x, y, z, r, h, c) => add(ball, x, y, z, r, h, r, c);

  function round(x, y, z, rb, rt, h, c, n = 16, depth = 1, ry = 0) {
    const rMax = Math.max(rb, rt, 0.0001);
    const geo = getCyl(rt / rMax, rb / rMax, n);
    add(geo, x, y + h / 2, z, rMax, h, rMax * depth, c, 0, ry);
  }

  function line(a, b, w, c) {
    const va = new T.Vector3(a[0], a[1], a[2]);
    const vb = new T.Vector3(b[0], b[1], b[2]);
    const v = vb.sub(va);
    const len = v.length();
    if (len < 1e-5) return;
    add(
      cube,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      len,
      w,
      c,
      v.normalize()
    );
  }

  // Swept polygonal pagoda roof with upturned eaves and glowing trim.
  function polyEaves(x, y, z, rIn, rOut, h, sides, wallC, trimC, rotOffset = 0) {
    const pos = [];
    const rings = [0, 0.35, 0.72, 1.0];
    const rAt = (t) => rOut + (rIn - rOut) * Math.pow(t, 0.85);
    const yAt = (t) => y + h * (0.14 * (1 - t) + 0.86 * t * t);
    const cornerLift = h * 0.32;

    for (let s = 0; s < sides; s++) {
      const a0 = rotOffset + (s * tau) / sides;
      const a1 = rotOffset + ((s + 1) * tau) / sides;
      const pt = (ang, t, edge) => {
        const r = rAt(t);
        const lift = t === 0 && edge ? cornerLift : 0;
        return [x + r * cos(ang), yAt(t) + lift, z + r * sin(ang)];
      };
      for (let k = 0; k < rings.length - 1; k++) {
        const t0 = rings[k];
        const t1 = rings[k + 1];
        const p00 = pt(a0, t0, true);
        const p10 = pt(a1, t0, true);
        const p01 = pt(a0, t1, false);
        const p11 = pt(a1, t1, false);
        pos.push(...p00, ...p10, ...p01, ...p10, ...p11, ...p01);
      }
      // Glowing eave edge & hip ridge accent
      const e0 = pt(a0, 0, true);
      const e1 = pt(a1, 0, true);
      line(e0, e1, 0.09, trimC);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    add(geo, 0, 0, 0, 1, 1, 1, wallC);
  }

  // 104: Shenzhen — Ping An Finance Centre
  if (i === 104) {
    // Low granite/glass podium and flanking side wings
    box(0, 0, 0, 9.6, 1.3, 5.4, dark);
    box(0, 1.25, 0, 9.8, 0.14, 5.6, grey);
    for (const s of [-1, 1]) {
      box(s * 3.6, 1.3, 0, 2.1, 3.2, 3.8, slate);
      box(s * 3.6, 4.5, 0, 2.2, 0.14, 3.9, ice);
      for (let k = 0; k < 3; k++) {
        box(s * 3.6, 1.7 + k * 0.85, 1.92, 1.5, 0.28, 0.1, k === 0 ? amber : gold);
      }
    }
    // Main lobby glow
    for (let k = -2; k <= 2; k++) {
      box(k * 0.72, 0.2, 2.72, 0.36, 0.9, 0.1, amber);
    }

    // Tapered chamfered supertall shaft (8-sided rotated by tau/16 so flat faces align with axes)
    const rot8 = tau / 16;
    const shaftBaseY = 1.3;
    const shaftH = 17.5;
    const rBot = 2.85;
    const rTop = 1.95;
    round(0, shaftBaseY, 0, rBot, rTop, shaftH, dark, 8, 1, rot8);

    // 8 vertical corner fins tapering with the shaft
    for (let s = 0; s < 8; s++) {
      const a = rot8 + (s * tau) / 8;
      const ca = cos(a);
      const sa = sin(a);
      line(
        [rBot * 1.03 * ca, shaftBaseY, rBot * 1.03 * sa],
        [rTop * 1.05 * ca, shaftBaseY + shaftH + 1.4, rTop * 1.05 * sa],
        0.15,
        grey
      );
    }

    // Diagonal V-chevron bracing & subtle warm/ice glass ribbon bands on front/back/sides
    const tiers = 5;
    const tierH = shaftH / tiers;
    for (let t = 0; t < tiers; t++) {
      const y0 = shaftBaseY + t * tierH;
      const y1 = y0 + tierH;
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      const w0 = (rBot + (rTop - rBot) * f0) * 0.93;
      const w1 = (rBot + (rTop - rBot) * f1) * 0.93;
      // Horizontal floor belt
      round(0, y0, 0, w0 * 1.09, w0 * 1.09, 0.14, t % 2 === 0 ? ice : gold, 8, 1, rot8);

      // V-chevron megabraces on front (+z) and back (-z)
      for (const sz of [-1, 1]) {
        const z0 = sz * w0 * 0.99;
        const z1 = sz * w1 * 0.99;
        line([-w0 * 0.62, y0, z0], [0, y1, z1], 0.11, grey);
        line([w0 * 0.62, y0, z0], [0, y1, z1], 0.11, grey);
        // Subtle vertical lit window slits inside each bay
        for (const sx of [-0.36, 0, 0.36]) {
          box(sx * w0, y0 + 0.35, z0 + sz * 0.04, 0.11, tierH - 0.7, 0.08, (t + Math.abs(sx * 10)) % 2 < 1 ? gold : ice);
        }
      }
      // Side face braces
      for (const sx of [-1, 1]) {
        const x0 = sx * w0 * 0.99;
        const x1 = sx * w1 * 0.99;
        line([x0, y0, -w0 * 0.58], [x1, y1, 0], 0.1, grey);
        line([x0, y0, w0 * 0.58], [x1, y1, 0], 0.1, grey);
      }
    }

    // Stepped crown tapering to a crisp spire apex
    const crownY = shaftBaseY + shaftH;
    round(0, crownY, 0, rTop, rTop * 0.66, 2.2, slate, 8, 1, rot8);
    round(0, crownY + 2.2, 0, rTop * 0.66, rTop * 0.25, 1.8, dark, 8, 1, rot8);
    round(0, crownY + 2.2, 0, rTop * 0.69, rTop * 0.69, 0.14, ice, 8, 1, rot8);
    // Glowing crown vertical ribs
    for (let s = 0; s < 4; s++) {
      const a = (s * tau) / 4;
      line(
        [rTop * 0.95 * cos(a), crownY, rTop * 0.95 * sin(a)],
        [0.14 * cos(a), crownY + 4.1, 0.14 * sin(a)],
        0.1,
        gold
      );
    }
    // Crisp spire needle
    round(0, crownY + 3.9, 0, 0.18, 0.03, 2.8, ivory, 8);
    orb(0, crownY + 6.7, 0, 0.16, 0.16, ice);
  }

  // 105: Hangzhou — Leifeng Pagoda
  if (i === 105) {
    // Raised octagonal stone terrace base
    round(0, 0, 0, 6.2, 5.8, 1.3, stone, 8, 0.85, tau / 16);
    round(0, 1.3, 0, 5.1, 4.9, 1.2, cream, 8, 0.85, tau / 16);
    round(0, 2.48, 0, 5.2, 5.2, 0.14, gold, 8, 0.85, tau / 16);
    // Front terrace stairs & glowing arch portal
    for (let s = 0; s < 4; s++) {
      box(0, s * 0.32, 4.8 - s * 0.25, 2.4 - s * 0.2, 0.32, 0.4, stone);
    }
    box(0, 1.35, 4.25, 1.1, 1.0, 0.2, amber);

    // Classic octagonal 5-tier Chinese pagoda
    let y = 2.6;
    for (let t = 0; t < 5; t++) {
      const rWall = 3.55 - t * 0.34;
      const rEave = rWall + 1.35 - t * 0.1;
      const wallH = 2.65 - t * 0.16;
      const roofH = 1.05 - t * 0.06;

      // Timber/ochre octagonal core
      round(0, y, 0, rWall, rWall * 0.96, wallH, t % 2 === 0 ? ochre : brick, 8, 1, tau / 16);
      // Dark gallery balustrade & glowing amber arch windows on visible faces
      round(0, y + 0.1, 0, rWall * 1.1, rWall * 1.1, 0.24, dark, 8, 1, tau / 16);
      for (let f = 0; f < 8; f++) {
        const a = (f * tau) / 8;
        if (sin(a) >= -0.4) {
          const wx = rWall * 0.94 * cos(a);
          const wz = rWall * 0.94 * sin(a);
          box(wx, y + 0.55, wz, 0.48, wallH * 0.5, 0.48, amber, 0, -a);
        }
      }
      // Upturned golden-lit sweeping octagonal eaves
      polyEaves(0, y + wallH - 0.1, 0, rWall * 0.85, rEave, roofH, 8, dark, gold, tau / 16);
      y += wallH + roofH * 0.62;
    }

    // Top octagonal spire roof & tall golden finial
    polyEaves(0, y - 0.15, 0, 0.45, 2.35, 1.35, 8, dark, gold, tau / 16);
    const finY = y + 1.15;
    round(0, finY, 0, 0.58, 0.36, 0.55, gold, 8);
    round(0, finY + 0.55, 0, 0.22, 0.06, 2.8, gold, 10);
    for (let k = 0; k < 4; k++) {
      round(0, finY + 0.9 + k * 0.42, 0, 0.36 - k * 0.05, 0.36 - k * 0.05, 0.09, amber, 10);
    }
    orb(0, finY + 3.4, 0, 0.2, 0.25, gold);
  }

  // 106: Kyoto — Yasaka Pagoda (Hokan-ji)
  if (i === 106) {
    // Stepped stone plinth
    box(0, 0, 0, 6.8, 0.7, 6.8, stone);
    box(0, 0.7, 0, 5.6, 0.85, 5.6, grey);
    box(0, 1.55, 0, 5.75, 0.12, 5.75, cream);

    // Slender, graceful 5-story square Japanese wooden pagoda
    let y = 1.65;
    for (let t = 0; t < 5; t++) {
      const rCore = 2.15 - t * 0.19;
      const rEave = 4.45 - t * 0.36;
      const wallH = 2.2 - t * 0.1;
      const roofH = 1.18 - t * 0.05;

      // Dark timber square core
      round(0, y, 0, rCore, rCore * 0.97, wallH, dark, 4, 1, tau / 8);
      // Warm lit shoji-amber paper lattice slits & corner timber posts
      for (let f = 0; f < 4; f++) {
        const a = (f * tau) / 4;
        const dist = rCore * 0.72;
        const cx = dist * cos(a);
        const cz = dist * sin(a);
        for (const off of [-0.42, 0, 0.42]) {
          const ox = cx - off * sin(a);
          const oz = cz + off * cos(a);
          box(ox, y + 0.38, oz, 0.16, wallH * 0.62, 0.16, off === 0 ? ivory : amber);
        }
      }
      // Wide sweeping upward-curved dark tile eaves with subtle amber under-eave glow
      round(0, y + wallH - 0.18, 0, rCore * 1.12, rCore * 1.12, 0.16, amber, 4, 1, tau / 8);
      polyEaves(0, y + wallH - 0.05, 0, rCore * 0.88, rEave, roofH, 4, slate, grey, tau / 8);
      y += wallH + roofH * 0.58;
    }

    // Tall slender bronze sorin spire with 9 rings
    const sorinY = y + 0.3;
    round(0, sorinY, 0, 0.65, 0.4, 0.55, dark, 4, 1, tau / 8);
    round(0, sorinY + 0.55, 0, 0.42, 0.28, 0.4, gold, 10);
    round(0, sorinY + 0.95, 0, 0.14, 0.04, 4.9, ivory, 10);
    for (let r = 0; r < 9; r++) {
      round(0, sorinY + 1.35 + r * 0.34, 0, 0.28 - r * 0.012, 0.28 - r * 0.012, 0.07, gold, 10);
    }
    orb(0, sorinY + 5.75, 0, 0.18, 0.22, gold);
  }

  // 107: Macau — Macau Tower
  if (i === 107) {
    // Low waterfront base podium
    box(0, 0, 0, 10.2, 1.3, 6.2, slate);
    box(-1.6, 1.3, 0.2, 6.2, 0.9, 4.4, grey);
    box(-1.6, 1.5, 2.42, 5.2, 0.45, 0.1, amber);
    for (let k = -4; k <= 4; k++) {
      box(k * 1.05, 0.25, 3.12, 0.65, 0.75, 0.1, k % 2 === 0 ? gold : ice);
    }

    // Slender slightly tapering concrete shaft
    const shaftY = 1.3;
    const shaftH = 13.0;
    round(0, shaftY, 0, 1.15, 0.85, shaftH, cream, 16);
    // Vertical glowing elevator/accent fins
    for (let s = 0; s < 4; s++) {
      const a = (s * tau) / 4;
      line(
        [1.14 * cos(a), shaftY, 1.14 * sin(a)],
        [0.86 * cos(a), shaftY + shaftH, 0.86 * sin(a)],
        0.1,
        s % 2 === 0 ? ice : grey
      );
    }

    // Distinctive multi-tiered bulbous saucer observation deck
    const podY = shaftY + shaftH;
    round(0, podY - 0.6, 0, 0.9, 2.8, 1.1, grey, 24);
    round(0, podY + 0.5, 0, 2.8, 3.25, 0.55, slate, 24);
    // Glowing panoramic window ring
    round(0, podY + 1.05, 0, 3.28, 3.28, 0.55, gold, 24);
    round(0, podY + 1.6, 0, 3.25, 2.35, 0.65, cream, 24);
    // Upper skywalk / restaurant tier
    round(0, podY + 2.25, 0, 2.15, 2.35, 0.35, dark, 24);
    round(0, podY + 2.6, 0, 2.38, 2.38, 0.36, ice, 24);
    round(0, podY + 2.96, 0, 2.35, 0.95, 0.65, grey, 24);

    // Tapered open truss mast / antenna above
    const mastY = podY + 3.6;
    const mastH = 6.6;
    const rM0 = 0.72;
    const rM1 = 0.14;
    for (let s = 0; s < 4; s++) {
      const a0 = (s * tau) / 4 + tau / 8;
      const a1 = ((s + 1) * tau) / 4 + tau / 8;
      line(
        [rM0 * cos(a0), mastY, rM0 * sin(a0)],
        [rM1 * cos(a0), mastY + mastH, rM1 * sin(a0)],
        0.09,
        ivory
      );
      // Cross-bracing rings
      for (let k = 0; k < 4; k++) {
        const f0 = k / 4;
        const f1 = (k + 1) / 4;
        const rk0 = rM0 + (rM1 - rM0) * f0;
        const rk1 = rM0 + (rM1 - rM0) * f1;
        const yk0 = mastY + mastH * f0;
        const yk1 = mastY + mastH * f1;
        line([rk0 * cos(a0), yk0, rk0 * sin(a0)], [rk0 * cos(a1), yk0, rk0 * sin(a1)], 0.06, grey);
        line([rk0 * cos(a0), yk0, rk0 * sin(a0)], [rk1 * cos(a1), yk1, rk1 * sin(a1)], 0.05, grey);
      }
    }
    round(0, mastY + mastH, 0, 0.12, 0.03, 1.3, ivory, 8);
    orb(0, mastY + mastH + 1.35, 0, 0.14, 0.14, red);
  }

  // 108: Toronto — CN Tower
  if (i === 108) {
    // Low base pavilion
    round(0, 0, 0, 3.6, 3.2, 0.85, dark, 12);
    round(0, 0.85, 0, 3.3, 3.3, 0.14, amber, 12);

    // Tall tapered central hexagonal shaft (slim ratio)
    round(0, 0, 0, 0.92, 0.56, 16.5, cream, 6);
    // Iconic 3 curved tapered buttress legs fanning out near the base
    for (let s = 0; s < 3; s++) {
      const a = (s * tau) / 3 + tau / 12;
      const ca = cos(a);
      const sa = sin(a);
      const segs = 6;
      for (let k = 0; k < segs; k++) {
        const t0 = k / segs;
        const t1 = (k + 1) / segs;
        const r0 = 2.65 * Math.pow(1 - t0, 1.45) + 0.58;
        const r1 = 2.65 * Math.pow(1 - t1, 1.45) + 0.58;
        const y0 = 0.2 + t0 * 9.4;
        const y1 = 0.2 + t1 * 9.4;
        line([r0 * ca, y0, r0 * sa], [r1 * ca, y1, r1 * sa], 0.42 - t0 * 0.22, grey);
      }
    }
    // Glowing ice vertical elevator strip on front face
    line([0, 0.9, 0.92], [0, 15.8, 0.58], 0.14, ice);

    // Wide saucer-like main observation pod
    const podY = 15.8;
    round(0, podY, 0, 0.65, 2.75, 0.65, grey, 24);
    round(0, podY + 0.65, 0, 2.95, 2.95, 0.48, ice, 24);
    round(0, podY + 1.13, 0, 2.95, 2.65, 0.3, gold, 24);
    round(0, podY + 1.43, 0, 2.65, 0.72, 0.55, cream, 24);

    // Shaft continuing to upper SkyPod bulge
    round(0, podY + 1.9, 0, 0.66, 0.52, 2.1, cream, 12);
    // Upper smaller SkyPod bulge
    const skyY = podY + 3.7;
    round(0, skyY, 0, 0.6, 1.42, 0.42, grey, 20);
    round(0, skyY + 0.42, 0, 1.42, 1.42, 0.32, ice, 20);
    round(0, skyY + 0.74, 0, 1.42, 0.45, 0.4, cream, 20);

    // Super-tall slender stepped antenna spire reaching y=26.0
    const antY = skyY + 1.1;
    round(0, antY, 0, 0.34, 0.24, 1.9, ivory, 12);
    round(0, antY + 1.9, 0, 0.22, 0.14, 1.7, grey, 10);
    round(0, antY + 3.6, 0, 0.12, 0.04, 1.65, ivory, 8);
    orb(0, antY + 1.9, 0, 0.2, 0.14, red);
    orb(0, antY + 3.6, 0, 0.14, 0.12, ice);
    orb(0, 25.85, 0, 0.14, 0.14, red);
  }

  // 109: Istanbul — Hagia Sophia
  if (i === 109) {
    // Broad ochre/terracotta masonry massing
    box(0, 0, 0, 13.6, 1.1, 9.6, stone);
    box(0, 1.1, 0, 12.6, 5.8, 8.6, ochre);
    // Horizontal cream & brick masonry bands
    box(0, 3.6, 0, 12.75, 0.35, 8.75, cream);
    box(0, 6.65, 0, 12.75, 0.35, 8.75, cream);
    // Massive exterior buttress piers on front/back
    for (const sx of [-3.6, 3.6]) {
      box(sx, 1.1, 0, 1.4, 5.6, 9.4, brick);
    }
    // Glowing arched gallery & clerestory windows on front facade
    for (let k = -4; k <= 4; k++) {
      if (Math.abs(k) === 2) continue;
      box(k * 1.12, 2.0, 4.35, 0.48, 1.15, 0.12, amber);
      box(k * 1.12, 4.4, 4.35, 0.48, 1.4, 0.12, gold);
    }

    // Two cascading half-domes flanking the central dome
    for (const s of [-1, 1]) {
      round(s * 3.85, 6.9, 0, 2.85, 2.85, 1.4, ochre, 12);
      orb(s * 3.85, 8.3, 0, 2.85, 2.2, grey);
      // Smaller exedra semi-domes
      for (const sz of [-1.7, 1.7]) {
        orb(s * 4.9, 6.8, sz, 1.35, 1.15, slate);
      }
    }

    // Massive central low-hemispherical Byzantine dome
    round(0, 6.9, 0, 4.25, 4.1, 2.2, cream, 16);
    // Drum clerestory glowing window ring
    for (let w = 0; w < 14; w++) {
      const a = (w * tau) / 14;
      box(4.15 * cos(a), 7.55, 4.15 * sin(a), 0.36, 0.9, 0.36, w % 2 === 0 ? gold : amber, 0, -a);
    }
    // Low-profile ribbed hemispherical dome
    orb(0, 9.1, 0, 4.15, 3.05, grey);
    round(0, 12.1, 0, 0.12, 0.04, 1.1, gold, 8);
    orb(0, 13.25, 0, 0.18, 0.18, gold);

    // FOUR tall slender Ottoman minarets (one at each corner)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const mx = sx * 7.25;
        const mz = sz * 4.35;
        // Square stone plinth
        box(mx, 0, mz, 1.35, 3.2, 1.35, stone);
        // Slender shaft
        round(mx, 3.2, mz, 0.5, 0.38, 12.2, cream, 8);
        // Glowing balcony rings (serefe)
        for (const by of [7.6, 11.2, 14.3]) {
          round(mx, by, mz, 0.68, 0.68, 0.22, gold, 8);
        }
        // Conical lead cap + golden finial
        round(mx, 15.4, mz, 0.44, 0.03, 2.8, slate, 8);
        round(mx, 18.2, mz, 0.06, 0.02, 0.85, gold, 6);
        orb(mx, 19.1, mz, 0.13, 0.13, gold);
      }
    }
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
          : new T.MeshStandardMaterial({ ...options, roughness: 0.8, emissive: 0x211927 })
      )
    );
  }

  return group;
}
