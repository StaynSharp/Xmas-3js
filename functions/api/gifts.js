import { normalizeCard } from '../../greeting.js';

const SHORT_TOKEN = /^[A-Za-z0-9]{10}$/;
const LEGACY_TOKEN = /^[A-Za-z0-9_-]{22}$/;
const ENCRYPTED = /^[A-Za-z0-9_-]+$/;
const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const LIMIT = 24000;
const ADMISSION_OBJECT = 'gift-create-budget-v1';
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const RETENTION_MS = 90 * DAY;
const GIFTS_PER_CLIENT_MINUTE = 12;
const GIFTS_PER_MINUTE = 120;
const GIFTS_PER_DAY = 2_000;
const GIFT_COUNT_BUDGET = 100_000;
const GIFT_BYTE_BUDGET = 512 * 1024 * 1024;
const responseHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};
// Lazily initialized per-isolate ephemeral random salt (workerd forbids crypto.getRandomValues at module evaluation time).
let clientSalt;
function getClientSalt() {
  return clientSalt ??= crypto.getRandomValues(new Uint8Array(32));
}

async function clientDigest(ip) {
  const trimmed = ip?.trim();
  if (!trimmed) return 'unknown';
  const salt = getClientSalt();
  const encoded = new TextEncoder().encode(trimmed);
  const input = new Uint8Array(salt.length + 1 + encoded.length);
  input.set(salt, 0);
  input[salt.length] = 58;
  input.set(encoded, salt.length + 1);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

function randomId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

function randomShortId() {
  let id = '';
  while (id.length < 10) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const byte of bytes) {
      // Rejection-sample below 248 (62 * 4) to avoid modulo bias.
      if (byte < 248 && id.length < 10) id += BASE62[byte % 62];
    }
  }
  return id;
}

function base64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

function decodeBase64Url(value) {
  if (typeof value !== 'string' || !ENCRYPTED.test(value)) return null;
  try {
    const binary = atob(value.replaceAll('-','+').replaceAll('_','/'));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  } catch {
    return null;
  }
}

const keyCache = new Map();
async function getAtRestKey(secret) {
  if (typeof secret !== 'string' || !secret.trim()) return null;
  const cached = keyCache.get(secret);
  if (cached) return cached;
  const raw = decodeBase64Url(secret.trim().replace(/=+$/, ''));
  if (!raw || raw.byteLength !== 32) return null;
  const key = await crypto.subtle.importKey('raw', raw, {name: 'AES-GCM'}, false, ['encrypt', 'decrypt']);
  keyCache.set(secret, key);
  return key;
}

async function encryptAtRest(secret, value) {
  const key = await getAtRestKey(secret);
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, encoded));
  return {iv: base64Url(iv), data: base64Url(cipher)};
}

async function decryptAtRest(secret, ivText, dataText) {
  const key = await getAtRestKey(secret);
  if (!key) return {error: 'unavailable'};
  const iv = decodeBase64Url(ivText);
  const data = decodeBase64Url(dataText);
  if (!iv || iv.byteLength !== 12 || !data || data.byteLength < 16) return {error: 'invalid'};
  try {
    const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv}, key, data);
    return {card: JSON.parse(new TextDecoder().decode(plain))};
  } catch {
    return {error: 'invalid'};
  }
}

async function readGreeting(request) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength;
      if (bytes > LIMIT) {
        await reader.cancel().catch(() => {});
        return null;
      }
      body += decoder.decode(chunk.value, {stream: true});
    }
    return body + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function tryLater(retryAfterMs) {
  return new Response('Too many greetings. Try again later.', {
    status: 429,
    headers: {...responseHeaders, 'Retry-After': String(Math.max(1, Math.ceil(retryAfterMs / 1000)))}
  });
}

export class GiftStore {
  constructor(state) {
    this.storage = state.storage;
    this.clientWindow = 0;
    this.clientAttempts = new Map();
  }

