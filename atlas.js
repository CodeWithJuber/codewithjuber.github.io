(() => {
  const entries = [
    {id:'rahman', arabic:'الرَّحْمَٰنِ', latin:'al-raḥmāni', gloss:'The Most Gracious', urdu:'نہایت مہربان', count:57, kind:'Adjective', verse:'1:1:3'},
    {id:'rahim', arabic:'الرَّحِيمِ', latin:'al-raḥīmi', gloss:'The Most Merciful', urdu:'بہت رحم کرنے والا', count:116, kind:'Adjective', verse:'1:1:4'},
    {id:'rahma', arabic:'رَحْمَة', latin:'raḥmat', gloss:'Mercy', urdu:'رحمت', count:114, kind:'Noun', verse:'Root dictionary'}
  ];
  window.renderAtlas = ({route,parameters}) => {
    const browser = document.querySelector('.showcase-browser');
    if (!browser) return;
    let link = browser.querySelector('.atlas-link');
    if (!link) {
      link = document.createElement('a');
      link.className = 'atlas-link';
      link.href = '#work/mizan/atlas';
      link.innerHTML = '<span>RESEARCH ATLAS</span><strong>One root, different forms →</strong><small>Explore a small sourced Arabic example</small>';
      browser.querySelector('.showcase-shell').after(link);
    }
    let atlas = browser.querySelector('.atlas');
    if (!atlas) {
      atlas = document.createElement('section');
      atlas.className = 'atlas';
      atlas.innerHTML = '<a class="atlas-back" href="#work/mizan">← Mizan demo</a><p class="atlas-kicker">MIZAN / ARABIC MORPHOLOGY</p><h2 class="atlas-title">Research Atlas</h2><p class="atlas-lead">Three words share the letters ر ح م. Select a form to see its meaning and source.</p><div class="atlas-map"><div class="atlas-root"><span>ROOT · جذر</span><strong lang="ar" dir="rtl">ر ح م</strong><small>rā · ḥā · mīm</small></div><div class="atlas-words" aria-label="Related forms"></div></div><div class="atlas-detail" aria-live="polite"><div><span class="atlas-label">SELECTED FORM</span><h3 lang="ar" dir="rtl"></h3><p class="atlas-latin"></p></div><div><strong class="atlas-gloss"></strong><p dir="rtl" lang="ur" class="atlas-urdu"></p><p class="atlas-context"></p><p class="atlas-frequency"></p><a class="atlas-source" href="https://corpus.quran.com/wordbyword.jsp?chapter=1&amp;verse=1">View verse in Quranic Arabic Corpus ↗</a></div></div><details class="atlas-method"><summary>Method and limits</summary><p>These forms are grouped under the root ر ح م in the Quranic Arabic Corpus. The first two occur in 1:1. The third is a dictionary form. Counts refer to the corresponding form throughout the corpus. English and Urdu glosses are approximate. The grammar of a particular verse can differ from the dictionary category. The examples describe language only.</p><a href="https://corpus.quran.com/qurandictionary.jsp?q=rHm">Explore the root dictionary ↗</a></details>';
      browser.append(atlas);
      const words = atlas.querySelector('.atlas-words');
      for (const word of entries) {
        const button = document.createElement('button');
        button.type = 'button'; button.dataset.word = word.id;
        button.innerHTML = '<strong lang="ar" dir="rtl"></strong><span></span>';
        button.firstChild.textContent = word.arabic;
        button.lastChild.textContent = word.latin;
        button.addEventListener('click', () => select(word.id, true));
        words.append(button);
      }
    }
    function select(id, update) {
      const word = entries.find(item => item.id === id) || entries[0];
      atlas.querySelectorAll('[data-word]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.word === word.id)));
      atlas.querySelector('h3').textContent = word.arabic;
      atlas.querySelector('.atlas-latin').textContent = word.latin;
      atlas.querySelector('.atlas-gloss').textContent = word.gloss;
      atlas.querySelector('.atlas-urdu').textContent = word.urdu;
      atlas.querySelector('.atlas-frequency').textContent = word.count + ' occurrences in the root dictionary';
      atlas.querySelector('.atlas-context').textContent = word.kind + ' · ' + word.verse;
      const source = atlas.querySelector('.atlas-source');
      source.href = word.id === 'rahma' ? 'https://corpus.quran.com/qurandictionary.jsp?q=rHm' : 'https://corpus.quran.com/wordbyword.jsp?chapter=1&verse=1';
      source.textContent = word.id === 'rahma' ? 'View root dictionary ↗' : 'View verse in Quranic Arabic Corpus ↗';
      if (update && location.protocol !== 'file:') {
        const url = new URL(location.href); url.searchParams.set('word',word.id); history.replaceState(null,'',url);
      }
    }
    const active = route === 'work' && parameters?.[0] === 'mizan' && parameters?.[1] === 'atlas';
    link.hidden = !(route === 'work' && parameters?.[0] === 'mizan' && !active);
    atlas.hidden = !active;
    browser.classList.toggle('atlas-open', active);
    if (active) select(new URLSearchParams(location.search).get('word'), false);
  };
})();
