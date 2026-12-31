// Monarch events: the one place to add, change or remove an event.
// The Events page, the home page "Coming up" list and the calendar files are all built from it.
// Sources: the 1st F Notes canvas in Slack and the announcements in backblasts.
//
// EVENTS, one entry each:
//   id      short and unique, never changed once published (it names the calendar file)
//   title, emoji, kind (a key of KINDS), blurb (one or two sentences, public wording)
//   date    'YYYY-MM-DD'.  end: last day, for challenges that run over many days
//   start   'HH:MM' 24-hour St. Louis time, finish likewise. Leave out if the time isn't set yet.
//   place, address (address is used for directions). link: { label, href } optional
// Past events hide themselves, so clean them out whenever you like.
// SOON: announced, but with no firm date yet. Move to EVENTS when the date is set, or delete.
import { eventFile, TZ } from './calendar.mjs';

const SITE = 'https://f3-monarchstl.com';

export const KINDS = {
  workout: 'Workout', challenge: 'Challenge', social: 'Social', faith: 'Faith',
};

export const EVENTS = [
  { id: 'yeti-2027', title: 'Yeti Challenge', emoji: '❄️', kind: 'challenge', date: '2026-12-21', end: '2027-03-21',
    blurb: 'Post all winter, earn the patch, then go for Beast Mode.', link: { label: 'Rules and standings', href: 'https://yeti.f3-monarchstl.com/' } },
  { id: 'stableman-season-2', title: 'Stableman Season 2', emoji: '🐴', kind: 'challenge', date: '2026-11-16', end: '2027-03-20', dates: 'All winter',
    blurb: 'An online game that rewards real workouts. Finish challenges to collect Stablecoins.', link: { label: 'Play Stableman', href: 'https://stableman.gloomcompute.org/' } },
  { id: 'maba-2027', title: 'MABA: Make America Burpee Again', emoji: '🔥', kind: 'challenge', date: '2027-01-01', end: '2027-01-31',
    blurb: '3,100 burpees in January. Do 100 a day, or bank extra and take days off. Registration is open.', link: { label: 'Register for MABA', href: 'https://f3maba.com/' } },

  { id: 'streaker-2026-12-28', title: 'Visit County Line: The Streaker', emoji: '🤝', kind: 'workout', date: '2026-12-28', start: '05:30', finish: '06:15',
    place: 'Eureka Elementary, Eureka', address: '5350 Rockwood Arbor Dr, Eureka, MO', blurb: 'County Line is trying to get at least five regions at one workout. Help represent Monarch.' },
  { id: 'forge-2026-12-29', title: "The Forge and Jungle Boi's first Q", emoji: '🔨', kind: 'workout', date: '2026-12-29', start: '05:00',
    place: 'Diamondback, Chesterfield (Spirit region)', address: '1859 Schoettler Rd, Chesterfield, MO', blurb: 'The monthly Forge workout lands on the same morning Jungle Boi leads for the first time. Come support him.' },
  { id: 'black-diamond-2026-12-29', title: 'Black Diamond with 5 on 2', emoji: '◆', kind: 'workout', date: '2026-12-29', start: '05:00',
    place: 'Black Diamond, Eureka (County Line region)', address: '401 Forby Rd, Eureka, MO', blurb: '5 on 2 visits County Line to lead a hard one.' },
  { id: 'balls-of-steel-2026-12-31', title: 'Balls of Steel 11', emoji: '💪', kind: 'workout', date: '2026-12-31', start: '04:30',
    place: 'The Paddock (Corridor region)', address: '13525 Clayton Rd, St. Louis, MO', blurb: 'An early, extra-tough workout to close out the year.' },
  { id: 'thirsty-2027-01-02', title: 'Beatdown for the Thirsty', emoji: '💧', kind: 'workout', date: '2027-01-02', start: '05:15',
    place: 'Game Day, Eureka Soccer Park (County Line region)', address: '102 Williams Rd, Eureka, MO 63025', blurb: 'The 7th annual workout to help bring safe water to 6,000 people in Homa Bay County, Kenya. Free to attend, with free breakfast after.' },
  { id: 'rotating-2027-01-02', title: 'Saturday Rotating: Pickle Jar', emoji: '🥒', kind: 'workout', date: '2027-01-02', start: '05:30',
    place: 'Pickle Jar, Vlasis Park, Ballwin', address: '38.5957,-90.5403', blurb: "The Saturday workout that moves to a different Monarch AO each week. This one is also Porky's 1-year anniversary." },
  { id: 'the-way-flag-2027-01-11', title: 'Flag handoff at The Way', emoji: '🚩', kind: 'workout', date: '2027-01-11', start: '05:30', finish: '06:15',
    place: 'The Way, Crestview Middle School, Ballwin', address: '38.6063,-90.5931', blurb: 'The site Q passes the flag to the next man.' },
  { id: 'forge-2027-01-25', title: 'The Forge: Mousetrap', emoji: '🔨', kind: 'workout', date: '2027-01-25',
    place: 'Mousetrap, Wildwood Community Park', address: '38.5870,-90.6482', blurb: 'The monthly tough one, shared with Spirit. The man who stands out goes home with the Forge hammer.' },
  { id: 'meadery-2027-01-30', title: "Old Northmen's Meadery grand opening", emoji: '🍯', kind: 'social', date: '2027-01-30', start: '13:00', finish: '17:00',
    place: "Old Northmen's Meadery, St. Louis", address: '1432 Washington Ave, St. Louis, MO', blurb: "Gumbo's meadery opens its doors. First toast at 3:00 PM." },
  { id: 'forge-2027-03-30', title: 'The Forge: Pickle Jar', emoji: '🔨', kind: 'workout', date: '2027-03-30',
    place: 'Pickle Jar, Vlasis Park, Ballwin', address: '38.5957,-90.5403', blurb: 'The monthly tough one, shared with Spirit. The man who stands out goes home with the Forge hammer.' },
];

