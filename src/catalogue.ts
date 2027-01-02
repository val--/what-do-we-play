// The catalogue as the pages use it: games.json merged with what the daily robot knows (status.json).
import { readdirSync } from 'node:fs';
import games from './data/games.json';
import picks from './data/picks.json';
import status from './data/status.json';
import iconCoverList from './data/icon-covers.json';
import popularity from './data/popularity.json';
import { LOCALES, SITES, type Locale } from './i18n';

// A game must be described in every language the site is published in: stop the build otherwise,
// rather than publish a page with a hole in it.
for (const g of games) {
  const missing = LOCALES.filter((l) => !(g.desc as Record<string, string> | undefined)?.[l]?.trim());
  if (missing.length) throw new Error(`games.json: "${g.id}" has no description in: ${missing.join(', ')}`);
}

type St = { state?: string; lastChecked?: string; lastOk?: string; offlineSince?: string; added?: string };
const st = status as Record<string, St>;

// The piece of an address made from a name: "Achtung, die Kurve!" -> "achtung-die-kurve".
// The "games like …" pages (src/landings.ts) and the check below both use it, so they cannot disagree.
export const slugOf = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Each name in `inspiredBy` gets its own "games like …" page, so one original game must have one
// spelling. Stop the build when the field is not a list of names, when a name cannot make an
// address, or when two names (or a name and a game of the catalogue) differ only by case,
// accents, spaces or punctuation. Archived games are not shown anywhere and are left out.
{
  const sameName = (s: string) => slugOf(s).replace(/-/g, '');
  const listed = games.filter((g) => st[g.id]?.state !== 'archived');
  const titles = new Map(listed.map((g) => [sameName(g.name), g.name]));
  const seen = new Map<string, { name: string; id: string }>();
  for (const g of listed) {
    const value: unknown = (g as { inspiredBy?: unknown }).inspiredBy;
    if (value === undefined) continue;
    if (!Array.isArray(value) || value.some((x) => typeof x !== 'string'))
      throw new Error(`games.json: "${g.id}": inspiredBy must be a list of names, like ["Wordle"].`);
    for (const name of value as string[]) {
      const key = sameName(name);
      if (!key || name !== name.trim())
        throw new Error(`games.json: "${g.id}": inspiredBy "${name}" is empty, has spaces around it, or has no Latin letter or digit to make a page address from.`);
      const first = seen.get(key);
      if (first && first.name !== name)
        throw new Error(`games.json: "${g.id}" says inspiredBy "${name}", but ${first.id === g.id ? 'the same entry' : `"${first.id}"`} already says "${first.name}". Use one spelling.`);
      const title = titles.get(key);
      if (title && title !== name)
        throw new Error(`games.json: "${g.id}" says inspiredBy "${name}", but the catalogue has a game named "${title}". Write it the same way.`);
      if (!first) seen.set(key, { name, id: g.id });
    }
  }
}

// Every game still listed (archived ones are gone), those that answer first.
export const entries = games
  .filter((g) => st[g.id]?.state !== 'archived')
  .map((g) => ({ ...g, offline: st[g.id]?.state === 'offline', offlineSince: st[g.id]?.offlineSince, lastOk: st[g.id]?.lastOk, added: st[g.id]?.added ?? '', rank: (popularity.ranks as Record<string, number>)[g.id] ?? 0 }))
  .sort((a, b) => Number(a.offline) - Number(b.offline));
export type Entry = (typeof entries)[number];

// A typo in picks.json would silently drop a game from the top of the list: stop the build instead.
for (const id of picks) {
  if (!games.some((g) => g.id === id)) throw new Error(`picks.json: there is no game "${id}" in games.json.`);
}

// The order of the lists ("Our pick"): the games of picks.json first, then the others with their kinds
// mixed, then the games that are offline. Mixing: the games of each kind (their first type) are spread
// evenly from top to bottom, in the order of games.json.
export const ranked: Entry[] = (() => {
  const online = entries.filter((g) => !g.offline);
  const top = picks.flatMap((id) => online.filter((g) => g.id === id));
  const rest = online.filter((g) => !picks.includes(g.id));
  const place = new Map<string, number>();
  for (const type of new Set(rest.map((g) => g.types[0]))) {
    const same = rest.filter((g) => g.types[0] === type);
    same.forEach((g, i) => place.set(g.id, (i + 0.5) / same.length));
  }
  rest.sort((a, b) => place.get(a.id)! - place.get(b.id)!);
  return [...top, ...rest, ...entries.filter((g) => g.offline)];
})();
// Position in games.json: the later a game was added, the higher.
export const filePosition = (id: string) => games.findIndex((g) => g.id === id);

