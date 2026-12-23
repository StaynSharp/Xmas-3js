import test from 'node:test';
import assert from 'node:assert/strict';
import {heritageFor} from '../heritage.js';

test('screened procedural models retain provenance and usable geometry', () => {
  for (const [id,label,lat,lon,q] of [
    [524901,'Moscow',55.75,37.62,'Q129846'],
    [3469058,'Brasilia, Brazil',-15.78,-47.93,'Q201720'],
    [1642911,'Jakarta, Indonesia',-6.21,106.85,'Q145151']
  ]) {
    const model = heritageFor({label,lat,lon});
    assert.equal(model.wikidata,q);
    assert.equal(model.source,'procedural');
    assert.match(model.reference,/^https:\/\//);
    assert.equal(heritageFor({lat,lon,id}),model);
    assert.equal(heritageFor({lat,lon,id:42,label}),null);
    assert.equal(heritageFor({lat:0,lon:0,label,id}),null);
    assert.ok(model.parts.length && model.parts.every(p=>p.height>0 &&
      p.ring.length>=3 && p.ring.flat().every(Number.isFinite)));
  }
});
test('unresolved and similarly named places stay out', () => {
  for (const place of [null,{label:'Moscow'},{label:'Moscow District',lat:55.75,lon:37.62},
    {label:'Toronto',lat:43.65,lon:-79.38},{label:'Kyoto',lat:35,lon:135.77}]) {
    assert.equal(heritageFor(place),null);
  }
});
