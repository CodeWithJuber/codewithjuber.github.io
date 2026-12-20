const assert = require('node:assert/strict');
const { test } = require('node:test');
const { resolve } = require('node:path');
const { chromium, webkit } = require('playwright');

test('Evidence inspector links sources, explains routes and reaches live CI', async () => {
  const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<button class="inspect-button">Inspect</button><button class="proof-jump">Live</button>');
    await page.addScriptTag({path:resolve(__dirname,'../evidence-mode.js')});
    await page.evaluate(() => {
      window.currentRoute = '#work/forgekit';
      window.appHash = () => window.currentRoute;
      window.clickedLive = false;
      document.querySelector('.proof-jump').addEventListener('click', () => { window.clickedLive = true; });
      const prefs = {};
      window.setupEvidenceMode({readPref:key => prefs[key], savePref:(key,value) => { prefs[key] = value; }});
    });
    await page.click('.inspect-button');
    assert.match(await page.locator('.lens-content').innerText(), /public project activity/i);
    assert.equal(await page.getByRole('link',{name:/benchmark notes/i}).getAttribute('href'), 'https://github.com/CodeWithJuber/forgekit/blob/master/reports/benchmarks.md');
    await page.getByRole('button',{name:'Code',exact:true}).click();
    assert.deepEqual(await page.locator('.lens-flow li').allTextContents(), ['Editable imports','Dependency trace','Public source links']);
    assert.match(await page.getByRole('link',{name:/read proof.js/i}).getAttribute('href'), /proof.js$/);
    await page.getByRole('button',{name:'Proof',exact:true}).click();
    await page.getByRole('button',{name:/inspect live ci/i}).click();
    assert.equal(await page.evaluate(() => window.clickedLive),true);
    await page.evaluate(() => { window.currentRoute='#constructor'; });
    await page.click('.inspect-button');
    assert.match(await page.locator('.lens-intro').innerText(), /JuberOS/);
    await page.keyboard.press('Escape');
    await page.evaluate(() => { window.currentRoute='#work/mizan/atlas'; });
    await page.click('.inspect-button');
    assert.match(await page.locator('.lens-intro').innerText(), /Research Atlas/);
    await page.getByRole('button',{name:'Code',exact:true}).click();
    assert.match(await page.getByRole('link',{name:/read atlas.js/i}).getAttribute('href'), /atlas.js$/);
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});
