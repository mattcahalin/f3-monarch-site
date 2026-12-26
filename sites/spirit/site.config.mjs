// Spirit of St. Louis region settings.
// Logo: "basic region logo.png" with the white made transparent, in white ink for dark
// backgrounds (spirit-logo-white.png) and the original black for light ones (spirit-logo-black.png).
export default {
  url: 'https://f3spiritofstl.com',
  name: 'F3 Spirit of STL',
  wordmark: null,        // the logo already spells out the name
  logo: 'images/spirit-logo-white.png',
  headerLogoStyle: 'height:44px; width:auto;',
  footerLogoStyle: 'height:40px; width:auto;',
  favicon: 'images/spirit-logo-black.png',
  appleTouchIcon: null,  // TODO: 180x180 PNG of the Spirit logo
  gaId: null,            // TODO: Spirit's Google Analytics ID, if they want analytics
  noindex: true,         // proof of concept: keeps search engines out. Delete this line at launch.
  footerTagline: '&copy; 2026 F3 Spirit of St. Louis. No man left behind. No man left where he is.',

  palette: {             // black, white and grayscale (matches the logo)
    dark: '#0e0e0e',       // hero, footer, darkest backgrounds
    primary: '#1c1c1c',    // header bar, table headers
    accent: '#6a6a6a',     // buttons, header underline (white text on it)
    accentLight: '#c9c9c9',// nav links on dark, borders on light
    light: '#f2f2f2',      // light section backgrounds, text on dark
    pageBg: '#ffffff',
    pageText: '#1c1c1c',
    muted: '#6b6b6b',      // subtitles and small print
    footerText: '#a3a3a3', // small print on the dark footer
  },
  legacyColorNames: false,

  // Whose PAX the Yeti leaderboard shows first, and its background and lines
  yeti: { region: 'spirit', label: 'Spirit', bg: '#1c1c1c', line: '#3d3d3d' },

  navMain: [
    { id: 'newhere', label: 'New Here?', href: 'new-here.html' },
    { label: "The 3 F's", href: '#fs', home: true },
    { label: 'AOs', href: '#aos', home: true },
    { label: 'Spirit Region Map', href: '#meet', home: true },
  ],
  navBadge: { href: 'https://yeti.f3-monarchstl.com/', img: 'images/yeti-challenge-nav.png', alt: 'Yeti Challenge' },
  navMore: [
    { label: 'Contact', href: '#contact', home: true },
    { id: 'events', label: 'Events', href: 'events.html' },
    { id: 'downrange', label: 'Down Range', href: 'down-range.html' },
    { id: 'botd', label: 'Beatdown of the Day', href: 'beatdown-of-the-day.html' },
    { id: 'gallery', label: 'Photo Gallery', href: 'gallery.html' },
    { id: 'library', label: 'PAX Library', href: 'pax-library.html' },
    { label: 'Get Connected', href: '#connect', home: true },
    { id: 'slack', label: 'Slack Guide', href: 'slack-guide.html' },
  ],  // Where the "Got Questions?" form sends messages (e.g. a Formspree or email-forwarding URL).
  // null = not connected yet: the form shows a note instead of sending.
  contactFormAction: null,
  cta: { label: 'Find a Workout', href: '#aos', home: true },
};
