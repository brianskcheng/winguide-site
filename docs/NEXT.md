# Win Guide — next build

This repo is the live site. Booking backend is a later job.

| Item | Path |
|---|---|
| Live site | `index.html`, `styles.css`, `app.js`, `content.json` |
| Brief | `docs/brief.md` |
| Extra owner slots | `docs/content-slots.json` |
| Acceptance test | `tests/acceptance.test.mjs` |

Live: https://brianskcheng.github.io/winguide-site/

Local preview:

```bash
python -m http.server 4174 --bind 127.0.0.1
```

Do not create or push a baseline Pages remote. The Luna baseline stays in the Luna repo for its own check only.

## Already true

1. Home shows **Win Guide Limited** and **穎佳** plus a short offer.
2. Fabrics / Process / Gallery / Contact are on one page.
3. CSS collapses to a single column under 640px.
4. Gallery is labelled placeholder tiles, not broken images.
5. Contact has WhatsApp / phone / address placeholders.
6. Footer says owner photos will replace placeholders.

## Next (one decision at a time)

1. **Owner pack** — Replace slots in `content.json` and `docs/content-slots.json`: story, fabric names, real photos (licensed), WhatsApp, phone, address, map query, Facebook / Instagram URLs. Do not scrape private socials. Do not invent facts.
2. **Polish** — Keep one modal/shell. Reuse the existing tokens. EN / 中文 toggle must keep working. Re-run `node --test tests/acceptance.test.mjs`.
3. **Custom domain** (optional) — Pages custom domain only after DNS is yours. No Cloudflare in v1.
4. **Enquiry** — No-backend form (Formspree or equivalent) or keep WhatsApp. No login, no payments.
5. **Booking** — New job, not this brochure. Plan it separately.

## Out of scope until you say so

Login, payments, Meta API, scraping, booking API.

## Suggested next task

Owner pack into `content.json`, then push `main` again. Keep placeholders until the owner supplies licensed assets.
