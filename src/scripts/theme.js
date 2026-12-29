// Light/dark button in the header. Without a stored choice the page is dark.
const KEY = 'wdwp:theme';
const root = document.documentElement;
const button = document.querySelector('[data-theme-toggle]');

const current = () => root.dataset.theme || 'dark';

function paint() {
  const mode = current();
  const label = mode === 'dark' ? button.dataset.toLight : button.dataset.toDark;
  button.dataset.mode = mode;
  button.setAttribute('aria-label', label);
  button.title = label;
}

if (button) {
  button.hidden = false;
  paint();
  button.addEventListener('click', () => {
    const next = current() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch {}
    paint();
  });
}
