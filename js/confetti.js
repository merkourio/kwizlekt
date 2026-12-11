// Poster confetti: flat paper slips in the theme's colours, fired from the two bottom corners.
// `stepped` is for the shared screen: a few large slips redrawn about eight times
// a second and cut off cleanly, so it survives a low-frame-rate screen share.
export function confetti(canvas, { count = 120, duration = 4500, stepped = false } = {}) {
  if (stepped) count = Math.min(count, 36);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = canvas.clientWidth || innerWidth);
  const H = (canvas.height = canvas.clientHeight || innerHeight);
  const k = Math.max(0.45, W / 1920);
  const css = getComputedStyle(document.documentElement);
  const colors = ['--accent', '--second', '--ink', '--c3', '--c5'].map((v) => css.getPropertyValue(v).trim() || '#fff');
  const parts = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : W + 10, y: H * 0.95,
      vx: (left ? 1 : -1) * (6 + Math.random() * 18) * k,
      vy: -(18 + Math.random() * 22) * k,
      w: (12 + Math.random() * 10) * k * (stepped ? 2.2 : 1), h: (22 + Math.random() * 22) * k * (stepped ? 2.2 : 1),
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
      c: colors[(Math.random() * colors.length) | 0],
      delay: Math.random() * 500,
    };
  });
  const t0 = performance.now();
  let lastDraw = -1e9;
  function frame(t) {
    const el = t - t0;
    for (const p of parts) {
      if (el < p.delay) continue;
      p.vy += 0.55 * k; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
    }
    if (stepped && t - lastDraw < 125 && el < duration) return requestAnimationFrame(frame);
    lastDraw = t;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = stepped ? 1 : Math.max(0, Math.min(1, (duration - el) / 1200));
    for (const p of parts) {
      if (el < p.delay) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.beginPath();
      ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.fill();
      ctx.restore();
    }
    if (el < duration) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}
