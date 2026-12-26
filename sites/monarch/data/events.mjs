// Monarch events: the one place to add, change or remove an event.
// The Events page, the home page "Coming up" list and the calendar files are all built from it (helpers: shared/lib/events.mjs).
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
  { id: 'rotating-2027-01-02', title: 'Saturday Rotating: Pickle Jar', emoji: '🥒', kind: 'workout', date: '2027-01-02', start: '05:30',
    place: 'Pickle Jar, Vlasis Park, Ballwin', address: '38.5957,-90.5403', blurb: 'The Saturday workout that moves to a different Monarch AO each week.' },
  { id: 'forge-2027-01-25', title: 'The Forge: Mousetrap', emoji: '🔨', kind: 'workout', date: '2027-01-25',
    place: 'Mousetrap, Wildwood Community Park', address: '38.5870,-90.6482', blurb: 'The monthly tough one, shared with Spirit. The man who stands out goes home with the Forge hammer.' },
  { id: 'meadery-2027-01-30', title: "Old Northmen's Meadery grand opening", emoji: '🍯', kind: 'social', date: '2027-01-30', start: '13:00', finish: '17:00',
    place: "Old Northmen's Meadery, St. Louis", address: '1432 Washington Ave, St. Louis, MO', blurb: "Gumbo's meadery opens its doors. First toast at 3:00 PM." },
  { id: 'forge-2027-03-30', title: 'The Forge: Pickle Jar', emoji: '🔨', kind: 'workout', date: '2027-03-30',
    place: 'Pickle Jar, Vlasis Park, Ballwin', address: '38.5957,-90.5403', blurb: 'The monthly tough one, shared with Spirit. The man who stands out goes home with the Forge hammer.' },
];

export const SOON = [
  { title: 'Flag handoff at The Way', when: 'Early January', blurb: 'The site Q passes the flag to the next man.', until: '2027-01-31' },
  { title: "YHQ's 6-year anniversary", when: 'First week of January', blurb: 'Six years in the gloom.', until: '2027-01-09' },
  { title: 'F3 Bible study', when: 'Back in January, after a holiday break', blurb: "Usually Fridays at 6:30 AM at McDonald's, 15204 Manchester Rd, Ballwin.", until: '2027-01-31' },
];
