// All puzzles are static examples; no user code is executed.
window.JuberGames.register('debug', function mount(root, { signal, record, complete }) {
  const puzzles = [
    {
      goal: "Return the number of items in the list.",
      lines: ['const items = ["a", "b", "c"];', "const count = items.length();", "console.log(count);"],
      bad: 1,
      fix: "const count = items.length;",
      why: "Array length is a property, so it does not need parentheses.",
    },
    {
      goal: "Print 0, 1, 2 exactly once each.",
      lines: ["for (let i = 0; i <= 3; i++) {", "  console.log(i);", "}"],
      bad: 0,
      fix: "for (let i = 0; i < 3; i++) {",
      why: "A strict upper bound stops the loop before it reaches 3.",
    },
    {
      goal: "Add two numbers and print 12.",
      lines: ["const first = 8;", 'const second = "4";', "console.log(first + second);"],
      bad: 1,
      fix: "const second = 4;",
      why: "Adding a string concatenates the values. Use a number for arithmetic.",
    },
    {
      goal: "Keep the original list and make a separate copy.",
      lines: [
        "const original = [1, 2, 3];",
        "const extra = 4;",
        "const copy = original;",
        "copy.push(extra);",
      ],
      bad: 2,
      fix: "const copy = [...original];",
      why: "The spread syntax makes a new array instead of sharing the original.",
    },
    {
      goal: "Find the first even number in the array.",
      lines: [
        "const values = [3, 5, 8, 10];",
        "const even = values.filter(n => n % 2 === 0);",
        "console.log(even);",
      ],
      bad: 1,
      fix: "const even = values.find(n => n % 2 === 0);",
      why: "find returns the first matching value. filter returns an array of matches.",
    },
    {
      goal: "Print the user’s name only if it equals Juber.",
      lines: [
        'const user = { name: "Juber" };',
        'const target = "Juber";',
        "if (user.name = target) {",
        "  console.log(user.name);",
        "}",
      ],
      bad: 2,
      fix: "if (user.name === target) {",
      why: "Triple equals compares values. A single equals assigns a value.",
    },
    {
      goal: "Wait for the profile before displaying it.",
      lines: [
        "async function showProfile() {",
        "  const profile = fetchProfile();",
        "  console.log(profile.name);",
        "}",
      ],
      bad: 1,
      fix: "  const profile = await fetchProfile();",
      why: "Await resolves the promise before reading the profile’s name.",
    },
    {
      goal: "Convert the text to uppercase.",
      lines: [
        "const shout = word => word.toUppercase();",
        'const greeting = shout("hello");',
        "console.log(greeting);",
      ],
      bad: 0,
      fix: "const shout = word => word.toUpperCase();",
      why: "JavaScript method names are case sensitive. The C in toUpperCase is capitalized.",
    },
    {
      goal: "Remove the final item from the array.",
      lines: [
        'const colors = ["red", "blue"];',
        'colors.push("gold");',
        "colors.shift();",
        "console.log(colors);",
      ],
      bad: 2,
      fix: "colors.pop();",
      why: "pop removes the last item. shift removes the first.",
    },
    {
      goal: "Turn JSON text into an object.",
      lines: [
        "const text = '{\"ok\":true}';",
        "const result = JSON.stringify(text);",
        "console.log(result.ok);",
      ],
      bad: 1,
      fix: "const result = JSON.parse(text);",
      why: "JSON.parse reads JSON text. JSON.stringify produces JSON text.",
    },
  ];
  let index = 0,
    score = 0,
    attempts = 0,
    solved = false;
  const style = document.createElement("style");
  style.textContent = `.bug-hunt{max-width:660px;margin:auto}.bug-hunt .bug-top{display:flex;justify-content:space-between;gap:1rem;font-size:.82rem;font-weight:700;color:var(--muted)}.bug-hunt .bug-goal{margin:.55rem 0 1rem;font-weight:650}.bug-hunt .bug-editor{background:#17172e;border:1px solid #48435f;border-radius:1rem;overflow:hidden;color:#f6f1ff;box-shadow:0 8px 20px #100a2526}.bug-hunt .bug-tab{padding:.55rem 1rem;background:#28253e;color:#c9c0e6;font:600 .75rem ui-monospace,monospace;border-bottom:1px solid #ffffff24}.bug-hunt .bug-line{display:flex;align-items:center;width:100%;min-height:40px;text-align:left;color:#e8e3fb;font:500 .84rem/1.5 ui-monospace,monospace;border:0;background:transparent;cursor:pointer}.bug-hunt .bug-line:hover,.bug-hunt .bug-line:focus-visible{background:#7961cf55;outline:2px solid #baabff;outline-offset:-2px}.bug-hunt .bug-line:disabled{cursor:default;opacity:1}.bug-hunt .bug-line .num{width:3rem;flex:none;text-align:center;color:#928ab2;user-select:none}.bug-hunt .bug-line code{white-space:pre-wrap;overflow-wrap:anywhere;padding:.4rem .5rem .4rem 0}.bug-hunt .bug-line.fixed{background:#18574a;color:#baffdf}.bug-hunt .bug-line.wrong{background:#713c51}.bug-hunt .kw{color:#d1aeff}.bug-hunt .str{color:#aaf1b4}.bug-hunt .bug-feedback{min-height:2.8em;margin:.75rem 0;font-size:.9rem;line-height:1.45}.bug-hunt .game-controls{margin-top:.6rem}.bug-hunt .bug-complete{text-align:center;padding:2rem 0}.bug-hunt .bug-complete strong{display:block;font:400 3rem var(--block);color:var(--accent)}@media(max-width:400px){.bug-hunt .bug-line{font-size:.72rem}.bug-hunt .bug-line .num{width:2rem}.bug-hunt .bug-goal{font-size:.9rem}}`;
  const app = document.createElement("div");
  app.className = "bug-hunt";
  root.append(style, app);
  function highlight(code, text) {
    const tokens = /"[^"]*"|'[^']*'|\b(?:const|let|for|if|async|function|await)\b/g;
    let cursor = 0;
    code.replaceChildren();
    for (const match of text.matchAll(tokens)) {
      const span = document.createElement("span");
      span.className = /^['"]/.test(match[0]) ? "str" : "kw";
      span.textContent = match[0];
      code.append(text.slice(cursor, match.index), span);
      cursor = match.index + match[0].length;
    }
    code.append(text.slice(cursor));
  }
  function render() {
    root.closest("#arcade")?.scrollTo(0, 0);
    if (index === puzzles.length) {
      complete();
      app.innerHTML = `<div class="bug-complete"><span>All bugs found</span><strong>${score} / ${puzzles.length * 100}</strong><p class="game-help">Each first try earns 100 points. A second try earns 50.</p><div class="game-controls"><button type="button" class="game-key bug-replay">Play again</button></div></div>`;
      app.querySelector(".bug-replay").addEventListener(
        "click",
        () => {
          for (let i = puzzles.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [puzzles[i], puzzles[j]] = [puzzles[j], puzzles[i]];
          }
          index = score = attempts = 0;
          solved = false;
          record(0);
          render();
        },
        { signal },
      );
      return;
    }
    const puzzle = puzzles[index];
    app.innerHTML = `<div class="bug-top"><span>CASE ${index + 1} / ${puzzles.length}</span><span>Find the buggy line</span></div><p class="bug-goal"></p><div class="bug-editor"><div class="bug-tab">forgekit / example-${String(index + 1).padStart(2, "0")}.js</div><div class="bug-lines" role="group" aria-label="Choose the buggy line"></div></div><p class="bug-feedback" role="status" aria-live="polite">Select a line to investigate.</p><div class="game-controls"><button type="button" class="game-key bug-next" hidden>Next case →</button></div>`;
    app.querySelector(".bug-goal").textContent = puzzle.goal;
    const group = app.querySelector(".bug-lines");
    const feedback = app.querySelector(".bug-feedback");
    const next = app.querySelector(".bug-next");
    puzzle.lines.forEach((line, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bug-line";
      button.innerHTML = `<span class="num" aria-hidden="true">${i + 1}</span><code></code>`;
      highlight(button.querySelector("code"), line);
      button.setAttribute("aria-label", `Line ${i + 1}: ${line.trim()}`);
      button.addEventListener(
        "click",
        () => {
          if (solved) return;
          if (i !== puzzle.bad) {
            attempts++;
            button.classList.add("wrong");
            button.disabled = true;
            button.setAttribute("aria-label", `Line ${i + 1}: ${line.trim()} (already checked)`);
            feedback.textContent = "That line looks fine. Try another.";
            return;
          }
          solved = true;
          score += Math.max(25, 100 - attempts * 50);
          record(score);
          button.classList.add("fixed");
          highlight(button.querySelector("code"), puzzle.fix);
          button.setAttribute("aria-label", `Corrected line ${i + 1}: ${puzzle.fix.trim()}`);
          feedback.textContent = puzzle.why;
          for (const item of group.querySelectorAll("button")) item.disabled = true;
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
        index++;
        attempts = 0;
        solved = false;
        render();
        const first = app.querySelector(".bug-line, .bug-replay");
        first?.focus({ preventScroll: true });
      },
      { signal },
    );
  }
  record(0);
  render();
});
