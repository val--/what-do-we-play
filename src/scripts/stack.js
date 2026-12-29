// The pile of covers in the home page header (Catalog.astro): four games drawn at random among
// the first of the list, then one of them swapped every few seconds. Each cover links to its game's page.
// Nothing moves for visitors who ask for reduced motion, while the pointer is on the pile, or in a hidden tab.
const stack = document.querySelector('.stack[data-pool]');
if (stack && getComputedStyle(stack).display !== 'none') {
  const pool = JSON.parse(stack.dataset.pool);
  const slots = [...stack.querySelectorAll('a')];
  const shown = () => slots.map((a) => a.getAttribute('href'));
  const put = (a, g) => {
    a.href = g.href; a.title = g.name;
    const img = a.querySelector('img'); img.src = g.src; img.alt = g.name;
  };
  // Swap with a cross-fade: the new cover is loaded, laid over the old one, faded in, then the old one goes.
  const swap = (a, g) => {
    const old = a.querySelector('img');
    const img = old.cloneNode();
    img.classList.add('incoming');
    img.onload = () => {
      a.append(img);
      a.href = g.href; a.title = g.name;
      requestAnimationFrame(() => requestAnimationFrame(() => img.classList.remove('incoming')));
      setTimeout(() => old.remove(), 550);
    };
    img.alt = g.name; img.src = g.src;
  };
  const pickNotShown = () => {
    const free = pool.filter((g) => !shown().includes(g.href));
    return free[Math.floor(Math.random() * free.length)];
  };
  // A new draw at each visit: shuffle the list, keep the first ones.
  const order = pool.map((g) => [Math.random(), g]).sort((x, y) => x[0] - y[0]).map(([, g]) => g);
  slots.forEach((a, i) => { if (order[i]) put(a, order[i]); });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = false;
  stack.addEventListener('pointerenter', () => { paused = true; });
  stack.addEventListener('pointerleave', () => { paused = false; });
  stack.addEventListener('focusin', () => { paused = true; });
  stack.addEventListener('focusout', () => { paused = false; });
  if (!still && pool.length > slots.length) {
    setInterval(() => {
      if (paused || document.hidden) return;
      const a = slots[Math.floor(Math.random() * slots.length)];
      const g = pickNotShown(); if (!g) return;
      if (a.querySelectorAll('img').length > 1) return; // still fading
      swap(a, g);
    }, 3500);
  }
}
