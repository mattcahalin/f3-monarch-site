// Spirit of St. Louis region settings.
// Logo: "basic region logo.png" with the white made transparent, in white ink for dark
// backgrounds (spirit-logo-white.png) and the original black for light ones (spirit-logo-black.png).
// PLACEHOLDER: the palette is a stand-in until Spirit leadership supplies brand colours.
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