export const SOON = [
  { title: "Gumbo's 6-year anniversary", when: 'First week of January', blurb: 'Six years in the gloom.', until: '2027-01-09' },
  { title: 'F3 Bible study', when: 'Back in January, after a holiday break', blurb: "Usually Fridays at 6:30 AM at McDonald's, 15204 Manchester Rd, Ballwin.", until: '2027-01-31' },
];

// ---- helpers (nothing to edit below) ----
const iso = /^\d{4}-\d\d-\d\d$/, hm = /^([01]\d|2[0-3]):[0-5]\d$/;
for (const [i, e] of EVENTS.entries()) {
  const bad = !iso.test(e.date) || (e.end && (!iso.test(e.end) || e.end < e.date)) || (e.start && !hm.test(e.start)) || (e.finish && (!hm.test(e.finish) || e.finish <= e.start))
    || !KINDS[e.kind] || !/^[a-z0-9-]+$/.test(e.id) || EVENTS.findIndex((x) => x.id === e.id) !== i;
  if (bad) throw new Error(`events.mjs: check the id, dates, times and kind of "${e.title}".`);
}

// St. Louis date and time right now, as 'YYYY-MM-DDTHH:MM' (compares correctly as text)
export const localStamp = (now = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(now).replace(' ', 'T');
const plusHour = (t) => (t >= '23:00' ? '23:59' : `${String(Number(t.slice(0, 2)) + 1).padStart(2, '0')}${t.slice(2)}`);
export const finishOf = (e) => e.finish || (e.start && plusHour(e.start));
// An event is over at this moment. No start time: at the end of its last day.
export const overAt = (e) => (e.end ? `${e.end}T24:00` : `${e.date}T${finishOf(e) || '24:00'}`);

const fmt = (d, opts) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
export const clock = (t) => `${Number(t.slice(0, 2)) % 12 || 12}:${t.slice(3)} ${t < '12:00' ? 'AM' : 'PM'}`;
export const whenText = (e) => e.dates || (e.end ? `${fmt(e.date, { month: 'long', day: 'numeric' })} to ${fmt(e.end, { month: 'long', day: 'numeric' })}`
  : `${fmt(e.date, { weekday: 'long', month: 'long', day: 'numeric' })}${e.start ? `, ${clock(e.start)}${e.finish && e.start >= '12:00' ? ` to ${clock(e.finish)}` : ''}` : ', time to be announced'}`);
export const datePart = (e, opts) => fmt(e.date, opts);
export const directions = (e) => e.address && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(e.address)}`;

const compact = (s) => s.replace(/[-:]/g, '');
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
const details = (e) => [e.blurb, e.start || e.end ? '' : 'Start time to be announced.', e.link && `${e.link.label}: ${e.link.href}`, `Check for changes: ${SITE}/events.html`].filter(Boolean).join('\n\n');
const where = (e) => (/^[\d.,-]+$/.test(e.address || '') ? e.place : [e.place, e.address].filter(Boolean).join(', '));

export function googleEventUrl(e) {
  const dates = e.start ? `${compact(e.date)}T${compact(e.start)}00/${compact(e.date)}T${compact(finishOf(e))}00` : `${compact(e.date)}/${compact(nextDay(e.end || e.date))}`;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `F3: ${e.title}`, dates, ctz: TZ, details: details(e) });
  if (e.place) q.set('location', where(e));
  return `https://calendar.google.com/calendar/render?${q}`;
}
export const eventsIcs = (events, name) => eventFile(events.map((e) => ({
  uid: `event-${e.id}@f3-monarchstl.com`, title: `F3: ${e.title}`, location: where(e), details: details(e),
  start: e.start ? `;TZID=${TZ}:${compact(e.date)}T${compact(e.start)}00` : `;VALUE=DATE:${compact(e.date)}`,
  end: e.start ? `;TZID=${TZ}:${compact(e.date)}T${compact(finishOf(e))}00` : `;VALUE=DATE:${compact(nextDay(e.end || e.date))}`,
  busy: Boolean(e.start),
})), name);
