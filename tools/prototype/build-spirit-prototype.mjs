// Builds a shareable PROTOTYPE copy of the Spirit site for leadership review, hosted as a
// private Claude artifact (which blocks outside services: map tiles, address lookup, routing).
//
//   npm run build:spirit && node tools/prototype/build-spirit-prototype.mjs
//
// Reads dist/spirit, writes dist/spirit-prototype. The real site is not changed. Differences:
//   - a "Prototype" banner on every page
//   - the region map uses a saved map image (spirit-region-map.jpg, from OpenStreetMap)
//   - iPhone and Outlook calendar links show a note (the host blocks downloads)
//   - each AO's 3D view is its own page, ao-3d-<name>.html (the host has no ?ao= addresses)
//   - "How Far Is Your Next AO?" takes zip codes (spirit-zips.json) and gives straight-line
//     drive-time estimates; "Use My Location" is hidden (the host blocks location)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const src = path.join(root, 'dist/spirit');
const out = path.join(root, 'dist/spirit-prototype');

if (!fs.existsSync(path.join(src, 'index.html'))) throw new Error('Run `npm run build:spirit` first.');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
fs.copyFileSync(path.join(here, 'spirit-region-map.jpg'), path.join(out, 'images/region-map-static.jpg'));
// The artifact host reserves names starting with "_" and serves pages below a sub-path,
// so Astro's /_astro/ folder becomes a relative assets/ folder.
if (fs.existsSync(path.join(out, '_astro'))) fs.renameSync(path.join(out, '_astro'), path.join(out, 'assets'));

// Map image corners: zoom-13 OpenStreetMap tiles x 2033-2038, y 3137-3142.
const BOUNDS = [[38.58253, -90.65918], [38.78835, -90.39551]];
const ZIPS = JSON.parse(fs.readFileSync(path.join(here, 'spirit-zips.json'), 'utf8'));

const banner = `<div style="background:#f2f2f2; color:#1c1c1c; border-bottom:1px solid #c9c9c9; font:600 13px/1.4 Inter, system-ui, sans-serif; text-align:center; padding:8px 12px;">
  Prototype for F3 Spirit of St. Louis leadership review &mdash; not the live site. Photos are placeholders, address lookups take zip codes only, only Google Calendar buttons work, and the contact form doesn't send.
</div>`;

// The artifact host blocks downloads and calendar subscriptions, so those links say so.
const calendarNote = `<div id="proto-note" role="status" hidden style="position:fixed; left:16px; right:16px; bottom:16px; z-index:9999; max-width:460px; margin:0 auto; background:#f2f2f2; color:#1c1c1c; border:2px solid #1c1c1c; border-radius:8px; padding:14px 16px; font:600 15px/1.4 Inter, system-ui, sans-serif;">Prototype: this calendar button will work on the live site. Google Calendar works here.</div>
<script>
  (() => {
    let timer;
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href*=".ics"]');
      if (!a) return;
      e.preventDefault();
      const note = document.getElementById('proto-note');
      const box = document.querySelector('dialog[open]') || document.body;
      box.appendChild(note); note.hidden = false;
      clearTimeout(timer); timer = setTimeout(() => { note.hidden = true; }, 6000);
    }, true);
  })();
</script>`;

const search = '<meta name="claude:search" content="A clickable prototype of the F3 Spirit of St. Louis region website: free men\'s workouts in west St. Louis County. Browse the AO schedule, maps, events, first-timer guide, Yeti Challenge leaderboard, workout numbers and a daily beatdown, walk each workout spot in 3D, and find the closest workout to a zip code. Black, white and gray design with a rotating hero carousel.">';

function patch(html, from, to, file) {
  if (from instanceof RegExp ? !from.test(html) : !html.includes(from)) throw new Error(`${file}: expected text not found: ${String(from).slice(0, 60)}`);
  return html.replace(from, to);
}

// 3D views: one page per AO instead of ao-3d.html?ao=<name>
const viewer = fs.readFileSync(path.join(out, 'ao-3d.html'), 'utf8');
for (const f of fs.readdirSync(path.join(out, 'data/ao-3d'))) {
  const ao = f.replace('.json', '');
  const { name } = JSON.parse(fs.readFileSync(path.join(out, 'data/ao-3d', f), 'utf8'));
  let html = patch(viewer, '<html lang="en">', `<html lang="en" data-ao="${ao}">`, f);
  html = patch(html, '<title>Walk the AO in 3D</title>', `<title>Walk ${name} in 3D</title>\n<meta name="claude:search" content="A 3D walk-around of ${name}, an F3 Spirit of St. Louis workout spot, built from public maps and elevation. Walk with on-screen buttons, jump to numbered spots, and switch between early-morning dark and daylight.">`, f);
  html = patch(html, 'id="back" class="btn" href="index.html"', 'id="back" class="btn" href="index.html#aos"', f);
  fs.writeFileSync(path.join(out, `ao-3d-${ao}.html`), html);
}
fs.rmSync(path.join(out, 'ao-3d.html'));
const walk = path.join(out, 'js/ao-3d.js');
fs.writeFileSync(walk, patch(patch(fs.readFileSync(walk, 'utf8').replace(/\r\n/g, '\n'),
  `(new URLSearchParams(location.search).get('ao') || '').replace(/[^a-z-]/g, '')`, 'document.documentElement.dataset.ao', 'js/ao-3d.js'),
  /  \$\('back'\)\.onclick = .*\n/, '', 'js/ao-3d.js'));

