// F3 Monarch STL daily health check.
// Opens every page in a real browser, uses each core feature, then emails a report
// through the Google Apps Script relay (see relay.gs and README.md).
//
//   node healthcheck.mjs            run checks and send the email (needs RELAY_URL + RELAY_TOKEN)
//   node healthcheck.mjs --no-send  run checks, write out/report.html only
//
// Env: SITE_URL, YETI_URL, BROWSER_CHANNEL (chrome | msedge | chromium), OUT_DIR,
//      HISTORY_FILE, RELAY_URL, RELAY_TOKEN.

import { chromium } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.SITE_URL || 'https://f3-monarchstl.com').replace(/\/$/, '');
const YETI = process.env.YETI_URL || 'https://yeti.f3-monarchstl.com/';
const OUT = process.env.OUT_DIR || path.join(HERE, 'out');
const HISTORY = process.env.HISTORY_FILE || path.join(OUT, 'history.json');
const CHANNEL = process.env.BROWSER_CHANNEL || 'chrome';
const SEND = !process.argv.includes('--no-send');

const SLOW_PAGE_MS = 5000;      // own pages slower than this: warning
const SLOW_LINK_MS = 10000;     // outside sites slower than this: warning
const LINK_TIMEOUT_MS = 30000;
const ESCALATE_DAYS = 3;        // an outside site unreachable this many runs in a row turns red
const TEST_ADDRESS = '690 Chesterfield Pkwy W, Chesterfield, MO 63017'; // Chesterfield City Hall
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 MonarchHealthCheck';

const SECTIONS = [
  ['site', '🌐 Site-wide'],
  ['home', '🏠 Home'],
  ['newhere', '👋 New Here'],
  ['events', '🗓️ Events'],
  ['downrange', '🧳 Down Range'],
  ['botd', '📅 Beatdown of the Day'],
  ['gallery', '📸 Gallery'],
  ['library', '📚 PAX Library'],
  ['spotlight', '⭐ PAX Spotlight'],
  ['generator', '💪 Beatdown Generator'],
  ['timebomb', '💣 Burpee Timebomb'],
  ['casino', '🎰 Monarch Casino'],
  ['porky', '🐷 Porky Hole'],
  ['yeti', '❄️ Yeti Challenge (yeti.f3-monarchstl.com)'],
];

const PAGES = [
  { section: 'home', name: 'Home', url: `${BASE}/` },
  { section: 'newhere', name: 'New Here', url: `${BASE}/new-here.html` },
  { section: 'events', name: 'Events', url: `${BASE}/events.html` },
  { section: 'downrange', name: 'Down Range', url: `${BASE}/down-range.html` },
  { section: 'botd', name: 'Beatdown of the Day', url: `${BASE}/beatdown-of-the-day.html` },
  { section: 'gallery', name: 'Gallery', url: `${BASE}/gallery.html` },
  { section: 'library', name: 'PAX Library', url: `${BASE}/pax-library.html` },
  { section: 'spotlight', name: 'PAX Spotlight', url: `${BASE}/pax-spotlight.html` },
  { section: 'generator', name: 'Beatdown Generator', url: `${BASE}/beatdown-generator.html` },
  { section: 'timebomb', name: 'Burpee Timebomb', url: `${BASE}/burpee-timebomb.html` },
  { section: 'casino', name: 'Monarch Casino', url: `${BASE}/monarch-casino.html` },
  { section: 'porky', name: 'Porky Hole', url: `${BASE}/porky-hole.html` },
  { section: 'yeti', name: 'Yeti Challenge', url: YETI },
];

// Files the casino builds into template strings, so they never show up as plain paths.
const CASINO_ART = [
  ...['jack', 'queen', 'king'].flatMap((r) => ['S', 'H', 'D', 'C'].map((s) => `images/casino/${r}-${s}.jpg`)),
  'images/casino/joker.jpg', 'images/casino/whammy.jpg', 'images/casino/craps-shooter.webp',
];
const CASINO_CLIPS = [
  'audio/casino/cards.m4a', 'audio/casino/whammy.m4a',
  ...[1, 2, 3, 4, 5, 6].map((n) => `audio/casino/joker-${n}.m4a`),
];

/* ---------------- results ---------------- */

const results = [];
const add = (section, name, status, detail = '', opts = {}) =>
  results.push({ section, name, status, detail, key: opts.key || `${section}:${name}`, escalate: !!opts.escalate });

const short = (s, n = 160) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;
const list = (arr, n = 4) => arr.slice(0, n).join(', ') + (arr.length > n ? ` +${arr.length - n} more` : '');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function shot(page, name) {
  try {
    fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
    await page.screenshot({ path: path.join(OUT, 'shots', `${slug(name)}.png`), fullPage: false });
  } catch { /* page may be gone */ }
}

// Run one feature check. fn returns a detail string, or { status, detail }.
async function check(section, name, page, fn) {
  try {
    const r = await fn();
    if (r && typeof r === 'object') add(section, name, r.status || 'pass', r.detail || '');
    else add(section, name, 'pass', r || '');
  } catch (e) {
    add(section, name, 'fail', short(e.message.split('\n')[0]));
    if (page) await shot(page, `${section}-${name}`);
  }
}

/* ---------------- http helpers ---------------- */

async function timedFetch(url, { method = 'GET', timeout = LINK_TIMEOUT_MS } = {}) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { method, redirect: 'follow', signal: ctrl.signal, headers: { 'User-Agent': UA } });
    if (method === 'GET') await res.arrayBuffer().catch(() => {});
    return { status: res.status, ms: Date.now() - t0 };
  } catch (e) {
    return { status: 0, ms: Date.now() - t0, error: e.name === 'AbortError' ? `no answer in ${secs(timeout)}` : short(e.cause?.code || e.message, 60) };
  } finally {
    clearTimeout(timer);
  }
}

async function fileExists(url) {
  let r = await timedFetch(url, { method: 'HEAD', timeout: 20000 });
  if (r.status >= 400 || r.status === 0) r = await timedFetch(url, { timeout: 20000 });
  return r.status >= 200 && r.status < 400;
}

