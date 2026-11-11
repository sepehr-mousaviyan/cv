// Two-talker "spectrogram" in the hero.
// Each voice is a harmonic stack on a gliding F0, shaped by a syllable envelope and two moving formants.
// Pointing at a harmonic selects the voice it belongs to (grouping by harmonicity).
(function () {
  const canvas = document.getElementById('mixture');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const C = {
    ink: css.getPropertyValue('--ink').trim(),
    a: css.getPropertyValue('--voice-a').trim(),
    b: css.getPropertyValue('--voice-b').trim(),
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const FMAX = 2600;        // Hz at top of canvas
  const WINDOW = 3.2;       // seconds visible
  const voices = [
    { name: 'a', f0: t => 118 + 18 * Math.sin(1.3 * t) + 9 * Math.sin(3.1 * t + 1), rate: 4.1, ph: 0.0,
      f1: t => 520 + 180 * Math.sin(2.3 * t), f2: t => 1350 + 380 * Math.sin(1.7 * t + 2) },
    { name: 'b', f0: t => 212 + 30 * Math.sin(0.9 * t + 2) + 12 * Math.sin(2.6 * t), rate: 4.7, ph: 1.7,
      f1: t => 700 + 200 * Math.sin(1.9 * t + 1), f2: t => 1750 + 420 * Math.sin(1.3 * t) },
  ];

  function env(v, t) {
    const syl = 0.15 + 0.85 * Math.pow(Math.abs(Math.sin(Math.PI * v.rate * t / 2 + v.ph)), 0.6);
    const phrase = 0.7 + 0.3 * Math.sin(0.8 * t + v.ph * 2);
    const pause = Math.sin(0.31 * t + v.ph * 3) > 0.93 ? 0.1 : 1;   // occasional short gaps
    return syl * phrase * pause;
  }
  const g = (f, c, w) => Math.exp(-((f - c) * (f - c)) / (2 * w * w));

  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  let offset = 0;
  let selected = null;      // null = mixture, 0 = voice a, 1 = voice b
  let mix = 0;              // 0..1 eased emphasis
  const fy = f => H - (f / FMAX) * H;

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const step = 2;
    const bar = Math.max(1.2, H / 170);
    voices.forEach((v, vi) => {
      let color = C.ink, scale = 0.7;
      if (selected !== null) {
        if (vi === selected) { color = vi === 0 ? C.a : C.b; scale = 0.7 + 0.3 * mix; }
        else { scale = 0.7 - 0.55 * mix; }
      }
      ctx.fillStyle = color;
      for (let x = 0; x < W; x += step) {
        const t = offset + (x / W) * WINDOW;
        const f0 = v.f0(t), e = env(v, t);
        if (e < 0.02) continue;
        const F1 = v.f1(t), F2 = v.f2(t);
        for (let k = 1; k * f0 < FMAX; k++) {
          const f = k * f0;
          const amp = e * (0.35 + 1.1 * g(f, F1, 180) + 0.9 * g(f, F2, 260)) * Math.pow(k, -0.2);
          const a = Math.min(1, amp) * scale;
          if (a < 0.04) continue;
          ctx.globalAlpha = a;
          ctx.fillRect(x, fy(f) - bar / 2, step + 0.6, bar);
        }
      }
    });
    ctx.globalAlpha = 1;
  }

  // Which voice has a harmonic nearest the pointer?
  function voiceAt(px, py) {
    const t = offset + (px / W) * WINDOW;
    const f = ((H - py) / H) * FMAX;
    let best = null, bestD = Infinity;
    voices.forEach((v, vi) => {
      if (env(v, t) < 0.05) return;
      const f0 = v.f0(t);
      const k = Math.max(1, Math.round(f / f0));
      const d = Math.abs(k * f0 - f);
      if (d < bestD) { bestD = d; best = vi; }
    });
    return bestD < 60 ? best : null;
  }

  let target = 0, lastSel = null;
  function setSel(s) {
    if (s === null) { target = 0; return; }
    if (s !== selected) mix = 0;
    selected = s; lastSel = s; target = 1;
  }

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    const v = voiceAt(e.clientX - r.left, e.clientY - r.top);
    if (v !== null) setSel(v);
  });
  canvas.addEventListener('pointerleave', () => setSel(null));
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const v = voiceAt(e.clientX - r.left, e.clientY - r.top);
    setSel(v === null ? (lastSel === 0 ? 1 : 0) : v);
  });
  // Keyboard: Enter/Space cycles mixture → voice A → voice B
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Animated spectrogram of two overlapping voices. Press Enter to highlight one voice, again for the other, again for the mixture.');
  canvas.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (target === 0) setSel(0); else if (selected === 0) setSel(1); else setSel(null);
    if (reduced) { mix = target; if (!target) selected = null; draw(); }
  });

  let visible = true, last = performance.now();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (visible) {
      offset += dt * 0.35;                         // slow drift
      mix += (target - mix) * Math.min(1, dt * 6);
      if (target === 0 && mix < 0.01) selected = null;
      draw();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  if (reduced) {
    // Static frame; interaction still works without animation.
    const redraw = () => { mix = target; if (!target) selected = null; draw(); };
    canvas.addEventListener('pointermove', redraw);
    canvas.addEventListener('pointerleave', redraw);
    canvas.addEventListener('pointerdown', redraw);
  } else {
    // One short demo on load: pull out voice A, then let it fall back into the mixture.
    setTimeout(() => setSel(0), 900);
    setTimeout(() => { if (selected === 0 && !canvas.matches(':hover')) setSel(null); }, 2600);
    requestAnimationFrame(frame);
  }
})();
