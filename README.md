**Shelf**  
Static download store for Windows, macOS, Linux and Android apps. Apps, versions, files and descriptions are read live from GitHub, so publishing a release under a listed owner updates the store with no edit and no redeploy.  
**Entry**  
- `index.html` — store front: featured release with arrow navigation and the app grid  
- `#/<app-id>` opens an app page, `#/<app-id>/<tag>` opens a specific version (shareable)  
- `<app-id>` is the repo name in lower case; a unique prefix also works  
**What is listed**  
- Owners scanned: `datakid`, `nickburser122` (public, non-fork, non-archived repos)  
- A release is shown only if it has at least one real Windows, macOS, Linux or Android installer (`.exe`, `.msi`, `.msix`, `.dmg`, `.pkg`, `.AppImage`, `.deb`, `.rpm`, `.flatpak`, `.snap`, `.apk`, `.aab`); an app is shown only if it has such a release  
- Archives (`.zip`, `.7z`, `.rar`, `.tar.gz`, `.tgz`, `.xz`, `.bz2`, `.zst`), iOS, checksum, signature and `.md` files stay downloadable under "Other files" on the release, but never count as a platform, so a zip-only release does not list an app, unless the repo sets `tune.pack`  
- Description: first sentence of the repo's GitHub "About" line, capped at 64 characters, or `tune.about`  
- Name: repo name in title case, or `tune.name`
- `tune.about` is the one-line card text, `tune.more` the full description on the app page, `tune.stack` and `tune.engine` show as technology chips and are searchable  
**Config (**`js/apps.js`**)**  
- `name` — store name  
- `owners` — GitHub users or organisations to scan  
- `repos` — extra `owner/repo` entries  
- `hide` — `owner/repo` entries to leave out  
- `seed` — `owner/repo` entries with a bundled snapshot in `snap/<owner>__<repo>.json` (the raw GitHub releases response); `seeded` is the snapshot date  
- `makers` — `{ user, tag }` entries shown as profile links in the footer and as the "by" link on app pages (`datakid` Main, `nickburser122` Alt)
- `tune` — optional per-repo overrides: `{ name, about, more, stack, engine, hue, icon, zoom, pack }` (`hue` 0–360 sets the accent colour, `icon` is a key in `js/icons.js` or an image path / URL, `zoom` scales an image icon inside its tile)  
- `tune.pack` — `windows`, `macos`, `linux` or `android`, for an app whose real download is an archive: every archive in that repo (`.zip`, `.7z`, `.rar`, `.tar.gz`, `.tgz`, `.tar.xz`, `.tar.bz2`, `.tar.zst`, except names containing `source` or `src`) counts as that platform, is offered first on the Get buttons and is marked `full app`; loose installers stay listed below it and zip-only releases are listed too. Set on `datakid/ps-tools-` (`pack: 'windows'`), so future zip releases need no edit  
- `tune` keys ignore case and punctuation, so `datakid/ps-tools-`, `datakid/ps-tools` and `datakid/PS_Tools` are the same entry  
**Icons (**`js/icons.js`**)**  
- Every app icon is inline SVG on a 64×64 grid (the site ships no raster images), clipped to one shared squircle mask: no image requests, sharp at any size, no black placeholder while loading  
- `tacit` → `nickburser122/tacit`  
- `polars` → Floe (`datakid/polars-desktop-demo`, also matched as `datakid/floe`)  
- `duckbars` → `datakid/duckbench-2`  
- `duckgrid` → `datakid/duckbench-tauri`  
- `contactflow` → `datakid/contact-flow` (the supplied vector artwork, used as is, scaled from its 192 grid)  
- `pstools` → `datakid/ps-tools-`  
- Apps without an icon get a monogram on an accent gradient  
**QR (**`js/qr.js`**)**  
- Built-in QR encoder (byte mode, ECC level L, versions 1–13), output as SVG with rounded finder eyes, shown on a white card with a caption; no library, no network  
**Interface**  
- Floating glass pill top bar, pill controls, release badge and paired dark / light pill actions on the featured panel, Geist and Geist Mono type bundled in `fonts/` (SIL OFL 1.1), light and dark themes; display headings set lighter and tighter, a hairline rule leads from the section title to the app count, the shelf plank casts a shadow, icons carry a theme-aware hairline edge and a soft top light  
- Spring easing on press and hover, pointer-following highlight on app cards, staggered card entrance (replayed on platform filter)  
- The app icon morphs between its card and the app page (View Transitions); the featured panel's accent hue animates between apps  
- Version rail stays in view while release details scroll; settings open as a bottom sheet on phones  
- All motion is switched off under `prefers-reduced-motion`  
**Features**  
- Grid of app cards with icons, platform glyphs, latest version, a Get button and a GitHub repo link  
- App page: repository link and maker link (Main / Alt) under the title; Repository link next to the release links  
- App page: Scan or copy panel with a QR code of the direct download link, a platform switch and a Copy button; the QR button on every file row and on the Release page, Source .zip and Repository links loads that link into the same panel  
- Featured panel: QR button next to the download button opens a scan card on click (closes on outside click or `Esc`, hidden on phones)  
- Footer: links to both maker profiles  
- Featured panel with previous / next arrows and a position counter; it steps through the apps left by the platform filter  
- App page: the same arrows move to the previous / next app in the filtered list  
- Left / Right arrow keys do the same on both views when no text field is focused  
- App page: one download button per platform, version list, Stable / Pre-release filter, release notes, full file list  
- Search across names, descriptions, platforms and version tags (`/` to focus, `Esc` to clear or go back)  
- Platform filter  
- Sync button: rechecks GitHub now, ignoring the 15 minute cache  
- Settings: Auto / Light / Dark theme, Match my device, GitHub token  
- No CDN and no third-party requests: fonts, icons and the QR encoder ship with the site; only `api.github.com` is called  
- Offline: `sw.js` (cache `shelf-9`) caches the site files (code network-first, `images/` and `fonts/` cache-first with background refresh) and the last GitHub data is kept in `localStorage`  
**GitHub token**  
- Optional. Raises the GitHub limit from 60 to 5,000 requests an hour  
- A fine-grained token with read-only access to public repositories is enough  
- Stored unencrypted in this browser's `localStorage` under `gh-token` and sent only to `api.github.com`  
- If GitHub rejects it, requests fall back to no token and the footer says so  
**Data**  
- Source: `api.github.com` — `/users/<owner>/repos`, `/repos/<repo>`, `/repos/<repo>/releases`, and `/rate_limit` once when a token is saved; `/repos/<repo>` is skipped when the owner listing already returned that repo  
- `localStorage` keys: `gh:<path>` (cached responses), `theme`, `detect`, `gh-token`, `gh-quota` (requests left and reset time, so the reserve holds across reloads)  
- Cached for 15 minutes with ETag revalidation; repos without releases are rechecked once a day, when pushed to, or on Sync with a token  
- Scan order: repos known to have releases (cached, bundled, tuned or listed in `repos`) are fetched first, then the rest in turn across owners, so one large account cannot use up the quota before the other is scanned  
- With 15 or fewer requests left, repos never seen with a release wait for a later sync; the footer shows how many are still to check  
- Bundled snapshot: shown at once on a first visit and whenever GitHub is limited or unreachable, so all six apps show before any GitHub request and the store is never empty; live data replaces it per repo as soon as it arrives  
- To refresh the snapshot, save `https://api.github.com/repos/<owner>/<repo>/releases?per_page=100` over the matching file in `snap/` and update `seeded`  
- Owners with more than 100 repos: only the 100 most recently pushed are scanned  
