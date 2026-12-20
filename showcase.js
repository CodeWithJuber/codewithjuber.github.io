(() => {
  const products = {
    forgekit: {
      name: "ForgeKit",
      subtitle: "Check the impact before you edit",
      tag: "CODE VERIFICATION",
      prompt: "Choose a file to inspect",
      fields: ["price.js", "currency.js", "receipt.js"],
      stages: ["Choose a file", "Trace dependencies", "Review the impact"],
      github: "forgekit",
    },
    mizan: {
      name: "Mizan",
      subtitle: "Give an agent tools with boundaries",
      tag: "PERSONAL AI AGENT",
      prompt: "Choose an agent action",
      fields: ["Read a note", "Edit a note", "Send a note"],
      stages: ["Choose an action", "Check permission", "Record the outcome"],
      github: "mizan",
    },
    "mizan-mind": {
      name: "Mizan Mind",
      subtitle: "Weigh the question before answering",
      tag: "REASONING METHOD",
      prompt: "Choose a question",
      fields: ["What is 8 × 12?", "Which framework fits?", "Did our change help?"],
      stages: ["Understand the goal", "Choose an approach", "Check the answer"],
      github: "mizan-mind",
    },
    burhankit: {
      name: "BurhanKit",
      subtitle: "Follow a claim back to the evidence",
      tag: "RESEARCH TOOLKIT",
      prompt: "Choose a sample observation",
      fields: ["80 ms", "100 ms", "125 ms"],
      stages: ["State the claim", "Compare the data", "Report the limit"],
      github: "burhankit",
    },
  };
  let active;
  const drafts = new Map();
  function saveDraft(browser) {
    if (!active) return;
    drafts.set(active, {
      text: browser.querySelector(".custom-value").value,
      policy: browser.querySelector(".custom-policy").value,
      before: browser.querySelector(".showcase-before").value,
      after: browser.querySelector(".showcase-after").value,
      choice: browser.querySelector(".showcase-select").value,
    });
  }
  function updateFiles(browser, preferred) {
    const select = browser.querySelector(".showcase-select");
    const names = new Set();
    for (const line of browser.querySelector(".custom-value").value.split("\n")) {
      const [name, dependencies = ""] = line.split(":");
      if (name.trim()) names.add(name.trim());
      dependencies.split(",").forEach((value) => {
        if (value.trim()) names.add(value.trim());
      });
    }
    select.replaceChildren(
      ...[...names].map((name) => {
        const option = document.createElement("option");
        option.textContent = name;
        return option;
      })
    );
    if (names.has(preferred)) select.value = preferred;
  }
  function build(section) {
    const cards = section.querySelector(".projects");
    if (!cards || section.querySelector(".showcase-browser")) return;
    for (const [id, product] of Object.entries(products)) {
      const article = section.querySelector("#" + id);
      if (!article) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "showcase-try";
      button.textContent = "Try demo →";
      button.addEventListener("click", () => {
        location.hash = "work/" + id;
      });
      article.append(button);
    }
    const browser = document.createElement("div");
    browser.className = "showcase-browser";
    browser.hidden = true;
    browser.innerHTML =
      '<button class="showcase-back" type="button">← All projects</button><div class="showcase-shell"><div class="showcase-top"><div><p class="showcase-tag"></p><h2></h2><p class="showcase-subtitle"></p><p class="showcase-description"></p></div><a class="showcase-github">View on GitHub ↗</a></div><div class="showcase-scene"><div class="showcase-visual" aria-hidden="true"><div class="showcase-symbol"></div><div class="showcase-stages"></div></div><div class="showcase-console"><p class="showcase-demo-label">INTERACTIVE EXAMPLE</p><label class="showcase-prompt"></label><select class="showcase-select"></select><div class="showcase-measure" hidden><label>Before (ms)<input class="showcase-before" type="number" min="0.01" step="any" value="100"></label><label>After (ms)<input class="showcase-after" type="number" min="0" step="any" value="80"></label></div><button class="showcase-run" type="button"></button><div class="showcase-approval" hidden><button type="button" data-decision="approve">Approve</button><button type="button" data-decision="deny">Deny</button></div><output class="showcase-output" aria-live="polite"></output><p class="showcase-note">Illustrative sample data. This demo runs locally in your browser.</p></div></div></div>';
    section.append(browser);
    browser.querySelector(".showcase-back").addEventListener("click", () => {
      location.hash = "work";
    });
    const custom = document.createElement("div");
    custom.className = "showcase-custom";
    custom.innerHTML =
      '<label class="custom-label"></label><textarea class="custom-value" rows="4" maxlength="2000"></textarea><label class="policy-label" hidden>Permission<select class="custom-policy"><option value="allow">Allow</option><option value="ask">Ask for approval</option><option value="deny">Deny</option></select></label>';
    browser.querySelector(".showcase-run").before(custom);
    const language = document.createElement("div");
    language.className = "showcase-language";
    language.innerHTML = '<h3>Arabic &amp; Urdu letter explorer</h3><p>Try a letter-by-letter approximation. The demo preserves unknown letters and does not infer missing vowels.</p><label>Try a word<input class="language-input" lang="ur" dir="auto" value="سلام" maxlength="120"></label><p class="language-result" role="status" aria-live="polite"></p>';
    browser.querySelector(".showcase-console").append(language);
    const letters = {ا:"a", ب:"b", پ:"p", ت:"t", ٹ:"ṭ", ث:"th", ج:"j", چ:"ch", ح:"ḥ", خ:"kh", د:"d", ڈ:"ḍ", ذ:"dh", ر:"r", ڑ:"ṛ", ز:"z", ژ:"zh", س:"s", ش:"sh", ص:"ṣ", ض:"ḍ", ط:"ṭ", ظ:"ẓ", ع:"ʿ", غ:"gh", ف:"f", ق:"q", ک:"k", ك:"k", گ:"g", ل:"l", م:"m", ن:"n", ں:"n", و:"w", ہ:"h", ه:"h", ھ:"h", ء:"ʾ", ی:"y", ي:"y", ے:"e", ة:"h", آ:"ā"};
    const languageInput = language.querySelector("input");
    const languageResult = language.querySelector(".language-result");
    function transliterate() {
      const text = languageInput.value.normalize("NFC");
      languageResult.textContent = text ? [...text].map(character => letters[character] ?? character).join("") : "Enter text to see its approximate letter sounds.";
    }
    languageInput.addEventListener("input", transliterate);
    transliterate();
    const output = browser.querySelector(".showcase-output");
    output.tabIndex = -1;
    const visual = browser.querySelector(".showcase-stages");
    const approval = browser.querySelector(".showcase-approval");
    const select = browser.querySelector("select");
    function draw(items) {
      visual.replaceChildren(
        ...items.map((text, index) => {
          const node = document.createElement("div");
          node.textContent = text;
          if (index === 0) node.className = "source";
          return node;
        })
      );
      visual.classList.add("complete");
    }
    browser.querySelector(".showcase-run").addEventListener("click", () => {
      const product = Object.hasOwn(products, active) ? products[active] : null;
      if (!product) return;
      const choice = select.selectedIndex;
      approval.hidden = true;
      if (active === "forgekit") {
        const graph = new Map();
        for (const line of custom.querySelector("textarea").value.split("\n")) {
          const [file, dependencies = ""] = line.split(":");
          if (file.trim())
            graph.set(
              file.trim(),
              dependencies
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
            );
        }
        const target = select.value;
        if (!target) {
          output.textContent = "Add a file to the dependency list.";
          output.classList.add("visible");
          output.focus({preventScroll:true});
          output.scrollIntoView({block:"nearest"});
          return;
        }
        const found = new Set([target]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const [file, dependencies] of graph) {
            if (!found.has(file) && dependencies.some((name) => found.has(name))) {
              found.add(file);
              changed = true;
            }
          }
        }
        const affected = [...found].slice(1);
        draw([target, ...affected.map((name) => "↳ " + name)]);
        output.textContent = affected.length
          ? affected.length +
            (affected.length === 1 ? " dependent file · " : " dependent files · ") +
            affected.join(", ")
          : "No dependent files found";
      } else if (active === "mizan") {
        const action = custom.querySelector("textarea").value.trim() || product.fields[choice];
        const policy = custom.querySelector(".custom-policy").value;
        const decision = policy === "allow" ? "Allowed" : policy === "ask" ? "Approval required" : "Blocked";
        draw(["Agent → " + action, "↓ Permission gate", decision]);
        output.textContent = decision + " · local policy";
        approval.hidden = policy !== "ask";
      } else if (active === "mizan-mind") {
        const question = custom.querySelector("textarea").value.trim();
        const match = question.match(/^\s*(-?\d+(?:\.\d+)?)\s*([+×*÷/−-])\s*(-?\d+(?:\.\d+)?)\s*\??\s*$/);
        let answer;
        if (match) {
          const a = Number(match[1]),
            b = Number(match[3]);
          const op = match[2];
          const value =
            op === "+"
              ? a + b
              : op === "-" || op === "−"
                ? a - b
                : op === "*" || op === "×"
                  ? a * b
                  : b === 0
                    ? NaN
                    : a / b;
          answer = Number.isFinite(value)
            ? "Calculated answer · " + Number(value.toPrecision(12))
            : b === 0 && (op === "/" || op === "÷")
              ? "Cannot divide by zero."
              : "The result is outside the supported number range.";
        } else if (!question) answer = "Enter a question or calculation.";
        else if (/\b(compare|versus|vs|which|choose|better)\b/i.test(question))
          answer =
            "List the options in your question, define the criteria that matter, then compare each option against those criteria.";
        else if (/\b(evidence|research|claim|prove|help|effect|change)\b/i.test(question))
          answer =
            "Identify the claim and baseline, collect observations, then check alternative explanations and limitations.";
        else
          answer =
            "What outcome would answer this question? Identify the information you need and how you could check it.";
        draw([question || "Your question", match ? "↳ Calculate" : "↳ Consider context", answer]);
        output.textContent = answer;
      } else {
        const beforeInput = browser.querySelector(".showcase-before");
        const afterInput = browser.querySelector(".showcase-after");
        const before = Number(beforeInput.value);
        const after = Number(afterInput.value);
        if (
          !beforeInput.value ||
          !afterInput.value ||
          !Number.isFinite(before) ||
          !Number.isFinite(after) ||
          before <= 0 ||
          after < 0 ||
          !Number.isFinite(((after - before) / before) * 100)
        ) {
          output.textContent = "Enter a positive before time and a nonnegative after time.";
          output.classList.add("visible");
          output.focus({preventScroll:true});
          output.scrollIntoView({block:"nearest"});
          return;
        }
        const change = ((after - before) / before) * 100;
        output.textContent =
          Math.abs(change).toFixed(1) +
          "% " +
          (change < 0 ? "shorter" : change > 0 ? "longer" : "change") +
          ". One sample, unverified.";
        visual.replaceChildren();
        for (const [label, value] of [
          ["Before", before],
          ["After", after],
        ]) {
          const row = document.createElement("div");
          row.className = "measurement";
          const caption = document.createElement("span");
          caption.textContent = label + " · " + value + " ms";
          const bar = document.createElement("i");
          bar.style.width = Math.max(2, (value / Math.max(before, after)) * 100) + "%";
          row.append(caption, bar);
          visual.append(row);
        }
        visual.classList.add("complete");
      }
      output.classList.add("visible");
      output.focus({ preventScroll: true });
      output.scrollIntoView({ block: "nearest" });
    });
    approval.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-decision]");
      if (!button) return;
      const decision = button.dataset.decision === "approve" ? "Approved" : "Denied";
      output.textContent = decision + " · sample decision recorded.";
      draw([
        "Agent → " + (custom.querySelector("textarea").value.trim() || select.value),
        "↓ Owner decision",
        decision + " · recorded",
      ]);
      approval.hidden = true;
    });
    function clearResult() {
      output.classList.remove("visible");
      output.textContent = "";
      visual.classList.remove("complete");
      visual.replaceChildren(
        ...products[active].stages.map((label, index) => {
          const item = document.createElement("div");
          item.textContent = index + 1 + "  " + label;
          return item;
        })
      );
      approval.hidden = true;
    }
    custom.querySelector("textarea").addEventListener("input", () => {
      if (active === "forgekit") updateFiles(browser, select.value);
      clearResult();
    });
    custom.querySelector(".custom-policy").addEventListener("change", clearResult);
    browser
      .querySelectorAll(".showcase-measure input")
      .forEach((input) => input.addEventListener("input", clearResult));
    select.addEventListener("change", () => {
      if (active === "mizan") {
        custom.querySelector("textarea").value = select.value;
        custom.querySelector(".custom-policy").value = ["allow", "ask", "deny"][select.selectedIndex];
      }
      if (active === "mizan-mind")
        custom.querySelector("textarea").value = ["8 × 12", "Which framework fits?", "Did our change help?"][
          select.selectedIndex
        ];
      clearResult();
    });
  }
  window.openShowcase = function (section, parameters = []) {
    if (!section) return;
    build(section);
    const browser = section.querySelector(".showcase-browser");
    if (!browser) return;
    const id = parameters[0],
      product = Object.hasOwn(products, id) ? products[id] : null;
    const visible = Boolean(product) && document.body.classList.contains("desktop");
    browser.hidden = !visible;
    section.classList.toggle("showcase-open", visible);
    if (!visible) {
      saveDraft(browser);
      active = null;
      return;
    }
    if (active === id) return;
    saveDraft(browser);
    active = id;
    browser.dataset.product = id;
    browser.querySelector(".showcase-language").hidden = id !== "mizan";
    browser.querySelector(".showcase-tag").textContent = product.tag;
    browser.querySelector("h2").textContent = product.name;
    browser.querySelector(".showcase-subtitle").textContent = product.subtitle;
    browser.querySelector(".showcase-description").textContent =
      section.querySelector("#" + id + " > p")?.textContent || "";
    browser.querySelector(".showcase-measure").hidden = id !== "burhankit";
    browser.querySelector(".showcase-select").hidden = id === "burhankit";
    browser.querySelector(".showcase-prompt").hidden = id === "burhankit";
    browser.querySelector(".showcase-approval").hidden = true;
    const github = browser.querySelector(".showcase-github");
    github.href = "https://github.com/CodeWithJuber/" + product.github;
    const select = browser.querySelector("select");
    select.replaceChildren(
      ...product.fields.map((value) => {
        const option = document.createElement("option");
        option.textContent = value;
        return option;
      })
    );
    const custom = browser.querySelector(".showcase-custom");
    const draft = drafts.get(id);
    const textarea = custom.querySelector("textarea");
    custom.hidden = id === "burhankit";
    custom.querySelector(".policy-label").hidden = id !== "mizan";
    custom.querySelector(".custom-label").textContent =
      id === "forgekit"
        ? "Imports, one file per line"
        : id === "mizan"
          ? "Edit action"
          : "Your question or calculation";
    textarea.rows = id === "forgekit" ? 4 : 1;
    browser.querySelector(".showcase-note").textContent =
      id === "mizan-mind"
        ? "Local demo using arithmetic and keyword rules. Your question stays on this device."
        : id === "mizan"
          ? "This simulates a permission check. No action is sent."
          : id === "forgekit"
            ? "Edit the file names and imports to trace your own example."
            : "The comparison uses only the two times you enter.";
    custom.querySelector(".custom-label").htmlFor = "showcase-custom-value";
    textarea.id = "showcase-custom-value";
    textarea.value =
      draft?.text ??
      (id === "forgekit"
        ? "cart.js: price.js\ninvoice.js: cart.js\nprice.js: currency.js\nreceipt.js:"
        : id === "mizan"
          ? "Read a note"
          : "8 × 12");
    custom.querySelector(".custom-policy").value = draft?.policy || "allow";
    browser.querySelector(".showcase-before").value = draft?.before ?? "100";
    browser.querySelector(".showcase-after").value = draft?.after ?? "80";
    if (id === "forgekit") updateFiles(browser, draft?.choice || "price.js");
    else if (draft?.choice) select.value = draft.choice;
    const prompt = browser.querySelector(".showcase-prompt");
    prompt.textContent = product.prompt;
    prompt.htmlFor = "showcase-choice";
    select.id = "showcase-choice";
    browser.querySelector(".showcase-run").textContent =
      id === "forgekit"
        ? "Trace impact"
        : id === "mizan"
          ? "Check action"
          : id === "mizan-mind"
            ? "Choose approach"
            : "Compare sample";
    browser.querySelector(".showcase-output").textContent = "";
    browser.querySelector(".showcase-output").classList.remove("visible");
    const stages = browser.querySelector(".showcase-stages");
    stages.classList.remove("complete");
    stages.replaceChildren(
      ...product.stages.map((value, index) => {
        const item = document.createElement("div");
        item.textContent = index + 1 + "  " + value;
        return item;
      })
    );
    section.scrollTop = 0;
  };
})();
