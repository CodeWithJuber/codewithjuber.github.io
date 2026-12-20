const panel = document.querySelector(".window");
const content = document.querySelector(".content");
content.querySelector(".route-intro")?.remove();
const bar = document.querySelector(".titlebar");
const mode = document.querySelector(".mode");
const expand = document.querySelector(".expand");
const viewToggle = bar.querySelector(".view-toggle");
const closeWindow = document.querySelector(".close");
const pet = document.querySelector(".pet");
const clock = document.querySelector("#clock");
const menubar = document.querySelector(".menubar");
const nav = document.querySelector(".shortcuts");
const minimize = document.querySelector(".minimize");
const theme = document.querySelector(".theme");
const share = document.querySelector(".share");
const notice = document.querySelector(".notice");
const screens = new Map([...content.children].map((section) => [section.id, section]));
const homeLink = nav.querySelector('a[href="#top"]');
const wide = window.matchMedia("(min-width: 851px)");
const systemMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motion = new EventTarget();
motion.matches = systemMotion.matches;

function defaultFullPage() {
  const view = document.querySelector("#app-view").value;
  return view === "auto" ? onPhone() : view === "full";
}

function resetPosition() {
  panel.style.removeProperty("--x");
  panel.style.removeProperty("--y");
}

function setExpanded(expanded) {
  panel.classList.toggle("expanded", expanded);
  const action = expanded ? "Restore" : "Maximize";
  expand.setAttribute("aria-label", action + " window");
  expand.title = action;
}

function isDesktop() {
  return document.body.classList.contains("desktop");
}

// Resize the existing app in place. Routing would reset scroll and can re-open a demo.
function isFullPage() {
  return document.body.classList.contains("full-page");
}
function setFullPage(full) {
  document.body.classList.toggle("full-page", full);
  const action = full ? "Pop-up" : "Full page";
  viewToggle.querySelector("span").textContent = action;
  viewToggle.setAttribute("aria-label", action);
  viewToggle.title = action + " (Alt + Enter)";
}
let viewAnimation;
function switchView() {
  const start = !motion.matches && panel.animate && panel.getBoundingClientRect();
  viewAnimation?.cancel();
  setExpanded(false);
  setFullPage(!isFullPage());
  if (start) {
    const end = panel.getBoundingClientRect();
    const dx = start.left - end.left + (start.width - end.width) / 2;
    const dy = start.top - end.top + (start.height - end.height) / 2;
    const scale = Math.max(.78, Math.min(1.25, start.width / end.width));
    viewAnimation = panel.animate([
      { translate: dx + "px " + dy + "px", scale, opacity: .72 },
      { translate: "0 0", scale: 1, opacity: 1 },
    ], { duration: 230, easing: "cubic-bezier(.23,1,.32,1)" });
  }
  // The action games listen for Space on the canvas, never on a toolbar button.
  if (content.querySelector(".arcade.active .game-room:not([hidden]) .pause:enabled")) {
    stage.querySelector(".game-canvas")?.focus({ preventScroll: true });
  }
}
viewToggle.addEventListener("click", switchView);
document.body.addEventListener("click", (event) => {
  if (event.target === document.body && isDesktop() && onPhone() && !isFullPage()) {
    location.hash = "top";
  }
});