// Own-site URL answers 200; retried once so a single dropped request isn't reported.
async function ownOk(url) {
  let r = await timedFetch(url, { timeout: 20000 });
  if (r.status !== 200) { await new Promise((res) => setTimeout(res, 3000)); r = await timedFetch(url, { timeout: 20000 }); }
  return r.status === 200 ? null : `${url.replace(BASE, '') || '/'} (${r.status || r.error})`;
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const n = i++; out[n] = await fn(items[n], n); }
  }));
  return out;
}

/* ---------------- browser helpers ---------------- */

async function launch() {
  for (const channel of [CHANNEL, 'chromium']) {
    try {
      return await chromium.launch({ channel: channel === 'chromium' ? undefined : channel, headless: true });
    } catch (e) {
      if (channel === 'chromium') throw e;
      console.warn(`Browser channel "${channel}" unavailable, trying bundled Chromium.`);
    }
  }
}

async function open(browser, url, viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport, userAgent: undefined, locale: 'en-US', timezoneId: 'America/Chicago' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const origin = new URL(url).origin;
  const errors = [];
  const badFiles = [];
  page.on('pageerror', (e) => errors.push(short(e.message, 120)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|googletagmanager|google-analytics|favicon/i.test(t)) return;
    errors.push(short(t, 120));
  });
  page.on('response', (r) => {
    if (r.url().startsWith(origin) && r.status() >= 400) badFiles.push(`${r.status()} ${decodeURI(r.url().slice(origin.length))}`);
  });
  page.on('requestfailed', (r) => {
    const why = r.failure()?.errorText || '';
    if (r.url().startsWith(origin) && !/ABORTED/i.test(why)) badFiles.push(`${why} ${decodeURI(r.url().slice(origin.length))}`);
  });
  const t0 = Date.now();
  const resp = await page.goto(url, { waitUntil: 'load', timeout: 45000 }).catch(async (e) => { await ctx.close(); throw e; });
  return { ctx, page, errors, badFiles, status: resp ? resp.status() : 0, loadMs: Date.now() - t0 };
}

// Scroll top to bottom so lazy images load, then wait for the network to settle.
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 100));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
}

const brokenImages = (page, scope = 'body') => page.evaluate((sel) =>
  [...document.querySelectorAll(`${sel} img`)]
    .filter((i) => i.getAttribute('src') && i.complete && i.naturalWidth === 0)
    .map((i) => decodeURI(i.getAttribute('src').split('/').pop())), scope);

const imageStats = (page, scope) => page.evaluate((sel) => {
  const imgs = [...document.querySelectorAll(`${sel} img`)].filter((i) => i.getAttribute('src'));
  return { total: imgs.length, ok: imgs.filter((i) => i.complete && i.naturalWidth > 0).length };
}, scope);

const outsideLinks = (page) => page.$$eval('a[href^="http"]', (as) => as.map((a) => ({
  href: a.href.split('#')[0],
  appName: a.closest('.app-card')?.querySelector('a.font-bold')?.textContent.trim() || '',
  text: (a.getAttribute('aria-label') || a.querySelector('h2,h3,h4,h5,b,strong')?.textContent || a.querySelector('img')?.alt || a.textContent || '')
    .replace(/\s+/g, ' ').trim().slice(0, 50),
  app: !!a.closest('#app-store'),
})));

/* ---------------- page checks ---------------- */

