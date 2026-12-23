// node scripts/audit-arrivals.mjs catalog.json output.json
// Input rows: id, label, lat, lon, rank, name (audited candidate), url.
import fs from 'node:fs';
import {getCities} from '../functions/api/cities.js';
import {arrivalFor} from '../arrival.js';
import {t} from '../i18n.js';
import {sites} from '../collection.js';
const [catalog,output]=process.argv.slice(2);
const rows=JSON.parse(fs.readFileSync(catalog));
const assets={fetch:r=>new Response(fs.readFileSync('.'+new URL(r.url).pathname))};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const results=[];
for(const p of rows){
 const model=await arrivalFor(p);
 const result={...p,kind:!model?'missing':model.recipe?'regional':'dedicated'};
 if(result.kind==='dedicated'){
   const request=new Request('https://local/api/cities?q='+encodeURIComponent(p.label));
   const match=(await (await getCities(request,assets)).json()).find(entry=>entry.id===p.id);
   result.search=Boolean(match&&(await arrivalFor(match))?.label===model.label);
   result.rendered=model.label;
   result.zh=t(model.label,'zh');
   result.source=model.reference||sites.find(row=>row[1]===p.id)?.[6]||(model.label===p.name?p.url:null);
 }
 results.push(result);
}
fs.writeFileSync(output,JSON.stringify(results,null,2));
for(const n of [100,rows.length]){
 const subset=results.filter(r=>r.rank<=n);
 console.log(n,Object.fromEntries(['dedicated','regional','missing'].map(k=>[k,subset.filter(r=>r.kind===k).length])));
}
for(const p of results.filter(r=>r.kind==='dedicated'&&(!r.search||r.zh===r.rendered||!r.source)))console.log(p.label,p.search,p.rendered,p.zh);
