const {test} = require("node:test");
const assert = require("node:assert/strict");
const {chromium,webkit} = require("playwright");
const {resolve} = require("node:path");

test("A keepsake renders only when opened, stays private, exports and applies as wallpaper", async () => {
  const browser=process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:process.env.CHROME_CHANNEL});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true});
    await page.setContent('<section id="lab"><div class="lab-presets"></div></section>');
    await page.addScriptTag({path:resolve(__dirname,"../souvenir.js")});
    await page.evaluate(() => {
      window.setMathWallpaper=(svg)=>{ document.body.dataset.paper="math"; window.savedArt=new XMLSerializer().serializeToString(svg); };
      window.testSouvenir=window.setupSouvenir(document.querySelector("#lab"),{});
      window.testSouvenir.show(false);
    });
    assert.equal(await page.locator(".souvenir-art polyline").count(),0);
    await page.evaluate(() => window.testSouvenir.show(true));
    await page.fill("#souvenir-word","private thought");
    assert.equal(await page.locator(".souvenir-art polyline").count(),13);
    const [download]=await Promise.all([page.waitForEvent("download"),page.click(".souvenir-svg")]);
    const content=await require("node:fs/promises").readFile(await download.path(),"utf8");
    assert.match(content,/SEED/);
    assert.match(content,/r = 235/);
    assert.doesNotMatch(content,/private thought/);
    assert.equal((content.match(/xmlns=/g)||[]).length,1);
    const [png]=await Promise.all([page.waitForEvent("download"),page.click(".souvenir-png")]);
    assert.match(png.suggestedFilename(),/\.png$/);
    await page.click(".souvenir-wallpaper");
    assert.equal(await page.getAttribute("body","data-paper"),"math");
    assert.ok(!(await page.evaluate(() => window.savedArt)).includes("private thought"));
  } finally { await browser.close(); }
});
