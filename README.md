# Win Guide Limited / 穎佳

Bespoke shirts, Hong Kong, since 1960. One bilingual landing page (English and Traditional Chinese). Light theme by default, dark toggle. Chinese is Hong Kong written Chinese; the tagline stays 「六十年香港製造 / 一着，就啱身」.

**Live:** https://winguide.com.hk/

Style: [docs/STYLE.md](docs/STYLE.md) and [styleguide.html](styleguide.html).

## Preview

```bash
npx --yes serve -l 4174
```

Or any static server at the repo root. Open http://127.0.0.1:4174/

## Check

```bash
node --test tests/acceptance.test.mjs
```

## Reference asset

Sanitised Facebook export: `reference/facebook-export/`. No DMs, followers, or devices. The original zip is not in the repo.

Rebuild content and photos:

```bash
node scripts/import-facebook.mjs <unzipped-export-dir>
node scripts/extract-posts.mjs
node scripts/build-content.mjs
node scripts/compress-videos.mjs
```

`build-content.mjs` claims each photo once, trims baked-in white bars at native resolution (including leftover 1–2px frames), and writes 720/1440 WebP plus an LQIP. Needs `ffmpeg` and `ffprobe` on PATH. `compress-videos.mjs` keeps the Raymond Wong clip as the Facebook original (with sound) and does not strip audio from the other clips.

## Site

`index.html` is generated. Words come from `content.json`, layout from `scripts/build_page.py`, looks from `css/page.css`, behaviour from `js/page.js`. After any change to the words or layout:

```bash
python3 scripts/build_page.py
node --test tests/acceptance.test.mjs
```

Pushing to `main` deploys to https://winguide.com.hk/. `css/tokens.css`, `css/site.css` and `js/theme.js` now serve `styleguide.html` only.
