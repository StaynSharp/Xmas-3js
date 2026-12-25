import * as T from './assets/three.module.js';
import {arcs, polygons, transform} from './assets/natural-earth-land.js';
import {cities, distance, LAPLAND} from './greeting.js';
import {cityDisplay} from './i18n.js';

const zh = new URLSearchParams(location.search).get('lang') === 'zh';
const tr = (en, cn) => (zh ? cn : en);
document.documentElement.lang = tr('en', 'zh-Hans');
if (zh) {
  document.title = '圣诞星光私享看板 · Staynsharp';
  document.querySelectorAll('[data-zh]').forEach(el => { el.textContent = el.dataset.zh; });
  document.getElementById('language').textContent = 'EN';
  document.getElementById('home').href = '/?lang=zh';
  document.getElementById('send').href = '/?window=1&lang=zh';
}
document.getElementById('language').onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set('lang', tr('zh', 'en'));
  location.assign(url);
};

function earthTexture() {
  const width = 1024, height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#07142b';
  ctx.fillRect(0, 0, width, height);

  const [ox, oy] = transform.translate;
  const [sx, sy] = transform.scale;
  const decoded = arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx; y += dy;
      return [x * sx + ox, y * sy + oy];
    });
  });

  ctx.fillStyle = '#152d52';
  ctx.strokeStyle = '#3b6496';
  ctx.lineWidth = 0.8;
  for (const poly of polygons) {
    ctx.beginPath();
    for (const ring of poly) {
      const pts = [];
      for (const ref of ring) {
        const arc = ref >= 0 ? decoded[ref] : decoded[~ref].slice().reverse();
        for (const p of (pts.length ? arc.slice(1) : arc)) pts.push(p);
      }
      if (!pts.length) continue;
      for (let i = 0; i < pts.length; i++) {
        const px = (pts[i][0] + 180) * width / 360;
        const py = (90 - pts[i][1]) * height / 180;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

const rad = Math.PI / 180;
const toVec = (lat, lon, r = 1) => new T.Vector3(
  r * Math.cos(lat * rad) * Math.cos(lon * rad),
  r * Math.sin(lat * rad),
  -r * Math.cos(lat * rad) * Math.sin(lon * rad)
);

const canvas = document.getElementById('globe');
const statusEl = document.getElementById('status');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let renderer, scene, camera, globeGroup, beacons;

function initGlobe(regions = []) {
  try {
    renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
  } catch {
    statusEl.textContent = tr('3D globe unavailable on this device.', '当前设备暂不支持 3D 地球渲染。');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(40, 1, 0.1, 20);
  camera.position.set(0, 0.45, 3.1);
  camera.lookAt(0, 0, 0);

  globeGroup = new T.Group();
  globeGroup.rotation.y = -1.65;
  globeGroup.rotation.x = 0.25;
  scene.add(globeGroup);

  const sphere = new T.Mesh(
    new T.SphereGeometry(1, 64, 48),
    new T.MeshBasicMaterial({map: earthTexture()})
  );
  globeGroup.add(sphere);

  const halo = new T.Mesh(
    new T.SphereGeometry(1.045, 48, 36),
    new T.MeshBasicMaterial({color: 0x3b7dd8, transparent: true, opacity: 0.14, side: T.BackSide, blending: T.AdditiveBlending})
  );
  globeGroup.add(halo);

  const lines = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = -180; lon <= 180; lon += 6) pts.push(toVec(lat, lon, 1.003));
    lines.push(pts);
  }
  const gridMat = new T.LineBasicMaterial({color: 0x4b78ad, transparent: true, opacity: 0.18});
  for (const pts of lines) globeGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), gridMat));

  updateBeacons(regions);
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', () => {
    try { renderer?.forceContextLoss(); } catch {}
    renderer?.dispose();
  }, {once: true});

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced.matches) {
      globeGroup.rotation.y += dt * 0.11;
      requestAnimationFrame(frame);
    }
    renderer.render(scene, camera);
  }
  renderer.render(scene, camera);
  if (!reduced.matches) requestAnimationFrame(frame);
}

function updateBeacons(regions) {
  if (!globeGroup) return;
  if (beacons) {
    globeGroup.remove(beacons);
    beacons.geometry?.dispose();
    beacons.material?.dispose();
    beacons = null;
  }
  if (!regions.length) return;
  const positions = [];
  const sizes = [];
  for (const r of regions) {
    const p = toVec(r.lat, r.lon, 1.022);
    positions.push(p.x, p.y, p.z);
    sizes.push(Math.min(48, 14 + Math.log2(Math.max(1, r.total)) * 7));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new T.Float32BufferAttribute(sizes, 1));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: {uScale: {value: Math.min(devicePixelRatio || 1, 2)}},
    vertexShader: `attribute float aSize; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * uScale * (2.8 / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float g = exp(-4.2*d) + 0.8*(1.0-smoothstep(0.0,0.32,d)); gl_FragColor = vec4(1.0, 0.82, 0.48, g); }`
  });
  beacons = new T.Points(geo, mat);
  globeGroup.add(beacons);
  if (reduced.matches && renderer) renderer.render(scene, camera);
}

