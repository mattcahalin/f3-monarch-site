// Saves a small Yeti Challenge leaderboard snapshot for the home page:
//   node tools/yeti/fetch-standings.mjs   (or: npm run yeti)
// The Yeti site's feed is about 1 MB and browsers can't read it from our site, so the deploy
// workflow runs this before each build and on a schedule. The output is not committed.
// If the Yeti site is down, the copy already on our live site is reused. It never fails the build:
// with no data at all, the home page leaves the leaderboard out.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FEED = 'https://yeti.f3-monarchstl.com/api/portal';
const LIVE = 'https://f3-monarchstl.com/data/yeti-standings.json';
const OUT = fileURLToPath(new URL('../../sites/monarch/public/data/yeti-standings.json', import.meta.url));
const HOME = 'monarch', TOP = 5, MAX = 10;

const getJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
};

export function summarize(d) {
  const regions = d.regions.filter((r) => r.dashboardVisible);
  const shown = new Set(regions.map((r) => r.id));
  const men = d.pax.filter((p) => shown.has(p.regionId)).map((p) => {
    const pick = (a) => p.results.find((r) => r.achievement === a && r.regionId === p.regionId) || {};
    const yeti = pick('yeti'), beast = pick('beast'), f = p.facts[p.regionId] || {};
    // Yeti comes first, then Beast Mode carries on from there
    const stage = beast.earned ? 'done' : yeti.earned ? 'beast' : 'yeti';
    const pct = stage === 'done' ? 100 : Math.round((stage === 'beast' ? beast.progress : yeti.progress) || 0);
    return { name: p.name, region: p.regionId, stage, pct, posts: f.posts || 0, aos: f.uniqueAos || 0, score: { yeti: 0, beast: 1000, done: 2000 }[stage] + pct };
  }).sort((a, b) => b.score - a.score || b.posts - a.posts || a.name.localeCompare(b.name));

  // Top 5 plus anyone tied with fifth place (10 at most). Ties share a rank.
  const top = (list) => {
    const cut = list[Math.min(TOP, list.length) - 1]?.score;
    return list.filter((m) => m.score >= cut && m.posts > 0).slice(0, MAX)
      .map(({ score, ...m }) => ({ rank: list.findIndex((x) => x.score === score) + 1, ...m }));
  };
  const out = {
    updated: d.dataUpdatedAt, season: { start: d.season.startDate, end: d.season.endDate },
    regions: regions.map((r) => {
      const mine = men.filter((m) => m.region === r.id), posts = mine.reduce((n, m) => n + m.posts, 0);
      return { id: r.id, name: r.name, pax: mine.length, posts, perMan: mine.length ? +(posts / mine.length).toFixed(1) : 0 };
    }).sort((a, b) => b.posts / (b.pax || 1) - a.posts / (a.pax || 1)),
    home: top(men.filter((m) => m.region === HOME)), all: top(men),
  };
  if (!out.home.length || !out.all.length || !out.updated) throw new Error('the feed had no standings in it');
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let data = null;
  try { data = summarize(await getJson(FEED)); console.log(`Yeti standings updated (${data.updated})`); }
  catch (e) {
    console.log(`::warning::Yeti feed problem: ${e.message}. Reusing the live copy.`);
    try { data = await getJson(LIVE); } catch (e2) { console.log(`::warning::No live copy either: ${e2.message}`); }
  }
  if (data) { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(data)); }
}
