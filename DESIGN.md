# Invade design system

One art direction (DA) for everything Invade ships: the desktop app, invade.lol (profile, home, match pages) and the landing pages (`/app`). This file is the reference. Read it before you design or build a page, a component or an overlay.

The values live in code, not here: `src/styles/tokens.css` (dark), `src/styles/tokens-light.css` (light) and `src/styles/primitives.css` in this package. The website adds a few page-level materials in `inertia/css/app.css` and `inertia/css/components.css` of invadelol/core. When this file and the code disagree, the code wins; fix this file.

---

## 1. Principles

- **Calm and premium.** Think Linear, Stripe, Raycast: precise, quiet, confident. Nothing shouts.
- **Night ink, lit from above.** Dark is the home theme. Surfaces are translucent sheets catching one soft violet light from the top right. The light theme is a faithful translation, not a different design.
- **Colour only where it means something.** Everything else is ink and white (see §3).
- **Real product, real data.** Show the actual UI and actual numbers. Never invent features or figures. Demo data uses fictional players only.
- **One idea per block.** Short titles, no paragraphs where a number or a row says it.

**Never:**
- neon, glow halos, gradient text, light leaks or blur-in text (one exception: a `PerfDial` at 80+, see §3)
- tilted or floating 3D panels, splash-art backgrounds
- red/green decoration
- slogans and rhetorical triads ("Every game, timed, scored and clipped")
- pills with 980px radius, flat translucent "glass" boxes, outlines on all four sides

---

## 2. Layers

From back to front. Each layer has one recipe; don't invent new ones.

| Layer | What it is | Recipe |
|---|---|---|
| **0. Chrome** | Window chrome, sidebar, site header | `--ink-0`, unlit, over the grain. One lit hairline (`--edge`) where the page sheet starts. |
| **1. Ground** | The page backdrop | `--ink-1` + **one** violet light (`--light`) + a fine static grain (`--grain`). Painted once, behind the content (`body::before` on the site, the window on the app). Never per panel. |
| **2. Sheet** | Panels, cards, tables, lists | `.iv-panel`: `background: var(--sheen), var(--surface-1); box-shadow: var(--lit); border-radius: var(--r-md)`. |
| **2b. Lit sheet** | The featured sheet of a page (Performance, the desktop card, a hero card) | `.lit-sheet` (site): the sheet + a radial of the brand light from its top-right corner at `--sheet-light`. One or two per page, not every panel. |
| **3. Row** | Match rows, list rows inside or below a sheet | `--surface-1` + `box-shadow: var(--row)`, `--r-sm`. Match rows get the result edge and tint (§6). |
| **4. Raised** | Buttons, keys, the switch knob | `--btn` + `--btn-shadow`, `--key` + `--key-shadow` (§7). |
| **5. Floating** | Menus, popovers, tooltips, dialogs, overlay windows | Opaque `--solid-1` / `--solid-2` + `--shadow-2` (menus) or `--shadow-3` (dialogs, windows). |
| **Wells** | Inset areas: item slots, chart wells, segmented controls | `--well` or `--inset` + `--inset-shadow`. Empty slot: `--glint`. |

**Rules:**
- **Don't nest sheets.** Surfaces are translucent, so stacking them shows. Inside a sheet, use rows, wells or hairlines (`--line`).
- **Hover** is a wash, never movement: `--wash-hover` (rows, list items, icon keys) or one surface step up (`--surface-2`), with opacity or background only. It arrives in `--t-fast` and leaves in `--t-base`. No translateY lift on rows or cards.
- **Press** is the one exception to "nothing moves": a key gives a little (`--press`, 0.97), an icon key a little more (`--press-icon`, 0.9), a card barely (`--press-card`, 0.985), in `--t-fast`. Rows, menu items and links never move: a row darkens a step (`--wash-press`), a link dims. See §9.
- **Captures of the app** (landing, home card) sit in `.app-window` with `.iv-dark` on it: the app's ink in every theme, `--r-lg`, a lit top edge and rim, and `--window-depth` (`--contact` + `--shadow-3`) under it.

