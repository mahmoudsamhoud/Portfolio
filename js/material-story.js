/* Material states: an illustrative constitutive story, never project test data. */
const canvas = document.querySelector('#material-curve');
if (canvas) {
  const context = canvas.getContext('2d');
  const section = document.querySelector('#materials');
  const buttons = [...document.querySelectorAll('[data-material-step]')];
  const stageLabel = document.querySelector('#material-stage');
  const equation = document.querySelector('#material-equation');
  const description = document.querySelector('#material-description');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stages = [
    { name: 'Elastic response', equation: 'σ = E ε', text: 'Start with stiffness. The initial slope relates stress to strain before permanent deformation. This normalized curve is illustrative.' },
    { name: 'Yield & hardening', equation: 'σ = σᵧ + K εₚⁿ', text: 'After yield, plastic strain accumulates. A hardening law describes the rising flow stress; its parameters must come from suitable tests.' },
    { name: 'Necking', equation: 'σengineering = F / A₀', text: 'The engineering stress can fall after maximum load as deformation localizes. Converting that branch into a material law needs more than a curve fit.' },
    { name: 'Hyperelastic fit', equation: 'σ = μ (λ² − λ⁻¹)', text: 'A different material needs a different model. A least-squares neo-Hookean fit is shown against synthetic points, not measured test data.' },
  ];
  const hyperBasis = x => { const stretch = 1 + 2 * x; return stretch * stretch - 1 / stretch; };
  const hyperPoints = [.12,.23,.35,.46,.57,.68,.79,.9,.98].map((x, i) => ({ x, y: .108 * hyperBasis(x) + Math.sin(i * 2.1) * .018 }));
  const fittedMu = hyperPoints.reduce((sum, p) => sum + hyperBasis(p.x) * p.y, 0) / hyperPoints.reduce((sum, p) => sum + hyperBasis(p.x) ** 2, 0);
  let width = 0, height = 0, stage = 0, visible = false, frame = 0;
  function colors() {
    const s = getComputedStyle(canvas);
    return { ink: s.getPropertyValue('--ink').trim() || '#E8EDF2', muted: s.getPropertyValue('--muted').trim() || '#7A8FA6', line: s.getPropertyValue('--line').trim() || '#354457', accent: s.getPropertyValue('--accent').trim() || '#4FC3F7', surface: s.getPropertyValue('--surface').trim() || '#111820', mono: s.getPropertyValue('--mono').trim() || 'monospace' };
  }
  function resize() {
    if (!context) return;
    const rect = canvas.getBoundingClientRect();
    width = Math.max(rect.width, 240); height = Math.max(rect.height, 240);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    schedule();
  }
  function updateCopy(animate = false) {
    const entry = stages[stage];
    if (stageLabel) stageLabel.textContent = entry.name;
    if (equation) {
      equation.textContent = entry.equation;
      if (animate && !reduced.matches && !document.hidden && equation.animate) {
        equation.getAnimations().forEach(animation => animation.cancel());
        const style = getComputedStyle(equation);
        equation.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}], {duration:240, easing:style.getPropertyValue('--ease').trim() || 'cubic-bezier(.22,1,.36,1)'});
      }
    }
    if (description) description.textContent = entry.text;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === stage)));
    canvas.setAttribute('aria-label', `${entry.name}. ${entry.text}`);
    if (section) section.dataset.materialStage = String(stage);
  }
  function curveValue(x) {
    if (x <= .17) return x * 2.8;
    if (x <= .28) return .476 + (x - .17) * .12;
    if (x <= .73) return .4892 + .33 * Math.sin((x - .28) / .45 * Math.PI / 2);
    return .8192 - .2 * ((x - .73) / .27) ** 1.7;
  }
  function draw() {
    frame = 0;
    if (!context || !width || !visible || document.hidden) return;
    const c = colors();
    context.clearRect(0, 0, width, height);
    const small = width < 430, left = small ? 42 : 60, right = 28, top = 42, bottom = 50;
    const plotW = width - left - right, plotH = height - top - bottom;
    const px = x => left + x * plotW, py = y => top + (1 - y) * plotH;
    context.lineWidth = 1; context.strokeStyle = c.line;
    context.beginPath();
    for (let i = 0; i <= 4; i++) { const v = i / 4; context.moveTo(px(v), top); context.lineTo(px(v), py(0)); context.moveTo(left, py(v)); context.lineTo(px(1), py(v)); }
    context.stroke();
    context.fillStyle = c.muted; context.font = `12px ${c.mono}`; context.textAlign = 'left';
    context.fillText(small ? 'Stress / normalized' : stage === 3 ? 'Cauchy stress / normalized' : 'Engineering stress / normalized', left, 20);
    context.textAlign = 'center';
    [0, .5, 1].forEach(v => context.fillText(v.toFixed(1), px(v), height - 28));
    context.fillText(stage === 3 ? (small ? 'Stretch / normalized' : 'Stretch increment / normalized') : (small ? 'Strain / normalized' : 'Engineering strain / normalized'), left + plotW / 2, height - 6);
    context.textAlign = 'right'; [0, .5, 1].forEach(v => context.fillText(v.toFixed(1), left - 10, py(v) + 4));
    const end = stage === 0 ? .17 : stage === 1 ? .73 : 1;
    // Keep the complete envelope as a quiet reference for the selected branch.
    context.strokeStyle = c.line; context.setLineDash([3, 6]); context.lineWidth = 1;
    context.beginPath();
    for (let i = 0; i <= 150; i++) { const x = i / 150, y = stage === 3 ? fittedMu * hyperBasis(x) : curveValue(x); if (!i) context.moveTo(px(x), py(y)); else context.lineTo(px(x), py(y)); }
    context.stroke(); context.setLineDash([]);
    context.strokeStyle = c.accent; context.lineWidth = 2.5; context.lineJoin = 'round';
    context.beginPath();
    for (let i = 0; i <= 150; i++) { const x = end * i / 150, y = stage === 3 ? fittedMu * hyperBasis(x) : curveValue(x); if (!i) context.moveTo(px(x), py(y)); else context.lineTo(px(x), py(y)); }
    context.stroke();
    if (stage === 3) {
      context.strokeStyle = c.ink; context.fillStyle = c.surface; context.lineWidth = 1.5;
      hyperPoints.forEach(({ x, y }) => {
        context.beginPath(); context.arc(px(x),py(y),4,0,Math.PI*2); context.fill();context.stroke();
      });
      context.fillStyle = c.muted; context.textAlign = 'left'; context.fillText('○ Synthetic points', left + 12, top + 24);
    } else {
      const x = end, y = curveValue(x);
      context.fillStyle = c.accent; context.beginPath(); context.arc(px(x), py(y), 4, 0, Math.PI * 2); context.fill();
      if (stage >= 1) { context.setLineDash([3,5]); context.strokeStyle = c.muted; context.lineWidth = 1; context.beginPath(); context.moveTo(px(.17),py(0));context.lineTo(px(.17),py(.476));context.stroke();context.setLineDash([]); }
    }
  }
  function schedule() { if (!frame && visible && !document.hidden && context) frame = requestAnimationFrame(draw); }
  function stop() {
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    equation?.getAnimations?.().forEach(animation => animation.cancel());
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (stage === index || !stages[index]) return;
    stage = index;
    updateCopy(true);
    schedule();
  }));
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) schedule(); else stop(); }, { rootMargin: '120px' }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else schedule(); });
  reduced.addEventListener('change', () => { if (reduced.matches) stop(); schedule(); });
  document.fonts?.ready.then(schedule);
  updateCopy(); resize();
}
