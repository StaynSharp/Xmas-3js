// Run from the project root. Pass a JSON destination list and output directory.
import fs from 'node:fs';
import path from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const [list,out,w='390',h='844']=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
fs.mkdirSync(out,{recursive:true});
try {
 const page=await b.newPage({viewport:{width:+w,height:+h}});
 await page.route('http://localhost:8874/**',async route=>{
   const file=new URL(route.request().url()).pathname;
   if(file==='/')return route.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="host" style="height:100vh"></div>'});
   const local=path.resolve('.'+file);
   if(!local.startsWith(process.cwd()+'/')||!fs.existsSync(local))return route.abort();
   return route.fulfill({path:local,contentType:file.endsWith('.json')?'application/json':'application/javascript'});
 });
 await page.goto('http://localhost:8874/');
 for(const city of JSON.parse(fs.readFileSync(list))){
   const started=Date.now();
   try{
     const data=await page.evaluate(async city=>{
       const {arrivalFor}=await import('./arrival.js');
       const {createFlight}=await import('./flight.js');
       const start=performance.now();
       const model=await arrivalFor(city);
       if(!model||(model.recipe&&!city.allowRegional))throw Error('No dedicated scene');
       const load=Math.round(performance.now()-start);
       const view=createFlight(document.querySelector('#host'),[],model);
       const canvas=document.querySelector('canvas');
       try{
         view.draw(3200,{village:true,delivery:true,elapsed:3.2});
         const jpg=canvas.toDataURL('image/jpeg',.89).split(',')[1];
         return {jpg,load,model:model.label,scene:model.skyline||model.wikidata};
       }finally{
         const gl=canvas.getContext('webgl2');
         view.dispose();
         gl.getExtension('WEBGL_lose_context')?.loseContext();
       }
     },city);
     fs.writeFileSync(path.join(out,city.id+'.jpg'),Buffer.from(data.jpg,'base64'));
     delete data.jpg;
     fs.writeFileSync(path.join(out,city.id+'.json'),JSON.stringify({...city,...data,total:Date.now()-started}));
     console.log(city.label,data.model,Date.now()-started);
   }catch(e){console.error(city.label,String(e).slice(0,180));process.exitCode=1}
 }
} finally {await b.close()}
