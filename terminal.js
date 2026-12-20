window.setupTerminal = function (section) {
  if (!section || section.dataset.ready) return;
  section.dataset.ready = 'true';
  section.innerHTML = '<div class="term-head"><div><span class="term-kicker">JUBEROS / TERMINAL</span><h2>Juber’s terminal</h2><p>Explore my work with a few commands.</p></div><span class="term-indicator">● LOCAL</span></div><div class="term-screen"><div class="term-output" role="log" aria-live="polite"></div><form class="term-form"><label for="term-command">visitor@juberos <span>~ %</span></label><input id="term-command" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type help" maxlength="120"><button type="submit">Run ↵</button></form></div><div class="term-suggestions" aria-label="Example commands"><span>TRY</span><button type="button">whoami</button><button type="button">skills</button><button type="button">projects</button><button type="button">hire</button><button type="button">help</button></div>';
  const output = section.querySelector('.term-output');
  const input = section.querySelector('input');
  const history = [];
  let cursor = 0;
  const routes = { home:'top', projects:'work', work:'work', lab:'lab', arcade:'arcade', files:'files', contact:'contact', about:'journey', writing:'writing', recognition:'evidence', calendar:'calendar', experience:'experience', research:'lab/visibility', forgekit:'work/forgekit', mizan:'work/mizan', teams:'arcade/teams' };
  const commands = ['help','whoami','skills','projects','hire','open','verify','clear'];
  function line(text, kind) {
    const row = document.createElement('div');
    row.className = 'term-line ' + (kind || '');
    row.textContent = text;
    output.append(row);
    row.scrollIntoView({block:'nearest'});
  }
  function run(raw) {
    const command = raw.trim();
    if (!command) return;
    history.push(command); cursor = history.length;
    line('visitor@juberos ~ % ' + command, 'term-command');
    const [verb, ...args] = command.toLowerCase().split(/\s+/);
    if (verb === 'clear') output.replaceChildren();
    else if (verb === 'help') line('Commands  ·  whoami  ·  skills  ·  projects  ·  hire  ·  open <app>  ·  clear\nApps  ·  projects  ·  lab  ·  arcade  ·  files  ·  writing  ·  recognition  ·  contact  ·  calendar  ·  experience  ·  research  ·  forgekit  ·  mizan  ·  teams');
    else if (verb === 'whoami') line('Juber Shaikh\nFull-stack engineer and founder of Hostlelo, based in Dubai.');
    else if (verb === 'skills') line('Java · Spring Boot · Node.js · React · PostgreSQL · AWS\nHosting infrastructure, developer tools and Arabic language research.');
    else if (verb === 'projects') line('ForgeKit · Mizan · Mizan Mind · BurhanKit\nType open projects to explore interactive demos.');
    else if (verb === 'hire') {
      line('Let’s talk. You can also type open contact to see my profiles.');
      const link = document.querySelector('.contact-linkedin');
      if (link) {
        const a = document.createElement('a'); a.href = link.getAttribute('href'); a.textContent = link.textContent; output.append(a);
      }
    } else if (verb === 'verify' && args.join(' ') === 'forgekit') {
      location.hash = 'work/forgekit';
      setTimeout(() => window.openEvidenceMode?.(), 0);
    } else if (verb === 'open' && Object.hasOwn(routes, args.join(' '))) location.hash = routes[args.join(' ')];
    else if (verb === 'open') line('Choose an app listed under help.');
    else line('Command not found. Type help to see what is available.');
    input.value = '';
  }
  section.querySelector('form').addEventListener('submit', event => { event.preventDefault(); run(input.value); });
  section.querySelectorAll('.term-suggestions button').forEach(button => button.addEventListener('click', () => run(button.textContent)));
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); cursor = Math.min(history.length, Math.max(0, cursor + (event.key === 'ArrowUp' ? -1 : 1))); input.value = history[cursor] || ''; }
    if (event.key === 'Tab' && !event.shiftKey && input.value.trim() && !input.value.endsWith(' ')) { const match = commands.find(item => item.startsWith(input.value.trim().toLowerCase())); if (match) { event.preventDefault(); input.value = match + ' '; } }
  });
  line('Welcome to JuberOS. Type help or choose a command below.');
};
