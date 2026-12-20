window.setupDesktopFiles = function ({ suspendGame, notify }) {
  const files = window.juberFiles;
  const icons = document.querySelector(".desk-icons");
  const body = document.body;
  const phoneGrid = document.querySelector(".phone-grid");
  const menu = document.createElement("dialog");
  menu.className = "desk-menu";
  menu.setAttribute("aria-label", "Desktop options");
  body.append(menu);
  const phone = () => body.classList.contains("handheld");
  const binName = () => ({ windows: "Recycle Bin", ios: "Recently Deleted" })[body.dataset.os] || "Trash";
  const personal = () => {
    const entries = files.list();
    return document.querySelector("#desk-sort").value === "name"
      ? entries.sort((a,b) => a.name.localeCompare(b.name)) : entries.reverse();
  };
  function draw() {
    const rows = [["notes","My notes","note-icon"],["research","Research","files-icon"]];
    if (document.querySelector("#pin-folders").checked) {
      for (const folder of personal()) rows.push([folder.id, folder.name, "files-icon"]);
    }
    rows.push(["trash", binName(), "bin-icon"]);
    icons.replaceChildren();
    phoneGrid.querySelectorAll(".pin-folder").forEach(link => link.remove());
    for (const [id, name, icon] of rows) {
      const link = document.createElement("a");
      link.href = "#files/" + id;
      link.dataset.fileId = id;
      link.title = name;
      link.innerHTML = '<span class="app-icon"><span class="pixel" aria-hidden="true"></span></span><span class="app-name"></span>';
      link.querySelector(".pixel").classList.add(icon);
      link.querySelector(".app-name").textContent = name;
      if (id.startsWith("f-")) {
        link.classList.add("pin-folder");
        link.setAttribute("aria-keyshortcuts","F2 Delete Shift+F10");
        phoneGrid.append(link.cloneNode(true));
      }
      if (id === "trash" && files.countTrash()) {
        const badge = document.createElement("span");
        badge.className = "bin-count";
        badge.textContent = String(files.countTrash());
        link.querySelector(".app-icon").append(badge);
      }
      icons.append(link);
    }
    const create = document.createElement("button");
    create.className = "desk-add";
    create.type = "button";
    create.innerHTML = '<span aria-hidden="true">+</span> New folder';
    create.addEventListener("click", () => files.create());
    icons.append(create);
  }
  function showMenu(x, y, link) {
    if (document.querySelector("dialog[open]")) return;
    suspendGame();
    menu.replaceChildren();
    function option(label, action, destructive = false) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.classList.toggle("destructive", destructive);
      button.addEventListener("click", () => {
        menu.close();
        action();
      });
      menu.append(button);
    }
    const id = link?.dataset.fileId;
    if (id) option("Open " + link.title, () => link.click());
    if (id?.startsWith("f-")) {
      option("Rename", () => files.rename(id));
      option("Move to " + binName(), () => files.trash(id), true);
    } else {
      option("New folder", () => files.create());
      option("My notes", () => { location.hash = "files/notes"; });
      if (id !== "trash") option("Open " + binName(), () => { location.hash = "files/trash"; });
    }
    menu.append(document.createElement("hr"));
    option("Change wallpaper", () => window.openPreferences("wallpaper"));
    option(phone() ? "Home screen settings" : "Desktop & icons", () => window.openPreferences("apps"));
    option("Visitor view", () => window.openPreferences("general"));
    menu.showModal();
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + "px";
    menu.querySelector("button").focus();
  }
  const pin = node => node.closest("[data-file-id]");
  function background(target) {
    if (!body.classList.contains("desktop")) return false;
    if (pin(target) || target === icons || target === body) return true;
    return phone() && body.classList.contains("at-home") && target.matches(".hero,.phone-launcher,.phone-grid");
  }
  document.addEventListener("contextmenu", event => {
    if (!background(event.target)) return;
    event.preventDefault();
    showMenu(event.clientX, event.clientY, pin(event.target));
  });
  menu.addEventListener("click", e => { if (e.target === menu) menu.close(); });
  menu.addEventListener("keydown", event => {
    if (!["ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const buttons = [...menu.querySelectorAll("button")];
    buttons[(buttons.indexOf(document.activeElement) + (event.key === "ArrowUp" ? -1 : 1) + buttons.length) % buttons.length].focus();
  });
  document.addEventListener("keydown", event => {
    const link = pin(event.target);
    if (!link || event.repeat || document.querySelector("dialog[open]")) return;
    const id = link.dataset.fileId;
    if (event.shiftKey && event.key === "F10") {
      const box = link.getBoundingClientRect();
      event.preventDefault();
      showMenu(box.left, box.bottom, link);
    } else if (id.startsWith("f-") && ["F2","Delete"].includes(event.key)) {
      event.preventDefault();
      if (event.key === "F2") files.rename(id);
      else files.trash(id);
    }
  });
  let timer;
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch" || !background(e.target)) return;
    clearTimeout(timer);
    timer = setTimeout(() => showMenu(e.clientX, e.clientY, pin(e.target)), Number(document.querySelector("#press-delay").value));
  });
  for (const event of ["pointermove","pointerup","pointercancel"]) document.addEventListener(event, () => clearTimeout(timer));
  document.addEventListener("juberdisplaychange", draw);
  document.addEventListener("juberfileschange", draw);
  document.addEventListener("juberfilemessage", e => notify(e.detail));
  draw();
};
