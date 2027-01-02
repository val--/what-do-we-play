// Client-side filters. Within a group, ticked boxes add up (OR);
// across groups they combine (AND). State lives in the URL so it can be shared.
const form = document.getElementById('filters');
const games = [...document.querySelectorAll('#games > .game')];
const count = document.getElementById('count');
const reset = document.getElementById('reset');
const none = document.getElementById('none');
// The less used filters are folded away; a badge says how many of them are on.
const more = document.getElementById('more');
const moreCount = document.getElementById('more-count');
const countMore = () => more.querySelectorAll('input:checked').length;
// The links to the other languages keep the filters: remember each one's own address.
const langSwitches = [...document.querySelectorAll('[data-lang-switch]')].map((link) => ({ link, href: link.getAttribute('href') }));

const GROUPS = { for: 'for', lang: 'langs', type: 'types' };
const FLAGS = ['free', 'noaccount', 'phone', 'noscreen', 'noads'];
const list = document.getElementById('games');
const sort = document.getElementById('sort');
const search = document.getElementById('q');

// A page by need (src/landings.ts) holds only its own games and shows its rule as ticked boxes:
// the preset. It stays out of the URL. As soon as the visitor changes one of those boxes,
// the page no longer holds the right games, so we go to the home page with the filters as they are.
const preset = [...new URLSearchParams(form.dataset.preset || '')];
const home = form.dataset.home;
const presetHeld = (state) => preset.every(([key, value]) =>
  key in GROUPS ? state[key].join(',') === value : FLAGS.includes(key) ? state[key] : state[key] === value);
function withoutPreset(state) {
  const rest = { ...state };
  for (const [key] of preset) rest[key] = key in GROUPS ? [] : FLAGS.includes(key) ? false : '';
  return rest;
}

// "Pick for us": a game drawn among those the filters leave, shown in a box.
const lucky = document.getElementById('lucky');
const luckyBox = document.getElementById('lucky-box');
const luckyAgain = document.getElementById('lucky-again');
const luckyAmong = document.getElementById('lucky-among');
// Games for adults only (data-adults: the kinds that allow them) are drawn only when one of those kinds is ticked.
const drawable = () => games.filter((el) => !el.hidden && !el.classList.contains('off')
  && (!el.dataset.adults || el.dataset.adults.split(' ').some((k) => form.querySelector(`input[name=type][value=${k}]`)?.checked)));
// Games already drawn: none comes back before all the others have been shown.
let drawn = [];
function draw() {
  const all = drawable();
  if (!all.length) return;
  let left = all.filter((el) => !drawn.includes(el));
  if (!left.length) {
    const last = drawn.at(-1);
    drawn = [];
    left = all.length > 1 ? all.filter((el) => el !== last) : all;
  }
  const game = left[Math.floor(Math.random() * left.length)];
  drawn.push(game);
  const card = game.cloneNode(true);
  card.querySelector('.fav')?.remove();
  card.querySelector('img')?.setAttribute('loading', 'eager');
  // The visit counter only knows the links present at load: count this copy by hand.
  const play = card.querySelector('.play');
  play.addEventListener('click', () => window.goatcounter?.count?.({
    path: play.dataset.goatcounterClick, title: play.dataset.goatcounterTitle, event: true,
  }));
  document.getElementById('lucky-slot').replaceChildren(card);
  luckyAgain.hidden = luckyAmong.hidden = all.length < 2;
  luckyAmong.textContent = luckyAmong.dataset.text.replace('{n}', all.length);
  if (!luckyBox.open) luckyBox.showModal();
}
lucky.addEventListener('click', draw);
luckyAgain.addEventListener('click', draw);
document.getElementById('lucky-close').addEventListener('click', () => luckyBox.close());
// A click outside the box closes it.
luckyBox.addEventListener('click', (e) => { if (e.target === luckyBox) luckyBox.close(); });

