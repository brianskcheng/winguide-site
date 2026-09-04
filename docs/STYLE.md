# Win Guide style reference

Source: Facebook export (logo, woven labels, product photos, post format) plus Joyce portfolio restraint. Tokens live in `css/tokens.css`. Preview: `styleguide.html`. Light is the default; dark is a toggle.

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
- Headings: tracking `-0.01em`, leading 1.2.
- Labels / nav: uppercase, tracking `0.12em`, Inter 400.
- Body leading 1.7.

## Layout

Joyce rules: 60px fixed nav, 1200px cap, section padding 4–6rem, no radius, no shadow, 1px hairlines, 0.3s ease, image hover scale 1.02.

- Product cards and cover frames: 4 / 5.
- Clips: 16 / 9.
- Grids: 3 columns desktop, 1 column under 768px.
- Cover: three portraits as a set; one portrait on phones.

## Page order

Hero (type) → cover slideshow → Why → The work → Testimonials → How it works → Contact us now.

## Photos

Every text block has image support. Every image has a bilingual caption. Product shots sit on `--bg` or their original ground. Do not recolour. Store interior lives in How it works.

## Do / do not

Do reuse tokens. Do keep one brass accent.
Do not invent hex colours outside `tokens.css`.
Do not add a second modal shell, drop shadows, or rounded cards.