function resize() {
  if (!renderer) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const size = Math.max(200, Math.min(rect.width, rect.height || rect.width));
  renderer.setSize(size, size, false);
  camera.aspect = 1;
  camera.updateProjectionMatrix();
  if (beacons?.material?.uniforms?.uScale) {
    beacons.material.uniforms.uScale.value = Math.min(devicePixelRatio || 1, 2);
  }
  if (reduced.matches) renderer.render(scene, camera);
}

function formatCoords(lat, lon) {
  const ns = lat === 0 ? '' : lat > 0 ? 'N' : 'S';
  const ew = lon === 0 ? '' : lon > 0 ? 'E' : 'W';
  return `${Math.abs(Number(lat))}°${ns}, ${Math.abs(Number(lon))}°${ew}`;
}

function regionName(lat, lon) {
  const point = {lat: Number(lat), lon: Number(lon)};
  const pool = cities.filter(c => c !== LAPLAND);
  const ranked = pool
    .map(city => ({city, km: distance(point, city)}))
    .filter(item => Number.isFinite(item.km))
    .sort((a, b) => a.km - b.km);
  const close = ranked.filter(item => item.km <= 450).slice(0, 2);
  const picked = close.length ? close : (ranked[0]?.km <= 650 ? [ranked[0]] : []);
  const names = [...new Set(picked.map(item => cityDisplay(item.city, zh ? 'zh' : 'en')).filter(Boolean))];
  if (!names.length) return formatCoords(lat, lon);
  return zh ? `${names.join(' / ')} 一带` : `~${names.join(' / ')} area`;
}

function renderRegionsTable(regions) {
  const host = document.getElementById('regions-list');
  host.replaceChildren();
  if (!regions.length) {
    const p = document.createElement('p');
    p.textContent = tr('No region counts recorded yet.', '暂无区域记录。');
    host.append(p);
    return;
  }
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const label of [tr('Approx. region', '大致区域'), tr('Opens', '拆封次数')]) {
    const th = document.createElement('th');
    th.textContent = label;
    headRow.append(th);
  }
  thead.append(headRow);
  const tbody = document.createElement('tbody');
  for (const r of regions) {
    const row = document.createElement('tr');
    const area = document.createElement('td');
    area.textContent = regionName(r.lat, r.lon);
    const coords = document.createElement('span');
    coords.className = 'region-coords';
    coords.textContent = formatCoords(r.lat, r.lon);
    area.append(coords);
    const total = document.createElement('td');
    const b = document.createElement('b');
    b.textContent = Number(r.total || 0).toLocaleString();
    total.append(b);
    row.append(area, total);
    tbody.append(row);
  }
  table.append(thead, tbody);
  host.append(table);
}

initGlobe([]);

const dataPath = location.pathname.replace(/\/$/, '') + '/data';
fetch(dataPath, {referrerPolicy: 'no-referrer', credentials: 'omit'})
  .then(res => { if (!res.ok) throw Error('unavailable'); return res.json(); })
  .then(data => {
    const totals = data.totals || {};
    document.getElementById('stat-links').textContent = Number(totals.link_ready || 0).toLocaleString();
    document.getElementById('stat-shares').textContent = Number(totals.share_intent || 0).toLocaleString();
    document.getElementById('stat-opens').textContent = Number(totals.unwrap || 0).toLocaleString();
    document.getElementById('stat-failed').textContent = Number(totals.arrival_failed || 0).toLocaleString();
    const regions = Array.isArray(data.regions) ? data.regions : [];
    document.getElementById('stat-regions').textContent = regions.length.toLocaleString();
    renderRegionsTable(regions);
    if (regions.length && globeGroup) {
      globeGroup.rotation.y = -(90 + regions[0].lon) * rad;
      globeGroup.rotation.x = Math.max(-0.45, Math.min(0.45, regions[0].lat * rad * 0.5));
    }
    updateBeacons(regions);
    statusEl.textContent = regions.length
      ? ''
      : tr('No region counts recorded yet.', '暂无区域记录。');
  })
  .catch(() => {
    statusEl.textContent = tr('Stats are temporarily unavailable.', '统计暂时无法加载。');
  });
