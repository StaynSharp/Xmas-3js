import assert from 'node:assert/strict';
import {makeLink} from '../greeting.js';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin='http://127.0.0.1:8799/';
const card={v:1,to:'冬'.repeat(48),note:'圣诞快乐！'.repeat(100),
  ink:Array.from({length:8},(_,i)=>Array.from({length:108},(_,n)=>100+(n*11+i*7)%156)),
  destination:{label:'Guangzhou',lat:23.13,lon:113.26}};
const url=makeLink(card,origin+'?lang=zh');
assert.ok(new URL(url).hash.startsWith('#gift64='));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  let storageCalls=0;
  await page.route('**/api/gifts**',route=>{storageCalls++;return route.fulfill({status:503});});
  await page.goto(url);
  await page.locator('[data-skyline="guangzhou"] canvas').waitFor();
  await page.locator('#skip').click();
  await page.locator('#open').click();
  assert.equal(await page.locator('#accessible-note').textContent(),card.note);
  const strokes=await page.locator('.signed-tag path').evaluateAll(paths=>paths.map(path=>path.getAttribute('d')));  assert.equal(strokes.length,8);  assert.ok(strokes.every(stroke=>stroke.split('L').length===54));
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
  assert.equal(storageCalls,0);
  console.log('PASS: Chinese inline card, '+url.length+' URL characters, full note and ink; zero gift API requests');
}finally{
  await browser.close();
}
