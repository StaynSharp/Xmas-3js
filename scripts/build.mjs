import { cp, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const files = ['llms.txt','portable.js','surprise.js','agents','welcome','canton.js','promoted.js','apac.js','europlus.js','nordics.js','americas.js','collection.js','collection-a.js','collection-b.js','collection-c.js','collection-d.js','collection-e.js','collection-f.js','story','light','_headers','social.jpg','signature.js','measurement.js','arrival.js','i18n.js','lang.css','regional.js','heritage.js','city-recipe.js','recipe-data','han-data','city-labels','index.html','flag-santa.html','flag-santa.js','style.css','app.js','flight.js','globe.js','window.js','destinations.js','monuments.js','asia.js','world.js','europe.js','east.js','west.js','v1','greeting.js','music.js','route.js','assets','cities-data','private-map.js','private-map.css'];
await mkdir('dist',{recursive:true});
for (const file of files) {
  if (file.endsWith('.js') && spawnSync(process.execPath,['--check',file],{stdio:'inherit'}).status !== 0) process.exit(1);
  await cp(file,`dist/${file}`,{recursive:true});
}
const archive=spawnSync('python3',['scripts/agent-archive.py'],{stdio:'inherit'});
if(archive.status!==0)throw Error('Agent kit archive failed');
