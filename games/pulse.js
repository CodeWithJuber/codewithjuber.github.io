window.JuberGames.register('pulse', function mount(root, { signal, record, complete, sound }) {
  root.innerHTML = `<canvas class="game-canvas" width="760" height="310" tabindex="0" aria-label="Pulse Runner game. Press space or tap to jump."></canvas><p class="game-help">Tap the scene or press Space to jump over blocks and collect sparks.</p><p class="game-status" role="status">Ready? Press Start to run.</p><div class="game-controls"><button class="game-key start" type="button">Start</button><button class="game-key jump" type="button">Jump</button><button class="game-key pause" type="button" disabled>Pause</button></div>`;
  const canvas = root.querySelector("canvas");
  // A shorter horizon gives the runner and obstacles more space on a phone.
  const narrow = matchMedia("(max-width: 560px)");
  const ctx = canvas.getContext("2d");
  const status = root.querySelector(".game-status");
  const startButton = root.querySelector(".start");
  const pauseButton = root.querySelector(".pause");
  const ground = 250;
  let state = "ready",
    score = 0,
    elapsed = 0,
    distance = 0,
    last = 0,
    frame = 0;
  let y = ground - 28,
    velocity = 0,
    obstacles = [],
    spawn = 1.4,
    sparks = 0;
  const listen = (target, event, handler) => target.addEventListener(event, handler, { signal });
  const pixel = (x, yy, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(yy), w, h);
  };
  let width;
  function adapt() {
    width = narrow.matches ? 510 : 760;
    const scale = narrow.matches && devicePixelRatio <= 1 ? 1 : 2;
    canvas.width = width * scale;
    canvas.height = 310 * scale;
    ctx.scale(scale, scale);
    draw();
  }
  function draw() {
    ctx.fillStyle = "#14152f";
    ctx.fillRect(0, 0, 760, 310);
    pixel(0, 190, 760, 60, "#252450");
    // Layered pixel silhouettes move at different speeds to give the city depth.
    const offset = width - 760;
    pixel(601 + offset, 29, 49, 49, "#b3a8ef");
    pixel(595 + offset, 35, 61, 37, "#b3a8ef");
    pixel(608 + offset, 36, 8, 7, "#d2c7ff");
    pixel(628 + offset, 49, 12, 9, "#948bd0");
    for (let i = 0; i < 5; i++) {
      const x = ((((i * 190 - distance * 0.025) % 950) + 950) % 950) - 70;
      pixel(x, 54 + (i % 3) * 30, 57, 6, "#65639a");
      pixel(x + 12, 48 + (i % 3) * 30, 29, 6, "#65639a");
    }
    for (let i = 0; i < 15; i++) {
      const x = ((((i * 67 - distance * 0.07) % 1005) + 1005) % 1005) - 80;
      const h = 45 + ((i * 53) % 120);
      pixel(x, ground - h, 51, h, "#292b58");
      pixel(x + 14, ground - h - 7, 21, 7, "#292b58");
      for (let j = 0; j < 3; j++) pixel(x + 9 + j * 13, ground - h + 15, 4, 7, "#62588a");
    }
    for (let i = 0; i < 21; i++) {
      const x = ((((i * 47 - distance * 0.14) % 980) + 980) % 980) - 80;
      const h = 28 + ((i * 37) % 95);
      pixel(x, ground - h, 35, h, i % 2 ? "#383066" : "#302c5b");
      for (let j = 0; j < 3; j++) if ((i + j) % 3) pixel(x + 8 + j * 8, ground - h + 12, 3, 5, "#eaa9a4");
    }
    // A rooftop sign ties the city to Juber's hosting company.
    const signX = ((Math.min(520, width - 25) - distance * .14) % 980 + 980) % 980 - 80;
    pixel(signX, 144, 94, 20, "#17152d");
    ctx.fillStyle = "#fff1c8"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
    ctx.fillText("HOSTLELO", signX + 47, 158);
    for (let i = 0; i < 25; i++) pixel((i * 113 + 37) % 760, (i * 67 + 12) % 140, 2, 2, "#a9a1ef");
    pixel(0, ground, 760, 60, "#423467");
    pixel(0, ground, 760, 4, "#d9a0bd");
    for (let i = 0; i < 15; i++)
      pixel(((((i * 70 - distance * 0.8) % 840) + 840) % 840) - 40, 268, 30, 3, "#715895");
    for (const o of obstacles) {
      if (o.spark) {
        pixel(o.x + 8, o.y, 6, 20, "#fbd480");
        pixel(o.x + 2, o.y + 7, 18, 6, "#fff5c4");
      } else {
        pixel(o.x, ground - o.h, o.w, o.h, "#e3728e");
        pixel(o.x + 4, ground - o.h + 4, o.w - 8, 5, "#ffc5b0");
        pixel(o.x + 4, ground - 8, o.w - 8, 4, "#a64476");
      }
    }
    const stride = state === "running" && y === ground - 28 && Math.floor(elapsed * 9) % 2 ? 3 : 0;
    pixel(90, y + 15, 4, 8, "#67c5c9");
    pixel(121, y + 15, 4, 8, "#67c5c9");
    pixel(93, y + 5, 28, 22, "#8df1df");
    pixel(97, y, 20, 28, "#b6fff0");
    pixel(101, y + 9, 5, 5, "#232047");
    pixel(112, y + 9, 5, 5, "#232047");
    pixel(98, y + 25, 6, 5 + stride, "#67c5c9");
    pixel(114, y + 25, 6, 8 - stride, "#67c5c9");
    if (state === "ready" || state === "over" || state === "paused") {
      ctx.fillStyle = "#17132ac9";
      ctx.fillRect(width / 2 - 180, 85, 360, 75);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fffaf4";
      ctx.font = "bold 22px system-ui";
      ctx.fillText(
        state === "ready" ? "Ready to run?" : state === "paused" ? "Paused" : "Run complete!",
        width / 2,
        117,
      );
      ctx.font = "17px system-ui";
      ctx.fillText(state === "over" ? "Press Replay to try again" : "Jump over the obstacles", width / 2, 142);
    }
  }
  function tick(now) {
    if (state !== "running") return;
    const dt = Math.min((now - last) / 1000 || 0, 0.035);
    last = now;
    elapsed += dt;
    const speed = Math.min(380, 240 + elapsed * 3);
    distance += speed * dt;
    velocity += 1250 * dt;
    y = Math.min(ground - 28, y + velocity * dt);
    if (y === ground - 28) velocity = 0;
    spawn -= dt;
    if (spawn <= 0) {
      const tall = Math.random() > 0.55;
      obstacles.push({ x: 790, w: tall ? 25 : 34, h: tall ? 48 : 30, spark: false });
      if (Math.random() > 0.35) obstacles.push({ x: 830, y: ground - 95, w: 22, h: 20, spark: true });
      spawn = 1.3 + Math.random() * 0.55;
    }
    for (const o of obstacles) {
      o.x -= speed * dt;
      if (
        o.x < 119 &&
        o.x + o.w > 95 &&
        y + 28 > (o.spark ? o.y : ground - o.h) &&
        y < (o.spark ? o.y + 20 : ground)
      ) {
        if (o.spark) {
          o.x = -100;
          sparks++;
        } else {
          state = "over";
          complete();
          sound("error");
          status.textContent = "Ouch! Score " + score + ". Press Replay to try again.";
          startButton.textContent = "Replay";
          startButton.hidden = false;
          pauseButton.disabled = true;
          draw();
          return;
        }
      }
    }
    obstacles = obstacles.filter((o) => o.x > -60);
    const next = Math.floor(elapsed * 10) + sparks * 25;
    if (next !== score) {
      score = next;
      record(score);
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  function run() {
    state = "running";
    last = performance.now();
    startButton.hidden = true;
    pauseButton.disabled = false;
    pauseButton.textContent = "Pause";
    status.textContent = "Running. Jump over the blocks.";
    canvas.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    score = 0;
    elapsed = 0;
    distance = 0;
    y = ground - 28;
    velocity = 0;
    obstacles = [];
    spawn = 1.4;
    sparks = 0;
    record(0);
    run();
  }
  function jump() {
    if (!ctx) return;
    if (state === "ready" || state === "over") {
      restart();
    }
    if (state === "paused") run();
    if (y >= ground - 28) {
      sound("jump");
      velocity = -520;
    }
  }
  function pause() {
    if (state !== "running") return;
    state = "paused";
    cancelAnimationFrame(frame);
    pauseButton.textContent = "Resume";
    status.textContent = "Paused. Press Resume when ready.";
    draw();
  }
  listen(startButton, "click", restart);
  listen(root.querySelector(".jump"), "click", jump);
  listen(canvas, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    jump();
  });
  listen(pauseButton, "click", () => (state === "running" ? pause() : state === "paused" && run()));
  listen(window, "keydown", (e) => {
    if (
      (e.code === "Space" || e.code === "ArrowUp") &&
      !e.repeat &&
      root.getClientRects().length &&
      (canvas === document.activeElement || root.closest("#arcade") === document.activeElement)
    ) {
      e.preventDefault();
      jump();
    }
  });
  listen(root, "suspend", pause);
  listen(window, "blur", pause);
  listen(document, "visibilitychange", () => {
    if (document.hidden) pause();
  });
  signal.addEventListener("abort", () => cancelAnimationFrame(frame), { once: true });
  if (!ctx) {
    status.textContent = "Your browser cannot display this game.";
    startButton.disabled = root.querySelector(".jump").disabled = true;
    pauseButton.disabled = true;
    return;
  }
  listen(narrow, "change", adapt);
  adapt();
});
