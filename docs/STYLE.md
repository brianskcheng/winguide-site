# Win Guide style reference

Source: Facebook export (logo, woven labels, product photos, post format) plus menswear e-commerce proportions (Luca Faloni / Charles Tyrwhitt). Tokens live in `css/tokens.css`. Preview: `styleguide.html`. Light is the default; dark is a toggle.

> **House style, Dec 2026.** The live page keeps the identity, colour and voice below, with a new layout: a portrait with two close-ups, a grid of six shirts, one brass running stitch between bands. Its rules are in `css/page.css`. The Layout, Images and Page order sections below describe the page before that and are kept for reference.

## Identity

Win Guide Limited / 穎佳. Shirtmaker since 1960. Voice: confident, light humour, bilingual EN + 繁體. Chinese is Hong Kong written Chinese (書面語) with local tailor words (恤衫、舖、工場、度身訂造), not spoken Cantonese and not line-by-line English. Tagline stays 「六十年香港製造 / 一着，就啱身」.

Logo: charcoal square, white line-art shirt, serif small-caps WIN GUIDE, 穎佳 beneath. The shirt mark is traced to `assets/brand/logo.svg` from the Facebook profile photo. The header places that mark to the left of the wordmark (穎佳 / Win Guide). The footer places the same mark to the left of the company line. The PNG stays the full stacked lockup for Open Graph and the favicon.

## Colour

| Token | Light | Dark | Source |
|---|---|---|---|
| `--bg` | `#f6f3ee` | `#16130f` | Warm paper / warm near-black |
| `--bg-alt` | `#fffdfa` | `#1e1a15` | Raised panels |
| `--line` | `#ddd7cd` | `#332d25` | 1px hairlines |
| `--text` | `#1b1815` | `#f3eee5` | Ink / cloth off-white |
| `--text-muted` | `#6c645a` | `#a29788` | Secondary |
| `--accent` | `#8c6a3d` | `#c2a06a` | Brass, not indigo |
| `--accent-hover` | `#6f5330` | `#d6b988` | Hover / focus |

Accent is for links, focus rings, and the one primary button. No extra colour. No emoji in copy.

## Type

- Display: Cormorant Garamond 500, small-caps on wordmark and section labels.
- Body: Inter 300 / 400.
- CJK: Noto Serif TC / Noto Sans TC, then system Traditional Chinese.
- Hero: `clamp(2rem, 4.2vw, 3.25rem)`.
- Section titles: 2.25rem. Card titles: 1.35rem.
- Labels / nav: uppercase, tracking `0.12em`, Inter 400.
- Body leading 1.6. Traditional Chinese uses 1.85 body and 1.6 display so square glyphs keep the same air as English.

## Layout

60px fixed nav on desktop. On phones the bar wraps to two rows (wordmark + tools, then links); `--nav-height` follows the real bar so **Since 1960** and section titles are not covered. 1140px cap, section padding 3–4.5rem, no radius, no shadow, 1px hairlines, 0.3s ease. After the first scroll, a ghost **Back to top** control sits bottom-right; it uses the same chrome as Dark/Light.

Hero is one band: copy left, triptych right. On phones it stacks so the headline and the first slide are both on screen. Cover, shop and monograms fill a shared frame (`object-fit: cover`) so mixed shots sit even. Why shows the full photo (`object-fit: contain`). Work’s gallery stage is locked to `--img-max-h` so chevrons stay put. Photos sit in that box in proportion (`object-fit: contain`) so full portraits show. How it works also fills even frames. The shop pair is labelled Hong Kong factory (left) and Hong Kong storefront (right). Other photos have no captions; alt text stays in `content.json`. The lightbox still shows the full photo (`object-fit: contain`).

Hero lockup sits above the tagline: muted **Since 1960**, then brass **Made in Hong Kong** (display serif, accent colour), hairlines above and below. Same tokens; no extra colour.

