window.JuberGames.register('empathy', function mount(root, { signal, record, complete }) {
  const scenes = [
    {
      title: "A hosting outage",
      context:
        "A Hostlelo customer says their shop is offline. A teammate writes, “I think my deployment caused this.”",
      prompt: "What would you say first?",
      choices: [
        [
          "Let’s get the shop back up. We can investigate together.",
          "This offers support and gives the team a shared next step.",
        ],
        [
          "Thank you for saying so. What have you noticed?",
          "This makes space for useful observations without assigning blame.",
        ],
        [
          "I’ll check the logs while you contact the customer.",
          "This gives each person a clear role during the incident.",
        ],
      ],
    },
    {
      title: "A difficult review",
      context: "A contributor says they feel discouraged after a long review of their ForgeKit change.",
      prompt: "Choose a response.",
      choices: [
        [
          "Thanks for sticking with it. Which part should we work through first?",
          "Acknowledging effort and choosing one step can make a large review easier to approach.",
        ],
        [
          "Let’s pair on the feedback and clarify what is needed for this change.",
          "Pairing can turn a long list of comments into a shared plan.",
        ],
        [
          "Would a summary of the essential changes help?",
          "Asking what would help lets the contributor choose the support they need.",
        ],
      ],
    },
    {
      title: "An uncertain answer",
      context:
        "A colleague wants Mizan Mind to give a confident answer, but the source material is incomplete.",
      prompt: "How might you respond?",
      choices: [
        [
          "Let’s say what we know and mark what still needs checking.",
          "Separating known facts from uncertainty helps people decide what to trust.",
        ],
        [
          "Could we find one more source before deciding?",
          "A focused check can help resolve the most important uncertainty.",
        ],
        [
          "We can explain the limitation and offer the next step.",
          "A clear limitation and a useful next action can live together.",
        ],
      ],
    },
    {
      title: "A quiet meeting",
      context: "Your team is deciding on a launch date. One teammate has not spoken yet.",
      prompt: "What could you do?",
      choices: [
        [
          "Would anyone like a little time to think before we decide?",
          "Making time for reflection gives everyone another way to participate.",
        ],
        [
          "Let’s write down concerns as well as ideas.",
          "Written input can make room for different communication styles.",
        ],
        [
          "We can share thoughts after the meeting too.",
          "An optional follow-up gives people a way to contribute at their own pace.",
        ],
      ],
    },
    {
      title: "An idea needs time",
      context: "A teammate proposes an experiment. You are worried the deadline is too close.",
      prompt: "Choose a way to respond.",
      choices: [
        [
          "I like the direction. Could we test a smaller part first?",
          "A small experiment can protect the schedule while giving the idea a chance.",
        ],
        [
          "What would we learn, and what time would we need?",
          "Asking about the goal and effort helps make the trade-off visible.",
        ],
        [
          "Let’s note the idea and agree when to revisit it.",
          "Setting a time to revisit an idea gives it a place in the plan.",
        ],
      ],
    },
  ];
  let step = 0,
    score = 0;
  const app = document.createElement("div");
  app.className = "reply-lab";
  root.append(app);
  const style = document.createElement("style");
  style.textContent = `.reply-lab{max-width:650px;margin:auto}.reply-lab .reply-step{font-size:.77rem;letter-spacing:.09em;text-transform:uppercase;font-weight:700;color:var(--accent)}.reply-lab h4{font-size:1.3rem;margin:.35rem 0 .8rem;letter-spacing:-.03em}.reply-lab .reply-note{padding:1rem 1.15rem;border-radius:1rem;background:var(--tint);border:1px solid var(--line);line-height:1.5}.reply-lab .reply-prompt{font-weight:700;margin:1rem 0 .6rem}.reply-lab .reply-choices{display:grid;gap:.55rem}.reply-lab .reply-choice{min-height:46px;text-align:left;padding:.65rem .9rem;background:var(--button);border:1px solid var(--line);border-radius:.75rem;color:var(--ink);font:inherit;line-height:1.4;cursor:pointer}.reply-lab .reply-choice:hover,.reply-lab .reply-choice:focus-visible{border-color:var(--accent);outline:2px solid var(--accent);outline-offset:1px}.reply-lab .reply-choice[aria-pressed=true]{border-color:var(--accent);background:var(--tint)}.reply-lab .reply-feedback{min-height:2.8em;margin:.8rem 0;font-size:.92rem;line-height:1.45;color:var(--muted)}.reply-lab .reply-result{text-align:center;padding:1rem}.reply-lab .reply-result strong{display:block;font:400 3rem var(--block);color:var(--accent)}`;
  root.prepend(style);
  function render() {
    root.closest("#arcade")?.scrollTo(0, 0);
    if (step === scenes.length) {
      complete();
      app.innerHTML = `<div class="reply-result"><p>Every response made room for a useful conversation.</p><strong>${score} / ${scenes.length}</strong><p class="game-help">People may need different kinds of support. Asking and listening helps.</p><div class="game-controls"><button type="button" class="game-key replay">Play again</button></div></div>`;
      app.querySelector(".replay").addEventListener(
        "click",
        () => {
          for (let i = scenes.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [scenes[i], scenes[j]] = [scenes[j], scenes[i]];
          }
          step = 0;
          score = 0;
          record(0);
          render();
        },
        { signal },
      );
      return;
    }
    const scene = scenes[step];
    app.innerHTML = `<p class="reply-step">Conversation ${step + 1} / ${scenes.length}</p><h4></h4><p class="reply-note"></p><p class="reply-prompt"></p><div class="reply-choices"></div><p class="reply-feedback" role="status" aria-live="polite">Choose the response that feels right to you.</p><div class="game-controls"><button class="game-key next" type="button" hidden>Next conversation →</button></div>`;
    app.querySelector("h4").textContent = scene.title;
    app.querySelector(".reply-note").textContent = scene.context;
    app.querySelector(".reply-prompt").textContent = scene.prompt;
    const list = app.querySelector(".reply-choices"),
      next = app.querySelector(".next");
    let chosen = false;
    scene.choices.forEach(([label, feedback]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "reply-choice";
      button.textContent = label;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener(
        "click",
        () => {
          list.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", "false"));
          button.setAttribute("aria-pressed", "true");
          app.querySelector(".reply-feedback").textContent = feedback;
          if (!chosen) {
            chosen = true;
            score++;
            record(score);
          }
          next.hidden = false;
          next.scrollIntoView({ block: "nearest" });
        },
        { signal },
      );
      list.append(button);
    });
    next.addEventListener(
      "click",
      () => {
        step++;
        render();
        app.querySelector(".reply-choice, .replay")?.focus({ preventScroll: true });
      },
      { signal },
    );
  }
  record(0);
  render();
});
