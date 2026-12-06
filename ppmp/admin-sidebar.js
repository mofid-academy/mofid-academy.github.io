/* Adapted sliding hover pill, icon pop and collapsed tooltip pattern.
 * Does not replace React routes, event handlers, authentication or data. */
(() => {
  'use strict';
  const desktop = window.matchMedia('(min-width: 761px)');
  const compactClass = 'ppmp-sidebar-compact';
  let compact = false;
  try { compact = localStorage.getItem('ppmp:sidebar:compact') === '1'; } catch {}
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ppmp-sidebar-toggle';
  button.hidden = true;
  button.setAttribute('aria-controls', 'mf-navigation');
  // Constant SVG only. All displayed tooltip text uses textContent.
  button.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const tip = document.createElement('div');
  tip.className = 'ppmp-sidebar-tip';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;
  const root = document.getElementById('root');
  if (!root) return;
  document.body.insertBefore(button, root);
  document.body.append(tip);
  let side = null, nav = null, handlers = null;
  let hover = null;
  function hideTip() { tip.hidden = true; }
  function hidePill() { if (nav) nav.style.setProperty('--ppmp-hover-opacity', '0'); }
  function clearHover() {
    if (hover) hover.classList.remove('ppmp-pop');
    hover = null;
    hideTip();
    hidePill();
  }
  function sync() {
    const active = !!side && desktop.matches;
    document.body.classList.toggle(compactClass, active && compact);
    button.hidden = !active;
    button.setAttribute('aria-expanded', String(!compact));
    const label = compact ? 'باز کردن منوی مدیریت' : 'جمع کردن منوی مدیریت';
    button.setAttribute('aria-label', label);
    button.title = label;
    clearHover();
  }
  button.addEventListener('click', () => {
    compact = !compact;
    try { localStorage.setItem('ppmp:sidebar:compact', compact ? '1' : '0'); } catch {}
    sync();
  });
  function labelFor(item) {
    return (item.querySelector('span')?.textContent || item.textContent || '').trim();
  }
  function showTip(item) {
    const label = labelFor(item);
    if (!label) return;
    tip.textContent = label;
    tip.hidden = false;
    const r = item.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    // In RTL the sidebar is on the right, so the tooltip opens on its left.
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left - w - 12)) + 'px';
    tip.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, r.top + (r.height - h) / 2)) + 'px';
  }
  function move(item) {
    if (!desktop.matches || !side || !nav || !item) return;
    if (hover !== item) {
      if (hover) hover.classList.remove('ppmp-pop');
      hover = item;
      item.classList.remove('ppmp-pop');
      void item.offsetWidth;
      item.classList.add('ppmp-pop');
    }
    if (compact) {
      hidePill();
      showTip(item);
      return;
    }
    hideTip();
    if (!nav.contains(item)) return hidePill();
    const r = item.getBoundingClientRect(), n = nav.getBoundingClientRect();
    nav.style.setProperty('--ppmp-hover-y', (r.top - n.top) + 'px');
    nav.style.setProperty('--ppmp-hover-height', r.height + 'px');
    nav.style.setProperty('--ppmp-hover-opacity', '1');
  }
  function findItem(target) {
    return target instanceof Element ? target.closest('a.nav, button.mf-logout') : null;
  }
  function attach(next) {
    if (handlers) handlers.abort();
    clearHover();
    side = next;
    nav = next?.querySelector('.mf-navigation') || null;
    if (side && nav) {
      handlers = new AbortController();
      const options = { signal: handlers.signal };
      // Keep the text labels accessible when they are visually collapsed.
      side.querySelectorAll('a.nav, .mf-logout').forEach(item => {
        if (!item.hasAttribute('aria-label')) {
          const label = labelFor(item);
          if (label) item.setAttribute('aria-label', label);
        }
      });
      side.addEventListener('pointerover', e => {
        if (e.pointerType === 'touch') return;
        const item = findItem(e.target);
        if (item && side.contains(item)) move(item);
      }, options);
      side.addEventListener('pointerleave', clearHover, options);
      side.addEventListener('focusin', e => {
        const item = findItem(e.target);
        if (item && side.contains(item)) move(item);
      }, options);
      side.addEventListener('focusout', e => {
        if (!findItem(e.relatedTarget)) clearHover();
      }, options);
      side.addEventListener('scroll', hideTip, { ...options, passive: true });
      side.addEventListener('click', clearHover, options);
    } else {
      handlers = null;
    }
    sync();
  }
  function update() {
    const next = root.querySelector('.admin > nav.side');
    if (next !== side) attach(next);
  }
  // The Pages dashboard mounts lazily and unmounts on logout.
  // Observe only structural changes, never sensitive data or network requests.
  new MutationObserver(update).observe(root, { childList: true, subtree: true });
  desktop.addEventListener('change', sync);
  window.addEventListener('resize', clearHover, { passive: true });
  window.addEventListener('hashchange', clearHover);
  update();
})();