  async admit(request) {
    const bytes = Number(request.headers.get('X-Gift-Bytes'));
    if (!Number.isSafeInteger(bytes) || bytes <= 0 || bytes > LIMIT) {
      return new Response('Invalid greeting size', {status: 400, headers: responseHeaders});
    }
    const now = Date.now();
    const minute = Math.floor(now / MINUTE);
    if (minute > this.clientWindow) {
      this.clientWindow = minute;
      this.clientAttempts.clear();
    }
    const client = request.headers.get('X-Gift-Client') || 'unknown';
    const seen = this.clientAttempts.get(client) ?? 0;
    if (seen >= GIFTS_PER_CLIENT_MINUTE || (seen === 0 && this.clientAttempts.size >= GIFTS_PER_MINUTE)) {
      return tryLater((this.clientWindow + 1) * MINUTE - now);
    }
    this.clientAttempts.set(client, seen + 1);

    return this.storage.transaction(async txn => {
      const budget = await txn.get('admission-budget') ?? {
        minute: 0, minuteCount: 0, day: 0, dayCount: 0, totalCount: 0, totalBytes: 0
      };
      const currentTime = Date.now();
      const minuteSlot = Math.max(budget.minute, Math.floor(currentTime / MINUTE));
      const daySlot = Math.max(budget.day, Math.floor(currentTime / DAY));
      const minuteCount = minuteSlot === budget.minute ? budget.minuteCount : 0;
      const dayCount = daySlot === budget.day ? budget.dayCount : 0;

      if (budget.totalCount >= GIFT_COUNT_BUDGET || budget.totalBytes + bytes > GIFT_BYTE_BUDGET) {
        return new Response('Short greeting storage is at capacity', {status: 503, headers: responseHeaders});
      }
      if (dayCount >= GIFTS_PER_DAY) return tryLater((daySlot + 1) * DAY - currentTime);
      if (minuteCount >= GIFTS_PER_MINUTE) return tryLater((minuteSlot + 1) * MINUTE - currentTime);

      // Charge before dispatching to a different object. A failed response
      // cannot prove that the remote object's write did not commit.
      await txn.put('admission-budget', {
        minute: minuteSlot, minuteCount: minuteCount + 1,
        day: daySlot, dayCount: dayCount + 1,
        totalCount: budget.totalCount + 1, totalBytes: budget.totalBytes + bytes
      });
      return new Response(null, {status: 204, headers: responseHeaders});
    });
  }

  async alarm() {
    await this.storage.delete('gift');
  }

  async fetch(request) {
    if (request.method === 'POST') {
      if (new URL(request.url).pathname === '/admit') return this.admit(request);
      const payload = await request.text();
      await this.storage.put('gift', payload);
      const expireAt = Number(request.headers.get('X-Gift-Expire-At'));
      if (Number.isSafeInteger(expireAt) && expireAt > 0 && typeof this.storage.setAlarm === 'function') {
        await this.storage.setAlarm(expireAt);
      }
      return new Response(null, {status: 201, headers: responseHeaders});
    }
    if (request.method === 'GET') {
      const payload = await this.storage.get('gift');
      if (!payload) return new Response('Greeting not found', {status: 404, headers: responseHeaders});
      return new Response(payload, {headers: {...responseHeaders, 'Content-Type': 'application/json'}});
    }
    return new Response('Method not allowed', {status: 405, headers: responseHeaders});
  }
}

async function admitAndStore(env, request, id, payload, expireAt) {
  const admission = env.GIFTS.get(env.GIFTS.idFromName(ADMISSION_OBJECT));
  const stub = env.GIFTS.get(env.GIFTS.idFromName(id));
  const clientToken = await clientDigest(request.headers.get('CF-Connecting-IP'));
  try {
    const allowed = await admission.fetch('https://gift.internal/admit', {
      method: 'POST',
      headers: {
        'X-Gift-Bytes': String(payload.length),
        'X-Gift-Client': clientToken
      }
    });
    if (allowed.status === 429 || allowed.status === 503) return allowed;
    if (allowed.status === 204) {
      const headers = expireAt ? {'X-Gift-Expire-At': String(expireAt)} : {};
      const stored = await stub.fetch('https://gift.internal/', {method: 'POST', headers, body: payload});
      if (stored.ok) return Response.json({id}, {status: 201, headers: responseHeaders});
    }
  } catch {
    // Leave uncertain reservations charged and let the client use a full link.
  }
  return new Response('Could not save greeting', {status: 503, headers: responseHeaders});
}