---

## 3. Colour

Use tokens only. Never write a raw hex or `rgb()` in a component, except a computed alpha of a token's `-rgb` triple (`rgb(var(--brand-rgb) / 0.12)`).

| Token | Meaning | Use for |
|---|---|---|
| `--ink-0`, `--ink-1` | Night ink | Chrome, page ground |
| `--surface-1…4` | Translucent sheets, in steps | 1 = sheet, 2 = hover or selected, 3 = pressed or strong, 4 = rare |
| `--solid-1`, `--solid-2` | Opaque surfaces | Anything that must hide what's behind: menus, sticky table heads, tooltips |
| `--line`, `--line-2`, `--line-3` | Hairlines | Dividers (1), borders of inputs (2), emphasis (3) |
| `--text-1` | Primary text, figures | Titles, values |
| `--text-2` | Body | Paragraphs, secondary values |
| `--text-3` | Labels, meta, units | "Last 24 h", "LP", column heads |
| `--text-4` | Quiet | Placeholders, disabled, ranks in a list |
| `--brand` (`#7b6dff`), `--brand-hi`, `--brand-a08/16/28` | **Invade itself** | The one primary action, the active place (nav, tab), focus, the viewed player, the light, chart lines. **Never data.** |
| `--win` / `--loss` (blue / red) | Good / bad **for you** | Win/loss, ally/enemy, ahead/behind, gaps (+0.31 / −0.5). Never decoration. |
| `--gold-c` | Gold | Gold amounts, MVP |
| `--ace` | ACE | The ACE tag (best player of the losing team) only: in the dial, the compact row, the scoreboard badge (`.iv-badge.ace`) |
| `--score-gold-rgb`, `--score-peak-rgb`, `--score-glow` | An exceptional game | A `PerfDial` from 80 (clean gold) and 90 (brighter): the only glow in the system, soft and still |
| `--tier-*` | Rank tiers | Rank names, crests and their soft tints only |
| `--warn` | Warnings | The rare warning line |

**Light theme:** comes only from `tokens-light.css`, imported after `tokens.css`. White sheets lifted by a soft shadow, the dark grain at half strength, a plain hairline edge. No page-specific theme overrides, no `[data-theme]` forks in components. A dark piece on a light page (an app capture, a game stage) takes `.iv-dark`.

---

## 4. Typography

- **Font:** `var(--font)`: Archivo at normal width, with Geist behind it for Cyrillic. Variable weight. Never another family.
- **Case:** sentence case everywhere ("Best games", not "Best Games"). No all-caps headings, except the app's tiny overlay labels.
- **Figures:** `.iv-fig`, weight 700, `font-stretch: var(--fig)` (92%), tabular, −0.01em, and the engraved mask, which fades the bottom of the glyphs. Units follow in `.iv-unit` / `--text-3`. Every number in a table or list is tabular (`.num`, `.tabular`).
- **Weights:** titles 600 (650 for the largest), body 400–500, labels 500. Never 800+.
- **Tracking:** titles −0.01 to −0.02em; body 0; labels 0.

| Scale | Page title | Section / panel title | Body | Labels / meta |
|---|---|---|---|---|
| **App** | 20px | 14px | 13px | 12px |
| **Site** | 28–32px | 16px | 13–14px | 12–13px |
| **Landing** (`.ap-*` in core) | display 44–64px · h2 30–40px · h3 22–26px | lead 15–17px | 14–15px | 12–13px |

On touch screens, inputs are at least **16px** (iOS zooms otherwise) and text is never under 11px.

---

## 5. Shape and space

