window.setupVisit = function ({ motion }) {
  const body = document.body;
  const hero = document.querySelector(".hero-copy");
  const launcher = document.querySelector(".phone-launcher");
  const selector = document.querySelector("#visitor");
  const dock = document.querySelector(".shortcuts");
  const appLinks = [...dock.querySelectorAll("a")];
  for (const link of appLinks) link.dataset.caption = link.textContent.trim();
  const actions = hero.querySelector(".actions");
  const defaultActions = [...actions.children];
  const profile = hero.querySelector(".profile-more");
  const intro = hero.querySelector(".intro");
  const standard = intro.innerHTML;
  const views = {
    recruiter: {
      intro: "I work on Emirates Skywards at TCS in Dubai and run Hostlelo. Explore my engineering work, team feedback and résumé.",
      first: ["experience","Experience"], next: ["evidence","Recognition"],
      apps: ["experience","evidence","work","contact","arcade"]
    },
    client: {
      intro: "I started Hostlelo in 2017. I build hosting infrastructure, developer tools and software for web applications.",
      first: ["work","See projects"], next: ["contact","Contact me"],
      apps: ["work","contact","evidence","experience","files"]
    },
    developer: {
      intro: "I build tools for working with code and research. Try the ForgeKit demo, explore the grid in Math Lab or open a terminal.",
      first: ["terminal","Open Terminal"], next: ["lab/visibility","Math Lab"],
      apps: ["terminal","work","lab","calendar","writing"]
    }
  };
  const picker = document.createElement("div");
  picker.className = "visitor-panel";
  picker.innerHTML = '<div class="visitor-line"><strong>What brings you here?</strong><button type="button" data-role="skip">Skip</button></div><div class="visitor-options"><button type="button" data-role="recruiter">Recruiter</button><button type="button" data-role="client">Client</button><button type="button" data-role="developer">Developer</button></div>';
  const preferences = document.createElement("button");
  preferences.type = "button";
  preferences.className = "visitor-change";
  preferences.addEventListener("click", () => select("ask"));
  function select(role) {
    selector.value = role;
    selector.dispatchEvent(new Event("change", { bubbles: true }));
  }
  picker.addEventListener("click", event => {
    const role = event.target.closest("[data-role]")?.dataset.role;
    if (role) select(role);
  });
  function linkFor([route, title], primary) {
    const link = document.createElement("a");
    link.className = primary ? "button primary" : "button";
    link.href = "#" + route;
    link.textContent = title;
    return link;
  }
  const phoneApps = [...launcher.querySelectorAll(".phone-grid a, .phone-dock a")];
  const grid = launcher.querySelector(".phone-grid");
  const bottom = launcher.querySelector(".phone-dock");
  let previous = "";
  function sync() {
    const role = selector.value;
    const mobile = body.classList.contains("handheld");
    if (previous === role + mobile) return;
    previous = role + mobile;
    const view = Object.hasOwn(views,role) ? views[role] : null;
    body.dataset.visitor = role;
    if (mobile) launcher.querySelector(".featured-game").before(picker);
    else actions.after(picker);
    picker.hidden = role !== "ask";
    preferences.hidden = !view;
    preferences.textContent = view ? selector.selectedOptions[0].textContent + " view · Change" : "";
    if (mobile) profile.after(preferences);
    else picker.after(preferences);
    if (view) {
      intro.textContent = view.intro;
      actions.replaceChildren(linkFor(view.first, true),linkFor(view.next, false));
      profile.href = "#" + view.first[0];
      profile.textContent = view.first[1] + " ›";
    } else {
      intro.innerHTML = standard;
      actions.replaceChildren(...defaultActions);
      profile.href = "#journey";
      profile.textContent = "About me ›";
    }
    const order = ["top", ...(view?.apps || [])];
    const rank = link => {
      const i = order.indexOf(link.hash.slice(1));
      return i < 0 ? order.length : i;
    };
    const sorted = links => [...links].sort((a,b) => rank(a)-rank(b));
    dock.append(...sorted(appLinks));
    const ordered = sorted(phoneApps);
    grid.prepend(...ordered.slice(0,8));
    bottom.replaceChildren(...ordered.slice(8));
  }
  document.addEventListener("juberdisplaychange", sync);
  // The guide never locks the page or advances without a visitor action.
  const cat = document.querySelector(".pet");
  const tip = document.createElement("aside");
  tip.className = "tour-tip";
  tip.hidden = true;
  tip.setAttribute("aria-label", "JuberOS tour");
  tip.innerHTML = '<div><small></small><p aria-live="polite"></p></div><div><button type="button" class="tour-exit">End tour</button><button type="button" class="tour-next"></button></div>';
  body.append(tip);
  const steps = [
    ["work/forgekit","See which files a change touches. Below the demo you can check the public repository."],
    ["lab/visibility","Pick a dot. A nearer point on the same line can hide it from view."],
    ["terminal","Type skills or hire, or just tap an example."],
    ["arcade/teams","Pass the device between two teams for a quick warm-up."],
    ["contact","Here’s where you can reach Juber or find Hostlelo."]
  ];
  let step = -1;
  function stop() { tip.hidden = true; step = -1; }
  function guide() {
    tip.hidden = false;
    tip.querySelector("small").textContent = step < 0 ? "Desktop guide" : "Stop " + (step + 1) + " of " + steps.length;
    tip.querySelector("p").textContent = steps[step]?.[1] || "Want a tour? I’ll show you the projects, Math Lab and a few more stops.";
    tip.querySelector(".tour-next").textContent = step < 0 ? "Show me" : step === steps.length - 1 ? "Finish" : "Next →";
    if (!motion.matches) tip.animate?.([{ opacity:0, translate:"0 6px" },{ opacity:1, translate:"0 0" }], {duration:180});
  }
  cat.title = "Pet the cat for a guided tour";
  cat.addEventListener("click", e => {
    if (!e.isTrusted) return;
    if (tip.hidden) guide();
    else stop();
  });
  tip.querySelector(".tour-next").addEventListener("click", () => {
    step++;
    if (!steps[step]) return stop();
    location.hash = steps[step][0];
    guide();
  });
  tip.querySelector(".tour-exit").addEventListener("click", stop);
  document.addEventListener("keydown", event => {
    if (!tip.hidden && event.key === "Escape" && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      stop();
    }
  }, true);
  document.addEventListener("click", event => {
    if (!tip.hidden && !tip.contains(event.target) && !cat.contains(event.target)) stop();
  });
};
