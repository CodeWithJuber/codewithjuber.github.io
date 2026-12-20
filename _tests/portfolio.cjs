const assert = require("node:assert/strict");
const { test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");
const base = process.env.JUBEROS_URL || pathToFileURL(resolve(__dirname, "../index.html")).href;

function check(title, run, width = 1280) {
  test(title, async () => {
    const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch({channel:process.env.CHROME_CHANNEL});
    try {
      const page = await browser.newPage({viewport:{width,height:800}, reducedMotion:"reduce",hasTouch:width<600});
      const errors = [];
      page.setDefaultTimeout(4800);
      page.on("pageerror", error => errors.push(error.message));
      await run(page);
      assert.deepEqual(errors, []);
    } finally { await browser.close(); }
  });
}

check("Visitor role changes the launcher, Terminal navigates and the point grid recomputes", async page => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {value:{writeText: async url => { window.shared = url; }}});
    Object.defineProperty(navigator, "share", {value:async data => { window.shared = data.url; }});
  });
  await page.goto(base);
  await page.click('[data-role="developer"]');
  assert.equal(await page.locator(".phone-grid a").first().getAttribute("href"), "#terminal");
  await page.reload();
  await page.click('.phone-grid [href="#terminal"]');
  await page.fill("#term-command", "whoami");
  await page.keyboard.press("Enter");
  assert.match(await page.innerText(".term-output"), /Juber Shaikh/);
  await page.fill("#term-command", "open lab");
  await page.keyboard.press("Enter");
  await page.click(".visibility-toggle");
  await page.locator(".visibility-view:visible").waitFor();
  await page.locator(".visibility-controls input").evaluate(el => {el.value = "3"; el.dispatchEvent(new Event("input"));});
  assert.match(await page.innerText(".visibility-count"), /7 visible · 2 hidden/);
  await page.selectOption(".visibility-controls select", "3,3");
  assert.match(await page.innerText(".visibility-explain"), /hidden behind \(1,1\)/);
  await page.click(".share");
  const shared = await page.evaluate(() => window.shared);
  assert.equal(new URL(shared).searchParams.get("grid"), "3-3-3");
  await page.goto("about:blank");
  await page.goto(shared);
  assert.equal(await page.inputValue(".visibility-controls input"),"3");
  assert.equal(await page.inputValue(".visibility-controls select"),"3,3");
  await page.click(".phone-back");
  await page.locator(".lab-presets:visible").waitFor();
},390);

check("Personal folder names stay text, nested notes survive Trash, restore and reload", async page => {
  await page.goto(base + "#top");
  const confirm = () => page.click(".file-dialog button[type=submit]");
  await page.click(".desk-add");
  await page.fill(".file-dialog input", "<b>Archive</b>");
  await confirm();
  await page.click(".desk-icons .pin-folder");
  await page.waitForSelector(".files-crumbs");
  assert.equal(await page.locator(".files-crumbs b").count(), 0);
  await page.getByRole("button", {name:"Rename",exact:true}).click();
  await page.fill(".file-dialog input", "Notebook");
  await confirm();
  await page.locator(".files-crumbs").filter({hasText:"Notebook"}).waitFor();
  await page.locator(".files-personal-toolbar").getByText("New folder").click();
  await page.fill(".file-dialog input", "Experiments");
  await confirm();
  await page.locator(".files-folder").filter({hasText:"Experiments"}).click();
  await page.getByText("Add or edit notes").click();
  await page.fill('.files-note-form [name=title]', "Grid");
  await page.fill(".files-note-form textarea", "Observation");
  await page.locator(".files-note-form button[type=submit]").click();
  await page.locator(".desk-icons .pin-folder").press("Delete");
  await confirm();
  await page.locator(".bin-count").waitFor();
  await page.click('.desk-icons [href="#files/trash"]');
  await page.getByRole("button",{name:"Restore",exact:true}).click();
  await page.locator(".desk-icons .pin-folder").waitFor();
  await page.reload();
  await page.click(".desk-icons .pin-folder");
  await page.locator(".files-folder").filter({hasText:"Experiments"}).click();
  assert.match(await page.innerText(".folder-note"), /Observation/);
});

