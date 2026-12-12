/* An analytic, normalized teaching model; deliberately not presented as FEA results. */
function initializeMesh() {
  const canvas = document.getElementById('hero-mesh');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  const readout = Object.fromEntries(['max', 'x', 'y', 'load'].map(key => [key, document.getElementById(`mesh-${key}`)]));
  const rings = 10, segments = 48, hole = .42, halfWidth = 1.9, halfHeight = 1.13;
  const vertices = [], quads = [];
  for (let ring = 0; ring <= rings; ring++) {
    for (let segment = 0; segment < segments; segment++) {
      const theta = segment / segments * Math.PI * 2;
      const c = Math.cos(theta), s = Math.sin(theta);
      const outer = Math.min(halfWidth / Math.max(Math.abs(c), .0001), halfHeight / Math.max(Math.abs(s), .0001));
      const blend = (ring / rings) ** 1.22;
      const radius = hole + (outer - hole) * blend;
      vertices.push({ x: c * radius, y: s * radius, radius, theta });
      if (ring < rings) {
        const next = (segment + 1) % segments;
        quads.push([ring * segments + segment, ring * segments + next, (ring + 1) * segments + next, (ring + 1) * segments + segment]);
      }
    }
  }
  let width = 1, height = 1, scale = 1, visible = true, frame = 0, previousTime = 0;
  let load = .45, velocity = 0, targetLoad = .45, pointerX = .64, pointerY = .4;
  let pointerInside = false, keyboardUntil = 0, lastReadout = 0;
  let currentState = root.dataset.theme || 'yield', previousState = currentState;
  let themeTime = -10000, plotTime = -10000;
  const RGB = value => {
    const s = value.trim();
    if (s.startsWith('#')) { const h = s.slice(1); return h.match(h.length === 3 ? /./g : /../g).slice(0, 3).map(n => parseInt(h.length === 3 ? n + n : n, 16)); }
    return (s.match(/[\d.]+/g) || ['180', '190', '200']).slice(0, 3).map(Number);
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const color = (rgb, alpha = 1) => `rgba(${rgb.map(Math.round).join(',')},${alpha})`;
  const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  function getPalette() {
    const style = getComputedStyle(root);
    return Object.fromEntries(['ink', 'muted', 'hairline', 'accent', 'mesh-low', 'mesh-mid', 'mesh-high', 'mesh-line', 'mesh-metal', 'highlight'].map(key => [key, RGB(style.getPropertyValue(`--${key}`))]));
  }
  let palette = getPalette(), priorPalette = palette;
  canvas.setAttribute('aria-label', 'Illustrative plate with a hole under a normalized load. Stress colors are schematic, not project results. Move the pointer or use the arrow keys to vary the load.');
  canvas.tabIndex = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width; height = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(width / 4.8, height / 3.6);
    draw(performance.now());
  }
  function projected(vertex) {
    const positionWeight = Math.exp(-((vertex.x - (pointerX - .5) * 3.8) ** 2 + (vertex.y - (pointerY - .5) * 2.26) ** 2) * .7);
    const axial = load * .055 * vertex.x * (1 + .4 * (hole / vertex.radius) ** 2);
    const poisson = -load * .025 * vertex.y;
    const z = load * .16 * Math.cos(vertex.x * .7) * (1 - .35 * vertex.y ** 2) + positionWeight * load * .06;
    const x = vertex.x + axial, y = vertex.y + poisson;
    const stress = load * (.3 + 2.7 * (hole / vertex.radius) ** 2 * Math.sin(vertex.theta) ** 2);
    return {
      x: width * .50 + (x * .94 + y * .31) * scale,
      y: height * .52 + (y * .68 - x * .105 - z) * scale,
      z, stress, modelX: x, modelY: y,
    };
  }
  function path(points, offset = 0) {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y + offset) : ctx.moveTo(p.x, p.y + offset));
    ctx.closePath();
  }
  function contour(value, colors) {
    const t = clamp(value / 3);
    return t < .5 ? mix(colors['mesh-low'], colors['mesh-mid'], t * 2) : mix(colors['mesh-mid'], colors['mesh-high'], (t - .5) * 2);
  }
  function paintMesh(points, state, colors, alpha, time) {
    if (alpha < .005) return;
    ctx.save(); ctx.globalAlpha = alpha;
    const metallic = state === 'anodized';
    const contourMode = state === 'yield';
    const inkMode = state === 'elastic';
    const drawProgress = state === 'cyanotype' && !reduced.matches ? clamp((time - plotTime) / 1000) : 1;
    if (metallic || contourMode) {
      // A small visible edge gives the shell a material thickness.
      const edge = points.slice(rings * segments);
      for (let i = 0; i < segments; i++) {
        const a = edge[i], b = edge[(i + 1) % segments];
        if (a.modelY < -.25 && b.modelY < -.25) continue;
        const thickness = scale * .065;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x, b.y + thickness); ctx.lineTo(a.x, a.y + thickness); ctx.closePath();
        ctx.fillStyle = color(mix(colors['mesh-low'], [8, 12, 18], .55)); ctx.fill();
      }
    }
    for (let i = 0; i < quads.length; i++) {
      if (state === 'cyanotype' && i / quads.length > drawProgress) break;
      const corners = quads[i].map(index => points[index]);
      path(corners);
      const meanStress = corners.reduce((sum, p) => sum + p.stress, 0) / 4;
      if (contourMode) {
        ctx.fillStyle = color(contour(meanStress, colors), .9); ctx.fill();
      } else if (metallic) {
        const mx = corners.reduce((sum, p) => sum + p.modelX, 0) / 4;
        const my = corners.reduce((sum, p) => sum + p.modelY, 0) / 4;
        const reflection = .32 + .5 * Math.exp(-(((mx + .5 - pointerX * .9 + load * .2) * 2.7) ** 2)) + .12 * Math.cos(my * 6 + mx);
        ctx.fillStyle = color(mix([34, 37, 43], colors['mesh-metal'], clamp(reflection))); ctx.fill();
      }
      ctx.lineWidth = inkMode ? .6 : state === 'cyanotype' ? .7 : .45;
      ctx.strokeStyle = color(colors['mesh-line'], metallic ? .18 : contourMode ? .45 : .67);
      ctx.stroke();
    }
    // Keep the physical boundaries precise, including the unobstructed hole.
    for (const boundary of [points.slice(0, segments), points.slice(rings * segments)]) {
      path(boundary); ctx.lineWidth = 1.2;
      ctx.strokeStyle = color(colors['ink'], metallic ? .7 : .82); ctx.stroke();
    }
    if (metallic) {
      const outside = points.slice(rings * segments);
      ctx.beginPath(); outside.slice(0, 13).forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      ctx.lineWidth = 1.4; ctx.strokeStyle = color(colors['highlight'], .72); ctx.stroke();
    }
    ctx.restore();
  }
  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    const themeMix = reduced.matches ? 1 : clamp((time - themeTime) / 800);
    const colors = Object.fromEntries(Object.keys(palette).map(key => [key, mix(priorPalette[key], palette[key], themeMix)]));
    const points = vertices.map(projected);
    ctx.save();
    // Drafting ticks and reference axes stay subordinate to the specimen.
    ctx.strokeStyle = color(colors.hairline, .6); ctx.lineWidth = .5;
    const axisY = height * .89;
    ctx.beginPath(); ctx.moveTo(width * .10, axisY); ctx.lineTo(width * .90, axisY);
    for (let i = 0; i <= 16; i++) {
      const x = width * (.10 + i * .05);
      ctx.moveTo(x, axisY - (i % 4 ? 2 : 4)); ctx.lineTo(x, axisY + (i % 4 ? 2 : 4));
    }
    ctx.stroke();
    if (themeMix < 1) paintMesh(points, previousState, priorPalette, 1 - themeMix, time);
    paintMesh(points, currentState, palette, themeMix, time);
    // Opposed load arrows; geometry and readout use the same normalized load.
    const length = scale * (.22 + load * .18);
    ctx.strokeStyle = color(colors.accent, .9); ctx.lineWidth = 1.4;
    for (const direction of [-1, 1]) {
      const x = width * .5 + direction * scale * 2.02;
      const y = height * .52 - direction * scale * .20 - load * scale * .13;
      const to = x + direction * length;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to, y);
      ctx.moveTo(to - direction * 5, y - 3); ctx.lineTo(to, y); ctx.lineTo(to - direction * 5, y + 3); ctx.stroke();
    }
    ctx.restore();
    if (time - lastReadout > 150 || reduced.matches) {
      const values = { max: `${(3 * load).toFixed(2)} × σ₀`, x: pointerX.toFixed(2), y: pointerY.toFixed(2), load: `${Math.round(load * 100)}%` };
      Object.entries(values).forEach(([key, value]) => { if (readout[key] && readout[key].textContent !== value) readout[key].textContent = value; });
      lastReadout = time;
    }
  }
  function tick(time) {
    frame = 0;
    if (!visible || document.hidden || reduced.matches) return;
    if (previousTime && time - previousTime < 32) { frame = requestAnimationFrame(tick); return; }
    const dt = Math.min((time - (previousTime || time - 33)) / 1000, .07);
    previousTime = time;
    velocity += (targetLoad - load) * 34 * dt;
    velocity *= Math.exp(-9 * dt);
    load = clamp(load + velocity * dt, .08, .98);
    draw(time);
    if (Math.abs(targetLoad-load) > .0005 || Math.abs(velocity) > .0005 || time-themeTime < 1100) frame = requestAnimationFrame(tick);
    else {load=targetLoad;draw(time+200);}
  }
  function resume() { if (visible && !document.hidden && !reduced.matches && !frame) { previousTime = 0; frame = requestAnimationFrame(tick); } }
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; }
  canvas.addEventListener('pointermove', event => {
    if (!finePointer.matches || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    pointerX = clamp((event.clientX - rect.left) / rect.width);
    pointerY = clamp((event.clientY - rect.top) / rect.height);
    pointerInside = true; targetLoad = .15 + .8 * (1 - pointerY);
    const slider = document.querySelector('#mesh-load-control');
    if(slider) slider.value = String(Math.round(targetLoad*100));
    resume();
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => { pointerInside = false; });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Home'].includes(event.key)) return;
    event.preventDefault();
    targetLoad = event.key === 'Home' ? .45 : clamp(targetLoad + (event.key === 'ArrowUp' || event.key === 'ArrowRight' ? .08 : -.08), .08, .98);
    keyboardUntil = performance.now() + 8000;
    const slider = document.querySelector('#mesh-load-control');
    if(slider) slider.value = String(Math.round(targetLoad*100));
    resume();
    if (reduced.matches) { load = targetLoad; draw(performance.now()); }
  });
  window.addEventListener('materialstatechange', event => {
    previousState = currentState; currentState = event.detail.state;
    priorPalette = palette; palette = getPalette();
    themeTime = performance.now(); plotTime = currentState === 'cyanotype' ? themeTime : -10000;
    if (reduced.matches || !visible || document.hidden) draw(themeTime + 1100);
    else resume();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) { stop(); load = targetLoad; velocity = 0; draw(performance.now() + 1100); }
    else resume();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : resume());
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) resume(); else stop();
  }, { threshold: .01 }).observe(canvas);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize, { passive: true });
  const slider = document.querySelector('#mesh-load-control');
  slider?.addEventListener('input',()=>{targetLoad=Number(slider.value)/100;if(reduced.matches){load=targetLoad;draw(performance.now()+1100);}else resume();});
  resize(); resume();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeMesh, { once: true });
else initializeMesh();
