# Logan Loans design guide

Written from the code on December 26, 2026. `styles.css` is the source. If this file and the code differ, trust the code and correct this file.

## Character

A calm, local mortgage guide: warm paper, evergreen and serif headlines. Clear reading comes before effect. Rates, licence numbers, eligibility and legal text are facts, never decoration. Do not restyle them so they are harder to find.

## Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FBF7EF` | Page |
| `--surface` | `#FFFFFF` | Cards |
| `--paper` | `#FFFDF8` | Quiet panels |
| `--ink` | `#1F2933` | Text |
| `--muted` | `#52616B` | Supporting text |
| `--primary` | `#165A3F` | Evergreen: main action, labels, links |
| `--sage` | `#CFE7D7` | Pale green surface |
| `--mint` | `#2FAF7A` | Success and active states |
| `--apricot` | `#F3B27A` | One warm accent |
| `--border` | `#E7E0D6` | Rules and card edges |

Evergreen leads. Apricot supports in one place at a time.

## Type

- Headlines: Georgia (`--fontHead`), weight 700. `.h1` is `clamp(36px, 5vw, 60px)`, `.h2` is `clamp(30px, 3.5vw, 46px)`, `.h3` is `clamp(24px, 2.5vw, 30px)`.
- Reading text: the system sans face (`--fontBody`). Body is 19px at 1.7 line height; `.p` is 20px and stops at 65 characters.
- Labels: `.kicker`, 14px, weight 700, uppercase, evergreen. Do not go smaller.
- No web fonts are loaded. Keep it that way unless David asks.

## Shape and space

- Page width `--max` 1120px, side padding 20px, sections 80px (56px on phones).
- Corners: cards 16px, the hero door 22px, buttons fully round.
- Shadows are soft and green tinted (`--shadow`, `--shadowCard`, `--shadowHover`).

## Parts

- `.btn` with `.btnPrimary`, `.btnSecondary`, `.btnGhost` or `.btnMint`. Buttons are at least 50px tall.
- `.card` with `.cardTitle`, `.cardText`, `.cardLink`.
- `.door` is the signature hero shape. Use it once on a page.
- `[data-mobile-bar-suppress]` marks areas, such as forms, where the phone action bar must hide.
- The Little Fight footer and analytics choice come from `scripts/client-footer/`. Edit there, not in pages.

## Motion

Use the tokens: 160ms, 420ms and 720ms with `--easePremium`. Move only position and opacity where possible. `app.js` skips section reveals when reduced motion is on; keep that check.

## Always

- Keep the visible `--focusStrong` ring on every control.
- Keep touch targets at 44px or more.
- Keep form names, hidden `form-name` values and disclosures as they are.
- Before release: `bash scripts/build-site.sh`, `node scripts/test-analytics.mjs`, `node scripts/test-calculator.mjs dist`, then look at a phone and a desktop width.
