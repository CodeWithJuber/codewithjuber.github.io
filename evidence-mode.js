window.setupEvidenceMode = function ({ readPref, savePref }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'evidence-lens';
  dialog.setAttribute('aria-labelledby', 'lens-title');
  dialog.innerHTML = '<div class="lens-head"><div><small>JUBEROS / INSPECT</small><h2 id="lens-title">How it works</h2></div><button type="button" class="lens-close" aria-label="Close inspector">×</button></div><p class="lens-intro"></p><div class="lens-tabs" aria-label="Inspector view"><button type="button" data-view="proof">Proof</button><button type="button" data-view="code">Code</button><button type="button" data-view="decision">Decision</button></div><div class="lens-content" aria-live="polite"></div>';
  document.body.append(dialog);
  const source = 'https://github.com/CodeWithJuber/codewithjuber.github.io/blob/main/';
  const entries = {
    forgekit: {title:'ForgeKit', claim:'Trace dependencies and inspect public project activity.', evidence:'The dependency exercise uses editable sample data. CI, merged pull requests and npm downloads come from public services and include a check time.', decision:'Sample output stays separate from live measurements so each can be checked independently.', files:['showcase.js','proof.js'], flow:['Editable imports','Dependency trace','Public source links'], links:[['ForgeKit repository','https://github.com/CodeWithJuber/forgekit'],['Benchmark notes','https://github.com/CodeWithJuber/forgekit/blob/master/reports/benchmarks.md']], route:'#work/forgekit', action:'Open ForgeKit demo', live:true},
    mizan: {title:'Mizan', claim:'Explore permissions and a small transliteration exercise.', evidence:'The examples run locally using rules. They do not connect to a production language model.', decision:'Explicit examples let visitors inspect the boundaries of a simulation.', files:['showcase.js'], flow:['Choose an action','Apply local rules','Inspect the result'], links:[['Mizan repository','https://github.com/CodeWithJuber/mizan']], route:'#work/mizan', action:'Open Mizan demo'},
    atlas: {title:'Research Atlas', claim:'Explore a small selection of Arabic letters and language patterns.', evidence:'The atlas labels its sources and explains its scope. Computational observations are distinct from scholarly interpretation.', decision:'A bounded exhibit makes individual observations easier to inspect.', files:['atlas.js'], flow:['Choose a letter','Explore its connections','Read the source'], links:[['Mizan repository','https://github.com/CodeWithJuber/mizan']], route:'#work/mizan/atlas', action:'Open Research Atlas'},
    'mizan-mind': {title:'Mizan Mind', claim:'Compare approaches to questions about software and data.', evidence:'The example uses arithmetic and keyword rules in this browser.', decision:'A simulation remains available without claiming a live AI service.', files:['showcase.js'], flow:['Question','Local rules','Illustrative result'], links:[['Mizan Mind repository','https://github.com/CodeWithJuber/mizan-mind']], route:'#work/mizan-mind', action:'Open Mizan Mind demo'},
    burhankit: {title:'BurhanKit', claim:'Explore a research plan and its evidence checks.', evidence:'The interactive inputs use an illustrative sample rather than a published benchmark.', decision:'A repeatable example distinguishes measured inputs from assumptions.', files:['showcase.js'], flow:['Choose inputs','Compare values','Read limitations'], links:[['BurhanKit repository','https://github.com/CodeWithJuber/burhankit']], route:'#work/burhankit', action:'Open BurhanKit demo'},
    experience: {title:'Engineering experience', claim:'Explore selected work and peer feedback.', evidence:'Recognition includes public recommendations and attribution.', decision:'The portfolio avoids publishing employer-confidential material.', files:['index.html'], flow:['Experience','Peer feedback','Public profile'], links:[['LinkedIn profile','https://www.linkedin.com/in/jubershaikh/']], route:'#evidence', action:'Read recognition'},
    lab: {title:'Math Lab', claim:'Draw curves and explore visible points.', evidence:'The grid defines A(n) as the number of visible lattice points in its example.', decision:'The experiment shows its definition and allows individual points to be inspected.', files:['visibility.js','math-lab.js'], flow:['Choose a grid','Trace a sight line','Inspect a point'], links:[['Math Lab source',source+'visibility.js']], route:'#lab/visibility', action:'Explore the grid'},
    souvenir: {title:'Math Lab souvenir', claim:'Create a geometric composition from a phrase.', evidence:'The creation runs locally in the browser. The formula and seed identify the resulting pattern.', decision:'Local generation lets visitors create without sending their phrase to a server.', files:['souvenir.js'], flow:['Phrase','Deterministic seed','Geometric artwork'], links:[['Souvenir source',source+'souvenir.js']], route:'#lab/souvenir', action:'Create artwork'},
    calendar: {title:'Activity calendar', claim:'Inspect a sample of public GitHub activity.', evidence:'The calendar uses up to 100 public events and labels the last check. Private contributions are excluded.', decision:'A bounded public sample avoids presenting missing data as inactivity.', files:['proof.js'], flow:['Public GitHub events','Filter by repository','Select a day'], links:[['GitHub profile','https://github.com/CodeWithJuber']], route:'#calendar', action:'Open calendar'},
    files: {title:'Files', claim:'Organize personal notes and folders in JuberOS.', evidence:'Personal data is stored in this browser profile.', decision:'Local storage keeps personal notes out of a server database.', files:['files.js'], flow:['Edit locally','Save browser snapshot','Restore from Trash'], links:[['Files implementation',source+'files.js']], route:'#files', action:'Open Files'},
    terminal: {title:'Terminal', claim:'Explore JuberOS through a set of commands.', evidence:'Commands are handled by browser JavaScript and do not execute shell commands.', decision:'A fixed command set keeps the interaction predictable.', files:['terminal.js'], flow:['Enter command','Match supported action','Show result'], links:[['Terminal implementation',source+'terminal.js']], route:'#terminal', action:'Open Terminal'},
    default: {title:'JuberOS', claim:'Explore projects, research and interactive tools.', evidence:'The site runs in your browser. Notes, scores and preferences use local browser storage.', decision:'Accessible controls, reduced motion and a reading view give visitors different ways to explore.', files:['routes.js','script.js','index.html'], flow:['Public URL','Route selection','Accessible window'], links:[['JuberOS repository','https://github.com/CodeWithJuber/codewithjuber.github.io']], route:'#work', action:'Explore projects'}
  };
  const content = dialog.querySelector('.lens-content');
  let view = ['proof','code','decision'].includes(readPref('inspector-view')) ? readPref('inspector-view') : 'proof';
  function route() { return (window.appHash?.() || '#top').slice(1); }
  function current() {
    const parts = route().split('/');
    const key = parts[0] === 'work' ? (parts[1] === 'mizan' && parts[2] === 'atlas' ? 'atlas' : parts[1]) : (parts[0] === 'lab' && parts[1] === 'souvenir' ? 'souvenir' : parts[0]);
    return Object.hasOwn(entries,key) ? entries[key] : entries.default;
  }
  function link(label, href, internal) {
    const a = document.createElement('a');
    a.className = 'lens-link';
    a.href = href;
    a.textContent = label + (internal ? ' →' : ' ↗');
    if (internal) a.addEventListener('click', () => dialog.close());
    return a;
  }
  function showLive() {
    dialog.close();
    const go = () => {
      const jump = document.querySelector('.proof-jump:not([hidden])');
      if (jump) jump.click();
    };
    if (route() === 'work/forgekit') go();
    else {
      location.hash = 'work/forgekit';
      document.addEventListener('juberroutechange', go, {once:true});
    }
  }
  function render() {
    const entry = current();
    dialog.querySelector('.lens-intro').textContent = 'Inspect ' + entry.title;
    dialog.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    content.replaceChildren();
    const heading = document.createElement('h3');
    const text = document.createElement('p');
    heading.textContent = view === 'proof' ? 'Claim & evidence' : view === 'code' ? 'How the pieces fit' : 'Design decision';
    text.textContent = view === 'proof' ? entry.claim + ' ' + entry.evidence : view === 'code' ? 'Follow the steps, then inspect the implementation.' : entry.decision;
    content.append(heading,text);
    if (view === 'code') {
      const flow = document.createElement('ol');
      flow.className = 'lens-flow';
      for (const step of entry.flow) { const li = document.createElement('li'); li.textContent = step; flow.append(li); }
      content.append(flow);
      const caption = document.createElement('p');
      caption.className = 'lens-caption';
      caption.textContent = entry.title === 'JuberOS' ? 'The HTML also defines a Content Security Policy. Browser preferences and notes are saved locally.' : 'These source files describe the implementation in this portfolio.';
      content.append(caption);
      for (const file of entry.files) content.append(link('Read ' + file,source + file));
    } else {
      if (entry.live) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'lens-live'; button.textContent = 'Inspect live CI and project activity →';
        button.addEventListener('click', showLive); content.append(button);
      }
      if ('#' + route() !== entry.route) content.append(link(entry.action,entry.route,true));
      for (const [label, href] of entry.links) content.append(link(label,href));
    }
  }
  dialog.querySelector('.lens-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.lens-tabs').addEventListener('click', event => {
    const next = event.target.closest('[data-view]')?.dataset.view;
    if (!next) return;
    view = next;
    savePref('inspector-view', view);
    render();
  });
  function open() { render(); if (!dialog.open) dialog.showModal(); }
  document.querySelectorAll('.inspect-button').forEach(button => button.addEventListener('click',open));
  document.addEventListener('juberroutechange', () => { if (dialog.open) render(); });
  window.openEvidenceMode = open;
};
