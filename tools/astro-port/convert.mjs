// HISTORICAL: already run (Dec 2026). Paths below predate the move to shared/ + sites/monarch/; do not re-run.
// One-time port: turns the hand-written root *.html pages into src/pages/*.astro that use
// the shared layout (head, gtag, fonts, Tailwind, shared CSS), Header and Footer.
// Page-specific markup, CSS and scripts are kept byte-for-byte (scripts/styles marked is:inline
// so Astro leaves them alone).
//
//   node tools/astro-port/convert.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PAGES = {
  'index.html': { home: true },
  'gallery.html': { active: 'gallery' },
  'pax-spotlight.html': { active: 'spotlight' },
  'pax-library.html': { active: 'library' },
  'beatdown-generator.html': { active: 'library' },
  'burpee-timebomb.html': { active: 'library' },
  'monarch-casino.html': { active: 'library' },
};

/* ---------- CSS: split a stylesheet into top-level rules ---------- */
function cssRules(css) {
  const rules = [];
  let i = 0, start = 0, depth = 0, inComment = false;
  for (; i < css.length; i++) {
    if (!inComment && css.startsWith('/*', i)) { inComment = true; i++; continue; }
    if (inComment) { if (css.startsWith('*/', i)) { inComment = false; i++; } continue; }
    if (css[i] === '{') depth++;
    else if (css[i] === '}') { depth--; if (depth === 0) { rules.push(css.slice(start, i + 1)); start = i + 1; } }
  }
  return { rules, tail: css.slice(start) };
}
const norm = (r) => r.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();

/* ---------- read pages ---------- */
const src = Object.fromEntries(Object.keys(PAGES).map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')]));
const styleOf = (html) => html.match(/<style>\n([\s\S]*?)<\/style>/)[1];

// Rules that are identical on every page become the shared stylesheet.
const ruleSets = Object.values(src).map((h) => new Set(cssRules(styleOf(h)).rules.map(norm)));
const firstRules = cssRules(styleOf(src['index.html'])).rules;
const shared = firstRules.filter((r) => ruleSets.every((s) => s.has(norm(r))));
const sharedNorm = new Set(shared.map(norm));
const sharedCss = shared
  .filter((r) => !norm(r).startsWith(':root'))         // :root comes from site.config palette
  .map((r) => r.replace(/^\s*(\/\*[\s\S]*?\*\/\s*)*/, '').replace(/^\n+/, '').replace(/\s+$/, ''))
  .map((r) => '  ' + r.trimStart())
  .join('\n\n') + '\n';
fs.mkdirSync(path.join(ROOT, 'src/styles'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'src/styles/shared.css'), sharedCss);
console.log(`shared CSS rules: ${shared.length}`);

/* ---------- convert each page ---------- */
const SHARED_HEAD = [
  /<meta charset="UTF-8">\n/,
  /<meta name="viewport"[^>]*>\n/,
  /<!-- Google tag \(gtag\.js\) -->\n<script async src="https:\/\/www\.googletagmanager\.com[^"]*"><\/script>\n<script>[\s\S]*?<\/script>\n/,
  /<link rel="icon"[^>]*>\n/,
  /<link rel="apple-touch-icon"[^>]*>\n/,
  /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n/,
  /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\n/,
  /<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">\n/,
];

// Mark scripts/styles inline and escape { } in markup so Astro treats it as plain HTML.
function astroSafe(html) {
  const parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/);
  return parts.map((p, i) => {
    if (i % 2 === 1) return p.replace(/^<(script|style)\b/, '<$1 is:inline');
    // escape braces in text, but not inside quoted attribute values
    return p.replace(/(<[^>]*>)|([{}])/g, (m, tag, brace) => tag ? tag : (brace === '{' ? '&#123;' : '&#125;'));
  }).join('');
}

for (const [file, opts] of Object.entries(PAGES)) {
  const html = src[file];
  let head = html.match(/<head>\n([\s\S]*?)<\/head>/)[1];
  for (const re of SHARED_HEAD) {
    if (!re.test(head)) throw new Error(`${file}: shared head line not found: ${re}`);
    head = head.replace(re, '');
  }
  const [beforeTw, afterTw] = head.split('<script src="https://cdn.tailwindcss.com"></script>\n');
  if (afterTw === undefined) throw new Error(`${file}: tailwind script not found`);
  const [libs, styleAndRest] = afterTw.split('<style>\n');
  const pageStyle = styleAndRest.split('</style>')[0];
  const { rules, tail } = cssRules(pageStyle);
  // keep non-shared rules with the comments/blank lines that precede them
  const pageCss = rules.filter((r) => !sharedNorm.has(norm(r))).join('') + tail;

  const bodyM = html.match(/<body style="background:#ffffff; color:#1a3a5c;">\n([\s\S]*?)<\/body>/);
  if (!bodyM) throw new Error(`${file}: body not found`);
  let body = bodyM[1];
  const headerRe = /<header class="sticky[\s\S]*?<\/header>\n<script>\n  document\.addEventListener\('click', \(e\) => \{\n    const dropdown[\s\S]*?<\/script>\n/;
  if (!headerRe.test(body)) throw new Error(`${file}: header not found`);
  body = body.replace(headerRe, '@@HEADER@@\n');
  const footerRe = /<footer style="background:#0d1b2a;[\s\S]*?<\/footer>\n/;
  if (!footerRe.test(body)) throw new Error(`${file}: footer not found`);
  const [main, afterFooter] = body.replace(footerRe, '@@FOOTER@@').split('@@FOOTER@@');

  const props = opts.home ? 'home' : `active="${opts.active}"`;
  const out = `---
import Base from '../layouts/Base.astro';
---
<Base ${props}>
<Fragment slot="head">
${astroSafe(beforeTw.trim())}
</Fragment>
${libs.trim() ? `<Fragment slot="libs">\n${astroSafe(libs.trim())}\n</Fragment>\n` : ''}<Fragment slot="style">
<style is:inline>
${pageCss.replace(/^\n+/, '').replace(/\s+$/, '')}
</style>
</Fragment>
${astroSafe(main.replace('@@HEADER@@\n', '')).replace(/\s+$/, '')}
${afterFooter.trim() ? `<Fragment slot="after-footer">\n${astroSafe(afterFooter.trim())}\n</Fragment>\n` : ''}</Base>
`;
  // the header sits after whatever comes before it in <body> (e.g. "<!-- NAV -->")
  const [beforeHeader] = main.split('@@HEADER@@');
  const name = file.replace(/\.html$/, '.astro');
  fs.writeFileSync(path.join(ROOT, 'src/pages', name), out.replace(
    `${astroSafe(main.replace('@@HEADER@@\n', '')).replace(/\s+$/, '')}`,
    `<Fragment slot="before-header">${beforeHeader.trim() ? '\n' + beforeHeader.trim() + '\n' : ''}</Fragment>\n${astroSafe(main.split('@@HEADER@@\n')[1]).replace(/\s+$/, '')}`,
  ));
  console.log(`${file} -> src/pages/${name}  (page CSS rules kept: ${rules.length - rules.filter((r) => sharedNorm.has(norm(r))).length}/${rules.length})`);
}
