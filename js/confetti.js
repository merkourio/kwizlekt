// Brand confetti: little rounded bars fired from the two bottom corners.
export function confetti(canvas, { count = 200, duration = 5000 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const W = (canvas.width = canvas.clientWidth || innerWidth);
  const H = (canvas.height = canvas.clientHeight || innerHeight);
  const k = Math.max(0.45, W / 1920);
  const colors = ['#2A46FF', '#FF4F5E', '#FFB21E', '#3FE08F', '#8B5CF6', '#1EC8E8', '#FFFFFF'];
  const parts = Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : W + 10, y: H * 0.95,
      vx: (left ? 1 : -1) * (6 + Math.random() * 18) * k,
      vy: -(18 + Math.random() * 22) * k,
      w: (6 + Math.random() * 7) * k, h: (14 + Math.random() * 18) * k,
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
      c: colors[(Math.random() * colors.length) | 0],
      delay: Math.random() * 500,
    };
  });
  const t0 = performance.now();
  function frame(t) {
    const el = t - t0;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, Math.min(1, (duration - el) / 1200));
    for (const p of parts) {
      if (el < p.delay) continue;
      p.vy += 0.55 * k; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.beginPath();
      ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.w / 2); ctx.fill();
      ctx.restore();
    }
    if (el < duration) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
  }
  requestAnimationFrame(frame);
}
