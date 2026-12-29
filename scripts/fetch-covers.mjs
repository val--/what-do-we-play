// Fetches a thumbnail for every game: the preview image the site publishes itself
// (og:image or twitter:image tag), cropped to 480 × 300 and stored in
// public/covers/<id>.webp. Failing that, the site's icon, large, on a plain backdrop.
// A game with no usable image keeps the coloured tile drawn by the site.
//
// Usage: node scripts/fetch-covers.mjs            (only games without a thumbnail)
//         node scripts/fetch-covers.mjs --force    (redo everything)
//         node scripts/fetch-covers.mjs skribbl jklm   (only these games, redone)
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';

const WIDTH = 480;
const HEIGHT = 300;
const MIN_SOURCE_WIDTH = 300; // below this the image would be blurry once enlarged: treat it as an icon
const MIN_ICON_WIDTH = 96;
const ICON_SIZE = 210;
const MAX_BYTES = 8_000_000;
const TIMEOUT_MS = 20_000;
const USER_AGENT = 'Mozilla/5.0 (compatible; WhatDoWePlayBot/1.0; link preview)';

const gamesUrl = new URL('../src/data/games.json', import.meta.url);
const coversDir = new URL('../public/covers/', import.meta.url);
// Games whose cover is only their icon (too poor for the home page header): this script adds icon
// cards and removes real previews.
const iconListUrl = new URL('../src/data/icon-covers.json', import.meta.url);
const iconCovers = new Set(JSON.parse(await readFile(iconListUrl, 'utf8').catch(() => '[]')));
const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));

const exists = (url) => access(url).then(() => true, () => false);
const get = (url, accept) =>
  fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': USER_AGENT, accept } });

// Reads <meta property="og:image" content="…"> whatever the attribute order.
function findPreviewImage(html, pageUrl) {
  for (const key of ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']) {
    for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
      const name = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1];
      const content = tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
      if (name?.toLowerCase() === key && content) {
        try { return new URL(content.replaceAll('&amp;', '&'), pageUrl).href; } catch {}
      }
    }
  }
  return null;
}

// The largest icon the page declares (apple-touch-icon preferred).
function findIcon(html, pageUrl) {
  const icons = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = tag.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() ?? '';
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || !/icon/.test(rel)) continue;
    const size = Number(tag.match(/\bsizes\s*=\s*["'](\d+)x/i)?.[1] ?? (rel.includes('apple') ? 180 : 0));
    try { icons.push({ size, href: new URL(href.replaceAll('&amp;', '&'), pageUrl).href }); } catch {}
  }
  icons.sort((a, b) => b.size - a.size);
  return icons[0]?.href ?? new URL('/apple-touch-icon.png', pageUrl).href;
}

async function download(url) {
  const res = await get(url, 'image/*');
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  if (!(res.headers.get('content-type') ?? '').startsWith('image/')) throw new Error('not an image');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error('image too large');
  const { width = 0 } = await sharp(bytes, { limitInputPixels: 40_000_000 }).metadata();
  return { bytes, width };
}

// Large image: shown whole, never cut at the sides, where titles and logos usually sit. A wider
// image (most og:images are 1.9 : 1) fits the width and its top and bottom rows are stretched to
// fill the frame; a taller one is cropped, keeping its top.
async function crop(bytes) {
  const { width = 1, height = 1 } = await sharp(bytes).metadata();
  const base = sharp(bytes).flatten({ background: '#ffffff' });
  if (width / height <= WIDTH / HEIGHT) return base.resize(WIDTH, HEIGHT, { fit: 'cover', position: 'top' });
  const fitted = await base.resize(WIDTH, null).toBuffer({ resolveWithObject: true });
  const missing = HEIGHT - fitted.info.height;
  const top = Math.floor(missing / 2);
  return sharp(fitted.data).extend({ top, bottom: missing - top, extendWith: 'copy' });
}

// Small image or icon: shown large and sharp in the middle of a plain backdrop, whose colour is the
// mean of the icon's visible pixels softened toward white (more so for a dark icon). Its shadow is
// cut from the icon's own shape, so a logo without a tile gets no square behind it.
async function iconCard(bytes) {
  const icon = await sharp(bytes)
    .resize(ICON_SIZE, ICON_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .composite([{
      input: Buffer.from(`<svg width="${ICON_SIZE}" height="${ICON_SIZE}"><rect width="100%" height="100%" rx="40" /></svg>`),
      blend: 'dest-in',
    }])
    .png()
    .toBuffer();
  const { data } = await sharp(bytes).ensureAlpha()
    .resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .raw().toBuffer({ resolveWithObject: true });
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 128) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  n ||= 1;
  const white = (0.2126 * r + 0.7152 * g + 0.0722 * b) / n < 90 ? 0.65 : 0.4;
  const soft = (v) => Math.round((v / n) * (1 - white) + 255 * white);
  const pad = 30;
  const shadow = await sharp(icon).ensureAlpha().linear([0, 0, 0, 0.3], [0, 0, 0, 0])
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(9).png().toBuffer();
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: { r: soft(r), g: soft(g), b: soft(b) } } })
    .composite([
      { input: shadow, left: (WIDTH - ICON_SIZE) / 2 - pad, top: (HEIGHT - ICON_SIZE) / 2 - pad + 6 },
      { input: icon, gravity: 'centre' },
    ]);
}

async function cover(game) {
  const page = await get(game.url, 'text/html,*/*;q=0.8');
  if (!page.ok) return `page HTTP ${page.status}`;
  const html = await page.text();
  const tried = [];
  for (const [kind, url] of [['preview', findPreviewImage(html, page.url)], ['icon', findIcon(html, page.url)]]) {
    if (!url) continue;
    try {
      const { bytes, width } = await download(url);
      if (width < MIN_ICON_WIDTH) { tried.push(`${kind} too small (${width}px)`); continue; }
      const image = kind === 'preview' && width >= MIN_SOURCE_WIDTH ? await crop(bytes) : await iconCard(bytes);
      await writeFile(new URL(`${game.id}.webp`, coversDir), await image.webp({ quality: 78 }).toBuffer());
      if (kind === 'preview' && width >= MIN_SOURCE_WIDTH) iconCovers.delete(game.id); else iconCovers.add(game.id);
      console.log(`ok    ${game.id.padEnd(18)} ${kind}${width < MIN_SOURCE_WIDTH ? ' as icon' : ''}`);
      return null;
    } catch (err) {
      tried.push(`${kind}: ${err.message}`);
    }
  }
  return tried.join(', ') || 'no image found';
}

const games = JSON.parse(await readFile(gamesUrl, 'utf8'));
await mkdir(coversDir, { recursive: true });
let made = 0;
for (const game of games) {
  if (game.cover === false) continue; // the site's image is unusable, rejected by hand
  if (only.length ? !only.includes(game.id) : !force && (await exists(new URL(`${game.id}.webp`, coversDir)))) continue;
  let problem;
  try { problem = await cover(game); } catch (err) { problem = err.cause?.code ?? err.name ?? String(err); }
  if (!problem) made++;
  if (problem) console.log(`skip  ${game.id.padEnd(18)} ${problem}`);
}
await writeFile(iconListUrl, JSON.stringify([...iconCovers].sort(), null, 2) + '\n');
console.log(`\n${made} cover(s) written to public/covers/`);
