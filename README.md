# Win Guide Limited / 穎佳

Bespoke shirts, Hong Kong, since 1960. Bilingual site (English and Traditional Chinese).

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

Import again:

```bash
node scripts/import-facebook.mjs <unzipped-export-dir>
node scripts/build-content.mjs
```

## Pages

Home, shirts, fabrics, visit. Lang toggle is stored in the browser.

Next: WhatsApp number, custom domain, booking. See [docs/NEXT.md](docs/NEXT.md).
