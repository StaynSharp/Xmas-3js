import test from 'node:test';
import assert from 'node:assert/strict';
import {makeLink, makeShortLink, readLink, readShortLink} from '../greeting.js';
import {GiftStore} from '../functions/api/gifts.js';

const origin = 'https://example.test/';
const id = 'A'.repeat(22);
const shortId = 'Ab12Cd34Ef';
const example = origin + '?g=' + id + '#k=' + 'A'.repeat(43);
const card = {v:1,to:'月',note:'圣诞快乐！'};

test('new links retain only a supported language, legacy links remain readable', async t => {
  let payload;
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    if (!request.body) return Response.json({v:2,card:{...payload.card,lang:payload.lang}});
    payload = JSON.parse(request.body);
    return Response.json({id:shortId});
  });
  for (const [lang, expected] of [['zh','zh'],['en','en'],['fr','en']]) {
    const base = origin+'?lang='+lang+'&g=old&tracking=yes#k=old';
    const inline = new URL(makeLink(card,base));
    assert.equal(inline.search,'?lang='+expected);
    assert.equal(readLink(inline.hash).note,card.note);
    const link = new URL(await makeShortLink(card,base));
    assert.equal(link.pathname,'/g/'+shortId);
    assert.equal(link.search,'');
    assert.equal(link.hash,'');
    assert.equal(payload.v,2);
    assert.equal(payload.lang,expected);
    const opened = await readShortLink(link);
    assert.equal(opened.note,card.note);
    assert.equal(opened.lang,expected);
  }
  const big = {...card, note:'中'.repeat(500),route:','.repeat(780),ink:Array(8).fill(Array(108).fill(255)),
    from:{label:'東'.repeat(80)},destination:{label:'北'.repeat(80)},to:'月'.repeat(48)};
  const hash = new URL(makeLink(big,origin)).hash;
  assert.throws(()=>readLink('#gift='+'a'.repeat(16000)),{code:'invalid'});
  assert.deepEqual(readLink(hash).ink,big.ink);
  assert.deepEqual((await readShortLink(await makeShortLink(big,origin))).ink,big.ink);
});

test('missing key, storage errors and invalid payloads are distinct', async t => {
  await assert.rejects(readShortLink(example.split('#')[0]), {code:'missing-key'});
  let status = 404;
  t.mock.method(globalThis,'fetch',async () => new Response('{}',{status,headers:{'Retry-After':'60'}}));
  for (const [value, code] of [[404,'not-found'],[503,'unavailable'],[200,'invalid']]) {
    status = value;
    await assert.rejects(readShortLink(example),{code});
  }
  status = 429;
  await assert.rejects(makeShortLink(card,origin),{code:'rate-limit',retryAfter:60});
});

test('request deadline covers stalled headers and response bodies without retrying writes', async t => {
  t.mock.method(globalThis,'setTimeout',(callback,ms)=>{
    assert.equal(ms,10000);
    queueMicrotask(callback);
  });
  const fetchMock = t.mock.method(globalThis,'fetch',(_, {method,signal})=>{
    const wait = new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
    return method==='POST' ? wait : {ok:true,json:()=>wait};
  });
  await assert.rejects(readShortLink(example),{code:'timeout'});
  await assert.rejects(makeShortLink(card,origin),{code:'timeout'});
  assert.equal(fetchMock.mock.callCount(),2);
});

test('offline admission simulation at 500 attempts per minute for five minutes', async t => {
  let now = Date.UTC(2026,11,22);
  t.mock.method(Date,'now',()=>now);
  let record;
  const storage = {
    async get(){ return record; },
    async put(_,value){record=value;},
    transaction(fn){ return fn(this); }
  };
  const store = new GiftStore({storage});
  for (let minute=0; minute<5; minute++) {
    const counts = {204:0,429:0};
    for (let i=0; i<500; i++) {
      const result = await store.admit(new Request('https://gift.internal/admit',{
        headers:{'X-Gift-Bytes':'2048','X-Gift-Client':String(i % 100)}
      }));
      counts[result.status]++;
    }
    assert.deepEqual(counts,{204:120,429:380});
    now += 60000;
  }
  assert.equal(record.totalCount,600);
});

test('the full-link fallback round-trips maximum Unicode content and ink', () => {
  // U+0800 is the lower bound for three UTF-8 bytes per UTF-16 code unit.
  // Control characters expand further in the JSON encoding.
  const max = {v:1,to:'雪'.repeat(48),note:'\u0001'.repeat(500),
    from:{label:'雪'.repeat(80),lat:1,lon:2},destination:{label:'雪'.repeat(80),lat:2,lon:3},
    route:'1'.repeat(780), ink:Array.from({length:8},()=>Array(108).fill(255))};
  const link = new URL(makeLink(max,origin+'?lang=zh'));
  assert.match(link.hash,/^#gift64=/);
  assert.ok(link.hash.length<16000);
  assert.equal(link.searchParams.get('lang'),'zh');
  const restored=readLink(link.hash);
  assert.deepEqual(restored.ink,max.ink);
  assert.equal(restored.note,max.note);
  assert.equal(restored.destination.label,max.destination.label);
  assert.throws(()=>readLink('#gift64=%'),{code:'invalid'});
});

test('personal distance is only enabled on cards with an explicitly confirmed origin', () => {
  const from={label:'Guangzhou',lat:23.13,lon:113.26};
  const base={v:1,to:'Sam',note:'圣诞快乐',from};
  const roundTrip=value=>readLink(new URL(makeLink(value,origin)).hash);
  assert.equal(roundTrip(base).personalOrigin,undefined);
  assert.equal(roundTrip({...base,personalOrigin:true}).personalOrigin,true);
  assert.equal(roundTrip({...base,from:{label:'Somewhere'},personalOrigin:true}).personalOrigin,undefined);
});