async function checkHome(page) {
  const S = 'home';
  await check(S, 'Hero slideshow: images load and slides rotate', page, async () => {
    await page.waitForFunction(() => [...document.querySelectorAll('#hero-slideshow img')].some((i) => i.naturalWidth > 0), null, { timeout: 15000 });
    const first = await page.$eval('#hero-slideshow img:last-of-type', (i) => i.src);
    await page.waitForFunction((src) => {
      const imgs = document.querySelectorAll('#hero-slideshow img');
      return imgs.length && imgs[imgs.length - 1].src !== src;
    }, first, { timeout: 12000 }).catch(() => { throw new Error('first slide loaded but the slideshow did not advance in 12s'); });
    return 'rotating';
  });

  await check(S, 'Monarch Bulletin: poster loads', page, async () => {
    await page.locator('#bulletin').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => { const i = document.querySelector('#bulletin img'); return i && i.complete; }, null, { timeout: 10000 });
    const { total, ok } = await imageStats(page, '#bulletin');
    if (!total) throw new Error('no poster image in the Bulletin section');
    if (ok < total) throw new Error('poster image is broken');
    return await page.$eval('#bulletin h2, #bulletin h3', (h) => h.textContent.trim().slice(0, 40)).catch(() => 'ok');
  });

  await check(S, 'Yeti leaderboard shows current standings', page, async () => {
    if (!(await page.locator('#yeti-board').count())) return 'not shown (off season)';
    await page.waitForFunction(() => document.querySelectorAll('.yb-row').length >= 3, null, { timeout: 10000 });
    const { updated } = await (await page.request.get(`${BASE}/data/yeti-standings.json`)).json();
    const days = (Date.now() - Date.parse(updated)) / 864e5;
    if (days > 3) return { status: 'warn', detail: `standings are ${Math.round(days)} days old` };
    return `${await page.locator('.yb-row').count()} PAX`;
  });

  await check(S, 'Add to calendar: pop-up opens and every AO has a calendar file', page, async () => {
    const btns = page.locator('#aos button[data-cal]:visible');
    const ids = await btns.evaluateAll((bs) => bs.map((b) => b.dataset.cal));
    const n = await page.evaluate(() => aos.length);
    if (ids.length !== n) throw new Error(`${ids.length} buttons for ${n} AOs`);
    const bad = [];
    for (const id of ids) {
      const res = await page.request.get(`${BASE}/calendar/${id}.ics`);
      if (!res.ok() || !/BEGIN:VEVENT[\s\S]*RRULE:FREQ=WEEKLY/.test(await res.text())) bad.push(id);
    }
    if (bad.length) throw new Error(`bad calendar file: ${list(bad)}`);
    await btns.first().click();
    const opts = await page.locator('#cal-dlg[open] .cal-opt').count();
    if (opts < 3) throw new Error(`${opts} choices in the pop-up`);
    await page.click('#cal-close');
    return `${n} AOs`;
  });

  await check(S, 'AO schedule flyer loads', page, async () => {
    const res = await page.request.get(await page.$eval('#ao-flyer', (a) => a.href));
    if (!res.ok()) throw new Error(`flyer returned ${res.status()}`);
    return 'ok';
  });

  await check(S, 'Explore AO: every AO has a link and its map pops up', page, async () => {
    const [cards, pins] = await page.evaluate(() => [[...document.querySelectorAll('#aos a[data-ao-map]')].filter((a) => a.offsetParent).length, aos.length]);
    if (cards !== pins) throw new Error(`${cards} links for ${pins} AOs`);
    await page.locator('#aos a[data-ao-map]:visible').first().click();
    await page.waitForFunction(() => document.querySelector('#ao-map-modal[open]') && document.getElementById('ao-map-img').naturalWidth > 0, null, { timeout: 10000 });
    await page.click('#ao-map-close');
    return `${cards} AOs`;
  });

  await check(S, 'AO map: map tiles and all AO pins appear', page, async () => {
    await page.locator('#ao-map').scrollIntoViewIfNeeded();
    if (!(await page.evaluate(() => !!window.L))) throw new Error('Leaflet map library did not load (unpkg.com)');
    const pins = await page.locator('#ao-map .leaflet-marker-icon').count();
    if (pins < 10) throw new Error(`only ${pins} of 10 AO pins on the map`);
    const tiles = await page.waitForFunction(() => document.querySelectorAll('#ao-map .leaflet-tile-loaded').length, null, { timeout: 15000 })
      .then((h) => h.jsonValue()).catch(() => 0);
    if (!tiles) return { status: 'warn', detail: `${pins} pins, but the OpenStreetMap tiles didn't load` };
    return `${pins} pins`;
  });

  await check(S, '"Find My Distances": test address gets drive times to every AO', page, async () => {
    await page.fill('#ao-address', TEST_ADDRESS);
    await page.click('#ao-distance-form button[type="submit"]');
    await page.waitForFunction(() => document.querySelectorAll('#ao-distance-results li').length >= 10, null, { timeout: 30000 })
      .catch(async () => { throw new Error(`no results: "${short(await page.textContent('#ao-distance-status'), 90)}"`); });
    const note = await page.textContent('#ao-distance-note');
    if (/rough estimates/i.test(note)) return { status: 'warn', detail: 'routing service (OSRM) down, so it fell back to straight-line estimates' };
    return short(await page.textContent('#ao-distance-status'), 70);
  });

  await check(S, 'Gloom video player plays', page, async () => {
    await page.locator('#gloom').scrollIntoViewIfNeeded();
    const state = await page.waitForFunction(() => {
      const v = document.querySelector('#gloom-player video');
      if (!v) return null;
      if (v.error) return { err: v.error.code, src: v.currentSrc };
      return v.readyState >= 2 ? { ok: true, src: v.currentSrc } : null;
    }, null, { timeout: 20000 }).then((h) => h.jsonValue()).catch(() => null);
    if (!state) throw new Error('video never became ready to play');
    if (state.err) throw new Error(`video error ${state.err} on ${decodeURI(state.src.split('/').pop())}`);
    return decodeURI(state.src.split('/').pop());
  });
}

async function checkGallery(page) {
  const S = 'gallery';
  await check(S, 'All gallery photos load', page, async () => {
    const { total, ok } = await imageStats(page, '#gallery-grid');
    if (!total) throw new Error('gallery grid is empty');
    if (ok < total) throw new Error(`${total - ok} of ${total} photos broken: ${list(await brokenImages(page, '#gallery-grid'))}`);
    return `${ok}/${total} photos`;
  });
  await check(S, 'Lightbox opens, pages to the next photo, and closes', page, async () => {
    await page.locator('#gallery-grid img').first().click();
    await page.waitForSelector('#lightbox:not(.hidden)', { timeout: 5000 });
    const a = await page.$eval('#lightbox-img', (i) => i.src);
    await page.click('#lightbox-next');
    const b = await page.$eval('#lightbox-img', (i) => i.src);
    if (a === b) throw new Error('next button did not change the photo');
    await page.click('#lightbox-close');
    await page.waitForSelector('#lightbox.hidden', { state: 'attached', timeout: 5000 });
    return 'ok';
  });
}

async function checkLibrary(page) {
  const S = 'library';
  await check(S, 'App Store cards and icons render', page, async () => {
    const cards = await page.locator('#app-store .app-card').count();
    if (!cards) throw new Error('no app cards found');
    const { total, ok } = await imageStats(page, '#app-store');
    if (ok < total) throw new Error(`${total - ok} app icon(s) broken: ${list(await brokenImages(page, '#app-store'))}`);
    return `${cards} apps`;
  });
  await check(S, 'Glossary sections and terms present', page, async () => {
    const terms = await page.locator('.glossary-entry[id^="term-"]').count();
    if (terms < 20) throw new Error(`only ${terms} glossary terms found`);
    return `${terms} terms`;
  });
}

async function checkNewHere(page) {
  await check('newhere', 'Day picker shows workouts for every day', page, async () => {
    const btns = page.locator('.nh-days button');
    const n = await btns.count();
    if (n !== 7) throw new Error(`${n} of 7 day buttons`);
    for (let i = 0; i < n; i++) {
      await btns.nth(i).click();
      const [days, aos] = [await page.locator('.nh-day:visible').count(), await page.locator('.nh-day:visible li').count()];
      if (days !== 1 || !aos) throw new Error(`${await btns.nth(i).textContent()}: ${days} days shown, ${aos} workouts`);
    }
    return '7 days';
  });
}

