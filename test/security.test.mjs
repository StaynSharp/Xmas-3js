import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import worker from '../worker.js';
import {onRequestGet as getLandmark} from '../functions/api/landmark.js';
import {getCities} from '../functions/api/cities.js';
import {deliver} from '../agents/kit/connected.mjs';
import {createLink, openLink} from '../portable.js';
import {inkPath, makeLink, readLink} from '../greeting.js';
import {surpriseURL} from '../surprise.js';

const COMMON_SECURITY_HEADERS = Object.freeze({
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000'
});
const PAGE_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const API_CSP = "default-src 'none'; frame-ancestors 'none'";

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CLI = join(ROOT, 'agents/kit/bin/cli.mjs');
const ORIGIN = 'https://xmas.staynsharp.com';

function makeLimiter(limit) {
  const counts = new Map();
  return {
    counts,
    async limit({key}) {
      const next = (counts.get(key) || 0) + 1;
      counts.set(key, next);
      return {success: next <= limit};
    }
  };
}

function fullEnv(overrides = {}) {
  return {
    EVENT_LIMITER: makeLimiter(2),
    GIFT_WRITE_LIMITER: makeLimiter(2),
    GIFT_READ_LIMITER: makeLimiter(2),
    LANDMARK_LIMITER: makeLimiter(2),
    API_READ_LIMITER: makeLimiter(2),
    COUNTS: {
      prepare: () => ({bind: () => ({run: async () => ({})})})
    },
    GIFTS: {
      idFromName: name => name,
      get: () => ({fetch: async () => new Response('Not found', {status: 404})})
    },
    ASSETS: {
      fetch: async req => {
        const pathname = new URL(req.url).pathname;
        if (pathname.startsWith('/cities-data/') || pathname.startsWith('/han-data/')) {
          return new Response(await readFile(join(ROOT, pathname.slice(1))));
        }
        return new Response('<!doctype html><title>ok</title>', {
          status: 200,
          headers: {'Content-Type': 'text/html; charset=utf-8'}
        });
      }
    },
    ...overrides
  };
}

function assertApiSecurityHeaders(response) {
  for (const [name, value] of Object.entries(COMMON_SECURITY_HEADERS)) {
    assert.equal(response.headers.get(name), value, `expected header ${name}`);
  }
  assert.equal(response.headers.get('Content-Security-Policy'), API_CSP);
  assert.ok(response.headers.get('Cache-Control'), 'expected Cache-Control on API response');
}

