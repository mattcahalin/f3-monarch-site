// Picks a year of beatdowns for the Beatdown of the Day page out of data/backblasts.md:
//   node tools/botd/build-pool.mjs --list     show what would be picked, write nothing
//   node tools/botd/build-pool.mjs --write    write shared/public/data/botd/*.json and shared/data/botd.json
// Run --write only to start a fresh year: it changes which beatdown belongs to which date,
// so links people shared would open a different one. To drop one beatdown, add its title to SKIP.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHARED = fileURLToPath(new URL('../../shared/', import.meta.url));
const SITE = fileURLToPath(new URL('../../sites/monarch/', import.meta.url));
const START = '2026-12-19', DAYS = 365, CHUNK = 30;
// Read by hand and left out: special gear, an AO or event in the write-up, no real Mary, or not right for a public page
const SKIP = new Set([
  "Balanthced",
  "Tracking the Polls",
  "Adapt",
  "Last Beatdown of the Year at #ao_the_way!!!",
  "Back in the Saddle",
  "Temperature Plunge",
  "FLIP THE SWITCH",
  "IPAX WEEK 0",
  "Slam Dump comes to the Trap",
  "The Blockbuster",
  "Quitting is for Quitters",
  "Deus Vult",
  "THUNDERSTRUCK & 4 Corners",
  "King of the Hill",
  "Selvidge Bootcamp- A horse with no name",
  "12 is a serious number",
  "Pump up the jam",
  "Get A Grip",
  "It’s all fun and games… til everyone misses",
  "Not IPAX, but we still had “fun”",
  "BBSU'S",
  "3-2-1-2-3 FORE",
  "Nicest Day",
  "Heavier than normal",
  "1 Year F3Versary",
  "Ballroom Dancing",
  "The Foundation",
  "Pick Your Poison",
  "Q from 24 hour beatdown!!!",
  "KRAKATOA",
  "Field Day: yard games",
  "Your own pace on the team's time",
  "\"Hunting\" Time with a Buddy",
  "The Pit Stop",
  "We have to walk before we run.",
  "1st Manniversary - Climbing the Corporate Ladder",
  "DRP at GWL (Great Wolf Lodge, Gurnee, IL)",
  "get s(h)illy",
  "Karaoke Dokie",
  "Back from vacation and time to get back to it!",
  "Let's Play Risk",
  "Daily Red Pill Even on Holidays",
  "FORGE - #ao_roux and #ao_gravel_pit",
  "Feeling emo, how bout you?",
  "Working 9 and 5",
  "Swim down to the trap",
  "It’s a Festivus Miracle!"
]);

// The generator script is a browser script, so load it by hand to reuse its parser and time estimates.
const mod = { exports: {} };
new Function('module', fs.readFileSync(path.join(SITE, 'public/js/beatdown-generator.js'), 'utf8'))(mod);
const { parse, usable, estimateMinutes } = mod.exports;