export async function gifts(request, env) {
  if (!env.GIFTS) return new Response('Greeting storage unavailable', {status: 503, headers: responseHeaders});
  const url = new URL(request.url);
  if (url.search) return new Response('Not found', {status: 404, headers: responseHeaders});
  if (request.method === 'POST' && url.pathname === '/api/gifts') {
    const fetchSite = request.headers.get('Sec-Fetch-Site');
    if ((request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) ||
        (fetchSite && fetchSite !== 'same-origin')) {
      return new Response('Invalid origin', {status: 403, headers: responseHeaders});
    }
    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
      return new Response('Expected JSON', {status: 415, headers: responseHeaders});
    }
    if (request.headers.has('Content-Length')) {
      const size = Number(request.headers.get('Content-Length'));
      if (!Number.isSafeInteger(size) || size < 0) {
        return new Response('Invalid length', {status: 400, headers: responseHeaders});
      }
      if (size > LIMIT) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
    }
    const body = await readGreeting(request);
    if (body === null) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
    let value;
    try { value = JSON.parse(body); } catch { return new Response('Invalid greeting', {status: 400, headers: responseHeaders}); }

    if (value?.v === 2) {
      if (!await getAtRestKey(env.GIFT_SECRET)) {
        return new Response('Greeting encryption unavailable', {status: 503, headers: responseHeaders});
      }
      let normalized;
      try { normalized = normalizeCard(value.card); } catch {
        return new Response('Invalid greeting card', {status: 400, headers: responseHeaders});
      }
      const shareLang = value.lang === 'zh' ? 'zh' : 'en';
      const encrypted = await encryptAtRest(env.GIFT_SECRET, {...normalized, lang: shareLang});
      if (!encrypted) return new Response('Greeting encryption unavailable', {status: 503, headers: responseHeaders});
      const exp = Date.now() + RETENTION_MS;
      const payload = JSON.stringify({v: 2, iv: encrypted.iv, data: encrypted.data, exp});
      if (payload.length > LIMIT) return new Response('Greeting too large', {status: 413, headers: responseHeaders});
      return admitAndStore(env, request, randomShortId(), payload, exp);
    }

    if (!value || value.v !== 1 || typeof value.iv !== 'string' || value.iv.length !== 16 ||
        typeof value.data !== 'string' || value.data.length < 24 || value.data.length > LIMIT ||
        !ENCRYPTED.test(value.iv) || !ENCRYPTED.test(value.data)) {
      return new Response('Invalid encrypted greeting', {status: 400, headers: responseHeaders});
    }
    const payload = JSON.stringify({v: 1, iv: value.iv, data: value.data});
    return admitAndStore(env, request, randomId(), payload, null);
  }

  const match = /^\/api\/gifts\/([A-Za-z0-9_-]+)$/.exec(url.pathname);
  if (request.method === 'GET' && match && (SHORT_TOKEN.test(match[1]) || LEGACY_TOKEN.test(match[1]))) {
    const res = await env.GIFTS.get(env.GIFTS.idFromName(match[1])).fetch('https://gift.internal/');
    if (!res.ok) return res;
    const raw = await res.text();
    let stored;
    try { stored = JSON.parse(raw); } catch {
      return new Response('Greeting not found', {status: 404, headers: responseHeaders});
    }
    if (stored?.v === 2) {
      if (typeof stored.exp === 'number' && Date.now() > stored.exp) {
        return new Response('Greeting not found', {status: 404, headers: responseHeaders});
      }
      const decrypted = await decryptAtRest(env.GIFT_SECRET, stored.iv, stored.data);
      if (decrypted.error === 'unavailable') {
        return new Response('Greeting encryption unavailable', {status: 503, headers: responseHeaders});
      }
      if (decrypted.error || !decrypted.card) {
        return new Response('Greeting not found', {status: 404, headers: responseHeaders});
      }
      return Response.json({v: 2, card: decrypted.card}, {status: 200, headers: responseHeaders});
    }
    return new Response(raw, {headers: {...responseHeaders, 'Content-Type': 'application/json'}});
  }
  return new Response('Not found', {status: 404, headers: responseHeaders});
}
