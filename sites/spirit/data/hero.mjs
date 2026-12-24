// Home-page hero carousel. `source` picks what rotates behind the logo:
//   'yeti'    the Yeti Challenge artwork below (TEMPORARY, during the contest)
//   'gallery' every photo in gallery.mjs, so new gallery photos show up here automatically
import { PHOTOS } from './gallery.mjs';

export const source = 'yeti';

const yeti = [
  'images/hero/yeti-gloom-hero.webp',
  'images/hero/yeti-beast-awakens.webp',
  'images/hero/yeti-conquer-the-summit.webp',
  'images/hero/yeti-leave-your-mark.webp',
];

// HERO_SOURCE=gallery npm run build:spirit  previews the gallery version without editing this file.
const pick = (typeof process !== 'undefined' && process.env.HERO_SOURCE) || source;
export const heroImages = pick === 'gallery' ? PHOTOS.map((p) => p.src) : yeti;
