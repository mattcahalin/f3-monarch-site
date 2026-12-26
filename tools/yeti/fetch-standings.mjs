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
const outFile = (region) => fileURLToPath(new URL(`../../sites/${region}/public/data/yeti-standings.json`, import.meta.url));
const SITES = ['monarch', 'spirit'];   // site folders, which are also the Yeti feed's region ids
const TOP = 5, MAX = 10;

const getJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
};

export function summarize(d, home) {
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
    home: top(men.filter((m) => m.region === home)), all: top(men),
  };
  if (!out.home.length || !out.all.length || !out.updated) throw new Error('the feed had no standings in it');
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const save = (region, data) => { fs.mkdirSync(path.dirname(outFile(region)), { recursive: true }); fs.writeFileSync(outFile(region), JSON.stringify(data)); };
  let feed = null;
  try { feed = await getJson(FEED); } catch (e) { console.log(`::warning::Yeti feed problem: ${e.message}`); }
  for (const region of SITES) {
    try { const data = summarize(feed, region); save(region, data); console.log(`Yeti standings for ${region} updated (${data.updated})`); }
    catch (e) {
      console.log(`::warning::No new Yeti standings for ${region}: ${e.message}`);
      if (region !== 'monarch') continue;   // only Monarch has a live copy to fall back on
      try { save(region, await getJson(LIVE)); console.log('Reusing the live copy.'); } catch (e2) { console.log(`::warning::No live copy either: ${e2.message}`); }
    }
  }
}
