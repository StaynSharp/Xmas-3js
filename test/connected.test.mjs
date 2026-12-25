import test from 'node:test';
import assert from 'node:assert/strict';
import {deliver} from '../agents/kit/connected.mjs';
import {createLink} from '../portable.js';
const row={channel:'feishu',account:'test',handle:'a',link:await createLink({to:'Test',note:'Test'})};
const resolve=async (channel,account,id)=>({channel,account,id,unique:true,private:true,authorized:true,preservesFragment:true});
test('private tool delivery requires positive approval, unique users, matching accounts and preserved fragments',async()=>{
 let n=0;
 const host={resolve,review:async()=>false,send:async()=>{n++;return {status:'submitted'}}};
 await deliver([row],host);host.review=async()=>true;
 for(const patch of [{private:false},{unique:false},{authorized:false},{account:'other'},{channel:'lark'},{preservesFragment:false}])
   await deliver([row],{...host,resolve:async(...args)=>({...await resolve(...args),...patch})});
 await assert.rejects(deliver([row,row],host));
 assert.equal(n,0);
 const next={...row,channel:'lark',handle:'b',link:await createLink({to:'Second',note:'Hi'})};
 await assert.rejects(deliver([row,{...row,channel:'lark',link:next.link}],host),/duplicate targets/i);
 const result=await deliver([row,next,{channel:'X'}],{...host,review:async items=>Object.isFrozen(items)&&items.every(Object.isFrozen)});
 assert.deepEqual(result.map(r=>r.status),['submitted','submitted','manual']);assert.equal(n,2);
 assert.deepEqual(await deliver([row],{...host,send:async()=>{n++;throw Error()}}),[{status:'unknown'}]);assert.equal(n,3);
});

test('mock adapters cover feishu, lark, whatsapp and email with distinct statuses and no implicit delivery claim',async()=>{
 const channels=[
  {channel:'feishu',status:'submitted'},
  {channel:'lark',status:'delivered'},
  {channel:'whatsapp',status:'failed'},
  {channel:'email',status:'weird'}
 ];
 const rows=await Promise.all(channels.map(async (c,i)=>({
  channel:c.channel,
  account:`acct-${i}`,
  handle:`user-${i}`,
  intro:`For user ${i}`,
  link:await createLink({to:`Friend ${i}`,note:`Merry Christmas ${i}`,lang:i%2?'zh':'en'})
 })));
 let reviewed;
 const results=await deliver(rows,{
  resolve,
  review:async items=>{reviewed=items;return true;},
  send:async item=>({status:channels.find(c=>c.channel===item.channel).status})
 });
 assert.equal(reviewed.length,4);
 assert.ok(reviewed.every((item,i)=>item.text.includes(`For user ${i}\n\n`)&&item.text.includes('#w=')));
 assert.deepEqual(results.map(r=>r.status),['submitted','delivered','failed','unknown']);
});

test('one-batch approval rejection prevents all sends across mixed channels',async()=>{
 const rows=[
  {channel:'feishu',account:'feishu-1',handle:'u1',link:await createLink({to:'A',note:'Hi'})},
  {channel:'whatsapp',account:'wa-1',handle:'u2',link:await createLink({to:'B',note:'Hi'})},
  {channel:'email',account:'mail-1',handle:'u3',link:await createLink({to:'C',note:'Hi'})}
 ];
 let sent=0;
 const results=await deliver(rows,{resolve,review:async()=>false,send:async()=>{sent++;return {status:'delivered'}}});
 assert.equal(sent,0);
 assert.deepEqual(results.map(r=>r.status),['manual','manual','manual']);
});
