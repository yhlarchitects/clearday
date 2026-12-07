'use strict';
// Fades sections in as they scroll into view. Content stays visible without JS.
(() => {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    }
  }, {rootMargin: '0px 0px -8% 0px', threshold: 0.08});
  items.forEach(item => observer.observe(item));
})();
