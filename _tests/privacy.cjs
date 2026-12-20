const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const engine=process.env.WEBKIT ? webkit : chromium;
const base=process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname,'../index.html')).href;
test('privacy export, confirmation, and isolated deletion',async()=>{
 const browser=await engine.launch();
 try {
  const context=await browser.newContext({acceptDownloads:true});
  const page=await context.newPage();
  await page.goto(base+'#top');
  await page.evaluate(()=>{localStorage.setItem('juberos-files-workspace',JSON.stringify({notes:[{title:'private',body:'hello'}]}));localStorage.setItem('unrelated','keep')});
  await page.click('.settings-button');
  await page.locator('.pref-index button').filter({hasText:'Privacy'}).click();
  const downloadPromise=page.waitForEvent('download');
  await page.click('.privacy-export');
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'juberos-backup.json');
  const content=await require('node:fs/promises').readFile(await download.path(),'utf8');
  assert.match(content,/private/);
  assert.doesNotMatch(content,/unrelated/);
  await page.click('.privacy-clear');
  await page.locator('.privacy-confirm button[value=cancel]').click();
  assert.notEqual(await page.evaluate(()=>localStorage.getItem('juberos-files-workspace')),null);
  await page.click('.privacy-clear');
  await Promise.all([page.waitForEvent("load"),page.locator('.privacy-confirm button[value=delete]').click()]);
  await page.waitForLoadState();
  assert.equal(await page.evaluate(()=>localStorage.getItem('juberos-files-workspace')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unrelated')),'keep');
 } finally {await browser.close()}
});
test('rate limit pauses calls across reload and permits retry after expiry',async()=>{
 const browser=await engine.launch();
 try {
  const page=await browser.newPage();
  await page.goto(base+'#top');
  await page.evaluate(()=>{sessionStorage.removeItem('juberos-request-cooldowns');window.fetch=async()=>new Response('',{status:429,headers:{'retry-after':'60'}})});
  assert.match(await page.evaluate(()=>window.juberRequest('https://api.github.com/test').catch(e=>e.message)),/Rate limited until/);
  await page.reload();
  assert.match(await page.evaluate(()=>window.juberRequest('https://api.github.com/test').catch(e=>e.message)),/Rate limited until/);
  await page.evaluate(()=>sessionStorage.setItem('juberos-request-cooldowns',JSON.stringify({'api.github.com':Date.now()-1})));
  await page.reload();
  await page.evaluate(()=>window.fetch=async()=>new Response('{}',{status:200}));
  assert.equal(await page.evaluate(()=>window.juberRequest('https://api.github.com/test').then(r=>r.status)),200);
 } finally {await browser.close()}
});
