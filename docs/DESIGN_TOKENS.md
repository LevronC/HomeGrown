# Matchday 27: Design Tokens

Extracted from `/refs/MoConsulting-Legal-Nurse-Consulting` (`app/globals.css`, `app/layout.tsx`, `app/page.tsx`, `components/ui/Button.tsx`, `components/ui/Card.tsx`, `components/layout/Header.tsx`, `components/sections/Hero.tsx`, `lib/motion.ts`) and verified against `https://mo-consulting-legal-nurse-consultin-eight.vercel.app/` with Playwright at `1440x900` and `390x844` (screenshots in `docs/ref/`).

Neutrals, typography, spacing, layout rhythm, rules, radii, and motion come from MoConsulting. Accents are replaced with the Stetson palette from `docs/BRIEF.md` section 3.2.

---

## 1. Fonts (Finalized Choice: B2 + C)

| Token | Font | Weight(s) | Subset | Use |
|---|---|---|---|---|
| `--font-sans` | **Hanken Grotesk** (`next/font/google`) | `400` (body), `500` (headings, buttons, nav), `600` (eyebrows, section subheads) | `latin` | All UI, headings, lineup copy, and body text |
| `--font-broadcast` | **Barlow Condensed** (`next/font/google`, `tabular-nums lining-nums`) | `600` (clock, match minutes, stat figures), `700` (kit number `27`) | `latin` | **Broadcast numbers only** (scorebug clock, match minutes, kit `#27`, stat strip figures). Nothing else uses Barlow. |

---

## 2. Type Scale (Desktop 1440px / Mobile 390px)

Measured from MoConsulting live computed styles and Tailwind classes:

| Role | Mobile (`390px`) | Desktop (`1440px`) | Weight | Tracking / Case | Tailwind Pattern |
|---|---|---|---|---|---|
| Display H1 | `37.6px` / `36.85px` (`2.35rem` / `0.98`) | `120px` / `114px` (`7.5rem` / `0.95`) | `500` | `normal` | `text-[2.35rem] font-medium leading-[0.98] sm:text-5xl md:text-6xl lg:text-7xl xl:text-[7.5rem] xl:leading-[0.95]` |
| Section H2 | `30px` / `37.5px` (`1.875rem` / `1.25`) | `60px` / `75px` (`3.75rem` / `1.25`) | `500` | `normal` | `text-3xl font-medium leading-tight sm:text-4xl md:text-6xl` |
| CTA Band H2 | `30px` / `37.5px` | `48px` / `48px` (`3rem` / `1.0`) | `500` | `normal` | `text-3xl font-medium sm:text-4xl md:text-5xl` |
| Card / Sub H3 | `24px` / `30px` (`1.5rem` / `1.25`) | `36px` / `45px` (`2.25rem` / `1.25`) | `500` | `normal` | `text-2xl font-medium sm:text-3xl md:text-4xl` (compact cards: `text-xl sm:text-2xl`) |
| Lead / Deck | `18px` / `24.75px` (`1.125rem`) | `24px` / `32px` (`1.5rem`) | `400` | `normal` | `text-lg leading-snug sm:text-xl md:text-2xl` |
| Body | `16px` / `24px` (`1rem` / `1.5`) | `16px` / `24px` | `400` | `normal` | `text-base leading-relaxed` (or `text-lg leading-relaxed` in editorial blocks) |
| Nav link | `16px` / `24px` | `18px` / `28px` | `500` | `normal` | `text-base font-medium xl:text-lg` |
| Button | `14px` / `20px` | `14px` / `20px` | `500` | `normal` | `text-sm font-medium` |
| Eyebrow | `12px` / `16px` (`0.75rem`) | `12px` / `16px` (`sm:text-sm` = `14px`) | `600` | `0.18em` (`2.16px`), `uppercase` | `text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm` |

---

## 3. Colour Palette & WCAG AA Contrast Audit

### 3.1 Base Neutrals (from MoConsulting)

| Token | Hex | Role | Source |
|---|---|---|---|
| `--background` | `#FFFFFF` | Paper / primary light canvas, kit white, pitch lines | MoConsulting `:root` |
| `--surface` | `#F5F1EC` | Warm editorial stone surface for inset blocks & quiet panels | MoConsulting `:root` |
| `--foreground` | `#000000` | Primary ink on paper/surface; dark section canvas | MoConsulting `:root` |
| `--primary` | `#000000` | Primary dark ink / structural dark band | MoConsulting `:root` |
| `--muted` | `#454545` | Secondary body copy, metadata, captions | MoConsulting `:root` |
| `--rule` | `rgba(0, 0, 0, 0.10)` | Header/footer dividers (`border-black/10`) | MoConsulting `Header.tsx`, `Footer.tsx` |
| `--rule-strong` | `rgba(0, 0, 0, 0.15)` | Editorial inline stat rules (`border-black/15`) | MoConsulting `app/page.tsx` |
| `--rule-subtle` | `rgba(0, 0, 0, 0.05)` | Footer sub-bar divider (`border-black/5`) | MoConsulting `Footer.tsx` |

