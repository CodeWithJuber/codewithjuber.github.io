// Settings share the active app, sound engine and history with the desktop.
window.setupSettings = function ({
  prefs, panel, layout, appearance, clock, systemMotion, motion, compactScreen, layouts, activity, phone,
  readPref, savePref, defaultFullPage, setFullPage, resetPosition, setExpanded, sound
}) {
  const body = document.body;
  const find = selector => prefs.querySelector(selector);
  const controls = [...prefs.querySelectorAll("[data-pref]")];
  const accents = [...prefs.querySelectorAll('[name="accent"]')];
  const filter = find("#pref-filter");
  const sections = find(".pref-sections");
  const groups = [...sections.querySelectorAll("section")];
  const index = find(".pref-index");
  const jump = find("#pref-jump");
  const status = find(".pref-status");
  const startup = find("#startup");
  const reset = find(".pref-reset");
  window.setupPrivacyInspector(prefs);

  function updateClock() {
    const now = new Date();
    const zone = find("#timezone");
    const timeZone = zone.value === "local" ? undefined : zone.value;
    const city = zone.value === "local" ? "Local" : zone.selectedOptions[0].textContent;
    const hour12 = find("#time-format").value === "12";
    const time = now.toLocaleTimeString("en-US", { timeZone, hour: "numeric", minute: "2-digit", hour12 });
    const date = now.toLocaleDateString("en-US", { timeZone, month: "short", day: "numeric" });
    const longDate = now.toLocaleDateString("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" });
    const showDate = find("#show-date").checked;
    clock.textContent = time;
    clock.title = city + " · " + longDate;
    document.querySelector(".clock-city").textContent = showDate ? date : city;
    document.querySelector(".phone-clock").textContent = (showDate ? date + " · " : "") + time;
    find(".pref-time").textContent = time;
    find(".pref-date").textContent = longDate;
    find(".clock-preview").textContent = city + " · " + longDate + " · " + time;
    const hour = now.getHours();
    const greeting = hour < 5 || hour >= 18 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon";
    document.querySelector(".hello").textContent = greeting + ", I’m";
  }
  function tick() {
    updateClock();
    window.setTimeout(tick, 60000 - Date.now() % 60000);
  }

  function updateMotion() {
    find(".system-motion").hidden = !systemMotion.matches;
    const reduced = systemMotion.matches || find("#reduce-motion").checked;
    body.classList.toggle("less-motion", reduced);
    if (motion.matches === reduced) return;
    motion.matches = reduced;
    motion.dispatchEvent(new Event("change"));
  }
  systemMotion.addEventListener("change", updateMotion);

  function updateDisplay() {
    body.dataset.accent = find('[name="accent"]:checked').value;
    window.updateWallpaperOptions?.();
    body.dataset.iconStyle = find("#icon-style").value;
    body.dataset.deskAlign = find("#desk-align").value;
    body.classList.toggle("compact-dock", !find("#dock-names").checked);
    body.classList.toggle("no-feature", !find("#show-feature").checked);
    body.classList.toggle("no-desk-icons", !find("#desk-show").checked);
    body.dataset.iconSize = find("#icon-size").value;
    body.dataset.iconShape = find("#icon-shape").value;
    body.classList.toggle("fixed-window", !find("#drag-windows").checked);
    document.querySelector(".home-gesture").title = find("#swipe-home").checked ? "Tap or swipe up to go home" : "Tap to go home";
    body.classList.toggle("no-pet", !find("#show-cat").checked);
    body.classList.toggle("no-zoom", !find("#magnify").checked);
    body.classList.toggle("hide-app-names", !find("#app-names").checked);
    body.classList.toggle("no-highlight", !find("#highlight-app").checked);
    body.classList.toggle("opaque", find("#opaque").checked);
    body.classList.toggle("contrast", find("#contrast").checked);
    const dim = find("#dim").value + "%";
    body.style.setProperty("--wall-dim", dim);
    find("#dim-level").textContent = dim;
    document.dispatchEvent(new Event("juberdisplaychange"));
  }
  function updateView() {
    if (panel.hidden || body.classList.contains("at-home")) return;
    resetPosition();
    setExpanded(false);
    setFullPage(defaultFullPage());
  }
  function updateHistory() {
    const enabled = find("#remember-recent").checked;
    startup.querySelector('[value="last"]').disabled = !enabled;
    if (!enabled && startup.value === "last") {
      startup.value = "home";
      savePref(startup.id, startup.value);
    }
  }
  // Read only values that have an actual control. Reset never clears other storage keys.
  const defaults = new Map(controls.map(control => [
    control, control.type === "checkbox" ? String(control.defaultChecked) : control.value
  ]));
  function loadControls(restore = false) {
    for (const [control, fallback] of defaults) {
      const value = restore ? fallback : readPref(control.id) ?? fallback;
      if (control.type === "checkbox") control.checked = value === "true";
      else {
        control.value = value;
        if (!control.value || !control.validity.valid) control.value = fallback;
      }
      if (restore) savePref(control.id, fallback);
    }
    const accent = restore ? "system" : readPref("accent");
    (accents.find(item => item.value === accent) || accents[0]).checked = true;
    if (restore) savePref("accent", "system");
    updateDisplay();
    updateMotion();
    updateHistory();
  }
  for (const control of controls) {
    control.addEventListener(control.type === "range" ? "input" : "change", () => {
      savePref(control.id, control.type === "checkbox" ? String(control.checked) : control.value);
      switch (control.id) {
        case "app-view": updateView(); break;
        case "reduce-motion": updateMotion(); break;
        case "time-format": case "timezone": case "show-date": updateClock(); break;
        case "remember-recent": case "auto-refresh":
          updateHistory();
          activity.syncPreferences();
          phone.updateFeatured();
          break;
        default: updateDisplay();
      }
    });
  }
  for (const accent of accents) accent.addEventListener("change", () => {
    savePref("accent", accent.value);
    updateDisplay();
  });
  find(".clear-recent").addEventListener("click", () => {
    status.textContent = "Recent apps cleared.";
    find("#remember-recent").focus();
  });
  find("#reset-settings").addEventListener("click", () => {
    status.textContent = "Defaults restored.";
    loadControls(true);
    for (const select of [layout, appearance]) {
      select.value = "auto";
      select.dispatchEvent(new Event("change"));
    }
    savePref("paper", "system");
    phone.setPaper("system");
    sound.reset();
    updateView();
    updateClock();
    activity.syncPreferences();
    phone.updateFeatured();
    reset.open = false;
    reset.querySelector("summary").focus();
  });

  // One list of groups drives the desktop sidebar and compact category picker.
  const icons = {
    general: ["#64748b", "M3 6h18M3 12h18M3 18h18M7 4v4m9 2v4M9 16v4"],
    appearance: ["#7653d8", "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18m0-4h7m-7-5h9m-9-5h7"],
    wallpaper: ["#0a948c", "M3 4h18v16H3zM3 17l6-7 4 5 3-3 5 6M16 8h.1"],
    apps: ["#087bdd", "M3 4h18v16H3zM3 9h18m-12 0v11"],
    input: ["#246db1", "M3 5h18v14H3zM7 9h.2m3 0h.2m3 0h.2m3 0h.2M7 12h.2m3 0h.2m3 0h.2m3 0h.2M9 15h6"],
    sounds: ["#de426a", "M11 4 6 9H3v6h3l5 5zM15 9q3 3 0 6m3-9q6 6 0 12"],
    accessibility: ["#2369d0", "M4 8h16m-8 0v6l-5 7m5-7 5 7M10 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0"],
    time: ["#445067", "M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18m0 4v5l4 2"],
    privacy: ["#19825b", "M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5"]
  };
  // Two groups can share the final scroll position on a tall display.
  let requestedGroup;
  function goToGroup(group) {
    if (!group || group.hidden) return;
    requestedGroup = group;
    const offset = group.getBoundingClientRect().top - sections.getBoundingClientRect().top;
    sections.scrollTo({ top: group === groups[0] ? 0 : sections.scrollTop + offset - 14, behavior: motion.matches ? "instant" : "smooth" });
    activeGroup();
  }
  const buttons = groups.map(group => {
    const button = document.createElement("button");
    button.type = "button";
    const [color, path] = icons[group.dataset.group];
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg><span></span>';
    button.querySelector("svg").style.backgroundColor = color;
    button.addEventListener("click", () => goToGroup(group));
    index.append(button);
    jump.add(new Option("", group.dataset.group));
    return button;
  });
  jump.addEventListener("change", () => goToGroup(groups[jump.selectedIndex]));
  function activeGroup() {
    const top = sections.getBoundingClientRect().top;
    const atEnd = sections.scrollHeight - sections.scrollTop - sections.clientHeight < 2;
    const visible = groups.filter(group => !group.hidden);
    let active = visible.filter(group => group.getBoundingClientRect().top <= top + 24).at(-1) || visible[0];
    if (atEnd && sections.scrollTop > 0) active = visible.at(-1);
    if (atEnd && requestedGroup && requestedGroup.getBoundingClientRect().top >= top) active = requestedGroup;
    buttons.forEach((button, i) => {
      if (groups[i] === active) button.setAttribute("aria-current", "location");
      else button.removeAttribute("aria-current");
    });
    jump.value = active?.dataset.group || "";
  }
  sections.addEventListener("scroll", activeGroup, { passive: true });
  for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    sections.addEventListener(event, () => { requestedGroup = null; }, { passive: true });
  }
  function matchGroups() {
    requestedGroup = null;
    const term = filter.value.toLowerCase().trim();
    groups.forEach((group, i) => {
      const items = group.querySelectorAll("h3, label:not([hidden]), button:not([hidden]), p:not([hidden]), summary, legend, [name=accent]");
      const haystack = [group.dataset.keywords, ...Array.from(items, el => el.textContent || el.title)].join(" ").toLowerCase();
      const hide = !term.split(/\s+/).every(word => haystack.includes(word));
      group.hidden = buttons[i].hidden = jump.options[i].disabled = hide;
    });
    find(".pref-preview").hidden = !!term;
    jump.disabled = groups.every(group => group.hidden);
    find(".pref-empty").hidden = !jump.disabled;
    sections.scrollTop = 0;
    activeGroup();
  }
  function updateLayout() {
    const os = body.dataset.os;
    find(".pref-os").textContent = layouts[os];
    find('[data-group="input"] h3').textContent = body.classList.contains("handheld") ? "Touch & gestures" : "Mouse & keyboard";
    const names = { windows: "Taskbar & windows", linux: "Launcher & windows", mac: "Dock & windows" };
    find('[data-group="apps"] h3').textContent = names[os] || "Home screen & apps";
    const compactNames = { apps: "Apps", input: "Controls", time: "Clock", privacy: "Privacy" };
    for (const row of prefs.querySelectorAll("[data-layouts]")) row.hidden = !row.dataset.layouts.split(" ").includes(os);
    groups.forEach((group, i) => {
      const title = group.querySelector("h3").textContent;
      buttons[i].querySelector("span").textContent = title;
      jump.options[i].textContent = compactNames[group.dataset.group] || title;
    });
    document.dispatchEvent(new Event("juberdisplaychange"));
    if (filter.value) matchGroups();
    else activeGroup();
  }
  layout.addEventListener("change", updateLayout);
  compactScreen.addEventListener("change", updateLayout);
  filter.addEventListener("input", matchGroups);
  prefs.addEventListener("close", () => {
    filter.value = "";
    reset.open = false;
    status.textContent = "";
    matchGroups();
  });
  new MutationObserver(() => { if (prefs.open) activeGroup(); }).observe(prefs, { attributes: true, attributeFilter: ["open"] });

  window.openPreferences = name => {
    if (!prefs.open) document.querySelector(".settings-button").click();
    if (prefs.open) {
      filter.value = "";
      matchGroups();
      goToGroup(groups.find(group => group.dataset.group === name));
    }
  };
  loadControls();
  updateLayout();
  tick();
  if (!window.appHash() && startup.value !== "home") {
    const hash = startup.value === "last" ? window.juberRecent?.()[0]?.hash : "#" + startup.value;
    if (hash) history.replaceState(null, "", hash);
  }
};
