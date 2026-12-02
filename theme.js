'use strict';

(() => {
  const root = document.documentElement;
  const storageKey = 'portfolio:theme';
  try {
    if (localStorage.getItem(storageKey) === 'light') root.dataset.theme = 'light';
  } catch {
    // Theme changes still work when browser storage is unavailable.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const browserColor = document.querySelector('meta[name="theme-color"]');
    const updateBrowserColor = () => {
      if (browserColor) browserColor.content = root.dataset.theme === 'light' ? '#f4f6ef' : '#101512';
    };
    let transition;
    button.setAttribute('aria-pressed', String(root.dataset.theme === 'light'));
    updateBrowserColor();
    button.hidden = false;

    button.addEventListener('click', async () => {
      if (transition) return;
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';

      const applyTheme = () => {
        root.dataset.theme = next;
        button.setAttribute('aria-pressed', String(next === 'light'));
        updateBrowserColor();
        try { localStorage.setItem(storageKey, next); } catch {}
        document.dispatchEvent(new Event('portfolio-themechange'));
      };

      if (!document.startViewTransition || reduced.matches ||
          root.classList.contains('motion-off') || document.hidden) {
        applyTheme();
        return;
      }

      const {left, top, width, height} = button.getBoundingClientRect();
      const x = left + width / 2;
      const y = top + height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const skip = () => transition?.skipTransition();
      const onMotionChange = () => { if (reduced.matches) skip(); };

      root.classList.add('theme-reveal');
      try {
        transition = document.startViewTransition(applyTheme);
        window.addEventListener('resize', skip, {once: true});
        reduced.addEventListener('change', onMotionChange);
        await transition.ready;
        root.animate({
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
        }, {
          duration: 780,
          easing: 'cubic-bezier(.58, .08, .22, 1)',
          pseudoElement: '::view-transition-new(root)'
        });
        await transition.finished;
      } catch {
        skip();
        if (transition) await transition.updateCallbackDone.catch(applyTheme);
        else applyTheme();
      } finally {
        window.removeEventListener('resize', skip);
        reduced.removeEventListener('change', onMotionChange);
        root.classList.remove('theme-reveal');
        transition = undefined;
      }
    });
  });
})();
