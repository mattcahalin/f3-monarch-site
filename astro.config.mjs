// One repo, several F3 region sites. REGION picks which site to build:
//   REGION=monarch npm run build   ->  dist/monarch
//   REGION=spirit  npm run build   ->  dist/spirit
// Each region lives in sites/<region>/ (its pages, public files and site.config.mjs).
// Code shared by every region lives in shared/ and is imported as @shared/...
// The current region's config is imported as @site, and its folder as @region (e.g. @region/data/aos.mjs).
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import tailwind from 'tailwindcss';
import sharedPublic from './shared/integrations/shared-public.mjs';
import cacheTags from './shared/integrations/cache-tags.mjs';

const REGION = process.env.REGION || 'monarch';
const siteDir = `./sites/${REGION}`;
if (!fs.existsSync(siteDir)) throw new Error(`Unknown REGION "${REGION}": no folder ${siteDir}`);
const { default: site } = await import(`${siteDir}/site.config.mjs`);
const abs = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  site: site.url,
  srcDir: siteDir,
  publicDir: `${siteDir}/public`,
  outDir: `./dist/${REGION}`,
  // Keep the live URLs: gallery.astro builds to gallery.html, not gallery/index.html.
  build: { format: 'file' },
  // Keep the whitespace between inline elements, so spacing matches the hand-written pages.
  compressHTML: false,
  integrations: [sharedPublic(), cacheTags()],  // cacheTags last: it reads the copied files
  vite: {
    // Tailwind: builds shared/styles/tailwind.css from the class names used in this region's files.
    css: { postcss: { plugins: [tailwind({ content: ['./shared/**/*.{astro,js,mjs}', `${siteDir}/{pages,components,data}/**/*.{astro,js,mjs}`, `${siteDir}/public/js/**/*.js`, `${siteDir}/site.config.mjs`] })] } },
    resolve: {
      alias: {
        '@shared': abs('./shared'),
        '@region': abs(siteDir),
        '@site': abs(`${siteDir}/site.config.mjs`),
      },
    },
  },
});