async function checkEvents(page) {
  await check('events', 'Events page shows only current events, with a working calendar feed', page, async () => {
    await page.waitForSelector('html[data-events-ready]', { timeout: 10000 });
    const r = await page.evaluate(async () => {
      const now = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Chicago', dateStyle: 'short', timeStyle: 'short' }).format(new Date()).replace(' ', 'T');
      const shown = [...document.querySelectorAll('[data-over]')].filter((e) => e.offsetParent);
      const res = await fetch('calendar/events.ics', { cache: 'no-store' });
      return { shown: shown.length, old: shown.filter((e) => e.dataset.over <= now).length, empty: !!document.getElementById('ev-none')?.offsetParent, ics: res.ok && (await res.text()).includes('BEGIN:VCALENDAR') };
    });
    if (r.old) throw new Error(`${r.old} past events are still showing`);
    if (!r.ics) throw new Error('calendar/events.ics is missing');
    if (!r.shown && !r.empty) throw new Error('no events and no message');
    return r.shown ? `${r.shown} listed` : 'nothing scheduled: add events in events.mjs';
  });
}

async function checkDownRange(page) {
  await check('downrange', 'Next workouts list, with drive times and a leave-by time', page, async () => {
    await page.waitForSelector('#dr-list li', { timeout: 10000 });
    await page.fill('#dr-address', TEST_ADDRESS);
    await page.click('#dr-form button[type="submit"]');
    await page.waitForSelector('#dr-list .dr-leave', { timeout: 30000 })
      .catch(async () => { throw new Error(`no drive times: "${short(await page.textContent('#dr-status'), 90)}"`); });
    return short(await page.textContent('#dr-status'), 90);
  });
}

async function checkBotd(page) {
  await check('botd', "Today's beatdown loads with all three parts and a demo", page, async () => {
    await page.waitForSelector('#bd-content:not([hidden])', { timeout: 10000 });
    for (const id of ['title', 'warmup', 'thang', 'mary']) {
      if (!(await page.locator(`#bd-${id}`).innerText()).trim()) throw new Error(`the ${id} is empty`);
    }
    const move = page.locator('.bd-move').first();
    if (await move.count()) { await move.click(); await page.waitForSelector('#bd-demo svg', { timeout: 5000 }); }
    return await page.locator('#bd-title').innerText();
  });
}

async function checkSpotlight(page) {
  await check('spotlight', 'Spotlight profiles and photos load', page, async () => {
    const { total, ok } = await imageStats(page, 'body > section');
    if (!total) throw new Error('no spotlight photos found');
    if (ok < total) throw new Error(`${total - ok} photo(s) broken: ${list(await brokenImages(page, 'body > section'))}`);
    return `${ok}/${total} images`;
  });
}

async function checkGenerator(page) {
  const S = 'generator';
  await check(S, 'Backblast data loads (data/backblasts.md)', page, async () => {
    await page.waitForFunction(() => !document.getElementById('go').disabled, null, { timeout: 20000 })
      .catch(() => { throw new Error('Generate button never enabled; backblast data did not load'); });
    return 'loaded';
  });
  await check(S, 'Cache tags (?v=) match the live data and script', page, async () => {
    const html = await (await fetch(`${BASE}/beatdown-generator.html`, { headers: { 'User-Agent': UA } })).text();
    const stale = [];
    for (const file of ['data/backblasts.md', 'js/beatdown-generator.js']) {
      const tag = (html.match(new RegExp(`${file.replace(/[./]/g, '\\$&')}\\?v=([0-9a-f]+)`)) || [])[1];
      if (!tag) continue;
      const body = Buffer.from(await (await fetch(`${BASE}/${file}`, { headers: { 'User-Agent': UA } })).arrayBuffer());
      const md5 = crypto.createHash('md5').update(body).digest('hex').slice(0, 8);
      if (md5 !== tag) stale.push(`${file.split('/').pop()} (tag ${tag}, file ${md5})`);
    }
    if (stale.length) return { status: 'warn', detail: `stale tag, phones may cache old copies: ${stale.join('; ')}` };
    return 'up to date';
  });
  const modes = await page.$$eval('[data-mode]', (els) => els.map((e) => ({ id: e.dataset.mode, label: e.querySelector('span')?.textContent.trim() || e.dataset.mode })));
  for (const m of modes) {
    await check(S, `"${m.label}" builds a full beatdown`, page, async () => {
      await page.click(`[data-mode="${m.id}"]`);
      await page.click('#go');
      await page.waitForSelector('#out #again', { timeout: 15000 });
      const len = (await page.textContent('#out')).length;
      if (len < 200) throw new Error('workout came out nearly empty');
      return 'workout shown';
    });
  }
}

async function checkTimebomb(page) {
  const S = 'timebomb';
  await check(S, 'Light the fuse: bomb starts with a PAX exercise', page, async () => {
    await page.click('#light');
    await page.waitForSelector('#screen-live:not([hidden])', { timeout: 5000 });
    const ex = await page.waitForFunction(() => document.getElementById('fuse-ex').textContent.trim(), null, { timeout: 8000 })
      .then((h) => h.jsonValue()).catch(() => '');
    if (!ex) return { status: 'warn', detail: 'bomb lit, but no fuse exercise (PAX Library glossary did not load)' };
    return short(ex, 40);
  });
  await check(S, 'Pause and defuse work', page, async () => {
    await page.click('#pause');
    await page.waitForSelector('#screen-paused:not([hidden])', { timeout: 5000 });
    await page.click('#defuse2');
    await page.waitForSelector('#screen-ready:not([hidden])', { timeout: 5000 });
    return 'ok';
  });
}

