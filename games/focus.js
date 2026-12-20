window.JuberGames.register('focus', function mount(root, { signal, record, complete }) {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function makeRound(rule) {
    const [color, second, third] = shuffle(["blue", "coral", "mint"]);
    const [shape, other, last] = shuffle(["circle", "square", "triangle"]);
    // Construct the distractors around the rule so there is exactly one solution.
    const target = [color, shape];
    let prompt, pieces;
    if (rule === "shape") {
      prompt = "Choose the shape that is different";
      pieces = [[color, other], [second, other], [third, other]];
    } else if (rule === "color") {
      prompt = "Choose the only " + color + " shape";
      pieces = [[second, shape], [third, other], [second, last]];
    } else {
      prompt = "Choose the " + color + " " + shape;
      pieces = [[second, shape], [color, other], [third, last]];
    }
    return { rule: prompt, answer: target.join("-"), pieces: shuffle([target, ...pieces]) };
  }

  function newGame() {
    return ["match", "match", ...shuffle(["color", "shape", "match", "color", "shape", "match"])].map(makeRound);
  }
  let rounds = newGame();
  let step = 0,
    score = 0,
    tries = 0;
  const app = document.createElement("div");
  app.className = "signal-switch";
  root.append(app);
  const style = document.createElement("style");
  style.textContent = `.signal-switch{max-width:600px;margin:auto}.signal-switch .signal-label{font-size:.78rem;color:var(--accent);font-weight:750;letter-spacing:.08em;text-transform:uppercase}.signal-switch h4{margin:.4rem 0 1rem;font-size:1.3rem;letter-spacing:-.03em}.signal-switch .signal-board{display:grid;grid-template-columns:repeat(4,1fr);gap:.65rem}.signal-switch .signal-tile{min-width:0;min-height:96px;background:#18172e;border:2px solid #55506c;border-radius:1rem;display:grid;place-items:center;cursor:pointer;transition:transform .15s,border-color .15s}.signal-switch .signal-tile:hover,.signal-switch .signal-tile:focus-visible{border-color:#c4b4ff;outline:2px solid #c4b4ff;outline-offset:2px;transform:translateY(-2px)}.signal-switch .signal-tile[aria-pressed=true]{border-color:#87efd1}.signal-switch svg{width:58%;height:auto;max-width:56px;filter:drop-shadow(0 4px 0 #0004)}.signal-switch .signal-feedback{min-height:2.5em;margin:.8rem 0;color:var(--muted);font-size:.92rem}.signal-switch .signal-result{text-align:center;padding:2rem 0}.signal-switch .signal-result strong{display:block;font:400 3rem var(--block);color:var(--accent)}@media(max-width:430px){.signal-switch .signal-board{grid-template-columns:repeat(2,1fr)}.signal-switch .signal-tile{min-height:68px}.signal-switch svg{max-width:42px}}@media(prefers-reduced-motion:reduce){.signal-switch .signal-tile{transition:none}}`;
  root.prepend(style);
  function render() {
    root.closest("#arcade")?.scrollTo(0, 0);
    if (step === rounds.length) {
      complete();
      app.innerHTML = `<div class="signal-result"><p>All rules complete</p><strong>${score} / ${rounds.length * 100}</strong><p class="game-help">Take another turn and see which rule catches your eye.</p><div class="game-controls"><button type="button" class="game-key replay">Play again</button></div></div>`;
      app.querySelector(".replay").addEventListener(
        "click",
        () => {
          rounds = newGame();
          step = score = tries = 0;
          record(0);
          render();
        },
        { signal },
      );
      return;
    }
    const round = rounds[step];
    app.innerHTML = `<p class="signal-label">Signal ${step + 1} / ${rounds.length}</p><h4></h4><p class="game-help">Check the rule each round. A first try earns 100 points.</p><div class="signal-board" role="group" aria-label="Choose a shape"></div><p class="signal-feedback" role="status" aria-live="polite">Choose a tile to begin.</p><div class="game-controls"><button type="button" class="game-key next" hidden>Next rule →</button></div>`;
    app.querySelector("h4").textContent = round.rule;
    const board = app.querySelector(".signal-board"),
      next = app.querySelector(".next");
    let answered = false;
    const palette = { blue: "#82a9ff", coral: "#ff9a86", mint: "#82efcb" };
    const shapes = {
      circle: '<circle cx="32" cy="32" r="22"/>',
      square: '<rect x="10" y="10" width="44" height="44" rx="5"/>',
      triangle: '<path d="M32 7 57 53H7Z"/>',
    };
    round.pieces.forEach(([color, shape]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "signal-tile";
      button.setAttribute("aria-label", color + " " + shape);
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true" style="fill:${palette[color]};stroke:#fff;stroke-width:2">${shapes[shape]}</svg><span aria-hidden="true">${color}</span>`;
      button.addEventListener(
        "click",
        () => {
          if (answered) return;
          if (color + "-" + shape !== round.answer) {
            tries++;
            button.disabled = true;
            app.querySelector(".signal-feedback").textContent = "Have another look at the rule.";
            return;
          }
          answered = true;
          button.setAttribute("aria-pressed", "true");
          score += tries ? 50 : 100;
          record(score);
          app.querySelector(".signal-feedback").textContent = "Found it. Ready for a new rule?";
          next.hidden = false;
          next.focus();
        },
        { signal },
      );
      board.append(button);
    });
    next.addEventListener(
      "click",
      () => {
        step++;
        tries = 0;
        render();
        app.querySelector(".signal-tile, .replay")?.focus({ preventScroll: true });
      },
      { signal },
    );
  }
  record(0);
  render();
});
