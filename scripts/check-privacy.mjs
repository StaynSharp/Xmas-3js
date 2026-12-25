import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.argv[2]||'http://127.0.0.1:8799/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM});
try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const errors=[],events=[];
 p.on('request',r=>{
   if(r.url().includes('/api/event/')) events.push([r.url().split('/').pop(),r.postData()]);
   if(r.url().includes('NotForServer')||(r.url().includes('/api/event/')&&r.postData()))errors.push('unexpected request');
 });
 if(base.startsWith('https:'))await p.route('**/api/event/**',route=>route.fulfill({status:204}));
 await p.route('**/api/gifts',route=>route.fulfill({status:503,contentType:'application/json',body:'{}'}));
 await p.goto(base+'agents/?lang=en');
 await p.click('#sample');await p.click('#create');await p.waitForSelector('article a');
 await p.waitForTimeout(300);assert.deepEqual(events,[['link_ready',null],['link_ready',null]]);
 await p.fill('#drafts',JSON.stringify([{to:'NotForServer',note:'<img src=x>',shape:'heart',lang:'en'}]));
 await p.click('#create');await p.waitForSelector('article a');assert.equal(await p.locator('article img').count(),0);
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
 await p.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
 await p.reload();await p.click('#sample');await p.click('#create');await p.waitForSelector('article a');await p.waitForTimeout(300);
 assert.equal(events.length,3);assert.deepEqual(errors,[]);
 console.log('PASS bodyless aggregate counts, GPC, no card payloads or persistent browser storage, safe draft rendering');
}finally{await b.close()}
