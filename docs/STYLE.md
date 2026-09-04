# Win Guide style reference

Source: Facebook export (logo, woven labels, product photos, post format) plus Joyce portfolio restraint flipped to dark. Tokens live in `css/tokens.css`. Preview: `styleguide.html`.

## Identity

Win Guide Limited / 穎佳. Shirtmaker since 1960. Voice: confident, light humour, bilingual EN + 繁體. Tagline: “Visit Win Guide, exit a winning guy.”

Logo: charcoal square, white line-art shirt, serif small-caps WIN GUIDE, 穎佳 beneath. Use the PNG as the mark. Do not redraw it.

## Colour

| Token | Value | Source |
|---|---|---|
| `--bg` | `#141414` | Logo charcoal, slightly deeper |
| `--bg-alt` | `#1c1c1c` | Raised panels |
| `--line` | `#2e2e2e` | 1px hairlines |
| `--text` | `#f3f1ec` | Cloth off-white |
| `--text-muted` | `#9b9890` | Secondary |
| `--accent` | `#3a4580` | Woven label indigo |
| `--accent-hover` | `#4f5a96` | Hover / focus |

Accent is for links, focus rings, and the one primary button. No purple. No extra colour.

## Type

- Display: Cormorant Garamond 500, small-caps on wordmark and section labels.
- Body: Inter 300 / 400.
- CJK: Noto Serif TC / Noto Sans TC, then system Traditional Chinese.
- Headings: tracking `-0.01em`, leading 1.2.
- Labels / nav: uppercase, tracking `0.12em`, Inter 400.
- Body leading 1.7.

## Layout

Joyce rules: 60px fixed nav, 1200px cap, section padding 4–6rem, no radius, no shadow, 1px hairlines, 0.3s ease, image hover scale 1.02.

- Product cards: 4 / 5.
- Clips: 16 / 9.
- Grids: 3 columns desktop, 1 column under 768px.

## Components

Nav: logo left, uppercase page links, lang toggle (accent fill, no radius).
Hero: full-bleed product or cover photo, dark wash at the bottom, Cormorant headline.
Section label: uppercase Inter xs + hairline.
Product card: photo, name, one-line hook.
Spec list: the Facebook post format — fabric, collar, front, buttons, thread, cuff, inner band.
Price tier: name, price, one sentence.
Hours block: Mon–Sat / closed Sun.
Button: accent fill, Inter uppercase, no radius.
Footer: hairline, address, phone, email.

## Photos

Product shots sit on `--bg` or their original dark radial grey. Do not recolour or add filters. `object-fit: cover`. Store interior stays in Visit only.

## Copy format (shirt)

`The <Name>` — hook. Then category. Then spec bullets. Footer (hours, address, phone, email) lives on Visit, not on every card.

## Do / do not

Do reuse tokens. Do keep one overlay / detail panel.
Do not invent hex colours outside `tokens.css`.
Do not add a second modal shell, drop shadows, or rounded cards.
