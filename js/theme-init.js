/* Classic head script: resolve the state before styles paint. */
(() => {
  const allowed = ['elastic', 'yield', 'anodized', 'cyanotype'];
  let saved;
  try { saved = localStorage.getItem('material-state'); } catch (_) { /* Private storage may be unavailable. */ }
  const systemState = 'elastic';
  document.documentElement.dataset.theme = allowed.includes(saved) ? saved : systemState;
})();