### 3.2 Stetson Accents (replacing MoConsulting `#FF671F` / `#07175A`)

| Token | Hex | Pantone | Role |
|---|---|---|---|
| `--stetson-green` | `#095540` | PMS 343 C (brand guides also note `#00523E`) | Primary brand colour: kit, key UI fills, headlines/eyebrows on paper, dark green broadcast band |
| `--stetson-green-dark` | `#063B2C` | — | Hover/active state for `--stetson-green` fills |
| `--hatter-green` | `#3B8729` | PMS 363 C | Secondary accent: pitch-line telestration highlights, active pill fills with black ink, large display accents |
| `--white` | `#FFFFFF` | — | Kit, pitch lines, type on `--stetson-green` and `--primary` |

*(Do not use MoConsulting's `#07175A` navy or `#FF671F` orange. Replace `#07175A` dark feature bands with `--stetson-green` `#095540` or `--primary` `#000000`.)*

### 3.3 WCAG 2.1 AA Contrast Matrix

Computed from exact sRGB luminance (`>= 4.5:1` for normal text, `>= 3.0:1` for large text `>= 18.66px bold` or `>= 24px` and UI graphics):

| Foreground | Background | Ratio | Normal Text (4.5:1) | Large Text / UI (3.0:1) | Usage Rule |
|---|---|---|---|---|---|
| `#000000` (`--foreground`) | `#FFFFFF` (`--background`) | **21.00:1** | Pass | Pass | Primary text on paper |
| `#000000` (`--foreground`) | `#F5F1EC` (`--surface`) | **18.68:1** | Pass | Pass | Primary text on stone cards |
| `#454545` (`--muted`) | `#FFFFFF` (`--background`) | **9.59:1** | Pass | Pass | Secondary copy on paper |
| `#454545` (`--muted`) | `#F5F1EC` (`--surface`) | **8.53:1** | Pass | Pass | Secondary copy on stone |
| `#095540` (`--stetson-green`) | `#FFFFFF` (`--background`) | **8.80:1** | Pass | Pass | Eyebrows, links, headlines on paper |
| `#095540` (`--stetson-green`) | `#F5F1EC` (`--surface`) | **7.83:1** | Pass | Pass | Eyebrows, badges on stone |
| `#00523E` (alt Stetson green) | `#FFFFFF` (`--background`) | **9.22:1** | Pass | Pass | Passes identically |
| `#FFFFFF` (`--white`) | `#095540` (`--stetson-green`) | **8.80:1** | Pass | Pass | Scorebug, primary green bands, white text on kit/buttons |
| `#FFFFFF` (`--white`) | `#000000` (`--primary`) | **21.00:1** | Pass | Pass | Dark broadcast sections, footer CTA band |
| `#000000` (`--foreground`) | `#3B8729` (`--hatter-green`) | **4.68:1** | Pass | Pass | Primary CTA button (`bg-hatter-green text-black`, matching MoConsulting's dark-ink-on-accent button) |
| `#3B8729` (`--hatter-green`) | `#FFFFFF` (`--background`) | **4.48:1** | **FAIL** (0.02 short) | Pass | **Never use `--hatter-green` for normal-sized text on white/stone.** Use `--stetson-green` (`8.80:1`) for light-background text and keep `--hatter-green` for pitch-line SVG strokes, active indicators (`>= 3:1`), or fills with `#000000` ink (`4.68:1`). |
| `#3B8729` (`--hatter-green`) | `#F5F1EC` (`--surface`) | **3.99:1** | **FAIL** | Pass | Graphics / large text only |
| `#FFFFFF` (`--white`) | `#3B8729` (`--hatter-green`) | **4.48:1** | **FAIL** (0.02 short) | Pass | Do not put small white text on `--hatter-green`; use `#095540` (`8.80:1`) for white text or `#000000` on `#3B8729` (`4.68:1`). |

---

## 4. Layout, Grid, Spacing & Radii

Measured from MoConsulting:

| Token | Value | Notes |
|---|---|---|
| Container max width | `1280px` (`max-w-7xl`) | Centered with `mx-auto` |
| Horizontal gutter | `16px` (`px-4`, `<640px`), `24px` (`sm:px-6`, `>=640px`) | Consistent across header, sections, footer |
| Section vertical padding | `64px` (`py-16`, mobile) / `80px`–`96px` (`sm:py-20` / `sm:py-24`, desktop) | Editorial breathing room |
| Split grid ratios | `md:grid-cols-[0.9fr_1.1fr]`, `md:grid-cols-[0.8fr_1.2fr]`, `md:grid-cols-[1fr_auto]` | Asymmetric editorial splits; avoid equal 3x3 bento grids (`BRIEF.md` 3.3) |
| Card / feature media radius | `16px` (`rounded-2xl`) | Hero card (`max-w-[780px]`), audience cards, visual story frames |
| Button / pill radius | `9999px` (`rounded-full`) | Buttons, scorebug pills, skip link |
| Image aspect ratios | `4 / 5` (`aspect-[4/5]`) for editorial cards; `16 / 9` for broadcast Earth Studio frames | `object-cover` |
| Hairline rules | `1px solid rgba(0,0,0,0.10)` (section/bar), `1px solid rgba(0,0,0,0.15)` (inline stat rows `pt-3`) | Used instead of heavy drop shadows where possible |
| Hero card shadow | `0 24px 80px rgba(0, 0, 0, 0.16)` | Used only on floating hero/overlay cards |

---

## 5. Button Specs

From `components/ui/Button.tsx` and computed styles:

- **Shape & hit target:** `inline-flex min-h-11 items-center justify-center gap-3 rounded-full` (`44px` minimum height, WCAG touch target compliant).
- **Padding:** `px-6 py-3` (`12px 24px` mobile), `sm:px-7` (`12px 28px` desktop).
- **Typography:** `text-sm font-medium` (`14px` / `20px`, weight `500`).
- **Focus ring:** `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--stetson-green)]`.
- **Variants (adapted to Stetson):**
  - `primary`: `bg-[var(--stetson-green)] text-white hover:bg-[var(--stetson-green-dark)]` (`8.80:1` contrast) — or `bg-[var(--hatter-green)] text-black hover:bg-[var(--stetson-green)] hover:text-white`.
  - `secondary`: `border border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white`.
  - `ghost`: `text-[var(--primary)] hover:bg-black/5`.
- **Icon micro-interaction:** `16x16` arrow in an overflow-hidden box sliding diagonally (`translate-x-4 -translate-y-4`) over `200ms cubic-bezier(0.65, 0, 0.35, 1)`.

---

## 6. Motion Timings & Easing

From `globals.css`, `lib/motion.ts`, `Button.tsx`, and `SmoothScrollProvider.tsx`:

| Token | Value | Use |
|---|---|---|
| `--ease-out-expo` | `cubic-bezier(0.25, 0.1, 0.25, 1)` | Section/editorial reveal (`0.8s`), header transition (`0.5s`) |
| `--ease-ui` | `cubic-bezier(0.65, 0, 0.35, 1)` | Buttons (`200ms`), links/cards (`300ms`), media zoom (`500ms`) |
| `fadeUp` distance | `y: 24px`, `opacity: 0 -> 1`, viewport margin `-80px`, `once: true` | Content blocks |
| `staggerChildren` | `0.1s` (`100ms`) | Sequential lineup / skill reveal |
| Lenis smooth scroll | `lerp: 0.08`, `smoothWheel: true` | Disabled automatically when `prefers-reduced-motion: reduce` |
| Broadcast cuts (match-specific) | Hard cut (`0ms`) for live; short wipe (`280ms` in and out together, `--ease-ui`) into/out of replays | Per `BRIEF.md` 6.5 |

**Phase 5 motion pass (2026-12-11).** One easing family: the two curves above, nothing else (`tests/motion.test.ts` fails on any other cubic-bezier, on `linear` DOM timings, on a transition without a token curve, and on a duration outside 200, 280, 300, 500 and 800 ms). Code that animates outside CSS reads `src/lib/motion.ts`. Durations in use: buttons and pill links 200 ms `--ease-ui`; descent stills 300 ms; still crossfade and the reduced-motion fallback 500 ms `--ease-ui`; scorebug show 500 ms `--ease-out-expo`; reveals and telestration labels 800 ms `--ease-out-expo`; replay wipe 140 + 140 ms `--ease-ui` (`--duration-wipe: 280ms`). Wipes are for replays only: the lineup card and the transfer graphics now reveal by mask-and-rise like every other panel. Removed as show-off: the telestration ring "pop" (a spring overshoot as the pen reached each node), and both non-replay wipes. Scroll-driven camera motion (smootherstep entry blends, 14/s damped follow) is unchanged: it is a function of scroll, not a timed animation. The half-time camera drift (about 0.2 degrees per second at most, `src/lib/stadium/drift.ts`) is the one time-based camera motion.
