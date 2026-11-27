import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const browser=await chromium.launch({channel:'msedge'}),results=[],errors=[];
mkdirSync('shots',{recursive:true});mkdirSync('docs/repair',{recursive:true});
try{
 const context=await browser.newContext(),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 for(const [device,width,height] of [['desktop',1440,1000],['tablet',768,1024],['mobile',390,844]]){
  await page.setViewportSize({width,height});
  const response=await page.goto('http://127.0.0.1:3000/account',{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200);await page.getByRole('heading',{name:'Welcome to FORME.'}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),device+' overflow');
  const card=await page.locator('.auth-card').boundingBox();assert.ok(Math.abs(card.x+card.width/2-width/2)<3,device+' centering');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();assert.ok(await page.getByLabel('Email address').evaluate(el=>!el.validity.valid));
  await page.getByRole('button',{name:'Forgot password?'}).click();await page.getByRole('heading',{name:'Reset your password'}).waitFor();assert.equal(await page.getByLabel('Password',{exact:true}).count(),0);
  await page.getByRole('button',{name:'Create account',exact:true}).click();assert.equal(await page.getByLabel('Password',{exact:true}).getAttribute('minlength'),'12');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  const audit=await new AxeBuilder({page}).include('.auth-card').analyze();assert.equal(audit.violations.filter(v=>['critical','serious'].includes(v.impact)).length,0,JSON.stringify(audit.violations));
  await page.screenshot({path:'shots/supabase-sign-in-'+device+'.jpg',fullPage:true});results.push({device,width,height,centered:true,noOverflow:true,emptyFormBlocked:true,signupAndRecovery:true,seriousAccessibilityViolations:0});
 }
 await page.goto('http://127.0.0.1:3000/admin');await page.getByText('No customer, payment or revenue data is displayed until administrator verification succeeds.').waitFor();
 assert.equal((await page.request.get('http://127.0.0.1:3000/api/admin/activity')).status(),403);
 const callback=await page.request.get('http://127.0.0.1:3000/account/callback?next=https://example.com',{maxRedirects:0});assert.equal(new URL(callback.headers().location).pathname,'/account');
 assert.equal(errors.length,0,JSON.stringify(errors));
 writeFileSync('docs/repair/supabase-auth-browser.json',JSON.stringify({results,signedOutAdminDenied:true,callbackNoExternalRedirect:true,pageErrors:errors,realSignupMfaAndEmail:'NOT TESTED: user action required'},null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}


