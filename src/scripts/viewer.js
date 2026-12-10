// Screenshot viewer on a game page: a click opens the picture over the page.
// Arrows, swipes and the on-screen buttons move between pictures; Escape, the close button
// or a click outside the picture closes it.
const viewer = document.querySelector('.viewer');
const links = [...document.querySelectorAll('[data-shot]')];
if (viewer && links.length) {
  const img = viewer.querySelector('img');
  const count = viewer.querySelector('.count');
  let at = 0;
  const show = (i) => {
    at = (i + links.length) % links.length;
    const thumb = links[at].querySelector('img');
    img.src = links[at].href;
    img.alt = thumb ? thumb.alt : '';
    if (count) count.textContent = `${at + 1} / ${links.length}`;
  };
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.prev')?.addEventListener('click', () => show(at - 1));
  viewer.querySelector('.next')?.addEventListener('click', () => show(at + 1));
  // A click on the dark area around the picture closes the viewer.
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    else if (e.key === 'ArrowRight') show(at + 1);
  });
  let startX = null;
  img.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  img.addEventListener('pointerup', (e) => {
    if (startX === null || links.length < 2) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) show(at + (dx < 0 ? 1 : -1));
  });
}