- **Radii:**
  - `--r-xs` 3px: tiny chips, inner slots
  - `--r-sm` 5px: controls, badges, rows, item icons
  - `--r-md` 8px: panels, media
  - `--r-lg` 12px: windows, large sheets
  - No other radii, no pills, no cut corners.
- **Spacing:** 4px steps. Common values are 4 · 8 · 12 · 16 · 24 · 32 · 48. Panel padding 16px (14px dense); row height 44px (lists) or 64–72px (match rows); gap between rows 4px; gap between panels 12–16px.
- **Widths:**
  - site content 1040–1240px
  - reading text 640–680px
  - side column 320–360px
- **Layout:** each product keeps its own layout. The website's pages have their own disposition (left profile card, Performance panel, match history); never import the app's layout into the site or the other way round. Share components, not page structure.

---

## 6. Recipes

### Card / panel

```html
<section class="iv-panel">
  <header class="iv-panel-head"><h2>Champions</h2> <span class="meta">Patch 16.20</span></header>
  …rows separated by 1px var(--line)…
</section>
```
Featured: add `.lit-sheet` (site) to catch the light.

### Match row (the app's, everywhere)

- Each game is **its own card**, with `gap: 4px` between cards and no shared panel.
- Background: `linear-gradient(90deg, var(--tint), var(--tint-end) 45%), var(--surface-1)`.
  - win: `--tint: rgb(var(--win-rgb) / var(--row-tint))`
  - loss: `--tint: rgb(var(--loss-rgb) / var(--row-tint))`
  - `--row-tint` is 0.15; a host may soften it (the desktop app: 0.08, 0.07 in light).
