# Matchday 27: Standing Brief

## 1. What this is

A private, art-directed portfolio for Levi Cheptoyek, told as one home matchday at Spec Martin Stadium in DeLand, Florida. Levi wears No. 27 in Stetson green and white. The visitor watches the match from kickoff to full time, and each phase of the match carries part of his work, background and community.

It is not the recruiter portfolio. That site stays as it is and is linked from this one at all times ("Quick view"). This site is shown only where design taste, UI craft and product thinking are being judged.

The bar: a design-literate person scrolls it once and remembers it. It should feel like a well-directed sports broadcast crossed with an editorial magazine. It must stay smooth, readable and quick; total scroll time at a normal pace is about 2 to 3 minutes.

### 1.1 Priorities when time is short

1. The first 15 seconds take the visitor from Kween to Spec Martin; the lineup reveal follows immediately.
2. One passing-move replay (section 3) executed perfectly. This is the idea people remember.
3. Everything else is "good", not "perfect".

### 1.2 Scope

- **v1:** sections 0 to 8 in section 4, procedural R3F stadium scene, real-imagery staged globe descent, splat portrait, filmed clips, no sound.
- **v2 (later, separate phase):** a tactical cam: free, constrained orbit of our own stadium scene with broadcast camera presets as jump points, inserted between sections 6 and 7. No Google services or API key needed. Optional sound. Nothing in v1 may depend on v2.

## 2. Non-negotiables

1. **Built-in-code stadium.** The stadium is a stylised 3D scene built in code (React Three Fiber), inspired by Spec Martin Stadium: two long side stands, the press box and main stand on the WEST, the field following the real field bearing, four floodlight towers. No downloaded stadium models. Section 0 may use public-domain real imagery from USGS, NASA and USDA, and US Census Bureau boundaries. No Google products. The stadium stays procedural.
2. **Levi's real face.** A Gaussian-splat capture for the portrait moment and real filmed clips (alpha video) for motion. No generic or AI-generated avatar, no rigged 3D body, no cartoon.
3. **Football must be correct.** See section 6. If unsure about a rule, position or broadcast convention, check the IFAB Laws of the Game or ask; do not guess.
4. **Everything readable without the 3D.** All text is real DOM text, never baked into canvas or video. The site works with 3D disabled (using pre-rendered preset stills), on a phone, and with `prefers-reduced-motion`.
5. **No invented facts.** All project, experience and metric content comes from Levi's existing portfolio repo (`~/Cheptoyek_Levi_Portfolio`, its content file) or his resume. Anything not found there is written as `[CONFIRM: ...]` and listed in the phase report.
6. **Private by default.** `noindex, nofollow`, `robots.txt` disallow all, no sitemap, no analytics that identify visitors.

## 3. Visual language

### 3.1 Base style: MoConsulting

Levi's MoConsulting site (https://mo-consulting-legal-nurse-consultin-eight.vercel.app/) is the reference for typography, layout rhythm, spacing, imagery treatment, buttons and navigation. Take its system, not its content.

- Phase 0 extracts its real tokens. Source of truth in this order: Levi's local MoConsulting repo, then computed styles from the live site via Playwright.
- Keep its neutrals (paper, ink, muted text, rules) and its fonts. Replace its accent colours with the Stetson palette below.

### 3.2 Colour

