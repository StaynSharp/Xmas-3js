import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {recipeShard,decodeRecipe,cityRecipe} from '../city-recipe.js';
import {cities} from '../greeting.js';

test('every GeoNames destination resolves to a valid coordinate-checked recipe',async()=>{
  const index=new Map();
  for(let i=0;i<128;i++){
    const key=i.toString(16).padStart(2,'0');
    for(const row of JSON.parse(await readFile(new URL('../recipe-data/'+key+'.json',import.meta.url)))){
      assert.equal(key,recipeShard({lat:row[1],lon:row[2]}));
      const r=decodeRecipe(row);
      assert.ok(r && r.density>=0 && r.density<=1);
      index.set(row[0],row);
    }
  }
  for(let i=0;i<128;i++){
    const key=i.toString(16).padStart(2,'0');
    for(const [id,,,,lat,lon] of JSON.parse(await readFile(new URL('../cities-data/'+key+'.json',import.meta.url)))){
      const row=index.get(id);
      assert.ok(row && row[1]===lat && row[2]===lon);
    }
  }
});
test('invalid inputs stay unresolved and preset cities use geographic context',async t=>{
  t.mock.method(globalThis,'fetch',async url=>Response.json(JSON.parse(await readFile(url))));
  assert.equal(await cityRecipe({label:'Unmapped'}),null);
  assert.equal(await cityRecipe({lat:0,lon:0,id:123}),null);
  const rounded=await cityRecipe({id:1809858,lat:23.13,lon:113.26});
  assert.ok(rounded && rounded.confidence==='local');
  const missing=[];
  for(const place of cities) if (!await cityRecipe(place)) missing.push(place.label);
  assert.deepEqual(missing,[]);
});
