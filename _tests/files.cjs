const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");
const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

test("Files saves notes and favorites on this device", async () => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#files/notes");
    await page.locator(".files-note-form [name=title]").fill("Research");
    await page.locator(".files-note-form textarea").fill("My draft");
    await page.locator(".files-search input").fill("research");
    assert.equal(await page.locator(".files-note-form textarea").inputValue(), "My draft");
    await page.locator(".files-note-form button[type=submit]").click();
    assert.match(await page.locator(".files-note").innerText(), /My draft/);
    await page.reload();
    assert.match(await page.locator(".files-note").innerText(), /My draft/);
    await page.goto(base + "#files/projects");
    await page.locator('.files-star[aria-label="Add favorite ForgeKit"]').click();
    await page.goto(base + "#files/favorites");
    await page.locator('.files-star[aria-label="Remove favorite ForgeKit"]').click();
    assert.equal(await page.locator(".files-entry").count(), 0);
    await page.reload();
    assert.equal(await page.locator(".files-entry").count(), 0);
  } finally {
    await browser.close();
  }
});