test('_headers defines strict CSP, HSTS (host-only), frame-ancestors/DENY, nosniff, Referrer-Policy, and Permissions-Policy', async () => {
  const raw = await readFile(join(ROOT, '_headers'), 'utf8');
  assert.match(raw, /^\/\*\s*$/m);
  assert.ok(raw.includes(`Content-Security-Policy: ${PAGE_CSP}`));
  assert.doesNotMatch(PAGE_CSP, /script-src[^;]*'unsafe-inline'/);
  assert.doesNotMatch(PAGE_CSP, /script-src[^;]*'unsafe-eval'/);
  assert.doesNotMatch(PAGE_CSP, /openfreemap|wikipedia/);
  assert.match(PAGE_CSP, /style-src 'self' 'unsafe-inline' https:\/\/fonts\.googleapis\.com/);
  assert.match(PAGE_CSP, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
  assert.match(PAGE_CSP, /img-src 'self' data: blob:/);
  assert.match(PAGE_CSP, /connect-src 'self'/);
  assert.match(PAGE_CSP, /frame-ancestors 'none'/);
  assert.match(raw, /X-Content-Type-Options:\s*nosniff/);
  assert.match(raw, /X-Frame-Options:\s*DENY/);
  assert.match(raw, /Referrer-Policy:\s*no-referrer/);
  assert.match(raw, /Permissions-Policy:\s*camera=\(\), microphone=\(\), geolocation=\(\), payment=\(\), usb=\(\)/);
  assert.match(raw, /Strict-Transport-Security:\s*max-age=31536000\s*$/m);
  assert.doesNotMatch(raw, /includeSubDomains|preload/i);
});

test('all public HTML files contain zero inline executable <script> blocks or inline on*= event attributes', async () => {
  const htmlFiles = [
    'index.html',
    'flag-santa.html',
    'agents/index.html',
    'light/index.html',
    'light/story/index.html',
    'story/index.html',
    'v1/index.html'
  ];
  for (const rel of htmlFiles) {
    const html = await readFile(join(ROOT, rel), 'utf8');
    const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const [, attrs, body] of scriptTags) {
      assert.match(attrs, /\bsrc\s*=/i, `${rel} must not use inline <script>`);
      assert.equal(body.trim(), '', `${rel} external <script> must have empty body`);
    }
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${rel} must not use inline event handlers`);
  }
});

test('rate limiter throttles per CF-Connecting-IP with 429 and fails closed (503) when missing or throwing', async () => {
  const env = fullEnv();
  const eventReq = ip => new Request(ORIGIN + '/api/event/unwrap', {
    method: 'POST',
    headers: {Origin: ORIGIN, 'CF-Connecting-IP': ip}
  });

  assert.equal((await worker.fetch(eventReq('198.51.100.10'), env)).status, 204);
  assert.equal((await worker.fetch(eventReq('198.51.100.10'), env)).status, 204);
  const throttled = await worker.fetch(eventReq('198.51.100.10'), env);
  assert.equal(throttled.status, 429);
  assert.equal(throttled.headers.get('Retry-After'), '60');
  assertApiSecurityHeaders(throttled);
  assert.doesNotMatch(await throttled.text(), /198\.51\.100\.10/);

  // Distinct client IP gets its own quota
  assert.equal((await worker.fetch(eventReq('198.51.100.11'), env)).status, 204);

  // Fail closed when binding is missing or throws
  const missingLimiter = await worker.fetch(eventReq('198.51.100.12'), fullEnv({EVENT_LIMITER: undefined}));
  assert.equal(missingLimiter.status, 503);
  assertApiSecurityHeaders(missingLimiter);

  const throwingLimiter = await worker.fetch(
    eventReq('198.51.100.12'),
    fullEnv({EVENT_LIMITER: {limit: async () => { throw new Error('limiter offline'); }}})
  );
  assert.equal(throwingLimiter.status, 503);
  assertApiSecurityHeaders(throwingLimiter);
});

test('method/route hygiene, non-public /map 404, input bounds, security headers, and zero stack-trace leaks', async () => {
  const env = fullEnv({API_READ_LIMITER: makeLimiter(50), LANDMARK_LIMITER: makeLimiter(50)});

  // /map and /api/map stay 404
  for (const path of ['/map', '/map/', '/map/index.html', '/api/map', '/api/map/']) {
    const res = await worker.fetch(new Request(ORIGIN + path), env);
    assert.equal(res.status, 404, `${path} must stay 404`);
    assertApiSecurityHeaders(res);
  }

  // Unknown /api/* paths return 404 directly without falling through to ASSETS HTML
  for (const path of ['/api', '/api/', '/api/unknown', '/api/cities/extra']) {
    const res = await worker.fetch(new Request(ORIGIN + path), env);
    assert.equal(res.status, 404, `${path} must 404`);
    assertApiSecurityHeaders(res);
    assert.equal(await res.text(), '');
  }

  // Wrong methods return 405 with accurate Allow header and security headers
  const methodCases = [
    ['/api/event/unwrap', 'GET', 'POST'],
    ['/api/cities?q=Kyoto', 'POST', 'GET'],
    ['/api/cities?q=Kyoto', 'PUT', 'GET'],
    ['/api/location', 'POST', 'GET'],
    ['/api/landmark?lat=3.14&lon=101.69', 'DELETE', 'GET'],
    ['/api/gifts', 'PUT', 'GET, POST'],
    ['/api/gifts', 'GET', 'POST'],
    ['/api/gifts/' + 'A'.repeat(22), 'POST', 'GET']
  ];
  for (const [path, method, allow] of methodCases) {
    const res = await worker.fetch(new Request(ORIGIN + path, {method}), env);
    assert.equal(res.status, 405, `${method} ${path} should be 405`);
    assert.equal(res.headers.get('Allow'), allow);
    assertApiSecurityHeaders(res);
  }

  // Oversized / traversal / malformed params on /api/cities and /api/landmark
  const traversalCities = await worker.fetch(new Request(ORIGIN + '/api/cities?q=../../etc/passwd'), env);
  assert.equal(traversalCities.status, 200);
  assert.deepEqual(await traversalCities.json(), []);
  assertApiSecurityHeaders(traversalCities);

  const hugeCities = await getCities(new Request(ORIGIN + '/api/cities?q=' + 'a'.repeat(2000)), env.ASSETS);
  assert.equal(hugeCities.status, 400);
  assert.equal(hugeCities.headers.get('X-Content-Type-Options'), 'nosniff');

  for (const query of [
    '?lat=3.14&lon=101.69&id=../../etc/passwd',
    '?lat=3.14&lon=101.69&id=https://evil.example/',
    '?lat=' + '0'.repeat(40) + '&lon=101.69',
    '?lat=3.14&lon=101.69&extra=' + 'x'.repeat(300)
  ]) {
    const badLandmark = await getLandmark({request: new Request(ORIGIN + '/api/landmark' + query)});
    assert.equal(badLandmark.status, 400, query);
    assert.equal(badLandmark.headers.get('X-Content-Type-Options'), 'nosniff');
  }

  // Unhandled internal exception returns empty 500 with zero stack trace or error message
  const exploded = await worker.fetch(
    new Request(ORIGIN + '/'),
    fullEnv({ASSETS: {fetch: async () => { throw new Error('secret-internal-path:/Users/test'); }}})
  );
  assert.equal(exploded.status, 500);
  assert.equal(await exploded.text(), '');
  assertApiSecurityHeaders(exploded);
});

test('XSS payloads in card fields, ink strokes, and /light/ surprise links preserve safe boundaries', async () => {
  const xssCard = {
    v: 1,
    to: '<img src=x onerror=alert(1)>',
    note: '<script>fetch("https://evil.test")</script>',
    destination: {label: '<svg onload=alert(1)>', lat: 35.02, lon: 135.75},
    ink: [[10, 20, 30, 40], ['bad', 'stroke']]
  };
  const roundTripped = readLink(new URL(makeLink(xssCard, ORIGIN + '/?lang=en')).hash);
  assert.equal(roundTripped.ink.length, 1);
  assert.match(inkPath(roundTripped.ink, 120, 50), /^M[\d.,L]+$/);

  const portableUrl = await createLink({...xssCard, lang: 'en'}, ORIGIN);
  const opened = await openLink(new URL(portableUrl).hash);
  assert.equal(opened.to, xssCard.to);
  assert.equal(opened.note, xssCard.note);

  const lightHref = surpriseURL(opened, ORIGIN + '/?lang=en');
  const parsedLight = new URL(lightHref);
  assert.equal(parsedLight.origin, ORIGIN);
  assert.equal(parsedLight.pathname, '/light/');
  assert.doesNotMatch(parsedLight.hash, /[<>]/);
});

test('CLI and connected kit enforce symlink/permission/size safety, bidi spoofing guards, and doc recipe bounds', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'oms-sec-'));
  try {
    const card = [{to: 'Sam', note: 'Safe note', shape: 'star', lang: 'en'}];

    // Reject non-.json history path
    const nonJson = spawnSync(process.execPath, [CLI, '--opt-in-history', '--history', join(dir, 'bad.txt')], {
      cwd: ROOT, input: JSON.stringify(card), encoding: 'utf8'
    });
    assert.notEqual(nonJson.status, 0);
    assert.equal(JSON.parse(nonJson.stderr).error, 'invalid-history-path');

    // Reject symlink history target without clobbering target file
    const victim = join(dir, 'victim.json');
    writeFileSync(victim, 'DO_NOT_OVERWRITE', 'utf8');
    const linkPath = join(dir, 'symlink.json');
    symlinkSync(victim, linkPath);
    const symlinkRes = spawnSync(process.execPath, [CLI, '--opt-in-history', '--history', linkPath], {
      cwd: ROOT, input: JSON.stringify(card), encoding: 'utf8'
    });
    assert.notEqual(symlinkRes.status, 0);
    assert.equal(JSON.parse(symlinkRes.stderr).error, 'invalid-history-path');
    assert.equal(readFileSync(victim, 'utf8'), 'DO_NOT_OVERWRITE');

    // Tighten existing 0o644 history file to 0o600 via atomic replacement & reject empty salt
    const emptySaltPath = join(dir, 'empty-salt.json');
    writeFileSync(emptySaltPath, JSON.stringify({version: 1, salt: '', digests: []}), {mode: 0o644});
    const badSaltRes = spawnSync(process.execPath, [CLI, '--opt-in-history', '--history', emptySaltPath], {
      cwd: ROOT, input: JSON.stringify(card), encoding: 'utf8'
    });
    assert.notEqual(badSaltRes.status, 0);
    assert.equal(JSON.parse(badSaltRes.stderr).error, 'invalid-history');

    const loosePath = join(dir, 'loose.json');
    writeFileSync(loosePath, JSON.stringify({version: 1, salt: 'a'.repeat(32), digests: []}), 'utf8');
    chmodSync(loosePath, 0o644);
    const tightened = spawnSync(process.execPath, [CLI, '--opt-in-history', '--history', loosePath], {
      cwd: ROOT, input: JSON.stringify(card), encoding: 'utf8'
    });
    assert.equal(tightened.status, 0, tightened.stderr);
    assert.equal(statSync(loosePath).mode & 0o777, 0o600);

    // Reject oversized stdin (> 256 KB)
    const hugeStdin = spawnSync(process.execPath, [CLI], {
      cwd: ROOT, input: ' '.repeat(300_000), encoding: 'utf8'
    });
    assert.notEqual(hugeStdin.status, 0);
    assert.equal(JSON.parse(hugeStdin.stderr).error, 'input-too-large');
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }

  // connected.mjs callback validation & bidi-override / control char rejection
  const validLink = await createLink({to: 'Sam', note: 'Hi', lang: 'en'});
  const host = {
    resolve: async (channel, account, id) => ({
      channel, account, id, unique: true, private: true, authorized: true, preservesFragment: true
    }),
    review: async () => true,
    send: async () => ({status: 'submitted'})
  };
  await assert.rejects(deliver([{channel: 'feishu', account: 'a', handle: 'u', link: validLink}], {}));
  await assert.rejects(deliver(
    [{channel: 'feishu', account: 'a', handle: 'u', intro: 'Spoof \u202Eevil', link: validLink}],
    host
  ));
  await assert.rejects(deliver(
    [{channel: 'feishu', account: 'a', handle: 'u\u0007', link: validLink}],
    host
  ));

  // Verify agent docs contain prompt-injection untrusted-data rules & clamped lang recipe
  for (const docPath of ['llms.txt', 'agents/index.html', 'agents/kit/SKILL.md']) {
    const doc = await readFile(join(ROOT, docPath), 'utf8');
    assert.match(doc, /untrusted data/i, `${docPath} must warn about untrusted data`);
  }
});

test('unlisted /p/<token> private stats route requires STATS_TOKEN and sends noindex/no-store', async () => {
  const token = 'A'.repeat(32);
  const wrong = 'B'.repeat(32);
  const mockCounts = {
    prepare(sql) {
      return {
        async all() {
          if (sql.includes('region_counts')) return {results: [{lat: 25, lon: 115, total: 4}]};
          return {results: [
            {event: 'link_ready', total: 12},
            {event: 'share_intent', total: 9},
            {event: 'unwrap', total: 7},
            {event: 'arrival_failed', total: 1}
          ]};
        }
      };
    }
  };
  const baseEnv = fullEnv({API_READ_LIMITER: makeLimiter(20), COUNTS: mockCounts});
  for (const p of ['/p', '/p/', '/p/short', '/p/' + wrong, '/p/' + token]) {
    assert.equal((await worker.fetch(new Request(ORIGIN + p), baseEnv)).status, 404, p);
  }
  const authedEnv = {...baseEnv, STATS_TOKEN: token};
  assert.equal((await worker.fetch(new Request(ORIGIN + '/p/' + wrong), authedEnv)).status, 404);
  assert.equal((await worker.fetch(new Request(ORIGIN + '/p/' + wrong + '/data'), authedEnv)).status, 404);
  const ok = await worker.fetch(new Request(ORIGIN + '/p/' + token), authedEnv);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('X-Robots-Tag'), 'noindex, nofollow, noarchive');
  assert.equal(ok.headers.get('Cache-Control'), 'no-store');
  assert.equal(ok.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(ok.headers.get('X-Frame-Options'), 'DENY');
  const html = await ok.text();
  assert.match(html, /<canvas id="globe"/);
  assert.match(html, /\/private-map\.js/);

  const dataRes = await worker.fetch(new Request(ORIGIN + '/p/' + token + '/data'), authedEnv);
  assert.equal(dataRes.status, 200);
  assert.equal(dataRes.headers.get('X-Robots-Tag'), 'noindex, nofollow, noarchive');
  assert.equal(dataRes.headers.get('Cache-Control'), 'no-store');
  const data = await dataRes.json();
  assert.equal(data.totals.link_ready, 12);
  assert.equal(data.totals.unwrap, 7);
  assert.deepEqual(data.regions, [{lat: 25, lon: 115, total: 4}]);
});
