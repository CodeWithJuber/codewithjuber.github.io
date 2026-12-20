(() => {
  window.setupSounds = ({ effects, volume, toggle, readPref, savePref, notify }) => {
    let context;
    let lastTime = -1;
    const initial = Number(readPref("sound-volume"));
    const remembered =
      Number.isFinite(initial) && initial >= 0 && initial <= 100 && readPref("sound-volume") !== null
        ? initial
        : 35;
    volume.value = String(remembered);
    const level = document.querySelector("#level");
    const style = document.querySelector("#sound-style");
    const ui = document.querySelector("#ui-sounds");
    const games = document.querySelector("#game-sounds");
    const preview = document.querySelector("#sound-preview");
    const status = document.querySelector("#sound-status");
    effects.checked = readPref("sound-effects") !== "false";
    style.value = ["soft", "chime", "pixel"].includes(readPref("sound-style")) ? readPref("sound-style") : "auto";
    ui.checked = readPref("ui-sounds") !== "false";
    games.checked = readPref("game-sounds") !== "false";

    function sync() {
      const audible = effects.checked && volume.valueAsNumber > 0;
      level.textContent = volume.value + "%";
      toggle.setAttribute("aria-pressed", String(audible));
      toggle.setAttribute("aria-label", audible ? "Mute sounds" : "Turn on sounds");
      toggle.title = toggle.getAttribute("aria-label");
      volume.disabled = !effects.checked;
      style.disabled = ui.disabled = games.disabled = preview.disabled = !audible;
    }
    function sound(cue = "tap", category = "ui") {
      if (!effects.checked || Number(volume.value) === 0) return;
      if (category !== "preview" && !(category === "game" ? games.checked : ui.checked)) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        context ||= new AudioContext();
        if (context.state !== "running") context.resume().catch(() => {});
        const now = context.currentTime;
        if (cue !== "win" && now - lastTime < 0.045) return;
        lastTime = now;
        const windows = document.body.dataset.os === "windows";
        const selected = style.value === "auto" ? (windows ? "soft" : "chime") : style.value;
        const patterns = {
          tap: [[windows ? 600 : 720, 0, 0.045]],
          open: [
            [windows ? 470 : 550, 0, 0.075],
            [windows ? 700 : 830, 0.055, 0.1],
          ],
          close: [
            [590, 0, 0.065],
            [390, 0.055, 0.09],
          ],
          jump: [
            [430, 0, 0.05],
            [650, 0.045, 0.07],
          ],
          collect: [
            [880, 0, 0.055],
            [1320, 0.05, 0.09],
          ],
          win: [
            [523, 0, 0.09],
            [659, 0.085, 0.09],
            [784, 0.17, 0.1],
            [1047, 0.26, 0.16],
          ],
          error: [
            [260, 0, 0.1],
            [210, 0.1, 0.13],
          ],
          pause: [
            [560, 0, 0.055],
            [470, 0.05, 0.08],
          ],
          flip: [
            [740, 0, 0.035],
            [960, 0.035, 0.06],
          ],
        };
        const notes = patterns[cue] || patterns.tap;
        for (const [frequency, delay, duration] of notes) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const start = now + delay;
          oscillator.type = selected === "pixel" ? "square" : selected === "soft" ? "triangle" : "sine";
          oscillator.frequency.setValueAtTime(frequency, start);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(
            Math.max(0.0002, (Number(volume.value) / 100) * (selected === "pixel" ? 0.035 : 0.075)),
            start + 0.009,
          );
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(start);
          oscillator.stop(start + duration + 0.01);
          oscillator.addEventListener(
            "ended",
            () => {
              oscillator.disconnect();
              gain.disconnect();
            },
            { once: true },
          );
        }
      } catch {
        // The interface remains usable when audio is unavailable.
      }
    }
    function setEnabled(enabled, announce) {
      if (enabled && !volume.valueAsNumber) {
        volume.value = "35";
        savePref("sound-volume", volume.value);
      }
      effects.checked = enabled;
      savePref("sound-effects", String(enabled));
      sync();
      if (enabled) sound("open");
      if (announce && notify) notify(enabled ? "Sounds on" : "Sounds off");
    }
    effects.addEventListener("change", () => setEnabled(effects.checked, false));
    toggle.addEventListener("click", () => setEnabled(!effects.checked || !volume.valueAsNumber, true));
    volume.addEventListener("input", () => {
      savePref("sound-volume", volume.value);
      sync();
      sound("tap");
    });
    style.addEventListener("change", () => savePref("sound-style", style.value));
    ui.addEventListener("change", () => savePref("ui-sounds", String(ui.checked)));
    games.addEventListener("change", () => savePref("game-sounds", String(games.checked)));
    preview.addEventListener("click", () => {
      if (!(window.AudioContext || window.webkitAudioContext)) {
        status.textContent = "Sound is unavailable in this browser.";
        return;
      }
      sound("open", "preview");
      status.textContent = "Preview requested. Check your device volume.";
    });
    sound.reset = () => {
      effects.checked = true;
      volume.value = "35";
      style.value = "auto";
      ui.checked = games.checked = true;
      for (const [key, value] of [["sound-effects", true], ["sound-volume", 35], ["sound-style", "auto"], ["ui-sounds", true], ["game-sounds", true]]) savePref(key, String(value));
      status.textContent = "";
      sync();
    };
    sync();
    return sound;
  };
})();
