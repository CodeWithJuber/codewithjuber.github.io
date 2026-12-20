const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

for (const mobile of [false, true]) {
  test((mobile ? "Phone" : "Desktop") + " app views preserve state", async () => {
    const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
    try {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
        hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce"
      });
      page.setDefaultTimeout(5000);
      await page.addInitScript(os => localStorage.setItem("juberos-layout", os), mobile ? "ios" : "mac");
      await page.goto(base + "#arcade/empathy");
      await page.locator(".reply-choice").first().click();
      assert.equal(await page.locator(".game-stats b").first().innerText(), "1");
      const game = await page.locator(".reply-lab").elementHandle();
      const toggle = page.locator(".view-toggle");
      const checkView = async full => {
        assert.equal(await toggle.innerText(), full ? "Pop-up" : "Full page");
        const box = await page.locator(".window").boundingBox();
        const viewport = page.viewportSize();
        if (full) assert.deepEqual(box, { x: 0, y: 0, ...viewport });
        else assert.ok(box.width < viewport.width && box.height < viewport.height);
      };
      await checkView(mobile);
      await toggle.click();
      await checkView(!mobile);
      assert.ok(await game.evaluate(element => element.isConnected));
      assert.equal(await page.locator(".game-stats b").first().innerText(), "1");
      if (!mobile) {
        assert.equal(await page.locator(".shortcuts").isVisible(), false);
        assert.equal(await page.locator(".menubar").isVisible(), false);
        assert.equal(await page.locator(".page-home").isVisible(), true);
      }
      await page.locator(".how-to").click();
      await page.keyboard.press("Escape");
      await page.locator(".guidance").waitFor({ state: "hidden" });
      await checkView(!mobile);
      await page.keyboard.press("Alt+Enter");
      await checkView(mobile);
      assert.ok(await game.evaluate(element => element.isConnected));
      assert.equal(await page.locator(".game-stats b").first().innerText(), "1");
      await page.goto(base + "#lab");
      await page.locator('.lab-presets [data-kind="rose"]').click();
      await toggle.click();
      assert.equal(await page.locator('.lab-presets [data-kind="rose"]').getAttribute("aria-pressed"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#lab").isVisible(), true);
      await checkView(mobile);

      await page.goto(base + "#arcade/orbit");
      await page.locator(".play").click();
      await toggle.click();
      await checkView(!mobile);
      assert.ok(await page.locator(".game-canvas").evaluate(canvas => canvas === document.activeElement));
      if (mobile) await page.touchscreen.tap(5, 5);
      else await page.locator(".page-home").click();
      await page.locator("#top.active").waitFor();
      assert.equal(await page.locator(".game-stage .pause").textContent(), "Resume");
    } finally {
      await browser.close();
    }
  });
}
