// Spirit of St. Louis AO schedule: the one place to edit when an AO, time or location changes.
// Source: the region's AO schedule flyer and the AO list (addresses, site Qs), Dec 2026. The home page's schedule table and AO
// cards are built from this list.
//
// address: street address (shown on the map and in popups). coords: [lat, lng] for the map pin
//   and the "How far is your next AO?" drive times. siteQ: the AO's site Q. established: YYYY-MM-DD.
// map: the illustrated AO map the "Explore AO" links open (leave out to hide the link).
// days: Mon..Sun -> list of { label?, time } sessions that day.
// type: 'bootcamp' | 'blackdiamond' | 'runruck' (sets the badge style and label).
//   firstTimer: true recommends that type to new men too (Bootcamps always are).

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_NAMES = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };

export const TYPES = {
  bootcamp: { label: 'Bootcamp', style: 'outline' },
  blackdiamond: { label: 'Black Diamond', style: 'solid' },
  runruck: { label: 'Run/Ruck & Bootcamp', style: 'soft', firstTimer: true },
};

const std = { time: '5:30–6:15 AM' };

export const AOS = [
  {
    name: 'Bootleggers',
    map: 'images/ao-maps/bootleggers.webp?v=00000000',
    location: 'Creve Coeur Lake Park (Tremayne Shelter)',
    address: '13725 Marine Ave, Maryland Heights, MO 63043',
    coords: [38.72465, -90.48588],
    siteQ: 'Smooth Criminal',
    established: '2026-05-09',
    type: 'runruck',
    days: { Sat: [{ label: 'Run/Ruck', time: '5:30–6:15 AM' }, { label: 'Beatdown', time: '6:30–7:15 AM' }] },
  },
  {
    name: 'Diamondback',
    map: 'images/ao-maps/diamondback.webp?v=00000000',
    location: 'Logan Park',
    address: '1859 Schoettler Rd, Chesterfield, MO 63017',
    coords: [38.63236, -90.53455],
    siteQ: 'Bashful Bear',
    established: '2023-10-17',
    type: 'blackdiamond',
    days: { Tue: [{ time: '5:00–6:00 AM' }], Fri: [{ time: '5:00–6:00 AM' }] },
  },
  {
    name: 'Gates of Fire',
    map: 'images/ao-maps/gates-of-fire.webp?v=00000000',
    location: 'Preservation Park',
    address: '12625 N Forty Dr, St. Louis, MO 63141',
    coords: [38.63894, -90.46770],
    siteQ: 'Enron',
    established: '2022-09-20',
    type: 'bootcamp',
    days: { Tue: [std], Thu: [std] },
  },
  {
    name: 'Millennium Falcon',
    map: 'images/ao-maps/millennium-falcon.webp?v=00000000',
    location: 'Millennium Park',
    address: '2 Barnes West Dr, St. Louis, MO 63141',
    coords: [38.67206, -90.46660],   // the parking lot
    siteQ: 'Tolkien',
    established: '2025-11-10',
    type: 'bootcamp',
    days: { Mon: [std] },
  },
  {
    name: 'Mothra',
    map: 'images/ao-maps/mothra.webp?v=00000000',
    location: 'Faust Park',
    address: '15025 Faust Park, Chesterfield, MO 63017',
    coords: [38.66420, -90.54316],
    siteQ: 'Gilligan',
    established: '2024-07-24',
    type: 'bootcamp',
    days: { Tue: [std], Thu: [std] },
  },
  {
    name: 'The Awakening',
    map: 'images/ao-maps/the-awakening.webp?v=00000000',
    location: 'Central Park, Chesterfield',
    address: '16100 Main Circle Dr, Chesterfield, MO 63017',
    coords: [38.65221, -90.57027],
    siteQ: 'Sprinkles',
    established: '2020-08-11',
    type: 'bootcamp',
    days: { Mon: [std], Wed: [std], Fri: [std] },
  },
  {
    name: 'The Derby',
    map: 'images/ao-maps/derby.webp?v=00000000',
    location: 'Parkway Central High School (football field)',
    address: '369 N Woods Mill Rd, Chesterfield, MO 63017',
    coords: [38.66487, -90.50214],
    siteQ: 'Whip',
    established: '2025-05-14',
    type: 'bootcamp',
    days: { Mon: [std], Wed: [std] },
  },
];

// Opens Google Maps directions to the AO's exact spot (the pin's coordinates).
export const mapUrl = (ao) => `https://www.google.com/maps/dir/?api=1&destination=${ao.coords[0]},${ao.coords[1]}&travelmode=driving`;

// "M/D/YYYY" display for the established date.
export const estText = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${m}/${d}/${y}`; };
