// Opt-in via a site-owned meta tag only. No page URL, cookie, language, content,
// client ID or gift ID enters a measurement. Region counts snap client-side to
// coarse 5°×5° (~550 km) cells with a k-anonymity threshold of 3 on /api/map.
export const events = Object.freeze(['link_ready','share_intent','unwrap','arrival_failed']);
export const MAP_THRESHOLD = 3;

function canMeasure() {
  return !navigator.globalPrivacyControl && navigator.doNotTrack!=='1' &&
    !!document.querySelector('meta[name="aggregate-events"][content="enabled"]');
}

export function snapRegion(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  const rlat = Math.max(-90, Math.min(90, Math.round(lat / 5) * 5));
  let rlon = Math.round(lon / 5) * 5;
  if (rlon === -180) rlon = 180;
  return { lat: rlat, lon: Math.max(-180, Math.min(180, rlon)) };
}

export function measure(event) {
  if (!events.includes(event) || !canMeasure()) return;
  fetch('/api/event/'+event,{method:'POST',referrerPolicy:'no-referrer',
    mode:'same-origin',credentials:'omit',keepalive:true,redirect:'error'}).catch(()=>{});
}

export function measureRegion(lat, lon) {
  if (!canMeasure()) return;
  const cell = snapRegion(lat, lon);
  if (!cell) return;
  fetch(`/api/event/region/${cell.lat}/${cell.lon}`,{method:'POST',referrerPolicy:'no-referrer',
    mode:'same-origin',credentials:'omit',keepalive:true,redirect:'error'}).catch(()=>{});
}

const responseHeaders = Object.freeze({
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
});

function validOrigin(request, url) {
  const site = request.headers.get('Sec-Fetch-Site');
  if (site && site !== 'same-origin') return false;
  return request.headers.get('Origin')===url.origin ||
    (request.headers.get('Origin')==='null' && site==='same-origin');
}

async function hasBody(request) {
  if (Number(request.headers.get('Content-Length')) > 0) return true;
  if (!request.body) return false;
  const reader = request.body.getReader();
  try {
    const {done} = await reader.read();
    if (!done) await reader.cancel().catch(() => {});
    return !done;
  } finally { reader.releaseLock(); }
}

export async function recordEvent(request,env) {
  const url=new URL(request.url);
  if (!env.COUNTS || request.method!=='POST' || url.pathname.length > 64 || !validOrigin(request,url) || url.search) {
    return new Response(null,{status:404,headers:responseHeaders});
  }
  const rest=url.pathname.slice('/api/event/'.length);
  if (rest.startsWith('region/')) {
    const match=/^region\/(-?\d{1,2})\/(-?\d{1,3})$/.exec(rest);
    if (!match) return new Response(null,{status:404,headers:responseHeaders});
    const lat=Number(match[1]), lon=Number(match[2]);
    if (lat<-90||lat>90||lat%5!==0||lon<-180||lon>180||lon%5!==0) return new Response(null,{status:404,headers:responseHeaders});
    if (await hasBody(request)) return new Response(null,{status:404,headers:responseHeaders});
    const bucket=`${lat},${lon}`;
    try {
      await env.COUNTS.prepare(
        'INSERT INTO region_counts(bucket,lat,lon,total) VALUES(?,?,?,1) ON CONFLICT(bucket) DO UPDATE SET total=total+1'
      ).bind(bucket,lat,lon).run();
    } catch {
      return new Response(null,{status:503,headers:responseHeaders});
    }
    return new Response(null,{status:204,headers:responseHeaders});
  }
  if (!events.includes(rest) || await hasBody(request)) {
    return new Response(null,{status:404,headers:responseHeaders});
  }
  try {
    await env.COUNTS.prepare('UPDATE counts SET total=total+1 WHERE event=?').bind(rest).run();
  } catch {
    return new Response(null,{status:503,headers:responseHeaders});
  }
  return new Response(null,{status:204,headers:responseHeaders});
}

export async function readMap(env) {
  if (!env.COUNTS) return Response.json({threshold:MAP_THRESHOLD,totals:{link_ready:0,unwrap:0},regions:[]},{status:503});
  try {
    const [countRes, regionRes] = await Promise.all([
      env.COUNTS.prepare("SELECT event,total FROM counts WHERE event IN ('link_ready','unwrap')").all(),
      env.COUNTS.prepare('SELECT lat,lon,total FROM region_counts WHERE total >= ? ORDER BY total DESC LIMIT 250').bind(MAP_THRESHOLD).all()
    ]);
    const totals={link_ready:0,unwrap:0};
    for (const row of (countRes.results||[])) {
      if (row.event in totals && Number.isSafeInteger(row.total)) totals[row.event]=row.total;
    }
    const regions=(regionRes.results||[])
      .filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon)&&Number.isSafeInteger(r.total)&&r.total>=MAP_THRESHOLD)
      .map(r=>({lat:r.lat,lon:r.lon,total:r.total}));
    return Response.json({threshold:MAP_THRESHOLD,totals,regions},{headers:{'Cache-Control':'public, max-age=60'}});
  } catch {
    return Response.json({error:'unavailable'},{status:503});
  }
}
