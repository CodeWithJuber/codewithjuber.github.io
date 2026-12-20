// Guest keeps the original score keys, including stars earned before player profiles.
window.setupPlayers = ({ readPref, savePref, games, changePlayer, gameId }) => {
  const dialog = document.querySelector(".players");
  const edit = document.querySelector(".player-button");
  const field = dialog.querySelector("input");
  const recent = dialog.querySelector(".player-list");
  const clean = name => typeof name === "string" ? name.trim().replace(/\s+/gu, " ").slice(0, 24) : "";
  const key = name => name.normalize("NFC").toLowerCase();
  const scoreKey = (id, name) => (name ? "player-" + key(name) + "/" : "") + "best-" + id;
  let current = clean(readPref("player"));
  let players = [];
  try {
    const names = JSON.parse(readPref("recent-players"));
    if (Array.isArray(names)) players = names.slice(0, 8).map(clean).filter(Boolean);
  } catch { /* Invalid history doesn't affect the current player. */ }

  function render() {
    edit.querySelector("span").textContent = current || "Add name";
    edit.title = current ? "Switch player · " + current : "Add a player name";
    document.querySelector(".game-footer .byline").textContent = current ? "Playing as " + current : "By Juber Shaikh";
  }
  function select(name) {
    const switched = key(name) !== key(current);
    current = name;
    savePref("player", current);
    if (name) {
      players = [name, ...players.filter(item => key(item) !== key(name))].slice(0, 8);
      savePref("recent-players", JSON.stringify(players));
    }
    dialog.close();
    render();
    if (switched) changePlayer();
  }
  edit.hidden = !dialog.showModal;
  edit.addEventListener("click", () => {
    dialog.querySelector(".switch-warning").hidden = !gameId();
    field.setCustomValidity("");
    field.value = current;
    recent.replaceChildren();
    for (const name of [...players, ""]) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-pressed", String(key(current) === key(name)));
      const label = document.createElement("span");
      label.textContent = name || "Play as guest";
      const count = [...games].filter(([id, game]) => Number(readPref(scoreKey(id, name))) >= Number(game.dataset.goal)).length;
      const stars = document.createElement("small");
      stars.textContent = count + " / " + games.size + " stars";
      button.append(label, stars);
      button.addEventListener("click", () => select(name));
      recent.append(button);
    }
    dialog.showModal();
    field.focus();
    field.select();
  });
  dialog.querySelector(".prefs-head button").addEventListener("click", () => dialog.close());
  field.addEventListener("input", () => field.setCustomValidity(""));
  dialog.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    const name = clean(field.value);
    if (!name) {
      field.setCustomValidity("Enter a name or choose Play as guest.");
      field.reportValidity();
      return;
    }
    select(name);
  });
  render();
  return { name: () => current, scoreKey: id => scoreKey(id, current) };
};
