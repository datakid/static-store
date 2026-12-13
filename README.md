# Shelf

Static download store imported from https://github.com/datakid/static-store (334f4a1, upstream snapshot). No build process. Serve `index.html` over HTTP(S); use `#/` for the store, `#/<repo-slug>` for an app and `#/<repo-slug>/<encoded-tag>` for a version. No deployment URL configured here.

## Catalog

`js/apps.js` configures the GitHub owners datakid and nickburser122, maker profiles, extra repositories, exclusions, snapshot list and display overrides. The store scans public non-fork, non-archived owner repos plus explicitly listed repos. `tune` keys use normalized owner/repo names. Available fields include name, about, more, stack, engine, hue, icon and pack.

`js/main.js` selects uploaded nonempty assets, ignores drafts and orders consistently versioned release lists by numeric version and mixed formats by publication date. Supported downloads include Windows EXE/MSI/MSIX/AppX and bundles, macOS DMG/PKG, Android APK and Linux AppImage/DEB/RPM/Flatpak/Snap/Arch packages. ZIP, 7z and TAR (including gzip, xz, zstd and bzip2 variants) need platform evidence in the filename or GitHub asset label plus app identity, packaging or architecture evidence, or a named pack override. A named app archive can also inherit an unambiguous OS from the release tag or title, or from a single native platform within the same release when there is packaging, architecture or version evidence. Android archives need an APK marker. Unmarked archives are deliberately not guessed. PS Tools prioritizes the named Windows ZIP over its loose EXE. Source files, signatures, debug builds and ambiguous or unsupported assets cannot qualify a release and may be listed under Other files. Platform filtering uses the latest compatible stable release, including when platforms ship separately. GitHub prereleases and preview tags never replace a stable version. A preview is eligible if no stable build exists for that platform, including in newly discovered repositories. The version rail shows supported platforms per release. File ranking favors configured bundles, universal builds and common CPU variants. Check the full file list for other architectures.

## Device and version behavior

Match my device starts with a visible OS filter. All shows the entire catalog without removing the saved preference. OS controls compatibility; browser-reported architecture is a ranking hint only. Distribution is not detected. The optional platform-only version filter starts enabled when an app has both compatible and incompatible versions. Explicit tag links take precedence. Mobile uses a native version picker. Selecting a tag adds a history entry, updates the complete package list, notes and QR target, and does not substitute another release if the tag is missing. Version search includes platform and package names. Filtering to another channel selects a matching result when needed.

Manual regression checks: use Linux matching and open `#/floe/v1.1.0-alpha.12` for the two DEB variants; switch to alpha.11 and check the filename, notes, QR target, reload and Back. Check `#/duckbench-2/v2.4.0-alpha.4` for AppImage and `#/ps-tools/v4.0.1` for the Windows ZIP. Checksums should only appear under Other files. Check `#/floe/invalid` for an unavailable notice. Browser and physical-device checks remain outstanding.

## Interface

The shared icon transition from 438d494 now follows the originating card or featured shelf icon. Same-app version changes bypass the flight. Reduced motion skips it; browsers without View Transitions use a subtle return fade. Desktop Chromium checks covered all six bundled cards, browser Back, scroll restoration and the featured icon using bundled data. Physical device checks remain outstanding.

Glass shelf, compact icon-led cards, reserved loading space, keyed updates for cards, versions and detail panels, cached QR generation, local Geist fonts, light/dark preferences, floating toolbar, search (`/`), platform filters, swipe and arrow navigation, version rail and reduced motion support. `js/icons.js` provides inline SVG icons; unknown apps use SVG monograms. Original JPEGs are retained as unused source assets. `js/qr.js` encodes links locally as SVG. Open the featured QR or enlarge the version page QR to scan or copy. File-level QR buttons update the scan panel.

## Storage and limits

GitHub REST responses are cached in localStorage under `gh:<path>` with ETag revalidation and a 15-minute TTL. Empty repos may be skipped for a day. `gh-quota` tracks rate limits. Known apps take priority over discovery, with unchecked repositories first within priority tiers. Automatic scans reserve 15 requests for higher priority work. Manual sync can use that reserve and rechecks empty repositories. Scans are bounded at ten pages of 100 per owner and per release list, subject to quota. `theme` and `detect` hold preferences. The optional read-only GitHub token is stored unencrypted as `gh-token` in the browser and sent to api.github.com. Remove it in settings on shared devices. `sw.js` caches the shell and bundled snapshots under `shelf-14`. Release cache schema 2 uses the same storage keys. Older entries are reconciled with the bundled tags before revalidation. Partial scans keep previously displayed repos missing from the scan.

Bundled `snap/<owner>__<repo>.json` files provide initial data. Refresh from `https://api.github.com/repos/<owner>/<repo>/releases?per_page=100` and update `seeded` in `js/apps.js`.

Classification relies on GitHub metadata, not binary or archive inspection. Review new package naming conventions and add explicit overrides for unusual builds. Check QR scanning on physical devices and measure LCP, CLS and INP under production traffic. No live deployment or field measurements have been performed here.
