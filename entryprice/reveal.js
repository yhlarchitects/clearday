'use strict';
// Motion layer: hero type and card stack, scroll reveals, number count-up and
// case card swaps. Visual only: it never changes the calculator's results.
(() => {
  const byId = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // Mirror live figures into the decorative hero cards.
  const mirrors = document.querySelectorAll('[data-mirror]');
  const syncMirrors = () => mirrors.forEach(el => { el.textContent = byId(el.dataset.mirror).textContent; });
  syncMirrors();

  // Count-up guard: while it runs, mirrors and ticks ignore our own writes.
  let counting = false;
  const watched = ['cost', 'difference', 'per-entry', 'amount', 'entries'].map(byId);
  new MutationObserver(records => {
    syncMirrors();
    if (reduced || counting) return;
    const changed = new Set(records.map(r => r.target.nodeType === 1 ? r.target : r.target.parentElement));
    changed.forEach(el => replay(el, 'tick'));
  }).observe(document.querySelector('.records'), {subtree: true, childList: true, characterData: true});
  new MutationObserver(() => { syncMirrors(); if (!reduced && !counting) { replay(byId('cost'), 'tick'); replay(byId('difference'), 'tick'); } })
    .observe(byId('budget'), {subtree: true, childList: true, characterData: true});

  function replay(el, name) {
    if (!el || !watched.includes(el)) return;
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  }

  if (reduced) return;
  root.classList.add('js');

  // Hero headline: letters rise one by one. The heading keeps its full text for assistive tech.
  const h1 = document.querySelector('.hero h1');
  const word = h1.textContent;
  h1.setAttribute('aria-label', word);
  h1.textContent = '';
  [...word].forEach((ch, i) => {
    const span = document.createElement('span');
    span.className = 'ch';
    span.setAttribute('aria-hidden', 'true');
    span.style.setProperty('--i', i);
    span.textContent = ch;
    h1.append(span);
  });
  h1.classList.add('split');

  // Scroll-linked hero: the photo tilts flat and the cards drift at different speeds.
  const stage = document.querySelector('.hero-stage');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const rect = stage.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, 1 - (rect.top - innerHeight * 0.12) / (innerHeight * 0.7)));
    stage.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});
  addEventListener('resize', onScroll);
  onScroll();

  // Reveal sections as they enter the viewport.
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
      if (entry.target.classList.contains('budget-card')) countUp();
    }
  }, {rootMargin: '0px 0px -10% 0px', threshold: 0.12});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Directory rows cascade in whenever the list is rebuilt.
  const list = byId('project-list');
  const stagger = () => {
    [...list.children].forEach((row, i) => row.style.setProperty('--i', i));
    list.classList.remove('cascade');
    void list.offsetWidth;
    list.classList.add('cascade');
  };
  new MutationObserver(stagger).observe(list, {childList: true});
  stagger();

  // Selecting a competition swaps the card like a deck.
  const card = byId('card');
  new MutationObserver(() => {
    card.classList.remove('swap');
    void card.offsetWidth;
    card.classList.add('swap');
  }).observe(byId('case-name'), {childList: true, characterData: true, subtree: true});

  // Bid cost counts up once, the first time the budget card is seen.
  function countUp() {
    const out = byId('cost');
    const final = out.textContent;
    const target = Number(final.replace(/[^\d.]/g, ''));
    if (!/^CHF /.test(final) || !Number.isFinite(target) || target === 0) return;
    const money = new Intl.NumberFormat('en-CH', {maximumFractionDigits: 0});
    const results = out.closest('.results');
    const start = performance.now();
    const duration = 1100;
    let written = final;
    counting = true;
    results.setAttribute('aria-busy', 'true');
    const frame = now => {
      // Stop at once if the calculator wrote a new result meanwhile.
      if (out.textContent !== written) { finish(); return; }
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      written = t < 1 ? 'CHF ' + money.format(Math.round(target * eased)) : final;
      out.textContent = written;
      if (t < 1) requestAnimationFrame(frame); else finish();
    };
    // Safety net: if frames stall (for example in a background tab), show the true figure.
    const guard = setTimeout(() => {
      if (counting && out.textContent === written) out.textContent = final;
      finish();
    }, duration + 500);
    const finish = () => {
      clearTimeout(guard);
      counting = false;
      results.removeAttribute('aria-busy');
      syncMirrors();
    };
    requestAnimationFrame(frame);
  }
})();
