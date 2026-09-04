# Win Guide Limited / 穎佳

Bespoke shirts, Hong Kong, since 1960. One bilingual landing page (English and Traditional Chinese). Light theme by default, dark toggle.

**Live:** https://brianskcheng.github.io/winguide-site/

Style: [docs/STYLE.md](docs/STYLE.md) and [styleguide.html](styleguide.html). Tokens in `css/tokens.css` only.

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

`build-content.mjs` claims each photo once, trims baked-in white bars, and writes 720/1440 WebP plus an LQIP. Needs `ffmpeg` and `ffprobe` on PATH.

## Site

Single page: hero with slideshow, Why, six case studies, Clients, How it works, Contact. Lang and theme toggles are stored in the browser.

Enquire form posts to shirt@winguide.com.hk via Web3Forms once `enquiry.accessKey` is in `content.json`. Until then, call and WhatsApp carry the action.

Next: custom domain, Web3Forms key. See [docs/NEXT.md](docs/NEXT.md).
