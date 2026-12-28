// Holiday season, 5 December to 15 January by the visitor's own date (class `xmas`, set in Base.astro):
// a few snowflakes drift down the screen. It switches itself off after 15 January and comes back
// every year. Snow only on the dark theme, and none for visitors who ask for reduced motion.
if (document.documentElement.classList.contains('xmas') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const canvas = document.createElement('canvas');
  canvas.className = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  const resize = () => {
    const r = devicePixelRatio || 1;
    w = innerWidth; h = innerHeight;
    canvas.width = w * r; canvas.height = h * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  // Few, small and pale: decoration, not a blizzard.
  const count = Math.round(Math.min(45, w / 30));
  const flake = (top) => ({
    x: Math.random() * w,
    y: top ? -10 : Math.random() * h,
    r: 1 + Math.random() * 2.2,
    speed: 0.3 + Math.random() * 0.6,
    drift: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.4,
  });
  const flakes = Array.from({ length: count }, () => flake(false));
  const light = () => document.documentElement.dataset.theme === 'light' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches);
  const step = () => {
    ctx.clearRect(0, 0, w, h);
    // The theme can change while the page is open: on the light theme, draw nothing.
    if (light()) { requestAnimationFrame(step); return; }
    for (const f of flakes) {
      f.y += f.speed;
      f.drift += 0.01;
      f.x += Math.sin(f.drift) * 0.3;
      if (f.y > h + 10) Object.assign(f, flake(true));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
