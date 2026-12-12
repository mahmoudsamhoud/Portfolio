export const materialStates = ['elastic', 'yield', 'anodized', 'cyanotype'];
const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const scheme = window.matchMedia('(prefers-color-scheme: dark)');
const stateBackgrounds = { elastic: '#F7F6F2', yield: '#0D1117', anodized: '#17181B', cyanotype: '#0B2A4A' };
let busy = false;
let queued = null;
let selectedByUser = false;
try { selectedByUser = materialStates.includes(localStorage.getItem('material-state')); } catch (_) { /* Session-only choice. */ }

function sourceFor(image, state) {
  return image.getAttribute(`data-cover-${state}`) || image.getAttribute(state === 'elastic' ? 'data-cover-light' : 'data-cover-dark');
}
function images() { return [...document.querySelectorAll('img[data-cover-light], img[data-cover-dark], img[data-cover-elastic]')]; }
function applyState(state, persist) {
  const previous = root.dataset.theme;
  root.dataset.theme = state;
  root.style.colorScheme = state === 'elastic' ? 'light' : 'dark';
  if (persist) {
    selectedByUser = true;
    try { localStorage.setItem('material-state', state); } catch (_) { /* Keep the visible state even without storage. */ }
  }
  for (const button of document.querySelectorAll('[data-state]')) {
    button.setAttribute('aria-pressed', String(button.dataset.state === state));
  }
  for (const image of images()) {
    const source = sourceFor(image, state);
    if (source && image.getAttribute('src') !== source) image.src = source;
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', stateBackgrounds[state]);
  for (const label of document.querySelectorAll('[data-current-state]')) label.textContent = state.toUpperCase();
  window.dispatchEvent(new CustomEvent('materialstatechange', { detail: { state, previous } }));
}
async function readyImages(state) {
  await Promise.all(images().filter(image => image.getAttribute('loading') !== 'lazy').map(image => {
    const source = sourceFor(image, state);
    if (!source || image.getAttribute('src') === source) return Promise.resolve();
    const preload = new Image(); preload.src = source;
    return preload.decode().catch(() => {});
  }));
}
export async function setMaterialState(state, source, persist = true) {
  if (!materialStates.includes(state)) return;
  if (busy) { queued = { state, source, persist }; return; }
  if (state === root.dataset.theme) return;
  busy = true;
  try {
    await readyImages(state);
    const rect = source?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width / 2 : innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 40;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty('--theme-x', `${x}px`);
    root.style.setProperty('--theme-y', `${y}px`);
    if (reduced.matches) { applyState(state, persist); return; }
    if (document.startViewTransition) {
      root.classList.add('theme-transition');
      const transition = document.startViewTransition(() => applyState(state, persist));
      try {
        await transition.ready;
        const animation = root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
          duration: 800, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both', pseudoElement: '::view-transition-new(root)',
        });
        await animation.finished;
        animation.cancel();
        await transition.finished;
      } catch (_) { applyState(state, persist); transition.skipTransition(); }
    } else {
      const veil = document.createElement('div');
      veil.className = 'state-wipe'; veil.style.background = stateBackgrounds[state]; veil.setAttribute('aria-hidden', 'true');
      document.body.append(veil);
      try {
        await veil.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
          duration: 500, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards',
        }).finished;
        applyState(state, persist);
        await veil.animate({ opacity: [1, 0] }, { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).finished;
      } finally { veil.remove(); }
    }
  } finally {
    root.classList.remove('theme-transition');
    busy = false;
    if (queued) { const next = queued; queued = null; void setMaterialState(next.state, next.source, next.persist); }
  }
}
function initialize() {
  const initial = materialStates.includes(root.dataset.theme) ? root.dataset.theme : 'elastic';
  applyState(initial, false);
  for (const group of document.querySelectorAll('.state-switcher')) {
    group.setAttribute('role', 'group');
    if (!group.hasAttribute('aria-label')) group.setAttribute('aria-label', 'Material state');
    const buttons = [...group.querySelectorAll('[data-state]')];
    for (const button of buttons) {
      button.addEventListener('click', () => void setMaterialState(button.dataset.state, button));
      button.addEventListener('keydown', event => {
        const index = buttons.indexOf(button);
        const target = event.key === 'ArrowRight' ? (index + 1) % buttons.length : event.key === 'ArrowLeft' ? (index - 1 + buttons.length) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
        if (target < 0) return;
        event.preventDefault(); buttons[target].focus();
      });
    }
  }

}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
else initialize();
