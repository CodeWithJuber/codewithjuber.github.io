// Project data comes from the public repository list. Personal history stays on this device.
window.setupActivity = function ({ work, readPref, savePref, notify }) {
  const last = document.querySelector(".last-opened");
  const clear = document.querySelector(".clear-recent");
  const feed = work.querySelector(".repo-browser");
  const status = feed.querySelector("[role=status]");
  const refresh = feed.querySelector("button");
  const filter = feed.querySelector("input");
  const sort = feed.querySelector("select");
  const list = feed.querySelector(".repo-list");
  const maxAge = 15 * 60 * 1000;
  const formatDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
  const formatTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  work.querySelector(".repo-link").href = "#work/repos";

  function load(key) {
    try {
      return JSON.parse(readPref(key));
    } catch {
      return null;
    }
  }

  const saved = load("recent");
  let recent = Array.isArray(saved)
    ? saved
        .filter(
          (item) =>
            typeof item?.title === "string" &&
            typeof item.hash === "string" &&
            /^#(?:work|arcade|lab|files|calendar|terminal|contact|experience|writing|journey|evidence)(?:\/[a-z0-9-]+)*$/.test(
              item.hash
            ) &&
            Number.isFinite(item.at)
        )
        .slice(0, 10)
    : [];
  const remembersRecent = () => readPref("remember-recent") !== "false";
  const autoRefresh = () => readPref("auto-refresh") !== "false";
  window.juberRecent = () => remembersRecent() ? recent.slice() : [];

  function renderHome() {
    const entry = remembersRecent() ? recent[0] : null;
    last.hidden = !entry;
    clear.hidden = !recent.length;
    if (!entry) return;
    last.href = entry.hash;
    last.firstElementChild.textContent = "Reopen " + entry.title;
  }
  function remember(hash, title) {
    if (!remembersRecent() || !hash || !title || hash === "#top" || hash === "#files/recent") return;
    recent = [{ hash, title, at: Date.now() }, ...recent.filter((item) => item.hash !== hash)].slice(0, 10);
    savePref("recent", JSON.stringify(recent));
    renderHome();
  }
  clear.addEventListener("click", () => {
    recent = [];
    savePref("recent", "[]");
    renderHome();
    if (window.appHash() === "#files/recent" || window.appHash() === "#files") {
      window.openFiles(
        document.querySelector("#files"),
        window.appHash().split("/").slice(1),
        readPref("drawings")
      );
    }
    notify("Recent apps cleared");
  });
  renderHome();

  // Keep only the fields displayed. Never use URLs or HTML from a response or from storage.
  function valid(row) {
    return (
      typeof row?.name === "string" &&
      /^[a-z0-9_.-]{1,100}$/i.test(row.name) &&
      row.name !== "." &&
      row.name !== ".." &&
      typeof row.language === "string" &&
      Number.isSafeInteger(row.stars) &&
      row.stars >= 0 &&
      Number.isFinite(Date.parse(row.pushed))
    );
  }
  const cache = load("repos");
  let checked = 0,
    rows = [],
    unavailable = false;
  if (
    Number.isFinite(cache?.at) &&
    cache.at > 0 &&
    cache.at <= Date.now() &&
    Array.isArray(cache.rows) &&
    cache.rows.every(valid)
  ) {
    checked = cache.at;
    rows = cache.rows;
  }
  const lastPush = document.createElement("a");
  lastPush.href = "#calendar";
  lastPush.className = "last-push";
  lastPush.hidden = true;
  document.querySelector(".hero-copy").append(lastPush);
  function showLatest() {
    const newest = [...rows].sort((a,b) => Date.parse(b.pushed) - Date.parse(a.pushed))[0];
    lastPush.hidden = !newest;
    if (newest) {
      lastPush.textContent = newest.name + " · Last push " + formatDate.format(Date.parse(newest.pushed)) + " ↗";
      lastPush.title = "Last checked " + formatTime.format(checked);
    }
  }
  showLatest();
  function renderList() {
    const term = filter.value.trim().toLowerCase();
    const shown = rows.filter((row) => (row.name + " " + row.language).toLowerCase().includes(term));
    shown.sort((a, b) => {
      if (sort.value === "name") return a.name.localeCompare(b.name);
      if (sort.value === "stars" && a.stars !== b.stars) return b.stars - a.stars;
      return Date.parse(b.pushed) - Date.parse(a.pushed);
    });
    list.replaceChildren();
    for (const row of shown) {
      const link = document.createElement("a");
      link.href = "https://github.com/CodeWithJuber/" + row.name;
      const name = document.createElement("strong");
      name.textContent = row.name;
      const info = document.createElement("small");
      info.textContent = [row.language, "Pushed " + formatDate.format(Date.parse(row.pushed))]
        .filter(Boolean)
        .join(" · ");
      const stars = document.createElement("span");
      stars.textContent = "☆ " + row.stars;
      stars.setAttribute("aria-label", row.stars + " stars");
      link.append(name, info, stars);
      list.append(link);
    }
    const date = checked ? "Checked " + formatTime.format(checked) : "";
    const message = refresh.disabled ? "Checking GitHub…" : unavailable ? "GitHub unavailable" : !autoRefresh() ? "Automatic refresh off" : "";
    const count = !rows.length
      ? checked
        ? "No public repositories"
        : ""
      : shown.length
        ? (term ? shown.length + " of " : "") + rows.length + " recent repos"
        : "No matching repositories";
    status.textContent = [message, count, date].filter(Boolean).join(" · ");
    if (!shown.length) {
      const empty = document.createElement("p");
      empty.textContent = rows.length
        ? "Try a different name or language."
        : refresh.disabled
          ? "Loading recent projects from CodeWithJuber…"
          : unavailable
            ? "Try Refresh later or open All repos on GitHub. The project demos still work offline."
            : !autoRefresh() ? "Automatic refresh is off. Select Refresh to load projects." : "No recent activity to show.";
      list.append(empty);
    }
  }
  function renderProjects() {
    for (const card of work.querySelectorAll(".projects article")) {
      const demo = card.querySelector(".showcase-try");
      if (!demo) continue;
      let meta = card.querySelector(".repo-meta");
      if (!meta) {
        const actions = document.createElement("div");
        actions.className = "project-actions";
        meta = document.createElement("small");
        meta.className = "repo-meta";
        card.append(actions);
        actions.append(demo, meta);
      }
      const row = rows.find((item) => item.name.toLowerCase() === card.id);
      meta.textContent = row ? [row.language, "☆ " + row.stars].filter(Boolean).join(" · ") : "";
      meta.title = row
        ? "Last push " +
          formatTime.format(Date.parse(row.pushed)) +
          " · Checked " +
          formatTime.format(checked)
        : "";
    }
  }
  async function update(force = false) {
    if (refresh.disabled) return;
    renderProjects();
    if (!force && !autoRefresh()) {
      renderList();
      return;
    }
    if (!force && checked && Date.now() - checked < maxAge) {
      renderList();
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    refresh.disabled = true;
    renderList();
    try {
      const response = await window.juberRequest(
        "https://api.github.com/users/CodeWithJuber/repos?type=owner&sort=pushed&per_page=30",
        {
          signal: controller.signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
          cache: "no-cache",
        }
      );
      if (!response.ok) throw new Error("GitHub unavailable");
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("Missing repository list");
      const items = data
        .filter((repo) => repo?.private === false && repo.owner?.login === "CodeWithJuber")
        .map((repo) => ({
          name: repo.name,
          language: repo.language || "",
          stars: repo.stargazers_count,
          pushed: repo.pushed_at,
        }))
        .filter(valid);
      if (data.length && !items.length) throw new Error("Invalid repository list");
      rows = items;
      checked = Date.now();
      showLatest();
      unavailable = false;
      savePref("repos", JSON.stringify({ at: checked, rows }));
    } catch {
      unavailable = true;
    } finally {
      clearTimeout(timer);
      refresh.disabled = false;
      renderList();
      renderProjects();
    }
  }
  refresh.addEventListener("click", () => update(true));
  // The initial welcome screen makes no GitHub requests. Choosing a developer
  // view opts into the same project activity shown in Projects.
  document.querySelector("#visitor").addEventListener("change", event => {
    if (event.target.value === "developer" && autoRefresh()) update();
  });
  filter.addEventListener("input", renderList);
  sort.addEventListener("change", renderList);
  const checkVisible = () => {
    if (!document.hidden && work.classList.contains("active") && !work.classList.contains("showcase-open"))
      update();
  };
  document.addEventListener("visibilitychange", checkVisible);
  window.addEventListener("online", checkVisible);
  setInterval(checkVisible, maxAge);

  return {
    remember,
    syncPreferences() {
      renderHome();
      renderList();
      if (window.appHash() === "#files/recent" || window.appHash() === "#files") {
        window.openFiles(document.querySelector("#files"), window.appHash().split("/").slice(1), readPref("drawings"));
      }
      if (autoRefresh() && work.classList.contains("active") && !work.classList.contains("showcase-open")) update();
    },
    projects(id) {
      feed.hidden = id !== "repos";
      work.classList.toggle("browsing-repos", !feed.hidden);
      if (!work.classList.contains("showcase-open")) update();
    },
  };
};
