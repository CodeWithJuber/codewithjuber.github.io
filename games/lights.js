window.JuberGames.register('lights', function mount(root, { signal, record, complete }) {
  root.innerHTML = `<style>
  .circuit-board{display:grid;grid-template-columns:repeat(4,minmax(42px,62px));gap:7px;justify-content:center;margin:12px auto}.circuit-cell{aspect-ratio:1;border:2px solid #39345f;border-radius:11px;background:#29243e;box-shadow:0 3px #171428;cursor:pointer}.circuit-cell:before{content:'';display:block;width:43%;aspect-ratio:1;margin:auto;border-radius:50%;background:#52496c;box-shadow:0 0 0 3px #1c1931}.circuit-cell[aria-pressed=true]{background:#3d3265;border-color:#8670c8}.circuit-cell[aria-pressed=true]:before{background:#8dffce;box-shadow:0 0 0 3px #4e987f,0 0 16px #76ffd5}.circuit-cell:focus-visible{outline:3px solid #ffad72;outline-offset:2px}.circuit-level{text-align:center;font-weight:700;margin:0}
  </style><p class="game-help">Light up the Hostlelo circuit. Each tap flips its neighboring nodes too.</p><p class="circuit-level"></p><div class="circuit-board" role="group" aria-label="Circuit nodes"></div><p class="game-status" role="status"></p><div class="game-controls"><button type="button" class="game-key circuit-undo">Undo</button><button type="button" class="game-key circuit-reset">Restart</button><button type="button" class="game-key circuit-hint">Hint</button><button type="button" class="game-key circuit-next" hidden>Next circuit →</button></div>`;
  const board = root.querySelector(".circuit-board"),
    status = root.querySelector(".game-status"),
    next = root.querySelector(".circuit-next"),
    undo = root.querySelector(".circuit-undo");
  let cells,
    initial,
    history,
    solution,
    initialSolution,
    level = 1,
    moves;
  const mask = (i) => {
    const row = Math.floor(i / 4),
      col = i % 4;
    return [
      i,
      ...(row ? [i - 4] : []),
      ...(row < 3 ? [i + 4] : []),
      ...(col ? [i - 1] : []),
      ...(col < 3 ? [i + 1] : []),
    ];
  };
  const flip = (state, i) =>
    mask(i).forEach((n) => {
      state[n] = !state[n];
    });
  function render(text) {
    const won = cells.every(Boolean);
    root.querySelector(".circuit-level").textContent =
      `Circuit ${level} · ${moves} ${moves === 1 ? "move" : "moves"}`;
    next.hidden = !won;
    undo.disabled = !history.length;
    [...board.children].forEach((button, i) => {
      button.setAttribute("aria-pressed", String(cells[i]));
      button.setAttribute(
        "aria-label",
        `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}, ${cells[i] ? "lit" : "unlit"}`,
      );
    });
    status.textContent = won ? "Circuit complete! All nodes are lit." : text;
    if (won) { record(Math.max(1, level * 100 - moves)); complete(); }
  }
  function start() {
    cells = Array(16).fill(true);
    const steps = Math.min(4 + level, 14);
    const indices = Array.from({ length: 16 }, (_, i) => i);
    for (let i = 15; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    solution = new Set(indices.slice(0, steps));
    solution.forEach((i) => flip(cells, i));
    if (cells.every(Boolean)) {
      flip(cells, 0);
      solution.has(0) ? solution.delete(0) : solution.add(0);
    }
    initialSolution = new Set(solution);
    initial = [...cells];
    history = [];
    moves = 0;
    record(0);
    render("Choose a node.");
  }
  for (let i = 0; i < 16; i++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "circuit-cell";
    button.addEventListener(
      "click",
      () => {
        if (cells.every(Boolean)) return;
        history.push({ cells: [...cells], solution: new Set(solution) });
        flip(cells, i);
        solution.has(i) ? solution.delete(i) : solution.add(i);
        moves++;
        render("");
      },
      { signal },
    );
    board.append(button);
  }
  undo.addEventListener(
    "click",
    () => {
      if (!history.length) return;
      const previous = history.pop();
      cells = previous.cells;
      solution = previous.solution;
      moves = Math.max(0, moves - 1);
      render("Move undone.");
    },
    { signal },
  );
  root.querySelector(".circuit-reset").addEventListener(
    "click",
    () => {
      cells = [...initial];
      solution = new Set(initialSolution);
      history = [];
      moves = 0;
      record(0);
      render("Circuit restarted.");
    },
    { signal },
  );
  root.querySelector(".circuit-hint").addEventListener(
    "click",
    () => {
      const i = solution.values().next().value;
      status.textContent =
        i === undefined ? "All nodes are lit." : `Try row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}.`;
    },
    { signal },
  );
  next.addEventListener(
    "click",
    () => {
      level++;
      start();
      board.firstElementChild.focus();
    },
    { signal },
  );
  start();
});
