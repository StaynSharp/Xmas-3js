// The input is an array of canonical {id,lat,lon,label} places from the audited catalog.
import {readFile,writeFile} from 'node:fs/promises';
import {arrivalFor} from '../arrival.js';
const places=JSON.parse(await readFile(process.argv[2]));
const store=new Map();
globalThis.fetch=async url=>{
  if(!store.has(url.href)) store.set(url.href,JSON.parse(await readFile(url)));
  return {ok:true,json:()=>store.get(url.href)};
};
const results=[];
for(const place of places){
  const model=await arrivalFor(place);
  const kind=!model?'unresolved':model.recipe?'impression':model.parts?'heritage':'featured';
  if(model?.recipe){
    const scene=model.build();
    for(const part of scene.children){
      if(!part.instanceMatrix.array.every(Number.isFinite)) throw new Error('Invalid geometry: '+place.id);
      part.geometry.dispose();part.material.dispose();part.dispose();
    }
  }
  results.push({id:place.id,city:place.label,kind,scene:model?.skyline||model?.wikidata||null});
}
console.log(Object.fromEntries(Object.entries(Object.groupBy(results,row=>row.kind)).map(([k,v])=>[k,v.length])));
await writeFile(process.argv[3],JSON.stringify(results));
