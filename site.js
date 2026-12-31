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

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const teahouse = one('.scene-storymate video');
// Leave the illustration in place until the browser can actually play the scene.
function showTeahouse(visible) {
  if (!teahouse) return;
  if (!visible || motion.matches || navigator.connection?.saveData) {
    teahouse.pause();
    return;
  }
  if (!teahouse.src) teahouse.src = teahouse.dataset.src;
  if (teahouse.paused && !teahouse.ended) teahouse.play().catch(() => {});
}
teahouse?.addEventListener('playing', () => teahouse.classList.add('playing'));
teahouse?.addEventListener('error', () => teahouse.classList.remove('playing'));

const showcase = one('.showcase');
if (showcase) {
  const slides = many('.slide');
  const previews = many('.preview');
  const rotation = one('.rotation');
  const canRotate = slides.length > 1 && !!rotation?.animate;
  const duration = 7000;
  let active = -1;
  let paused = motion.matches;
  let inView = !('IntersectionObserver' in window);
  let hovering = false;
  let start;
  let clock, zoom;

  const held = () => paused || !inView || document.hidden || hovering || start ||
    languages.open || nav.classList.contains('open') || showcase.querySelector('.slide :focus');

  // The same timeline drives the countdown ring and the slide change.
  function syncPlayback() {
    if (!canRotate) return;
    rotation.dataset.paused = String(paused);
    rotation.setAttribute('aria-label', paused
      ? (english ? 'Play slideshow' : '자동 전환 재생')
      : (english ? 'Pause slideshow' : '자동 전환 일시정지'));
    const hold = held();
    showTeahouse(showcase.dataset.active === 'storymate' && inView && !paused && !document.hidden);
    for (const anim of [clock, zoom]) {
      if (!anim) continue;
      if (hold) anim.pause();
      else if (anim.playState !== 'running') anim.play();
    }
  }
  function startSlide() {
    if (!canRotate) return;
    clock?.cancel();
    zoom?.cancel();
    clock = rotation.querySelector('circle').animate(
      {strokeDashoffset: [100, 0]}, {duration, fill: 'both'}
    );
    clock.onfinish = event => {
      if (event.target === clock && clock.playState === 'finished' && !held()) selectSlide(active + 1, false);
    };
    zoom = motion.matches ? null : slides[active].querySelector('.scene').animate(
      {transform: ['scale(1.045)', 'scale(1)']}, {duration, easing: 'ease-out', fill: 'both'}
    );
    syncPlayback();
  }
  function selectSlide(index, manual = true) {
    const n = (index + slides.length) % slides.length;
    if (slides[n].dataset.id === 'storymate' && teahouse?.readyState) {
      teahouse.currentTime = 0;
    }
    if (n === active) {
      if (clock) clock.currentTime = 0;
      syncPlayback();
      return;
    }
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
    if (manual) one('#announce').textContent = previews[n].getAttribute('aria-label');
    startSlide();
  }
  const requestedWork = new URLSearchParams(location.search).get('work');
  const initialSlide = slides.findIndex(s => s.dataset.id === requestedWork);
  selectSlide(Math.max(0, initialSlide), false);
  if (canRotate) {
    rotation.hidden = false;
    rotation.addEventListener('click', () => {
      paused = !paused;
      syncPlayback();
    });
    motion.addEventListener('change', () => {
      paused = motion.matches;
      startSlide();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      }).observe(showcase);
    }
    document.addEventListener('visibilitychange', syncPlayback);
    languages.addEventListener('toggle', syncPlayback);
    new MutationObserver(syncPlayback).observe(nav, {attributes:true, attributeFilter:['class']});
    for (const item of many('.slide .button, .preview, [data-move]')) {
      item.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') { hovering = true; syncPlayback(); }
      });
      item.addEventListener('pointerleave', () => { hovering = false; syncPlayback(); });
    }
    showcase.addEventListener('focusin', e => {
      if (!rotation.contains(e.target) && e.target.matches(':focus-visible')) paused = true;
      syncPlayback();
    });
    showcase.addEventListener('focusout', () => queueMicrotask(syncPlayback));
  }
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
  showcase.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
    syncPlayback();
  }, {passive:true});
  showcase.addEventListener('touchcancel', () => { start = null; syncPlayback(); }, {passive:true});
  showcase.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) selectSlide(active + (dx < 0 ? 1 : -1));
    syncPlayback();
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

if (teahouse && !showcase && 'IntersectionObserver' in window) {
  let visible = false;
  const sync = () => showTeahouse(visible && !document.hidden && !one('dialog[open]'));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(teahouse);
  const dialogs = new MutationObserver(sync);
  for (const dialog of many('dialog')) dialogs.observe(dialog, { attributes:true, attributeFilter:['open'] });
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
}

const player = one('.story-player');
if (player?.showModal) {
  const posters = many('.story-preview');
  const video = player.querySelector('video');
  const cover = player.querySelector('.enlarge');
  let current;
  function playStory(index) {
    current = (index + posters.length) % posters.length;
    const item = posters[current];
    const title = item.querySelector('strong').textContent;
    one('#clip-title').textContent = title;
    one('#clip-question').textContent = item.dataset.question;
    cover.href = item.querySelector('img').src;
    cover.dataset.caption = title;
    video.poster = cover.href;
    video.src = item.href;
    if (!player.open) player.showModal();
    video.play().catch(() => {}); // Native controls remain available if playback is blocked.
  }
  posters.forEach((item,index) => {
    item.setAttribute('aria-haspopup', 'dialog');
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      playStory(index);
    });
  });
  cover.addEventListener('click', () => video.pause());
  player.querySelector('.prev').onclick = () => playStory(current - 1);
  player.querySelector('.next').onclick = () => playStory(current + 1);
  player.querySelector('.close').onclick = () => player.close();
  player.addEventListener('click', e => { if (e.target === player) player.close(); });
  player.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
}

const popup = one('dialog.lightbox');
if (popup) {
  for (const link of many('.enlarge')) {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const image = popup.querySelector('img');
      image.src = link.href;
      image.alt = link.querySelector('img')?.alt || link.dataset.caption;
      popup.querySelector('p').textContent = link.dataset.caption || image.alt;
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
