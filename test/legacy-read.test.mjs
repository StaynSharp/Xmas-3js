import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {GiftStore} from '../worker.js';
import {makeShortLink,readShortLink} from '../greeting.js';
import {recordEvent, readMap, snapRegion, MAP_THRESHOLD} from '../measurement.js';

test('encrypted short-link POST and GET round-trip through GiftStore while PUT/DELETE stay blocked', async t => {
  const origin = 'https://xmas.staynsharp.com';
  let storeTouched = false;
  for (const method of ['PUT', 'DELETE']) {
    const blocked = await worker.fetch(
      new Request(origin + '/api/gifts', {method, body: '{}', headers: {'Content-Type': 'application/json'}}),
      {GIFTS: {idFromName: () => { storeTouched = true; throw Error('must not touch'); }}}
    );
    assert.equal(blocked.status, 405);
    assert.equal(blocked.headers.get('Allow'), 'GET, POST');
  }
  assert.equal(storeTouched, false);

  const stores = new Map();
  function getStore(name) {
    if (!stores.has(name)) {
      const kv = new Map();
      const state = {
        storage: {
          get: async k => kv.get(k),
          put: async (k, v) => { kv.set(k, v); },
          transaction: async fn => fn({get: async k => kv.get(k), put: async (k, v) => { kv.set(k, v); }})
        }
      };
      stores.set(name, {store: new GiftStore(state), kv});
    }
    return stores.get(name);
  }

  const TEST_SECRET = btoa(String.fromCharCode(...new Uint8Array(32).fill(9))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const allow = {limit: async () => ({success: true})};
  let assetPath = null;
  const env = {
    GIFT_SECRET: TEST_SECRET,
    GIFT_WRITE_LIMITER: allow,
    GIFT_READ_LIMITER: allow,
    ASSETS: {fetch: async req => { assetPath = new URL(req.url).pathname; return new Response('<!doctype html>', {headers: {'Content-Type': 'text/html'}}); }},
    GIFTS: {
      idFromName: name => name,
      get: name => ({fetch: (req, init) => getStore(name).store.fetch(new Request(req, init))})
    }
  };

  t.mock.method(globalThis, 'fetch', async (input, init) => worker.fetch(new Request(new URL(input, origin), init), env));

  // 1. New v2 short-link round-trip via POST /api/gifts -> GET /api/gifts/:id & /g/:id HTML route
  const cardInput = {v: 1, to: 'Wei', note: 'Encrypted short hello!', lang: 'en', shape: 'heart', destination: {id: 1809858, label: 'Guangzhou, Guangdong, China', lat: 23.13, lon: 113.26}};
  const createdUrl = await makeShortLink(cardInput, origin + '/?lang=en');
  assert.match(createdUrl, /^https:\/\/xmas\.staynsharp\.com\/g\/[A-Za-z0-9]{10}$/);
  assert.equal(createdUrl.length, 40);
  const pageRes = await worker.fetch(new Request(createdUrl), env);
  assert.equal(pageRes.status, 200);
  assert.equal(assetPath, '/');
  assert.equal(pageRes.headers.get('X-Frame-Options'), 'DENY');
  const roundTripped = await readShortLink(createdUrl);
  assert.equal(roundTripped.to, 'Wei');
  assert.equal(roundTripped.note, 'Encrypted short hello!');
  assert.equal(roundTripped.shape, 'heart');
  assert.equal(roundTripped.lang, 'en');
  assert.equal(roundTripped.destination.id, 1809858);

  // 2. Previously seeded encrypted short-link remains readable.
  const id = 'LegacyTest0123456789AB';
  const keyBytes = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const card = {v: 1, to: 'Wei', note: 'Legacy encrypted hello!', lang: 'en', destination: {id: 1809858, label: 'Guangzhou, Guangdong, China', lat: 23.13, lon: 113.26}};
  const cipher = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(JSON.stringify(card))));
  const b64u = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  getStore(id).kv.set('gift', JSON.stringify({v: 1, iv: b64u(iv), data: b64u(cipher)}));

  const decoded = await readShortLink(`${origin}/?lang=en&g=${id}#k=${b64u(keyBytes)}`);
  assert.equal(decoded.to, 'Wei');
  assert.equal(decoded.note, 'Legacy encrypted hello!');
  assert.equal(decoded.destination.id, 1809858);

  const missing = await worker.fetch(new Request(`${origin}/api/gifts/MissingTest01234567890`), env);
  assert.equal(missing.status, 404);
});

test('region snapping, validation, and map k-anonymity threshold', async () => {
  assert.deepEqual(snapRegion(23.13, 113.26), {lat: 25, lon: 115});
  assert.deepEqual(snapRegion(-33.87, -179.9), {lat: -35, lon: 180});
  assert.equal(snapRegion(99, 0), null);

  const counts = new Map([['link_ready', 12], ['unwrap', 7]]);
  const regions = new Map();
  const env = {
    COUNTS: {
      prepare(sql) {
        return {
          bind(...args) {
            return {
              async run() {
                if (sql.includes('region_counts')) {
                  const [bucket, lat, lon] = args;
                  const prev = regions.get(bucket) || {lat, lon, total: 0};
                  regions.set(bucket, {...prev, total: prev.total + 1});
                } else if (sql.includes('UPDATE counts')) {
                  counts.set(args[0], (counts.get(args[0]) || 0) + 1);
                }
              },
              async all() {
                if (sql.includes('region_counts')) {
                  const min = args[0];
                  return {results: [...regions.values()].filter(r => r.total >= min)};
                }
                return {results: []};
              }
            };
          },
          async all() {
            return {results: [...counts.entries()].map(([event, total]) => ({event, total}))};
          }
        };
      }
    }
  };

  const origin = 'https://xmas.staynsharp.com';
  const post = (p, body = null, o = origin) => new Request(origin + p, {method: 'POST', headers: {Origin: o}, body});
  for (const bad of ['/api/event/region/23/113', '/api/event/region/95/0', '/api/event/region/0/185', '/api/event/region/abc/0']) {
    assert.equal((await recordEvent(post(bad), env)).status, 404);
  }
  assert.equal((await recordEvent(post('/api/event/region/25/115', 'payload'), env)).status, 404);
  assert.equal((await recordEvent(post('/api/event/region/25/115', null, 'https://evil.test'), env)).status, 404);

  // Two opens in (25,115) stay hidden below threshold=3; three opens appear.
  assert.equal((await recordEvent(post('/api/event/region/25/115'), env)).status, 204);
  assert.equal((await recordEvent(post('/api/event/region/25/115'), env)).status, 204);
  let res = await (await readMap(env)).json();
  assert.equal(res.threshold, MAP_THRESHOLD);
  assert.equal(res.regions.length, 0);

  assert.equal((await recordEvent(post('/api/event/region/25/115'), env)).status, 204);
  res = await (await readMap(env)).json();
  assert.deepEqual(res.regions, [{lat: 25, lon: 115, total: 3}]);
  assert.deepEqual(res.totals, {link_ready: 12, unwrap: 7});

  const publicMap = await worker.fetch(
    new Request(origin + '/api/map', {method: 'GET'}),
    {...env, ASSETS: {fetch: async () => new Response(null, {status: 404})}},
    {waitUntil: () => {}}
  );
  assert.equal(publicMap.status, 404);
});
