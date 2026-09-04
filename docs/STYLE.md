# Win Guide style reference

Source: Facebook export (logo, woven labels, product photos, post format) plus menswear e-commerce proportions (Luca Faloni / Charles Tyrwhitt). Tokens live in `css/tokens.css`. Preview: `styleguide.html`. Light is the default; dark is a toggle.

## Identity

Win Guide Limited / 穎佳. Shirtmaker since 1960. Voice: confident, light humour, bilingual EN + 繁體. Tagline: “Visit Win Guide, exit a winning guy.”

Logo: charcoal square, white line-art shirt, serif small-caps WIN GUIDE, 穎佳 beneath. Use the PNG as the mark. Do not redraw it.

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
- Body leading 1.6.

## Layout

60px fixed nav, 1140px cap, section padding 3–4.5rem, no radius, no shadow, 1px hairlines, 0.3s ease. After the first scroll, a ghost **Back to top** control sits bottom-right; it uses the same chrome as Dark/Light.

Hero is one band: copy left, triptych right. On phones it stacks so the headline and the first slide are both on screen. Cover tiles fill a shared frame (`object-fit: cover`) so mixed landscape and portrait shots sit in one even row. Why, Work, and How keep the full photo (`object-fit: contain`). There are no captions under photos; alt text stays in `content.json`.

Hero lockup sits above the tagline: muted **Since 1960**, then brass **Made in Hong Kong** (display serif, accent colour), hairlines above and below. Same tokens; no extra colour.

- Cover frames: shared height, overflow hidden, `object-fit: cover`, numbered tabs 1–4. One portrait on phones.
- Work and Why: one image, text on the other side, alternating. Full photo visible; no crop.
- Why is four reasons to buy: first impression, guaranteed fit, value for money, Hong Kong factory. Mill names, posted prices, and visit steps sit further down.
- Clips: 16 / 9 (testimonial video only).
- Monograms: three distinct cuff photos, square box, `object-fit: contain`.
- `--img-max-h: min(64vh, 36rem)` so portraits stay readable without clipping.
- Cover tabs are numbered 1–4, not dots.
- How it works: numbered 01–04, unique photos, 4 / 2 / 1 columns.

## Images

No CSS border on photos. White padding is trimmed in `scripts/optimise-images.mjs` before encode.

Pipeline: detect white bars on a 160px probe → crop → WebP at 720w and 1440w → 24px LQIP data URI. Each photo in `content.json` carries `src`, `srcset`, `w`, `h`, `bucket` (`1/1`, `4/5`, `3/2`), and `lqip`.

Cover, Why, process, shop and monograms still pick from one pool. Each case study keeps the full Facebook post set, even when a shot also appears on the cover. Duplicate `caption.en` on two different files fails the build.

Click a photo to open that same picture’s 1440 WebP, fitted in full. Scroll or pinch to zoom; click the dimmed area around the viewer to close. Case studies and the cover slideshow also have previous / next controls for the rest of that set. The viewer never loads the 720 thumbnail.

Show six shirt case studies, not the full catalogue.

## Page order

Hero (copy + slideshow) → Why → The work → Testimonials → How it works → Contact us now.

No Film gallery. The client video stays under Testimonials. Enquire splits visit details on the left from Call / WhatsApp / Email and the form on the right. The map sits full width under both columns.

## Do / do not

Do reuse tokens. Do keep one brass accent.
Do not invent hex colours outside `tokens.css`.
Do not add a second modal shell, drop shadows, or rounded cards.
Do not reuse a photo in two slots except a case-study shot that also appears on the cover.
