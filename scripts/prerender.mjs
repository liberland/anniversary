// Renders the page to static HTML so content, headings and links are present without JavaScript
// (search engines, link previews, slow devices). React then hydrates the same markup.
//
// The last step of `npm run build`. Reads dist/index.html and dist-ssr/ (the same page compiled for Node), writes the
// finished dist/index.html and removes what must not be published.
import { readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

/* ---------- 1. Render the page ---------- */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { render } = await import(resolve(root, 'dist-ssr/entry-server.js'));
const file = resolve(root, 'dist/index.html');
const html = await readFile(file, 'utf8');
if (!html.includes('<!--app-html-->')) throw new Error('dist/index.html has no <!--app-html--> placeholder');
const body = render();

/* ---------- 2. Tell the browser what to load first ---------- */

// The font used above the fold, to avoid a late font swap. Its file name contains a hash that changes with each
// version, so it has to be looked up.
const assets = await readdir(resolve(root, 'dist/assets'));
const base = html.match(/src="([^"]*)assets\/index-/)?.[1] ?? '/';
const critical = [/^jakarta-latin-wght-.*\.woff2$/];
const links = critical
  .map((pattern) => assets.find((name) => pattern.test(name)))
  .filter(Boolean)
  .map((name) => `<link rel="preload" href="${base}assets/${name}" as="font" type="font/woff2" crossorigin>`);
// The hero photograph, if there is one (none when it is not cleared). The preload has to say the same sizes as the
// <img> itself: with any other, the browser picks another file and downloads the photograph twice.
const hero = body.match(/<img class="hero-photo"[^>]*>/)?.[0];
if (hero) {
  const srcset = hero.match(/srcSet="([^"]+)"|srcset="([^"]+)"/i);
  const src = hero.match(/ src="([^"]+)"/)?.[1];
  const sizes = hero.match(/ sizes="([^"]+)"/)?.[1];
  links.push(`<link rel="preload" as="image" href="${src}" imagesrcset="${(srcset?.[1] ?? srcset?.[2] ?? '').replace(/&amp;/g, '&')}" imagesizes="${sizes}" fetchpriority="high">`);
}

/* ---------- 3. Write the page and clean up ---------- */

await writeFile(file, html.replace('<!--app-html-->', body).replace('</title>', `</title>\n    ${links.join('\n    ')}`));
await rm(resolve(root, 'dist-ssr'), { recursive: true, force: true });
// Uncleared photographs (local design reference) never leave this machine in a production build.
if (process.env.VITE_REFERENCE_IMAGES !== '1') await rm(resolve(root, 'dist/_reference'), { recursive: true, force: true });
if (process.env.TICKETING_FIXTURE === '1') {
  // Fake ticket data: mark the build so it can never pass for a real one.
  await writeFile(file, (await readFile(file, 'utf8')).replace('<head>', '<head><meta name="ticketing-fixture" content="TEST BUILD — fake ticket data, never deploy">'));
}
console.log('prerendered dist/index.html');
