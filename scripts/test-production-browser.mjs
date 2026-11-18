import {chromium} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'}),results=[],errors=[];mkdirSync('shots',{recursive:true});
const routes=['/','/women','/men','/bags','/shoes','/accessories','/collections','/new-arrivals','/sale','/search','/wishlist','/cart','/checkout','/about','/contact','/privacy','/terms','/shipping-returns','/journal','/track-order','/account',...['overview','products','categories','collections','inventory','orders','payments','customers','discounts','analytics','content','support','settings'].map(p=>'/admin/'+p)];
const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
await page.addInitScript(()=>localStorage.setItem('forme-analytics-consent','declined'));
page.on('pageerror',e=>errors.push({path:new URL(page.url()).pathname,error:e.message.slice(0,200)}));
for(const route of routes){const response=await page.goto('http://127.0.0.1:3003'+route,{waitUntil:'domcontentloaded'});assert.equal(response.status(),200,route);if(!route.startsWith('/account'))assert.ok(!await page.locator('.product-grid .product-card').count(),'Unexpected products in empty production DB');results.push({route,status:response.status()});}
const privateResponse=await page.request.get('http://127.0.0.1:3003/api/admin/activity');assert.equal(privateResponse.status(),403);
assert.equal((await page.request.get('http://127.0.0.1:3003/admin-preview')).status(),404);
const privacy=await page.request.get('http://127.0.0.1:3003/robots.txt');assert.ok((await privacy.text()).includes('Disallow: /'));
const home=await page.request.get('http://127.0.0.1:3003/');assert.equal(home.headers()['x-content-type-options'],'nosniff');assert.ok(home.headers()['content-security-policy'].includes("object-src 'none'"));assert.ok(!(await home.text()).includes('Design preview · Illustrative'));
for(const [device,width,height] of [['desktop',1440,1000],['tablet',768,1024],['mobile',393,852]]){
 await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:3003/',{waitUntil:'domcontentloaded'});await page.getByRole('heading',{name:'Style is in the details.'}).waitFor();
 await page.locator('.hero-photo img').evaluate(img=>img.decode());await page.evaluate(()=>document.fonts.ready);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),device);
 const metrics=await page.evaluate(async()=>{
  const lcp=await new Promise(resolve=>{let last=null;const observer=new PerformanceObserver(list=>{last=list.getEntries().at(-1)?.startTime;});try{observer.observe({type:'largest-contentful-paint',buffered:true});}catch{}requestAnimationFrame(()=>requestAnimationFrame(()=>{observer.disconnect();resolve(last);}));});
  const nav=performance.getEntriesByType('navigation')[0];const scripts=performance.getEntriesByType('resource').filter(e=>e.initiatorType==='script');
  return {domContentLoadedMs:Math.round(nav.domContentLoadedEventEnd),lcpMs:lcp,scriptTransferBytes:scripts.reduce((n,e)=>n+e.transferSize,0),imageFailures:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.currentSrc)};
 });
 results.push({device,metrics});await page.screenshot({path:`shots/production-home-${device}.png`,fullPage:true});
 await page.goto('http://127.0.0.1:3003/bags',{waitUntil:'domcontentloaded'});await page.screenshot({path:`shots/production-empty-bags-${device}.png`,fullPage:true});
}
await browser.close();mkdirSync('docs/repair',{recursive:true});writeFileSync('docs/repair/production-browser-tests.json',JSON.stringify({at:new Date().toISOString(),environment:'local production build, no public deployment',routes:results,errors},null,2));assert.deepEqual(errors,[]);console.log(`PASS ${routes.length} production routes, private analytics denial, disabled preview route, security headers, indexing protection and three viewport checks.`);