- A **3px edge** in `--win` / `--loss`, full height, rounded with the card's left corners.
- `box-shadow: var(--row)`, `border-radius: var(--r-sm)`.
- Hover: the `--wash-hover` wash and the `--edge-hover` edge fade in together (an overlay's opacity, nothing re-laid out); the quiet lines come up to `--text-2`, the chevron to `--text-1`, the star shows. Pressed: `--wash-press`. A game opened under its row rises 4px into place over `--t-slow`, once.
- Use `MatchRow` from this package when you can; copy this recipe only when you can't.
- Never put result edges on rows inside a rounded panel: the edge bends around the panel's corners.

### List row (players, champions)

- 44px tall, inside a sheet.
- Portrait 30px, `--r-sm`, `--portrait-sm`. Name in `--text-1` 600; `#tag` in `--text-3`.
- Rank: `RankCrest` 16px + the tier name in its `--tier-*` colour.
- Value right-aligned, tabular.
- A tier-tinted row may carry a faint left-to-right tint of `--tier-*` at ≤ 0.06.

### Stat / figure

Label (`--text-3`, 12–13px) above the value (`.iv-fig`, 20–40px), then a unit and an optional gap in `--win` / `--loss`. Sparkline below (§8).

### Buttons and controls (`.iv-btn`)

- **Default:** `.iv-btn`, lit from above with a contact shadow, 30px tall.
- **Variants:** `.sm` 26px, `.lg` 36px, `.ghost` (no fill), `.icon-only`, `.danger`.
- **`.primary`:** the violet gradient. **One per view**, for the main action (Download, Update).
- **Segmented:** `.iv-seg`, an inset well with a raised key (`--key`). With `autoInk()` the key is one element that glides to the chosen segment.
- **Tabs:** `.iv-tabs`, a straight violet underline on the active tab. With `autoInk()` the underline glides to the chosen tab.
- **Badges:** `.iv-badge` (`.brand`, `.win`, `.loss`, `.gold`).
- **Switches:** `.iv-switch`. Pointed at, the track takes the hover wash; pressed, the knob stretches toward where it goes; it slides in `--t-move`.
- **Selects:** `.iv-select`.
- **States, every control:** hover (a wash or a step up), pressed (§2), focus-visible (the `--focus` ring, rows included; never remove it), disabled (0.45, no hover, no press), busy (`useAction`: shown only past 300ms, the button keeps its width with `.iv-swap`, then the result, "Updated" or "Link copied", for 1.2s).
- **Touch:** controls are at least 40px tall on `(pointer: coarse)`; mouse sizes stay as above.
- **Material hooks:** a host restyles buttons, segmented bars and selects through custom properties (`--r-ctl`, `--r-seg`, `--ctl-blur`, `--btn-active`, `--btn-press`, `--seg`, `--select`…, listed in `primitives.css`), each defaulting to the look above. The desktop app sets them for its glass controls; invade.lol keeps the defaults.

### Tooltip / menu

`--solid-2`, `--r-sm`, `--shadow-2`, 12px text, a fade in `--t-fast`. One tooltip for the whole page (`showTip`; `delegateTips()` turns every `title` into it): it opens after 350ms, at once on a neighbour within 600ms of the last one closing, and on keyboard focus. On touch, a tap shows it; never hover-only.

Menus open from their trigger: a 4px rise, a 0.98 scale and a fade in `--t-base`; they leave faster than they came (`--t-fast`). Items take the row recipe.

---

## 7. Data components (this package)

| Need | Use |
|---|---|
| A game's score (0–100, place, MVP/ACE) | `PerfDial` |
| How the player's teammates played (great → poor team) | `TeamBadge` (`teamRating`): win colour for a good team, loss colour for a bad one, ink for average |
| A rank | `RankCrest` (small, inline) / `emblem` prop for the full emblem where designed |
| A player's rank in a row | `RankTag`: the small crest, the tier in its `--tier-*` colour, LP in `--text-3`; "now" in `--text-4` when it is not the rank from the game's time |
| A known pro in a row | `ProTag`: a badge's well with their photo, "Pro", their name and team, linking to their pro page. Ink only, never violet |
| LP over time | `LpGraph` |
| A trend next to a figure | `TrendLine` (with `span` so noise reads gently) |
| A match in a list | `MatchRow` / `MatchList` / `MoreMatches` |
| A match opened | `MatchDetailPanel` (`Scoreboard`, `PlayerDetail`, `Breakdown`, `GoldChart`, `Timeline`, `BuildTab`) |
| Who a player is, on their profile | `PlayerHeader`: the host adds the main role and champions (`mains`), the Invade counts (`social`), Share profile and Edit, the accounts line |
| Champions, roles, mates | `ChampionTable`, `RolesPanel`, `PlayedWithPanel` (titled "Teammates") |
| Items, runes, icons | `ItemIcons`, `RunePage`, `ChampIcon`, `RoleIcon`, `ObjectiveIcon` |
| A stat's name (KDA, damage, taken, gold, CS, vision) | `StatLabel`: Riot's own glyph (`StatIcon`, from the client's post-game scoreboard) in `--text-3`, then the name. When the name does not fit, it hides and the icon stays with the name in a tooltip (hover, or a tap on touch); labels in one `group` hide together. `bare` for an icon alone next to a figure. |

Before you write a new component, check this list and the package README. If two hosts need it, it belongs in this package.

---

## 8. Charts

- **One violet line** (`--brand`, 1.5–2px) with a **soft area fade** under it (brand at ~0.18 → 0).
- **Guides** are hairlines that are almost invisible (`--line`); labels are tiny `--text-3`.
- **Markers:** one end dot. On hover: a hairline, a dot and a compact neutral tooltip.
- A target or benchmark is a faint dashed hairline.
- **Never:** red/green fills, win/loss colouring, coloured tier bands, grids or boxes.
- **Domain:** pad it so normal noise looks calm; use monotone interpolation, no overshoot.

---

## 9. Motion

- **Tokens:** two curves, `--ease` (fades, washes) and `--ease-move` (what travels: a tab's underline, a segment's key, a switch's knob); three durations, `--t-fast` 100ms (what answers the hand: a press, a hover arriving, what closes), `--t-base` 180ms (what follows it: a hover leaving, a release, a colour, a selection), `--t-slow` 240ms (what enters, travels or opens). `--t-move` is the travel's, 0 with reduced motion.
- **Controls:** fades and washes, plus the press (§2) and the selected mark's travel. Nothing delays an action; nothing animates on scroll; nothing loops but a busy spinner and a first-load skeleton.
- **Lists:** the first 8 rows of a list arrive 24ms apart with a 4px rise, the first time it fills (`MatchList`; the app's `v-enter`); never on a filter, a sort or "Show more".
- **Figures** count up only when they change in front of the player (the LP after an update, `useTween`); a figure shown for the first time, or for someone else, is simply there.
- **Charts:** the hover guide glides from point to point in 80ms, linear.
- **Pages** fade in (opacity, 140ms); the old one is gone at once.
- **Landing scroll motion:** `--ease-glide` / `--ease-settle`, 600–1300ms.
  - text rises 12–20px and fades, line by line, staggered
  - pictures scale from ~0.9 and sharpen
  - figures count up, dial arcs and chart lines draw in
- **Technique:** transforms and opacity only; one rAF loop + IntersectionObserver.
- **Data that changes** (a filter, a rank, a role, a new minute): the last answer stays on screen until the next has arrived, then swaps in one go (`useStableData`). No empty frame, no skeleton, no half-updated mix; skeletons are for a first load only. An answer slower than 200 ms dims what it will replace to 0.85; a fast one shows nothing.
- **Entrance motion plays once per view** (dial arcs drawing in): never again on a filter change, an appended page or a late score.
- **No** bounce, flash, parallax circus or hover lifts.
- **`prefers-reduced-motion`:** show the final state, static: colours still change; every scale, slide, stagger and count is dropped (`--press*` are `none`, `--t-move` is 0).

---

## 10. Images

- Every game image goes through invade.lol's proxy: `/cdn/<patch>/<kind>/<id>` (champion, splash, centered, ability, item, spell, perk, perkstyle, profile-icon, emblem). Never ddragon or CommunityDragon directly; CI (`check-cdn`) enforces it in the app.
- **App captures:**
  - real app UI with **fictional names only**: the app's dev mocks hold real Riot IDs, so swap them before you capture
  - WebP/AVIF at 1× and 2× with explicit width and height
  - lazy-load everything but the hero
- **Gameplay:** only the stills already in the site's public assets; never personal recordings.

---

## 11. Mobile and touch

- No horizontal page scroll at 320–1920px. Wide tables scroll inside their own panel, with the name column pinned.
- Tap targets ≥ 40px on touch; inputs 16px; anything shown on hover also shows on tap.
- Below 1024px, side panels stack under the feed. Long feeds load older items on a tap ("Show older games"), so the panels below stay reachable.

---

## 12. Checklist before you ship a page

- [ ] Only tokens: no raw colours, no new radii, no new shadows.
- [ ] The page has one ground with one light; sheets aren't nested; one or two lit sheets at most.
- [ ] One `.primary` button.
- [ ] Type matches the scale for its product (app / site / landing); figures use `.iv-fig`, numbers are tabular.
- [ ] Colour carries meaning (violet = Invade, blue/red = for you, gold, ACE green, tiers) and nothing else is coloured.
- [ ] Charts are one violet line with a fade.
- [ ] Shared components used where they exist (`MatchRow`, `PerfDial`, `RankCrest`, `LpGraph`…).
- [ ] Looks right in dark **and** light, at 390px and 1440px; no horizontal scroll; touch targets ≥ 40px.
- [ ] Every control has hover, pressed and focus-visible from the recipes (§2, §6); icons that need a name have a tooltip.
- [ ] Motion respects reduced motion.
- [ ] Images via `/cdn`; fictional names only in demos and captures.
- [ ] The website keeps its own layout; only look and shared components come from the app.