// Reading view has one document title. A standalone window owns its visible title.
function headingLevel(node, level) {
  if (!node || node.localName === level) return node;
  const next = document.createElement(level);
  for (const {name, value} of node.attributes) next.setAttribute(name, value);
  next.append(...node.childNodes);
  node.replaceWith(next);
  return next;
}
const toolRoutes = new Set(["work", "lab", "terminal", "calendar"]);
let loadingTools = false;
function loadTools(focus) {
  if (loadingTools) return;
  loadingTools = true;
  const loader = document.createElement("script");
  loader.src = document.querySelector('meta[name="juberos-tools"]').content;
  const progress = window.setTimeout(() => notify("Opening tools…"), 250);
  const finish = () => {
    window.clearTimeout(progress);
    panel.removeAttribute("aria-busy");
    loadingTools = false;
    const current = window.appHash().slice(1).split("/")[0];
    if (isDesktop() && !toolRoutes.has(current)) return;
    if (window.openShowcase) showScreen(focus);
    else {
      loader.remove();
      history.replaceState(null, "", window.shareWindow("top"));
      setView(true, false);
      notify("Couldn’t load the tools. Open the app again to retry.");
    }
  };
  loader.onload = loader.onerror = finish;
  panel.setAttribute("aria-busy", "true");
  document.head.append(loader);
}
function showScreen(focus = true) {
  const [key, ...parameters] = window.appHash().slice(1).split("/");
  if (!window.openShowcase && (!isDesktop() || toolRoutes.has(key))) {
    return loadTools(focus);
  }
  headingLevel(content.querySelector("h1"), "h2");
  if (!isDesktop() && key === "work" && parameters.length) return setView(true, focus);
  panel.getAnimations().filter((animation) => animation.id === "minimizing").forEach((animation) => animation.cancel());
  const app = ["lab", "arcade", "files", "calendar", "terminal"].includes(key);
  const screen = app && !isDesktop() ? screens.get("work") : screens.get(key) || screens.get("top");
  const restoring = panel.hidden && screen.classList.contains("active") && !!nav.querySelector(".parked");
  nav.querySelector(".parked")?.classList.remove("parked");
  notice.textContent = "";
  const link = nav.querySelector('a[href="#' + screen.id + '"]');
  const closed = key === "desktop" && isDesktop() && !onPhone();
  const from = content.querySelector(".active")?.id;
  const route = screen.id;
  document.body.classList.toggle("at-home", route === "top");
  if (route === "top") setFullPage(isDesktop() && onPhone());
  else if (isDesktop() && (from !== route || panel.hidden) && !restoring) setFullPage(defaultFullPage());
  if (from !== route && onPhone()) panel.scrollTop = 0;
  if (isDesktop()) phone.sync(route, parameters, from, focus);
  if (!isDesktop() || key === "work") {
    window.openShowcase(screens.get("work"), parameters);
    activity.projects(key === "work" ? parameters[0] : "");
  }
  window.renderProof?.({route, parameters, readPref, savePref});
  window.renderAtlas?.({route, parameters});
  window.updateWindowMeta(closed ? "desktop" : [route, ...parameters].join("/"));
  lastAddress = location.href;
  panel.hidden = closed;
  nav.querySelector("[aria-current]")?.removeAttribute("aria-current");
  if (closed || !isDesktop()) leaveGame();
  else if (key !== "arcade" && currentGame) suspendGame();
  if (closed) {
    resetPosition();
    setExpanded(false);
    homeLink.focus();
    return;
  }

  for (const section of screens.values()) {
    section.classList.toggle("active", section === screen);
  }
  if (isDesktop()) {
    if (key === "terminal") window.setupTerminal(screen);
    if (key === "lab") {
      if (!mathLab) {
        mathLab = window.setupMathLab(screen, motion);
        visibilityGrid = window.setupVisibility(screen);
        souvenir = window.setupSouvenir(screen, {motion, notify, readPref, savePref});
        const saved = readPref("lab-draft") || readPref("lab-design");
        if (saved && !parameters.length) mathLab.restore(saved.split("/").slice(1));
        screen.addEventListener("change", () => savePref("lab-draft", mathLab.link()));
        screen.addEventListener("click", (event) => {
          if (event.target.closest("[data-kind], .lab-random")) savePref("lab-draft", mathLab.link());
        });
      }
      if (!restoring && parameters[0] === "visibility") visibilityGrid.restore(new URLSearchParams(location.search).get("grid"));
      else if (parameters.length && !restoring) mathLab.restore(parameters);
      screen.classList.toggle("show-visibility", parameters[0] === "visibility");
      souvenir.show(parameters[0] === "souvenir");
    }
    if (key === "arcade") openGame(parameters[0]);
    if (key === "files" && !restoring) window.openFiles(screen, parameters, readPref("drawings"));
    link?.setAttribute("aria-current", "page");
    const detailTitle = screen.querySelector(".atlas-open .atlas-title, .show-souvenir .souvenir-title") ||
      screen.querySelector(".showcase-browser:not([hidden]) h2, .repo-browser:not([hidden]) h2, .game-room:not([hidden]) h2, .files-crumbs [aria-current], .show-visibility .visibility-view h2");
    const title = detailTitle?.textContent || link?.textContent.trim() || screen.querySelector("h2")?.textContent;
    const heading = detailTitle?.matches("h2") ? detailTitle : screen.querySelector("h2");
    headingLevel(heading, "h1");
    bar.querySelector(".window-title").textContent = screen.id === "top" ? "Welcome" : title;
    const icon = screen.id === "writing" ? "pixel notebook" : "pixel trophy";
    bar.querySelector(".caption .pixel").className = link?.querySelector(".pixel")?.className || icon;
    if (!restoring) {
      screen.scrollTop = 0;
      resetPosition();
      const detail = detailTitle && parameters.every(p => /^[a-z0-9-]+$/.test(p)) && parameters.length ? "/" + parameters.join("/") : "";
      if (route !== "files" || detail) activity.remember("#" + route + detail, title);
    }
  } else if (focus && screen.id === "top") {
    window.scrollTo(0, 0);
  } else if (focus) {
    screen.scrollIntoView();
  }
  if (!isDesktop()) headingLevel(document.querySelector("#hero-title"), "h1");
  document.dispatchEvent(new Event("juberroutechange"));
  if (focus) screen.focus({ preventScroll: true });
  if (route === "terminal" && !onPhone() && !document.querySelector("dialog[open]")) screen.querySelector("input")?.focus({preventScroll:true});
}

