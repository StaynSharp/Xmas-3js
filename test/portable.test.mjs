import test from 'node:test';
import assert from 'node:assert/strict';
import {createLink,openLink,shapes} from '../portable.js';
import worker from '../worker.js';
import {makeLink} from '../greeting.js';
const demo={to:'小雨',note:'平安夜快乐！',lang:'zh',destination:{label:'Guangzhou',lat:23.13,lon:113.26}};
test('no network, no query data, unique links and lossless surprise in both languages',async t=>{
 t.mock.method(globalThis,'fetch',()=>{throw Error('network')});
 for(const shape of shapes)for(const lang of ['en','zh']){
  const card={...demo,lang,shape};
  const a=await createLink(card,'https://example.org/agents/?contact=secret');
  assert.notEqual(a,await createLink(card,'https://example.org/'));
  assert.equal(a.split('#')[0],'https://example.org/?lang='+lang);
  const result=await openLink(new URL(a).hash);
  for(const k of ['to','note','shape','destination'])assert.deepEqual(result[k],card[k]);
 }
 assert.equal(fetch.mock.callCount(),0);
});
test('existing inline cards, long names, signatures and malformed links',async()=>{
 const input={...demo,v:1,ink:Array(8).fill(Array(108).fill(123)),note:'雪'.repeat(500),to:'月'.repeat(48)};
 for(const link of [makeLink(input,'https://example.org/'),await createLink(input)]){
  const card=await openLink(new URL(link).hash);
  assert.deepEqual(card.ink,input.ink);assert.equal(card.note,input.note);
 }
 for(const hash of ['#w=bad!','#w=abc','#w='+'a'.repeat(17000)])await assert.rejects(openLink(hash));
 await assert.rejects(createLink({...demo,shape:'wrong'}));
});
test('production entry rejects non-GET/POST gift methods and requires GIFTS binding on POST',async()=>{
 for(const method of ['PUT','PATCH','DELETE']){
  const res=await worker.fetch(new Request('https://test.example/api/gifts',{method,body:'example'}),{});
  assert.equal(res.status,405);
  assert.equal(res.headers.get('Allow'),'GET, POST');
 }
 assert.equal((await worker.fetch(new Request('https://test.example/api/gifts',{method:'POST',body:'{}'}),{})).status,503);
});
