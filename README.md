# Shelf

Static download store imported from https://github.com/datakid/static-store (438d494). No build process. Serve `index.html` over HTTP(S); use `#/` for the store, `#/<repo-slug>` for an app and `#/<repo-slug>/<encoded-tag>` for a version. No deployment URL configured here.

## Catalog

`js/apps.js` configures the GitHub owners datakid and nickburser122, maker profiles, extra repositories, exclusions, snapshot list and display overrides. The store scans public non-fork, non-archived owner repos plus explicitly listed repos. `tune` keys use normalized owner/repo names. Available fields include name, about, more, stack, engine, hue, icon and pack.

`js/main.js` selects uploaded nonempty assets, ignores drafts and ranks eligible releases by publication date. Supported downloads include Windows EXE/MSI/MSIX/AppX and bundles, macOS DMG/PKG, Android APK and Linux AppImage/DEB/RPM/Flatpak/Snap/Arch packages. ZIP and TAR (including gzip, xz, zstd and bzip2 variants) need platform evidence in the filename or GitHub asset label plus app identity, packaging or architecture evidence, or a named pack override. Android archives need an APK marker. Unmarked archives are deliberately not guessed. PS Tools prioritizes the named Windows ZIP over its loose EXE. Source files, signatures, debug builds and ambiguous or unsupported assets cannot qualify a release and may be listed under Other files. Platform filtering uses the latest compatible stable release, including when platforms ship separately. GitHub prereleases and preview tags never replace a stable version. A preview is eligible if no stable build exists for that platform, including in newly discovered repositories. The version rail shows supported platforms per release. File ranking favors configured bundles, universal builds and common CPU variants. Check the full file list for other architectures.

## Interface

Glass shelf, compact icon-led cards, reserved loading space, deferred QR generation, local Geist fonts, light/dark preferences, floating toolbar, search (`/`), platform filters, swipe and arrow navigation, version rail and reduced motion support. `js/icons.js` provides inline SVG icons; unknown apps use SVG monograms. Original JPEGs are retained as unused source assets. `js/qr.js` encodes links locally as SVG. Open the featured QR or enlarge the version page QR to scan or copy. File-level QR buttons update the scan panel.

## Storage and limits

GitHub REST responses are cached in localStorage under `gh:<path>` with ETag revalidation and a 15-minute TTL. Empty repos may be skipped for a day. `gh-quota` tracks rate limits. Known apps take priority over discovery, with unchecked repositories first within priority tiers. Automatic scans reserve 15 requests for higher priority work. Manual sync can use that reserve and rechecks empty repositories. Scans are bounded at ten pages of 100 per owner and per release list, subject to quota. `theme` and `detect` hold preferences. The optional read-only GitHub token is stored unencrypted as `gh-token` in the browser and sent to api.github.com. Remove it in settings on shared devices. `sw.js` caches the shell under `shelf-11`.

Bundled `snap/<owner>__<repo>.json` files provide initial data. Refresh from `https://api.github.com/repos/<owner>/<repo>/releases?per_page=100` and update `seeded` in `js/apps.js`.

Classification relies on GitHub metadata, not binary or archive inspection. Review new package naming conventions and add explicit overrides for unusual builds. Check QR scanning on physical devices and measure LCP, CLS and INP under production traffic. No live deployment or field measurements have been performed here.
