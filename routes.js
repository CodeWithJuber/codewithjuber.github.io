// Public windows only. Private folder names and saved notes never enter the sitemap.
const publicWindows = {
  top: ["Juber Shaikh | Full-Stack Engineer & Hostlelo Founder", "Explore Juber Shaikh’s software and research projects in Dubai, including ForgeKit, Mizan, Mizan Mind and BurhanKit. Try Math Lab and nine browser games."],
  work: ["Projects", "Explore interactive demonstrations of Juber Shaikh’s developer tools and research projects."],
  "work/forgekit": ["ForgeKit", "Trace a code change through dependencies, then check public pull requests, GitHub Actions and npm activity."],
  "work/mizan": ["Mizan", "Explore a permissions simulator and experiment with Arabic and Urdu letter transliteration."],
  "work/mizan/atlas": ["Research Atlas", "Trace the Arabic root ر ح م through three related forms, with transliterations and links to the Quranic Arabic Corpus."],
  "work/mizan-mind": ["Mizan Mind", "Compare approaches to questions about software and data using an interactive reasoning example."],
  "work/burhankit": ["BurhanKit", "Build a research plan and see how evidence and verification fit together."],
  "work/repos": ["GitHub projects", "Filter CodeWithJuber repositories by language, stars and latest public activity."],
  lab: ["Math Lab", "Explore patterns with adjustable curves, orbital paths, seeds and a visible lattice point experiment."],
  "lab/visibility": ["Visible lattice points", "Move a slider, inspect sight lines and see how many grid points are hidden behind nearer points."],
  "lab/souvenir": ["Mathematical keepsake", "Turn a phrase into a geometric print in your browser. Save the formula and seed as an SVG or PNG without uploading your text."],
  arcade: ["Arcade", "Play nine browser games for problem solving, attention and teamwork. Scores stay in this browser."],
  "arcade/teams": ["Team Relay", "Pass one device between two teams in a short collaborative challenge."],
  "arcade/pulse": ["Pulse Runner", "Time jumps across rooftops and try to beat your best run."],
  "arcade/orbit": ["Orbit Shift", "Switch orbits to avoid obstacles in a game of spatial awareness."],
  "arcade/debug": ["Bug Hunt", "Read short code samples, find a faulty line and check the explanation."],
  "arcade/focus": ["Signal Switch", "Adapt to changing rules in a quick attention game."],
  "arcade/empathy": ["Reply Lab", "Explore how different replies change an everyday conversation."],
  "arcade/lights": ["Circuit Flip", "Plan a sequence of switches to light a connected grid."],
  "arcade/memory": ["Pixel Pairs", "Remember the tiles and uncover matching pairs."],
  "arcade/merge": ["Number Merge", "Combine numbers with arithmetic operations to reach a target."],
  terminal: ["Terminal", "Explore Juber Shaikh’s experience, skills and projects through a browser-based command line."],
  calendar: ["Activity calendar", "Explore recent public GitHub events for CodeWithJuber by day and repository."],
  experience: ["Engineering experience", "Juber Shaikh’s engineering work in travel, healthcare, financial software and hosting infrastructure."],
  writing: ["Writing", "Read essays and engineering notes on autonomous software, feedback and measuring developer tools."],
  evidence: ["Recognition", "Read selected LinkedIn recommendations and team feedback about Juber Shaikh’s engineering work."],
  contact: ["Contact", "Contact Juber Shaikh, a full-stack engineer and founder of Hostlelo based in Dubai."],
  journey: ["About Juber", "From Sikar and Mumbai to Dubai, follow Juber Shaikh’s path through music, engineering and founding Hostlelo."],
  files: ["Files", "Browse projects, notes, research, saved Math Lab drawings and games in JuberOS."],
  "files/projects": ["Project files", "Browse links to software by Juber Shaikh and open working demonstrations."],
  "files/research": ["Research files", "Find source material and research notes for Juber Shaikh’s software and language projects."],
  "files/games": ["Game library", "Find the nine JuberOS games and open them from Files."],
  "files/links": ["Profile links", "Explore Juber Shaikh’s public profiles and the Hostlelo community."],
  "files/favorites": ["Favorites", "Reopen projects and research links you starred on this device."],
  "files/drawings": ["My drawings", "Reopen mathematical artwork you saved on this device."],
  "files/notes": ["My notes", "Write and organize personal notes in this browser."],
  "files/trash": ["Deleted items", "Review and restore personal folders and notes deleted on this device."],
  "files/recent": ["Recent apps", "Reopen your latest JuberOS activities from this browser."]
};
if (typeof module !== "undefined") module.exports = publicWindows;
else {
  // Keep the initial reading layout from flashing while desktop scripts load.
  document.documentElement.classList.add("os-start");
  window.setTimeout(() => document.documentElement.classList.remove("os-start"), 3000);
  const root = new URL(".", document.currentScript.src);
  const web = root.protocol !== "file:";
  if (web) {
    const base = document.createElement("base");
    base.href = root.href;
    document.head.prepend(base);
  }
  const known = name => Object.hasOwn(publicWindows, name);
  const path = name => name === "top" ? "" : name + "/";
  function copyWord(url, key) {
    const word = new URLSearchParams(location.search).get("word");
    if (key === "work/mizan/atlas" && ["rahma","rahman","rahim"].includes(word)) url.searchParams.set("word", word);
  }
  const publicName = name => known(name) ? name : known(name.split("/")[0]) ? name.split("/")[0] : "top";
  window.appHash = () => {
    if (location.hash) return location.hash;
    const slug = location.pathname.slice(root.pathname.length).replace(/\/$/, "");
    return known(slug) ? "#" + slug : "";
  };
  window.shareWindow = (name, curve) => {
    const key = publicName(name);
    const url = web ? new URL(path(key), root) : new URL(location.href);
    if (!web) url.hash = key;
    if (curve) url.hash = curve;
    copyWord(url, key);
    return url;
  };
  window.updateWindowMeta = name => {
    const key = publicName(name);
    const [label, description] = publicWindows[key];
    const title = key === "top" ? label : label + " | Juber Shaikh";
    const canonical = "https://jubershaikh.com/" + path(key);
    document.title = title;
    for (const el of document.querySelectorAll('meta[property="og:title"], meta[name="twitter:title"]')) el.content = title;
    for (const el of document.querySelectorAll('meta[property="og:description"], meta[name="twitter:description"], meta[name="description"]')) el.content = description;
    document.querySelector('meta[property="og:url"]').content = canonical;
    document.querySelector('link[rel="canonical"]').href = canonical;
    if (!web) return;
    const url = new URL(path(key), root);
    copyWord(url, key);
    if (!known(name)) url.hash = name;
    if (key === "lab/visibility") {
      const grid = new URLSearchParams(location.search).get("grid");
      if (/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(grid)) url.searchParams.set("grid", grid);
    }
    if (name === "top" && location.hash === "#top") url.hash = "top";
    if (location.href !== url.href) history.replaceState(null, "", url);
  };
}
