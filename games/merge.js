window.JuberGames.register('merge', function mount(game, { record, complete }) {
  game.innerHTML = `<p>In Juber’s Math Lab, use all four numbers. Pick a number, an operator, then another number.</p>
<div class="score"><span class="round"></span><strong class="target"></strong></div>
<div class="numbers" role="group" aria-label="Numbers"></div>
<div class="operators" role="group" aria-label="Operations">
  <button type="button" aria-label="Add">+</button><button type="button" aria-label="Subtract">−</button>
  <button type="button" aria-label="Multiply">×</button><button type="button" aria-label="Divide">÷</button>
</div>
<p class="message" role="status"></p>
<div class="game-buttons">
  <button type="button" class="button undo">Undo</button>
  <button type="button" class="button reset">Restart</button>
  <button type="button" class="button hint">Hint</button>
  <button type="button" class="button primary next" hidden>Next round →</button>
</div>`;
  const board = game.querySelector(".numbers");
  const buttons = [...game.querySelectorAll(".operators button")];
  const message = game.querySelector(".message");
  const undo = game.querySelector(".undo");
  const hint = game.querySelector(".hint");
  const next = game.querySelector(".next");
  const fallback = [
    [[9, 2, 6, 4], 42],
    [[4, 5, 8, 2], 54],
    [[7, 8, 3, 5], 36],
    [[9, 9, 2, 4], 45],
    [[8, 7, 6, 3], 21],
  ];
  const rounds = [];
  let round = 0;
  let numbers, target, history, selected, operator;

  function combine(values, left, op, right) {
    const a = values[left],
      b = values[right];
    const value = { "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[op];
    if (!Number.isInteger(value) || value < 1) return null;
    return [...values.filter((_, i) => i !== left && i !== right), value];
  }

  function makeRounds() {
    rounds.splice(0, rounds.length, [[2, 3, 4, 5], 24]);
    const key = (tiles, goal) => [...tiles].sort((a, b) => a - b).join(",") + "/" + goal;
    const seen = new Set([key(...rounds[0])]);
    // Construct a solution first, so every generated target is reachable.
    for (let attempt = 0; rounds.length < 6 && attempt < 200; attempt++) {
      const tiles = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 9));
      let values = [...tiles];
      while (values.length > 1) {
        const left = Math.floor(Math.random() * values.length);
        let right = Math.floor(Math.random() * (values.length - 1));
        if (right >= left) right++;
        values = combine(values, left, Math.random() < .5 ? "+" : "×", right);
      }
      const goal = values[0];
      const id = key(tiles, goal);
      if (goal < 12 || goal > 99 || seen.has(id)) continue;
      seen.add(id);
      rounds.push([tiles, goal]);
    }
    for (const candidate of fallback) {
      if (rounds.length === 6) break;
      const id = key(...candidate);
      if (!seen.has(id)) {
        seen.add(id);
        rounds.push(candidate);
      }
    }
  }

  // Only four tiles, so hints can check every remaining move, including both division orders.
  function solve(values) {
    if (values.length === 1) return values[0] === target;
    for (const op of ["×", "+", "−", "÷"]) {
      for (let i = 0; i < values.length; i++) {
        for (let j = 0; j < values.length; j++) {
          if (i === j) continue;
          const result = combine(values, i, op, j);
          if (result && solve(result)) return values[i] + " " + op + " " + values[j];
        }
      }
    }
    return false;
  }

  function render(text = "") {
    const end = numbers.length === 1;
    const won = end && numbers[0] === target;
    game.classList.toggle("won", won);
    record((round + Number(won)) * 100);
    game.querySelector(".target").textContent = "Target " + target;
    game.querySelector(".round").textContent = "Round " + (round + 1) + " / " + rounds.length;
    if (board.childElementCount !== numbers.length) {
      board.replaceChildren(
        ...numbers.map((value, i) => {
          const tile = document.createElement("button");
          tile.type = "button";
          tile.textContent = value;
          tile.addEventListener("click", () => pick(i));
          return tile;
        }),
      );
    }
    [...board.children].forEach((tile, i) => {
      tile.setAttribute("aria-pressed", String(i === selected));
      tile.disabled = end;
    });
    buttons.forEach((button) => {
      button.disabled = selected === null;
      button.setAttribute("aria-pressed", String(button.textContent === operator));
    });
    undo.disabled = !history.length;
    hint.hidden = won;
    next.hidden = !won;
    next.textContent = round === rounds.length - 1 ? "Play again" : "Next round →";
    message.textContent = won
      ? round === rounds.length - 1
        ? "All six puzzles solved!"
        : "Exactly " + target + "! Round solved."
      : end
        ? "You made " + numbers[0] + ". Undo the last move and try again."
        : text;
    if (won) complete();
    if (end) (won ? next : undo).focus();
  }

  function pick(index) {
    if (!operator || selected === index) {
      selected = selected === index ? null : index;
      operator = null;
      render(selected === null ? "" : "Choose an operator.");
      return;
    }
    const result = combine(numbers, selected, operator, index);
    if (!result) {
      message.textContent = "Use positive whole numbers. Try another operation.";
      return;
    }
    const equation = numbers[selected] + " " + operator + " " + numbers[index] + " = " + result.at(-1);
    history.push(numbers);
    numbers = result;
    selected = operator = null;
    render(equation);
    if (numbers.length > 1) board.firstElementChild?.focus({ preventScroll: true });
  }

  function start() {
    [numbers, target] = rounds[round];
    history = [];
    selected = operator = null;
    board.replaceChildren();
    render("Pick your first number.");
  }
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      operator = button.textContent;
      render(numbers[selected] + " " + operator + " …");
    }),
  );
  undo.addEventListener("click", () => {
    numbers = history.pop() || numbers;
    selected = operator = null;
    render("Last move undone.");
  });
  hint.addEventListener("click", () => {
    const move = solve(numbers);
    selected = operator = null;
    render(typeof move === "string" ? "Try " + move + "." : "No solution from here. Undo your last move.");
  });
  game.querySelector(".reset").addEventListener("click", start);
  next.addEventListener("click", () => {
    round = (round + 1) % rounds.length;
    if (round === 0) makeRounds();
    start();
    board.firstElementChild?.focus({ preventScroll: true });
  });
  makeRounds();
  start();
});
