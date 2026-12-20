(() => {
  const allowed = new Set(["pulse", "teams", "empathy", "orbit", "focus", "debug", "memory", "lights", "merge"]);
  const registered = new Map();
  const pending = new Map();

  window.JuberGames = {
    register(id, mount) {
      if (!allowed.has(id) || typeof mount !== "function") return;
      const skills = {
        pulse: ["Timing", "Responded to a changing sequence", "#lab"],
        orbit: ["Spatial awareness", "Tracked moving objects across two paths", "#work/burhankit"],
        debug: ["Debugging", "Found the issue in a code example", "#work/forgekit"],
        teams: ["Collaboration", "Completed a team challenge", "#experience"],
        empathy: ["Perspective taking", "Explored responses to a situation", "#work/mizan-mind"],
        focus: ["Focus", "Completed a focused challenge", "#lab"],
        memory: ["Memory", "Matched patterns during a round", "#lab"],
        lights: ["Planning", "Worked through a changing grid", "#work/mizan"],
        merge: ["Problem solving", "Found a number combination", "#lab"]
      };
      registered.set(id, { mount(root, options) {
        const original = options.record;
        const detail = skills[id];
        mount(root, { ...options, record(score) {
          original(score);
          if (score === 0) root.querySelector('.game-skill')?.remove();
        }, complete() {
          if (!detail || root.querySelector('.game-skill')) return;
          const panel = document.createElement('aside');
          panel.className = 'game-skill';
          const title = document.createElement('strong');
          title.textContent = detail[0] + ' · in this game';
          const text = document.createElement('span');
          text.textContent = detail[1] + '.';
          const link = document.createElement('a');
          link.href = detail[2];
          link.textContent = 'Explore related work →';
          panel.append(title, text, link);
          root.append(panel);
        }});
      }});
    },
    load(id) {
      if (!allowed.has(id)) return Promise.reject(new Error("Unknown game"));
      if (registered.has(id)) return Promise.resolve(registered.get(id));
      if (pending.has(id)) return pending.get(id);
      const promise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        let timer;
        function finish(error) {
          clearTimeout(timer);
          script.onload = script.onerror = null;
          pending.delete(id);
          if (error) {
            script.remove();
            reject(error);
          } else resolve(registered.get(id));
        }
        script.onload = () => finish(registered.has(id) ? null : new Error("Game did not register"));
        script.onerror = () => finish(new Error("Game failed to load"));
        timer = setTimeout(() => finish(new Error("Game loading timed out")), 15000);
        script.src = new URL("games/" + id + ".js", document.baseURI).href;
        document.head.append(script);
      });
      pending.set(id, promise);
      return promise;
    },
  };
})();
