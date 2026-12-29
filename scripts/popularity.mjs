// Records how visited each game's site is, from the Tranco list of the million most visited
// sites (https://tranco-list.eu), in src/data/popularity.json. The site shows a "Popular" badge
// on the games ranked high enough (CLASSIC_RANK in src/catalogue.ts).
//
// A rank only counts when the game's link opens the home page of the ranked site (www. or play.
// in front of the name are fine): a game living on a page or a subdomain of a bigger site
// (classic.minecraft.net, krillion.io/party) would otherwise borrow that site's visits.
// Sites shared by many unrelated projects (pages.dev, github.io…) are never ranked.
//
// Usage: node scripts/popularity.mjs path/to/top-1m.csv
// (the list is the unzipped top-1m.csv.zip from https://tranco-list.eu/top-1m.csv.zip)
import { readFile, writeFile } from 'node:fs/promises';

const csv = process.argv[2];
if (!csv) {
  console.error('Usage: node scripts/popularity.mjs path/to/top-1m.csv');
  process.exit(1);
}

const SHARED_HOSTS = /(^|\.)(pages\.dev|github\.io|vercel\.app|netlify\.app|itch\.io|web\.app|firebaseapp\.com|glitch\.me|onrender\.com|herokuapp\.com)$/;

const rankOf = new Map();
for (const line of (await readFile(csv, 'utf8')).split('\n')) {
  const [rank, domain] = line.trim().split(',');
  if (domain) rankOf.set(domain, Number(rank));
}
if (rankOf.size < 100_000) throw new Error(`${csv} has only ${rankOf.size} lines: not the Tranco list?`);

const games = JSON.parse(await readFile(new URL('../src/data/games.json', import.meta.url), 'utf8'));
const ranks = {};
for (const g of games) {
  const url = new URL(g.url);
  const host = url.hostname.replace(/^(www|play)\./, '');
  if (SHARED_HOSTS.test(host) || url.pathname !== '/') continue;
  const rank = rankOf.get(host);
  if (rank) ranks[g.id] = rank;
}

const out = { source: 'Tranco top 1M, https://tranco-list.eu', updated: new Date().toISOString().slice(0, 10), ranks };
await writeFile(new URL('../src/data/popularity.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log(`${Object.keys(ranks).length} games ranked:`);
for (const [id, rank] of Object.entries(ranks).sort((a, b) => a[1] - b[1])) console.log(String(rank).padStart(8), id);
