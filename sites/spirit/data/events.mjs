// Spirit events: the one place to add, change or remove an event.
// The Events page, the home page "Coming up" list and the calendar files are all built from it (helpers: shared/lib/events.mjs).
// Sources: Spirit's calendar in F3 Nation's PAX Vault, plus the challenges and Forge dates shared with Monarch.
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
  workout: 'Workout', challenge: 'Challenge', social: 'Social', family: 'Family', faith: 'Faith',
};

export const EVENTS = [
  { id: 'yeti-2027', title: 'Yeti Challenge', emoji: '❄️', kind: 'challenge', date: '2026-12-21', end: '2027-03-21',
    blurb: 'Post all winter, earn the patch, then go for Beast Mode.', link: { label: 'Rules and standings', href: 'https://yeti.f3-monarchstl.com/' } },
  { id: 'maba-2027', title: 'MABA: Make America Burpee Again', emoji: '🔥', kind: 'challenge', date: '2027-01-01', end: '2027-01-31',
    blurb: '3,100 burpees in January. Do 100 a day, or bank extra and take days off. Registration is open.', link: { label: 'Register for MABA', href: 'https://f3maba.com/' } },

  { id: 'derby-2-0-2026-12-28', title: '2.0s at The Derby', emoji: '👦', kind: 'family', date: '2026-12-28', start: '08:00',
    place: 'The Derby, Parkway Central High School', address: '369 N Woods Mill Rd, Chesterfield, MO 63017', blurb: "A later start so PAX can bring their kids, in the snow if we're lucky. Whip has the Q." },
  { id: 'forge-2026-12-29', title: "The Forge and Jungle Boi's first Q", emoji: '🔨', kind: 'workout', date: '2026-12-29', start: '05:00', finish: '06:00',
    place: 'Diamondback, Logan Park', address: '1859 Schoettler Rd, Chesterfield, MO 63017', blurb: 'The monthly Forge workout lands on the same morning Jungle Boi leads for the first time. Come support him.' },
  { id: 'tennis-2026-12-30', title: 'Tennis at Tennis Jar', emoji: '🎾', kind: 'social', date: '2026-12-30', start: '12:00',
    place: 'Tennis Jar (check Slack for the spot)', blurb: 'Lunchtime tennis with Flintstone.' },
  { id: 'burpee-power-hour-2027-01-01', title: 'Burpee Power Hour', emoji: '💪', kind: 'workout', date: '2027-01-01', start: '05:00', finish: '06:00',
    place: 'Diamondback, Logan Park', address: '1859 Schoettler Rd, Chesterfield, MO 63017', blurb: 'Start the new year with an hour of burpees. Bashful Bear has the Q.' },
  { id: 'calendar-party-2027-01-01', title: 'Spirit 2027 Calendar Release Party', emoji: '🗓️', kind: 'workout', date: '2027-01-01', start: '05:30', finish: '06:15',
    place: 'The Awakening, Central Park', address: '16100 Main Circle Dr, Chesterfield, MO 63017', blurb: "A New Year's Day beatdown with Hamburglar, and the first look at Spirit's 2027 calendar." },
  { id: 'poker-2027-01-02', title: '2nd Annual F3 Spirit Poker Match', emoji: '♠️', kind: 'social', date: '2027-01-02', start: '19:00',
    place: 'Location to be announced (check Slack)', blurb: 'Cards and fellowship, hosted by 9 to 5.' },
  { id: 'gumbo-awakening-2027-01-04', title: "Gumbo's six-year anniversary", emoji: '🎉', kind: 'workout', date: '2027-01-04', start: '05:30', finish: '06:15',
    place: 'The Awakening, Central Park', address: '16100 Main Circle Dr, Chesterfield, MO 63017', blurb: 'Six years in the gloom, and he has the Q.' },
  { id: 'gumbo-gates-2027-01-07', title: 'Six Years of Lighting Fires', emoji: '🔥', kind: 'workout', date: '2027-01-07', start: '05:30', finish: '06:15',
    place: 'Gates of Fire, Preservation Park', address: '12625 N Forty Dr, St. Louis, MO 63141', blurb: 'Gumbo keeps the anniversary going at Gates of Fire.' },
  { id: 'forge-2027-01-25', title: 'The Forge: Mousetrap', emoji: '🔨', kind: 'workout', date: '2027-01-25',
    place: 'Mousetrap, Wildwood Community Park (Monarch region)', address: '38.5870,-90.6482', blurb: 'The monthly tough one, shared with Monarch. The man who stands out goes home with the Forge hammer.' },
  { id: 'forge-2027-03-30', title: 'The Forge: Pickle Jar', emoji: '🔨', kind: 'workout', date: '2027-03-30',
    place: 'Pickle Jar, Vlasis Park, Ballwin (Monarch region)', address: '38.5957,-90.5403', blurb: 'The monthly tough one, shared with Monarch. The man who stands out goes home with the Forge hammer.' },
];

export const SOON = [];