check("Wallpaper and icons persist and preferences reset leaves a safe default", async page => {
  await page.goto(base + "#top");
  await page.click(".settings-button");
  await page.selectOption("#icon-style","tinted");
  await page.selectOption("#wall-position","right");
  await page.locator('.backgrounds label').filter({hasText:"Dunes"}).click();
  assert.equal(await page.locator("#wall-position").isVisible(),false);
  await page.locator("#wall-blur").evaluate(el => {el.value=6;el.dispatchEvent(new Event("input"));});
  await page.reload();
  assert.equal(await page.getAttribute("body","data-paper"),"dunes");
  assert.equal(await page.inputValue("#wall-position"),"right");
  assert.equal(await page.getAttribute("body","data-icon-style"),"tinted");
  assert.match(await page.locator(".wallpaper").evaluate(el=>getComputedStyle(el).filter),/blur\(6px\)/);
  await page.click(".settings-button");
  await page.click(".pref-reset summary");
  await page.click("#reset-settings");
  assert.equal(await page.inputValue("#wall-blur"),"0");
  assert.equal(await page.getAttribute("body","data-icon-style"),"system");
});

check("Proof sources fail independently and public calendar filters by repository", async page => {
  let offline = false;
  let calendarOffline = false;
  await page.route("https://api.github.com/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path.includes("events") ? calendarOffline : offline) return route.fulfill({status:403, headers:{"Access-Control-Allow-Origin":"*"}});
    const json = path.includes("events") ? ["one","two"].map(name => ({
      repo:{name:"CodeWithJuber/"+name}, type:"PushEvent", created_at:"2026-02-03T03:10:45Z"
    })) : path.includes("actions") ? {workflow_runs:[{conclusion:"success",name:"Build"}]} :
      path.includes("search") ? {total_count:4} : [];
    return route.fulfill({headers:{"Access-Control-Allow-Origin":"*"},json});
  });
  await page.route("https://api.npmjs.org/**", route => route.abort());
  await page.goto(base + "#work/forgekit");
  await page.locator(".live-proof button:enabled").waitFor();
  assert.deepEqual(await page.locator(".proof-metrics strong").allTextContents(),["4","success · Build","Unavailable"]);
  await page.click(".proof-jump");
  assert.equal(await page.locator(".live-proof h3:focus").count(),1);
  offline = true;
  await page.evaluate(() => {
    const key = "juberos-forgekit-source-0";
    const saved = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify({...saved, url:saved.url + "-yesterday"}));
  });
  await page.reload();
  await page.locator(".live-proof button:enabled").waitFor();
  assert.deepEqual(await page.locator(".proof-metrics strong").allTextContents(),["Unavailable","success · Build","Unavailable"]);
  assert.equal(await page.locator(".proof-metrics span:last-child:visible").count(),1);
  assert.match(await page.innerText(".proof-status"), /unavailable/);
  await page.click(".showcase-run");
  assert.equal(await page.locator(".showcase-output").evaluate(el=>{
    const b=el.getBoundingClientRect(), s=el.closest("#work").getBoundingClientRect();
    return b.top<s.bottom && b.bottom>s.top;
  }),true);
  await page.click('.shortcuts a[href="#calendar"]');
  await page.selectOption("#calendar select","CodeWithJuber/two");
  assert.equal(await page.locator(".calendar-events a").count(),1);
  assert.equal(await page.locator(".calendar-events strong").innerText(),"two");
  calendarOffline = true;
  await page.reload();
  await page.locator(".calendar-status").filter({hasText:"Showing events saved"}).waitFor();
  assert.equal(await page.locator(".calendar-events a").count(),2);
  await page.goBack();
  await page.locator("#work.active").waitFor();
  assert.match(await page.title(),/ForgeKit/);
});

