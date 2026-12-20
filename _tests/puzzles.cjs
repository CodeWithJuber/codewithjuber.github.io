const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

test("Number Merge generates solvable, distinct rounds and a fresh replay", async () => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#arcade/merge");
    await page.locator(".numbers button").first().waitFor();
    const games = [];
    for (let game = 0; game < 2; game++) {
      const boards = new Set();
      for (let round = 0; round < 6; round++) {
        const values = (await page.locator(".numbers button").allTextContents()).map(Number);
        const target = Number((await page.locator(".target").innerText()).replace("Target ", ""));
        assert.equal(values.length, 4);
        assert.ok(values.every((value) => value >= 1 && value <= 9));
        assert.ok(target >= 12 && target <= 99);
        const key = values.toSorted((a, b) => a - b).join(",") + "/" + target;
        assert.ok(!boards.has(key));
        boards.add(key);
        for (let move = 0; move < 3; move++) {
          await page.locator(".hint").click();
          const text = await page.locator(".message").innerText();
          const match = /^Try (\d+) ([+−×÷]) (\d+)\.$/.exec(text);
          assert.ok(match, text);
          const tiles = page.locator(".numbers button");
          const contents = await tiles.allTextContents();
          const first = contents.indexOf(match[1]);
          const second = contents.findIndex((value, index) => value === match[3] && index !== first);
          assert.ok(first >= 0 && second >= 0);
          await tiles.nth(first).click();
          await page.locator(".operators button").filter({ hasText: match[2] }).click();
          await tiles.nth(second).click();
        }
        assert.equal(await page.locator(".numbers button").innerText(), String(target));
        await page.locator(".next").click();
      }
      games.push(boards);
    }
    assert.ok([...games[0]].some((board) => !games[1].has(board)));
  } finally {
    await browser.close();
  }
});

test("Every Signal Switch board has a single solution, including replays", async () => {
  const browser = process.env.WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.CHROME_CHANNEL });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    await page.goto(base + "#arcade/focus");
    const tiles = page.locator(".signal-tile");
    for (let game = 0; game < 2; game++) {
      if (game) await page.click(".signal-switch .replay");
      for (let i = 0; i < 8; i++) {
        const prompt = await page.innerText(".signal-switch h4");
        const labels = await tiles.evaluateAll((items) => items.map((el) => el.getAttribute("aria-label")));
        assert.equal(new Set(labels).size, 4);
        const matches = labels.filter((label) => {
          const [color, shape] = label.split(" ");
          if (prompt.includes("different"))
            return labels.filter((other) => other.endsWith(shape)).length === 1;
          if (prompt.includes("only")) return prompt.includes(color);
          return prompt.includes(label);
        });
        assert.equal(matches.length, 1);
        await tiles.nth(labels.indexOf(matches[0])).click();
        await page.click(".signal-switch .next");
      }
      assert.match(await page.innerText(".signal-result"), /800 \/ 800/);
    }
  } finally {
    await browser.close();
  }
});
