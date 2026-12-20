window.setupMathLab = function setupMathLab(lab, motion) {
  lab.innerHTML = `<div class="lab-heading"><div><h2 id="lab-title">Math Lab</h2><p>Change the numbers and watch a pattern emerge.</p></div><div class="lab-actions"><button type="button" class="button lab-wallpaper">Use as wallpaper</button><button type="button" class="button lab-export">Save SVG ↓</button></div></div><div class="lab-presets" role="group" aria-label="Choose a drawing"><button type="button" data-kind="wave">Waves</button><button type="button" data-kind="rose">Rose</button><button type="button" data-kind="orbit">Orbits</button><button type="button" data-kind="seeds">Seeds</button></div><div class="lab-studio"><div class="lab-canvas"><svg viewBox="-120 -120 240 240" role="img" aria-label="Mathematical drawing"><defs><linearGradient id="lab-gradient" x2="100%" y2="100%"><stop stop-color="#ff9ec9"/><stop offset=".5" stop-color="#a3aaff"/><stop offset="1" stop-color="#6ef4ce"/></linearGradient></defs><g class="lab-shape" fill="none" stroke="url(#lab-gradient)" stroke-width="1.35" stroke-linecap="round"/></svg></div><div class="lab-settings"><label><span class="lab-label-a">Horizontal frequency</span><output></output><input aria-label="Horizontal frequency" type="range" min="1" max="9" value="5"></label><label><span class="lab-label-b">Vertical frequency</span><output></output><input aria-label="Vertical frequency" type="range" min="1" max="9" value="4"></label><label><span class="lab-label-c">Phase</span><output></output><input aria-label="Phase" type="range" min="0" max="360" value="15"></label><code class="lab-formula"></code><div class="lab-actions"><button type="button" class="button primary lab-trace">Trace</button><button type="button" class="button lab-random">Surprise me</button></div></div></div><p class="lab-note" role="status">Move a slider to experiment.</p>`;
  const inputs = [...lab.querySelectorAll("input")],
    shape = lab.querySelector(".lab-shape"),
    svg = lab.querySelector("svg"),
    note = lab.querySelector(".lab-note");
  const configs = {
    wave: ["Horizontal frequency", "Vertical frequency", "Phase"],
    rose: ["Petals numerator", "Petals denominator", "Rotation"],
    orbit: ["Outer radius", "Inner radius", "Pen distance"],
    seeds: ["Seeds", "Angle", "Fine adjustment"],
  };
  let kind = "wave",
    frame,
    tracing = false;
  const defaults = { wave: [5, 4, 15], rose: [5, 2, 25], orbit: [7, 3, 120], seeds: [8, 7, 42] };
  const instructions = {
    wave: "Combine two sine waves to draw a Lissajous curve.",
    rose: "Change the frequency ratio to shape the petals.",
    orbit: "Trace a point on a circle rolling inside another circle.",
    seeds: "Arrange points using an angle and a square-root spiral.",
  };
  const known = (name) => Object.hasOwn(configs, name);
  function values() {
    return inputs.map((i) => i.valueAsNumber);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    tracing = false;
    lab.querySelector(".lab-trace").textContent = "Trace";
  }
  function draw(animate = false) {
    stop();
    const [a, b, c] = values();
    const phi = (c * Math.PI) / 180;
    const angle = b * 20 + c / 18;
    let points = [],
      formula = "";
    if (kind === "wave") {
      formula = `x = sin(${a}t + ${c}°)\ny = sin(${b}t)`;
      for (let i = 0; i <= 1600; i++) {
        let t = (i * Math.PI * 2) / 1600;
        points.push([100 * Math.sin(a * t + phi), -100 * Math.sin(b * t)]);
      }
    }
    if (kind === "rose") {
      formula = `r = 100 cos(${a}t / ${b})\nrotation = ${c}°`;
      for (let i = 0; i <= 1800; i++) {
        let t = (i * Math.PI * 2 * b) / 1800,
          r = 100 * Math.cos((a * t) / b);
        points.push([r * Math.cos(t + phi), r * Math.sin(t + phi)]);
      }
    }
    if (kind === "orbit") {
      formula = `R = ${a + b + 5}, r = ${b + 1}\nd = ${(c / 40 + 1).toFixed(2)}`;
      let r = b + 1,
        R = r + a + 4,
        d = c / 40 + 1,
        scale = 95 / (R - r + d);
      for (let i = 0; i <= 1800; i++) {
        let t = (i * Math.PI * 2 * r) / 1800;
        points.push([
          scale * ((R - r) * Math.cos(t) + d * Math.cos(((R - r) * t) / r)),
          scale * ((R - r) * Math.sin(t) - d * Math.sin(((R - r) * t) / r)),
        ]);
      }
    }
    if (kind === "seeds") {
      formula = `n = ${a * 25} seeds\nangle = ${angle.toFixed(2)}°`;
      for (let i = 1; i <= a * 25; i++) {
        let t = (i * (b * 20 + c / 18) * Math.PI) / 180,
          r = Math.sqrt(i / (a * 25)) * 103;
        points.push([r * Math.cos(t), r * Math.sin(t)]);
      }
    }
    inputs.forEach((el, i) => {
      const shown = kind === "seeds" ? [a * 25, b * 20 + "°", (c / 18).toFixed(1) + "°"]
        : kind === "orbit" ? [a + b + 5, b + 1, (c / 40 + 1).toFixed(2)] : [a, b, c + "°"];
      el.previousElementSibling.textContent = shown[i];
      el.setAttribute("aria-valuetext", shown[i]);
    });
    lab.querySelector(".lab-formula").textContent = formula;
    shape.innerHTML =
      kind === "seeds"
        ? points
            .map(
              ([x, y]) =>
                `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.5" fill="url(#lab-gradient)" stroke="none"/>`,
            )
            .join("")
        : `<path d="${points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ")}"/>`;
    if (!animate || motion.matches || document.hidden) return;
    tracing = true;
    lab.querySelector(".lab-trace").textContent = "Finish";
    const path = shape.querySelector("path");
    const circles = [...shape.querySelectorAll("circle")];
    const length = path?.getTotalLength();
    if (path) {
      path.style.strokeDasharray = length;
      path.style.strokeDashoffset = length;
    } else circles.forEach((circle) => (circle.style.opacity = "0"));
    const start = performance.now();
    function tick(now) {
      if (document.hidden || !lab.classList.contains("active")) {
        draw();
        return;
      }
      const f = Math.min(1, (now - start) / 2300);
      if (path) path.style.strokeDashoffset = length * (1 - f);
      else circles.forEach((circle, i) => (circle.style.opacity = i < circles.length * f ? "1" : "0"));
      if (f < 1) frame = requestAnimationFrame(tick);
      else stop();
    }
    frame = requestAnimationFrame(tick);
  }
  function select(next, reset = false) {
    kind = known(next) ? next : "wave";
    if (reset) inputs.forEach((input, i) => (input.value = defaults[kind][i]));
    lab.querySelector(".lab-heading p").textContent = instructions[kind];
    lab
      .querySelectorAll("[data-kind]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    configs[kind].forEach((label, i) => {
      lab.querySelectorAll(".lab-settings label span")[i].textContent = label;
      inputs[i].setAttribute("aria-label", label);
    });
    draw();
  }
  lab.querySelectorAll("[data-kind]").forEach((b) =>
    b.addEventListener("click", () => {
      select(b.dataset.kind, true);
      note.textContent = `${b.textContent} selected.`;
    }),
  );
  inputs.forEach((i) => i.addEventListener("input", () => draw()));
  lab.querySelector(".lab-random").addEventListener("click", () => {
    inputs.forEach((i) => (i.value = +i.min + Math.floor(Math.random() * (+i.max - +i.min + 1))));
    draw(true);
    note.textContent = "A new pattern is ready.";
  });
  lab.querySelector(".lab-trace").addEventListener("click", () => draw(!tracing));
  const keep = document.createElement("button");
  keep.type = "button";
  keep.className = "button lab-keep";
  keep.textContent = "Keep in Files";
  keep.addEventListener("click", () => {
    window.rememberDrawing("lab/" + kind + "/" + values().join("/"));
    const link = document.createElement("a");
    link.href = "#files/drawings";
    link.textContent = "My drawings";
    note.replaceChildren("Saved to ", link, " on this device.");
  });
  lab.querySelector(".lab-settings .lab-actions").append(keep);
  lab.querySelector(".lab-wallpaper").addEventListener("click", () => {
    draw();
    if (typeof window.setMathWallpaper === "function") {
      window.setMathWallpaper(svg, "lab/" + kind + "/" + values().join("/"));
      note.textContent = "Wallpaper updated.";
    } else note.textContent = "Wallpaper is unavailable.";
  });
  lab.querySelector(".lab-export").addEventListener("click", () => {
    try {
      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", "800");
      copy.setAttribute("height", "800");
      const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bg.setAttribute("x", "-120");
      bg.setAttribute("y", "-120");
      bg.setAttribute("width", "240");
      bg.setAttribute("height", "240");
      bg.setAttribute("fill", "#17172e");
      copy.insertBefore(bg, copy.querySelector("g"));
      const blob = new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "math-lab-" + kind + ".svg";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      window.rememberDrawing("lab/" + kind + "/" + values().join("/"));
      note.textContent = "SVG downloaded. Reopen it in Files → My drawings.";
    } catch {
      note.textContent = "Could not save the drawing.";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) draw();
  });
  motion.addEventListener("change", () => draw());
  lab.querySelector(".lab-trace").hidden = motion.matches;
  motion.addEventListener("change", () => { lab.querySelector(".lab-trace").hidden = motion.matches; });
  select("wave");
  return {
    restore(parameters) {
      let [type, ...v] = parameters;
      if (/^\d+$/.test(type || "")) {
        v = [type, ...v];
        type = "wave";
      }
      if (
        known(type) &&
        v.length === 3 &&
        v.every((x, i) => /^\d{1,3}$/.test(x) && +x >= +inputs[i].min && +x <= +inputs[i].max)
      ) {
        v.forEach((x, i) => (inputs[i].value = x));
        select(type);
      }
    },
    link() {
      return "lab/" + kind + "/" + values().join("/");
    },
  };
};