function setView(desktop, focus = true) {
  document.body.classList.toggle("desktop", desktop);
  mode.querySelector("span").textContent = desktop ? "Reading view" : "Desktop view";
  if (desktop) window.scrollTo(0, 0);
  setExpanded(false);
  setFullPage(desktop && defaultFullPage());
  showScreen(focus);
}


mode.addEventListener("click", () => {
  if (isDesktop() && (window.appHash().startsWith("#work/") || ["#lab", "#arcade", "#files", "#calendar", "#terminal"].includes(window.appHash().split("/")[0]))) {
    history.replaceState(null, "", "#work");
  } else if (!isDesktop()) {
    const current = screens.get(window.appHash().slice(1));
    const bounds = current?.getBoundingClientRect();
    const reading = bounds && bounds.top < innerHeight && bounds.bottom > menubar.offsetHeight
      ? current
      : [...screens.values()].find((s) => s.getBoundingClientRect().bottom > innerHeight * 0.25);
    if (reading) history.replaceState(null, "", "#" + reading.id);
  }
  setView(!isDesktop());
});

let lastAddress;
function followAddress() {
  if (lastAddress !== location.href) showScreen();
}
window.addEventListener("hashchange", followAddress);
window.addEventListener("popstate", followAddress);
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.classList.contains("parked") && isDesktop()) {
    event.preventDefault();
    showScreen();
  } else if (link.hash === "#main" && isDesktop()) {
    event.preventDefault();
    if (panel.hidden && nav.querySelector(".parked")) showScreen();
    else if (panel.hidden) location.hash = "top";
    else content.querySelector(".active")?.focus();
  } else if (link.hash === window.appHash() && screens.has(link.hash.slice(1).split("/")[0])) {
    event.preventDefault();
    showScreen();
  } else if (!event.defaultPrevented && link.hash && !link.target && isDesktop()) {
    event.preventDefault();
    location.hash = link.hash;
  }
});

let noticeTimer;
function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, Number(document.querySelector("#message-time").value) || 2600);
}

function setNight(night) {
  document.body.classList.toggle("night", night);
  theme.setAttribute("aria-pressed", String(night));
  theme.title = night ? "Switch to light theme" : "Switch to dark theme";
  theme.setAttribute("aria-label", theme.title);
  document.querySelector('meta[name="theme-color"]').content = night ? "#1c192b" : "#fffaf6";
}
const useShareSheet = typeof navigator.share === "function" && /^(ios|android)$/.test(platform());
share.hidden = !useShareSheet && !navigator.clipboard?.writeText;
if (useShareSheet) {
  share.classList.add("native-share");
  share.title = "Share this page";
  share.setAttribute("aria-label", share.title);
}
share.addEventListener("click", async () => {
  try {
    const lab = content.querySelector("#lab.active");
    const name = window.appHash().slice(1) || "top";
    const curve = lab && mathLab && !["lab/visibility", "lab/souvenir"].includes(name);
    const url = window.shareWindow(name, curve ? mathLab.link() : "");
    if (lab && name === "lab/visibility" && visibilityGrid) url.searchParams.set("grid", visibilityGrid.link());
    if (useShareSheet) {
      const title = currentGame && !room.hidden && screens.get("arcade").classList.contains("active") ? room.querySelector("#current-title").textContent : bar.querySelector(".window-title").textContent;
      await navigator.share({ title: title + " · JuberOS", url: url.href });
      return;
    }
    await navigator.clipboard.writeText(url.href);
    notify(curve ? "Curve link copied" : "Link copied");
  } catch (error) {
    if (error.name !== "AbortError") notify("Copy the link from your address bar");
  }
});

minimize.addEventListener("click", async () => {
  suspendGame();
  const shortcut = nav.querySelector("[aria-current]") || nav.querySelector('a[href="#journey"]');
  if (!motion.matches && panel.animate && shortcut.getClientRects().length) {
    const start = panel.getBoundingClientRect();
    const end = shortcut.getBoundingClientRect();
    const dx = end.left + end.width / 2 - start.left - start.width / 2;
    const dy = end.top + end.height / 2 - start.top - start.height / 2;
    try {
      await panel.animate([
        { translate: "0 0", scale: 1, opacity: 1 },
        { translate: dx + "px " + dy + "px", scale: 0.08, opacity: 0 }
      ], { id: "minimizing", duration: 260, easing: "cubic-bezier(.5,0,.3,1)" }).finished;
    } catch { return; }
  }
  panel.hidden = true;
  shortcut.classList.add("parked");
  shortcut.focus();
  notify("Minimized to " + shortcut.textContent.trim());
});

