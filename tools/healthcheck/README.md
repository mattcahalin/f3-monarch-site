# Daily site health check

Every morning (6:00 AM Central, 7:00 AM during daylight time) GitHub Actions opens
every page of f3-monarchstl.com and the Yeti site in headless Chrome. It uses each
feature: the slideshow, the AO map, Find My Distances, all three Beatdown Generator
modes, Burpee Timebomb, a Burpee Poker draw, and more. Then it emails a report to
monarch.stl.f3@gmail.com.

Subject line:

- 🟢 **ALL GOOD**: every check passed.
- 🟡 **DEGRADED**: a slow page or app, or an outside site (a region site, a linked app,
  the map or routing service) is down. An outside site down 3 runs in a row turns 🔴.
- 🔴 **DOWN**: something on our own site is broken.

Files:

| File | What it is |
|---|---|
| `healthcheck.mjs` | The checks and the email report (Playwright, Node 20+) |
| `relay.gs` | Google Apps Script that sends the email from the Monarch Gmail account |
| `../../.github/workflows/healthcheck.yml` | The daily schedule |

## One-time setup

### 1. Create the email relay (in the monarch.stl.f3@gmail.com Google account)

1. Signed in as monarch.stl.f3@gmail.com, go to <https://script.google.com> → **New project**.
   Name it `Monarch Site Health relay`.
2. Delete the starter code, paste in all of `relay.gs`, and click **Save**.
3. In the function menu next to **Run**, pick `makeToken` and click **Run**. Google asks for
   permission ("send email as you"); allow it. The **Execution log** shows `RELAY_TOKEN ...`;
   copy that long token.
4. **Deploy → New deployment** → gear icon → **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   Click **Deploy** and copy the **Web app URL** (ends in `/exec`).

"Anyone" only means the URL can be reached without a Google login. The relay sends
nothing unless the request carries the token, and it can only email monarch.stl.f3@gmail.com.

### 2. Add two secrets to the GitHub repo

github.com/mattcahalin/f3-monarch-site → **Settings → Secrets and variables → Actions →
New repository secret**:

| Name | Value |
|---|---|
| `HEALTHCHECK_RELAY_URL` | the Web app URL from step 1.4 |
| `HEALTHCHECK_RELAY_TOKEN` | the token from step 1.3 |

### 3. Try it

Repo → **Actions → Site health check → Run workflow**. The email arrives in about two minutes.

## Running it on your computer

```
cd tools/healthcheck
npm install
$env:BROWSER_CHANNEL = "msedge"     # Windows has Edge; GitHub uses Chrome
node healthcheck.mjs --no-send      # writes out/report.html instead of emailing
```

## Things to know

- **Adding a page or feature:** add the page to `PAGES` and a `checkXxx(page)` function to
  `FEATURE_CHECKS` in `healthcheck.mjs`. New images, video, and audio files referenced in
  the HTML are picked up automatically. Files that the code builds from parts (like the
  casino card faces) need adding to a list such as `CASINO_ART`.
- **History:** the last 30 results are kept in the Actions cache (`out/history.json`). They
  feed the 7-run trend line and the 3-in-a-row rule. Each run's report and any failure
  screenshots are attached to the run as `health-report` for 14 days.
- **If the email stops coming:** GitHub pauses scheduled workflows after 60 days with no
  commits to the repo. Re-enable it from the Actions tab. If the check itself crashes or
  the relay rejects it, the run fails and GitHub emails the repo owner.
- **Changing the token:** run `makeToken` again and paste the new token into the GitHub
  secret. Editing `relay.gs` later means **Deploy → Manage deployments → Edit → New
  version**, so the URL stays the same.
- **Test address:** Find My Distances is tested with Chesterfield City Hall, a public
  building. It isn't anyone's home.
