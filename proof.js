(() => {
  const repo = 'https://github.com/CodeWithJuber/forgekit';
  const api = 'https://api.github.com';
  let settings;
  let proof;
  async function fetchJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await window.juberRequest(url, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error('Unavailable');
      return await response.json();
    } finally { clearTimeout(timer); }
  }
  function setupProof() {
    const shell = document.querySelector('.showcase-browser .showcase-shell');
    if (!shell || shell.querySelector('.live-proof')) return;
    const box = document.createElement('section');
    box.className = 'live-proof';
    box.innerHTML = '<div class="proof-heading"><div><p>FORGEKIT · PUBLIC DATA</p><h3>Live project activity</h3></div><button type="button">Refresh</button></div><p class="proof-status" role="status"></p><div class="proof-metrics"></div>';
    shell.append(box);
    const metrics = box.querySelector('.proof-metrics');
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.className = 'proof-jump';
    jump.textContent = 'Live activity ↓';
    shell.before(jump);
    jump.addEventListener('click', () => {
      box.querySelector('h3').tabIndex = -1;
      box.querySelector('h3').focus({preventScroll:true});
      box.scrollIntoView({block:'nearest'});
    });
    const mergedLink = day => repo + '/pulls?q=is%3Apr+is%3Amerged+merged%3A' + day;
    const definitions = [
      ['Merged today · UTC', mergedLink(new Date().toISOString().slice(0,10)), day => api + '/search/issues?q=' + encodeURIComponent('repo:CodeWithJuber/forgekit is:pr is:merged merged:' + day), d => !d.incomplete_results && Number.isSafeInteger(d.total_count) ? String(d.total_count) : null],
      ['Latest CI run', repo + '/actions/workflows/ci.yml', () => api + '/repos/CodeWithJuber/forgekit/actions/workflows/ci.yml/runs?per_page=1', d => {
        const run = d.workflow_runs?.[0];
        const state = run?.conclusion || run?.status;
        return typeof state === 'string' && run.name ? state.replace(/_/g, ' ') + ' · ' + run.name : null;
      }],
      ['npm downloads · last 7 days', 'https://www.npmjs.com/package/@codewithjuber/forgekit', () => 'https://api.npmjs.org/downloads/point/last-week/%40codewithjuber%2Fforgekit', d => Number.isSafeInteger(d.downloads) ? d.downloads.toLocaleString() : null]
    ];
    definitions.forEach(([label, link]) => { const a=document.createElement('a'); a.href=link; a.innerHTML='<span></span><strong>Not checked</strong><span hidden></span>'; a.firstChild.textContent=label; metrics.append(a); });
    async function refresh() {
      const status=box.querySelector('.proof-status'); const button=box.querySelector('button');
      button.disabled=true; status.textContent='Checking public sources…';
      try {
        const day = new Date().toISOString().slice(0,10);
        metrics.firstChild.href = mergedLink(day);
        const urls = definitions.map(([,,url]) => url(day));
        const result = await Promise.allSettled(definitions.map(async ([,,,parse], i) => {
          const value = parse(await fetchJSON(urls[i]));
          if (value === null) throw new Error('Unavailable');
          return value;
        }));
        const now = Date.now();
        result.forEach((item,i) => {
          const key = 'forgekit-source-' + i;
          const metric = metrics.children[i];
          const label = metric.lastChild;
          const value = metric.querySelector('strong');
          label.hidden = true;
          if (item.status === 'fulfilled') {
            value.textContent = item.value;
            settings.savePref(key, JSON.stringify({url:urls[i], value:item.value, at:now}));
            return;
          }
          value.textContent = 'Unavailable';
          let saved;
          try { saved = JSON.parse(settings.readPref(key)); } catch { return; }
          if (saved?.url !== urls[i] || typeof saved.value !== 'string' ||
              !Number.isFinite(saved.at) || saved.at > now || now - saved.at > 86400000) return;
          value.textContent = saved.value;
          label.textContent = 'Saved ' + new Date(saved.at).toLocaleString();
          label.hidden = false;
        });
        const failed = result.some(item => item.status === 'rejected');
        const limited = result.find(item => item.status === 'rejected' && /Rate limited until/.test(item.reason?.message || ''));
        status.textContent = (limited ? 'Some sources unavailable. ' + limited.reason.message + '. Tried ' : failed ? 'Some sources unavailable. Tried ' : 'Checked ') +
          new Date(now).toLocaleString() + '. Select a metric for its source.';
      } catch {
        status.textContent = 'Could not check project activity. Try Refresh later.';
      } finally { button.disabled = false; }
    }
    box.querySelector('button').addEventListener('click',refresh);
    proof = {box, jump};
    if(settings.readPref('auto-refresh') !== 'false') refresh();
    else box.querySelector('.proof-status').textContent='Automatic refresh is off. Select Refresh to check.';
  }
  function setupCalendar() {
    const section = document.querySelector('#calendar');
    if (section.dataset.ready) return;
    section.dataset.ready = 'true';
    section.innerHTML = '<div class="calendar-head"><div><p>CODEWITHJUBER · GITHUB</p><h2>Activity calendar</h2></div><button type="button" class="button">Refresh</button></div><p class="calendar-status" role="status"></p><div class="calendar-details" hidden><a class="latest-event"></a><div class="month-head"><strong></strong><label>Repository <select></select></label></div><div class="calendar-grid"></div><p class="calendar-limit">Dates are in UTC. Only the latest 100 public events are available. Unmarked days have no data in this sample.</p><div class="calendar-events"></div></div><a class="text-link" href="https://github.com/CodeWithJuber">Full contribution history on GitHub ↗</a>';
    const grid = section.querySelector('.calendar-grid');
    const events = section.querySelector('.calendar-events');
    const status = section.querySelector('.calendar-status');
    const details = section.querySelector('.calendar-details');
    const latest = section.querySelector('.latest-event');
    const filter = section.querySelector('select');
    const refreshButton = section.querySelector('button');
    // A Pages build and a public GitHub event are different timestamps.
    async function showBuildDate() {
      if (location.protocol === 'file:') return;
      try {
        const build = await fetchJSON('site-build.json');
        const stamp = Date.parse(build?.builtAt);
        if (!Number.isFinite(stamp)) return;
        const date = document.createElement('p');
        date.className = 'calendar-limit';
        date.textContent = 'JuberOS built ' + new Date(stamp).toLocaleString();
        section.append(date);
      } catch { /* A standalone copy can run without a Pages build stamp. */ }
    }
    showBuildDate();
    let data = [], selected = '';
    const format = stamp => new Date(stamp).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
    const action = type => type.replace(/Event$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
    function show(day) {
      selected = day;
      for (const cell of grid.querySelectorAll('button')) cell.setAttribute('aria-pressed', String(cell.dataset.date === day));
      const rows = data.filter(item => item.day === day && (!filter.value || item.repo === filter.value));
      const title = document.createElement('h3');
      title.textContent = format(day) + ' · ' + rows.length + ' public event' + (rows.length === 1 ? '' : 's');
      events.replaceChildren(title);
      const groups = new Map();
      for (const item of rows) {
        const key = item.repo + '/' + item.type;
        if (!groups.has(key)) groups.set(key, {...item, count:0});
        groups.get(key).count++;
      }
      for (const entry of groups.values()) {
        const row = document.createElement('a');
        row.href = 'https://github.com/' + entry.repo;
        const strong = document.createElement('strong');
        strong.textContent = entry.repo.split('/')[1];
        const detail = document.createElement('span');
        detail.textContent = action(entry.type) + ' × ' + entry.count;
        row.append(strong,detail);
        events.append(row);
      }
    }
    function draw() {
      const rows = data.filter(item => !filter.value || item.repo === filter.value);
      if (!rows.length) return;
      const end = Date.parse(rows[0].day);
      const start = end - 27 * 86400000;
      section.querySelector('.month-head strong').textContent = format(start) + ' – ' + format(end);
      grid.replaceChildren();
      for (let i = 0; i < 7; i++) {
        const label = document.createElement('span');
        label.textContent = new Date(start + i * 86400000).toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'});
        grid.append(label);
      }
      for (let i = 0; i < 28; i++) {
        const day = new Date(start + i * 86400000).toISOString().slice(0,10);
        const count = rows.filter(item => item.day === day).length;
        const cell = document.createElement(count ? 'button' : 'span');
        cell.textContent = Number(day.slice(-2));
        if (count) {
          cell.type = 'button';
          cell.dataset.date = day;
          cell.title = day + ' · ' + count + ' events';
          cell.setAttribute('aria-label',cell.title);
          cell.addEventListener('click', () => show(day));
        }
        grid.append(cell);
      }
      show(rows.some(item => item.day === selected) && Date.parse(selected) >= start ? selected : rows[0].day);
    }
    const cacheKey = 'calendar-events';
    function renderEvents(rows) {
      if (!Array.isArray(rows)) throw new Error('Invalid events');
      const valid = rows.slice(0,100).filter(row =>
        typeof row?.type === 'string' && typeof row.repo === 'string' &&
        /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(row.repo) &&
        typeof row.time === 'string' && Number.isFinite(Date.parse(row.time)));
      if (rows.length && !valid.length) throw new Error('Invalid events');
      data = valid.map(({repo,type,time}) => ({repo,type,time,day:new Date(time).toISOString().slice(0,10)}))
        .sort((a,b) => Date.parse(b.time) - Date.parse(a.time));
      details.hidden = !data.length;
      if (!data.length) return;
      const first = data[0];
      const when = first.day === new Date().toISOString().slice(0,10) ? 'Today (UTC)' : format(first.time);
      latest.textContent = 'Latest · ' + first.repo + ' · ' + action(first.type) + ' · ' + when + ' ↗';
      latest.href = 'https://github.com/' + first.repo;
      const previous = filter.value;
      const repos = new Set(data.map(item => item.repo));
      filter.replaceChildren(new Option('All repositories',''));
      for (const name of repos) filter.add(new Option(name.split('/')[1],name));
      if (repos.has(previous)) filter.value = previous;
      draw();
    }
    async function refresh() {
      refreshButton.disabled = true;
      status.textContent = 'Checking GitHub…';
      try {
        const payload = await fetchJSON(api + '/users/CodeWithJuber/events/public?per_page=100');
        if (!Array.isArray(payload)) throw new Error('Invalid events');
        renderEvents(payload.map(event => ({repo:event?.repo?.name, type:event?.type, time:event?.created_at})));
        const at = Date.now();
        settings.savePref(cacheKey, JSON.stringify({at,rows:data}));
        status.textContent = data.length ? 'Checked ' + new Date(at).toLocaleString() : 'No public events were returned.';
      } catch (error) {
        const reason = /Rate limited until/.test(error?.message || '') ? error.message + '.' : 'GitHub is unavailable.';
        status.textContent = reason + ' Try Refresh later. Explore ForgeKit, Mizan and BurhanKit on GitHub using the links below.';
        try {
          const saved = JSON.parse(settings.readPref(cacheKey));
          const age = Date.now() - saved?.at;
          if (Number.isFinite(saved?.at) && age >= 0 && age < 86400000 && saved.rows?.length) {
            renderEvents(saved.rows);
            status.textContent = reason + ' Showing events saved ' + new Date(saved.at).toLocaleString() + '.';
          } else details.hidden = true;
        } catch { details.hidden = true; }
      } finally { refreshButton.disabled = false; }
    }
    filter.addEventListener('change',draw);
    const fallback = document.createElement('p');
    fallback.className = 'calendar-limit';
    fallback.textContent = 'Explore public projects · ';
    for (const name of ['forgekit','mizan','burhankit']) {
      const link = document.createElement('a');
      link.href = 'https://github.com/CodeWithJuber/' + name;
      link.textContent = name + ' ↗';
      fallback.append(link, document.createTextNode('  '));
    }
    section.append(fallback);
    refreshButton.addEventListener('click',refresh);
    if (settings.readPref('auto-refresh') !== 'false') refresh();
    else status.textContent = 'Automatic refresh is off. Select Refresh to check.';
  }
  window.renderProof = options => {
    settings=options;
    if(options.route==='work' && options.parameters?.[0]==='forgekit') setupProof();
    if (proof) proof.box.hidden = proof.jump.hidden = !(options.route === 'work' && options.parameters?.[0] === 'forgekit');
    if(options.route==='calendar') setupCalendar();
  };
})();
