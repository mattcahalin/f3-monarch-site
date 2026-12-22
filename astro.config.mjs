import { defineConfig } from 'astro/config';
import cacheTags from './src/integrations/cache-tags.mjs';

export default defineConfig({
  site: 'https://f3-monarchstl.com',
  // Keep the live URLs: gallery.astro builds to gallery.html, not gallery/index.html.
  build: { format: 'file' },
  // Keep the whitespace between inline elements, so spacing matches the hand-written pages.
  compressHTML: false,
  integrations: [cacheTags()],
});