// The published game(s) a game is an online version of, when it is one (`inspiredBy` in games.json);
// `official` marks the version made by the game's own publisher.
export const inspiredBy = (g: object) => (g as { inspiredBy?: string[] }).inspiredBy ?? [];
export const isOfficial = (g: object) => (g as { official?: boolean }).official === true;
// Games for adults only: drinking games, and games marked `"adults": true` in games.json (poker with
// play chips). They carry an 18+ mark, are never suggested next to other games, stay out of the pages
// by need and out of "Pick for us" unless one of their kinds is ticked (drinking, for a drinking game).
export const adultsOnly = (g: { types: string[] }) => g.types.includes('drinking') || (g as { adults?: boolean }).adults === true;
// Ads on the game's site: true, false, or undefined while nobody has checked (`ads` in games.json).
export const hasAds = (g: object) => (g as { ads?: boolean }).ads;
// The kinds that must be ticked for "Pick for us" to draw an adults-only game.
export const adultKinds = (g: { types: string[] }) => (g.types.includes('drinking') ? ['drinking'] : g.types);


// Thumbnails fetched by scripts/fetch-covers.mjs; games without a file keep the coloured tile.
export let covers = new Set<string>();
try { covers = new Set(readdirSync('public/covers').map((f) => f.replace(/\.webp$/, ''))); } catch {}
// Covers that are only the site's icon on a plain backdrop (listed by fetch-covers.mjs): fine on a
// card, too poor for the big pile of the home page header.
export const iconCovers = new Set<string>(iconCoverList);

// Screenshots taken by the owner, prepared by scripts/make-shots.mjs: public/shots/<id>-<n>.webp.
let shotFiles: string[] = [];
try { shotFiles = readdirSync('public/shots'); } catch {}
export const shotsOf = (id: string) =>
  shotFiles
    .filter((f) => f.startsWith(`${id}-`) && /^\d+\.webp$/.test(f.slice(id.length + 1)))
    .sort((a, b) => parseInt(a.slice(id.length + 1)) - parseInt(b.slice(id.length + 1)));

// Popular games ("Popular" badge): games whose own site is among the CLASSIC_RANK most visited sites in the world
// (Tranco list, ranks in popularity.json, refreshed every month by scripts/popularity.mjs).
export const CLASSIC_RANK = 50_000;
export const isClassic = (g: Entry) => g.rank > 0 && g.rank <= CLASSIC_RANK;
// The home page's "Most popular" row: the most visited popular games for a group of friends (8 players or more)
// whose kinds are all party kinds, so chess, card tables and typing races stay in the list below.
const PARTY_KINDS = ['drawing', 'words', 'quiz', 'humor', 'bluff', 'geography', 'music', 'collection'];
export const popularRow = () => entries
  .filter((g) => !g.offline && !adultsOnly(g) && isClassic(g) && g.audience.includes('friends') && g.players.max >= 8 && g.types.every((x) => PARTY_KINDS.includes(x)))
  .sort((a, b) => a.rank - b.rank)
  .slice(0, 6);

// Latest arrivals: the daily robot stamps each game the first time it sees it (status.json, `added`).
export const daysAgo = (iso: string) => (Date.now() - Date.parse(iso)) / 864e5;
export const isNew = (g: Entry) => g.added !== '' && daysAgo(g.added) <= 14;
// The last game added, while it is still new, unless it is for adults only. Same day: the one placed later in games.json.
export const latest: Entry | undefined = entries
  .filter((g) => !g.offline && isNew(g) && !adultsOnly(g))
  .sort((a, b) => b.added.localeCompare(a.added) || filePosition(b.id) - filePosition(a.id))[0];

export const range = (a: number, b: number) => (a === b ? `${a}` : `${a} – ${b}`);
export const formatDate = (locale: Locale, iso?: string | null, month: 'long' | 'short' = 'long', year = true) =>
  iso
    ? new Date(iso).toLocaleDateString(SITES[locale].date, { day: 'numeric', month, year: year ? 'numeric' : undefined, timeZone: 'UTC' })
    : null;

// Address of a game's own page, without the site's base.
export const gamePath = (locale: Locale, id: string) => `${SITES[locale].prefix}/${SITES[locale].games}/${id}/`;

// Similar games, by one rule for the whole catalogue: at least one kind in common, then
// 6 points per shared inspiration (inspiredBy), 3 per shared kind, minus 1 per kind the other
// game has and this one lacks (so big collections don't crowd out close matches), 1 per shared
// audience, 1 if some group size suits both. Equal scores keep the catalogue's order. Games that
// are offline are left out, and so are games for adults only, unless the game itself is one.
export function similar(game: Entry, count = 6) {
  const shared = (a: string[], b: string[]) => a.filter((x) => b.includes(x)).length;
  return entries
    .filter((g) => g.id !== game.id && !g.offline && (!adultsOnly(g) || adultsOnly(game)) && shared(g.types, game.types) > 0)
    .map((g, i) => ({
      g, i,
      score: 6 * shared(inspiredBy(g), inspiredBy(game)) + 3 * shared(g.types, game.types)
        - g.types.filter((x) => !game.types.includes(x)).length + shared(g.audience, game.audience)
        + Number(g.players.min <= game.players.max && game.players.min <= g.players.max),
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, count)
    .map((x) => x.g);
}
