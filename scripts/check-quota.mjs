// Exercise the real local Worker. A fresh minute is needed for the client quota.
import assert from 'node:assert/strict';
import {makeShortLink,readShortLink,makeLink,readLink} from '../greeting.js';
const origin = 'http://127.0.0.1:8799/';
const fetchLocal = globalThis.fetch;
const card = {v:1,to:'测试',note:'圣诞快乐',destination:{label:'Guangzhou',lat:23.13,lon:113.26}};
globalThis.fetch = (path, options) => fetchLocal(new URL(path,origin),options);
let first;
let count = 0;
let throttle;
for (let i=0;i<25;i++) {
  try {
    const link = await makeShortLink(card,origin+'?lang=zh');
    first ??= link;
    count++;
  } catch (error) {
    assert.equal(error.code,'rate-limit');
    assert.ok(error.retryAfter>0);
    throttle=error;
    break;
  }
}
assert.ok(first && throttle);
assert.equal((await readShortLink(first)).note,card.note);
const fallback = new URL(makeLink(card,origin+'?lang=zh'));
assert.equal(fallback.searchParams.get('lang'),'zh');
assert.equal(readLink(fallback.hash).note,card.note);
console.log(JSON.stringify({created:count,retryAfterSeconds:throttle.retryAfter,existingShortLinkReadable:true,chineseFallbackReadable:true}));
