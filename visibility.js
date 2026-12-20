// A self-contained geometry example. On each line of sight, the nearest point is visible.
window.setupVisibility = function (lab) {
  const toggle = document.createElement("a");
  toggle.className = "visibility-toggle";
  toggle.href = "#lab/visibility";
  toggle.textContent = "Explore visible & hidden points →";
  lab.querySelector(".lab-presets").after(toggle);
  const view = document.createElement("div");
  view.className = "visibility-view";
  view.innerHTML = '<a href="#lab">← Drawing studio</a><h2>Visible &amp; hidden points</h2><p>Look out from the bottom left. Can you see every dot on the grid?</p><div class="visibility-layout"><div class="visibility-plot"><svg viewBox="0 0 320 320" role="img" aria-label="Square grid with sight lines from the origin"></svg><div><span>● Visible</span><span>○ Hidden</span></div></div><div class="visibility-controls"><label>Grid size <output></output><input type="range" min="2" max="24" value="8"></label><strong></strong><p class="visibility-count"></p><p>Here A(n) counts points you can see in an n × n grid. ΔA is the change from the previous size.</p><label>Inspect a line <select></select></label><p class="visibility-explain" role="status"></p></div></div>';
  lab.append(view);
  const slider = view.querySelector("input");
  const choice = view.querySelector("select");
  const plot = view.querySelector("svg");
  const node = (name, attrs) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    plot.append(el);
    return el;
  };
  let selected = "2,2";
  function draw() {
    const n = slider.valueAsNumber;
    const step = 270 / n;
    const x = i => 24 + step * i;
    const y = i => 296 - step * i;
    const nearest = new Map();
    const points = [];
    let previous = 0;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= n; j++) {
        const key = j / i;
        const point = { i,j, id:i + "," + j, blocker:nearest.get(key) };
        if (!point.blocker) {
          nearest.set(key,point);
          if (i < n && j < n) previous++;
        }
        points.push(point);
      }
    }
    view.querySelector("output").textContent = n + " × " + n;
    choice.replaceChildren(...points.map(p => new Option("(" + p.i + ", " + p.j + ")",p.id)));
    function inspect() {
      const hit = points.find(p => p.id === selected) || points.at(-1);
      choice.value = selected = hit.id;
      plot.replaceChildren();
      for (let i = 0; i <= n; i++) {
        node("path",{d:"M24 "+y(i)+"H294 M"+x(i)+" 296V26", stroke:i ? "#334164" : "#879cc4", "stroke-width":.7});
      }
      node("path",{d:"M24 296L"+x(hit.i)+" "+y(hit.j),stroke:"#ffbd63","stroke-width":2});
      node("circle",{cx:24,cy:296,r:4,fill:"#ffbd63"});
      for (const p of points) {
        const highlight = p === hit || p === hit.blocker;
        const color = highlight ? "#ffbd63" : p.blocker ? "#acbde1" : "#71e7d4";
        node("circle",{cx:x(p.i), cy:y(p.j),r:Math.min(5,step*.19)+(highlight?2:0),fill:p.blocker?"#101932":color, stroke:color, "stroke-width":highlight?2.3:1.3});
      }
      view.querySelector(".visibility-explain").textContent = "(" + hit.id + ") " +
        (hit.blocker ? "is hidden behind (" + hit.blocker.id + ") on the same line." : "is visible. No grid point lies between it and the origin.");
    }
    view.querySelector("strong").textContent = "A(" + n + ") = " + nearest.size + "   ·   ΔA = +" + (nearest.size - previous);
    view.querySelector(".visibility-count").textContent = nearest.size + " visible · " + (points.length - nearest.size) + " hidden";
    plot.onclick = event => {
      const rect = plot.getBoundingClientRect();
      const clamp = val => Math.max(1,Math.min(n,Math.round(val)));
      selected = clamp(((event.clientX-rect.left)*320/rect.width-24)/step) + "," + clamp((296-(event.clientY-rect.top)*320/rect.height)/step);
      inspect();
    };
    choice.onchange = () => { selected = choice.value; inspect(); };
    inspect();
  }
  slider.addEventListener("input",draw);
  draw();
  return {
    link: () => slider.value + "-" + selected.replace(",", "-"),
    restore(grid) {
      if (!/^\d{1,2}-\d{1,2}-\d{1,2}$/.test(grid)) return;
      const [n, x, y] = grid.split("-").map(Number);
      if (n < +slider.min || n > +slider.max || x < 1 || x > n || y < 1 || y > n) return;
      slider.value = n;
      selected = x + "," + y;
      draw();
    }
  };
};
