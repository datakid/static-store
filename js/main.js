(() => {
  const CFG = window.STORE;
  const API = 'https://api.github.com/';
  const TTL = 9e5;
  const DAY = 864e5;
  const KEEP = 15;
  const PLAT = { windows: 'Windows', macos: 'macOS', linux: 'Linux', android: 'Android', other: 'Other files' };
  const KNOWN = ['windows', 'macos', 'linux', 'android'];
  const PACKAGES = {
    windows: ['.exe', '.msi', '.msix', '.msixbundle', '.appx', '.appxbundle'],
    macos: ['.dmg', '.pkg'],
    linux: ['.appimage', '.deb', '.rpm', '.flatpak', '.flatpakref', '.snap', '.pkg.tar.zst', '.pkg.tar.xz', '.pkg.tar.gz', '.appimage.zst', '.appimage.gz', '.run', '.flatpakbundle'],
    android: ['.apk']
  };
  const ARCHIVES = ['.zip', '.7z', '.tar.gz', '.tgz', '.tar.xz', '.txz', '.tar.bz2', '.tbz2', '.tar.zst', '.tzst', '.tar', '.tar.lz4', '.tar.bz', '.tbz'];
  const RANK = [...Object.values(PACKAGES).flat(), ...ARCHIVES];
  const ARROW = { '-1': 'M19 12H5m6-6-6 6 6 6', 1: 'M5 12h14m-6-6 6 6-6 6' };
  const MODES = ['auto', 'light', 'dark'];
  const G = {
    windows: '<path d="M3 5.4 10.6 4.3v7.2H3zM11.6 4.2 21 2.9v8.6h-9.4zM3 12.5h7.6v7.2L3 18.6zM11.6 12.5H21v8.6l-9.4-1.3z"/>',
    macos: '<path d="M16.4 12.6c0-2 1.6-3 1.7-3c-.9-1.4-2.4-1.6-2.9-1.6c-1.2-.1-2.4.7-3 .7s-1.6-.7-2.6-.7c-1.3 0-2.6.8-3.3 2c-1.4 2.4-.4 6 1 8c.7 1 1.5 2.1 2.5 2c1 0 1.4-.6 2.6-.6s1.5.6 2.6.6s1.8-1 2.4-2c.8-1.1 1.1-2.2 1.1-2.2s-2.1-.8-2.1-3.2zM14.5 6.4c.6-.7 1-1.7.9-2.7c-.9 0-1.9.6-2.5 1.3c-.6.6-1 1.6-.9 2.6c1 .1 1.9-.5 2.5-1.2z"/>',
    linux: '<path fill-rule="evenodd" d="M12 2.8c-2.1 0-3.5 1.7-3.5 4 0 1.7-.7 2.8-1.7 4.4C5.7 13.1 5 14.9 5 16.9c0 2.6 2.7 4.3 7 4.3s7-1.7 7-4.3c0-2-.7-3.8-1.8-5.7-1-1.6-1.7-2.7-1.7-4.4 0-2.3-1.4-4-3.5-4zM12 10.4c1.6 0 3 2.4 3 5.2 0 1.9-1.3 2.9-3 2.9s-3-1-3-2.9c0-2.8 1.4-5.2 3-5.2z"/>',
    android: '<path fill-rule="evenodd" d="M4.5 17.5a7.5 7.5 0 0 1 15 0zM8.5 14a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm5 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0z"/><path d="M8 11.5 6.5 9M16 11.5 17.5 9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  };
  const S = { q: '', plat: null, host: null, open: null, tag: null, chan: 'all', vq: '', ready: false, busy: false, next: false, y: 0, pick: null, dir: 0, foc: 0 };
  const net = { ok: 0, fail: 0, wait: 0, t: 0, until: 0, reset: 0, out: 0, left: Infinity, cap: 0, bad: false };
  let APPS = [], VIS = [], sig = '', shown = '', mode = 'auto';

  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lc = s => String(s).toLowerCase();
  const slug = s => lc(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const title = s => s.replace(/[-_.]+/g, ' ').trim().replace(/\b[a-z]/g, c => c.toUpperCase());
  const norm = s => lc(s).split('/').map(slug).join('/');
  const TUNE = Object.fromEntries(Object.entries(CFG.tune || {}).map(([k, v]) => [norm(k), v]));
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} }
  };
  const token = () => store.get('gh-token') || '';
  const SEED = CFG.seed || [];
  const SEEDT = Math.min(Date.parse(CFG.seeded) || 0, Date.now() - TTL);
  const SNAP = {};
  try { const [l, t] = JSON.parse(store.get('gh-quota')); if (t > Date.now()) Object.assign(net, { left: l, reset: t, until: l ? 0 : t }); } catch {}
  const rkey = r => `repos/${r}/releases?per_page=100`;
  const has = r => { try { return !!JSON.parse(store.get('gh:' + rkey(r)) || SNAP[lc('gh:' + rkey(r))] || null)?.d?.some(x => x.assets?.length); } catch { return false; } };
  const mq = matchMedia('(prefers-color-scheme:dark)');
  const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const date = d => d ? fmt.format(new Date(d)) : '';
  const stamp = t => {
    const d = new Date(t), hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? hm : `${date(d)} ${hm}`;
  };
  const size = b => b > 1048576 ? (b / 1048576).toFixed(b > 104857600 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const arch = n => /universal/i.test(n) ? 'universal' : /arm[-_]?64|aarch64/i.test(n) ? 'arm64' : /x86[-_]64|x64|amd64/i.test(n) ? 'x64' : /armeabi|armv7|armhf/i.test(n) ? 'arm' : /x86|i[3-6]86|ia32/i.test(n) ? 'x86' : /riscv64/i.test(n) ? 'riscv64' : '';
  const rank = a => { const i = PACKAGES[a.p]?.indexOf(ext(a.n)); return i >= 0 ? i : 10; };
  const preference = a => {
    const cpu = arch(a.n);
    const target = (S.host === a.p && S.cpu) || (['windows', 'linux'].includes(a.p) ? 'x64' : 'arm64');
    return (a.k ? 100 : 0) + (cpu === 'universal' ? 30 : !cpu ? 15 : cpu === target ? 28 : 0) + (/\bfull\b/i.test(slug(a.n)) ? 3 : 0) - rank(a);
  };
  const byRank = (x, y) => x.p === 'other' ? x.n.localeCompare(y.n) : preference(y) - preference(x) || y.s - x.s || x.n.localeCompare(y.n);
  const ext = n => RANK.find(x => lc(n).endsWith(x)) || lc(n).match(/\.[a-z0-9]+$/)?.[0] || '';
  const latestOf = app => {
    return app.byPlatform[S.plat || S.host] || app.recommended[0];
  };
  const glyph = p => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${G[p]}</svg>`;
  const ICONS = window.ICONS || {};
  const ico = app => ICONS[app.icon]
    ? `<span class="ico art" aria-hidden="true"><svg viewBox="0 0 64 64">${ICONS[app.icon]}</svg></span>`
    : `<span class="ico art" style="--h:${app.hue}" aria-hidden="true"><svg viewBox="0 0 64 64"><rect width="64" height="64" fill="hsl(${app.hue} 54% 40%)"/><circle cx="10" cy="4" r="42" fill="white" opacity=".1"/><text x="32" y="42" font-size="28" font-weight="650" text-anchor="middle" fill="white">${esc(app.mono)}</text></svg></span>`;
  const GH = '<svg class="g" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.2-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>';
  const qrb = (u, t) => `<button class="qrb" data-qr="${esc(u)}" data-ql="${esc(t)}" title="QR and copy link" aria-label="QR code and link for ${esc(t)}">${QRI}</button>`;
  const QRI = '<svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 17v3h-3M14 20h.01M20 14h.01"/></svg>';
  const QRC = {};
  const code = u => QRC[u] ??= (window.QR && window.QR(u)) || '';
  const CAP = '<small>Scan with your phone</small>';

  const MAKERS = CFG.makers || [];
  const maker = repo => MAKERS.find(m => lc(m.user) === lc(repo.split('/')[0]));
  const COPY = '<svg class="s ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><svg class="s cp" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
  const nav = (i, n) => n > 1 ? `<span class="nav">${[-1, 1].map(d => `<button class="tool" data-go="${d}" aria-label="${d < 0 ? 'Previous' : 'Next'} app" data-tip="${d < 0 ? 'Previous' : 'Next'} app"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW[d]}"/></svg></button>`).join(`<span class="label">${i + 1} / ${n}</span>`)}</span>` : '';
  const refocus = el => { if (S.foc) el.querySelector(`[data-go="${S.foc}"]`)?.focus({ preventScroll: true }); S.foc = 0; };
  const mono = s => {
    const w = s.replace(/([a-z])([A-Z])/g, '$1 $2').match(/[A-Za-z0-9]+/g) || ['?'];
    return (w[0][0] + (w.length > 1 ? w.at(-1)[0] : '')).toUpperCase();
  };

  const brief = s => {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    s = (s.match(/^.*?[.!?](?=\s|$)/)?.[0] || s).replace(/[.!\s]+$/, '');
    return s.length > 64 ? s.slice(0, 64).replace(/\s+\S*$/, '') + '…' : s;
  };

  function classify(a, repo, tune, release) {
    const n = slug(a.n.replace(/appimage/gi, 'appimage').replace(/([a-z])([A-Z])/g, '$1-$2'));
    const plain = slug(a.n);
    const identity = [repo.split('/')[1], tune.name].filter(Boolean).map(slug).filter(s => s.length >= 3);
    const residue = identity.reduce((v, word) => v.replace(new RegExp(`\\b${word}\\b`, 'g'), ''), n);
    const meta = slug(a.label || '');
    a.k = 0;
    const suffix = ext(a.n);
    if (!RANK.includes(suffix) || !(a.s > 0) || !/^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\//i.test(a.u)) return 'other';
    if (/\b(ios|iphone|freebsd|openbsd|netbsd|android-test|deltas|patches|dbg|debuginfo|dbgsym|devel|headers|symbols|syms|sbom|sig|signatures?|locales?|translations?|themes?|fonts?|icons?|images?|screenshots?|data-set|datasets?|models?|bindings|toolchain|runtime|web|wasm|logs?|reports?|fixtures?|templates?|maps?|licenses?|source(code)?|sources|src|symbols?|pdb|debug|dsym|unsigned|uninstall(er)?|update(r)?|delta|patch|checksums?|sha256|sdk|docs?|examples?|samples?|assets?|resources?|plugins?|drivers?|tests?|androidtest|mapping|libraries|deps|dependencies|backup|firmware|cli|libs?|localization|extras?|metadata|configs?|cache|dataset|wallpapers?|manual|documentation|changelog|helper|crashpad|redist|redistributable|bootstrapper-only|unins\d*|updaters|testdata|devtools|debugsource)\b/.test(residue)) return 'other';
    if (/\b(androidtest|sourcemaps?|sourcecode|dsym|checksums?|sha\d+|src|nosrc|testdata|debugsymbols)\b/.test(plain)) return 'other';
    if (/\b(source(code)?|sources|src|debug|symbols|checksums?|documentation|sdk|patch|updater|dependencies|translations?|headers|fixtures?|resources?|logs?)\b/.test(meta)) return 'other';
    const archive = ARCHIVES.includes(suffix);
    const label = archive ? meta : '';
    if (archive && /\b(benchmarks?|results?|metrics|coverage|profiling|traces?|scores?|corpus|tools-only|portable-data|logs?|test|assets?|resources?|translations?|fixtures?|examples?|samples?|themes?|icons?|fonts?|models?|docs?|plugins?|dependencies|patch|delta|libraries|lib|pdb)\b/.test(`${plain} ${label}`)) return 'other';
    const markers = `${n} ${plain} ${label}`.replace(/\b(linux|win(?:dows)?|macos|darwin)(?=x64|amd64|arm64|aarch64|x86)/g, '$1-');
    const hints = [
      /\b(win(dows)?(32|64|10|11)?|winx64|winarm64|mingw\d*|msvc|exe|msi|msix|appx)\b/.test(markers) && 'windows',
      /\b(mac(-?os(x)?)?|osx|darwin|apple-silicon|dmg)\b/.test(markers) || /\.app\.(zip|tar\.|tgz|tar$)/i.test(a.n) ? 'macos' : null,
      /\b(linux(32|64|gnu|musl)?|ubuntu\d*|debian\d*|fedora\d*|archlinux|linuxmint|linuxmint\d+|rhel\d*|alpine|musl|appimage|rpm|deb|flatpak|opensuse|centos|gnu-linux|manjaro|pop-os|linuxdesktop|linuxapp|appimagetar|linuxmint|nixos|redhat|kubuntu|steamos)\b/.test(markers) ? 'linux' : null,
      /\b(android|apks?)\b/.test(markers) && 'android'
    ].filter(Boolean);
    if (hints.length > 1) return 'other';
    if (!ARCHIVES.includes(suffix)) {
      const kind = KNOWN.find(p => PACKAGES[p].includes(suffix));
      return hints.length && hints[0] !== kind ? 'other' : kind;
    }
    const compact = s => slug(s).replaceAll('-', '');
    const stem = a.n.slice(0, -suffix.length);
    const named = [repo.split('/')[1], tune.name].some(s => s && compact(s).length >= 2 && compact(stem).includes(compact(s)));
    if (/\b(data|database|content|media|payload|lib64|static|shared)\b/.test(plain.replace(slug(repo.split('/')[1]), ''))) return 'other';
    const bundle = /\b(app|desktop|portable|installer|setup|binaries|binary|bin|gui|launcher|release|bundle|exe|msi|dmg|apk|deb|rpm|flatpak|appimage)\b/.test(markers);
    const embedded = /\.(appimage|deb|rpm|flatpak|exe|msi|dmg|app|apk)$/i.test(stem);
    const platformBuild = hints.length && arch(stem) && !/\b(cache|tools|support|media|content|engine|modules?|packages?|pack|assets|testfiles|plugins?)\b/.test(residue);
    if (!named && !bundle && !embedded && !platformBuild) return 'other';
    const pack = named && KNOWN.includes(tune.pack) ? tune.pack : null;
    let target = hints[0] || pack;
    if (!target && named && release) {
      const context = slug(`${release.tag} ${release.name || ''}`);
      const platforms = [ /\b(win(dows)?(32|64)?|winx64)\b/, /\b(macos|osx|darwin)\b/, /\b(linux|appimage|ubuntu|debian|fedora)\b/, /\bandroid\b/ ];
      const matches = KNOWN.filter((p, i) => platforms[i].test(context));
      if (matches.length === 1) target = matches[0];
    }
    if (!target && named && (bundle || arch(stem) || /\d+\.\d+/.test(stem))) {
      const siblings = new Set(release.assets.filter(x => !ARCHIVES.includes(ext(x.n))).map(x => classify(x, repo, tune, release)).filter(p => KNOWN.includes(p)));
      if (siblings.size === 1) target = [...siblings][0];
    }
    if (!target || (target === 'android' && !/\b(apk|apks)\b/.test(markers))) return 'other';
    if (!hints.length && pack === 'windows' && norm(repo) === 'datakid/ps-tools' && !/^ps[-_. ]?tools(?:[-_. ]+(?:v?\d+|x64|x86|win(?:dows)?|portable|full|release|arm64))*$/i.test(stem)) return 'other';
    a.k = Number(target === pack);
    return target;
  }

  const sniff = () => {
    const os = navigator.userAgentData?.platform;
    if (os && KNOWN.includes(lc(os))) return lc(os);
    const s = `${os || ''} ${navigator.platform || ''} ${navigator.userAgent}`;
    return /android/i.test(s) ? 'android' : /iphone|ipad|ipod/i.test(s) || (/mac/i.test(s) && navigator.maxTouchPoints > 1) ? null : /mac/i.test(s) ? 'macos' : /\bwin/i.test(s) ? 'windows' : /linux|ubuntu|debian|fedora/i.test(s) && !/cros/i.test(s) ? 'linux' : null;
  };

  const best = r => {
    const files = r.assets.filter(a => KNOWN.includes(a.p));
    const kinds = [...new Set(files.map(a => a.p))];
    const want = S.plat || S.host || (kinds.length === 1 ? kinds[0] : null);
    return want ? files.filter(a => a.p === want).sort(byRank)[0] : null;
  };

  const quota = r => {
    const left = r.headers.get('x-ratelimit-remaining');
    if (left == null) return;
    net.left = Math.min(net.left, +left);
    net.cap = +r.headers.get('x-ratelimit-limit') || 0;
    net.reset = r.headers.get('x-ratelimit-reset') * 1000 || 0;
    store.set('gh-quota', JSON.stringify([net.left, net.reset]));
    if ((r.status === 403 || r.status === 429) && +left === 0) net.until = r.headers.get('x-ratelimit-reset') * 1000;
  };

  async function gh(path, slim, o = {}) {
    const key = 'gh:' + path, tk = token();
    let c = null;
    try { c = JSON.parse(store.get(key)); } catch {}
    if (SNAP[lc(key)] && (!c?.d?.length || c.t < SEEDT || c.schema !== 2)) {
      const seed = JSON.parse(SNAP[lc(key)]);
      const tags = new Set(seed.d.map(r => r.tag));
      if (Array.isArray(c?.d)) seed.d.push(...c.d.filter(r => r.tag && !tags.has(r.tag)));
      c = seed;
    }
    const age = c ? Date.now() - c.t : Infinity;
    const keep = () => { if (c) net.t = Math.max(net.t, c.t); return c ? c.d : null; };
    if (o.stale) return keep();
    const fresh = c && !o.force && age < TTL;
    const idle = c && o.mark && c.m === o.mark && !c.d?.length && age < DAY && !o.force;
    if (fresh || idle) return keep();
    if (net.until > Date.now()) { net.fail++; return keep(); }
    if (o.low && net.left - net.out <= (o.force ? 0 : KEEP)) { net.wait++; return keep(); }
    const save = v => { v.schema = 2; store.set(key, JSON.stringify(v)); net.ok++; net.t = Date.now(); return v.d; };
    const call = auth => fetch(API + path, { signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(25000) : undefined, headers: { Accept: 'application/vnd.github+json', ...(c?.e ? { 'If-None-Match': c.e } : {}), ...(auth && tk ? { Authorization: 'Bearer ' + tk } : {}) } });
    net.out++;
    try {
      let r = await call(true);
      if (r.status === 401 && tk) { net.bad = true; r = await call(false); }
      quota(r);
      if (r.status === 304 && c) return save({ ...c, t: Date.now(), m: o.mark });
      if (r.status === 404) return save({ t: Date.now(), m: o.mark, d: null });
      if (!r.ok) throw r.status;
      return save({ t: Date.now(), e: r.headers.get('etag'), m: o.mark, d: slim(await r.json()) });
    } catch {
      net.fail++;
      return keep();
    } finally {
      net.out--;
    }
  }

  async function pool(items, fn) {
    const out = [];
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(6, items.length) }, async () => {
      while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
    }));
    return out;
  }

  const slimRepo = r => ({ repo: r.full_name, about: r.description, pushed: r.pushed_at });
  const slimRepos = d => d.filter(r => !r.fork && !r.archived).map(slimRepo);
  const slimReleases = d => d.map(r => r.draft || !r.assets?.some(a => RANK.includes(ext(a.name))) ? { draft: true } : ({
    tag: r.tag_name, name: r.name, pre: r.prerelease, date: r.published_at || r.created_at,
    body: r.body, url: r.html_url, zip: r.zipball_url,
    assets: r.assets.filter(a => a.state === 'uploaded' && a.size > 0).map(a => ({ n: a.name, label: a.label, s: a.size, c: a.download_count, u: a.browser_download_url }))
  }));

  async function prime() {
    await Promise.all(SEED.map(async repo => {
      const key = 'gh:' + rkey(repo);
      const cached = store.get(key);
      if (cached) {
        try {
          const saved = JSON.parse(cached);
          if (saved.schema === 2 && saved.t >= SEEDT && saved.d?.some(row => row.assets?.length)) return;
        } catch {}
      }
      try {
        const r = await fetch(`snap/${repo.replace('/', '__')}.json`);
        if (r.ok) SNAP[lc(key)] = JSON.stringify({ t: SEEDT, d: slimReleases(await r.json()) });
      } catch {}
    }));
  }

  function fair(repos, lead) {
    const tiers = [new Map(), new Map()];
    for (const r of repos) {
      const m = tiers[lead(r) ? 0 : 1], k = lc(r.repo.split('/')[0]);
      m.set(k, [...(m.get(k) || []), r]);
    }
    return tiers.flatMap(m => {
      const rows = [...m.values()], out = [];
      for (let i = 0; rows.some(x => i < x.length); i++) for (const x of rows) if (i < x.length) out.push(x[i]);
      return out;
    });
  }

  async function collect(o) {
    const own = CFG.owners || [], one = CFG.repos || [];
    const mine = await Promise.all(own.map(async n => {
      const path = `users/${n}/repos?per_page=100&sort=pushed`;
      const rows = [];
      for (let i = 1; i <= 10; i++) {
        const batch = await gh(path + (i > 1 ? `&page=${i}` : ''), data => slimRepos(data).concat(data.length === 100 ? [{ next: true }] : []), { ...o, low: i > 1 });
        if (!batch) return rows.length ? rows : null;
        rows.push(...batch.filter(x => x.repo));
        if (!batch.at(-1)?.next) break;
      }
      return rows;
    }));
    const got = new Set(mine.flat().filter(Boolean).map(r => lc(r.repo)));
    const lists = [...mine, ...await Promise.all(one.map(r => got.has(lc(r)) ? [] : gh('repos/' + r, d => [slimRepo(d)], o)))];
    const spare = SEED.filter(r => !got.has(lc(r))).map(repo => ({ repo }));
    const seen = new Set((CFG.hide || []).map(lc));
    const all = [...lists.flat(), ...spare].filter(r => r && !seen.has(lc(r.repo)) && seen.add(lc(r.repo)));
    const lead = new Set(all.filter(r => TUNE[norm(r.repo)] || one.some(x => lc(x) === lc(r.repo)) || has(r.repo)).map(r => r.repo));
    const checked = new Map(all.map(r => [r.repo, !!store.get('gh:' + rkey(r.repo))]));
    const repos = fair(all, r => lead.has(r.repo)).sort((a, b) => Number(lead.has(b.repo)) - Number(lead.has(a.repo)) || Number(checked.get(a.repo)) - Number(checked.get(b.repo)));
    const rels = await pool(repos, async r => {
      const options = { ...o, mark: r.pushed, low: !lead.has(r.repo) };
      const rows = await gh(rkey(r.repo), slimReleases, options);
      if (!rows) return null;
      for (let i = 2; i <= 10 && rows.length === (i - 1) * 100; i++) {
        const batch = await gh(`${rkey(r.repo)}&page=${i}`, slimReleases, { ...options, low: true });
        if (!batch?.length) break;
        rows.push(...batch);
      }
      return rows.filter(row => !row.draft);
    });
    return repos.map((r, i) => ({ repo: r.repo, about: r.about, rel: rels[i] })).filter(a => a.rel?.length);
  }

  const numeric = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  const version = tag => tag.match(/^(?:v|release[-_])?(\d+(?:\.\d+){1,3})(?:[-_]([^+]+))?(?:\+.*)?$/i);
  function newest(a, b) {
    const x = version(a.tag), y = version(b.tag);
    if (x && y) {
      const cmp = numeric.compare(y[1], x[1]) || Number(a.pre) - Number(b.pre) || numeric.compare(y[2] || '', x[2] || '');
      if (cmp) return cmp;
    }
    return Date.parse(b.date) - Date.parse(a.date) || numeric.compare(b.tag, a.tag);
  }

  function shape(data) {
    const ids = new Set();
    const order = repo => SEED.includes(repo) ? SEED.indexOf(repo) : SEED.length;
    return [...data].sort((a,b) => order(a.repo) - order(b.repo) || a.repo.localeCompare(b.repo)).map(r => {
      const [owner, raw] = r.repo.split('/'), t = TUNE[norm(r.repo)] || {};
      const tags = new Set();
      const rel = r.rel.filter(x => {
        if (!x.tag || !Date.parse(x.date)) return false;
        x.pre = !!x.pre || /(?:^|[^a-z])(alpha|beta|nightly|preview|canary|dev|snapshot|rc|experimental|test)\d*(?:$|[^a-z])/i.test(`${x.tag} ${x.name || ''}`);
        for (const a of x.assets) a.p = classify(a, r.repo, t, x);
        x.platforms = KNOWN.filter(p => x.assets.some(a => a.p === p));
        if (!x.platforms.length || tags.has(x.tag)) return false;
        tags.add(x.tag);
        return true;
      });
      if (rel.every(x => version(x.tag))) rel.sort(newest);
      else rel.sort((a,b) => Date.parse(b.date) - Date.parse(a.date) || numeric.compare(b.tag, a.tag));
      const stable = rel.filter(x => !x.pre);
      const recommended = stable.length ? stable : rel;
      if (!recommended.length) return null;
      let id = slug(raw) || slug(owner) || 'app';
      if (ids.has(id)) id = slug(r.repo);
      while (ids.has(id)) id += '-2';
      ids.add(id);
      const app = { id, repo: r.repo, rel, recommended, name: t.name || title(raw), about: t.about ?? brief(r.about), more: t.more, stack: t.stack, engine: t.engine, icon: t.icon, zoom: t.zoom };
      app.hue = t.hue ?? [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
      app.mono = mono(app.name);
      const files = rel.flatMap(x => x.assets);
      app.byPlatform = {};
      for (const p of KNOWN) {
        const supports = x => x.platforms.includes(p);
        const release = stable.find(supports) || rel.find(supports);
        if (release) app.byPlatform[p] = release;
      }
      app.platforms = Object.keys(app.byPlatform);
      app.gets = files.reduce((n, a) => n + (a.p === 'other' ? 0 : a.c || 0), 0);
      return app;
    }).filter(Boolean).sort((x, y) => new Date(latestOf(y).date) - new Date(latestOf(x).date));
  }

  function md(src) {
    const inline = s => esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    let out = '', ul = false, tb = false;
    for (const line of src.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
      const li = line.match(/^\s*[-*+]\s+(.*)/), h = line.match(/^#{1,6}\s+(.*)/);
      if (li) { out += (ul ? '' : '<ul>') + `<li>${inline(li[1])}</li>`; ul = true; continue; }
      if (ul) { out += '</ul>'; ul = false; }
      if (/^\s*\|.*\|\s*$/.test(line)) {
        if (!/^[\s|:-]+$/.test(line)) out += (tb ? '' : '<div class="tbl"><table>') + `<tr>${line.trim().slice(1, -1).split('|').map(c => `<td>${inline(c.trim())}</td>`).join('')}</tr>`, tb = true;
        continue;
      }
      if (tb) { out += '</table></div>'; tb = false; }
      if (h) out += `<h4>${inline(h[1])}</h4>`;
      else if (line.trim()) out += `<p>${inline(line)}</p>`;
    }
    return out + (ul ? '</ul>' : '') + (tb ? '</table></div>' : '');
  }

  const list = $('#list'), q = $('#q'), home = $('#home'), page = $('#page'), hero = $('#hero'), empty = $('#empty'), prefs = $('#prefs'), det = $('#detect'), syncBtn = $('#sync');

  function icon() {
    const d = mode === 'auto' ? mq.matches : mode === 'dark';
    const [b, i, a] = d ? ['#2a2130', '#efe9da', '#7fcbb3'] : ['#f3efe3', '#2f2333', '#3f9a82'];
    $('#icon').href = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${b}"/><rect x="8" y="9" width="4" height="13.5" rx="1.2" fill="${i}"/><rect x="13.5" y="12" width="4" height="10.5" rx="1.2" fill="${a}"/><rect x="20.5" y="10" width="4" height="12.5" rx="1.2" fill="${i}" transform="rotate(-12 20.5 22.5)"/><rect x="6" y="23.5" width="20" height="2.5" rx="1.25" fill="${i}"/></svg>`);
  }

  function patch(root, html, preserve = '') {
    const template = document.createElement('template');
    template.innerHTML = html;
    const key = node => {
      if (node.nodeType !== 1) return node.nodeName;
      const id = node.dataset.p ?? node.dataset.c ?? node.dataset.qp ?? node.dataset.tag ?? (node.localName === 'option' ? node.value : null) ?? (node.localName === 'li' ? node.firstElementChild?.dataset.tag : '');
      return `${node.nodeName}:${node.classList[0] || ''}:${id || ''}`;
    };
    function reconcile(parent, source) {
      let current = parent.firstChild;
      for (const next of [...source.childNodes]) {
        if (!current) { parent.append(next); continue; }
        if (key(current) !== key(next)) {
          const found = [...parent.childNodes].find(n => n !== current && (current.compareDocumentPosition(n) & 4) && key(n) === key(next));
          if (!found) { parent.insertBefore(next, current); continue; }
          parent.insertBefore(found, current);
          current = found;
        }
        const old = current;
        current = old.nextSibling;
        if (old.isEqualNode(next)) continue;
        if (old.nodeType !== 1) { old.nodeValue = next.nodeValue; continue; }
        if (preserve && old.matches(preserve)) continue;
        for (const a of [...old.attributes]) if (!next.hasAttribute(a.name)) old.removeAttribute(a.name);
        for (const a of next.attributes) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
        if (old.matches('input.vq') && old.value !== S.vq) old.value = S.vq;
        reconcile(old, next);
      }
      while (current) { const node = current; current = node.nextSibling; node.remove(); }
    }
    reconcile(root, template.content);
  }

  function cell(app) {
    const r = latestOf(app), a = best(r), b = $('.quick', app.li);
    const platforms = $('.plats', app.li);
    const p = S.plat || S.host;
    const visible = p && app.platforms.includes(p) ? [p] : app.platforms;
    patch(platforms, visible.map(x => `<span title="${PLAT[x]}"${x === p ? ' data-active' : ''}>${glyph(x)}</span>`).join('') + (visible.length === 1 ? `<b>${PLAT[visible[0]]}</b>` : ''));
    $('.ver', app.li).textContent = `${r.tag}${r.pre ? ' · Pre' : ''}`;
    b.title = a ? a.n : app.name;
    b.href = a ? a.u : '#/' + app.id;
    b.textContent = a && !r.pre ? 'Get' : 'View';
    b.classList.toggle('download', !!a && !r.pre);
    if (r.pre) b.href = `#/${app.id}/${encodeURIComponent(r.tag)}`;
    b.setAttribute('aria-label', a && !r.pre ? `Download ${app.name} ${r.tag} for ${PLAT[a.p]}` : `View ${app.name}`);
  }

  function feature() {
    const n = VIS.length, i = Math.max(0, VIS.findIndex(x => x.id === S.pick)), a = VIS[i];
    if (!a || hero.hidden) return;
    const b = n > 1 ? VIS[(i + n - 1) % n] : null, c = n > 2 ? VIS[(i + 1) % n] : null;
    const r = latestOf(a), f = best(r), to = `#/${a.id}`;
    const stand = (x, cls) => x ? `<a class="${cls}" href="#/${x.id}" title="${esc(x.name)}" aria-label="${esc(x.name)}">${ico(x)}</a>` : '';
    hero.classList.remove('loading');
    hero.style.setProperty('--h', a.hue);
    const qp = `<button class="more qr-open" data-send="${a.id}" aria-haspopup="dialog" title="Scan or copy link" aria-label="QR code for ${esc(a.name)} ${esc(r.tag)}">${QRI}</button>`;
    const html = `<div class="step"><p class="label">${r.pre ? 'Pre-release' : i ? 'Released' : 'Latest release'} · ${date(r.date)}</p>${nav(i, n)}</div><div><h1><a href="${to}">${esc(a.name)}</a></h1>${
      a.about ? `<p class="lead">${esc(a.about)}</p>` : ''}<div class="acts">${
      f ? `<a class="cta" href="${esc(f.u)}">${glyph(f.p)}Get ${ARCHIVES.includes(ext(f.n)) ? ext(f.n).slice(1).toUpperCase() + ' · ' : ''}${esc(r.tag)} for ${PLAT[f.p]}</a><a class="more" href="${to}">All versions</a>${qp}`
        : `<a class="cta" href="${to}">View ${esc(r.tag)}</a><span class="plats">${a.platforms.map(glyph).join('')}</span>${qp}`
    }</div></div><div class="shelf">${stand(b, 'm')}${stand(a, 'l')}${stand(c, 'm lean')}</div>`;
    if (html === shown) return;
    shown = html;
    hero.style.setProperty('--d', S.dir);
    S.dir = 0;
    patch(hero, html);
    refocus(hero);
  }

  function panel(app) {
    const rel = app.rel, mixed = rel.some(r => r.pre) && rel.some(r => !r.pre);
    const pool = VIS.includes(app) ? VIS : APPS;
    page.style.setProperty('--h', app.hue);
    page.style.setProperty('--d', S.dir);
    S.dir = 0;
    const mk = maker(app.repo), own = app.repo.split('/')[0], spec = app.stack ? `<p class="spec"><span><i>Stack</i>${esc(app.stack)}</span>${app.engine ? `<span><i>Engine</i>${esc(app.engine)}</span>` : ''}</p>` : '';
    const target = S.plat || S.host;
    const compatible = target && app.byPlatform[target] && rel.some(r => !r.platforms.includes(target));
    const html = `<div class="step"><a class="back" href="#/"><svg class="s" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>All apps</a>${nav(pool.indexOf(app), pool.length)}</div><header class="phead">${ico(app)}<div><h1>${esc(app.name)}</h1>${
      app.more || app.about ? `<p>${esc(app.more || app.about)}</p>` : ''}<p class="meta">${app.platforms.map(p => `<span>${glyph(p)}${PLAT[p]}</span>`).join('')}${
      app.gets ? `<span>${app.gets.toLocaleString()} downloads</span>` : ''}</p>${spec}<p class="src"><a class="repo" href="https://github.com/${esc(app.repo)}" target="_blank" rel="noopener">${GH}<span>${esc(app.repo)}</span></a><a class="by" href="https://github.com/${esc(own)}" target="_blank" rel="noopener">by ${esc(own)}${mk ? `<em>${esc(mk.tag)}</em>` : ''}</a></p></div></header><div class="split"><aside class="rail"><h3 class="label">Versions</h3><select class="version-picker" aria-label="Choose version"></select>${compatible ? `<div class="chips"><button data-compatible aria-pressed="${!!S.compatible}">${glyph(target)}${PLAT[target]} only</button></div>` : ''}${
      rel.length > 6 ? `<input class="vq" type="search" placeholder="Filter versions" aria-label="Filter versions" value="${esc(S.vq)}">` : ''}${
      mixed ? `<div class="chips">${[['all', 'All'], ['stable', 'Stable'], ['pre', 'Pre-release']].map(([c, t]) => `<button data-c="${c}" aria-pressed="${S.chan === c}">${t}</button>`).join('')}</div>` : ''
    }<ol class="vers"></ol></aside><article class="rel"></article></div>`;
    patch(page, html, '.vers,.rel,.version-picker');
    refocus(page);
    rail(app);
    detail(app);
  }

  function matchesVersion(r) {
    return (!S.compatible || r.platforms.includes(S.plat || S.host)) && (S.chan === 'all' || (S.chan === 'pre') === r.pre) && lc(`${r.tag} ${r.name || ''} ${r.platforms.join(' ')} ${r.assets.filter(a => a.p !== 'other').map(a => a.n).join(' ')}`).includes(lc(S.vq.trim()));
  }

  function choose(app, r, push) {
    if (!r) return;
    const url = `#/${app.id}/${encodeURIComponent(r.tag)}`;
    if (location.hash !== url) history[push ? 'pushState' : 'replaceState'](null, '', url);
    S.tag = r.tag;
    S.qp = null;
    rail(app);
    detail(app);
    const box = $('.rel', page);
    if (push && !$('.version-picker', page).offsetWidth && (box.getBoundingClientRect().top < 65 || box.getBoundingClientRect().top > innerHeight - 150)) box.scrollIntoView({ block: 'start' });
  }

  function filterVersions(app) {
    const results = app.rel.filter(matchesVersion);
    if (!results.length) {
      rail(app);
      patch($('.rel', page), '<p role="status">No versions match these filters.</p>');
      return;
    }
    if (!results.some(x => x.tag === S.tag)) {
      choose(app, results.find(x => x.platforms.includes(S.plat || S.host)) || results[0], false);
    } else {
      rail(app);
      if (!$('.rel header', page)) detail(app);
    }
  }

  function rail(app) {
    const ol = $('.vers', page);
    if (!ol) return;
    const latest = latestOf(app);
    const results = app.rel.filter(matchesVersion);
    const select = $('.version-picker', page);
    const railKey = JSON.stringify([app.repo, latest.tag, results.map(r => [r.tag, r.date, r.pre, r.platforms])]);
    if (ol.railKey === railKey) {
      select.value = S.tag || '';
      for (const b of ol.querySelectorAll('[data-tag]')) {
        const active = String(b.dataset.tag === S.tag);
        if (b.getAttribute('aria-current') !== active) b.setAttribute('aria-current', active);
      }
      return reveal(ol);
    }
    ol.railKey = railKey;
    patch(select, results.map(r => `<option value="${esc(r.tag)}">${esc(r.tag)} · ${r.platforms.map(p => PLAT[p]).join(' / ')}</option>`).join(''));
    select.disabled = !results.length;
    select.value = S.tag || '';
    patch(ol, results
      .map(r => `<li><button data-tag="${esc(r.tag)}" aria-current="${r.tag === S.tag}"><span>${esc(r.tag)}</span><em>${r === latest ? (r.pre ? 'Latest pre' : 'Latest') : r.pre ? 'Pre' : ''}</em><time>${date(r.date)} · ${r.platforms.map(p => PLAT[p]).join(' / ')}</time></button></li>`)
      .join('') || '<li class="state">No versions</li>');
    reveal(ol);
  }

  function reveal(ol) {
    const active = $('[aria-current=true]', ol);
    if (active && ol.clientHeight) {
      const top = active.getBoundingClientRect().top - ol.getBoundingClientRect().top;
      if (top < 0 || top + active.offsetHeight > ol.clientHeight) ol.scrollTop += top - (ol.clientHeight - active.offsetHeight) / 2;
    }
  }

  function detail(app) {
    const box = $('.rel', page);
    if (!box) return;
    const r = app.rel.find(x => x.tag === S.tag);
    if (!r) {
      box.innerHTML = `<h2>Version unavailable</h2><p>${esc(S.tag)} is not in the current catalog.</p><a class="btn" href="#/${app.id}">View recommended version</a>`;
      return;
    }
    document.title = `${app.name} ${r.tag} · ${CFG.name}`;
    const main = best(r), wanted = S.plat || S.host;
    const warning = wanted && !main ? `<p role="status">No ${PLAT[wanted]} build for this version.${app.byPlatform[wanted] ? ` <a class="link" href="#/${app.id}/${encodeURIComponent(app.byPlatform[wanted].tag)}">View ${esc(app.byPlatform[wanted].tag)} for ${PLAT[wanted]}</a>` : ''}</p>` : '';
    const groups = new Map([...KNOWN, 'other'].map(p => [p, r.assets.filter(a => a.p === p).sort(byRank)]));
    const of = p => groups.get(p) || [];
    const kinds = [...new Set([S.plat, S.host, ...KNOWN])].filter(p => of(p).length);
    const sel = kinds.includes(S.qp) ? S.qp : main?.p || kinds[0];
    const html = `<header><h2>${esc(r.tag)}</h2><p>${date(r.date)} · ${r.pre ? 'Pre-release' : 'Stable'}${r.name && r.name !== r.tag ? ' · ' + esc(r.name) : ''}</p></header>${warning}<div class="dls">${
      kinds.flatMap(p => of(p).map(a => `<a class="dl${a === main ? ' on' : ''}" href="${esc(a.u)}" title="${esc(a.n)}">${glyph(p)}<span><b>${PLAT[p]}</b><small>${[ext(a.n), a.k && 'full app', arch(a.n), size(a.s)].filter(Boolean).join(' · ')}</small>${of(p).length > 1 ? `<small class="variant">${esc(a.n)}</small>` : ''}</span></a>`)).join('')}</div>${
      sel ? `<section class="scan"><button class="code" aria-label="Enlarge QR code" aria-haspopup="dialog"></button><div class="scan-body"><h3 class="label">Scan or copy</h3>${kinds.length > 1 ? `<div class="chips">${kinds.map(p => `<button data-qp="${p}" aria-pressed="${p === sel}">${glyph(p)}${PLAT[p]}</button>`).join('')}</div>` : ''}<p class="fname"></p><div class="copy"><input readonly aria-label="Download link"><button class="btn" data-copy>${COPY}<span>Copy</span></button></div></div></section>` : ''}${
      r.body ? `<section class="notes"><h3 class="label">What’s new</h3>${md(r.body)}</section>` : ''}<section class="files"><h3 class="label">All files</h3>${
      [...kinds, 'other'].filter(p => of(p).length).map(p => `<div class="group"><h4>${PLAT[p]}</h4>${of(p).map(a =>
        `<div class="file"><a href="${esc(a.u)}">${esc(a.n)}</a><span>${arch(a.n) || (a.k ? 'full app' : '')}</span><span>${size(a.s)}</span><span>${(a.c || 0).toLocaleString()} ↓</span>${qrb(a.u, a.n)}</div>`).join('')}</div>`).join('')
    }</section><p class="links">${[['Release page', r.url, 1], ['Source .zip', r.zip], ['Repository', 'https://github.com/' + app.repo, 1]].map(([t, u, x]) => `<span><a href="${esc(u)}"${x ? ' target="_blank" rel="noopener"' : ''}>${t}</a>${qrb(u, t)}</span>`).join('')}</p>`;
    const same = box.dataset.version === `${app.id}/${r.tag}` && box.dataset.target === (wanted || '');
    const last = same && $('.scan input', box)?.value;
    box.dataset.version = `${app.id}/${r.tag}`;
    box.dataset.target = wanted || '';
    patch(box, html, '.code,.fname,.copy');
    if (sel) {
      const target = r.assets.find(a => a.u === last) || of(sel)[0];
      for (const b of box.querySelectorAll('[data-qp]')) b.setAttribute('aria-pressed', b.dataset.qp === target.p);
      scan(target);
    }
  }

  function scan(a, jump) {
    const box = $('.scan', page);
    if (!box) return;
    const button = $('.code', box);
    if (button.dataset.link === a.u && !jump && $('.fname', box).textContent === `${a.n} · ${size(a.s)}`) return;
    clearTimeout($('[data-copy]', box).t);
    button.dataset.link = a.u;
    const svg = code(a.u);
    button.innerHTML = svg ? svg + CAP : '<span>Too long for a QR code</span>';
    $('.fname', box).textContent = `${a.n} · ${size(a.s)}`;
    $('input', box).value = a.u;
    if (!a.s) $('.fname', box).textContent = a.n;
    box.classList.remove('lit');
    if (jump) requestAnimationFrame(() => box.classList.add('lit'));
    if (jump) box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    const b = $('[data-copy]', box);
    delete b.dataset.ok;
    $('span', b).textContent = 'Copy';
  }

  const transfer = $('#transfer');
  function share(app, url, label) {
    transfer.style.setProperty('--h', app.hue);
    const svg = code(url);
    transfer.innerHTML = `<div class="ticket"><header>${ico(app)}<h2 id="transfer-name">${esc(app.name)}</h2><button class="tool" aria-label="Close" autofocus><svg class="s" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="matrix">${svg || 'Link too long for QR'}</div><p class="fname">${esc(label)}</p><div class="copy"><input readonly aria-label="Link" value="${esc(url)}"><button class="btn" data-copy>${COPY}<span>Copy</span></button></div></div>`;
    transfer.showModal();
  }
  transfer.onclick = e => {
    if (e.target === transfer || e.target.closest('.tool')) transfer.close();
    else if (e.target.closest('[data-copy]')) copy(e.target.closest('[data-copy]'));
    else if (e.target.matches('input')) e.target.select();
  };
  hero.addEventListener('click', e => {
    const b = e.target.closest('[data-send]');
    if (!b) return;
    const app = VIS.find(x => x.id === b.dataset.send), r = latestOf(app), a = best(r);
    share(app, a?.u || new URL(`#/${app.id}/${encodeURIComponent(r.tag)}`, location.href).href, a ? `${PLAT[a.p]} · ${r.tag} · ${size(a.s)}` : `All downloads · ${r.tag}`);
  });
  async function copy(btn) {
    const inp = $('input', btn.parentNode), t = $('span', btn);
    try { await navigator.clipboard.writeText(inp.value); }
    catch { inp.select(); if (!document.execCommand('copy')) { t.textContent = 'Select link'; return; } }
    t.textContent = 'Copied';
    btn.dataset.ok = '';
    clearTimeout(btn.t);
    btn.t = setTimeout(() => { t.textContent = 'Copy'; delete btn.dataset.ok; }, 1600);
  }

  function match(app) {
    if (S.plat && !app.platforms.includes(S.plat)) return null;
    const toks = lc(S.q).split(/\s+/).filter(Boolean);
    const hay = lc([app.name, app.repo, app.about, app.more, app.stack, app.engine, ...app.platforms.map(p => PLAT[p])].join(' '));
    const rest = toks.filter(t => !hay.includes(t));
    if (!rest.length) return [];
    const hits = app.rel.filter(r => { if (S.plat && !r.assets.some(a => a.p === S.plat)) return false; const h = lc(`${r.tag} ${r.name || ''}`); return rest.every(t => h.includes(t)); });
    return hits.length ? hits.slice(0, 6) : null;
  }

  function update() {
    const lead = APPS.length > 0 && !S.q.trim();
    const lim = net.until > Date.now();
    let n = 0;
    APPS.forEach((app, i) => {
      const hits = match(app);
      if (hits) n++;
      app.li.hidden = !hits;
      const links = $('.hits', app.li);
      if (hits?.length || links.firstChild) patch(links, (hits || []).map(r => `<a href="#/${app.id}/${encodeURIComponent(r.tag)}">${esc(r.tag)}</a>`).join(''));
    });
    VIS = APPS.filter(a => !a.li.hidden).sort((a,b) => Date.parse(latestOf(b).date) - Date.parse(latestOf(a).date));
    VIS.forEach((app, i) => { app.li.style.order = i; });
    $('.bar h2').textContent = S.plat ? `${PLAT[S.plat]} apps` : 'All apps';
    hero.hidden = !lead || !VIS.length;
    feature();
    $('#count').textContent = !APPS.length ? '' : n === APPS.length ? (n === 1 ? '1 app' : `${n} apps`) : `${n} of ${APPS.length}`;
    empty.innerHTML = APPS.length ? S.plat && !S.q.trim() ? `No ${PLAT[S.plat]} builds found. <button class="btn" data-all>Show all apps</button>` : 'Nothing matches.'
      : lim ? `GitHub’s hourly limit is used up until ${stamp(net.until)}.${token() ? '' : '<button class="btn" data-prefs>Add a token</button>'}`
      : net.ok ? 'No Windows, macOS, Linux or Android releases yet.' : 'GitHub is out of reach.';
    empty.hidden = n > 0 || !S.ready;
  }

  function route(again) {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    let tag = null;
    try { tag = decodeURIComponent(parts.slice(1).join('/')) || null; } catch {}
    const app = (parts[0] && APPS.find(a => a.id === parts[0])) || null;
    const changed = app?.repo !== S.open?.repo;
    if (changed) { S.chan = 'all'; S.vq = ''; S.qp = null; }
    const target = S.plat || S.host;
    if (changed || S.lastPlatform !== target) S.compatible = !!app?.byPlatform[target] && app.rel.some(r => !r.platforms.includes(target));
    S.lastPlatform = target;
    if (!app?.byPlatform[target]) S.compatible = false;
    S.open = app;
    const selected = app && (tag ? app.rel.find(r => r.tag === tag) : latestOf(app));
    if (S.tag !== selected?.tag) S.qp = null;
    S.tag = app ? tag || selected.tag : null;
    if (again && !changed && app && !app.rel.some(matchesVersion) && !$('.rel header', page) && (S.vq || S.chan !== 'all')) {
      rail(app);
      return;
    }
    if (S.compatible && (!selected || !selected.platforms.includes(target))) {
      S.compatible = false;
      $('[data-compatible]', page)?.setAttribute('aria-pressed', 'false');
    }
    if (selected && !matchesVersion(selected)) {
      S.chan = 'all'; S.vq = '';
      const input = $('.vq', page);
      if (input) input.value = '';
      for (const b of page.querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', b.dataset.c === 'all');
    }
    if ('scrollRestoration' in history) history.scrollRestoration = app ? 'auto' : 'manual';
    home.hidden = !!app;
    page.hidden = !app;
    document.title = app ? `${app.name} · ${CFG.name}` : CFG.name;
    if (app && (changed || again)) { panel(app); if (changed && !again) scrollTo(0, 0); }
    else if (app) { rail(app); detail(app); }
    else if (changed && !again) scrollTo(0, S.y);
  }

  function render(again) {
    list.classList.toggle('again', !!again);
    const previous = new Map([...list.children].map(li => [li.dataset.repo || li, li]));
    APPS.forEach((app, i) => {
      const li = app.li = previous.get(app.repo) || document.createElement('li'), r = latestOf(app);
      previous.delete(app.repo);
      li.dataset.repo = app.repo;
      const fingerprint = JSON.stringify([app.id, app.name, app.about, app.stack, app.icon, app.platforms, S.plat, S.host, r.tag, r.pre, best(r)?.u]);
      if (li.fingerprint === fingerprint) return;
      li.fingerprint = fingerprint;
      li.className = 'app hue';
      li.style.cssText = `--h:${app.hue};--i:${i}`;
      patch(li, `<a class="tile" href="#/${app.id}">${ico(app)}<span class="name">${esc(app.name)}</span><span class="brief">${esc(app.about)}</span><span class="tech">${esc(app.stack || app.repo.split('/')[0])}</span></a><a class="gh" href="https://github.com/${esc(app.repo)}" target="_blank" rel="noopener" data-tip="${esc(app.repo)}" aria-label="Repository ${esc(app.repo)}">${GH}</a><div class="hits"></div><div class="foot"><span class="plats" role="img" aria-label="${app.platforms.map(p => PLAT[p]).join(', ')}">${app.platforms.map(glyph).join('')}</span><span class="ver">${esc(r.tag)}</span><a class="quick"></a></div>`, '.hits');
      if (!li.isConnected) list.append(li);
      cell(app);
    });
    previous.forEach(li => li.remove());
    const chips = KNOWN.map(p => [p, APPS.filter(a => a.platforms.includes(p)).length]).filter(([, n]) => n);
    if (S.plat && !chips.some(([p]) => p === S.plat)) chips.push([S.plat, 0]);
    patch($('#plats'), chips.length ? `<button data-p="" aria-pressed="${!S.plat}">All</button>` + chips.map(([p, n]) => `<button data-p="${p}" aria-pressed="${S.plat === p}">${glyph(p)}${PLAT[p]}<sup>${n}</sup></button>`).join('') : '');
    update();
    route(again);
  }

  function draw(d, again) {
    const s = JSON.stringify(d);
    if (s === sig) return;
    sig = s;
    APPS = shape(d);
    render(again);
  }

  function status() {
    const lim = net.until > Date.now();
    const base = !net.t ? 'GitHub unreachable' : (net.fail ? (net.ok ? 'Partly synced ' : 'Saved copy ') : 'Synced ') + stamp(net.t);
    const text = (lim ? (net.t ? base + ' · limit resets ' : 'GitHub limit resets ') + stamp(net.until) : net.bad ? base + ' · token rejected' : base) + (net.wait ? ` · ${net.wait} more to check` : '');
    $('#state').textContent = text;
    $('#when').textContent = net.t ? stamp(net.t) : 'Sync';
    syncBtn.dataset.tip = text;
    $('#quota').textContent = net.cap ? `${net.left.toLocaleString()} of ${net.cap.toLocaleString()} GitHub requests left` : '';
  }

  async function sync(force) {
    if (S.busy) { S.next = true; return; }
    S.busy = true;
    root.classList.add('busy');
    syncBtn.disabled = true;
    Object.assign(net, { ok: 0, fail: 0, wait: 0, left: net.reset > Date.now() ? net.left : Infinity, cap: 0, bad: false });
    try {
      const now = await collect({ force });
      if (net.fail || net.wait) {
        const found = new Set(now.map(r => lc(r.repo)));
        for (const app of APPS) if (!found.has(lc(app.repo))) now.push({ repo: app.repo, about: app.about, rel: structuredClone(app.rel) });
      }
      if (now.length || !APPS.length || (!net.fail && !net.wait)) draw(now, APPS.length > 0);
    } catch {
      net.fail++;
    } finally {
      S.ready = true;
      S.busy = false;
    }
    root.classList.remove('busy');
    syncBtn.disabled = false;
    $('main').removeAttribute('aria-busy');
    update();
    status();
    if (S.next) { S.next = false; sync(true); }
  }

  function theme(m) {
    mode = m;
    if (m === 'auto') delete root.dataset.theme;
    else root.dataset.theme = m;
    store.set('theme', m);
    for (const b of $('#modes').children) b.setAttribute('aria-pressed', b.dataset.m === m);
    icon();
  }

  function detect(on) {
    S.host = on ? sniff() : null;
    S.cpu = S.host ? arch(navigator.platform || '') : '';
    S.plat = S.host;
    S.pick = S.qp = null;
    det.setAttribute('aria-pressed', on);
    $('#sense').textContent = on
      ? `${S.host ? PLAT[S.host] : 'Not a Windows, macOS, Linux or Android device'} · stays on this device`
      : 'Filters apps for your browser’s platform. Choose All to see every app. Stays on this device.';
    store.set('detect', on ? '1' : '0');
    if (APPS.length) render(true);
  }

  function tokenState(msg) {
    const t = token();
    $('#tstate').textContent = msg || (t ? `A token ending ${t.slice(-4)} is saved in this browser.` : 'No token saved.');
    $('#tdrop').hidden = !t;
  }

  async function saveToken(v) {
    v = v.trim();
    if (!v) return;
    tokenState('Checking with GitHub…');
    let note = 'Saved.';
    try {
      const r = await fetch(API + 'rate_limit', { headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + v } });
      if (r.status === 401) return tokenState('GitHub rejected this token. Nothing was saved.');
      const cap = r.ok ? (await r.json()).rate?.limit : 0;
      if (cap) note = `Saved. ${cap.toLocaleString()} requests an hour.`;
    } catch { note = 'Saved, but GitHub could not be reached to check it.'; }
    store.set('gh-token', v);
    if (token() !== v) return tokenState('This browser blocked storage, so the token was not saved.');
    $('#token').value = '';
    net.until = net.reset = 0;
    store.del('gh-quota');
    tokenState(note);
    sync(true);
  }

  function go(d, mouse) {
    const o = S.open, pool = o && !VIS.includes(o) ? APPS : VIS, n = pool.length;
    if (n < 2 || (!o && hero.hidden)) return;
    const to = pool[(Math.max(0, pool.findIndex(a => a.id === (o ? o.id : S.pick))) + d + n) % n];
    S.dir = d;
    S.foc = !mouse && document.activeElement?.dataset?.go ? d : 0;
    if (o) location.replace('#/' + to.id);
    else { S.pick = to.id; feature(); }
  }

  $('#plats').addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    S.pick = S.qp = null;
    S.plat = b.dataset.p && S.plat !== b.dataset.p ? b.dataset.p : null;
    for (const x of b.parentNode.children) x.setAttribute('aria-pressed', (x.dataset.p || null) === S.plat);
    update();
    APPS.forEach(app => { app.li.fingerprint = null; cell(app); });
    list.classList.add('again');

  });

  empty.addEventListener('click', e => { if (e.target.closest('[data-all]')) $('#plats button[data-p=""]')?.click(); });
  let fromHero = false;
  home.addEventListener('click', e => {
    if (!e.target.closest('a[href^="#/"]') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    S.y = scrollY;
    fromHero = hero.contains(e.target);
  });



  page.addEventListener('click', e => {
    const app = S.open, v = e.target.closest('[data-tag]'), c = e.target.closest('[data-c]'), qp = e.target.closest('[data-qp]'), cp = e.target.closest('[data-copy]'), qr = e.target.closest('[data-qr]');
    if (!app) return;
    if (e.target.closest('.code')) share(app, $('.scan input', page).value, $('.fname', page).textContent);
    else if (e.target.closest('[data-compatible]')) {
      S.compatible = !S.compatible;
      e.target.closest('[data-compatible]').setAttribute('aria-pressed', S.compatible);
      filterVersions(app);
    }
    else if (cp) copy(cp);
    else if (qr) { for (const b of page.querySelectorAll('[data-qp]')) b.setAttribute('aria-pressed', false); scan({ u: qr.dataset.qr, n: qr.dataset.ql }, true); }
    else if (qp) {
      S.qp = qp.dataset.qp;
      for (const b of qp.parentNode.children) b.setAttribute('aria-pressed', b === qp);
      const r = app.rel.find(x => x.tag === S.tag) || latestOf(app);
      scan(r.assets.filter(a => a.p === S.qp).sort(byRank)[0]);
    } else if (v) {
      choose(app, app.rel.find(r => r.tag === v.dataset.tag), true);
    } else if (c) {
      S.chan = c.dataset.c;
      for (const b of c.parentNode.children) b.setAttribute('aria-pressed', b === c);
      filterVersions(app);
    }
  });

  page.addEventListener('change', e => {
    if (e.target.matches('.version-picker') && S.open) choose(S.open, S.open.rel.find(r => r.tag === e.target.value), true);
  });

  page.addEventListener('focusin', e => { if (e.target.matches('.scan input')) e.target.select(); });

  page.addEventListener('input', e => {
    if (e.target.matches('.vq') && S.open) { S.vq = e.target.value; filterVersions(S.open); }
  });

  $('#clear').onclick = e => { e.preventDefault(); q.value = ''; q.dispatchEvent(new Event('input')); q.focus(); };
  let touch;
  hero.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive:true });
  hero.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6)) go(dx < 0 ? 1 : -1, true);
  }, { passive:true });
  q.addEventListener('input', () => {
    S.q = q.value;
    if (S.open) location.hash = '#/';
    update();
  });

  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) go(+g.dataset.go, e.detail > 0);
    else if (e.target.closest('[data-prefs]')) { tokenState(); prefs.showModal(); }
    else if (e.target.closest('[data-close]') || e.target === prefs) prefs.close();
  });

  $('#modes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) theme(b.dataset.m); });
  $('#tform').addEventListener('submit', e => { e.preventDefault(); saveToken($('#token').value); });
  $('#tdrop').addEventListener('click', () => { store.del('gh-token'); store.del('gh-quota'); net.until = net.reset = 0; tokenState('Token removed.'); });
  syncBtn.addEventListener('click', () => sync(true));
  det.addEventListener('click', () => detect(det.getAttribute('aria-pressed') !== 'true'));
  mq.addEventListener('change', icon);

  addEventListener('keydown', e => {
    if (prefs.open || transfer.open) return;
    const f = document.activeElement, typing = /INPUT|TEXTAREA|SELECT/.test(f.tagName);
    if (f.matches('#plats button') && /^Arrow(Left|Right)$/.test(e.key)) {
      e.preventDefault();
      const next = e.key === 'ArrowRight' ? f.nextElementSibling || f.parentNode.firstElementChild : f.previousElementSibling || f.parentNode.lastElementChild;
      next.focus();
      if (next.getAttribute('aria-pressed') !== 'true') next.click();
      return;
    }
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); }
    else if (/^Arrow(Left|Right)$/.test(e.key) && !typing && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) go(e.key === 'ArrowRight' ? 1 : -1);
    else if (e.key === 'Escape') {
      if (f === q && q.value) { q.value = S.q = ''; update(); }
      else if (S.open) location.hash = '#/';
      else f.blur();
    }
  });

  let flight;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');

  function shelfIcon(app) {
    const card = $('.ico', app.li);
    const stand = [...hero.querySelectorAll('.shelf a')].find(a => a.hash === `#/${app.id}`)?.querySelector('.ico');
    const choices = fromHero ? [stand, card] : [card, stand];
    return choices.find(icon => {
      const box = icon?.getBoundingClientRect();
      return box?.width && box.bottom > 0 && box.top < innerHeight;
    });
  }

  addEventListener('hashchange', () => {
    flight?.skipTransition();
    const id = location.hash.replace(/^#\/?/, '').split('/')[0];
    const next = APPS.find(a => a.id === id);
    const app = next || S.open;
    if (!app || !!next === !!S.open || reduced.matches) return route();
    const entering = !!next;
    if (!document.startViewTransition) {
      route();
      if (!entering) home.animate?.([{opacity:0, transform:'translateY(6px)'},{opacity:1, transform:'none'}], {duration:320, easing:'cubic-bezier(.22,1,.36,1)'});
      return;
    }
    let icon = entering && shelfIcon(app);
    const mark = () => { if (icon) icon.style.viewTransitionName = 'ico'; };
    mark();
    const hash = location.hash;
    const transition = flight = document.startViewTransition(() => {
      if (hash !== location.hash) return;
      route();
      const destination = entering ? $('.phead', page) : home;
      for (const motion of destination?.getAnimations({subtree:!entering}) || []) {
        if (['pop','rise','glide'].includes(motion.animationName)) motion.finish();
      }
      if (!entering) {
        icon = shelfIcon(app);
        mark();
      }
    });
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
      if (icon) icon.style.viewTransitionName = '';
      if (flight === transition) flight = null;
    });
  });

  async function boot() {
    await prime();
    const old = await collect({ stale: true });
    if (old.length) {
      S.ready = true;
      draw(old, false);
      $('main').removeAttribute('aria-busy');
      requestAnimationFrame(() => setTimeout(() => sync(false), 0));
    } else sync(false);
  }

  document.title = CFG.name;
  $('#site').textContent = CFG.name;
  $('#makers').innerHTML = MAKERS.map(m => `<a href="https://github.com/${esc(m.user)}" target="_blank" rel="noopener">${GH}<span>${esc(m.user)}</span><em>${esc(m.tag)}</em></a>`).join('');
  theme(MODES.includes(store.get('theme')) ? store.get('theme') : 'auto');
  detect(store.get('detect') === '1');
  boot();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
