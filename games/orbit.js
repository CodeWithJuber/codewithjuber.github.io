window.JuberGames.register('orbit', function mount(root, { signal, record, complete, motion, sound }) {
  root.innerHTML = `<canvas class="game-canvas" width="720" height="350" tabindex="0" aria-label="Orbit Shift game. Press Space to switch orbits."></canvas><div class="game-controls"><button class="game-key play" type="button">Start game</button><button class="game-key switch" type="button">Switch orbit</button><button class="game-key pause" type="button" disabled>Pause</button></div><p class="game-help">Collect glowing crystals and dodge the red asteroids. Tap the sky or press Space to switch tracks.</p><p class="game-status" role="status">Ready when you are.</p>`;
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const play = root.querySelector(".play");
  const switchButton = root.querySelector(".switch");
  const pauseButton = root.querySelector(".pause");
  const status = root.querySelector(".game-status");
  const narrow = matchMedia("(max-width: 560px)");
  const cx = 360,
    cy = 175;
  let lane = 0,
    radius = 83,
    angle = -Math.PI / 2,
    items = [],
    score = 0,
    elapsed = 0,
    next = 1.8,
    frame,
    last,
    running = false,
    started = false;
  const radii = [83, 132];
  const stars = Array.from({ length: 44 }, (_, i) => ({
    x: (i * 193 + 47) % 720,
    y: (i * 79 + 19) % 350,
    s: i % 7 === 0 ? 3 : 2,
  }));
  function adapt() {
    const width = narrow.matches ? 408 : 720;
    const scale = narrow.matches && devicePixelRatio <= 1 ? 1 : 2;
    canvas.width = width * scale;
    canvas.height = 350 * scale;
    // Keep the same orbit and collision coordinates at either rendering resolution.
    ctx.scale(scale, scale);
    ctx.translate(width / 2 - cx, 0);
    draw();
  }
  function draw() {
    ctx.fillStyle = "#14142f";
    ctx.fillRect(0, 0, 720, 350);
    ctx.fillStyle = "#9186b4";
    ctx.font = "10px monospace";
    ctx.textAlign = "right";
    if (!narrow.matches) ctx.fillText("BURHANKIT / RESEARCH ORBIT", 697, 29);
    ctx.textAlign = "start";
    ctx.fillStyle = "#7773a8";
    stars.forEach((s) => ctx.fillRect(s.x, s.y, s.s, s.s));
    const halo = ctx.createRadialGradient(cx, cy, 25, cx, cy, 160);
    halo.addColorStop(0, "#6c40a466");
    halo.addColorStop(1, "#6c40a400");
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 170, cy - 170, 340, 340);
    radii.forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = i === lane ? "#b8acff" : "#77749a";
      ctx.lineWidth = i === lane ? 3 : 1.5;
      ctx.stroke();
    });
    // The rings sit behind and in front of the planet to give it depth.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.27);
    ctx.beginPath();
    ctx.ellipse(0, 0, 67, 19, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = "#c2a5ff";
    ctx.lineWidth = 7;
    ctx.stroke();
    const planet = ctx.createRadialGradient(-16, -20, 4, 0, 0, 50);
    planet.addColorStop(0, "#ffd29a");
    planet.addColorStop(0.48, "#f49376");
    planet.addColorStop(1, "#873e78");
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fillStyle = planet;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#fbc29a99";
    ctx.fillRect(-41, -20, 75, 6);
    ctx.fillRect(-34, -9, 62, 4);
    ctx.fillStyle = "#a8447277";
    ctx.fillRect(-46, 14, 93, 8);
    ctx.fillRect(-22, 30, 72, 7);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0, 67, 19, 0, 0, Math.PI);
    ctx.strokeStyle = "#f7b5cc";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 67, 19, 0, 0, Math.PI);
    ctx.strokeStyle = "#fff0dc";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    items.forEach((item) => {
      const x = cx + Math.cos(item.angle) * radii[item.lane],
        y = cy + Math.sin(item.angle) * radii[item.lane];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.shadowBlur = motion.matches ? 0 : 12;
      ctx.shadowColor = item.crystal ? "#70f3db" : "#ff6b75";
      ctx.fillStyle = item.crystal ? "#70f3db" : "#ff6b75";
      ctx.fillRect(-8, -8, 16, 16);
      ctx.shadowBlur = 0;
      ctx.fillStyle = item.crystal ? "#d9fff6" : "#ffb8b1";
      ctx.fillRect(-5, -5, 6, 5);
      ctx.fillStyle = item.crystal ? "#339c9d" : "#983c6d";
      ctx.fillRect(3, -4, 4, 9);
      ctx.restore();
    });
    const x = cx + Math.cos(angle) * radius,
      y = cy + Math.sin(angle) * radius;
    for (let i = 4; i > 0; i--) {
      const t = angle - i * 0.055;
      ctx.fillStyle = "rgba(167,148,255," + (0.25 - i * 0.045) + ")";
      ctx.fillRect(cx + Math.cos(t) * radius - 4, cy + Math.sin(t) * radius - 4, 8, 8);
    }
    ctx.fillStyle = "#fff6cf";
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = "#785cff";
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 2, y - 2, 3, 3);
    if (narrow.matches) {
      ctx.fillStyle = "#edeaff";
      ctx.font = "600 15px system-ui";
      ctx.fillText(lane === 0 ? "Inner" : "Outer", 172, 27);
      return;
    }
    ctx.fillStyle = "#d5c9f6";
    ctx.font = "600 13px system-ui";
    ctx.fillText(lane === 0 ? "INNER ORBIT" : "OUTER ORBIT", 28, 30);
    ctx.fillStyle = "#7cf6de";
    ctx.fillText("● CRYSTAL", 28, 51);
    ctx.fillStyle = "#ff8b96";
    ctx.fillText("■ ASTEROID", 28, 72);
  }
  function tick(now) {
    if (!running || signal.aborted) return;
    const dt = Math.min((now - (last ?? now)) / 1000, 0.05);
    last = now;
    elapsed += dt;
    angle += dt * (0.8 + Math.min(elapsed * 0.008, 0.35));
    radius += (radii[lane] - radius) * Math.min(1, dt * 11);
    next -= dt;
    if (next <= 0) {
      const itemLane = Math.random() < 0.5 ? 0 : 1;
      items.push({ lane: itemLane, angle: angle + Math.PI * 1.15, crystal: Math.random() < 0.38 });
      next = Math.max(0.9, 1.7 - elapsed * 0.006);
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      item.angle -= dt * 0.34;
      const delta = Math.atan2(Math.sin(item.angle - angle), Math.cos(item.angle - angle));
      if (Math.abs(delta) < 0.13 && Math.abs(radius - radii[item.lane]) < 19) {
        items.splice(i, 1);
        if (item.crystal) {
          score += 10;
          record(score);
          status.textContent = "Crystal collected!";
        } else {
          running = false;
          complete();
          sound("error");
          play.textContent = "Play again";
          play.hidden = false;
          pauseButton.disabled = true;
          status.textContent = "Asteroid hit. Your score was " + score + ".";
          draw();
          return;
        }
      } else if (delta < -0.5 && delta > -2) {
        items.splice(i, 1);
        score += 1;
        record(score);
      }
    }
    draw();
    frame = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(frame);
    score = 0;
    record(0);
    elapsed = 0;
    next = 1.8;
    items = [
      { lane: 0, angle: -Math.PI / 2 + 1.1, crystal: true },
      { lane: 1, angle: -Math.PI / 2 + 2, crystal: false },
    ];
    angle = -Math.PI / 2;
    lane = 0;
    radius = radii[0];
    last = undefined;
    running = true;
    started = true;
    play.hidden = true;
    pauseButton.disabled = false;
    pauseButton.textContent = "Pause";
    canvas.focus({ preventScroll: true });
    status.textContent = "Collect crystals. Switch tracks to avoid asteroids.";
    frame = requestAnimationFrame(tick);
  }
  function change() {
    if (!ctx) return;
    if (!started || pauseButton.disabled) {
      start();
      return;
    }
    if (!running) pause();
    sound("flip");
    lane = 1 - lane;
    draw();
  }
  function pause() {
    if (!started || pauseButton.disabled) return;
    if (running) {
      running = false;
      cancelAnimationFrame(frame);
      pauseButton.textContent = "Resume";
      status.textContent = "Paused.";
    } else {
      running = true;
      last = undefined;
      pauseButton.textContent = "Pause";
      status.textContent = "Back in orbit.";
      canvas.focus({ preventScroll: true });
      frame = requestAnimationFrame(tick);
    }
  }
  play.addEventListener("click", start, { signal });
  switchButton.addEventListener("click", change, { signal });
  canvas.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.button === 0) change();
  }, { signal });
  pauseButton.addEventListener("click", pause, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (
        (event.code === "Space" || event.code === "ArrowUp") &&
        !event.repeat &&
        root.getClientRects().length &&
        (canvas === document.activeElement || root.closest("#arcade") === document.activeElement)
      ) {
        event.preventDefault();
        change();
      }
    },
    { signal },
  );
  root.addEventListener(
    "suspend",
    () => {
      if (running) pause();
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden && running) pause();
    },
    { signal },
  );
  window.addEventListener(
    "blur",
    () => {
      if (running) pause();
    },
    { signal },
  );
  signal.addEventListener(
    "abort",
    () => {
      running = false;
      cancelAnimationFrame(frame);
    },
    { once: true },
  );
  if (!ctx) {
    status.textContent = "Your browser cannot display this game.";
    play.disabled = true;
    switchButton.disabled = true;
    return;
  }
  narrow.addEventListener("change", adapt, { signal });
  adapt();
});
