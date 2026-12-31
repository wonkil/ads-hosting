const one = selector => document.querySelector(selector);
const many = selector => [...document.querySelectorAll(selector)];
const english = document.documentElement.lang === 'en';
const nav = one('#main-nav');
const menu = one('.open-nav');
const languages = one('.languages');

function setNav(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (open) languages.open = false;
}

menu.addEventListener('click', () => setNav(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setNav(false);
  if (!languages.contains(event.target)) languages.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (languages.open) {
    languages.open = false;
    languages.querySelector('summary').focus();
  }
  if (nav.classList.contains('open')) {
    setNav(false);
    menu.focus();
  }
});
for (const link of many('.languages a')) {
  link.addEventListener('click', () => {
    link.hash = ['#studio', '#works', '#home', '#screens', '#film'].includes(location.hash) ? location.hash : '';
  });
}

const showcase = one('.showcase');
if (showcase) {
  const slides = many('.slide');
  const previews = many('.preview');
  let active = 0;
  function selectSlide(index) {
    const n = (index + slides.length) % slides.length;
    if (n === active) return;
    slides.forEach((slide, i) => {
      slide.inert = i !== n;
      slide.setAttribute('aria-hidden', String(i !== n));
      previews[i].setAttribute('aria-pressed', String(i === n));
    });
    active = n;
    showcase.dataset.active = slides[n].dataset.id;
    for (const link of many('.languages a')) {
      const target = new URL(link.href);
      if (n) target.searchParams.set('work', showcase.dataset.active);
      else target.searchParams.delete('work');
      link.href = target.href;
    }
    one('.counter b').textContent = String(n + 1).padStart(2, '0');
    one('.track').style.setProperty('--progress', (n + 1) / slides.length * 100 + '%');
    one('#announce').textContent = previews[n].getAttribute('aria-label');
  }
  const requestedWork = new URLSearchParams(location.search).get('work');
  const initialSlide = slides.findIndex(s => s.dataset.id === requestedWork);
  if (initialSlide > 0) selectSlide(initialSlide);
  previews.forEach((preview,i) => preview.addEventListener('click', () => selectSlide(i)));
  many('[data-move]').forEach(btn => btn.addEventListener('click', () =>
    selectSlide(active + (btn.dataset.move === 'prev' ? -1 : 1))
  ));
  showcase.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    selectSlide(active + (event.key === 'ArrowLeft' ? -1 : 1));
    if (!event.target.closest('[data-move]')) previews[active].focus({ preventScroll: true });
  });
  let start;
  showcase.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  showcase.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) selectSlide(active + (dx < 0 ? 1 : -1));
  }, {passive:true});

  const filters = many('.tabs button');
  const tiles = many('.catalog .tile');
  for (const tab of filters) {
    tab.addEventListener('click', () => {
      filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn === tab)));
      tiles.forEach(tile => {
        tile.hidden = tab.dataset.filter !== 'all' && tile.dataset.type !== tab.dataset.filter;
      });
      const total = tiles.filter(tile=>!tile.hidden).length;
      one('#results').textContent = tab.textContent + (english ? `, ${total} titles` : ` ${total}개 작품`);
    });
  }
}
const popup = one('dialog.lightbox');
if (popup) {
  for (const link of many('.enlarge')) {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const image = popup.querySelector('img');
      image.src = link.href;
      image.alt = link.dataset.caption || link.querySelector('img').alt;
      popup.querySelector('p').textContent = image.alt;
      popup.showModal();
    });
  }
  popup.querySelector('button').addEventListener('click', () => popup.close());
  popup.addEventListener('click', e => {
    if (e.target === popup) popup.close();
  });
}

// The illustrated ident plays once, silently and only when the studio is in view.
const ident = one('.ident video');
if (ident) {
  const sound = one('.audio');
  const replay = one('.replay');
  one('.film-controls').hidden = false;
  function restart() {
    ident.currentTime = 0;
    ident.play().catch(() => {
      ident.controls = true;
    });
  }
  replay.addEventListener('click', restart);
  sound.addEventListener('click', () => {
    ident.muted = !ident.muted;
    sound.setAttribute('aria-pressed', String(!ident.muted));
    if (!ident.muted) restart();
  });
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const entry = new IntersectionObserver(records => {
      if (!records.some(r => r.isIntersecting)) return;
      entry.disconnect();
      if (ident.paused && ident.currentTime === 0) restart();
    }, {threshold: 0.45});
    entry.observe(ident);
  }
}
const reader = one('dialog.reader');
if (reader) {
  const sample = one('.sample');
  const choices = one('.choices');
  const reply = one('.reply');
  const reset = () => {
    choices.hidden = false;
    reply.hidden = true;
    reply.querySelector('p').textContent = '';
  };
  sample.hidden = typeof reader.showModal !== 'function';
  sample.addEventListener('click', () => {
    reset();
    reader.showModal();
    reader.scrollTop = 0;
  });
  reader.querySelector('.close').onclick = () => reader.close();
  reader.addEventListener('click', e => { if (e.target === reader) reader.close(); });
  for (const answer of choices.children) {
    answer.onclick = () => {
      choices.hidden = true;
      reply.hidden = false;
      const text = reply.querySelector('p');
      text.textContent = answer.dataset.answer;
      text.focus();
    };
  }
  reply.querySelector('button').onclick = () => {
    reset();
    choices.firstElementChild.focus();
  };
}
const gameplay = one('#film video');
if (gameplay) {
  one('a[href="#film"]').addEventListener('click', () => {
    gameplay.play().catch(() => { gameplay.controls = true; });
  });
}