async function checkCasino(page) {
  const S = 'casino';
  await check(S, 'Lobby tables render', page, async () => {
    const n = await page.locator('#lobby-tables > *').count();
    if (!n) throw new Error('lobby is empty');
    return `${n} table(s)`;
  });
  await check(S, 'Burpee Poker: set the table, draw a card, finish the card', page, async () => {
    await page.evaluate(() => { location.hash = '#burpee-poker'; });
    await page.waitForSelector('#bp-settings:not([hidden])', { timeout: 8000 });
    await page.click('#bp-keep-defaults');
    await page.waitForFunction(() => document.querySelectorAll('#bp-fan > *').length > 0, null, { timeout: 8000 });
    const before = await page.locator('#bp-fan > *').count();
    await page.focus('#bp-fan');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#bp-screen-reveal:not([hidden])', { timeout: 8000 });
    const task = short(await page.textContent('#bp-task-main'), 40);
    if (!task) throw new Error('card flipped but no exercise was shown');
    await page.click('#bp-done');
    await page.waitForSelector('#bp-screen-deck:not([hidden])', { timeout: 8000 });
    const after = await page.locator('#bp-fan > *').count();
    if (after !== before - 1) throw new Error(`deck went from ${before} to ${after} cards`);
    return `drew "${task}"`;
  });
  await check(S, 'Guts: set the table, bet, call it, finish the hand', page, async () => {
    await page.evaluate(() => { location.hash = '#guts'; });
    await page.waitForSelector('#gt-settings:not([hidden])', { timeout: 8000 });
    await page.click('#gt-defaults');
    await page.click('#gt-deal');
    await page.waitForSelector('#gt-screen-bet:not([hidden])', { timeout: 8000 });
    await page.click('#gt-plus');
    const bet = Number(await page.textContent('#gt-bet'));
    if (bet !== 11) throw new Error(`bet shows ${bet}, expected 11`);
    await page.waitForTimeout(500);   // the table ignores taps right after a deal
    await page.click('#gt-inside');
    await page.waitForSelector('#gt-screen-result:not([hidden])', { timeout: 8000 });
    const task = short(await page.textContent('#gt-task'), 40);
    if (!/^(11|22) \S/.test(task)) throw new Error(`unexpected result "${task}"`);
    await page.waitForTimeout(800);
    await page.click('#gt-done');
    await page.waitForSelector('#gt-screen-deal:not([hidden])', { timeout: 8000 });
    return `bet ${bet}, result "${task}"`;
  });
  await check(S, 'Craps: set the table, roll, get a result', page, async () => {
    await page.evaluate(() => { location.hash = '#craps'; });
    await page.waitForSelector('#cr-settings:not([hidden])', { timeout: 8000 });
    await page.click('#cr-defaults');
    await page.click('#cr-roll');
    await page.waitForSelector('#cr-screen-pay:not([hidden])', { timeout: 8000 });
    const task = short(await page.textContent('#cr-task'), 40);
    if (!/^\d+ \S/.test(task)) throw new Error(`unexpected result "${task}"`);
    await page.waitForTimeout(500);   // the table ignores taps right after a roll
    await page.click('#cr-done');
    await page.waitForSelector('#cr-screen-ready:not([hidden])', { timeout: 8000 });
    return `rolled "${task}"`;
  });
  const missingArt = (await mapLimit(CASINO_ART, 6, async (f) => (await fileExists(`${BASE}/${f}`)) ? null : f.split('/').pop())).filter(Boolean);
  add(S, 'Casino art (J/Q/K × 4 suits, Joker, Whammy, Craps shooter)', missingArt.length ? 'fail' : 'pass',
    missingArt.length ? `missing: ${list(missingArt)}` : `${CASINO_ART.length}/${CASINO_ART.length}`);
  const missingClips = (await mapLimit(CASINO_CLIPS, 6, async (f) => (await fileExists(`${BASE}/${f}`)) ? null : f.split('/').pop())).filter(Boolean);
  add(S, 'Voice clips (cards, whammy, joker 1–6)', missingClips.length ? 'fail' : 'pass',
    missingClips.length ? `missing: ${list(missingClips)}` : `${CASINO_CLIPS.length}/${CASINO_CLIPS.length}`);
}

async function checkPorky(page) {
  await check('porky', 'Poke button works: finger goes in and the counter goes up', page, async () => {
    const tip = () => +document.getElementById('hand').getAttribute('transform').match(/-?[\d.]+/)[0];
    const before = await page.evaluate(tip);
    await page.click('#poke');
    await page.waitForFunction((x) => +document.getElementById('hand').getAttribute('transform').match(/-?[\d.]+/)[0] < x - 80, before, { timeout: 5000 })
      .catch(() => { throw new Error('button pressed, but the finger did not move'); });
    const count = await page.locator('#count').textContent();
    if (count !== '1 poke') throw new Error(`counter says "${count}"`);
    return count;
  });
}

async function checkYeti(page) {
  await check('yeti', 'Hero art and images load', page, async () => {
    const { total, ok } = await imageStats(page, 'body');
    if (ok < total) throw new Error(`${total - ok} image(s) broken: ${list(await brokenImages(page))}`);
    return `${ok}/${total} images`;
  });
}

const FEATURE_CHECKS = {
  home: checkHome, newhere: checkNewHere, events: checkEvents, downrange: checkDownRange, botd: checkBotd, gallery: checkGallery, library: checkLibrary, spotlight: checkSpotlight,
  generator: checkGenerator, timebomb: checkTimebomb, casino: checkCasino, porky: checkPorky, yeti: checkYeti,
};

/* ---------------- site-wide checks ---------------- */

function certDaysLeft(host) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect(443, host, { servername: host, timeout: 15000 }, () => {
      const cert = sock.getPeerCertificate();
      sock.end();
      resolve(Math.floor((new Date(cert.valid_to) - Date.now()) / 86400000));
    });
    sock.on('error', reject);
    sock.on('timeout', () => { sock.destroy(); reject(new Error('timed out')); });
  });
}