| Token | Use | Value |
|---|---|---|
| `--stetson-green` | Primary. Kit, key UI, headlines on paper | PMS 343 C, about `#095540` (verify against Stetson's official brand guide; some sources list `#00523E`) |
| `--hatter-green` | Secondary accent, pitch-line highlight, active states | PMS 363 C, about `#3B8729` (verify) |
| `--white` | Kit, pitch lines, type on green | `#FFFFFF` |
| Neutrals | Paper, ink, rules, muted | From MoConsulting tokens |
| Grass | Mowing-stripe turf inside the 3D stadium only. Never paint fake grass on DOM UI | n/a |

Use Stetson colours, not Stetson or Hatters logos, wordmarks or mascots (trademarks). The kit is a plain green shirt with white trim, white `27` and `CHEPTOYEK` on the back.

### 3.3 Banned (the "AI slop" list)

- Purple, violet, indigo or blue-purple gradients. Gradient mesh blobs. Neon glow. Glassmorphism cards.
- Bento grids of identical rounded cards with a line icon each. Sparkle or magic-wand icons. Emoji anywhere.
- Em dashes and en dashes used as punctuation in site copy. Rewrite the sentence instead.
  - Use "→" for before/after figures (30 → 12 min) and "to" for ranges (111 to 130 ms). Never a dash for either. "→" is allowed only in before/after figures (stats, metrics), never as decoration in prose or headings.
- Words: passionate, journey, leverage, seamless, robust, cutting-edge, innovative, unlock, elevate, empower, delve, harness, synergy, game-changer, "at the intersection of", "I build things", "crafting", "Hi, I'm Levi".
- Typewriter text, cursor-follower blobs, parallax for its own sake, scroll-jacking that fights the user, autoplaying sound.
- Fake stats. Every number traces to a source.

### 3.4 Copy voice

Short, specific, plain. Present tense. Football vocabulary used accurately and lightly; the metaphor frames the content and never replaces it. A recruiter-level reader understands what each project does in one read.

Direction, not final copy:
- Good: "Kickoff 4:40 p.m. EDT. Spec Martin Stadium." / "12'. Gripper. Compliance for student investment funds. When the evidence is thin, it says so instead of guessing."
- Bad: "Step into my world of code and creativity, where every line tells a story."

### 3.5 Art direction (3D scene)

Matte, editorial, calm. Mowing-stripe grass, soft late-afternoon sun from the west-southwest at the kickoff angle, soft shadows, Stetson green and white for stands and accents, paper/ink neutrals from `DESIGN_TOKENS.md` for the UI. No neon, no heavy bloom, no purple, no video-game look. It should feel like an architectural model photographed well.

## 4. The matchday (information architecture, v1)

One continuous scroll. A slim broadcast scorebug in the top corner shows match time and section, and doubles as navigation. The "Quick view" link to the recruiter portfolio is always visible.

| # | Section | Football frame | Content | Primary visual |
|---|---|---|---|---|
| 0 | Pre-match | Travel to the ground | Cheminy, Kween District, Uganda. Below Mount Elgon. Florida. Volusia County. DeLand. Spec Martin Stadium. Home ground. | Real-imagery globe and a raised great-circle arc from Cheminy to DeLand; a continuous descent through Florida, Volusia County and DeLand with Census outlines and plain DOM captions; north-up Spec Martin aerial followed by the procedural stadium assembling over the photo, which fades to paper |
| 1 | Team news | Lineup graphic, player reveal | Name, No. 27, position, Stetson CS, minors | Gaussian-splat portrait of Levi in kit; broadcast lineup card |
| 2 | Team sheet | Starting XI in a formation | Skills grouped by role on a correct 4-3-3 (6.4). Bench = secondary tools | High behind-goal 3D view from our own end (own goal at the bottom, per 6.4) + in-scene 4-3-3 formation |
| 3 | First half | Three key moments with match minutes | Gripper, Mukwano, Floor-Level Localization. Each: what it is, his part, stack, result. Its architecture drawn as a passing move on the pitch | Live view from main camera, replay from a second camera preset with the passing move in 3D |
| 4 | Half-time | Dressing room, 15-minute interval | Background: Uganda, first-generation student, why software, how he works | Quieter editorial layout, filmed clip, stills |
| 5 | Second half | Transfers, loan spells, honours, armband | Experience: Airtel Uganda 2024 as first club before transferring to Stetson; post-Stetson internships as loan spells (The Salvation Army 2025, AdventHealth 2026); Stetson Honors Program as first team. Then a compact "also played for" list (client sites), an honours list (credentials) and the armband (leadership) | Transfer-window graphic over an aerial preset |
| 6 | Home end | The supporters | DeLand community work: HHI (including the hhi2001.org site), Rising Against All Odds, Bonner Program | Camera turning high and wide over the stadium toward the horizon |
| 7 | Stoppage time | Fourth official's board | What he is working on right now | Added-time board graphic |
| 8 | Full time | Final whistle, post-match press conference | Contact, resume, GitHub, LinkedIn, Quick view | Stadium at dusk (kickoff+115m sun angle); footer |

(v2 inserts "Tactical cam" between 6 and 7. Build the scorebug and section registry so a section can be inserted without renumbering code.)

Content source: `docs/CONTENT.md` (seeded from the live recruiter portfolio, with every fact mapped to a section, draft copy, passing-move drafts and open questions). Verify it against the portfolio repo's content file; the repo wins on any conflict. CivicPulse stays behind a boolean flag, default off.

## 5. Technical direction

- **Stack:** Next.js (current stable, App Router), TypeScript strict, Tailwind with tokens from Phase 0, React Three Fiber + drei (shared stadium scene and splat portrait), MapLibre GL JS v5+ for section 0, GSAP ScrollTrigger, Lenis smooth scroll, and one maintained three.js Gaussian-splat renderer (chosen in Phase 0). Deploy on Vercel.
- **Scene & camera pipeline:** One shared R3F stadium scene, preceded by a MapLibre globe in section 0. Destroy the map and release its WebGL context after handover. Pitch lines, formation dots, passing moves and labels are objects in the scene, so they stay aligned in every camera. Scroll drives camera moves between named presets (`docs/SHOTLIST.md`). Keep the splat portrait (section 1) and filmed alpha video clips (section 4 / walk-out). A build/script generates still renders of each camera preset for reduced motion and no-WebGL fallback.
- **Performance budgets:** initial JS before 3D under 200 KB gzipped; hero poster visible under 2.5 s on fast 4G; 60 fps on a recent laptop, no worse than 30 fps on a mid-range phone (lower-detail mobile mode); full mobile scroll under 25 MB transferred.
- **Accessibility:** semantic landmarks, keyboard-reachable scorebug nav, visible focus, captions on any clip with speech, alt text for every still, AA contrast, `prefers-reduced-motion` and no-WebGL modes crossfade pre-rendered preset stills.
- **No sound in v1.**

## 6. Football correctness reference

### 6.1 Pitch (IFAB Law 1)

- Standard pitch: **105 m** (touchline) by **68 m** (goal line). The stylised stadium is built around this Law 1 pitch (`docs/PITCH.md`).
- Goal: 7.32 m between the inside of the posts, 2.44 m crossbar height.
- Goal area: lines 5.5 m from the inside of each post, extending 5.5 m into the field.
- Penalty area: lines 16.5 m from the inside of each post, extending 16.5 m into the field (40.32 m wide).
- Penalty mark 11 m from the midpoint between the posts. Penalty arc: radius 9.15 m from the penalty mark, drawn outside the penalty area only.
- Centre circle radius 9.15 m, centre mark, halfway line. Corner arcs radius 1 m.
- All lines the same width, 12 cm (Law 1 max). Lines belong to the areas they bound.

### 6.2 Match structure

- Two halves of 45 minutes; half-time interval no longer than 15 minutes.
- Before kickoff (sections 0 to 2) there is no running clock: the scorebug shows the kickoff time. The clock starts at 0:00 when section 3 begins.
- Match clock counts up. First half 0:00 to 45:00, then stoppage time shown as "45+2". The second half clock starts at 45:00 and runs to 90:00, then "90+n".
- The fourth official shows added time on a board near the end of each half.
- Home team listed first on the scorebug. Levi's side is the home team.

### 6.3 Kit and players (IFAB Law 4)

- Name above the number on the back. Number also on the shorts if shown.
- Goalkeeper wears colours distinct from outfield players and officials.
- Captain's armband, if used, goes on the left arm.
- No. 27 is a squad number, not a positional one. Position: `[CONFIRM: position. Default: central midfielder, No. 8 role (box-to-box), wearing 27]`.

### 6.4 Formation diagram (4-3-3)

- Drawn from the team's own perspective: own goal at the bottom, attacking upward. Right-sided players on the right of the diagram. Never mirror left and right.
- Positions: GK; RB, RCB, LCB, LB; DM, RCM, LCM; RW, ST, LW.
- Traditional numbers on placeholder dots: 1 GK, 2 RB, 5 and 4 CBs, 3 LB, 6 DM, 8 and 10 CMs, 7 RW, 9 ST, 11 LW. Levi's dot shows 27 in his chosen position.
- Skill-to-role mapping (labels readable without the metaphor):
  - GK, last line of defence: testing and security (pytest, Vitest, Playwright, row-level security).
  - Back four, the foundation: data and infrastructure (PostgreSQL, pgvector, Docker, AWS/Azure, CI).
  - Midfield, links everything: data access and backend (SQL/ORMs/Redis at DM, Python/FastAPI at RCM with No. 27, TypeScript/Node/APIs at LCM).
  - Front three, where results show: interfaces and AI (React/Next.js, RAG and retrieval, model orchestration). D3 sits on the bench.
  - Bench: secondary tools, 7 to 9 named substitutes.

### 6.5 Broadcast camera grammar (3D camera presets)

- **Main camera** on the halfway line, elevated in the WEST main stand (press-box side). Live play is always shown from this side.
- **Tight camera** beside it, following the ball carrier.
- **High tactical camera**: wider and higher, the whole outfield shape in view.
- **18-yard (16 m) cameras** level with each penalty-area line, same side as main.
- **High behind-goal cameras** at each end.
- **Reverse angle** from the opposite (EAST) stand: replays only. Cutting to it in live play breaks the 180-degree rule and flips the direction of attack.
- **Aerial/blimp** for establishing shots.
- Each project moment in section 3 opens live from the main camera, then replays from one other preset. Every preset's 3D position and look-at target in metres from the centre mark, FOV, and section assignment goes in `docs/SHOTLIST.md`.
- Cuts: hard cuts for live, a short wipe into and out of replays.
- Portrait phones: a preset may define a separate portrait frame (higher or steeper, same side of the pitch) when its landscape frame cannot show the required players at 390 px. It never crosses to the other side of the 180-degree line.

### 6.6 Place facts

- Spec Martin Memorial Stadium, 260 East Euclid Avenue, DeLand, FL. About 29.0201 N, 81.3000 W. About 6,000 seats, opened 1941, owned by the City of DeLand, home of Stetson football and DeLand High School football. Across the street from Melching Field (Stetson baseball).
- In the story it is "the home ground". Do not claim Stetson's soccer teams play there.
