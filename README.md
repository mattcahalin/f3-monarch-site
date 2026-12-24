# F3 region sites

One Astro repo that builds the websites for several F3 regions.

| Region | Folder | Live site |
| --- | --- | --- |
| Monarch STL | `sites/monarch/` | https://f3-monarchstl.com |
| Spirit of St. Louis | `sites/spirit/` (placeholder) | https://f3spiritofstl.com |

## Layout

- `shared/`: code every region uses: `layouts/Base.astro` (page shell), `components/Header.astro`
  and `Footer.astro`, `styles/shared.css`, and the `?v=` cache-tag build step.
- `sites/<region>/site.config.mjs`: the region's name, logo, colours (`palette`), nav links and analytics ID.
- `sites/<region>/pages/`: the region's pages (`gallery.astro` builds to `gallery.html`).
- `sites/<region>/public/`: images, audio, data and other files served as-is.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (once) |
| `npm run dev:monarch` / `npm run dev:spirit` | Live-reloading local preview |
| `npm run build` | Build both sites into `dist/monarch` and `dist/spirit` |
| `npm run preview:monarch` / `npm run preview:spirit` | Serve the built site, reachable from a phone on the same Wi-Fi |

Theme colours are CSS variables (`--dark`, `--primary`, `--accent`, `--accent-light`, `--light`,
`--page-bg`, `--page-text`) set from each region's palette. Monarch's pages also use the older
names (`--navy`, `--blue-ice`, ...), which are kept as aliases.

## Deploying

**Monarch:** each push to `main` runs `.github/workflows/deploy-monarch.yml`, which builds `sites/monarch`
and publishes `dist/monarch` to GitHub Pages (Settings > Pages > Source must be **GitHub Actions**).
Changes only under `sites/spirit/`, `tools/` or `README.md` skip the deploy. To redeploy by hand,
use **Run workflow** on the Actions tab.

Rollback: on the Actions tab, re-run the last good deploy. For a full fallback to the pre-Astro
site, revert the Astro merge on `main` and set the Pages source back to **Deploy from a branch** (`main`, `/`).

**Spirit:** not deployed yet (will be a Cloudflare project building `npm run build:spirit`, output `dist/spirit`).