bar.addEventListener("dblclick", (event) => {
  if (onPhone() || !wide.matches || event.target.closest("button, a")) return;
  const action = document.querySelector("#title-action").value;
  if (action === "none") return;
  if (isFullPage()) switchView();
  else if (action === "minimize") minimize.click();
  else setExpanded(!panel.classList.contains("expanded"));
});

expand.addEventListener("click", () => setExpanded(!panel.classList.contains("expanded")));
closeWindow.addEventListener("click", () => {
  const backToGames = document.body.dataset.os === "android" && !room.hidden && screens.get("arcade").classList.contains("active");
  location.hash = backToGames ? "arcade" : "desktop";
});
document.addEventListener("keydown", (event) => {
  const shortcut = event.altKey && event.key === "Enter";
  if ((!shortcut && event.key !== "Escape") || event.repeat || event.defaultPrevented) return;
  if (!isDesktop() || panel.hidden || document.querySelector("dialog[open]")) return;
  if (shortcut) {
    if (event.target.closest("input, textarea, select, [contenteditable]") || !viewToggle.getClientRects().length) return;
    event.preventDefault();
    switchView();
    return;
  }
  if (isFullPage() !== onPhone()) switchView();
  else if (onPhone()) phone.back();
  else if (panel.classList.contains("expanded")) setExpanded(false);
  else if (/^#(arcade|files|work|lab)\//.test(window.appHash())) location.hash = window.appHash().split("/")[0];
  else location.hash = "desktop";
});

// Keep the entire title bar reachable after dragging or resizing.
let drag;
bar.addEventListener("pointerdown", (event) => {
  if (!document.querySelector("#drag-windows").checked || onPhone() || isFullPage() || !wide.matches || panel.classList.contains("expanded") || event.button !== 0 || event.target.closest("button, a")) return;
  const bounds = panel.getBoundingClientRect();
  drag = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  bar.setPointerCapture(event.pointerId);
});
bar.addEventListener("pointermove", (event) => {
  if (!drag || !bar.hasPointerCapture(event.pointerId)) return;
  const margin = 10;
  const dock = nav.getBoundingClientRect();
  const vertical = dock.height > dock.width;
  const left = Math.max(vertical ? dock.right + margin : margin, Math.min(event.clientX - drag.x, innerWidth - panel.offsetWidth - margin));
  const header = menubar.getBoundingClientRect();
  const upperEdge = header.top > 0 ? 0 : header.height;
  const top = Math.max(upperEdge + pet.offsetHeight + margin, Math.min(event.clientY - drag.y, (vertical ? innerHeight : dock.top) - panel.offsetHeight - margin));
  panel.style.setProperty("--x", left - panel.offsetLeft + "px");
  panel.style.setProperty("--y", top - panel.offsetTop + "px");
});
bar.addEventListener("lostpointercapture", () => { drag = null; });
window.addEventListener("resize", resetPosition);

let nap;
pet.addEventListener("click", () => {
  clearTimeout(nap);
  pet.classList.add("awake");
  pet.setAttribute("aria-label", "Pet the happy cat");
  nap = setTimeout(() => {
    pet.classList.remove("awake");
    pet.setAttribute("aria-label", "Pet the sleeping cat");
  }, 2200);
});

const computer = document.querySelector(".computer-button");
const frames = document.querySelector(".frames");

if (computer && frames) {
  const context = frames.getContext("2d");
  const poses = new Image();
  let playing = false;
  let animationFrame;

  const stop = () => {
    cancelAnimationFrame(animationFrame);
    frames.hidden = true;
    playing = false;
  };

  const syncMotion = () => {
    stop();
    computer.hidden = !context || motion.matches;
  };

  // The 4 × 4 sheet contains 15 camera angles followed by a wink.
  const draw = (pose) => {
    const { width, height } = frames;
    const x = (pose % 4) * width;
    const y = Math.floor(pose / 4) * height;
    context.clearRect(0, 0, width, height);
    context.drawImage(poses, x, y, width, height, 0, 0, width, height);
  };

  const greet = async () => {
    if (playing || computer.hidden) return;
    playing = true;
    try {
      if (!poses.src) poses.src = "./assets/images/turn.webp";
      await poses.decode();
      if (computer.hidden || !playing) return;
      const start = performance.now();
      const animate = (now) => {
        const elapsed = Math.max(0, now - start);
        if (elapsed >= 1150) {
          stop();
          return;
        }
        const turn = Math.min(elapsed, 1150 - elapsed, 415) / 415;
        const angle = Math.round(14 * Math.sin(turn * Math.PI / 2));
        const winking = elapsed > 475 && elapsed < 680;
        draw(winking ? 15 : angle);
        animationFrame = requestAnimationFrame(animate);
      };
      draw(0);
      frames.hidden = false;
      animationFrame = requestAnimationFrame(animate);
    } catch {
      stop();
      poses.removeAttribute("src");
    }
  };

  computer.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") greet();
  });
  computer.addEventListener("click", greet);
  motion.addEventListener("change", syncMotion);
  syncMotion();
}