The footer keeps the shirt-collar mark and company line on the left, then three square icon links: Maps, Facebook, Instagram. Same hairline chrome as Dark/Light. No extra colour.

- Cover frames: shared height, overflow hidden, `object-fit: cover`, numbered tabs 1–4. One portrait on phones. The first trio is preloaded so all three tiles show on first load.
- Work and Why: one image, text on the other side, alternating. Why keeps the full photo. Work’s stage is locked to `--img-max-h`; photos sit in proportion inside it (`object-fit: contain`), with chevron previous / next. Thumbnails sit under the photo. The work label sits once at the top of the section; shirt names are not prefixed with it. Extra space sits between studies (`--space-2xl`).
- Why is four reasons to buy: first impression, guaranteed fit, value for money, Hong Kong factory. The fit card uses a chest-monogram close-up so cloth, collar, buttons and embroidery are all in the picture. Visit steps sit under How it works. Clients, Monograms, How it works and The shop are four separate sections with alternating paper — not nested labels. Prices is its own section: HK$450+, HK$600+, HK$880+ in three columns, then mill names in the same 1-heading / 3-column layout. Thomas Mason leads the first column, with Albini in the grey subtext.
- Clips: 16 / 9 (testimonial video only). The client clip is the Facebook original with its audio track; the player is never muted. English captions (`assets/video/raymond-wong.en.vtt`) are on by default.
- Monograms: three distinct cuff photos, square box, `object-fit: cover`.
- Shop: two even 3 / 2 frames, `object-fit: cover`.
- `--img-max-h: min(64vh, 36rem)` locks the case-study stage so the chevrons stay in one place.
- Cover tabs are numbered 1–4, not dots.
- How it works: numbered 01–04, unique photos in even frames (`object-fit: cover`), 4 / 2 / 1 columns. Photo order left to right: folded shirts, cutting table, cloth shelves, pressing.

## Images

No CSS border on photos. White padding is trimmed in `scripts/optimise-images.mjs` before encode. Cover, shop, monograms and How it works fill their frames (`object-fit: cover`). Work and Why keep the full photo in proportion (`object-fit: contain`). The lightbox still shows the full file and clips a 2px edge so scaled WebP does not flash a light fringe on dark.

Pipeline: scan native-resolution edges for uniform near-white bars → crop inward with a 6px inset → WebP at 720w and 1440w → second crop pass → 24px LQIP data URI. Each photo in `content.json` carries `src`, `srcset`, `w`, `h`, `bucket` (`1/1`, `4/5`, `3/2`), and `lqip`.

Cover, Why, process, shop and monograms still pick from one pool. Each case study keeps the full Facebook post set (minus store infocards), even when a shot also appears on the cover or Why. Face photos come first, then monogram / embroidery close-ups, then collar and cuff details. Duplicate `caption.en` on two different files fails the build. The Monograms strip uses dedicated cuff stills, not a shirt’s own case-study embroidery.

Click a photo to open that same picture’s 1440 WebP in a full-screen overlay. Click the picture again to zoom; scroll or pinch also works. Click the dimmed area around the viewer to close. Case studies, the cover slideshow, and the viewer use chevron previous / next (aria-label stays Previous / Next). The viewer never loads the 720 thumbnail.

Show six shirt case studies, not the full catalogue.

## Page order

Hero (copy + slideshow) → Why → The work → Clients → Monograms → How it works → The shop → Prices → Contact us now.

No Film gallery. The client video stays under Testimonials and plays with sound. Enquire splits visit details on the left from Call / Email, payments, and Map / Facebook / Instagram on the right. Email opens a drafted message. The map sits full width under both columns. The footer has the shirt-collar mark, then the company line, then Maps, Facebook, and Instagram icons.

## Do / do not

Do reuse tokens. Do keep one brass accent.
Do not invent hex colours outside `tokens.css`.
Do not add a second modal shell, drop shadows, or rounded cards.
Do not reuse a photo in two slots except a case-study shot that also appears on the cover or Why.
