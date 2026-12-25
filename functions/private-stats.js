import { events } from '../measurement.js';

const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const fmt = n => new Intl.NumberFormat('en-US').format(Number(n) || 0);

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

const PRIVATE_HEADERS = Object.freeze({
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"
});

export async function privateStats(request, env, token) {
  if (!tokenMatches(token, env?.STATS_TOKEN)) return null;
  if (!env?.COUNTS) {
    return new Response('Counts database unavailable', {
      status: 503,
      headers: { ...PRIVATE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }

  const countRows = (await env.COUNTS.prepare('SELECT event, total FROM counts').all())?.results || [];
  const regionRowsRaw = (await env.COUNTS.prepare(
    'SELECT lat, lon, total FROM region_counts ORDER BY total DESC LIMIT 250'
  ).all())?.results || [];

  const labels = ['Links made', 'Shares started', 'Gifts opened', 'Scene failures'];
  const totals = events.map(name => Number(countRows.find(r => r.event === name)?.total) || 0);
  const regionRows = regionRowsRaw
    .map(r => `<tr><td>${Number(r.lat)}°</td><td>${Number(r.lon)}°</td><td><b>${fmt(r.total)}</b></td></tr>`)
    .join('');

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><title>Christmas · Private counts</title><style>body{background:#081829;color:#ffeac2;font:16px system-ui;margin:8vh auto;width:min(88vw,680px)}small{letter-spacing:.18em;color:#ffd89a;font-size:12px}h1{font:normal 42px Georgia;margin:12px 0 8px}h2{font:normal 26px Georgia;margin:38px 0 12px}p{color:#afc2d2;line-height:1.6}a{color:#ffd89a}section{border-top:1px solid #456;padding:22px 0;display:flex;align-items:center;justify-content:space-between}b{font:36px Georgia}table{width:100%;border-collapse:collapse;margin-bottom:18px}th,td{border-top:1px solid #456;padding:10px 6px;text-align:left}td b{font:20px Georgia}.note{font-size:14px;margin-top:28px}</style></head><body><small>STAYNSHARP　 /　 PRIVATE</small><h1>Christmas post</h1><p>Live D1 counters · ${esc(new Date().toUTCString())}</p>${labels.map((s, i) => `<section>${esc(s)}<b>${fmt(totals[i])}</b></section>`).join('')}<h2>Coarse 5° region counts (private)</h2>${regionRowsRaw.length ? `<table><thead><tr><th>Lat</th><th>Lon</th><th>Opens</th></tr></thead><tbody>${regionRows}</tbody></table>` : '<p>No region counts recorded yet.</p>'}<h2>Cloudflare edge traffic</h2><p>For live 24h/7d HTTP requests, visits, bandwidth, WAF blocks, and Worker invocations, open <a href="https://dash.cloudflare.com/" rel="noopener noreferrer">Cloudflare Dashboard</a> (zone <code>staynsharp.com</code> → Analytics &amp; Logs → HTTP Traffic, filter host <code>xmas.staynsharp.com</code>) or run <code>node scripts/private-counts.mjs</code> locally.</p><p class="note">Bodyless D1 aggregate counters only (client-side RUM stays disabled). Counts include repeat actions and may include test traffic. No identities, exact locations, or card content.</p></body></html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    status: 200,
    headers: PRIVATE_HEADERS
  });
}
