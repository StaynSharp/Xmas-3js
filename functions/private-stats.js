import { events } from '../measurement.js';

function tokenMatches(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || expected.length < 24) return false;
  const enc = new TextEncoder();
  const a = enc.encode(provided);
  const b = enc.encode(expected);
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

const COMMON_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000'
});

const HTML_HEADERS = Object.freeze({
  ...COMMON_HEADERS,
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'"
});

const JSON_HEADERS = Object.freeze({
  ...COMMON_HEADERS,
  'Content-Type': 'application/json; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
});

export async function privateStatsData(request, env, token) {
  if (!tokenMatches(token, env?.STATS_TOKEN)) return null;
  if (!env?.COUNTS) {
    return new Response('Counts database unavailable', {
      status: 503,
      headers: { ...COMMON_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }

  const countRows = (await env.COUNTS.prepare('SELECT event, total FROM counts').all())?.results || [];
  const regionRows = (await env.COUNTS.prepare(
    'SELECT lat, lon, total FROM region_counts ORDER BY total DESC LIMIT 250'
  ).all())?.results || [];

  const totals = Object.fromEntries(events.map(name => [
    name,
    Number(countRows.find(r => r.event === name)?.total) || 0
  ]));
  const regions = regionRows.map(r => ({
    lat: Number(r.lat),
    lon: Number(r.lon),
    total: Number(r.total) || 0
  })).filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lon) && r.total > 0);

  const body = JSON.stringify({
    totals,
    regions,
    threshold: 1,
    updatedAt: new Date().toISOString()
  });
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: JSON_HEADERS
  });
}

export async function privateStats(request, env, token) {
  if (!tokenMatches(token, env?.STATS_TOKEN)) return null;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#071326">
<title>Private delivery map · Staynsharp</title>
<link rel="stylesheet" href="/private-map.css">
</head>
<body>
<nav>
  <a id="home" href="/?lang=en" data-zh="← 圣诞小屋">← Christmas home</a>
  <div class="nav-right">
    <a id="send" href="/?window=1&amp;lang=en" data-zh="写张圣诞卡">Send a card</a>
    <button id="language" type="button">中文</button>
  </div>
</nav>
<main>
  <div class="stage">
    <canvas id="globe" aria-label="Rotating night globe showing coarse anonymous Christmas delivery regions"></canvas>
    <p id="status" role="status"></p>
  </div>
  <section class="panel">
    <small data-zh="STAYNSHARP　/　私享星光看板">STAYNSHARP　/　PRIVATE GLOBAL GLOW</small>
    <h1 data-zh="雪落人间处">Where the snow landed.</h1>
    <p class="lead" data-zh="每一盏微光，都来自远方一片被拆开的冬夜祝福。仅你可见。">Each warm glow marks a coarse corner of the world where Christmas cards have been opened. Visible only to you.</p>
    <div class="stats">
      <div><b id="stat-links">—</b><span data-zh="已生成链接">Links made</span></div>
      <div><b id="stat-opens">—</b><span data-zh="已拆开祝福">Gifts opened</span></div>
      <div><b id="stat-regions">—</b><span data-zh="已点亮区域">Lit regions</span></div>
    </div>
    <div class="extra-stats">
      <span><span data-zh="发起分享">Shares started</span><b id="stat-shares">—</b></span>
      <span><span data-zh="场景加载失败">Scene failures</span><b id="stat-failed">—</b></span>
    </div>
    <div class="regions-box">
      <h2 data-zh="粗粒度 5° 区域明细">Coarse 5° regions</h2>
      <div id="regions-list"></div>
    </div>
    <p class="privacy" data-zh="仅统计匿名汇总次数与粗粒度 5°（约 550 公里）区域计数，不含精确城市、路线、姓名或正文。本页无目录入口，仅限持有密钥链接者访问。">Bodyless D1 aggregate counters and coarse 5° (~550 km) region totals only (client-side RUM stays disabled). No identities, exact locations, or card content. Unlisted token-gated view.</p>
    <a class="cf-link" href="https://dash.cloudflare.com/" rel="noopener noreferrer" data-zh="查看 Cloudflare HTTP 边缘流量 ↗">Open Cloudflare Dashboard for HTTP traffic ↗</a>
  </section>
</main>
<footer><span data-zh="由 Staynsharp 创作 · 实时 Three.js">Created by Staynsharp · Procedural Three.js</span></footer>
<script type="module" src="/private-map.js"></script>
</body>
</html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: HTML_HEADERS
  });
}
