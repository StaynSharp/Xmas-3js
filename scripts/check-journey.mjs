// Run against a disposable local Worker only. Uses Playwright from a separate installation.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out=process.env.CAPTURE_DIR || '../../outputs/release-check';
await mkdir(out,{recursive:true});
const origin='http://127.0.0.1:8799/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
try {
const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
const errors=[];
const referrerChecks=[];
p.on('request',request=>{
  if(request.isNavigationRequest())return;
  referrerChecks.push(request.allHeaders().then(headers=>headers.referer || ''));
});
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
p.setDefaultTimeout(15000);
const shot=name=>p.screenshot({path:out+'/'+name+'.png'});
const click=sel=>p.locator(sel).click();
// Geographic names and the language control have independent locale rules.
const auditButtons=async stage=>{
  const language=new URL(p.url()).searchParams.get('lang');
  const labels=await p.locator('button:visible').evaluateAll(buttons=>buttons
    .filter(button=>!button.matches('#language,#dialog-language,.suggestions button'))
    .flatMap(button=>[button.textContent.trim(),button.getAttribute('aria-label') || ''])
    .filter(text=>/[A-Za-z\p{Script=Han}]/u.test(text)));
  for(const text of labels){
    assert.equal(/\p{Script=Han}/u.test(text),language==='zh',stage+' has an inconsistent button: '+text);
  }
};

const check=async name=>{await p.waitForSelector('[data-skyline] canvas');assert.equal(await p.getAttribute('[data-skyline]','data-skyline'),name)};
await p.goto(origin+'?window=1&lang=zh');
await p.waitForSelector('.hero canvas');await shot('home');await auditButtons('Chinese home');
await click('#make');await auditButtons('Chinese room');await click('#write');await auditButtons('Chinese composer');await p.fill('#to','Sam');await p.fill('#note','去年冬天的那杯咖啡。');
await click('details:first-of-type summary');
const r=await p.locator('.signature').boundingBox();
await p.mouse.move(r.x+10,r.y+15);await p.mouse.down();await p.mouse.move(r.x+63,r.y+35,{steps:8});await p.mouse.up();
await click('#dialog-language');await auditButtons('English composer');assert.equal(await p.inputValue('#to'),'Sam');
await click('#dialog-language');await click('details:first-of-type summary');await click('details:has(#destination) summary');
await p.fill('#from','伦敦');
await click('#from-matches button:first-child');await click('#personal-origin');
await p.fill('#destination','广州');
await click('#to-matches button:first-child');
await p.waitForSelector('#arrival-proof canvas:visible');await p.locator('#arrival-proof').scrollIntoViewIfNeeded();await shot('preview');
await click('[type=submit]');await check('guangzhou');await shot('arrival');await auditButtons('Chinese sender arrival');await click('#skip');
await p.waitForSelector('#share:enabled');
await auditButtons('Chinese share');
const url=await p.inputValue('#link');
assert.match(url,/^http:\/\/127\.0\.0\.1:8799\/g\/[A-Za-z0-9]{10}$/);
await p.waitForSelector('.delivery-scene canvas');
await p.evaluate(()=>Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true}));
const [postcard]=await Promise.all([p.waitForEvent('download'),click('#postcard')]);
await postcard.saveAs(out+'/postcard-zh.png');

await click('#language');await auditButtons('English share');await p.waitForSelector('#share:enabled');
const enUrl=await p.inputValue('#link');
assert.match(enUrl,/^http:\/\/127\.0\.0\.1:8799\/g\/[A-Za-z0-9]{10}$/);
assert.notEqual(enUrl,url);
const [englishPostcard]=await Promise.all([p.waitForEvent('download'),click('#postcard')]);
await englishPostcard.saveAs(out+'/postcard-en.png');
await click('#preview');await check('guangzhou');await click('#skip');await click('#open');assert.equal(await p.locator('#reply').count(),0);
await click('#back-share');await p.waitForSelector('#share:enabled');assert.equal(await p.inputValue('#link'),enUrl);
await p.goto(url);await check('guangzhou');await auditButtons('Chinese recipient arrival');await click('#skip');await auditButtons('Chinese parcel');await click('#open');await auditButtons('Chinese letter');
assert.equal(await p.innerText('#accessible-note'),'去年冬天的那杯咖啡。');
assert.match(await p.innerText('#distance'),/相隔/);
assert.equal(await p.locator('.signed-tag path').count(),1);
await click('#watch');await check('guangzhou');await click('#skip');await click('#reply');
assert.equal(new URL(p.url()).pathname,'/');assert.equal(new URL(p.url()).searchParams.has('g'),false);await p.reload();await p.waitForSelector('#make');assert.equal(await p.locator('[role=status]').count(),0);
await p.goBack();await check('guangzhou');
await p.goto(origin+'?lang=zh&g='+'A'.repeat(22));await p.waitForSelector('.hero [role=status]');assert.match(await p.innerText('[role=status]'),/#/);
await p.emulateMedia({reducedMotion:'no-preference'});
await p.goto(origin+'?lang=en#gift='+encodeURIComponent(JSON.stringify({v:1,to:'Sam',note:'snow',destination:{label:'London',lat:51.51,lon:-.13}})));
await p.waitForSelector('.globe-screen #skip');await auditButtons('English flight');await click('.globe-screen #skip');await check('london');await shot('skip');
for(const referrer of await Promise.all(referrerChecks)){
  assert.ok(!referrer || !new URL(referrer).searchParams.has('g'),'Private gift ID present in request referrer');
}
assert.deepEqual(errors,[]);console.log('PASS: compose, signature, language, preview, share, open, replay, reply, reload, Back, recovery, skip');
}finally{await browser.close()}
