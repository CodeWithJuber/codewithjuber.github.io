window.setupSouvenir = function (lab, { notify }) {
  const link = document.createElement("a");
  link.className = "souvenir-link";
  link.href = "#lab/souvenir";
  link.textContent = "Create a keepsake →";
  const options = document.createElement("div");
  options.className = "lab-experiments";
  lab.querySelector(".lab-presets").after(options);
  options.append(link, lab.querySelector(".visibility-toggle"));
  const view = document.createElement("section");
  view.className = "souvenir-view";
  view.hidden = true;
  view.innerHTML = `<a href="#lab" class="souvenir-back">← Drawing studio</a><div class="souvenir-head"><h2 class="souvenir-title">Mathematical keepsake</h2><p>Turn a name into a geometric print. Change one letter to see the curve shift.</p></div><div class="souvenir-layout"><div class="souvenir-art"><svg viewBox="0 0 1000 1000" role="img" aria-label="A geometric mathematical print"></svg></div><div class="souvenir-controls"><label for="souvenir-word">Name or phrase</label><input id="souvenir-word" maxlength="80" value="JuberOS" autocomplete="off"><p>Your text stays on this device.</p><div class="souvenir-meta"><span>SEED <b></b></span><span>FORMULA <b></b></span></div><button type="button" class="button primary souvenir-svg">Save SVG</button><button type="button" class="button souvenir-png">Save PNG</button><button type="button" class="button souvenir-wallpaper">Use as wallpaper</button><p class="souvenir-status" role="status"></p></div></div>`;
  lab.append(view);
  const input = view.querySelector("input"), svg = view.querySelector("svg"), status = view.querySelector(".souvenir-status");
  let seed = 0;
  function draw() {
    seed = Array.from(input.value).reduce((n, char, i) => (n + char.codePointAt(0) * (i + 1)) % 1000003, 0);
    const a = 3 + seed % 7, b = 1 + Math.floor(seed / 7) % 3, phase = (seed % 360) * Math.PI / 180;
    const hue = seed % 360;
    const ns = "http://www.w3.org/2000/svg";
    svg.replaceChildren();
    svg.setAttribute("stroke","none");
    const el = (name, attrs, parent = svg) => {
      const node = document.createElementNS(ns, name);
      for (const [key,value] of Object.entries(attrs)) node.setAttribute(key, value);
      parent.append(node);
      return node;
    };
    el("rect",{width:1000,height:1000,fill:"#10152a"});
    el("circle",{cx:500,cy:465,r:402,fill:"none",stroke:"#ffffff",opacity:".13"});
    for (let layer=0; layer<13; layer++) {
      const points=[];
      for(let i=0;i<=1200;i++) {
        const t=i*Math.PI*2/1200;
        const r=235+145*Math.cos(a*t+phase+layer*.1);
        const angle=b*t-layer*.018;
        points.push((500+r*Math.cos(angle)).toFixed(2)+","+(465+r*Math.sin(angle)).toFixed(2));
      }
      el("polyline",{points:points.join(" "),fill:"none",stroke:"hsl("+((hue+layer*8)%360)+" 75% 72%)","stroke-width":2.4,opacity:.82});
    }
    const text=el("text",{x:65,y:920,fill:"#e4e8ff","font-family":"monospace","font-size":20,"letter-spacing":3});
    text.textContent="JUBEROS / MATH LAB    •    SEED "+seed;
    const formula=el("text",{x:65,y:955,fill:"#e4e8ff","font-family":"monospace","font-size":18});
    formula.textContent="r = 235 + 145 cos("+a+"t + "+hue+"° + 0.1k), θ = "+b+"t − 0.018k, k = 0…12";
    view.querySelector(".souvenir-meta span:first-child b").textContent=seed;
    view.querySelector(".souvenir-meta span:last-child b").textContent=formula.textContent;
    status.textContent="";
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function serialize() {
    const copy=svg.cloneNode(true);
    copy.setAttribute("width","2000"); copy.setAttribute("height","2000");
    return new XMLSerializer().serializeToString(copy);
  }
  input.addEventListener("input",draw);
  view.querySelector(".souvenir-svg").addEventListener("click",()=>{
    download(new Blob([serialize()],{type:"image/svg+xml"}),"juberos-pattern-"+seed+".svg");
    status.textContent="Your SVG is ready.";
  });
  view.querySelector(".souvenir-png").addEventListener("click",()=>{
    const url=URL.createObjectURL(new Blob([serialize()],{type:"image/svg+xml"}));
    const image=new Image();
    image.onload=()=>{
      try {
        const canvas=document.createElement("canvas"); canvas.width=2000; canvas.height=2000;
        canvas.getContext("2d").drawImage(image,0,0,2000,2000);
        canvas.toBlob(blob=>{ if(blob) { download(blob,"juberos-wallpaper-"+seed+".png"); status.textContent="Your wallpaper is ready."; } else status.textContent="Could not create the PNG."; },"image/png");
      } catch { status.textContent="Could not create the PNG."; }
      finally { URL.revokeObjectURL(url); }
    };
    image.onerror=()=>{URL.revokeObjectURL(url);status.textContent="Could not create the PNG.";};
    image.src=url;
  });
  view.querySelector(".souvenir-wallpaper").addEventListener("click",()=>{
    if (typeof window.setMathWallpaper !== "function") { status.textContent="Wallpaper is unavailable."; return; }
    window.setMathWallpaper(svg, "lab/souvenir");
    status.textContent="Your print is now the JuberOS wallpaper.";
  });
  let ready=false;
  return { show(active) { view.hidden=!active; lab.classList.toggle("show-souvenir",active); if(active && !ready) { draw(); ready=true; } } };
};