// Same folding as the build: lower case, no accents.
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Favourites: specific to this browser, never in the URL.
const FAV_KEY = 'wdwp:favs';
let favs = new Set();
try { favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')); } catch {}
function paintFavs() {
  for (const el of games) el.querySelector('.fav').setAttribute('aria-pressed', String(favs.has(el.dataset.id)));
}

const SORTS = {
  // The last game added leads our own order, and only that one.
  '': (a, b) => b.classList.contains('latest') - a.classList.contains('latest') || a.dataset.i - b.dataset.i,
  // Same day: the game added later to games.json comes first (the robot only records the day).
  new: (a, b) => b.dataset.added.localeCompare(a.dataset.added) || b.dataset.pos - a.dataset.pos,
  // Most visited sites first (Tranco rank); games without a rank keep our order after them.
  popular: (a, b) => (+a.dataset.rank || Infinity) - (+b.dataset.rank || Infinity) || a.dataset.i - b.dataset.i,
  az: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
  short: (a, b) => a.dataset.dmin - b.dataset.dmin || a.dataset.i - b.dataset.i,
  big: (a, b) => b.dataset.max - a.dataset.max || a.dataset.i - b.dataset.i,
};

function readForm() {
  const data = new FormData(form);
  const state = { n: data.get('n') || '', t: data.get('t') || '', q: search.value.trim() };
  for (const name of Object.keys(GROUPS)) state[name] = data.getAll(name);
  for (const flag of FLAGS) state[flag] = data.has(flag);
  return state;
}

function toQuery(state) {
  const q = new URLSearchParams();
  if (state.q) q.set('q', state.q);
  if (state.n) q.set('n', state.n);
  if (state.t) q.set('t', state.t);
  for (const name of Object.keys(GROUPS)) if (state[name].length) q.set(name, state[name].join(','));
  for (const flag of FLAGS) if (state[flag]) q.set(flag, '1');
  return q.toString();
}

function fillForm(query) {
  const q = new URLSearchParams(query);
  for (const [key, value] of preset) q.set(key, value);
  search.value = q.get('q') || '';
  form.elements.n.value = q.get('n') || '';
  form.elements.t.value = q.get('t') || '';
  for (const box of form.querySelectorAll('input[type=checkbox]:not([name=favs])')) {
    box.checked = FLAGS.includes(box.name)
      ? q.get(box.name) === '1'
      : (q.get(box.name) || '').split(',').includes(box.value);
  }
}

function matches(el, state) {
  const d = el.dataset;
  // Every word typed must appear somewhere in the game's text.
  if (state.q && !plain(state.q).split(/\s+/).every((word) => d.search.includes(word))) return false;
  const n = Number(state.n);
  if (n && (n < Number(d.min) || n > Number(d.max))) return false;
  if (state.t && Number(d.dmin) > Number(state.t)) return false;
  for (const [name, attr] of Object.entries(GROUPS)) {
    if (state[name].length && !state[name].some((v) => d[attr].split(' ').includes(v))) return false;
  }
  if (form.elements.favs.checked && !favs.has(d.id)) return false;
  return FLAGS.every((flag) => !state[flag] || d[flag] === '1');
}

function apply() {
  const state = readForm();
  if (!presetHeld(state)) {
    const all = toQuery(state);
    location.assign(all ? `${home}?${all}` : home);
    return;
  }
  const extra = countMore();
  moreCount.hidden = extra === 0;
  moreCount.textContent = extra;
  let shown = 0;
  for (const el of games) {
    const ok = matches(el, state);
    el.hidden = !ok;
    if (ok) shown++;
  }
  const { one, many, zero } = count.dataset;
  count.textContent = shown === 0 ? zero : shown === 1 ? one : many.replace('{n}', shown);
  none.hidden = shown !== 0;
  lucky.disabled = !drawable().length;

  const query = toQuery(withoutPreset(state));
  history.replaceState(null, '', query ? `?${query}` : location.pathname);
  for (const { link, href } of langSwitches) link.href = query ? `${href}?${query}` : href;
}

fillForm(location.search);
paintFavs();
// Arriving with one of the folded filters on (shared link, page by need): show it.
more.open = countMore() > 0;
apply();
// Coming back with the browser's Back button can bring the page as it was left: put it in order again.
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  fillForm(location.search);
  apply();
});
form.addEventListener('input', apply);
search.addEventListener('input', apply);
form.addEventListener('submit', (e) => e.preventDefault());
reset.addEventListener('click', () => {
  fillForm('');
  form.elements.favs.checked = false;
  apply();
});
sort.addEventListener('change', () => {
  list.append(...[...games].sort(SORTS[sort.value]));
  // In any other order the last game added is a card like the others, without its frame.
  list.toggleAttribute('data-sorted', sort.value !== '');
});
// The "+3 games added" line sorts by newest first.
document.getElementById('fresh')?.addEventListener('click', () => {
  sort.value = 'new';
  sort.dispatchEvent(new Event('change'));
});
list.addEventListener('click', (e) => {
  const btn = e.target.closest('.fav');
  if (!btn) return;
  const id = btn.closest('.game').dataset.id;
  favs.has(id) ? favs.delete(id) : favs.add(id);
  try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch {}
  paintFavs();
  apply();
});
