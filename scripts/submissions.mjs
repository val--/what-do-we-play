// Helpers for the pull requests opened by the submission checker (docs/submissions.md).
// Each of those pull requests lives on a branch `submissions/<id>` and appends one entry,
// the game `<id>`, at the end of src/data/games.json.
//
//   node scripts/submissions.mjs reject <branch>
//     The owner closed the pull request without merging it: add the game's address to
//     src/data/rejected.json, so it is never proposed again.
//
//   node scripts/submissions.mjs refresh <branch>
//     Main has changed (another game was merged): rebuild the branch's games.json from
//     main's plus its own entry, so the pull request can still be merged in one click.
//     Expects the branch checked out with origin/main merged into it (conflicts allowed).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const GAMES = 'src/data/games.json';
const REJECTED = 'src/data/rejected.json';
const [, , action, branch] = process.argv;
if (!['reject', 'refresh'].includes(action) || !branch?.startsWith('submissions/')) {
  console.error('usage: node scripts/submissions.mjs reject|refresh submissions/<id>');
  process.exit(1);
}
const id = branch.slice('submissions/'.length);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

// The entry's text as the branch wrote it: from the `  {` before its id to the next `  }`.
function entryText(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const at = lines.findIndex((l) => l.trim() === `"id": "${id}",`);
  if (at < 0) return null;
  let start = at;
  while (start > 0 && lines[start] !== '  {') start--;
  let end = at;
  while (end < lines.length && !/^  },?$/.test(lines[end])) end++;
  return lines.slice(start, end).join('\n') + '\n  }';
}

const branchGames = git('show', `origin/${branch}:${GAMES}`);
const entry = entryText(branchGames);
if (!entry) {
  console.log(`${branch}: no entry with id "${id}", nothing to do`);
  process.exit(0);
}

if (action === 'reject') {
  const url = JSON.parse(entry.replace(/,\s*$/, '')).url;
  const rejected = JSON.parse(readFileSync(REJECTED, 'utf8'));
  const domain = (u) => new URL(u).hostname.replace(/^www\./, '');
  if (rejected.some((u) => domain(u) === domain(url))) {
    console.log(`${url} already refused`);
  } else {
    rejected.push(url);
    writeFileSync(REJECTED, JSON.stringify(rejected, null, 2) + '\n');
    console.log(`refused ${url}`);
  }
}

if (action === 'refresh') {
  const main = git('show', `origin/main:${GAMES}`).replace(/\r\n/g, '\n');
  if (JSON.parse(main).some((g) => g.id === id)) {
    console.log(`${id} is already on main`);
    writeFileSync(GAMES, main);
  } else {
    const merged = main.replace(/\n  }\n]\n?$/, `\n  },\n${entry}\n]\n`);
    if (merged === main) throw new Error('unexpected end of games.json on main');
    JSON.parse(merged); // stops here if the result is not valid JSON
    writeFileSync(GAMES, merged);
    console.log(`${branch}: games.json rebuilt on top of main`);
  }
}
