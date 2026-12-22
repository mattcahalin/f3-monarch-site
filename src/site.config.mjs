// Everything region-specific that the shared header, footer and layout need.
// A second region (e.g. Spirit of STL) would supply its own copy of this file.
export default {
  name: 'F3 Monarch STL',
  wordmark: { main: 'F3 MONARCH', accent: 'STL' },
  logo: 'images/monarch%20logo%20transparent.png',
  favicon: 'images/monarch%20logo.png',
  gaId: 'G-EPR8J7Z71X',
  footerTagline: '&copy; 2026 F3 Monarch STL. No man left behind. No man left where he is.',

  palette: {
    navy: '#0d1b2a',
    navyMid: '#1a3a5c',
    blueMid: '#5b8db8',
    blueIce: '#a8c8e8',
    offWhite: '#e8f4f8',
  },

  // Links in the header bar. `home: true` links are in-page anchors on the home page.
  navMain: [
    { label: "The 3 F's", href: '#fs', home: true },
    { label: 'AOs', href: '#aos', home: true },
    { label: 'Monarch Region Map', href: '#meet', home: true },
  ],
  navBadge: { href: 'https://yeti.f3-monarchstl.com/', img: 'images/yeti-challenge-nav.png', alt: 'Yeti Challenge' },
  navMore: [
    { label: 'Contact', href: '#contact', home: true },
    { id: 'gallery', label: 'Photo Gallery', href: 'gallery.html' },
    { id: 'spotlight', label: 'M.A.C.E. Spotlight', href: 'pax-spotlight.html' },
    { id: 'library', label: 'PAX Library', href: 'pax-library.html' },
  ],
  cta: { label: 'Find a Workout', href: '#aos', home: true },
};
