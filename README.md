# Win Guide Limited / 穎佳

Public bilingual brochure for a Hong Kong bespoke-shirt maker. English and Traditional Chinese. Photos and long copy are placeholders until the owner supplies licensed assets.

**Live:** https://brianskcheng.github.io/winguide-site/

This repo is the source of truth for the live site. Luna keeps only a local baseline for its own acceptance check. Do not deploy a second “baseline” Pages site.

## Preview on your machine

```bash
python -m http.server 4174 --bind 127.0.0.1
```

Then open http://127.0.0.1:4174/

## What is here

| File | Purpose |
|---|---|
| `index.html`, `styles.css`, `app.js`, `content.json` | The live site |
| `docs/brief.md` | What the site must show |
| `docs/NEXT.md` | Next build steps (owner pack first) |
| `docs/content-slots.json` | Extra owner slots not yet on the page |
| `tests/acceptance.test.mjs` | String checks for brand, sections, placeholders |
| `.github/workflows/pages.yml` | Publish to GitHub Pages on push to `main` |

## Check before you push

```bash
node --test tests/acceptance.test.mjs
```

## Next

Replace placeholders in `content.json` with owner-supplied facts and licensed photos. See [docs/NEXT.md](docs/NEXT.md). Do not invent contact details or scrape private social posts.
