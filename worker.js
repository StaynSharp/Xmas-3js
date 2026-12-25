import { recordEvent } from './measurement.js';
import { onRequestGet } from './functions/api/location.js';
import { getCities } from './functions/api/cities.js';
import { onRequestGet as getLandmark } from './functions/api/landmark.js';
import { gifts, GiftStore } from './functions/api/gifts.js';
import { privateStats, privateStatsData } from './functions/private-stats.js';

export { GiftStore };

const COMMON_SECURITY_HEADERS = Object.freeze({
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000'
});

const PAGE_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const API_CSP = "default-src 'none'; frame-ancestors 'none'";

function withApiHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(COMMON_SECURITY_HEADERS)) headers.set(name, value);
  headers.set('Content-Security-Policy', API_CSP);
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function withAssetHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(COMMON_SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', PAGE_CSP);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function apiError(status, extraHeaders = {}, body = null) {
  return withApiHeaders(new Response(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...extraHeaders }
  }));
}

// Keyed transiently on CF-Connecting-IP inside Cloudflare's edge rate-limit binding.
// Never store, log, or echo client IPs. Fail closed if a limiter binding is missing or faults.
async function checkRateLimit(limiter, request, retryAfter = 60) {
  if (!limiter || typeof limiter.limit !== 'function') return apiError(503);
  const key = request.headers.get('CF-Connecting-IP')?.trim() || 'unknown';
  try {
    const outcome = await limiter.limit({ key });
    if (!outcome || outcome.success !== true) {
      return apiError(429, { 'Retry-After': String(retryAfter) });
    }
    return null;
  } catch {
    return apiError(503);
  }
}

export default {
  async fetch(request, env, ctx) {
    try {
      const url = new URL(request.url);
      if (url.pathname === '/map' || url.pathname.startsWith('/map/') ||
          url.pathname === '/api/map' || url.pathname.startsWith('/api/map/')) {
        return apiError(404);
      }

      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        if (url.pathname.length > 128 || url.search.length > 1024) return apiError(400);

        if (url.pathname.startsWith('/api/event/')) {
          if (request.method !== 'POST') return apiError(405, { Allow: 'POST' });
          const limited = await checkRateLimit(env?.EVENT_LIMITER, request);
          if (limited) return limited;
          return withApiHeaders(await recordEvent(request, env));
        }

        // Short links (/g/<10-char>) encrypt at rest with 90-day expiry; legacy v1 links (?g=<22>#k=<43>) stay readable.
        if (url.pathname === '/api/gifts' || url.pathname.startsWith('/api/gifts/')) {
          if (request.method !== 'GET' && request.method !== 'POST') {
            return apiError(405, { Allow: 'GET, POST' });
          }
          if (url.pathname === '/api/gifts' && request.method !== 'POST') {
            return apiError(405, { Allow: 'POST' });
          }
          if (url.pathname.startsWith('/api/gifts/') && request.method !== 'GET') {
            return apiError(405, { Allow: 'GET' });
          }
          const limiter = request.method === 'POST' ? env?.GIFT_WRITE_LIMITER : env?.GIFT_READ_LIMITER;
          const limited = await checkRateLimit(limiter, request);
          if (limited) return limited;
          return withApiHeaders(await gifts(request, env));
        }

        if (url.pathname === '/api/location') {
          if (request.method !== 'GET') return apiError(405, { Allow: 'GET' });
          if (url.search) return apiError(400, { 'Content-Type': 'application/json' }, '{}');
          const limited = await checkRateLimit(env?.API_READ_LIMITER, request);
          if (limited) return limited;
          return withApiHeaders(await onRequestGet({ request }));
        }

        if (url.pathname === '/api/cities') {
          if (request.method !== 'GET') return apiError(405, { Allow: 'GET' });
          const limited = await checkRateLimit(env?.API_READ_LIMITER, request);
          if (limited) return limited;
          if (!env?.ASSETS?.fetch) return apiError(503);
          return withApiHeaders(await getCities(request, env.ASSETS));
        }

        if (url.pathname === '/api/landmark') {
          if (request.method !== 'GET') return apiError(405, { Allow: 'GET' });
          const limited = await checkRateLimit(env?.LANDMARK_LIMITER, request);
          if (limited) return limited;
          return withApiHeaders(await getLandmark({ request, waitUntil: ctx?.waitUntil?.bind(ctx) }));
        }

        return apiError(404);
      }

      if (url.pathname === '/p' || url.pathname === '/p/' || url.pathname.startsWith('/p/')) {
        if (request.method !== 'GET' && request.method !== 'HEAD') return apiError(404);
        const match = /^\/p\/([A-Za-z0-9_-]{24,64})(\/data)?$/.exec(url.pathname);
        if (!match) return apiError(404);
        const limited = await checkRateLimit(env?.API_READ_LIMITER, request);
        if (limited) return limited;
        const page = match[2] === '/data'
          ? await privateStatsData(request, env, match[1])
          : await privateStats(request, env, match[1]);
        return page ?? apiError(404);
      }

      if ((request.method === 'GET' || request.method === 'HEAD') && /^\/g\/[A-Za-z0-9]{10}$/.test(url.pathname)) {
        if (!env?.ASSETS?.fetch) return apiError(404);
        return withAssetHeaders(await env.ASSETS.fetch(new Request(new URL('/', url), request)));
      }

      if (!env?.ASSETS?.fetch) return apiError(404);
      return withAssetHeaders(await env.ASSETS.fetch(request));
    } catch {
      return apiError(500);
    }
  }
};