let mathLab;
let visibilityGrid;
let souvenir;

// Preferences are local to this browser, including when it is offline.
const sessionPrefs = new Map();
function readPref(key) {
  if (sessionPrefs.has(key)) return sessionPrefs.get(key);
  try { return localStorage.getItem("juberos-" + key); } catch { return null; }
}
function savePref(key, value) {
  sessionPrefs.set(key, String(value));
  try {
    localStorage.setItem("juberos-" + key, value);
    return true;
  } catch {
    const status = document.querySelector(".pref-status");
    if (status) status.textContent = "Changes apply only in this tab. Browser storage is unavailable.";
    return false;
  }
}

function platform() {
  const ua = navigator.userAgent;
  const os = navigator.userAgentData?.platform || navigator.platform || ua;
  if (/android/i.test(ua) || /android/i.test(os)) return "android";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Linux|CrOS/i.test(ua)) return "linux";
  if (/Mac/i.test(os) && navigator.maxTouchPoints > 1) return "ios";
  if (/Macintosh/i.test(ua)) return "mac";
  if (/Win/i.test(os)) return "windows";
  if (/Linux|CrOS/i.test(os)) return "linux";
  return "mac";
}

const layout = document.querySelector("#layout");
const appearance = document.querySelector("#appearance");
const effects = document.querySelector("#effects");
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const device = platform();
const layouts = { mac: "macOS", windows: "Windows", linux: "Linux", ios: "iOS", android: "Android" };
layout.options[0].textContent = "Automatic · " + layouts[device];
layout.value = readPref("layout") || "auto";
appearance.value = readPref("appearance") || (readPref("night") === "true" ? "night" : "auto");
if (!layout.value) layout.value = "auto";
if (!appearance.value) appearance.value = "auto";
const compactScreen = matchMedia("(max-width: 640px)");
function onPhone() {
  return document.body.classList.contains("handheld");
}
function applyLayout() {
  const automatic = compactScreen.matches && !["ios", "android"].includes(device)
    ? (device === "mac" ? "ios" : "android") : device;
  const os = Object.hasOwn(layouts, layout.value) ? layout.value : automatic;
  const changed = document.body.dataset.os !== os;
  document.body.dataset.os = os;
  document.querySelector(".search-button kbd").textContent = ["mac", "ios"].includes(os) ? "⌘ K" : "Ctrl K";
  document.body.classList.toggle("handheld", os === "ios" || os === "android");
  layout.options[0].textContent = "Automatic · " + layouts[automatic];
  closeWindow.title = document.body.dataset.os === "android" ? "Back" : "Close window";
  closeWindow.setAttribute("aria-label", closeWindow.title);
  resetPosition();
  if (isDesktop() && changed) {
    setExpanded(false);
    const route = content.querySelector(".active")?.id || "top";
    if (!panel.hidden) setFullPage(route === "top" ? onPhone() : defaultFullPage());
    phone.sync(route, window.appHash().split("/").slice(1));
  }
}
function applyTheme() {
  setNight(appearance.value === "auto" ? systemDark.matches : appearance.value === "night");
}
layout.addEventListener("change", () => {
  savePref("layout", layout.value);
  applyLayout();
  if (onPhone() && panel.hidden) showScreen(false);
});
compactScreen.addEventListener("change", () => {
  const previous = onPhone();
  applyLayout();
  if (previous !== onPhone() && isDesktop()) showScreen(false);
});
appearance.addEventListener("change", () => {
  savePref("appearance", appearance.value);
  applyTheme();
});
theme.hidden = false;
theme.addEventListener("click", () => {
  appearance.value = document.body.classList.contains("night") ? "sunset" : "night";
  savePref("appearance", appearance.value);
  applyTheme();
});
systemDark.addEventListener("change", applyTheme);
applyLayout();
applyTheme();

