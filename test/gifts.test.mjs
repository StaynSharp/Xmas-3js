import assert from 'node:assert/strict';
import test from 'node:test';
import { GiftStore, gifts } from '../functions/api/gifts.js';
import { makeShortLink, readShortLink } from '../greeting.js';

const ORIGIN = 'https://greeting.test';
const PATH = '/api/gifts';
const ADMISSION = 'gift-create-budget-v1';
const NOW = Date.UTC(2026, 10, 25, 12, 0, 20);
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const PAYLOAD = {v: 1, iv: 'A'.repeat(16), data: 'a'.repeat(24)};
const TEST_SECRET = btoa(String.fromCharCode(...new Uint8Array(32).fill(7))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');

class MemoryStorage {
  #values = new Map();
  #queue = Promise.resolve();
  alarmAt = null;

  async get(key) { return this.#values.get(key); }
  async put(key, value) { this.#values.set(key, value); }
  async delete(key) { this.#values.delete(key); }
  async setAlarm(at) { this.alarmAt = at; }

  transaction(fn) {
    const result = this.#queue.then(() => fn(this));
    this.#queue = result.catch(() => {});
    return result;
  }
}

function app(secret = TEST_SECRET) {
  const objects = new Map();
  const requests = [];
  function object(id) {
    if (!objects.has(id)) objects.set(id, new GiftStore({storage: new MemoryStorage()}));
    return objects.get(id);
  }
  const env = {
    GIFT_SECRET: secret,
    GIFTS: {
      idFromName: name => name,
      get(id) {
        return {
          fetch(url, options) {
            requests.push(id);
            return object(id).fetch(new Request(url, options));
          }
        };
      }
    }
  };
  return {
    requests,
    object,
    request: (path, options) => gifts(new Request(ORIGIN + path, options), env)
  };
}

function post(body = JSON.stringify(PAYLOAD)) {
  return {
    method: 'POST',
    body,
    headers: {'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1'}
  };
}

async function seedBudget(server, overrides) {
  await server.object(ADMISSION).storage.put('admission-budget', {
    minute: Math.floor(NOW / MINUTE), minuteCount: 0,
    day: Math.floor(NOW / DAY), dayCount: 0,
    totalCount: 0, totalBytes: 0,
    ...overrides
  });
}

test('a new short link round-trips through at-rest encryption, preserves language, and sets 90-day expiry alarm', async t => {
  let now = NOW;
  t.mock.method(Date, 'now', () => now);
  const server = app();
  t.mock.method(globalThis, 'fetch', server.request);
  const link = await makeShortLink({v: 1, to: 'Friend', note: 'Happy holidays', lang: 'zh'}, ORIGIN);
  assert.match(link, /^https:\/\/greeting\.test\/g\/[A-Za-z0-9]{10}$/);
  const id = new URL(link).pathname.slice(3);
  const storedRaw = await server.object(id).storage.get('gift');
  assert.doesNotMatch(storedRaw, /Happy holidays|Friend/);
  const stored = JSON.parse(storedRaw);
  assert.equal(stored.v, 2);
  assert.equal(stored.exp, NOW + 90 * DAY);
  assert.equal(server.object(id).storage.alarmAt, NOW + 90 * DAY);

  const card = await readShortLink(link);
  assert.equal(card.to, 'Friend');
  assert.equal(card.note, 'Happy holidays');
  assert.equal(card.lang, 'zh');
  assert.equal(server.requests[0], ADMISSION);
  assert.equal(server.requests[1], id);
  assert.equal(server.requests[2], id);

  // Expired card returns 404 before alarm fires; alarm deletes it from storage.
  now = NOW + 90 * DAY + 1;
  assert.equal((await server.request(PATH + '/' + id)).status, 404);
  await server.object(id).alarm();
  assert.equal(await server.object(id).storage.get('gift'), undefined);
});

test('v2 short links fail closed with 503 when GIFT_SECRET is missing or invalid', async () => {
  const server = app('');
  const res = await server.request(PATH, post(JSON.stringify({v: 2, card: {v: 1, to: 'A', note: 'Hi'}, lang: 'en'})));
  assert.equal(res.status, 503);
  assert.deepEqual(server.requests, []);
});

test('existing links stay readable when the new-link allowance is full', async t => {
  t.mock.method(Date, 'now', () => NOW);
  const server = app();
  const id = 'A'.repeat(22);
  await server.object(id).storage.put('gift', JSON.stringify(PAYLOAD));
  await seedBudget(server, {totalBytes: 512 * 1024 * 1024});
  assert.equal((await server.request(PATH, post())).status, 503);
  const read = await server.request(PATH + '/' + id);
  assert.equal(read.status, 200);
  assert.deepEqual(await read.json(), PAYLOAD);
  assert.deepEqual(server.requests, [ADMISSION, id]);
});

test('concurrent allocations share the last minute slot', async t => {
  t.mock.method(Date, 'now', () => NOW);
  const server = app();
  await seedBudget(server, {minuteCount: 119});
  const responses = await Promise.all([
    server.request(PATH, post()), server.request(PATH, post())
  ]);
  assert.deepEqual(responses.map(response => response.status).sort(), [201, 429]);
  assert.equal(responses.find(response => response.status === 429).headers.get('Retry-After'), '40');
  assert.equal(server.requests.filter(id => id !== ADMISSION).length, 1);
});

test('a client at the short-link burst limit receives a retry time without storing raw IPs', async t => {
  t.mock.method(Date, 'now', () => NOW);
  const server = app();
  for (let i = 0; i < 12; i += 1) {
    assert.equal((await server.request(PATH, post())).status, 201);
  }
  const denied = await server.request(PATH, post());
  assert.equal(denied.status, 429);
  assert.equal(denied.headers.get('Retry-After'), '40');
  const admission = server.object(ADMISSION);
  assert.equal(admission.clientAttempts.has('192.0.2.1'), false);
  for (const key of admission.clientAttempts.keys()) {
    assert.match(key, /^[a-f0-9]{64}$/);
  }
  const persisted = JSON.stringify(await admission.storage.get('admission-budget'));
  assert.doesNotMatch(persisted, /192\.0\.2\.1/);
});

test('a fresh day starts a new daily allowance and preserves cumulative counts', async t => {
  t.mock.method(Date, 'now', () => NOW);
  const server = app();
  await seedBudget(server, {day: Math.floor(NOW / DAY) - 1, dayCount: 2_000, totalCount: 5});
  assert.equal((await server.request(PATH, post())).status, 201);
  const budget = await server.object(ADMISSION).storage.get('admission-budget');
  assert.equal(budget.dayCount, 1);
  assert.equal(budget.totalCount, 6);
});

test('the cumulative count also limits short links with small payloads', async t => {
  t.mock.method(Date, 'now', () => NOW);
  const server = app();
  await seedBudget(server, {totalCount: 100_000});
  const denied = await server.request(PATH, post());
  assert.equal(denied.status, 503);
  assert.deepEqual(server.requests, [ADMISSION]);
});

test('the request fails closed when the admission record is unavailable', async t => {
  const server = app();
  t.mock.method(server.object(ADMISSION).storage, 'put', async () => {
    throw new Error('Storage is unavailable');
  });
  assert.equal((await server.request(PATH, post())).status, 503);
  assert.deepEqual(server.requests, [ADMISSION]);
});

test('a request over the body byte limit is rejected before storage', async () => {
  const server = app();
  const response = await server.request(PATH, post(' '.repeat(24_001)));
  assert.equal(response.status, 413);
  assert.deepEqual(server.requests, []);
});