if (process.env.JUBEROS_URL) {
  test("Every built URL returns matching metadata before JavaScript starts", async () => {
    const windows = require("../routes.js");
    const titles = new Set();
    const sitemap = await (await fetch(base + "sitemap.xml")).text();
    for (const [key, [label, description]] of Object.entries(windows)) {
      const path = key === "top" ? "" : key + "/";
      const url = "https://jubershaikh.com/" + path;
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      const html = await response.text();
      assert.equal(html.match(/<h1\b/g)?.length, 1, path);
      const head = html.split("</head>")[0].replace(/\s+/g, " ").replaceAll("&amp;", "&");
      const title = key === "top" ? label : label + " | Juber Shaikh";
      titles.add(title);
      for (const tag of [
        '<title>' + title + '</title>', 'rel="canonical" href="' + url + '"',
        'property="og:url" content="' + url + '"', 'property="og:title" content="' + title + '"',
        'name="twitter:title" content="' + title + '"', 'name="description" content="' + description + '"',
        'property="og:description" content="' + description + '"', 'name="twitter:description" content="' + description + '"'
      ]) assert.ok(head.includes(tag), path + " missing " + tag);
      const personal = /^files\/(notes|trash|drawings|favorites|recent)$/.test(key);
      assert.equal(sitemap.includes("<loc>" + url + "</loc>"), !personal, key);
      assert.equal(head.includes('name="robots" content="noindex,follow"'), personal, key);
    }
    assert.equal(titles.size, Object.keys(windows).length);
  });

  check("A failed tool request can be retried and Terminal opens the ForgeKit evidence", async page => {
    await page.addInitScript(() => localStorage.setItem("juberos-auto-refresh","false"));
    await page.goto(base);
    const src = await page.getAttribute('meta[name="juberos-tools"]', "content");
    await page.route(new URL(src, base).href, route => route.abort(), {times:1});
    const terminal = page.locator('.shortcuts a[href="#terminal"]');
    await terminal.click();
    await page.locator(".notice").filter({hasText:"Open the app again"}).waitFor({state:"attached"});
    await terminal.click();
    await page.fill("#term-command", "verify forgekit");
    await page.keyboard.press("Enter");
    await page.click(".evidence-lens[open] .lens-live");
    await page.locator("#work.active").waitFor();
    assert.equal(page.url(), base + "work/forgekit/");
  });

  check("The selected Arabic form survives reload and the theme button names its next action", async page => {
    await page.goto(base + "work/mizan/atlas/?word=rahim");
    const selected = page.locator('.atlas-words [aria-pressed="true"]');
    assert.equal(await selected.getAttribute("data-word"), "rahim");
    await page.click('[data-word="rahma"]');
    await page.reload();
    assert.equal(await selected.getAttribute("data-word"), "rahma");
    assert.equal(await page.innerText("h1"), "Research Atlas");
    await page.goto(base);
    const theme = page.locator("button.theme");
    const before = await theme.getAttribute("aria-label");
    await theme.click();
    assert.equal(await theme.getAttribute("aria-label"), before.includes("dark") ? "Switch to light theme" : "Switch to dark theme");
  },390);

  check("Clean routes ship distinct metadata and still load games on a fresh navigation", async page => {
    await page.goto(base + "arcade/teams/");
    await page.locator('.game-stage[data-game="teams"] .relay').waitFor();
    assert.match(await page.title(), /Team Relay/);
    assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), "https://jubershaikh.com/arcade/teams/");
    await page.click('.shortcuts a[href="#writing"]');
    await page.locator("#writing.active").waitFor();
    assert.equal(page.url(), base + "writing/");
    await page.reload();
    assert.match(await page.title(), /Writing/);
  });
}

check("Wallpaper menu, cat tour and shortcut hint point to working windows", async page => {
  await page.addInitScript(() => localStorage.setItem("juberos-auto-refresh","false"));
  await page.goto(base + "#top");
  await page.locator(".tour-hint").click();
  await page.locator(".quick-actions[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".pet").click();
  await page.click(".tour-next");
  await page.locator("#work.active .live-proof").waitFor();
  await page.click(".tour-next");
  await page.locator(".visibility-view:visible").waitFor();
  await page.click(".tour-exit");
  await page.mouse.click(1190,650,{button:"right"});
  await page.getByText("Change wallpaper",{exact:true}).click();
  await page.locator(".prefs[open]").waitFor();
  assert.equal(await page.inputValue("#pref-jump"),"wallpaper");
});