const soundButton = document.querySelector(".sound-button");
const sound = window.setupSounds({
  effects, volume: document.querySelector("#volume"), toggle: soundButton, readPref, savePref, notify
});
soundButton.hidden = false;

const hub = document.querySelector(".arcade-hub");
const room = document.querySelector(".game-room");
const stage = document.querySelector(".game-stage");
const games = new Map([...hub.querySelectorAll(".game-list a")].map((card) => [card.hash.split("/")[1], card]));
for (const card of games.values()) card.dataset.description = card.querySelector("small").textContent;
const restart = room.querySelector(".restart-game");
const awards = document.querySelector(".awards");
const starCount = hub.querySelector(".star-count");
const starTarget = room.querySelector(".star-target");
let currentGame;
const player = window.setupPlayers({
  games, readPref, savePref, gameId: () => currentGame?.id,
  changePlayer() {
    leaveGame();
    showScores();
    notify(player.name() ? "Playing as " + player.name() : "Playing as guest");
  }
});
function suspendGame() {
  stage.dispatchEvent(new Event("suspend"));
}
function leaveGame() {
  if (!currentGame) return;
  games.get(currentGame.id)?.classList.remove("resumable");
  currentGame.cancel.abort();
  currentGame = null;
  stage.replaceChildren();
  stage.classList.remove("won");
}
function showScores() {
  let stars = 0;
  const list = awards.querySelector("ul");
  list.replaceChildren();
  for (const [id, card] of games) {
    const best = Number(readPref(player.scoreKey(id))) || 0;
    const label = card.querySelector("small");
    const goal = Number(card.dataset.goal);
    const earned = best >= goal;
    if (earned) stars++;
    card.classList.toggle("earned", earned);
    label.textContent = best > 0 ? "Best " + best : card.dataset.description;
    const item = document.createElement("li");
    const shortcut = document.createElement("a");
    shortcut.href = card.hash;
    shortcut.classList.toggle("earned", earned);
    const score = document.createElement("span");
    score.textContent = best + " / " + goal;
    const star = document.createElement("span");
    star.className = "star";
    star.setAttribute("role", "img");
    star.setAttribute("aria-label", earned ? "Earned" : "Locked");
    shortcut.append(star, card.querySelector("span").textContent, score);
    item.append(shortcut);
    list.append(item);
  }
  starCount.textContent = stars + "/" + games.size;
  starCount.parentElement.setAttribute("aria-label", "Arcade goals, " + stars + " of " + games.size + " stars earned");
  pet.classList.toggle("crowned", stars === games.size);
  return stars;
}
showScores();
async function openGame(id) {
  const card = games.get(id);
  hub.hidden = !!card;
  room.hidden = !card;
  screens.get("arcade").setAttribute("aria-labelledby", card ? "current-title" : "game-title");
  if (!card) {
    if (id) leaveGame();
    suspendGame();
    if (currentGame) games.get(currentGame.id)?.classList.add("resumable");
    return;
  }
  if (currentGame && currentGame.id === id) return;
  leaveGame();
  restart.hidden = true;

  const cancel = new AbortController();
  const { signal } = cancel;
  currentGame = { id, cancel };
  room.querySelector("#current-title").textContent = card.querySelector("span").textContent;
  phone.game(id);
  stage.dataset.game = id;
  stage.textContent = "Loading game…";
  const [scoreLabel, bestLabel] = room.querySelectorAll(".game-stats b");
  const bestKey = player.scoreKey(id);
  let best = Number(readPref(bestKey)) || 0;
  const goal = Number(card.dataset.goal);
  function updateGoal() {
    const button = starTarget.parentElement;
    button.classList.toggle("earned", best >= goal);
    starTarget.textContent = goal;
    button.title = best >= goal ? "Star earned" : "Score " + goal + " to earn a star";
    button.setAttribute("aria-label", button.title + ". Show all goals");
  }
  updateGoal();
  let previous = 0;
  scoreLabel.textContent = "0";
  bestLabel.textContent = best;
  let lastSound = 0;
  function record(score) {
    if (signal.aborted || !Number.isFinite(score)) return;
    scoreLabel.textContent = score;
    if (score > best) {
      const unlocked = best < goal && score >= goal;
      best = score;
      bestLabel.textContent = best;
      savePref(bestKey, best);
      card.querySelector("small").textContent = "Best " + best;
      if (unlocked) {
        updateGoal();
        const stars = showScores();
        notify(stars === games.size ? "Nine stars! Your cat has a crown." : "Star earned! " + stars + " of " + games.size);
        pet.click();
        sound("win", "game");
      }
    }
    if (score > previous && performance.now() - lastSound > 250 && (id !== "pulse" || score - previous > 10)) {
      lastSound = performance.now();
      sound("collect", "game");
    }
    previous = score;
  }

  try {
    const game = await window.JuberGames.load(id);
    if (signal.aborted) return;
    stage.replaceChildren();
    game.mount(stage, { signal, record, sound: cue => sound(cue, "game"), motion, playerName: player.name() });
    restart.hidden = id === "memory";
    restart.lastChild.textContent = ["lights", "merge"].includes(id) ? "New game" : "Restart";
  } catch {
    if (signal.aborted) return;
    leaveGame();
    stage.textContent = "The game couldn’t load. Check your connection and try again.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "game-key";
    retry.textContent = "Retry";
    retry.addEventListener("click", () => openGame(id));
    stage.append(retry);
  }
}
restart.addEventListener("click", () => {
  if (!currentGame) return;
  const { id } = currentGame;
  leaveGame();
  openGame(id);
  screens.get("arcade").scrollTop = 0;
  screens.get("arcade").focus({ preventScroll: true });
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, a, summary");
  if (!button || button.matches(".sound-button, .app-sound, #sound-preview, .jump, .switch") || !event.isTrusted) return;
  const play = cue => sound(cue, button.closest(".game-room") ? "game" : "ui");
  if (button.matches(".pause, .minimize")) play("pause");
  else if (button.matches(".close, .phone-back, .home-gesture, .back-games")) play("close");
  else if (button.matches(".pairs-tile, .circuit-cell")) play("flip");
  else if (button.matches("a[href^='#'], .showcase-try, .settings-button, .app-settings, .start, .play")) play("open");
  else play("tap");
});
hub.querySelector(".surprise").addEventListener("click", () => {
  const ids = [...games.keys()].filter((id) => !games.get(id).hidden);
  location.hash = "arcade/" + ids[Math.floor(Math.random() * ids.length)];
});

