// Calendar events for the AOs, worked out from the region's data/aos.mjs. Used at build time for the .ics files
// (pages/calendar/[ao].ics.js) and in the browser by shared/components/f3/CalendarModal.astro.
// Times are always St. Louis time, so 5:30 AM stays 5:30 AM when the clocks change.
import { AOS, DAYS, TYPES, mapUrl } from '@region/data/aos.mjs';
import site from '@site';

const SITE = site.url, HOST = new URL(SITE).host;
export const TZ = 'America/Chicago';
const CODE = { Mon: 'MO', Tue: 'TU', Wed: 'WE', Thu: 'TH', Fri: 'FR', Sat: 'SA', Sun: 'SU' };
const pad = (n) => String(n).padStart(2, '0');

// "5:30–6:15 AM" -> { start: '0530', end: '0615' }. Throws on anything else, so a typo in aos.mjs stops the build.
export function parseTime(text) {
  const m = text.match(/^(\d{1,2}):(\d\d)–(\d{1,2}):(\d\d) (AM|PM)$/);
  if (!m) throw new Error(`Can't read the time "${text}" in aos.mjs. Expected something like "5:30–6:15 AM".`);
  const h24 = (h) => (Number(h) % 12) + (m[5] === 'PM' ? 12 : 0);
  const t = { start: pad(h24(m[1])) + m[2], end: pad(h24(m[3])) + m[4] };
  if (t.end <= t.start) throw new Error(`"${text}" in aos.mjs ends before it starts.`);
  return t;
}

export const calendarId = (ao) => ao.map.match(/([\w-]+)\.webp/)[1];

// One entry per start time: Mousetrap gives Mon 5:15 and Wed/Fri 5:30.
export const CALENDARS = AOS.map((ao) => {
  const events = new Map();
  for (const d of DAYS) for (const s of ao.days[d] || []) {
    if (!events.has(s.time)) events.set(s.time, { time: s.time, label: s.label, ...parseTime(s.time), days: [] });
    events.get(s.time).days.push(d);
  }
  return {
    id: calendarId(ao), name: ao.name, title: `F3 ${ao.name} (${TYPES[ao.type].label})`,
    location: ao.address ? `${ao.location}, ${ao.address}` : ao.location.replace(/ \(([^)]+)\)$/, ', $1, MO'),
    details: `Free, peer-led workout for men. Just show up.\n\nDirections: ${mapUrl(ao)}\n\nCheck for schedule changes: ${SITE}/#aos`,
    events: [...events.values()],
  };
});

// Date and time in St. Louis right now
export function localNow(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(now).map((x) => [x.type, x.value]));
  return { day: Date.UTC(p.year, p.month - 1, p.day), hhmm: p.hour + p.minute };
}
// The next date (YYYYMMDD) that falls on one of `days` and hasn't started yet
export function nextDate(days, start, now = new Date()) {
  const { day, hhmm } = localNow(now);
  for (let i = 0; i <= 7; i++) {
    const d = new Date(day + i * 864e5);
    if (days.includes(DAYS[(d.getUTCDay() + 6) % 7]) && (i > 0 || hhmm < start)) return d.toISOString().slice(0, 10).replace(/-/g, '');
  }
  throw new Error('no matching day');
}

// A session with its own label ("Run/Ruck") goes by that instead of the AO's type
const titleOf = (cal, ev) => (ev.label ? `F3 ${cal.name} (${ev.label})` : cal.title);
const rule = (ev) => `FREQ=WEEKLY;BYDAY=${ev.days.map((d) => CODE[d]).join(',')}`;

// Google Calendar "new event" page, filled in. once: a single day name for one workout only.
export function googleUrl(cal, ev, { once, now } = {}) {
  const date = nextDate(once ? [once] : ev.days, ev.start, now);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: titleOf(cal, ev), dates: `${date}T${ev.start}00/${date}T${ev.end}00`, ctz: TZ, location: cal.location, details: cal.details });
  if (!once) q.set('recur', `RRULE:${rule(ev)}`);
  return `https://calendar.google.com/calendar/render?${q}`;
}

// iCalendar text: escape special characters, and fold lines longer than 75 bytes
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n');
function fold(line) {
  const enc = new TextEncoder(), out = [];
  let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  return [...out, cur].join('\r\n ');
}
const ZONE = ['BEGIN:VTIMEZONE', `TZID:${TZ}`,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD', 'END:VTIMEZONE'];

// Two sessions on the same day need their own ids
const sameDay = (cal, ev) => cal.events.some((x) => x !== ev && x.days.some((d) => ev.days.includes(d)));

export function icsText(cal, { events = cal.events, once, now = new Date() } = {}) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${site.name}//AO schedule//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...(once ? [] : [`X-WR-CALNAME:${esc(`F3 ${cal.name}`)}`, `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H']), ...ZONE];
  for (const ev of events) {
    const date = nextDate(once ? [once] : ev.days, ev.start, now);
    lines.push('BEGIN:VEVENT', `UID:${cal.id}-${once ? date : ev.days.join('').toLowerCase()}${sameDay(cal, ev) ? `-${ev.start}` : ''}@${HOST}`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${TZ}:${date}T${ev.start}00`, `DTEND;TZID=${TZ}:${date}T${ev.end}00`, ...(once ? [] : [`RRULE:${rule(ev)}`]),
      `SUMMARY:${esc(titleOf(cal, ev))}`, `LOCATION:${esc(cal.location)}`, `DESCRIPTION:${esc(cal.details)}`, `URL:${SITE}/`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// A calendar file of one-off events, used by events.mjs. name: set for the feed people subscribe to.
export function eventFile(events, name, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${site.name}//Events//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...(name ? [`X-WR-CALNAME:${esc(name)}`, `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'] : []), ...ZONE,
    ...events.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${stamp}`, `DTSTART${e.start}`, `DTEND${e.end}`, `TRANSP:${e.busy ? 'OPAQUE' : 'TRANSPARENT'}`,
      `SUMMARY:${esc(e.title)}`, ...(e.location ? [`LOCATION:${esc(e.location)}`] : []), `DESCRIPTION:${esc(e.details)}`, `URL:${SITE}/events.html`, 'END:VEVENT']),
    'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
