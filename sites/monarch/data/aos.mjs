// Monarch AO schedule: the one place to edit when an AO, time or location changes.
// The home page's schedule, map pins, distance finder and contact-form list are all built from it.
// Source: the region schedule flyer (public/images/monarch-schedule-qr-5.jpg). Same format as sites/spirit/data/aos.mjs.
//
// coords: [lat, lng] for the map pin, directions and drive times.
// map: the illustrated AO map the "Explore AO" links open (leave out to hide the link).
// days: Mon..Sun -> list of { label?, time } sessions that day. type: a key of TYPES (the badge).

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

export const TYPES = {
  bootcamp: { label: 'Bootcamp', style: 'outline' },
  blackdiamond: { label: 'Black Diamond', style: 'solid' },
  rucking: { label: 'Rucking', style: 'soft' },
  running: { label: 'Running', style: 'soft' },
};

const at = (time) => [{ time: `${time} AM` }];
const map = (name) => `images/ao-maps/${name}.webp?v=00000000`;

export const AOS = [
  { name: 'The Stable', emoji: '🐴', location: 'Chesterfield Elementary (Chesterfield)', coords: [38.6539, -90.6362], type: 'bootcamp',
    map: map('the-stable'), days: { Tue: at('5:30–6:15'), Thu: at('5:30–6:15') } },
  { name: 'Mousetrap', emoji: '🐭', location: 'Wildwood Community Park (Wildwood)', coords: [38.5870, -90.6482], type: 'bootcamp',
    map: map('mousetrap'), days: { Mon: at('5:15–6:00'), Wed: at('5:30–6:15'), Fri: at('5:30–6:15') } },
  { name: 'Arkham', emoji: '🦇', location: 'Babler Elementary (Wildwood)', coords: [38.5993, -90.6418], type: 'bootcamp',
    map: map('arkham'), days: { Tue: at('5:30–6:15'), Thu: at('5:30–6:15') } },
  { name: 'Pickle Jar', emoji: '🥒', location: 'Vlasis Park (Ballwin)', coords: [38.5957, -90.5403], type: 'bootcamp',
    map: map('pickle-jar'), days: { Tue: at('5:30–6:15'), Thu: at('5:15–6:00') } },
  { name: 'Pathfinder', emoji: '🧭', location: 'Pathfinder Church (Ellisville)', coords: [38.5922, -90.5818], type: 'bootcamp',
    map: map('pathfinder'), days: { Sat: at('6:45–7:30') } },
  { name: 'Morning Wood', emoji: '🌲', location: 'Castlewood State Park (Ballwin)', coords: [38.5526, -90.5435], type: 'running',
    map: map('morning-wood'), days: { Sun: at('7:00–8:00') } },
  { name: 'Zombie Ridge', emoji: '🧟', location: 'Ridge Meadows Elementary (Wildwood)', coords: [38.5717, -90.6017], type: 'rucking',
    map: map('zombie-ridge'), days: { Tue: at('5:15–6:00'), Sun: at('5:00–6:00') } },
  { name: 'The Way', emoji: '⛪', location: 'Crestview Middle School (Ballwin)', coords: [38.6063, -90.5931], type: 'bootcamp',
    map: map('the-way'), days: { Mon: at('5:30–6:15'), Wed: at('5:30–6:15'), Fri: at('5:15–6:00') } },
  { name: 'Diamond Dawn', emoji: '💎', location: 'Wildwood Middle School (Wildwood)', coords: [38.5839, -90.6611], type: 'blackdiamond',
    map: map('diamond-dawn'), days: { Wed: at('5:00–6:00') } },
  { name: 'Iron Ladle', emoji: '🍲', location: 'Selvidge Middle School (Ballwin)', coords: [38.5861, -90.5578], type: 'bootcamp',
    map: map('iron-ladle'), days: { Mon: at('5:15–6:00'), Fri: at('5:15–6:00') } },
];

// Opens Google Maps directions to the AO's exact spot (the pin's coordinates).
export const mapUrl = (ao) => `https://www.google.com/maps/dir/?api=1&destination=${ao.coords[0]},${ao.coords[1]}&travelmode=driving`;

// "Mon 5:15–6:00 AM / Wed, Fri 5:30–6:15 AM", for the map pop-ups.
export const timesText = (ao) => {
  const byTime = new Map();
  for (const d of DAYS) for (const s of ao.days[d] || []) byTime.set(s.time, [...(byTime.get(s.time) || []), d]);
  return [...byTime].map(([time, days]) => `${days.join(', ')} ${time}`).join(' / ');
};
