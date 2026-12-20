const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

test("Sound preferences persist and master mute disables dependent controls", async () => {
  const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#top");
    await page.locator(".settings-button").click();
    await page.selectOption("#sound-style", "pixel");
    await page.uncheck("#ui-sounds");
    await page.uncheck("#game-sounds");
    await page.locator("#sound-preview").click();
    assert.match(await page.locator("#sound-status").innerText(), /Preview requested|unavailable/);
    await page.reload();
    await page.locator(".settings-button").click();
    assert.equal(await page.locator("#sound-style").inputValue(), "pixel");
    assert.equal(await page.locator("#ui-sounds").isChecked(), false);
    assert.equal(await page.locator("#game-sounds").isChecked(), false);
    await page.uncheck("#effects");
    for (const selector of ["#sound-style", "#ui-sounds", "#game-sounds", "#sound-preview", "#volume"]) {
      assert.equal(await page.locator(selector).isDisabled(), true);
    }
    await page.reload();
    await page.locator(".settings-button").click();
    assert.equal(await page.locator("#effects").isChecked(), false);
    await page.check("#effects");
    assert.equal(await page.locator("#sound-style").isEnabled(), true);
    assert.equal(await page.locator("#sound-style").inputValue(), "pixel");
  } finally {
    await browser.close();
  }
});
