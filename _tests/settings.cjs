const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;
const launch = () => process.env.WEBKIT ? webkit.launch() : chromium.launch({ channel: process.env.CHROME_CHANNEL });

test("Settings search, appearance and clock persist and reset safely", async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#top");
    await page.locator(".settings-button").click();
    await page.locator("#pref-filter").fill("wallpaper");
    assert.equal(await page.locator("#volume").isVisible(), false);
    await page.locator("#pref-filter").fill("");
    await page.selectOption("#app-view", "full");
    await page.selectOption("#startup", "lab");
    await page.check("#reduce-motion");
    await page.locator('input[name="accent"][value="violet"]').check();
    await page.selectOption("#time-format", "24");
    await page.selectOption("#timezone", "UTC");
    assert.equal(await page.locator("body").getAttribute("data-accent"), "violet");
    assert.equal(await page.locator("body").evaluate(el => el.classList.contains("less-motion")), true);
    assert.doesNotMatch(await page.locator("#clock").innerText(), /\b(?:AM|PM)\b/i);
    await page.evaluate(() => { localStorage.setItem("juberos-notes", "my notes"); localStorage.setItem("juberos-test-score", "42"); });
    await page.reload();
    await page.locator(".settings-button").click();
    assert.equal(await page.locator("#app-view").inputValue(), "full");
    assert.equal(await page.locator("#startup").inputValue(), "lab");
    assert.equal(await page.locator("#timezone").inputValue(), "UTC");
    assert.equal(await page.locator("#reduce-motion").isChecked(), true);
    await page.locator(".pref-reset summary").click();
    await page.locator("#reset-settings").click();
    assert.equal(await page.locator("#app-view").inputValue(), "auto");
    assert.equal(await page.locator("#startup").inputValue(), "home");
    assert.equal(await page.locator("#layout").inputValue(), "auto");
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem("juberos-notes"), localStorage.getItem("juberos-test-score")]), ["my notes", "42"]);
    await page.locator(".done").click();
    assert.equal(await page.locator(".prefs").isVisible(), false);
  } finally { await browser.close(); }
});

test("Custom wallpaper remains available after reload and can be removed", async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#top");
    await page.locator(".settings-button").click();
    await page.locator('.own-wallpaper input[type="file"]').setInputFiles(resolve(__dirname, "../assets/images/juber.jpg"));
    await page.waitForFunction(() => document.body.dataset.paper === "custom");
    await page.reload();
    assert.equal(await page.locator("body").getAttribute("data-paper"), "custom");
    await page.locator(".settings-button").click();
    await page.locator(".wallpaper-remove").click();
    assert.equal(await page.locator("body").getAttribute("data-paper"), "system");
  } finally { await browser.close(); }
});

for (const os of ["ios", "android"]) {
  test(os + " settings remain accessible inside an app", async () => {
    const browser = await launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      page.setDefaultTimeout(5000);
      await page.addInitScript(value => localStorage.setItem("juberos-layout", value), os);
      await page.goto(base + "#work");
      await page.locator(".app-settings").click();
      assert.equal(await page.locator(".prefs").isVisible(), true);
      await page.selectOption("#layout", os === "ios" ? "android" : "ios");
      assert.equal(await page.locator(".prefs").isVisible(), true);
      await page.locator(".done").click();
    } finally { await browser.close(); }
  });
}

test("Privacy, startup and direct links work together", async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    let requests = 0;
    await page.route("https://api.github.com/users/CodeWithJuber/repos**", route => {
      requests++;
      return route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" }, json: [] });
    });
    await page.goto(base + "#lab");
    await page.locator(".settings-button").click();
    await page.selectOption("#startup", "last");
    await page.uncheck("#auto-refresh");
    await page.uncheck("#remember-recent");
    assert.equal(await page.inputValue("#startup"), "home");
    assert.deepEqual(await page.evaluate(() => window.juberRecent()), []);
    await page.locator(".done").click();
    await page.goto(base + "#work/repos");
    await page.locator(".repo-status").filter({ hasText: "Automatic refresh off" }).waitFor();
    assert.equal(requests, 0);
    await page.locator(".repo-refresh").click();
    await page.locator(".repo-status").filter({ hasText: "No public repositories" }).waitFor();
    assert.equal(requests, 1);
    await page.locator(".settings-button").click();
    await page.check("#remember-recent");
    assert.equal(await page.evaluate(() => window.juberRecent()[0]?.hash), "#lab");
    await page.selectOption("#startup", "last");
    await page.selectOption("#app-view", "full");
    await page.locator(".done").click();
    await page.goto("about:blank");
    await page.goto(base);
    await page.locator("body.full-page #lab.active").waitFor();
    await page.locator(".app-settings").click();
    await page.selectOption("#startup", "arcade");
    await page.locator(".done").click();
    await page.goto("about:blank");
    await page.goto(base + "#files/notes");
    await page.locator("#files.active .files-note-form").waitFor();
    assert.equal(requests, 1);
  } finally { await browser.close(); }
});

test("Settings preserve a running game's stage and never strand a minimized window", async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#arcade/orbit");
    await page.locator(".play").click();
    const canvas = await page.locator(".game-canvas").elementHandle();
    await page.keyboard.press("Control+,");
    await page.locator(".prefs[open]").waitFor();
    assert.equal(await page.locator(".game-stage .pause").innerText(), "Resume");
    await page.selectOption("#title-action", "minimize");
    await page.locator(".done").click();
    await page.locator(".window-title").dblclick();
    await page.locator("main[hidden]").waitFor({ state: "attached" });
    await page.locator(".settings-button").click();
    await page.selectOption("#app-view", "full");
    await page.locator(".done").click();
    await page.locator(".parked").click();
    assert.equal(await canvas.evaluate(node => node.isConnected), true);
    await page.locator(".settings-button").click();
    await page.selectOption("#app-view", "popup");
    await page.selectOption("#app-view", "full");
    await page.locator(".done").click();
    await page.locator(".app-settings").click();
    assert.equal(await canvas.evaluate(node => node.isConnected), true);
    assert.equal(await page.locator(".game-stage .pause").innerText(), "Resume");
  } finally { await browser.close(); }
});

test("Blocked storage keeps preferences usable during the session", async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
      get() { throw new Error("Storage unavailable"); }
    }));
    await page.goto(base + "#top");
    await page.locator(".settings-button").click();
    await page.selectOption("#pref-jump", "accessibility");
    await page.check("#contrast");
    assert.match(await page.locator(".pref-status").innerText(), /only in this tab/);
    await page.locator(".done").click();
    await page.locator(".settings-button").click();
    assert.equal(await page.isChecked("#contrast"), true);
    await page.locator("#pref-filter").fill("missing setting xyz");
    assert.equal(await page.locator(".pref-empty").isVisible(), true);
    await page.locator(".done").click();
    await page.locator(".settings-button").click();
    assert.equal(await page.inputValue("#pref-filter"), "");
    assert.equal(await page.locator(".pref-empty").isVisible(), false);
  } finally { await browser.close(); }
});
