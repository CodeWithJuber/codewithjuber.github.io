window.JuberGames.register('teams', function mount(root, { signal, record, complete, playerName = "" }) {
  const questions = [
    ["What is 12 × 8?", ["86", "96", "108"], 1, "12 × 8 = 96"],
    ["Which JavaScript value is an array?", ["{ }", "[ ]", "( )"], 1, "Square brackets create an array."],
    [
      "A test takes 80 ms instead of 100 ms. How much shorter is the time?",
      ["10%", "20%", "80%"],
      1,
      "The time fell by 20 ms out of 100 ms.",
    ],
    ["Which number is prime?", ["21", "27", "29"], 2, "29 has exactly two positive factors."],
    ["What does [2, 4, 6].length return?", ["2", "3", "6"], 1, "There are three items."],
    ["What is 2⁵?", ["10", "25", "32"], 2, "2 × 2 × 2 × 2 × 2 = 32."],
    [
      "Which symbol checks strict equality in JavaScript?",
      ["=", "==", "==="],
      2,
      "Triple equals checks value and type.",
    ],
    [
      "A fair coin lands heads with what probability?",
      ["1/2", "1/3", "1/4"],
      0,
      "One of two equally likely outcomes.",
    ],
    [
      "What is the next Fibonacci number? 2, 3, 5, 8, …",
      ["11", "13", "15"],
      1,
      "Add the previous two numbers.",
    ],
    [
      "Which CSS property changes text color?",
      ["color", "font-color", "text-fill"],
      0,
      "The property is color.",
    ],
    ["What is 15% of 200?", ["15", "30", "45"], 1, "10% is 20 and 5% is 10."],
    ["What does Boolean(0) return?", ["true", "false", "0"], 1, "Zero is a falsy value."],
  ];
  const key = "juberos-team-relay-records";
  let records;
  try {
    records = JSON.parse(localStorage.getItem(key) || "[]");
    records = Array.isArray(records)
      ? records
          .filter(
            (entry) =>
              Array.isArray(entry?.names) &&
              Array.isArray(entry?.scores) &&
              entry.names.length === 2 &&
              entry.scores.length === 2 &&
              entry.names.every((name) => typeof name === "string") &&
              entry.scores.every(Number.isFinite) &&
              typeof entry.winner === "string",
          )
          .slice(0, 8)
      : [];
  } catch {
    records = [];
  }
  const nameKey = "juberos-team-relay-names" + (playerName ? "/" + playerName.normalize("NFC").toLowerCase() : "");
  let savedNames;
  try {
    savedNames = JSON.parse(localStorage.getItem(nameKey) || "null");
  } catch {}
  let names = Array.isArray(savedNames) && savedNames.length === 2 && savedNames.every((name) => typeof name === "string")
    ? savedNames.map((name) => name.trim().slice(0, 24))
    : [String(playerName || "").trim().slice(0, 24) || "Team One", "Team Two"];
  let
    scores = [0, 0],
    order = [],
    turn = 0,
    answered = false;
  root.innerHTML = `<style>.relay{max-width:600px;margin:auto}.relay h3{font:400 2rem/1 var(--block);margin:0}.relay p{margin:.55rem 0;color:var(--muted)}.relay .relay-banner{padding:1rem 1.2rem;border-radius:1rem;background:#201b38;color:#fff;display:flex;justify-content:space-between;gap:.5rem;align-items:center}.relay .relay-banner strong{font:400 1.8rem var(--block);color:#85f5d0}.relay .relay-scores{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;margin:1rem 0}.relay .relay-score{padding:.7rem;border:1px solid var(--line);border-radius:.8rem;background:var(--tint)}.relay .relay-score b{display:block;font:400 1.8rem var(--block);color:var(--accent)}.relay label{display:block;font-size:.85rem;font-weight:650;margin:.7rem 0}.relay input{display:block;width:100%;margin-top:.3rem;padding:.65rem;border:1px solid var(--line);border-radius:.6rem;background:var(--button);color:var(--ink);font:inherit}.relay .relay-choices{display:grid;gap:.5rem;margin:1rem 0}.relay .relay-choice{text-align:left;padding:.75rem 1rem;border:1px solid var(--line);border-radius:.75rem;background:var(--button);color:var(--ink);font:inherit;font-weight:650;cursor:pointer;min-height:44px}.relay .relay-choice:hover,.relay .relay-choice:focus-visible{border-color:var(--accent)}.relay .relay-choice.correct{background:#d2f5e2;color:#144f39}.relay .relay-choice.wrong{background:#ffe0df;color:#722a35}.relay .relay-records{border-top:1px solid var(--line);margin-top:1rem;padding-top:.7rem;font-size:.85rem}.relay .relay-records ol{padding-left:1.3rem}.relay .relay-records li{margin:.25rem 0}.relay .relay-feedback{min-height:1.5em;font-weight:650;color:var(--accent)}.relay .game-controls{justify-content:flex-start}.relay .relay-confirm{padding:.75rem;border:1px solid var(--line);border-radius:.7rem;margin-top:.5rem}@media(max-width:400px){.relay .relay-banner{padding:.7rem}.relay h3{font-size:1.7rem}}</style><div class="relay"><div class="relay-view"></div><div class="relay-records"></div></div>`;
  const view = root.querySelector(".relay-view"),
    history = root.querySelector(".relay-records");
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(records));
    } catch {}
  }
  function drawHistory() {
    history.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = "Local scoreboard";
    history.append(heading);
    if (!records.length) {
      const empty = document.createElement("p");
      empty.textContent = "Completed matches will appear here on this device.";
      history.append(empty);
      return;
    }
    const list = document.createElement("ol");
    records.slice(0, 8).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.names[0]} ${item.scores[0]} – ${item.scores[1]} ${item.names[1]} · ${item.winner}`;
      list.append(li);
    });
    history.append(list);
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "game-key";
    reset.textContent = "Clear scoreboard";
    reset.addEventListener(
      "click",
      () => {
        reset.hidden = true;
        const confirm = document.createElement("div");
        confirm.className = "relay-confirm";
        confirm.textContent = "Remove all saved match results? ";
        const yes = document.createElement("button");
        yes.type = "button";
        yes.className = "game-key";
        yes.textContent = "Yes, clear";
        yes.addEventListener(
          "click",
          () => {
            records = [];
            save();
            drawHistory();
          },
          { signal },
        );
        const no = document.createElement("button");
        no.type = "button";
        no.className = "game-key";
        no.textContent = "Cancel";
        no.addEventListener("click", drawHistory, { signal });
        confirm.append(yes, no);
        history.append(confirm);
      },
      { signal },
    );
    history.append(reset);
  }
  function start() {
    view.innerHTML =
      '<form class="relay-form"><h3>Two teams, one device.</h3><p>Take turns answering six quick maths and code questions each. Pass the device between turns.</p><label>Team one<input name="team-one" maxlength="24" autocomplete="off" enterkeyhint="next" value="Team One"></label><label>Team two<input name="team-two" maxlength="24" autocomplete="off" enterkeyhint="go" value="Team Two"></label><div class="game-controls"><button class="game-key relay-start" type="submit">Start relay →</button></div></form>';
    const fields = [...view.querySelectorAll("input")];
    fields.forEach((field, i) => {
      field.value = names[i];
      field.addEventListener("focus", () => field.select(), { signal });
      field.addEventListener("input", () => fields[1].setCustomValidity(""), { signal });
    });
    fields[0].addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      fields[1].focus();
    }, { signal });
    view.querySelector(".relay-form").addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        names = fields.map((f, i) => f.value.trim().slice(0, 24) || `Team ${i + 1}`);
        if (names[0].normalize("NFC").toLowerCase() === names[1].normalize("NFC").toLowerCase()) {
          fields[1].setCustomValidity("Give each team a different name.");
          fields[1].reportValidity();
          return;
        }
        try { localStorage.setItem(nameKey, JSON.stringify(names)); } catch {}
        scores = [0, 0];
        turn = 0;
        record(0);
        order = [...questions.keys()];
        for (let i = order.length - 1; i > 0; i--) {
          let j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        handoff();
      },
      { signal },
    );
  }
  function scorePanel() {
    const box = document.createElement("div");
    box.className = "relay-scores";
    names.forEach((name, i) => {
      const item = document.createElement("div");
      item.className = "relay-score";
      const label = document.createElement("span");
      label.textContent = name;
      const points = document.createElement("b");
      points.textContent = scores[i];
      item.append(label, points);
      box.append(item);
    });
    return box;
  }
  function handoff() {
    if (turn === 12) {
      finish();
      return;
    }
    view.replaceChildren();
    const banner = document.createElement("div");
    banner.className = "relay-banner";
    const label = document.createElement("span");
    label.textContent = `Question ${turn + 1} of 12`;
    const name = document.createElement("strong");
    name.textContent = names[turn % 2];
    banner.append(label, name);
    const text = document.createElement("p");
    text.textContent = `Pass the device to ${names[turn % 2]}. Ready when you are!`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "game-key";
    button.textContent = "Show my question →";
    button.addEventListener("click", question, { signal });
    view.append(banner, scorePanel(), text, button);
    button.focus();
  }
  function question() {
    answered = false;
    const [prompt, choices, correct, explanation] = questions[order[turn]];
    view.replaceChildren();
    const banner = document.createElement("div");
    banner.className = "relay-banner";
    const label = document.createElement("span");
    label.textContent = `Question ${turn + 1} of 12`;
    const name = document.createElement("strong");
    name.textContent = names[turn % 2];
    banner.append(label, name);
    const heading = document.createElement("h3");
    heading.textContent = prompt;
    heading.style.marginTop = "1rem";
    const group = document.createElement("div");
    group.className = "relay-choices";
    const feedback = document.createElement("p");
    feedback.className = "relay-feedback";
    feedback.setAttribute("role", "status");
    const next = document.createElement("button");
    next.type = "button";
    next.className = "game-key";
    next.hidden = true;
    next.textContent = turn === 11 ? "See final scores →" : "Pass to next team →";
    choices.forEach((choice, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "relay-choice";
      button.textContent = choice;
      button.addEventListener(
        "click",
        () => {
          if (answered) return;
          answered = true;
          if (i === correct) {
            scores[turn % 2] += 10;
            record(scores[0] + scores[1]);
          }
          button.classList.add(i === correct ? "correct" : "wrong");
          group.children[correct].classList.add("correct");
          [...group.children].forEach((b) => (b.disabled = true));
          feedback.textContent = (i === correct ? "Correct! " : "Good try. ") + explanation;
          next.hidden = false;
          next.focus();
        },
        { signal },
      );
      group.append(button);
    });
    next.addEventListener(
      "click",
      () => {
        turn++;
        handoff();
      },
      { signal },
    );
    view.append(banner, heading, group, feedback, next);
  }
  function finish() {
    complete();
    const winner = scores[0] === scores[1] ? "Draw" : `${names[scores[0] > scores[1] ? 0 : 1]} wins`;
    records.unshift({ names: [...names], scores: [...scores], winner });
    records = records.slice(0, 8);
    save();
    drawHistory();
    view.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = winner === "Draw" ? "It’s a draw!" : `${winner}!`;
    const text = document.createElement("p");
    text.textContent = "Relay complete. Thanks for playing together.";
    const replay = document.createElement("button");
    replay.type = "button";
    replay.className = "game-key";
    replay.textContent = "Play again";
    replay.addEventListener("click", start, { signal });
    view.append(heading, scorePanel(), text, replay);
    replay.focus({ preventScroll: true });
  }
  drawHistory();
  start();
});
