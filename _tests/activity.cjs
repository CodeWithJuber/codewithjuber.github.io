const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");
const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

test("Project data, custom demos and recent activity", async () => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    let calls = 0;
    const repo = (name, language, stars, pushed) => ({
      name,
      language,
      stargazers_count: stars,
      private: false,
      owner: { login: "CodeWithJuber" },
      pushed_at: pushed,
    });
    await page.route("https://api.github.com/users/CodeWithJuber/repos**", (route) => {
      calls++;
      if (calls > 1) return route.abort();
      return route.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: [
          repo("forgekit", "JavaScript", 5, "2026-08-05T00:00:00Z"),
          repo("mizan", "Python", 2, "2026-09-01T00:00:00Z"),
          { ...repo("hidden", "Go", 30, "2026-09-02T00:00:00Z"), private: true },
          repo("../bad", "Rust", 50, "2026-09-03T00:00:00Z"),
        ],
      });
    });
    await page.goto(base + "#top");
    assert.equal(calls, 0);
    await page.click('.shortcuts a[href="#work"]');
    await page.click(".repo-link");
    const rows = page.locator(".repo-list a");
    await rows.first().waitFor();
    assert.equal(await rows.count(), 2);
    assert.match(await rows.first().innerText(), /mizan/);
    await page.selectOption(".repo-tools select", "stars");
    assert.match(await rows.first().innerText(), /forgekit/);
    await page.fill(".repo-tools input", "python");
    assert.equal(await rows.count(), 1);
    await page.reload();
    await rows.first().waitFor();
    assert.equal(calls, 1);
    await page.click(".repo-refresh");
    await page.locator(".repo-status").filter({ hasText: "unavailable" }).waitFor();
    assert.equal(await rows.count(), 2);
    await page.click(".repo-browser .showcase-back");
    await page.click("#forgekit .showcase-try");
    await page.fill(".custom-value", "app: api\napi: db\ndb: api");
    await page.selectOption(".showcase-select", "db");
    await page.click(".showcase-run");
    assert.match(await page.innerText(".showcase-output"), /2 dependent files/);
    await page.click('.shortcuts a[href="#top"]');
    await page.waitForSelector(".last-opened");
    assert.equal(await page.getAttribute(".last-opened", "href"), "#work/forgekit");
    await page.click(".last-opened");
    assert.equal(await page.inputValue(".showcase-select"), "db");
    await page.goto(base + "#work/mizan");
    await page.selectOption(".custom-policy", "ask");
    await page.click(".showcase-run");
    await page.click('[data-decision="approve"]');
    assert.match(await page.innerText(".showcase-output"), /Approved/);
    await page.goto(base + "#work/mizan-mind");
    await page.fill(".custom-value", "2.5 × 9");
    await page.click(".showcase-run");
    assert.match(await page.innerText(".showcase-output"), /22.5/);
    await page.goto(base + "#work/burhankit");
    await page.fill(".showcase-before", "280");
    await page.fill(".showcase-after", "210");
    await page.click(".showcase-run");
    assert.match(await page.innerText(".showcase-output"), /25.0% shorter/);
    await page.goto(base + "#lab");
    await page.click('[data-kind="rose"]');
    await page.click(".lab-keep");
    await page.click(".lab-note a");
    await page.locator('.files-row[href^="#lab/rose/"]').waitFor();
    await page.goto(base + "#files/recent");
    await page.locator('.files-row[href="#work/burhankit"]').waitFor();
    await page.click(".settings-button");
    await page.click(".clear-recent");
    assert.equal(await page.locator(".files-entry").count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
