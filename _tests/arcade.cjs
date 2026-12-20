// Run with Playwright available in Node's module path. The site itself has no npm dependencies.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const controls = {
  pulse: ".start", teams: ".relay-start", empathy: ".reply-choice", orbit: ".play",
  focus: ".signal-tile", debug: ".bug-line", memory: ".pairs-tile",
  lights: ".circuit-cell", merge: ".numbers button"
};

test("Arcade on a phone", async t => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ["--mute-audio"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce"
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const tap = selector => page.locator(selector).first().tap();
    const ready = selector => page.locator(selector).first().waitFor();
    const open = id => tap('.game-list a[href="#arcade/' + id + '"]');
    const back = async () => {
      await tap(".phone-back");
      await ready(".arcade-hub");
    };
    await page.goto(base + "#arcade");
    await ready(".player-button");
    assert.equal(await page.getAttribute(".app-sound", "aria-pressed"), "true");
    assert.equal(await page.locator(".game-list a").count(), Object.keys(controls).length);
    for (const [id, action] of Object.entries(controls)) {
      await t.test("start and restart " + id, async () => {
        await open(id);
        await tap(action);
        await tap(id === "memory" ? ".pairs-restart" : ".restart-game");
        await ready(action);
        await back();
        await ready(".game-list .resumable");
      });
    }

    await t.test("independent player scores, resume and mute survive navigation", async () => {
      const name = async value => {
        await tap(".player-button");
        await page.fill("#player-name", value);
        await page.press("#player-name", "Enter");
        await page.locator(".players").waitFor({ state: "hidden" });
      };
      const best = () => page.locator(".game-stats b").last().innerText();
      await name("Ava");
      await open("empathy");
      await tap(".reply-choice");
      assert.equal(await best(), "1");
      await back();
      await open("empathy");
      await ready(".reply-lab .next");
      await tap(".app-sound");
      await page.reload();
      await ready(".reply-choice");
      assert.equal(await page.getAttribute(".app-sound", "aria-pressed"), "false");
      assert.equal(await best(), "1");
      await back();
      await name("Omar");
      await open("empathy");
      await ready(".reply-choice");
      assert.equal(await best(), "0");
      await back();
      await tap(".player-button");
      await tap('.player-list button:has-text("Ava")');
      await open("empathy");
      await ready(".reply-choice");
      assert.equal(await best(), "1");
    });

    if (base.startsWith("http")) {
      await t.test("retry after a failed script request", async () => {
        await page.route("**/games/pulse.js", route => route.abort(), { times: 1 });
        await page.goto(base + "?retry#arcade/pulse");
        await tap('.game-stage button:has-text("Retry")');
        await ready(".start");
      });
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
