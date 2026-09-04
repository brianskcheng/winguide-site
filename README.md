# Win Guide Limited / 穎佳

Bespoke shirts, Hong Kong, since 1960. One bilingual landing page (English and Traditional Chinese). Light theme by default, dark toggle. Chinese is Hong Kong written Chinese; the tagline stays 「六十年香港製造 / 一着，就啱身」.

**Live:** https://brianskcheng.github.io/winguide-site/

Style: [docs/STYLE.md](docs/STYLE.md) and [styleguide.html](styleguide.html). Tokens in `css/tokens.css` only. The header and footer show the shirt-collar SVG mark beside the wordmark and company line. On phones the header wraps to two rows and the page offset follows that height, so Since 1960 stays visible. Chinese uses more line spacing than English so the two scripts match.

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

Single page: hero (since 1960 and Made in Hong Kong above the tagline, plus slideshow), Why (four reasons to buy — first impression, fit, value, Hong Kong factory), six case studies (face photos first, then embroidery and collar/cuff details; The work sits once at the top, not on every shirt), Clients, Monograms, How it works, The shop, Prices (HK$450+ / HK$600+ / HK$880+ in three columns, then mill names in the same three-up row), Contact. Clients, Monograms, How it works and The shop are four separate bands with alternating paper. The hero slideshow fills three even tiles and preloads the first three photos. Case studies use a locked stage so the chevrons stay put; portraits show in full, in proportion. The shop pair fills even tiles. Why shows the full photo. The shop pair is labelled Hong Kong factory (left) and Hong Kong storefront (right); other photos have no captions underneath. Mills sit under Prices; Thomas Mason leads, with Albini named in the subtext. Film gallery is gone; the client video stays with Testimonials (Facebook original, with sound, English captions on). Enquire puts the address and hours on the left and Call / Email, payments, and Map / Facebook / Instagram on the right, with a full-width map below. Email opens the visitor’s mail app with a drafted subject and body. The footer has the shirt-collar mark, then the company line, then Maps, Facebook, and Instagram icons. Lang and theme toggles are stored in the browser. After you scroll, a Back to top button returns you to the head of the page. Click a photo to open that picture’s high-res file in a full-screen overlay. Click the picture again to zoom in. Click the dimmed edge to close. Case studies show chevron previous / next beside each photo in a locked-height frame. Portraits stay in proportion inside that box; the cover slideshow fills even tiles, including on phones.

Email opens a drafted message to shirt@winguide.com.hk. A Web3Forms page form is optional later, once `enquiry.accessKey` is in `content.json`.

Next: custom domain. See [docs/NEXT.md](docs/NEXT.md).
