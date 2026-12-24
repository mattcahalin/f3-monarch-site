// Spirit of St. Louis region settings.
// PLACEHOLDER: the palette and logo are stand-ins until Spirit leadership supplies the real
// brand colours and logo files. The logo is the region badge Monarch already shows on its
// Neighboring Regions list.
export default {
  url: 'https://f3spiritofstl.com',
  name: 'F3 Spirit of STL',
  wordmark: { main: 'F3 SPIRIT', accent: 'OF STL' },
  logo: 'images/spirit-logo.png',
  favicon: 'images/spirit-logo.png',
  appleTouchIcon: null,  // TODO: 180x180 PNG of the Spirit logo
  gaId: null,            // TODO: Spirit's Google Analytics ID, if they want analytics
  footerTagline: '&copy; 2026 F3 Spirit of St. Louis. No man left behind. No man left where he is.',

  palette: {             // PLACEHOLDER colours
    dark: '#111111',
    primary: '#1f1f1f',
    accent: '#b22234',
    accentLight: '#d6d6d6',
    light: '#f5f5f5',
    pageBg: '#ffffff',
    pageText: '#1f1f1f',
  },
  legacyColorNames: false,

  navMain: [
    { label: "The 3 F's", href: '#fs', home: true },
    { label: 'AOs', href: '#aos', home: true },
    { label: 'FNGs', href: '#fng', home: true },
  ],
  navBadge: null,
  navMore: [],
  cta: { label: 'Find a Workout', href: '#aos', home: true },
};
