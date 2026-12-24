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
  },
  legacyColorNames: false,

  navMain: [
    { label: "The 3 F's", href: '#fs', home: true },
    { label: 'AOs', href: '#aos', home: true },
    { label: 'Region Map', href: '#meet', home: true },
    { label: 'New to F3?', href: '#fng', home: true },
  ],
  navBadge: null,
  navMore: [
    { label: 'Get Connected', href: '#connect', home: true },
    { label: 'Contact', href: '#contact', home: true },
    { id: 'gallery', label: 'Photo Gallery', href: 'gallery.html' },
    { id: 'library', label: 'PAX Library', href: 'pax-library.html' },
    { id: 'slack', label: 'Slack Guide', href: 'slack-guide.html' },
  ],
  // Where the "Got Questions?" form sends messages (e.g. a Formspree or email-forwarding URL).
  // null = not connected yet: the form shows a note instead of sending.
  contactFormAction: null,
  cta: { label: 'Find a Workout', href: '#aos', home: true },
};