// Keyboard launcher. Reuse the site's real links so downloads and deep links stay consistent.
const search = document.querySelector(".search-panel");
const searchButton = document.querySelector(".search-button");
const prefs = document.querySelector(".prefs");
const settingsButton = document.querySelector(".settings-button");
const install = prefs.querySelector(".install");
const installHelp = prefs.querySelector(".install-help");
const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (device === "ios" && !standalone) installHelp.hidden = false;
let installPrompt;
window.addEventListener("beforeinstallprompt", (event) => {
  if (standalone || typeof prefs.showModal !== "function") return;
  event.preventDefault();
  installPrompt = event;
  install.hidden = false;
});
install.addEventListener("click", async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  install.hidden = true;
  try {
    await prompt.prompt();
  } catch {
    installHelp.textContent = "Open your browser menu to install JuberOS.";
    installHelp.hidden = false;
  }
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  install.hidden = installHelp.hidden = true;
});
const input = search.querySelector("input");
const results = search.querySelector(".results");
const noMatches = search.querySelector(".no-results");
const entries = [];
function addEntry(link, name, kind, icon) {
  const item = document.createElement("a");
  item.href = link.getAttribute("href");
  if (link.hasAttribute("download")) item.download = link.download;
  const text = document.createElement("span");
  text.textContent = name;
  const category = document.createElement("small");
  category.textContent = kind;
  item.append(icon.cloneNode(true), text, category);
  entries.push(item);
  results.append(item);
}
for (const link of nav.querySelectorAll("a")) {
  addEntry(link, link.textContent.trim(), link.hasAttribute("download") ? "PDF" : "App", link.firstElementChild);
}
for (const [route, label, icon] of [
  ["work/mizan/atlas","Research Atlas · Arabic roots","work"],
  ["lab/souvenir","Make a mathematical keepsake","lab"],
  ["lab/visibility","Visible and hidden points","lab"]
]) {
  const shortcut = document.createElement("a");
  shortcut.href = "#" + route;
  addEntry(shortcut, label, "Explore", nav.querySelector('a[href="#' + icon + '"] .pixel'));
}
for (const card of games.values()) {
  addEntry(card, card.querySelector("span").textContent, "Game", card.querySelector("img"));
}
for (const link of document.querySelectorAll(".projects h3 a")) {
  const demo = document.createElement("a");
  demo.href = "#work/" + link.closest("article").id;
  addEntry(demo, link.firstChild.textContent.trim(), "Demo", nav.querySelector(".folder"));
}
for (const link of document.querySelectorAll(".press-links a[href^='#']")) {
  if ([...nav.querySelectorAll("a")].some(app => app.hash === link.hash)) continue;
  addEntry(link, link.firstChild.textContent.trim(), "Page", nav.querySelector(".id-card"));
}
for (const link of document.querySelectorAll(".more-work h3 a, .contact .channels a[href^='https:']")) {
  const kind = link.closest(".more-work") ? "Project" : link.closest(".channels").querySelector("h3").textContent;
  addEntry(link, link.firstChild.textContent.replace("↗", "").trim(), kind, nav.querySelector(".id-card"));
}
for (const [hash, title] of [["work/repos", "GitHub activity"], ["files/recent", "Recent apps"], ["files/favorites", "Favorites"], ["files/notes", "My notes"], ["files/trash", "Trash · Recycle Bin"], ["lab/visibility", "Visible lattice points"], ["files/drawings", "My drawings"]]) {
  const link = document.createElement("a");
  link.href = "#" + hash;
  addEntry(link, title, hash.startsWith("files") ? "Files" : "Projects", nav.querySelector(".folder"));
}
function updateResults() {
  const term = input.value.trim().toLowerCase();
  let any = false;
  for (const item of entries) {
    item.hidden = !item.textContent.toLowerCase().includes(term);
    if (!item.hidden) any = true;
  }
  noMatches.hidden = any;
  results.scrollTop = 0;
}
function launchSearch() {
  if (document.querySelector("dialog[open]:not(.search-panel)") || !isDesktop()) return;
  if (search.open) return search.close();
  suspendGame();
  input.value = "";
  search.showModal();
  updateResults();
  input.focus();
}
if (typeof search.showModal === "function") {
  searchButton.hidden = settingsButton.hidden = false;
  searchButton.addEventListener("click", launchSearch);
  const appSettings = settingsButton.cloneNode(true);
  appSettings.className = "app-settings";
  bar.querySelector(".window-tools").append(appSettings);
  function openSettings() {
    if (document.querySelector("dialog[open]")) return;
    suspendGame();
    prefs.showModal();
    prefs.querySelector(".pref-sections").scrollTop = 0;
  }
  settingsButton.addEventListener("click", openSettings);
  appSettings.addEventListener("click", openSettings);
  prefs.addEventListener("close", () => {
    if (isDesktop() && (document.activeElement === document.body || !document.activeElement?.getClientRects().length)) {
      (appSettings.getClientRects().length ? appSettings : settingsButton).focus({ preventScroll: true });
    }
  });
  for (const button of document.querySelectorAll(".stars")) {
    button.hidden = false;
    button.addEventListener("click", () => {
      suspendGame();
      showScores();
      awards.showModal();
    });
  }
  awards.addEventListener("click", (event) => {
    if (event.target.closest("a")) awards.close();
  });
  for (const dialog of [search, prefs, awards]) {
    const closeButtons = dialog === prefs ? ".prefs-head button, .reading-link, .done" : "button:not(.install)";
    dialog.querySelectorAll(closeButtons).forEach((button) => button.addEventListener("click", () => dialog.close()));
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.repeat || !(event.ctrlKey || event.metaKey) || !isDesktop()) return;
    if (event.key === ",") {
      event.preventDefault();
      if (prefs.open) prefs.close();
      else openSettings();
    } else if (event.key.toLowerCase() === "k" && !prefs.open) {
      event.preventDefault();
      launchSearch();
    }
  });
}
input.addEventListener("input", updateResults);
search.addEventListener("keydown", (event) => {
  const visible = entries.filter((item) => !item.hidden);
  if (event.key === "Enter" && event.target === input) {
    event.preventDefault();
    visible[0]?.click();
  } else if (["ArrowUp", "ArrowDown"].includes(event.key)) {
    event.preventDefault();
    const i = visible.indexOf(document.activeElement);
    const step = event.key === "ArrowUp" ? -1 : 1;
    (visible[i + step] || input).focus();
  }
});
results.addEventListener("click", (event) => {
  if (event.target.closest("a")) search.close();
});

const activity = window.setupActivity({ work: screens.get("work"), readPref, savePref, notify });
const phone = window.setupSystem({
  panel, bar, nav, screens, motion, games, pet, hub, room, sound,
  readPref, savePref, suspendGame, notify, launchSearch, mode, settingsButton, searchButton,
  gameId: () => currentGame?.id
});
window.setupDesktopFiles({readPref, savePref, suspendGame, notify});
window.setupVisit({readPref, savePref, notify, motion});
window.setupEvidenceMode({readPref, savePref, notify, motion});
mode.hidden = false;
window.setupSettings({
  prefs, panel, layout, appearance, clock, systemMotion, motion, compactScreen, layouts, activity, phone,
  readPref, savePref, defaultFullPage, setFullPage, resetPosition, setExpanded, sound
});
setView(true, false);
document.documentElement.classList.remove("os-start");