// Every quoted relative file path in a page's HTML (outside comments) that points into one
// of the site's asset folders, or is a top-level icon: images, videos, audio, data, scripts.
const ASSET_RE = /["'(]((?:\.\/)?(?:(?:images|videos|audio|data|js|css|assets|yeti)\/[^"'()\s<>{}$`]+\.(?:jpe?g|png|webp|svg|gif|mp4|webm|m4a|mp3|wav|md|js|css|ico|json)|[\w-]+\.(?:png|ico|svg)))(\?[^"')\s]*)?["')]/gi;

async function assetFiles(pageUrl) {
  const html = (await (await fetch(pageUrl, { headers: { 'User-Agent': UA } })).text()).replace(/<!--[\s\S]*?-->/g, '');
  const urls = new Set();
  for (const m of html.matchAll(ASSET_RE)) {
    try { urls.add(new URL(m[1] + (m[2] || ''), pageUrl).href); } catch { /* not a path */ }
  }
  return [...urls];
}

async function phoneLayout(browser) {
  const problems = [];
  for (const p of PAGES) {
    let o;
    try {
      o = await open(browser, p.url, { width: 390, height: 844 });
      const wide = await o.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 2) problems.push(`${p.name}: scrolls sideways ${wide}px`);
      if (await o.page.$('#menu-toggle')) {
        await o.page.click('#menu-toggle');
        const shown = await o.page.waitForSelector('#mobile-menu:not(.hidden) a', { timeout: 3000 }).then(() => true).catch(() => false);
        if (!shown) problems.push(`${p.name}: menu button does nothing`);
      }
    } catch (e) {
      problems.push(`${p.name}: ${short(e.message, 60)}`);
    } finally {
      await o?.ctx.close();
    }
  }
  add('site', 'Phone size: menu opens, no sideways scrolling', problems.length ? 'fail' : 'pass',
    problems.length ? list(problems, 3) : `${PAGES.length}/${PAGES.length} pages`);
}

/* ---------------- main ---------------- */

