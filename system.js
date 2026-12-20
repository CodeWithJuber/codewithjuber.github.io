window.setupSystem = function setupSystem(options) {
  const { panel, bar, nav, screens, motion, games, hub, room, sound, readPref, savePref,
    suspendGame, notify, launchSearch, mode, searchButton, gameId } = options;
  const body = document.body;
  const phone = () => body.classList.contains("handheld") && body.classList.contains("desktop");
  const hero = screens.get("top");
  const home = document.querySelector(".home-gesture");
  const toggle = document.querySelector(".sound-button");
  const mute = toggle.cloneNode(true);
  mute.className = "app-sound";
  const syncMute = () => {
    for (const name of ["aria-label", "aria-pressed", "title"]) mute.setAttribute(name, toggle.getAttribute(name));
  };
  mute.addEventListener("click", () => toggle.click());
  new MutationObserver(syncMute).observe(toggle, {attributes:true, attributeFilter:["aria-pressed"]});
  bar.querySelector(".share").before(mute);
  const backButton = bar.querySelector(".phone-back");
  const drawer = document.querySelector(".guidance");
  const guideBody = drawer.querySelector(".guide-body");
  const help = document.querySelector(".help-button");
  const wallpaper = document.querySelector(".wallpaper");
  window.setupWallpaper({ readPref, savePref, setPaper, wallpaper });
  const paperChoices = document.querySelectorAll('input[name="scenery"]');

  function setPaper(name) {
    const paper = [...paperChoices].find(choice => choice.value === name && !choice.closest("[hidden]")) || paperChoices[0];
    body.dataset.paper = paper.value;
    window.updateWallpaperOptions?.();
    paper.checked = true;
    if (paper.value === "math") {
      let image = readPref("lab-art");
      if (!image?.startsWith("data:image/svg+xml,")) {
        const lines = Array.from({length: 36}, (_, i) =>
          '<ellipse cx="120" cy="120" rx="107" ry="55" transform="rotate(' + i * 5 + ' 120 120)"/>').join("");
        image = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" stroke="#8cdfef" fill="none" stroke-width=".42">' + lines + '</svg>');
      }
      for (const img of wallpaper.querySelectorAll("img")) img.src = image;
      document.querySelector(".pref-art").src = image;
    }
  }
  for (let i = 0; i < 2; i++) {
    const img = document.createElement("img");
    img.alt = "";
    wallpaper.append(img);
  }
  setPaper(readPref("paper"));
  for (const choice of paperChoices) choice.addEventListener("change", () => {
    savePref("paper", choice.value);
    setPaper(choice.value);
    sound("tap");
  });
  window.rememberDrawing = hash => {
    savePref("lab-design", hash);
    savePref("lab-draft", hash);
    const recent = (readPref("drawings") || "").split(",").filter(value => value && value !== hash);
    savePref("drawings", [hash, ...recent].slice(0, 12).join(","));
  };
  window.setMathWallpaper = (svg, hash) => {
    const art = svg.cloneNode(true);
    art.removeAttribute("xmlns"); // XMLSerializer adds the namespace for SVG elements.
    savePref("lab-art", "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(art)));
    if (hash !== "lab/souvenir") window.rememberDrawing(hash);
    savePref("paper", "math");
    setPaper("math");
    sound("collect");
    notify(phone() ? "Wallpaper saved. Go Home to see it." : "Your drawing is now the wallpaper.");
  };
  document.querySelector(".reading-link").addEventListener("click", () => mode.click());
  const copy = document.querySelector(".copy-email");
  copy.hidden = !navigator.clipboard?.writeText;
  copy.addEventListener("click", async () => {
    const email = document.querySelector(".contact-email .email").textContent;
    try {
      await navigator.clipboard.writeText(email);
      notify("Email address copied");
    } catch { notify("Press and hold the address to copy it"); }
  });

  const contactTabs = document.querySelector(".contact-tabs");
  const groups = document.querySelectorAll(".contact .channels");
  function showContacts(index) {
    groups.forEach((group, i) => { group.hidden = i !== index; });
    [...contactTabs.children].forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === index)));
  }
  [...contactTabs.children].forEach((tab, i) => tab.addEventListener("click", () => showContacts(i)));
  contactTabs.hidden = false;
  showContacts(0);

  const how = {
    pulse: ["Tap the rooftops or press Space to start. Jump just before a red block and collect gold sparks.", "A spark adds 25 points. You also score for every second you stay on the roof.", "Hostlelo", "https://www.hostlelo.com/"],
    orbit: ["Tap the sky or press Space to switch between the two orbits.", "Follow the glowing crystals. If a red rock is coming, switch tracks before it reaches you.", "BurhanKit", "#work/burhankit"],
    debug: ["Read the goal, then tap the line that keeps the program from doing it.", "The fix appears in the editor. Your first guess is worth 100 points. Try all ten cases.", "ForgeKit", "#work/forgekit"],
    memory: ["Turn over two tiles at a time. When they match, they stay visible.", "Find all eight pairs. Fewer misses means a higher score.", "Mizan Mind", "#work/mizan-mind"],
    lights: ["Turn on every node. Tapping a node also toggles the ones above, below, left and right.", "Try a hint for your next move. Undo backs up one step. Restart keeps the same board.", "Hostlelo", "https://www.hostlelo.com/"],
    merge: ["Choose a number, an operation, then a different tile. Repeat until only your target remains.", "Use all four tiles. Results must be positive whole numbers. Undo or ask for a hint anytime.", "Math Lab", "#lab"],
    teams: ["Name two teams and pass the same device between them. Each team gets six questions.", "Correct answers add ten points. The highest score wins. Completed matches stay in this browser.", "Juber Shaikh", "#journey"],
    focus: ["Read the rule above the four symbols. Pick the matching symbol. The rule changes after every round.", "There are eight rounds. Play at your own pace. This is a puzzle, not a cognitive assessment.", "Mizan", "#work/mizan"],
    empathy: ["Choose a reply for each real-world team situation. See how your response might land.", "All five conversations count equally. Try another reply on a second playthrough to compare approaches.", "Mizan Mind", "#work/mizan-mind"]
  };
  function game(id) {
    const link = room.querySelector(".game-credit");
    const [, , project, url] = how[id];
    link.textContent = (project === "Juber Shaikh" ? "Meet " : "Explore ") + project + (url.startsWith("#") ? " →" : " ↗");
    link.href = url;
    room.dataset.game = id;
  }
  function showGuide(id) {
    suspendGame();
    const card = games.get(id);
    drawer.querySelector("h2").textContent = card ? card.querySelector("span").textContent : "Explore JuberOS";
    guideBody.replaceChildren();
    const paragraph = (text) => {
      const p = document.createElement("p");
      p.textContent = text;
      guideBody.append(p);
    };
    if (card) {
      const preview = card.querySelector("img").cloneNode();
      preview.src = "./assets/arcade/" + id + ".png";
      preview.removeAttribute("height");
      guideBody.append(preview);
      paragraph(how[id][0]);
      paragraph(how[id][1]);
      paragraph("Earn a star at " + card.dataset.goal + " points. Best scores stay in this browser.");
    } else {
      const shortcuts = document.createElement("div");
      shortcuts.className = "guide-shortcuts";
      for (const route of ["work", "lab", "arcade", "files"]) {
        const link = nav.querySelector('a[href="#' + route + '"]');
        if (!link) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = link.textContent.trim() + " shortcuts";
        button.addEventListener("click", () => { drawer.close(); showActions(link); });
        shortcuts.append(button);
      }
      guideBody.append(shortcuts);
      paragraph(phone() ? "Tap an app to open it. Hold a top-row icon for shortcuts. Swipe up on the bottom bar or tap it to go home." :
        "Select an app in the dock. Right-click Projects, Math Lab, Arcade or Files for shortcuts. You can also press Shift + F10. Drag the title bar to move a window or double-click it to expand.");
      paragraph(phone() ? "Press and hold the home screen background to make a folder or change the wallpaper." :
        "Right-click the wallpaper for New folder, Trash and personalization. Right-click a folder to rename it or move it to Trash.");
      paragraph(phone() ? "Tap the sliders in any app for settings. Change your home screen, touch controls and sounds there." :
        "Open Settings with the sliders or Ctrl / ⌘ + comma. Choose a startup app, a wallpaper and the way windows open.");
      paragraph(phone() ? "Tap Pop-up in an app to float it over your wallpaper. Tap Full page to fill the screen again, or tap outside to go home." :
        "Choose Full page to hide the dock. Choose Pop-up or press Esc to bring it back. Alt + Enter switches views without restarting your game.");
      for (const [hash, title, desc] of [
        ["work","Projects","Edit a demo or browse recent GitHub activity"],
        ["files","Files","Write a note, star a link or reopen an app"],
        ["lab","Math Lab","Draw a pattern and set it as wallpaper"],
        ["arcade","Arcade","Play solo or pass the device between teams"],
        ["contact","Contact","Find my email and public profiles"]
      ]) {
        const shortcut = nav.querySelector('a[href="#' + hash + '"]');
        const link = document.createElement("a");
        const label = document.createElement("strong");
        label.textContent = title;
        const note = document.createElement("small");
        note.textContent = desc;
        link.href = "#" + hash;
        link.append(shortcut.firstElementChild.cloneNode(), label, note);
        guideBody.append(link);
      }
    }
    drawer.showModal();
  }
  help.hidden = typeof drawer.showModal !== "function";
  help.addEventListener("click", () => showGuide());
  room.querySelector(".how-to").addEventListener("click", () => showGuide(gameId()));
  drawer.addEventListener("click", (event) => {
    if (event.target.closest("button, a") || event.target === drawer) drawer.close();
  });
  hub.querySelectorAll("[data-library]").forEach(tab => tab.addEventListener("click", () => {
    const genre = tab.dataset.library;
    for (const button of hub.querySelectorAll("[data-library]")) button.setAttribute("aria-pressed", String(tab === button));
    for (const card of games.values()) card.hidden = genre !== "all" && card.dataset.genre !== genre;
  }));

  // Build the home screen from the dock so mobile links always open the same apps.
  const launcher = document.createElement("nav");
  launcher.className = "phone-launcher";
  launcher.setAttribute("aria-label", "Home screen apps");
  launcher.innerHTML = '<div class="phone-grid"></div><a class="featured-game"><span><small></small><strong></strong></span><span aria-hidden="true">›</span></a><button type="button" class="phone-search">Search</button><div class="phone-dock"></div>';
  const search = launcher.querySelector(".phone-search");
  search.prepend(searchButton.querySelector("svg").cloneNode(true));
  search.addEventListener("click", launchSearch);
  const primary = new Set(["#work", "#lab", "#arcade", "#files", "#terminal", "#writing", "#calendar", "#evidence"]);
  for (const link of nav.querySelectorAll('a:not([href="#top"])')) {
    const icon = link.cloneNode(true);
    const box = document.createElement("span");
    box.className = "app-icon";
    box.append(icon.firstElementChild);
    const label = document.createElement("span");
    label.className = "app-name";
    label.textContent = icon.textContent;
    icon.replaceChildren(box, label);
    launcher.querySelector(primary.has(link.hash) ? ".phone-grid" : ".phone-dock").append(icon);
  }
  hero.append(launcher);
  function updateFeatured() {
    const today = new Date();
    const day = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);
    const recent = window.juberRecent?.()[0];
    const resume = games.get(gameId());
    const previous = recent && !resume ? recent : null;
    const card = resume || games.get(previous?.hash.split("/")[1]) || [...games.values()][day % games.size];
    const feature = launcher.querySelector(".featured-game");
    feature.href = previous?.hash || card.hash;
    body.classList.toggle("has-resume", !!resume);
    feature.querySelector("small").textContent = resume ? "Back to your game" : previous ? "Recently opened" : "Game of the day";
    feature.querySelector("strong").textContent = previous?.title || card.querySelector("span").textContent;
    feature.querySelector("img, .app-icon")?.remove();
    const route = previous?.hash.split("/")[0];
    const icon = [...launcher.querySelectorAll(".phone-grid a, .phone-dock a")].find(link => link.hash === route);
    if (previous && !previous.hash.startsWith("#arcade/")) {
      feature.prepend((icon || launcher.querySelector('a[href="#journey"]')).querySelector(".app-icon").cloneNode(true));
    } else feature.prepend(card.querySelector("img").cloneNode());
  }
  updateFeatured();
  body.querySelector(".clear-recent").addEventListener("click", updateFeatured);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && phone()) updateFeatured();
  });

  let origin = "50% 85%";
  let keyInput = false;
  let launch;
  let parent = "top";
  document.addEventListener("pointerdown", (event) => {
    keyInput = false;
    const icon = event.target.closest(".phone-launcher a, .profile-more");
    if (!icon) return;
    const rect = icon.getBoundingClientRect();
    origin = (rect.x + rect.width / 2) + "px " + (rect.y + rect.height / 2) + "px";
  }, true);
  document.addEventListener("keydown", () => { keyInput = true; }, true);
  // Menus reuse the same hash routes as search, sharing and browser history.
  const actions = {
    "#work": [
      ["ForgeKit", "work/forgekit"], ["Mizan", "work/mizan"],
      ["Research Atlas", "work/mizan/atlas"],
      ["Mizan Mind", "work/mizan-mind"], ["BurhanKit", "work/burhankit"], ["GitHub activity", "work/repos"]
    ],
    "#lab": [
      ["Make a keepsake", "lab/souvenir"], ["Visible points", "lab/visibility"],
      ["Waves", "lab/wave/5/4/15"], ["Rose", "lab/rose/5/2/25"],
      ["Orbits", "lab/orbit/7/3/120"], ["Seeds", "lab/seeds/8/7/42"]
    ],
    "#arcade": [...games.keys()].map(id => [games.get(id).querySelector("span").textContent, "arcade/" + id]),
    "#files": [["Recent", "files/recent"], ["My notes", "files/notes"], ["Favorites", "files/favorites"], ["Projects", "files/projects"], ["Research & writing", "files/research"], ["Links", "files/links"]]
  };
  const menu = document.querySelector(".quick-actions");
  function showActions(link) {
    if (menu.open || !isDesktop()) return;
    const box = link.getBoundingClientRect();
    const title = menu.querySelector("h2");
    title.textContent = link.textContent.trim();
    title.prepend(link.querySelector(".pixel").cloneNode());
    const list = menu.querySelector("nav");
    list.replaceChildren();
    const items = [...actions[link.hash]];
    if (link.hash === "#files") {
      items.push([body.dataset.os === "windows" ? "Recycle Bin" : phone() && body.dataset.os === "ios" ? "Recently Deleted" : "Trash", "files/trash"]);
    }
    if (link.hash === "#files" && readPref("drawings")) items.push(["Saved drawings", "files/drawings"]);
    for (const [label, route] of items) {
      const a = document.createElement("a");
      a.href = "#" + route;
      a.textContent = label;
      if (link.hash === "#arcade") a.prepend(games.get(route.split("/")[1]).querySelector("img").cloneNode());
      list.append(a);
    }
    suspendGame();
    menu.showModal();
    list.scrollTop = 0;
    if (!phone()) {
      const beside = box.x < menu.offsetWidth && body.dataset.os === "linux";
      const left = beside ? box.right + 14 : box.x + (box.width - menu.offsetWidth) / 2;
      const top = beside ? box.y - menu.offsetHeight / 2 : box.top - menu.offsetHeight - 12;
      menu.style.left = Math.max(10, Math.min(left, innerWidth - menu.offsetWidth - 10)) + "px";
      menu.style.top = Math.max(10, Math.min(top, innerHeight - menu.offsetHeight - 10)) + "px";
    }
    if (keyInput) list.firstElementChild?.focus();
    sound("open");
  }
  menu.addEventListener("click", event => {
    if (event.target === menu || event.target.closest("button,a")) menu.close();
  });
  menu.addEventListener("keydown", event => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    const choices = [...menu.querySelectorAll("a")];
    const index = choices.indexOf(document.activeElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    choices[(index + step + choices.length) % choices.length]?.focus();
  });
  window.addEventListener("hashchange", () => { if (menu.open) menu.close(); });
  document.querySelector(".tour-hint").addEventListener("click", () => {
    const projects = nav.querySelector('a[href="#work"]');
    if (projects) showActions(projects);
  });
  const pressDelay = document.querySelector("#press-delay");
  const swipeHome = document.querySelector("#swipe-home");
  for (const link of document.querySelectorAll(".shortcuts a,.phone-grid a")) {
    if (!Object.hasOwn(actions, link.hash) || !menu.showModal) continue;
    link.classList.add("has-actions");
    link.setAttribute("aria-keyshortcuts", "Shift+F10");
    link.title = link.closest(".phone-grid") ? "Hold for shortcuts" : "Right-click for shortcuts";
    let hold;
    const release = () => { clearTimeout(hold); hold = null; };
    link.addEventListener("contextmenu", event => {
      event.preventDefault();
      if (event.pointerType === "touch" && hold) return;
      release();
      showActions(link);
    });
    link.addEventListener("keydown", event => {
      if (event.shiftKey && event.key === "F10") {
        event.preventDefault();
        showActions(link);
      }
    });
    link.addEventListener("pointerdown", event => {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      release();
      hold = setTimeout(() => showActions(link), phone() ? Number(pressDelay.value) : 470);
    });
    for (const event of ["pointerup","pointercancel","pointerleave"]) link.addEventListener(event, release);
    link.addEventListener("click", event => {
      if (menu.open) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
  }

  const howTo = room.querySelector(".how-to");
  function sync(route, parameters, previous, animate) {
    const host = room.querySelector(phone() ? ".game-hud" : ".game-footer");
    if (howTo.parentElement !== host) host.prepend(howTo);
    if (route === "top") updateFeatured();
    const fromProfiles = previous === "contact" || (previous === "evidence" && parent === "contact");
    parent = "top";
    if (parameters.length && ["arcade", "work", "files","lab"].includes(route)) parent = route;

    if (route === "evidence") parent = fromProfiles ? "contact" : "journey";
    const target = nav.querySelector('a[href="#' + parent + '"]');
    backButton.querySelector("span").textContent = parent === "top" ? "Home" : "Back";
    backButton.setAttribute("aria-label", "Back to " + (target?.textContent.trim() || "Home"));
    launch?.cancel();
    if (!animate || !phone() || motion.matches || keyInput || !panel.animate) return;
    const apple = body.dataset.os === "ios";
    const homeward = route === "top";
    const nested = previous === route;
    const element = nested ? screens.get(route) : panel;
    const start = nested ? "translateX(" + (parameters.length ? "16%" : "-10%") + ")" :
      homeward ? "scale(1.045)" : apple ? "scale(.74)" : "translateY(8%) scale(.97)";
    const pivot = apple && !nested ? origin : "50% 90%";
    launch = element.animate([
      { opacity: 0, transform: start, transformOrigin: pivot },
      { opacity: 1, transform: "none", transformOrigin: pivot }
    ], { duration: apple ? 280 : 230, easing: apple ? "cubic-bezier(.32,.72,0,1)" : "cubic-bezier(.23,1,.32,1)" });
  }
  function back() {
    if (parent === "top") goHome();
    else location.hash = parent;
  }
  function goHome() {
    if (!body.classList.contains("at-home")) location.hash = "top";
  }
  backButton.addEventListener("click", back);
  home.addEventListener("click", goHome);

  // Only the home handle owns this gesture. Drawing, game and page scrolling stay native.
  let drag;
  home.addEventListener("pointerdown", (event) => {
    if (!swipeHome.checked || drag || !event.isPrimary || event.button !== 0) return;
    launch?.cancel();
    drag = { id: event.pointerId, y: event.clientY, time: event.timeStamp, dy: 0 };
    home.setPointerCapture(event.pointerId);
  });
  home.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.dy = Math.max(0, drag.y - event.clientY);
    if (motion.matches) return;
    const progress = drag.dy / (drag.dy + 240);
    panel.style.transform = 'translateY(' + (-progress * 26) + '%) scale(' + (1 - progress * .4) + ')';
  });
  function finish(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const {time, dy} = drag;
    drag = null;
    const transform = panel.style.transform;
    panel.style.removeProperty("transform");
    if (event.type === "pointerup" && (dy > 52 || (dy > 12 && dy / Math.max(1, event.timeStamp - time) > 0.42))) {
      sound("close");
      goHome();
    } else if (transform && !motion.matches) {
      launch = panel.animate([{transform}, {transform:"none"}], {duration:230, easing:"cubic-bezier(.23,1,.32,1)"});
    }
  }
  home.addEventListener("pointerup", finish);
  home.addEventListener("lostpointercapture", finish);
  return { sync, back, game, setPaper, updateFeatured };
};