const NO = {
  gear: /barbell|\bBB\b|sand ?bag|kettle ?bell|\bKBs?\b|sled\b|\btires?\b|\brope|battle|\bbands?\b(?! ?itos)|dumb ?bell|slam ball|medicine|weight vest|vested|\bbar\b|pull[- ]?ups?|chin[- ]?ups?|\bruck|log\b|stairs|bleacher|pool\b|\bbus\b|frisbee|football|soccer|(?:medicine|slam|basket|kick) ?ball|\bcards?\b|deck\b|\bdice\b|\bdie\b|wheel(?! ?barrow)|jenga|speaker|playlist|\bsong|music|lyrics|spotify|trivia|\bapp\b|parachute|chalk|\bkeg|swing set|playground|picnic|\btables?\b|bench|pavilion|\bflight/i,
  story: /\b(?:ran out of|didn'?t|couldn'?t|wasn'?t|we (?:had|got|were)|got to|had to|ended|won\b|winner|winning|losing|losers?|everyone was|decided|someone|thanks|thank you|great job|good job|great work|nice work|congrats|welcome|respect|VQ|FNG|happy|birthday|b-?day|anniversary|years? old|because|since (?:it|we)|unfortunately|apparently|supposed|originally|planned|audible|skipped|called it|time was up|time expired|see (?:above|below|photo|pic)|photo|picture|image|video|http|www|\?\?|lol|haha)\b/i,
  dates: /christmas|x-?mas|santa|reindeer|rudolph|\belf\b|\belves\b|\bsnow|hanuk|new year|thanksgiv|turkey|gobble|pilgrim|halloween|spooky|pumpkin|trick or|valentine|cupid|easter|bunny day|st\.? pat|leprechaun|shamrock|cinco|memorial|veteran|independence|4th of|fourth of|july|patriot|9\/11|nine eleven|343|murph|mother'?s day|father'?s day|labor day|super bowl|march madness|olympic|election|tax day|groundhog|leap (?:day|year)|\b(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|april|june|august|september|october|november|december|convergence|iron ?pax|\bipc\b|csaup|funeral|passed away|cancer|in honor|tribute|hero wod|\br\.?i\.?p\b|\b20[12]\d\b|\b[4-7]:[0-5]\d\b/i,
  crude: /(?<!monkey )\bhump|\btaint(?! ?scrap)|\bpound(?:er|ing)|\bcrotch|\bnuts?\b|testic|scrot|penis|\bdicks?\b|\bcocks?\b|\bass(?:es)?\b|asshole|\bsh[i1*]t|\bcrap|\bdamn|\bhell\b|fuck|f\*|\bwtf|\bsuck|boob|breast|nipple|sexy|\bsex\b|stripper|hooker|whore|bitch|bastard|drunk|\bbeer|whisk[e]?y|booze|\bweed\b|\bpot\b|\bgay\b|retard|midget|spank|naked|\bnude|\bdirty|\bkill|\bmurder(?! ?bunn)|suicid|\bshoot|\bguns?\b|\bbomb|terror|hitler|nazi|slave|\bblood|torture|\bdeath|\bdead(?! ?(?:bug|lift|hang))|\bdies?\b|\bdying(?! cockroach)|\braped?\b|abuse|\bfart|\bpoop|\bpiss|\bpee\b|diarr|vomit|merlot|\bpuke|pickle p|\bdong|\bballs\b|\bbutts?\b(?! ?kick)|\bbooty|\bcrack\b|trump|biden|politic|covid|corona|pandemic|quarantine|jesus|satan|\bdevil|guantanamo|gitmo|crucif|\bprison\b|retard|cripple|disabled/i,
  odd: /@|<(?!-)|:[a-z_]+:|\$|[^\x00-\x7F–—‘’“”•°½¼×…→é]|\bhwy\b|highway|\bcvs\b|church|school\b|elementary|\b(?:stable|mousetrap|arkham|pickle jar|pathfinder|zombie ridge|iron ladle|babler|vlasis)\b|\bsee\b|\bQ (?:picked|chose|called|led|said|was|had)\b|partner choice|pax choice|random/i,
};
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const items = (s) => lines(s).flatMap((l) => l.split(/\s*[,;]\s*/)).filter((x) => /[a-z]/i.test(x));
// Drop Slack formatting marks and closing roll-call lines such as "COR, NOR:" or "Recover-Recover"
const rollCall = (l) => /\b(?:cor|nor|recover|name ?o ?rama)\b/i.test(l) && !l.replace(/\b(?:cor|nor|recover|yes|check|coming|(?:name|count) ?o ?rama|and)\b/gi, '').match(/[a-z]/i);
const tidy = (s) => s.replace(/\r/g, '').replace(/\*\*|__|`|~(?=[A-Za-z])|(?<=[A-Za-z)])~/g, '').replace(/(^|\s)_+(?=\S)/gm, '$1').replace(/(?<=\S)_+(?=\s|$)/gm, '')
  .replace(/^#+\s*/gm, '').replace(/[ \t]+/g, ' ').replace(/\\([^\w\s])/g, '$1').split('\n').filter((l) => !rollCall(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();

function reject(e) {
  const all = [e.title, e.warmup, e.thang, e.mary].join('\n');
  for (const [why, re] of Object.entries(NO)) if (re.test(all)) return why;
  if (/^(?:backblast|beatdown|bb|bd)\b/i.test(e.title) || e.title.length < 5 || e.title.length > 48 || !/[a-z]{3}/i.test(e.title) || SKIP.has(e.title)) return 'title';
  if (!e.q || e.q.length > 40) return 'q';
  if (!usable(e.warmup) || !usable(e.mary)) return 'missing part';
  if (items(e.warmup).length < 3 || lines(e.warmup).length > 12 || items(e.mary).length < 2 || lines(e.mary).length > 12) return 'shape';
  if (items(e.thang).length < 4 || lines(e.thang).length < 3 || lines(e.thang).length > 30 || (e.thang.match(/\d+/g) || []).length < 4 || e.thang.length < 110) return 'shape';
  if ([e.warmup, e.thang, e.mary].some((s) => lines(s).some((l) => l.length > 260))) return 'long lines';
  return null;
}

const entries = parse(fs.readFileSync(path.join(SITE, 'public/data/backblasts.md'), 'utf8'));
const why = {}, seen = new Set(), pool = [];
for (const raw of entries) {
  const e = { ...raw, title: tidy(raw.title), warmup: tidy(raw.warmup), thang: tidy(raw.thang), mary: tidy(raw.mary) };
  let r = reject(e);
  const min = r ? 0 : ['warmup', 'thang', 'mary'].reduce((t, k) => t + estimateMinutes(e[k], k), 0);
  if (!r && (min < 25 || min > 50)) r = 'length';
  const key = e.title.toLowerCase().replace(/[^a-z0-9]/g, ''), key2 = e.thang.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
  if (!r && (seen.has(key) || seen.has(key2))) r = 'repeat';
  if (r) { why[r] = (why[r] || 0) + 1; continue; }
  seen.add(key); seen.add(key2);
  pool.push({ title: e.title, q: e.q, min, warmup: e.warmup, thang: e.thang, mary: e.mary });
}
// Fixed shuffle, so the same library always gives the same year
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
pool.sort((a, b) => hash(a.title + a.q) - hash(b.title + b.q));
const year = pool.slice(0, DAYS);
console.log(`${entries.length} beatdowns, ${pool.length} qualify, using ${year.length}. Left out:`, JSON.stringify(why));

if (process.argv.includes('--list')) year.forEach((e, i) => console.log(`${i} ${e.title} | ${e.q} | ${e.min}`));
if (process.argv.includes('--write')) {
  const dir = path.join(SHARED, 'public/data/botd');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i * CHUNK < year.length; i++) fs.writeFileSync(path.join(dir, `${i}.json`), JSON.stringify(year.slice(i * CHUNK, (i + 1) * CHUNK)));
  fs.writeFileSync(path.join(SHARED, 'data/botd.json'), JSON.stringify({ start: START, count: year.length, chunk: CHUNK }) + '\n');
}
export { year };
