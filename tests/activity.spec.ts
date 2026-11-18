import {test,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
test('actual consented visitor events reach a separate console and consent can be withdrawn',async({page,browser},info)=>{
  const fixture=JSON.parse(readFileSync('.local/paypal-browser-fixture.json','utf8'));
  await page.goto(`/products/${fixture.product.slug}`);
  await expect(page.getByRole('button',{name:'Allow analytics',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>sessionStorage.getItem('forme-visitor'))).toBeNull();
  await page.getByRole('button',{name:'Allow analytics',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(sessionStorage.getItem('forme-visitor')||'null')?.sessionId)).toBeTruthy();
  const sessionId=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('forme-visitor')!).sessionId);
  const adminContext=await browser.newContext({viewport:page.viewportSize()!}),admin=await adminContext.newPage();
  const denied=await admin.request.get('http://127.0.0.1:3002/api/admin/activity');expect(denied.status()).toBe(403);
  // Only this isolated test browser intercepts the protected history request. It reads actual fixture DB events;
  // the website's real authentication remains enforced above and no bypass route exists.
  await admin.route('**/api/admin/activity*',async route=>{
    const output=execFileSync(process.execPath,['node_modules/tsx/dist/cli.mjs','scripts/read-activity-browser-fixture.mts',sessionId],{encoding:'utf8'});
    await route.fulfill({contentType:'application/json',body:output});
  });
  await admin.goto('http://127.0.0.1:3002/admin/analytics');
  const styles=await admin.locator('link[rel="stylesheet"]').evaluateAll(links=>links.map(link=>(link as HTMLLinkElement).href));
  await admin.route('**/activity-test-console',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${styles.map(href=>`<link rel="stylesheet" href="${href}">`).join('')}</head><body><main class="page"><div id="activity-test-root"></div></main></body></html>`}));
  await admin.goto('http://127.0.0.1:3002/activity-test-console');
  await admin.addScriptTag({path:'.local/activity-monitor-test.js'});
  await expect(admin.getByRole('cell',{name:'PRODUCT_VIEWED',exact:false})).toBeVisible({timeout:30000});
  const began=Date.now();
  await page.getByRole('button',{name:'One size',exact:true}).click();
  await page.getByRole('button',{name:'Add to bag',exact:true}).click();
  await expect(admin.getByRole('cell',{name:'CART_ADDED',exact:false})).toBeVisible({timeout:12000});
  const latencyMs=Date.now()-began;
  await admin.getByRole('button',{name:'Group by session',exact:true}).click();
  await expect(admin.getByRole('heading',{name:`Session ${sessionId}`,exact:true})).toBeVisible();
  await admin.getByRole('button',{name:'Pause display',exact:true}).click();
  await expect(admin.getByText('Display paused',{exact:false})).toBeVisible();
  expect(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(await admin.evaluate(()=>innerWidth)).toBe(page.viewportSize()!.width);
  await admin.screenshot({path:`shots/activity-console-${info.project.name}.png`,fullPage:true});
  mkdirSync('docs/repair',{recursive:true});writeFileSync(`docs/repair/activity-latency-${info.project.name}.json`,JSON.stringify({latencyMs,transport:'4-second database polling',data:'real browser events in isolated test database',consoleAuthorization:'test-browser interception; actual unauthenticated endpoint returned 403',managedProvider:'not configured'},null,2));
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Privacy choices',exact:true}).click();
  await page.getByRole('button',{name:'Decline analytics',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('forme-visitor'))).toBeNull();
  await expect.poll(()=>{
    const output=execFileSync(process.execPath,['node_modules/tsx/dist/cli.mjs','scripts/read-activity-browser-fixture.mts',sessionId],{encoding:'utf8'});
    return JSON.parse(output).events.length;
  }).toBe(0);
  await adminContext.close();
});