for (const file of fs.readdirSync(out).filter((f) => f.endsWith('.html') && !f.startsWith('ao-3d-'))) {
  const p = path.join(out, file);
  let html = fs.readFileSync(p, 'utf8');
  html = html.replaceAll('"/_astro/', '"assets/');
  if (/(?:href|src)="\/(?!\/)/.test(html)) throw new Error(`${file}: root-relative link left; it would break on the artifact host`);
  html = html.replace(/(<body[^>]*>)/, `$1\n${banner}`);
  html = html.replace(/<\/body>/, () => `${calendarNote}\n</body>`);
  html = html.replace(/(<\/title>)/, `$1\n${search}`);
  html = html.replace('<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">');

  if (html.includes('ao-3d.html?ao=')) html = patch(html, 'walk.href = `ao-3d.html?ao=${slug}`', 'walk.href = `ao-3d-${slug}.html`', file).replace('id="ao-map-3d" href="ao-3d.html"', 'id="ao-map-3d" href="ao-3d-bootleggers.html"');
  if (file === 'index.html') {
    html = patch(html,
      `L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);`,
      `L.imageOverlay('images/region-map-static.jpg', ${JSON.stringify(BOUNDS)}, {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  map.setMaxBounds(${JSON.stringify(BOUNDS)}); map.setMinZoom(12); map.setMaxZoom(15); map.setView(${JSON.stringify([38.672, -90.515])}, 12);`, file);

    html = patch(html, `We couldn't find that address. Try adding your city and state, or just a zip code.`,
      `This prototype looks up zip codes only. Try a St. Louis-area zip code such as 63017.`, file);
    html = patch(html, `Drive times are rough estimates based on straight-line distance (the routing service was unavailable).`,
      `Prototype: drive times are rough estimates from straight-line distance. The live site uses real road routes from your exact address.`, file);
    html = patch(html, `placeholder="Your home address or zip code"`, `placeholder="Your zip code (e.g. 63017)"`, file);
    html = patch(html, `<button type="button" id="ao-use-location" class="`, `<button type="button" id="ao-use-location" hidden class="`, file);
    html = patch(html, `Your address is only used to calculate distances. It's looked up through the U.S. Census and OpenStreetMap and isn't saved by F3 Spirit of St. Louis.`,
      `Prototype: enter a zip code. On the live site you can type your full address or use your location.`, file);
    html = patch(html, `Enter an address to see the mileage`, `Enter a zip code to see the mileage`, file);
  }
  if (file === 'down-range.html') {
    html = patch(html, 'Hotel address, town or zip code', 'Your zip code (e.g. 63017)', file);
    html = patch(html, '<button type="button" id="dr-here" class="', '<button type="button" id="dr-here" hidden class="', file);
  }
  fs.writeFileSync(p, html);
}

// Address lookup and routing, used by the home page and Down Range
const lookup = path.join(out, 'js/drive-times.js');
fs.writeFileSync(lookup, patch(fs.readFileSync(lookup, 'utf8').replace(/\r\n/g, '\n'), '  return { geocode, driveTable, estimate };',
  `  // PROTOTYPE: zip codes only, and no routing service (the artifact host blocks both).
  const PROTO_ZIPS = ${JSON.stringify(ZIPS)};
  async function zipOnly(q) {
    const m = q.match(/\\b(\\d{5})\\b/), z = m && PROTO_ZIPS[m[1]];
    return z ? { coords: z.c, label: m[1] + ' (' + z.n + ')' } : null;
  }
  return { geocode: zipOnly, driveTable: () => Promise.reject(new Error('prototype')), estimate };`, 'js/drive-times.js'));
// Calendar files can't be opened on the artifact host (see calendarNote)
fs.rmSync(path.join(out, 'calendar'), { recursive: true, force: true });
fs.rmSync(path.join(out, 'robots.txt'), { force: true });
console.log('Prototype written to', path.relative(root, out));
