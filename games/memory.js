window.JuberGames.register('memory', function mount(root, { signal, record, complete, motion }) {
  root.innerHTML = `<style>
  .pairs-board{display:grid;grid-template-columns:repeat(4,minmax(42px,65px));gap:7px;justify-content:center;margin:12px auto}.pairs-tile{aspect-ratio:1;border:2px solid #6653a3;border-radius:12px;background:linear-gradient(145deg,#a491f2,#7058c6);box-shadow:0 3px #493882;color:white;font-size:1.65rem;cursor:pointer;transition:transform .15s}.pairs-tile:enabled:hover{transform:translateY(-2px)}.pairs-tile[aria-pressed=true],.pairs-tile:disabled{background:#fff7ee;box-shadow:0 3px #bcb0cf}.pairs-tile:disabled{opacity:.6}.pairs-tile[aria-pressed=true] svg{animation:pairs-pop .2s ease-out}@keyframes pairs-pop{from{transform:scale(.6);opacity:.4}to{transform:scale(1);opacity:1}}.pairs-tile:focus-visible{outline:3px solid #ff9d67;outline-offset:2px}@media(prefers-reduced-motion:reduce){.pairs-tile{transition:none}.pairs-tile[aria-pressed=true] svg{animation:none}}
  </style><p class="game-help">Find eight pairs in Juber’s idea box. Look for the balance inspired by Mizan Mind.</p><div class="pairs-board" role="group" aria-label="Memory tiles"></div><p class="game-status" role="status"></p><div class="game-controls"><button type="button" class="game-key pairs-restart">Shuffle &amp; play again</button></div>`;
  const faces = [
    ["#ff6b82", ["000002200", "000020000", "022200220", "222220222", "222220222", "022200220"]],
    ["#ff8b80", ["000222000", "022222220", "222222222", "201222102", "001111100", "001111100"]],
    ["#51dbc1", ["000020000", "022222220", "020020020", "220020022", "222020222", "000222000"]],
    ["#b99aff", ["022000220", "222202222", "222222222", "022222220", "002222200", "000220000"]],
    ["#ffc578", ["000222000", "022222220", "222222222", "022222220", "002222200", "220000022"]],
    ["#ffe785", ["000202000", "002222200", "222121222", "002222200", "000202000", "000030000"]],
    ["#9b96ff", ["020000020", "002000200", "022222220", "220222022", "222222222", "020200202"]],
    ["#9ce7ff", ["000222000", "002222200", "022222220", "222222222", "222222222", "022222220"]],
  ];
  function art(index) {
    const [color, rows] = faces[index];
    return `<svg aria-hidden="true" viewBox="0 0 9 6" shape-rendering="crispEdges" width="70%" height="70%">${rows.map((row, y) => [...row].map((v, x) => (v === "0" ? "" : `<rect x="${x}" y="${y}" width="1" height="1" fill="${v === "2" ? color : v === "1" ? "#fff8ee" : "#6bcf9f"}"/>`)).join("")).join("")}</svg>`;
  }
  const labels = ["cherries", "mushroom", "balance", "heart", "planet", "flower", "alien", "cloud"];
  const board = root.querySelector(".pairs-board");
  const status = root.querySelector(".game-status");
  let tiles, first, locked, moves, matched, timeout;
  function start() {
    clearTimeout(timeout);
    first = null;
    locked = false;
    moves = matched = 0;
    tiles = [...faces.keys(), ...faces.keys()];
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    board.replaceChildren();
    record(0);
    status.textContent = "Choose a tile to begin.";
    tiles.forEach((face, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pairs-tile";
      button.textContent = "?";
      button.setAttribute("aria-label", `Hidden tile ${index + 1}`);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => reveal(button, face, index), { signal });
      board.append(button);
    });
  }
  function reveal(button, face, index) {
    if (locked || button.disabled || first?.index === index) return;
    button.innerHTML = art(face);
    button.setAttribute("aria-label", labels[face]);
    button.setAttribute("aria-pressed", "true");
    if (!first) {
      first = { button, face, index };
      status.textContent = "Find its matching tile.";
      return;
    }
    moves++;
    if (first.face === face) {
      first.button.disabled = button.disabled = true;
      matched++;
      if (matched === 8) complete();
      first = null;
      const score = Math.max(1, matched * 100 - Math.max(0, moves - matched) * 5);
      record(score);
      status.textContent =
        matched === 8 ? `All pairs found in ${moves} turns!` : `Pair found! ${matched} of 8 matched.`;
    } else {
      locked = true;
      const previous = first.button;
      first = null;
      status.textContent = "Not a match. Try again.";
      timeout = setTimeout(
        () => {
          for (const tile of [previous, button]) {
            tile.textContent = "?";
            tile.setAttribute("aria-label", `Hidden tile ${[...board.children].indexOf(tile) + 1}`);
            tile.setAttribute("aria-pressed", "false");
          }
          locked = false;
        },
        motion.matches ? 500 : 850,
      );
    }
  }
  root.querySelector(".pairs-restart").addEventListener("click", start, { signal });
  signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
  start();
});
