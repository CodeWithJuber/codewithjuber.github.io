(() => {
  const folders = {
    projects: { title: "Projects", items: [] },
    research: {
      title: "Research & writing",
      items: [
        [
          "BurhanKit",
          "Research plans, evidence and verification",
          "https://github.com/CodeWithJuber/burhankit",
          "tool",
        ],
        ["Mizan", "Agent architecture and Qur’anic Arabic", "https://github.com/CodeWithJuber/mizan", "tool"],
        [
          "Mizan Mind",
          "A method for weighing evidence",
          "https://github.com/CodeWithJuber/mizan-mind",
          "tool",
        ],
        [
          "Hikmah Stack research",
          "Research notes and references",
          "https://github.com/CodeWithJuber/hikmah-stack/blob/main/docs/RESEARCH.md",
          "writing",
        ],
        [
          "ForgeKit research",
          "Experiments and research files",
          "https://github.com/CodeWithJuber/forgekit/tree/master/research",
          "writing",
        ],
        [
          "Can machines act independently?",
          "An essay on autonomous software and feedback",
          "https://www.linkedin.com/feed/update/urn:li:activity:7494684550183161856/",
          "writing",
        ],
      ],
    },
    links: { title: "Links", items: [] },
  };
  let query = "";
  const store = "juberos-files-workspace";
  const validNote = item => item && typeof item.title === "string" && typeof item.body === "string";
  const validFolder = item => item && /^f-[a-z0-9]+$/.test(item.id) && typeof item.name === "string" &&
    (!item.parent || /^f-[a-z0-9]+$/.test(item.parent));
  const validBin = item => item && typeof item.name === "string" &&
    (item.type === "note" ? validNote(item.note) : item.type === "folder" &&
      Array.isArray(item.entries) && item.entries.every(validFolder) &&
      Array.isArray(item.notes) && item.notes.every(validNote));
  const validators = { notes: validNote, personal: validFolder, trash: validBin, favorites: item => typeof item === "string" };
  const binTitle = () => ({ windows:"Recycle Bin", ios:"Recently Deleted" })[document.body.dataset.os] || "Trash";
  let draft = { title: "", body: "", editing: -1 };
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  // A move and a restore each commit one snapshot, so a failed write cannot split them.
  const snapshot = read(store);
  const data = {};
  const migrated = new Map();
  for (const [key, valid] of Object.entries(validators)) {
    const legacyKey = "juberos-files-" + key;
    const values = snapshot?.[key] ?? read(legacyKey);
    data[key] = Array.isArray(values) ? values.filter(valid) : [];
    if (!snapshot && Array.isArray(values) && values.length === data[key].length) {
      migrated.set(legacyKey, JSON.stringify(values));
    }
  }
  function load(key) { return data[key].map(item => typeof item === "string" ? item : {...item}); }
  function commit(changes) {
    Object.assign(data, changes);
    let saved = true;
    try {
      localStorage.setItem(store, JSON.stringify(data));
    } catch {
      saved = false;
      document.dispatchEvent(new CustomEvent("juberfilemessage", {detail:"Storage unavailable. Changes only apply in this tab."}));
    }
    if (saved && migrated.size) {
      // Never remove an unreadable legacy list or one updated in another tab.
      try {
        for (const [key, raw] of migrated) {
          if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
        }
      } catch { /* The new snapshot was saved. Keeping a legacy copy is safe. */ }
      migrated.clear();
    }
    document.dispatchEvent(new CustomEvent("juberfileschange"));
    return saved;
  }
  function save(key, value) { return commit({ [key]:value }); }
  let drawings = "";
  function refresh() {
    if (window.appHash().startsWith("#files")) window.openFiles(document.querySelector("#files"), window.appHash().split("/").slice(1), drawings);
  }
  function ask(title, initial = null) {
    return new Promise(resolve => {
      const dialog = document.createElement("dialog");
      dialog.className = "file-dialog";
      dialog.setAttribute("aria-labelledby", "file-dialog-title");
      dialog.innerHTML = '<form><h2 id="file-dialog-title"></h2><label class="file-dialog-label">Folder name<input maxlength="80" required></label><div><button type="button" class="button file-dialog-cancel">Cancel</button><button type="submit" class="button primary">Continue</button></div></form>';
      dialog.querySelector("h2").textContent = title;
      dialog.querySelector("[type=submit]").textContent = initial !== null ? (initial ? "Rename" : "Create") :
        title.startsWith("Move") ? "Move" : "Delete";
      const input = dialog.querySelector("input");
      dialog.querySelector("label").hidden = initial === null;
      input.disabled = initial === null;
      if (initial !== null) input.value = initial;
      document.body.append(dialog);
      let answer = null;
      dialog.querySelector("form").addEventListener("submit", event => {
        event.preventDefault();
        answer = initial === null ? true : input.value.trim();
        if (initial !== null && !answer) { input.focus(); return; }
        dialog.close();
      });
      dialog.querySelector(".file-dialog-cancel").addEventListener("click", () => dialog.close());
      dialog.addEventListener("close", () => { dialog.remove(); resolve(answer); }, { once: true });
      dialog.showModal();
      if (initial !== null) { input.focus(); input.select(); }
    });
  }
  async function create(parent = "") {
    const name = await ask("New folder", "");
    if (!name?.trim()) return;
    const entries = load("personal");
    entries.push({ id: "f-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim().slice(0, 80), parent });
    save("personal", entries); refresh();
  }
  async function rename(id) {
    const entries = load("personal"), entry = entries.find(item => item.id === id);
    if (!entry) return;
    const name = await ask("Rename folder", entry.name);
    if (!name?.trim()) return;
    entry.name = name.trim().slice(0, 80); save("personal", entries); refresh();
  }
  async function trash(id) {
    const entries = load("personal"), entry = entries.find(item => item.id === id);
    if (!entry || !(await ask("Move “" + entry.name + "” and its contents to " + binTitle() + "?"))) return;
    const ids = new Set([id]);
    let size;
    do { size = ids.size; entries.forEach(item => { if (ids.has(item.parent)) ids.add(item.id); }); } while (ids.size !== size);
    const notes = load("notes"), removed = entries.filter(item => ids.has(item.id)), moved = notes.filter(note => ids.has(note.folder));
    const bin = load("trash");
    bin.push({ type: "folder", name: entry.name, entries: removed, notes: moved });
    const kept = notes.filter(note => !ids.has(note.folder));
    if (draft.editing >= 0) draft.editing = kept.indexOf(notes[draft.editing]);
    commit({trash:bin, personal:entries.filter(item => !ids.has(item.id)), notes:kept});
    if (ids.has(window.appHash().split("/")[1])) location.hash = "#files"; else refresh();
  }
  window.juberFiles = { list: () => load("personal").filter(item => !item.parent).map(({id,name}) => ({id,name})), countTrash: () => load("trash").length, create, rename, trash };
  function render(section, key) {
    const personal = load("personal").find(item => item.id === key);
    const folder = personal ? { title: personal.name, items: [] } : key === "trash" ? { title:binTitle() } : folders[key];
    section.replaceChildren();
    const shell = document.createElement("div");
    shell.className = "files-shell";
    shell.innerHTML = `<div class="files-head"><div><p class="files-eyebrow">JUBER’S DESKTOP</p><h2>Files</h2></div><label class="files-search"><span class="files-sr">Search files</span><input type="search" placeholder="Search files" autocomplete="off"></label></div><nav class="files-crumbs" aria-label="File location"><a href="#files">Files</a>${folder ? `<span aria-hidden="true">›</span><span aria-current="page"></span>` : ""}</nav><div class="files-content"></div>`;
    if (folder) {
      shell.querySelector("[aria-current=page]").textContent = folder.title;
      shell.querySelector(".files-head h2").textContent = folder.title;
    }
    if (section.classList.contains("active")) headingLevel(shell.querySelector(".files-head h2"), "h1");
    if (personal?.parent) {
      const parent = load("personal").find(item => item.id === personal.parent);
      if (parent) {
        const back = document.createElement("a");
        back.href = "#files/" + parent.id;
        back.textContent = parent.name;
        shell.querySelector("[aria-current=page]").before(back, "›");
      }
    }
    section.append(shell);
    if (!folder) shell.querySelector(".files-crumbs").remove();
    const search = shell.querySelector("input");
    search.value = query;
    const content = shell.querySelector(".files-content");
    function update() {
      const filter = search.value.trim().toLowerCase();
      query = search.value;
      content.replaceChildren();
      if (key === "notes") {
        const notes = load("notes");
        const form = document.createElement("form");
        form.className = "files-note-form";
        form.innerHTML =
          '<label>Title<input name="title" maxlength="80" required></label><label>Note<textarea name="body" maxlength="5000" required></textarea></label><button type="submit" class="button primary">Save note</button><button type="button" class="button files-cancel" hidden>Cancel editing</button><p role="status"></p>';
        const destination = document.createElement("select");
        destination.name = "folder";
        destination.setAttribute("aria-label", "Save note in");
        destination.add(new Option("My notes", ""));
        load("personal").forEach(item => destination.add(new Option(item.name,item.id)));
        destination.value = draft.folder || "";
        destination.hidden = destination.options.length === 1;
        form.querySelector("button").before(destination);
        let editing = draft.editing;
        const title = form.elements.title,
          body = form.elements.body,
          status = form.querySelector("[role=status]");
        const cancel = form.querySelector(".files-cancel");
        title.value = draft.title;
        body.value = draft.body;
        cancel.hidden = editing < 0;
        form.oninput = () => {
          draft = { title: title.value, body: body.value, editing, folder:destination.value };
        };
        cancel.onclick = () => {
          editing = -1;
          draft = { title: "", body: "", editing: -1 };
          form.reset();
          cancel.hidden = true;
        };
        form.onsubmit = (event) => {
          event.preventDefault();
          const name = title.value.trim(),
            text = body.value.trim();
          if (!name || !text) {
            status.textContent = "Enter a title and note.";
            return;
          }
          if (editing < 0 && notes.length >= 50) {
            status.textContent = "You can save up to 50 notes.";
            return;
          }
          const item = { title: name, body: text, at: Date.now(), folder: form.elements.folder?.value || "" };
          if (editing < 0) notes.unshift(item);
          else notes[editing] = item;
          const saved = save("notes", notes);
          draft = { title: "", body: "", editing: -1 };
          update();
          content.querySelector("[role=status]").textContent = saved
            ? "Note saved on this device."
            : "Storage unavailable. Note saved for this session.";
        };
        content.append(form);
        const list = document.createElement("div");
        list.className = "files-notes";
        notes.forEach((note, i) => {
          if (!(note.title + " " + note.body).toLowerCase().includes(filter)) return;
          const row = document.createElement("article");
          row.className = "files-note";
          const heading = document.createElement("strong");
          heading.textContent = note.title;
          const text = document.createElement("p");
          text.textContent = note.body;
          const edit = document.createElement("button");
          edit.type = "button";
          edit.textContent = "Edit";
          edit.onclick = () => {
            editing = i;
            destination.value = note.folder || "";
            draft = { title: note.title, body: note.body, editing: i, folder:destination.value };
            title.value = note.title;
            body.value = note.body;
            cancel.hidden = false;
            title.focus();
          };
          const remove = document.createElement("button");
          remove.type = "button";
          remove.textContent = "Delete";
          remove.onclick = async () => {
            if (!(await ask("Move this note to " + binTitle() + "?"))) return;
            const bin = load("trash");
            bin.push({ type: "note", name: note.title, note });


            if (draft.editing === i) draft = { title: "", body: "", editing: -1 };
            else if (draft.editing > i) draft.editing--;
            notes.splice(i, 1);
            const saved = commit({ notes, trash:bin });
            update();
            if (!saved)
              content.querySelector("[role=status]").textContent =
                "Storage unavailable. Deleted for this session only.";
          };
          const move = document.createElement("select"); move.setAttribute("aria-label", "Move " + note.title + " to folder");
          move.add(new Option("My notes", ""));
          load("personal").forEach(item => move.add(new Option(item.name, item.id)));
          move.value = note.folder || "";
          move.onchange = () => { notes[i].folder = move.value; save("notes", notes); };
          row.append(heading, text, edit, remove, move);
          list.append(row);
        });
        if (!list.children.length) {
          const empty = document.createElement("p");
          empty.className = "files-empty";
          empty.textContent = filter ? "No matching notes." : "Your notes will appear here on this device.";
          list.append(empty);
        }
        content.append(list);
        return;
      }
      if (key === "trash") {
        const bin = load("trash");

        bin.forEach((item, i) => {
          if (!item.name.toLowerCase().includes(filter)) return;
          const row = document.createElement("div"); row.className = "files-trash-row";
          const name = document.createElement("strong"); name.textContent = item.name || "Untitled";
          const restore = document.createElement("button"); restore.textContent = "Restore";
          restore.onclick = () => {
            const personal = load("personal");
            const entries = item.entries || [];
            const ids = new Set([...personal,...entries].map(folder => folder.id));
            for (const entry of entries) {
              personal.push({ ...entry, parent: ids.has(entry.parent) ? entry.parent : "" });
            }
            const notes = load("notes");
            for (const note of item.type === "note" ? [item.note] : item.notes) {
              notes.push({ ...note, folder:ids.has(note.folder) ? note.folder : "" });
            }
            bin.splice(i,1);
            commit({ notes, personal, trash:bin });
            update();
          };
          const remove = document.createElement("button"); remove.textContent = "Delete permanently";
          remove.onclick = async () => { if (await ask("Delete permanently?")) { bin.splice(i, 1); save("trash", bin); update(); } };
          row.append(name, restore, remove); content.append(row);
        });
        if (!bin.length) { const empty = document.createElement("p"); empty.textContent = binTitle() + " is empty."; content.append(empty); }
        else { const empty = document.createElement("button"); empty.textContent = "Empty " + binTitle(); empty.onclick = async () => { if (await ask("Permanently delete everything in " + binTitle() + "?")) { save("trash", []); update(); } }; content.append(empty); }
        return;
      }
      if (personal || !folder) {
        const toolbar = document.createElement("div"); toolbar.className = "files-personal-toolbar";
        const add = document.createElement("button"); add.className = "button"; add.textContent = "New folder"; add.onclick = () => create(personal?.id || "");
        toolbar.append(add);
        if (!personal) {
          const bin = document.createElement("a");
          bin.className = "button files-bin";
          bin.href = "#files/trash";
          bin.textContent = binTitle() + " (" + data.trash.length + ")";
          toolbar.append(bin);
        }
        if (personal) {
          const edit = document.createElement("button"); edit.className = "button"; edit.textContent = "Rename"; edit.onclick = () => rename(personal.id);
          const remove = document.createElement("button"); remove.className = "button"; remove.textContent = "Move to " + binTitle(); remove.onclick = () => trash(personal.id);
          toolbar.append(edit, remove);
        }
        content.append(toolbar);
        const own = document.createElement("div"); own.className = "files-folders";
        load("personal").filter(item => item.name.toLowerCase().includes(filter) &&
          ((!personal && filter) || (item.parent || "") === (personal?.id || ""))).forEach(item => {
          const link = document.createElement("a"); link.className = "files-folder"; link.href = "#files/" + item.id;
          const icon = document.createElement("span"); icon.className = "files-folder-icon";
          const title = document.createElement("strong"); title.textContent = item.name;
          link.append(icon, title); own.append(link);
        });
        if (own.children.length) content.append(own);
        if (personal) {
          load("notes").filter(note => note.folder === personal.id && (note.title + " " + note.body).toLowerCase().includes(filter))
            .forEach(note => {
              const row = document.createElement("p");
              row.className = "folder-note";
              row.textContent = note.title + " — " + note.body;
              content.append(row);
            });
          const move = document.createElement("a");
          move.href = "#files/notes";
          move.className = "text-link";
          move.textContent = "Add or edit notes →";
          move.onclick = () => {
            if (!draft.title && draft.editing < 0) draft.folder = personal.id;
          };
          content.append(move);
          return;
        }
      }
      if (!folder && !filter) {
        const grid = document.createElement("div");
        grid.className = "files-folders";
        for (const [id, entry] of Object.entries(folders)) {
          const link = document.createElement("a");
          link.className = "files-folder";
          link.href = "#files/" + id;
          link.innerHTML = `<span class="files-folder-icon" aria-hidden="true"></span><strong>${entry.title}</strong><small>${entry.items.length} item${entry.items.length !== 1 ? "s" : ""}</small><span class="files-arrow" aria-hidden="true">↗</span>`;
          grid.append(link);
        }
        content.append(grid);
        return;
      }
      const favorites = load("favorites");
      const rows =
        key === "favorites"
          ? folders.favorites.items.filter((item) => favorites.includes(item[2]))
          : folder
            ? folder.items
            : Object.entries(folders)
                .filter(([id]) => id !== "notes")
                .flatMap(([, value]) => value.items);
      const seen = new Set();
      const matches = rows.filter((item) => {
        if (seen.has(item[2])) return false;
        seen.add(item[2]);
        return (item[0] + " " + item[1]).toLowerCase().includes(filter);
      });
      const list = document.createElement("div");
      list.className = "files-list";
      const icons = new Map(
        [...document.querySelectorAll(".game-list a")].map((link) => [link.hash, link.querySelector("img")])
      );
      matches.forEach(([name, description, href, type]) => {
        const a = document.createElement("a");
        a.className = "files-row";
        a.href = href;
        if (type === "pdf") a.download = "";
        const icon = icons.get(href)?.cloneNode() || document.createElement("span");
        icon.className = "files-file-icon " + type;
        icon.setAttribute("aria-hidden", "true");
        if (!icons.get(href))
          icon.textContent = type === "pdf" ? "PDF" : type === "writing" ? "✎" : type === "tool" ? "⌘" : "↗";
        const info = document.createElement("span");
        info.className = "files-info";
        const title = document.createElement("strong");
        title.textContent = name;
        const detail = document.createElement("small");
        detail.textContent = description;
        info.append(title, detail);
        const arrow = document.createElement("span");
        arrow.className = "files-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = type === "pdf" ? "↓" : href.startsWith("#") ? "→" : "↗";
        a.append(icon, info, arrow);
        const row = document.createElement("div");
        row.className = "files-entry";
        const star = document.createElement("button");
        star.type = "button";
        star.className = "files-star";
        const starred = favorites.includes(href);
        star.textContent = starred ? "★" : "☆";
        star.setAttribute("aria-label", (starred ? "Remove favorite " : "Add favorite ") + name);
        star.setAttribute("aria-pressed", String(starred));
        star.onclick = () => {
          save("favorites", starred ? favorites.filter((value) => value !== href) : [...favorites, href]);
          update();
        };
        row.append(a, star);
        list.append(row);
      });
      if (!matches.length && !content.querySelector(".files-folder")) {
        const empty = document.createElement("p");
        empty.className = "files-empty";
        empty.textContent =
          key === "favorites" && !filter
            ? "Star a file to save it here."
            : key === "recent" && !filter
              ? "Your recently opened apps will appear here."
              : "No files found. Try another search.";
        content.append(empty);
      } else content.append(list);
    }
    search.addEventListener("input", update);
    update();
  }
  window.openFiles = (section, parameters = [], saved = "") => {
    folders.games = {
      title: "Games",
      items: [...document.querySelectorAll(".game-list a")].map((a) => [
        a.querySelector("span")?.textContent || "Game",
        a.querySelector("small")?.textContent || "Play",
        a.hash,
        "tool",
      ]),
    };
    folders.projects.items = [...document.querySelectorAll(".projects article[id]")].map((article) => [
      article.querySelector("h3")?.textContent.replace("↗", "").trim() || article.id,
      article.querySelector("p")?.textContent || "",
      "#work/" + article.id,
      "tool",
    ]);
    for (const article of document.querySelectorAll(".more-work article")) {
      const link = article.querySelector("h3 a");
      if (link)
        folders.projects.items.push([
          link.textContent.replace("↗", "").trim(),
          article.querySelector("p")?.textContent || "",
          link.getAttribute("href"),
          "link",
        ]);
    }
    folders.projects.items.push([
      "GitHub activity",
      "Filter recent public repositories",
      "#work/repos",
      "tool",
    ]);
    folders.links.items = [...document.querySelectorAll(".contact .channels a")].map((a) => [
      a.childNodes[0]?.textContent.trim() || "Link",
      a.querySelector("small")?.textContent || "",
      a.getAttribute("href"),
      a.hasAttribute("download") ? "pdf" : "link",
    ]);
    const email = document.querySelector(".contact .email");
    folders.links.items.unshift(["All profiles", "Juber Shaikh and Hostlelo channels", "#contact", "link"]);
    if (email) folders.links.items.unshift(["Email", email.textContent, email.href, "link"]);
    folders.recent = {
      title: "Recent",
      items: (window.juberRecent?.() || [])
        .filter(
          (item) =>
            typeof item.hash === "string" &&
            /^#(work|arcade|lab|files|contact|journey|experience|evidence|writing)(\/|$)/.test(item.hash)
        )
        .map((item) => [item.title || "App", "Recently opened", item.hash, "tool"]),
    };
    folders.notes = { title: "My notes", items: load("notes") };
    const names = { wave: "Waves", rose: "Rose", seeds: "Seeds", orbit: "Orbits" };
    drawings = saved || "";
    const savedDesigns = (saved || "")
      .split(",")
      .filter((value) => /^lab\/(wave|rose|seeds|orbit)\/[1-9]\/[1-9]\/\d{1,3}$/.test(value));
    folders.drawings = {
      title: "My drawings",
      items: savedDesigns.map((value) => {
        const [, kind, ...params] = value.split("/");
        return [names[kind] + " · " + params.join(" / "), "Reopen in Math Lab", "#" + value, "tool"];
      }),
    };
    const seenFavorites = new Set();
    const favorites = load("favorites");
    folders.favorites = {
      title: "Favorites",
      items: Object.entries(folders)
        .filter(([id]) => id !== "favorites" && id !== "notes")
        .flatMap(([, value]) => value.items)
        .filter((item) => {
          if (!favorites.includes(item[2]) || seenFavorites.has(item[2])) return false;
          seenFavorites.add(item[2]);
          return true;
        }),
    };
    if (!section) return;
    query = "";
    const requested = parameters[0];
    render(section, requested === "trash" || load("personal").some(item => item.id === requested) || Object.hasOwn(folders, requested) ? requested : "");
  };
})();
