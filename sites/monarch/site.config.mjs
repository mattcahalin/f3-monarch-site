// Monarch's region settings: everything the shared layout, header and footer need.
export default {
  url: 'https://f3-monarchstl.com',
  name: 'F3 Monarch STL',
  wordmark: { main: 'F3 MONARCH', accent: 'STL' },
  logo: 'images/monarch%20logo%20transparent.png',
  favicon: 'images/monarch%20logo.png',
  appleTouchIcon: 'apple-touch-icon.png',
  gaId: 'G-EPR8J7Z71X',
  footerTagline: '&copy; 2026 F3 Monarch STL. No man left behind. No man left where he is.',

  // Theme colours, used by the shared header/footer/CSS as var(--dark), var(--primary), ...
  palette: {
    dark: '#0d1b2a',        // footer, darkest backgrounds
    primary: '#1a3a5c',     // header bar, headings
    accent: '#5b8db8',      // header underline, buttons
    onAccent: '#0d1b2a',    // text on accent-coloured buttons (light text is too hard to read there)
    accentLight: '#a8c8e8', // nav links
    muted: '#3d6a94',       // small text on light backgrounds
    light: '#e8f4f8',       // text on dark, card backgrounds
    soft: '#cfe2f3',        // paragraphs on dark backgrounds
    pageBg: '#ffffff',
    pageText: '#1a3a5c',
  },
  // Monarch's pages were written with these colour names; keep them as aliases of the palette.
  legacyColorNames: true,

  // Whose PAX the Yeti leaderboard shows first, and its background and lines
  yeti: { region: 'monarch', label: 'Monarch', bg: '#13263a', line: '#2a4664' },

  // Links in the header bar. `home: true` links are in-page anchors on the home page.
  navMain: [
    { id: 'newhere', label: 'New Here?', href: 'new-here.html' },
    { label: "The 3 F's", href: '#fs', home: true },
    { label: 'AOs', href: '#aos', home: true },
    { label: 'Monarch Region Map', href: '#meet', home: true },
  ],
  navBadge: { href: 'https://yeti.f3-monarchstl.com/', img: 'images/yeti-challenge-nav.png', alt: 'Yeti Challenge' },
  navMore: [
    { label: 'Contact', href: '#contact', home: true },
    { id: 'events', label: 'Events', href: 'events.html' },
    { id: 'downrange', label: 'Down Range', href: 'down-range.html' },
    { id: 'botd', label: 'Beatdown of the Day', href: 'beatdown-of-the-day.html' },
    { id: 'gallery', label: 'Photo Gallery', href: 'gallery.html' },
    { id: 'spotlight', label: 'M.A.C.E. Spotlight', href: 'pax-spotlight.html' },
    { id: 'library', label: 'PAX Library', href: 'pax-library.html' },
  ],
  cta: { label: 'Find a Workout', href: '#aos', home: true },
};
