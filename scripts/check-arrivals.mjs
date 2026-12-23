import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {cities,makeLink} from '../greeting.js';
import {skylineFor} from '../destinations.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out=process.env.CAPTURE_DIR || '../../outputs/release-check';
const origin='http://127.0.0.1:8799/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
const report=out+'/results.json';
const rows=new Map();
for(const file of [report,out+'/more.json']){
  try {
    for(const row of JSON.parse(await readFile(file,'utf8'))) if(!rows.has(row.name)) rows.set(row.name,row);
  } catch(error) {
    if(error.code!=='ENOENT') throw error;
  }
}
try{
await mkdir(out,{recursive:true});
const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
p.setDefaultTimeout(25000);
p.on('pageerror',e=>console.error(e.message));
const places=[...cities.filter(item=>skylineFor(item)),...cities.filter(c=>/^(Jakarta|Shenzhen|Toronto|Cape Town),/.test(c.label)),{label:'Moscow',lat:55.75,lon:37.62},{label:'Brasilia',lat:-15.78,lon:-47.93}];
for(const name of ['Hangzhou','Tianjin','Wuhan','Xi’an','Istanbul','Changsha','Yueyang','Suzhou']){
 const [place]=await (await p.request.get(origin+'api/cities?q='+encodeURIComponent(name.replace('’',"'")))).json();
 if(!place)throw new Error('Missing place '+name);
 places.push(place);
}
for(const [index,destination] of places.entries()){
 if(index<Number(process.env.START_INDEX||0)||index>=Number(process.env.END_INDEX||Infinity))continue;
 const model=skylineFor(destination);
 const name=model?.skyline||destination.label.split(',')[0].replaceAll(' ','-');
 const url=makeLink({v:1,to:'Sam',note:'Merry Christmas',destination},origin+'?lang='+(index%2?'zh':'en'));
 const start=Date.now();
 await p.goto(url);
 await p.waitForSelector('.roof-screen [data-skyline] canvas');
 const actual=await p.getAttribute('[data-skyline]','data-skyline');
 if(model)assert.equal(actual,model.skyline);
 else assert.match(actual,/^(geo-\d+|signature-\d+|Q\d+)$/);
 const elapsed=Date.now()-start;
 for(const [size,width,height] of [['phone',390,844],['desktop',1280,760]]){
   await p.setViewportSize({width,height});
   await p.waitForFunction(w=>document.querySelector('[data-skyline] canvas')?.width===w,width);
   await p.screenshot({path:out+'/'+name+'-'+size+'.jpg',quality:76});
 }
 await p.setViewportSize({width:390,height:844});
 await p.locator('#skip').click();
 await p.waitForSelector('#open');
 await p.locator('#open').click();
 await p.locator('#accessible-note').waitFor({state:'attached'});
 assert.equal(await p.locator('#accessible-note').textContent(),'Merry Christmas');
 rows.set(name,{name,actual,elapsed,noteVerified:true});
 await writeFile(report+'.tmp',JSON.stringify([...rows.values()],null,2));
 await rename(report+'.tmp',report);
 console.log(name,actual,elapsed);
}
}finally{await browser.close()}