async function main() {
  const started = Date.now();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await launch();
  const pageLoads = [];
  const jsErrors = [];
  const badFiles = [];
  const links = new Map(); // href -> { text, app, section }
  let homeExtras = null;

  for (const p of PAGES) {
    let o;
    try {
      let retried = '';
      try {
        o = await open(browser, p.url);
      } catch (e) {
        // One retry, so a single dropped connection doesn't turn the report red.
        retried = short(e.message.split('\n')[0], 60);
        await o?.ctx.close();
        o = await open(browser, p.url);
      }
      pageLoads.push({ ...p, status: o.status, ms: o.loadMs, retried });
      if (o.status !== 200) throw new Error(`HTTP ${o.status}`);
      await scrollThrough(o.page);
      if (p.section === 'home') {
        homeExtras = await o.page.evaluate(async () => {
          await document.fonts.ready;
          return {
            styles: getComputedStyle(document.body).margin === '0px' && getComputedStyle(document.querySelector('.max-w-6xl')).maxWidth === '1152px',
            fonts: ['Oswald', 'Inter'].every((f) => [...document.fonts].some((ff) => ff.family.replace(/["']/g, '') === f && ff.status === 'loaded')),
            analytics: typeof window.gtag === 'function' && !!window.google_tag_manager,
            nav: [...document.querySelectorAll('header a[href]')].map((a) => a.href.split('#')[0]),
          };
        });
      }
      for (const l of await outsideLinks(o.page)) {
        // An app card links its icon, title and how-to page; check the app's home page once.
        if (l.app) { l.href = new URL(l.href).origin + '/'; l.text = l.appName || l.text; }
        const prev = links.get(l.href);
        if (!prev || (l.app && !prev.text)) links.set(l.href, { ...l, section: p.section });
      }
      await FEATURE_CHECKS[p.section](o.page);
      jsErrors.push(...[...new Set(o.errors)].map((e) => `${p.name}: ${e}`));
      badFiles.push(...[...new Set(o.badFiles)].map((f) => `${p.name}: ${f}`));
    } catch (e) {
      if (!pageLoads.find((x) => x.url === p.url)) pageLoads.push({ ...p, status: 0, ms: 0 });
      add(p.section, 'Page opens', 'fail', short(e.message, 120));
      if (o) await shot(o.page, `${p.section}-page`);
    } finally {
      await o?.ctx.close();
    }
  }

  // --- site-wide ---
  const down = pageLoads.filter((p) => p.status !== 200);
  add('site', `All ${PAGES.length - 1} pages + Yeti open`, down.length ? 'fail' : 'pass',
    down.length ? `down: ${down.map((p) => `${p.name} (${p.status || 'no answer'})`).join(', ')}` : `${pageLoads.length}/${pageLoads.length}`);
  const slow = pageLoads.filter((p) => p.ms > SLOW_PAGE_MS || p.retried);
  const home = pageLoads.find((p) => p.section === 'home');
  add('site', 'Pages load quickly', slow.length ? 'warn' : 'pass',
    slow.length ? `slow: ${slow.map((p) => (p.retried ? `${p.name} opened on the 2nd try` : `${p.name} ${secs(p.ms)}`)).join(', ')}` : `home ${secs(home?.ms || 0)}, slowest ${secs(Math.max(...pageLoads.map((p) => p.ms)))}`);
  add('site', 'No JavaScript errors on any page', jsErrors.length ? 'fail' : 'pass',
    jsErrors.length ? list(jsErrors, 3) : '0 errors');

  await check('site', 'Every image, video, audio and data file referenced exists', null, async () => {
    const urls = [...new Set((await Promise.all(PAGES.map((p) => assetFiles(p.url)))).flat())];
    const missing = (await mapLimit(urls, 8, async (u) => (await fileExists(u)) ? null : decodeURI(new URL(u).pathname))).filter(Boolean);
    const all = [...new Set([...missing, ...badFiles.map((f) => f.replace(/^[^:]+: /, ''))])];
    if (all.length) throw new Error(`${all.length} missing: ${list(all)}`);
    return `${urls.length} files`;
  });

  await check('site', 'Nav menu links all open', null, async () => {
    const internal = [...new Set((homeExtras?.nav || []).filter((h) => h.startsWith(BASE) || h.startsWith(YETI)))];
    if (!internal.length) throw new Error('could not read the nav menu');
    const bad = (await mapLimit(internal, 4, ownOk)).filter(Boolean);
    if (bad.length) throw new Error(`broken: ${list(bad)}`);
    return `${internal.length}/${internal.length}`;
  });

  await check('site', 'Every sitemap.xml page is live', null, async () => {
    const xml = await (await fetch(`${BASE}/sitemap.xml`, { headers: { 'User-Agent': UA } })).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    if (!locs.length) throw new Error('sitemap.xml is empty or missing');
    const bad = (await mapLimit(locs, 4, ownOk)).filter(Boolean);
    if (bad.length) throw new Error(`broken: ${list(bad)}`);
    return `${locs.length}/${locs.length}`;
  });

  if (homeExtras) {
    add('site', 'Page styles load', homeExtras.styles ? 'pass' : 'fail', homeExtras.styles ? 'ok' : 'Tailwind styles are missing from the page: pages are unstyled');
    add('site', 'Google Fonts and Analytics load', homeExtras.fonts && homeExtras.analytics ? 'pass' : 'warn',
      [homeExtras.fonts ? '' : 'fonts missing', homeExtras.analytics ? '' : 'analytics not loading'].filter(Boolean).join(', ') || 'ok');
  }

  await check('site', 'SSL certificate valid', null, async () => {
    const days = await certDaysLeft(new URL(BASE).hostname);
    if (days < 3) throw new Error(`expires in ${days} days`);
    if (days < 14) return { status: 'warn', detail: `${days} days left; GitHub normally renews it automatically` };
    return `${days} days left, auto-renews`;
  });

  await phoneLayout(browser);
  await browser.close();

  // --- outside links ---
  const skip = (h) => h.startsWith(BASE) || h.startsWith(YETI) || /google\.com\/maps|openstreetmap\.org\/copyright/.test(h);
  const outside = [...links.entries()].filter(([h]) => !skip(h)).map(([href, l]) => ({ href, ...l }));
  const checked = await mapLimit(outside, 6, async (l) => ({ ...l, ...(await timedFetch(l.href)) }));
  // Some sites (Facebook etc.) refuse robots with 4xx; anything but 404/410/5xx/no answer counts as reachable.
  const reachable = (c) => c.status && (c.status < 400 || ![404, 410].includes(c.status) && c.status < 500);
  const bySection = new Map();
  for (const c of checked) {
    const host = new URL(c.href).hostname.replace(/^www\./, '');
    if (c.app) {
      const name = `${c.text || host} (${host})`;
      if (!reachable(c)) add(c.section, name, 'warn', `unreachable: ${c.error || `HTTP ${c.status}`}`, { escalate: true, key: `link:${c.href}` });
      else if (c.ms > SLOW_LINK_MS) add(c.section, name, 'warn', `${secs(c.ms)} slow (limit ${secs(SLOW_LINK_MS)}); free hosting that sleeps when idle is the usual cause`);
      else add(c.section, name, 'pass', secs(c.ms));
    } else {
      if (!bySection.has(c.section)) bySection.set(c.section, []);
      bySection.get(c.section).push(c);
      if (!reachable(c)) add(c.section, `Outside link: ${c.text || host}`, 'warn', `${host} unreachable: ${c.error || `HTTP ${c.status}`}`, { escalate: true, key: `link:${c.href}` });
    }
  }
  for (const [section, cs] of bySection) {
    const ok = cs.filter(reachable).length;
    add(section, 'Outside links reachable', ok === cs.length ? 'pass' : 'warn', `${ok}/${cs.length}`);
  }

  // --- history, escalation, trend ---
  let history = { runs: [] };
  try { history = JSON.parse(fs.readFileSync(HISTORY, 'utf8')); } catch { /* first run */ }
  for (const r of results) {
    if (r.status !== 'warn' || !r.escalate) continue;
    let streak = 1;
    for (let i = history.runs.length - 1; i >= 0 && history.runs[i].problems?.[r.key]; i--) streak++;
    if (streak >= ESCALATE_DAYS) { r.status = 'fail'; r.detail += ` (${streak} days in a row)`; }
    else if (streak > 1) r.detail += ` (day ${streak})`;
  }

  const counts = { pass: 0, warn: 0, fail: 0 };
  results.forEach((r) => counts[r.status]++);
  const overall = counts.fail ? 'fail' : counts.warn ? 'warn' : 'pass';
  const now = new Date();
  history.runs.push({
    date: now.toISOString(), overall,
    problems: Object.fromEntries(results.filter((r) => r.status !== 'pass').map((r) => [r.key, r.status])),
  });
  history.runs = history.runs.slice(-30);
  fs.writeFileSync(HISTORY, JSON.stringify(history, null, 2));

  const report = buildReport({ counts, overall, now, ms: Date.now() - started, home, history });
  fs.writeFileSync(path.join(OUT, 'report.html'), report.html);
  fs.writeFileSync(path.join(OUT, 'subject.txt'), report.subject);
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  console.log(report.subject);
  for (const r of results.filter((x) => x.status !== 'pass')) console.log(`  ${r.status.toUpperCase()}  ${r.section} › ${r.name}: ${r.detail}`);

  if (SEND) await sendEmail(report);
  else console.log(`Not sent (--no-send). Report: ${path.join(OUT, 'report.html')}`);
}

/* ---------------- email ---------------- */

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DOT = { pass: '🟢', warn: '🟡', fail: '🔴' };
const COLOR = { pass: '#5b6675', warn: '#c58a00', fail: '#c5221f' };

function buildReport({ counts, overall, now, ms, home, history }) {
  const total = counts.pass + counts.warn + counts.fail;
  const date = now.toLocaleDateString('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric' });
  const when = now.toLocaleString('en-US', { timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const label = { pass: 'ALL GOOD', warn: 'DEGRADED', fail: 'DOWN' }[overall];
  const failSections = [...new Set(results.filter((r) => r.status === 'fail').map((r) => SECTIONS.find((s) => s[0] === r.section)[1].replace(/^\S+\s/, '').replace(/ \(.*\)$/, '')))];
  const subject = `${DOT[overall]} Monarch Site Health: ${label} · ${counts.pass}/${total} passing`
    + (counts.warn ? ` · ${counts.warn} warning${counts.warn > 1 ? 's' : ''}` : '')
    + (counts.fail ? ` · ${counts.fail} failing (${failSections.join(', ')})` : '')
    + ` · ${date}`;
  const blurb = {
    pass: 'Every page is up and every feature works.',
    warn: 'The site is up and your own pages work. Something outside the site, or a speed limit, needs a look.',
    fail: 'Something on the site is broken. See "Needs attention" below.',
  }[overall];

  const attention = results.filter((r) => r.status !== 'pass').sort((a, b) => (a.status === 'fail' ? -1 : 1) - (b.status === 'fail' ? -1 : 1));
  const sectionName = (id) => SECTIONS.find((s) => s[0] === id)[1].replace(/^\S+\s/, '').replace(/ \(.*\)$/, '');
  const repo = process.env.GITHUB_REPOSITORY;
  const server = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const runUrl = repo && process.env.GITHUB_RUN_ID ? `${server}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` : '';
  const runNowUrl = repo ? `${server}/${repo}/actions/workflows/healthcheck.yml` : '';
  const trend = history.runs.slice(-7).map((r) => DOT[r.overall]).join(' ');

  const td = 'padding:3px 0;vertical-align:top;';
  const sectionsHtml = SECTIONS.map(([id, title]) => {
    const rows = results.filter((r) => r.section === id);
    if (!rows.length) return '';
    return `<h3 style="font-size:15px;margin:18px 0 6px;border-bottom:2px solid #0d1b2a;padding-bottom:4px;">${esc(title)}</h3>
  <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border-collapse:collapse;">
${rows.map((r) => `    <tr><td style="${td}">${DOT[r.status]} ${esc(r.name)}</td><td style="${td}text-align:right;padding-left:12px;color:${COLOR[r.status]};${r.status === 'pass' ? '' : 'font-weight:bold;'}">${esc(r.detail)}</td></tr>`).join('\n')}
  </table>`;
  }).join('\n');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#e9edf2;font-family:Segoe UI,Arial,sans-serif;color:#1b2430;">
<div style="max-width:680px;margin:0 auto;background:#fff;">
  <div style="background:#0d1b2a;color:#fff;padding:22px 24px;">
    <div style="font-size:12px;letter-spacing:2px;color:#8fb3d9;">F3 MONARCH · DAILY HEALTH CHECK</div>
    <div style="font-size:26px;font-weight:700;margin-top:4px;">${DOT[overall]} ${esc(label.charAt(0) + label.slice(1).toLowerCase())}</div>
    <div style="font-size:14px;color:#c9d6e3;margin-top:4px;">${esc(blurb)}</div>
    <div style="font-size:12px;color:#8fb3d9;margin-top:10px;">Run ${esc(when)} CT · ${total} checks in ${Math.round(ms / 1000)}s${runUrl ? ' · from GitHub Actions' : ''}</div>
  </div>
  <table width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #e3e8ee;text-align:center;">
    <tr>
      <td style="padding:14px;"><div style="font-size:24px;font-weight:700;color:#1e8e3e;">${counts.pass}</div><div style="font-size:12px;color:#5b6675;">Passing</div></td>
      <td style="padding:14px;"><div style="font-size:24px;font-weight:700;color:#c58a00;">${counts.warn}</div><div style="font-size:12px;color:#5b6675;">Warning${counts.warn === 1 ? '' : 's'}</div></td>
      <td style="padding:14px;"><div style="font-size:24px;font-weight:700;color:#c5221f;">${counts.fail}</div><div style="font-size:12px;color:#5b6675;">Failing</div></td>
      <td style="padding:14px;"><div style="font-size:24px;font-weight:700;">${home ? secs(home.ms) : '–'}</div><div style="font-size:12px;color:#5b6675;">Home page load</div></td>
    </tr>
  </table>
${attention.length ? `  <div style="margin:18px 24px;padding:12px 14px;background:${overall === 'fail' ? '#fdecea' : '#fff8e1'};border-left:4px solid ${COLOR[overall]};border-radius:4px;font-size:14px;line-height:1.5;">
    <b>Needs attention</b><br>
${attention.map((r) => `    ${DOT[r.status]} <b>${esc(sectionName(r.section))} › ${esc(r.name)}</b>: ${esc(r.detail)}`).join('<br>\n')}
  </div>` : ''}
  <div style="padding:0 24px 8px;font-size:14px;">
${sectionsHtml}
  </div>
  <div style="margin:18px 24px 0;padding:12px 0 22px;border-top:1px solid #e3e8ee;font-size:12px;color:#5b6675;line-height:1.6;">
    <b>Last ${history.runs.slice(-7).length} runs:</b> ${trend}<br>
    🟡 = slow, or an outside site is down (it turns 🔴 after ${ESCALATE_DAYS} days in a row). 🔴 = something on your own site is broken.<br>
    These checks ran in headless Chrome at desktop and phone size. Not tested: whether sound actually plays (the check confirms the audio files exist).<br>
    ${runUrl ? `<a href="${runUrl}" style="color:#1a5fb4;">Full run log &amp; screenshots</a> · ` : ''}${runNowUrl ? `<a href="${runNowUrl}" style="color:#1a5fb4;">Run checks now</a>` : ''}
  </div>
</div>
</body></html>`;
  return { subject, html };
}

async function sendEmail({ subject, html }) {
  const url = process.env.RELAY_URL;
  const token = process.env.RELAY_TOKEN;
  if (!url || !token) throw new Error('RELAY_URL and RELAY_TOKEN must be set to send the email (or pass --no-send).');
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, subject, html }),
    redirect: 'follow',
  });
  const text = await res.text();
  let reply = {};
  try { reply = JSON.parse(text); } catch { /* HTML error page */ }
  if (!reply.ok) throw new Error(`Relay did not send the email: ${reply.error || short(text, 200)}`);
  console.log('Email sent.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
