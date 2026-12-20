(() => {
  const deadlines = new Map();
  let active = 0;
  const listeners = new Set();
  const cooldownKey = 'juberos-request-cooldowns';
  try {
    const stored = JSON.parse(sessionStorage.getItem(cooldownKey) || '{}');
    for (const [host, until] of Object.entries(stored)) {
      if (Number.isFinite(until) && until > Date.now() && until <= Date.now() + 3600000) deadlines.set(host, until);
    }
  } catch {}
  function rememberCooldowns() {
    try { sessionStorage.setItem(cooldownKey, JSON.stringify(Object.fromEntries(deadlines))); } catch {}
  }
  function publish() { listeners.forEach(fn => fn(active)); }
  window.juberRequest = async (url, options) => {
    const endpoint = new URL(url, location.href);
    const host = endpoint.hostname;
    const deadline = Math.max(deadlines.get(host) || 0, deadlines.get(endpoint.href) || 0);
    if (deadline > Date.now()) throw new Error('Rate limited until ' + new Date(deadline).toLocaleTimeString());
    active++; publish();
    try {
      const response = await fetch(url, options);
      if (response.status === 429 || response.status === 403) {
        const header = response.headers.get('retry-after');
        // A permission failure on one workflow does not exhaust the events API.
        if (response.status === 403 && !header && response.headers.get('x-ratelimit-remaining') !== '0') {
          deadlines.set(endpoint.href, Date.now() + 60000);
          rememberCooldowns();
          return response;
        }
        const retry = Number(header);
        const retryDate = Date.parse(header);
        const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
        const until = Number.isFinite(retry) && retry > 0 ? Date.now() + retry * 1000 : retryDate > Date.now() ? retryDate : reset > Date.now() ? reset : Date.now() + 60000;
        const bounded = Math.min(until, Date.now() + 3600000);
        deadlines.set(host, bounded);
        rememberCooldowns();
        throw new Error('Rate limited until ' + new Date(bounded).toLocaleTimeString());
      }
      return response;
    } finally { active--; publish(); }
  };
  window.setupPrivacyInspector = prefs => {
    const section = prefs.querySelector('[data-group="privacy"]');
    if (!section || section.querySelector('.privacy-inspector')) return;
    const panel = document.createElement('div');
    panel.className = 'privacy-inspector';
    panel.innerHTML = '<h4>Privacy inspector</h4><p class="privacy-network" role="status"></p><p>Public project checks contact GitHub and npm. Notes, drawings, scores and preferences stay in this browser.</p><p class="privacy-usage"></p><div class="privacy-actions"><button type="button" class="button privacy-export">Export notes and drawings</button><button type="button" class="button privacy-clear">Delete all JuberOS data</button></div><p class="privacy-message" role="status"></p>';
    section.append(panel);
    const network = panel.querySelector('.privacy-network');
    const updateNetwork = n => { network.textContent = n ? n + ' public request' + (n === 1 ? '' : 's') + ' in progress' : 'Network quiet · no public data requests in progress'; };
    listeners.add(updateNetwork); updateNetwork(active);
    const keys = () => Object.keys(localStorage).filter(key => key.startsWith('juberos-'));
    function usage() {
      try {
        const groups = { 'Notes and folders':0, Drawings:0, Scores:0, Preferences:0 };
        for (const key of keys()) {
          const group = /files-(workspace|notes|personal|trash)/.test(key) ? 'Notes and folders' : /draw|lab-/.test(key) ? 'Drawings' : /score|player/.test(key) ? 'Scores' : 'Preferences';
          groups[group] += (key.length + (localStorage.getItem(key) || '').length) * 2;
        }
        panel.querySelector('.privacy-usage').textContent = Object.entries(groups).map(([name,size]) => name + ' ' + (size / 1024).toFixed(1) + ' KB').join(' · ');
      } catch { panel.querySelector('.privacy-usage').textContent = 'Browser storage is unavailable.'; }
    }
    usage();
    prefs.addEventListener('toggle', usage);
    panel.querySelector('.privacy-export').addEventListener('click', () => {
      try {
        const values = {};
        for (const key of keys()) if (/^juberos-(files-(workspace|notes|personal|trash)|drawings|lab-design|lab-art|lab-draft)/.test(key)) values[key] = localStorage.getItem(key);
        const blob = new Blob([JSON.stringify({format:'JuberOS backup',version:1,exportedAt:new Date().toISOString(),data:values},null,2)],{type:'application/json'});
        const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'juberos-backup.json'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href),1000);
        panel.querySelector('.privacy-message').textContent = 'Backup downloaded to this device.';
      } catch { panel.querySelector('.privacy-message').textContent = 'Could not access browser storage.'; }
    });
    panel.querySelector('.privacy-clear').addEventListener('click', () => {
      const dialog = document.createElement('dialog');
      dialog.className = 'privacy-confirm';
      dialog.innerHTML = '<form method="dialog"><h3>Delete all JuberOS data?</h3><p>Notes, folders, drawings, scores and preferences stored on this device will be permanently removed. Export a backup first if you want to keep notes and drawings.</p><div><button value="cancel" class="button">Cancel</button><button value="delete" class="button">Delete data</button></div></form>';
      document.body.append(dialog);
      dialog.addEventListener('close', () => {
        if (dialog.returnValue === 'delete') {
          try {
            for (const key of keys()) localStorage.removeItem(key);
            for (const key of Object.keys(sessionStorage)) if (key.startsWith('juberos-')) sessionStorage.removeItem(key);
            const root = new URL(location.protocol === 'file:' ? 'index.html' : '.', document.baseURI);
            root.searchParams.set('reset', Date.now());
            root.hash = 'top';
            location.replace(root);
          }
          catch { panel.querySelector('.privacy-message').textContent = 'Some data could not be deleted.'; }
        }
        dialog.remove();
      }, {once:true});
      dialog.showModal();
    });
  };
})();
