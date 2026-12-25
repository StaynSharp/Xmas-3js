import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getCities} from '../functions/api/cities.js';
import {cities,makeShortLink,readShortLink,cleanPlace} from '../greeting.js';
import {arrivalFor} from '../arrival.js';
import {skylineFor} from '../destinations.js';
import {cityDisplay,cityQuery,t} from '../i18n.js';
import {recordEvent} from '../measurement.js';
const origin='https://test.example';
async function search(q){
  const url=origin+'/api/cities?q='+encodeURIComponent(q);
  const response=await getCities(new Request(url),{fetch:async req=>
    new Response(await readFile(new URL('..'+new URL(req.url).pathname,import.meta.url)))});
  return response.json();
}
test('Han aliases search by script without changing canonical geographic identity',async()=>{
  for(const [q,name] of [['武汉','Wuhan'],['广州市','Guangzhou'],['倫敦','London'],['苏州','Suzhou']]){
    const [result]=await search(q);
    assert.equal(result.label.split(',')[0],name);
    assert.equal(result.alias,q);
    assert.ok(Number.isSafeInteger(cleanPlace(result).id));
  }
  assert.equal(cityQuery('广州'),'Guangzhou');
  assert.equal(t('For Sam','zh'),'给 Sam');
  assert.equal(t('Christmas for Sam','zh'),'给 Sam 的圣诞礼物');
});
test('all 100 featured places survive browser search and encryption with both locale settings',async t=>{
  let payload;
  t.mock.method(globalThis,'fetch',async (_,init)=>{
    if(init.body){payload=JSON.parse(init.body);return Response.json({id:'X'.repeat(10)});}
    return Response.json({v:2,card:{...payload.card,lang:payload.lang}});
  });
  let checked=0;
  for(const place of cities){
    const scene=skylineFor(place);
    if(!scene) continue;
    const [result]=await search(place.label.split(',')[0]);
    assert.equal(skylineFor(result)?.skyline,scene.skyline,place.label);
    for (const lang of ['en','zh']){
      const url=await makeShortLink({v:1,to:'Sam',note:'想你',destination:result},origin+'/?lang='+lang);
      const card=await readShortLink(url);
      assert.equal(card.destination.id,result.id);
      assert.equal((await arrivalFor(card.destination)).skyline,scene.skyline);
      assert.equal(card.note,'想你');
      checked++;
    }
  }
  assert.equal(checked,200);
});
test('regional art is deterministic, finite and uses batched geometry',async t=>{
  t.mock.method(globalThis,'fetch',async url=>Response.json(JSON.parse(await readFile(url))));
  const [place]=await search('Bath, United Kingdom');
  const model=await arrivalFor(place);
  assert.ok(model.recipe);
  const one=model.build(), two=model.build();
  assert.ok(one.children.length<=2);
  for(const [i,part] of one.children.entries()){
    assert.ok(part.instanceMatrix.array.every(Number.isFinite));
    assert.deepEqual(part.instanceMatrix.array,two.children[i].instanceMatrix.array);
  }
  assert.equal(await arrivalFor({label:'Unmatched'}),null);
});
test('event sink defaults off and accepts only predefined events without payloads',async()=>{
  const writes=[], env={COUNTS:{prepare:sql=>({bind:event=>({run:()=>writes.push({sql,event})})})}};
  const post=(event,body,originHeader=origin)=>new Request(origin+'/api/event/'+event,{method:'POST',headers:{Origin:originHeader},body});
  assert.equal((await recordEvent(post('unwrap'),{})).status,404);
  for(const req of [post('unwrap','note'),post('unwrap?g=x'),post('gift_id'),post('unwrap',null,'https://other.test')])
    assert.equal((await recordEvent(req,env)).status,404);
  assert.equal((await recordEvent(post('unwrap'),env)).status,204);
  assert.deepEqual(writes,[{sql:'UPDATE counts SET total=total+1 WHERE event=?',event:'unwrap'}]);
});

test('arrival language follows the selected city identity and keeps namesakes distinct',()=>{
  const jiangsu={id:1886760,label:'Suzhou, Jiangsu, China'};
  const anhui={id:1793743,label:'Suzhou, Anhui, China'};
  assert.equal(cityDisplay(jiangsu,'zh'),'苏州');
  assert.equal(cityDisplay(anhui,'zh'),'宿州');
  assert.equal(cityDisplay(jiangsu,'en'),'Suzhou');
  assert.equal(cityDisplay({label:'Changsha'},'zh'),'长沙');
  assert.equal(cityDisplay({label:'Yueyang'},'zh'),'岳阳');
  assert.equal(t('Yueyang Tower','zh'),'岳阳楼');
});

test('Chinese search resolves dedicated arrivals only in the intended province',async t=>{
  t.mock.method(globalThis,'fetch',async url=>Response.json(JSON.parse(await readFile(url))));
  for(const [query,id,landmark] of [['长沙',1815577,'Dufu Pavilion'],['濮阳',9181182,'Qicheng East Gate (Dongque Gate)']]){
    const [city]=await search(query);
    assert.equal(city.id,id);
    assert.equal(cityDisplay(city,'zh'),query);
    assert.equal((await arrivalFor(city)).label,landmark);
  }
  const zhejiang=(await search('Puyang')).find(place=>place.id===1798425);
  assert.equal(cityDisplay(zhejiang,'zh'),'浦阳');
  assert.ok((await arrivalFor(zhejiang))?.recipe);
});
