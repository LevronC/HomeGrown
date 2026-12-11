# Matchday 27: Vertical Slice Review (Sections 0 to 2)

> **Status: INTERIM (Phase 3, 2026-12-09; round 2 decisions applied 2026-12-10).** No outside reviewers yet. This round is a strict self-review against `docs/BRIEF.md` plus Levi's own notes. Reviewer rows stay pending until real feedback arrives; a later pass will merge it in.

- **Preview URL:** `[DEPLOY PREVIEW URL PLACEHOLDER — noindex]`
- **Branch:** `phase-3-review` (from `phase-2-slice`)
- **Scope under review:** Sections 0 (`Pre-match`), 1 (`Team news`), and 2 (`Team sheet`). Sections 3 to 8 are placeholders.
- **How to test:** Send the link to 2 or 3 people with design taste. Watch them scroll without explaining anything. Note where they pause, squint, or skip.
- **After capture:** `docs/slice/v3/` (current), `docs/slice/v3/before/` (pre-handover-rework), `docs/slice/v2/` (first interim pass). Regenerate with `node scripts/capture-slice.mjs --out docs/slice/v3`.

---

## 1. Five Questions for Reviewers

1. **What did you feel in the first 10 seconds?** (Did the Mount Elgon to Spec Martin fly-in land clearly, or did anything feel abrupt or confusing?)
2. **What confused you?** (Any football framing, label, or UI piece that needed explaining?)
3. **Did it feel slow anywhere?** (Scroll pacing, card entrances, 3D responsiveness on laptop or phone?)
4. **What would you remove?** (Any card, badge, line, or visual element that feels unnecessary?)
5. **Would you keep scrolling?** (When you reach the end of Team sheet, do you want to see First half?)

---

## 2. Reviewer Notes Table

| Reviewer | Context (Device / Browser) | Q1: First 10 s | Q2: Confused | Q3: Slow anywhere | Q4: Remove | Q5: Keep scrolling | Extra notes |
|---|---|---|---|---|---|---|---|
| Reviewer 1 | pending | pending | pending | pending | pending | pending | pending |
| Reviewer 2 | pending | pending | pending | pending | pending | pending | pending |
| Reviewer 3 | pending | pending | pending | pending | pending | pending | pending |

---

## 3. Levi's Own Notes (laptop + phone, `?debug=1`)

The Phase 3 brief had these fields, all left blank. Nothing below is filled in on Levi's behalf.

| Field | Note |
|---|---|
| Laptop fps: globe move / team sheet | Not provided |
| Phone fps: globe move / team sheet | Not provided |
| First 10 seconds felt | Not provided |
| Slow, jumpy or confusing | Not provided |
| Looked cheap or off | Not provided |
| Portrait on the lineup card | Not provided (see V1: the self-review flags it) |
| What I'd remove | Not provided |

Headless measurement (regression signal only, not a substitute for the laptop and phone numbers above): `docs/slice/v2/fps.json`; Phase 5 re-measured the globe, the Gripper replay and full time in `docs/final/fps.json` (`npm run measure:fps`). Both widths hold 60 fps in headless Chromium (Metal ANGLE). The useful signal is main-thread load: under 4x CPU throttling at 390 px, a scripted 3 s scroll through the globe move took **13.8 s on `phase-2-slice`** (the main thread was saturated by a React re-render on every scroll event) and **3.4 s after T1**. The 1440 run's 7.8 s is wheel-event stepping overhead in the script and is the same before and after.

---

## 4. Interim Self-Review Against BRIEF.md

Method: every visible line read against 3.3 and 3.4; banned list grepped (`src/`, dashes, words, emoji, off-palette hex); slice recorded at 1440 x 900 and 390 x 844 (`docs/slice/v2/`); formation and camera checked in code and in projected screen space (`tests/camera-shots.test.ts`).

Effort: **S** under an hour, **M** a few hours, **L** a day or more, or needs Levi's input or a design decision. Status: **Done** in this branch, **Waiting** for Levi.

### 4.1 Pacing

| # | BRIEF | Finding | Change | Effort | Status |
|---|---|---|---|---|---|
| P1 | 1.1, 5 | Scroll and camera were disconnected after section 0. On crossing a section's centre line, the camera eased to a fixed preset on its own clock (about 0.5 s), so a slow scroll saw a jump and scrolling back and forth flipped it. | **System:** the camera pose is now a pure function of scroll. Each registry section declares `defaultPreset` and `cameraTransition` (`globe`, `scrub`, `cut`) and blends in over a shared entry window. Live sections hard-cut at the window midpoint (ready for section 3). `src/lib/stadium/cameraShots.ts`, `CameraRig.tsx`, `registry.ts`. | M | Done |
| P2 | 1.1 | The opening sat still: the globe rotation's smootherstep barely moves in the first quarter of the scroll, and the arc was a faint 1 px line, so the first scroll gave almost no feedback. | The arc is now a 2 px tube drawn progressively, with its tip running slightly ahead of the rotation from the first scroll pixel. It stays on the visible face of the globe. | S | Done |
| P3 | 1.1, 1 | Time to the lineup reveal: section 0 was 195 vh, plus a full extra viewport before the card was centred. | Section 0 is now a pinned stage (230 svh: 130 vh of globe move). The lineup card arrives right as the stage releases. In the 1440 capture the card is fully revealed at about 14 s, which includes a 1.5 s load wait and the script's pauses. Under the 15 s in 1.1 but close; a reviewer who lingers on the globe goes past it. Worth checking against real reviewers. | S | Done |
| P4 | 1 | Total slice length is reasonable. Sections 0 to 2 take about 30 s at 1440 and 19 s at 390 at reading pace, on track for 2 to 3 minutes over 9 sections. | None. | n/a | n/a |

### 4.2 Clarity

| # | BRIEF | Finding | Change | Effort | Status |
|---|---|---|---|---|---|
| C1 | 3.4 | The arrival card said kickoff twice in two formats ("KO 4:40 PM EDT · Oct 24, 2026" and "Kickoff 4:40 p.m. EDT."), with the scorebug showing it a third time. "Scroll to follow the line across the Atlantic to the home ground." was an instruction, not copy. | Origin: "Kween, Uganda. / On the slopes of Mount Elgon." Arrival: eyebrow "Saturday, October 24, 2026", "DeLand, Florida.", "Kickoff 4:40 p.m. EDT. Spec Martin Stadium, the home ground." (6.6 wording). | S | Done |
| C2 | 3.4, 3.3 | The stat strip used "X to Y" for both before/after figures (30 to 12 min) and a range (111 to 130 ms), so the p99 range read as a regression. Labels were terse ("CI tests (Mukwano)"). | Before/after figures use "→", matching `content.ts`; the range keeps "to" and its label says "range". Labels follow `content.ts` impactStrip. The `dt`/`dd` order was also inverted (value marked up as the term); fixed. | S | Done |
| C3 | 6.4 | The team sheet's line grouping (the point of 6.4) was only in one paragraph. The list was in reading order with no line headings, and role titles ("Primary Database") repeated the skill. | Printed team sheet grouped by line, with the 6.4 role lines as headings ("Back four: The foundation: data and infrastructure"). Rows show number, position and skills. | M | Done |
| C4 | 3.4 | The team sheet header described what to look at ("Starting XI on the pitch."). | "Starting XI, built from the back." plus one line naming each line's job. | S | Done |
| C5 | 4 | Placeholder sections 3 to 8 show internal preset labels ("1H · Main camera (West stand)"). Reviewers will see them. | Left for Phase 4. Mention it when sending the link. | S | Not done (out of scope) |

### 4.3 Visual

| # | BRIEF | Finding | Change | Effort | Status |
|---|---|---|---|---|---|
| V1 | 2.2, 4 (row 1) | **The portrait is a studio headshot in suit and tie on a mottled backdrop.** The brief asks for Levi in kit (splat, or a kit photo meanwhile). It also clashes with the matte editorial look. | **Decision (round 2):** keep it as a placeholder. Levi will supply a kit photo at `capture/photo/levi.jpg`; then re-run `scripts/prep-portrait.mjs` and recapture. As of 2026-12-11 (Phase 5) the file there is still the suit headshot (1024 x 682, dated Dec 9), so nothing has been re-run. Its alt text now describes what is shown ("Portrait of Levi Cheptoyek") instead of claiming a kit photo. | L | **Waiting on photo** |
| V2 | 3.3 | The team sheet was a grid of 11 near-identical rounded cards with a badge each: one step from the banned bento grid, and it duplicated the in-scene labels. | Replaced with an editorial printed team sheet: four columns (one per line), hairline rules, one highlighted row for No. 27. | M | Done |
| V3 | 3.5, 5 | The arrival card scrolled up under the scorebug and Quick view at both widths, because it sat at the bottom of a tall section and its fade finished as it left. | **System:** `SceneCaption` (pinned captions faded by scroll progress) on a sticky stage. Captions can no longer collide with the chrome. Sections 3 to 8 reuse it. | M | Done |
| V4 | 3.1 | Card styles were ad hoc per section, and the hero shadow (`0.12`) drifted from the token (`0.16`). | **System:** `Panel` (hero, quiet), `Eyebrow`, `Reveal` and `RevealItem` primitives; `--shadow-hero`, `--duration-reveal`, `--duration-wipe` and `--stagger` tokens. | S | Done |
| V5 | 1.1 | The lineup card had no reveal: it just scrolled in, though the reveal is the payoff of the opening. | Broadcast graphic wipe (left to right, 600 ms) and a 100 ms stagger of name, number, study lines and stats. Items rise out of a mask rather than fade, so text is never at reduced contrast mid-motion. | S | Done |
| V6 | 3.5 | **Globe-to-stadium handover.** For about 15% of section 0 the stadium faded in as translucent plates over the globe (`docs/slice/v3/handover-before-1440.jpg`). | **Reworked (round 2), per Levi's direction.** See 4.8. | L | Done |
| V7 | 3.3 | Banned list: no purple, glow, glassmorphism, emoji or banned words in `src/`. Em dashes were in the page `<title>` ("Matchday 27 — Levi Cheptoyek") and two preset labels. | Replaced with "·" and commas. | S | Done |
| V8 | 4 | On phones the globe opening was so close that it read as a map of outlines, with no arc or destination in view. | **System:** portrait viewports pull the globe camera back (x1.75), and landscape presets widen their FOV below aspect 0.62 (`fitFovToAspect`). | S | Done |

### 4.4 Technical

| # | BRIEF | Finding | Change | Effort | Status |
|---|---|---|---|---|---|
| T1 | 5 (perf) | Every scroll event set React state in `MatchdayShell`, re-rendering the shell, the overlays and the R3F tree. Under 4x CPU throttling a 3 s scroll took 13.8 s. | **System:** `src/lib/scroll/scrollStore.ts`. ScrollTrigger writes there; the camera rig, globe and stadium fade read it inside `useFrame`; DOM subscribers select coarse values (`useScrollSelector`). Same throttled scroll: 3.4 s. | M | Done |
| T2 | 5 | Lenis ran its own rAF loop separate from GSAP, and `html { scroll-behavior: smooth }` fought Lenis. Scorebug navigation used native `scrollIntoView`, bypassing Lenis. | **System:** Lenis is driven by the GSAP ticker (`autoRaf: false`, `lagSmoothing(0)`), CSS smooth scrolling is removed, and the scorebug navigates with `lenis.scrollTo` and moves focus to the section (`tabIndex=-1`). | S | Done |
| T3 | 5 | `docs/SHOTLIST.md` had drifted from code (`main` listed as (-64, 24, 0) FOV 46; code (-70, 27, 0) FOV 50). The registry said team sheet uses `main` while the rig hard-coded `high-tactical`, plus an undocumented phone pose. | **System:** `presets.ts` is the single source, with optional `portrait` frames. The registry drives the rig; SHOTLIST is regenerated from code with the camera rules written out. | S | Done |
| T4 | 5 | Line reveal thresholds were duplicated in two files. | Moved to `formation.ts` (`LINE_REVEAL_THRESHOLDS`, `revealedLineCount`). | S | Done |
| T5 | 5 | No repeatable way to produce review captures. | `scripts/capture-slice.mjs`: videos, contact sheets, key stills and headless fps. | S | Done |
| T6 | 5 | The phone portrait image loaded at `100vw`. | `sizes` matches the rendered size (96, 160 and 200 px). | S | Done |

### 4.5 Football Accuracy

| # | BRIEF | Finding | Change | Effort | Status |
|---|---|---|---|---|---|
| F1 | 6.4 | **On desktop the formation was shot side-on from the West stand, so own goal was on the right and attack ran right to left.** 6.4 requires own goal at the bottom, attacking upward. (The phone view was already correct.) | Team sheet now uses `behind-goal-south` (high behind own goal) at every width. Tested in projected screen space: GK below DM below ST; RB, RCM and RW to the right of LB, LCM and LW. Conflicts with the section 4 table (see 5.1). | S | Done |
| F2 | 6.4 | **On phones RB (2) and LB (3) were outside the frame** (visible in `docs/slice/team-sheet-390.png` from phase 2). Found by the new screen-space test. | Portrait frame for `behind-goal-south`: (0, 102, 60) to (0, 0, 8), FOV 60. All 11 players in frame, room for the header and list panels. | S | Done |
| F3 | 6.4 | Sides, numbers and 27 checked: RB, RCB, RCM and RW at +X (team right); 1, 2, 5, 4, 3, 6, 27 (in the No. 8 slot), 10, 7, 9, 11; bench of 7. | None. | n/a | n/a |
| F4 | 6.2 | Clock: pre-match shows "KO 4:40 PM" with no running clock, and the first-half clock starts at 0:00 (unit-tested). The scorebug reads "PM" while copy uses "p.m.": compact broadcast style vs. editorial style. Acceptable. | None. | n/a | n/a |
| F5 | 6.5 | Camera grammar: every live-play preset stays West (tested). `reverse` is replay-only. The team sheet now uses a high behind-goal camera, which the grammar allows. | None. | n/a | n/a |
| F6 | 6.4 vs CONTENT.md | The midfield is "Data Layer" (DM: SQL, Prisma, SQLAlchemy, Redis) plus backend, per Levi's Section E slot updates. 6.4 says midfield is "backend and product" and puts D3 up front, but D3 is on the bench. The code follows CONTENT.md (Levi's later decision). | Line heading reads "Links everything: data access and backend". Brief edit proposed (5.2). | S | Done (brief edit waiting) |
| F7 | 2.5 | "409" automated tests (Gripper) is a measured count (CONTENT.md), but `content.ts` says "400+" and the resume "401". BRIEF 4 says the portfolio repo wins on conflict. | **Decision rule (round 2):** "409 tests" if GRIPPER's CI runs the integration tests against real Postgres + pgvector and Redis, else "400+ tests". It does (see 4.9), so the strip shows **409 tests**. Levi updates `content.ts`. | S | Done |

### 4.6 Readability at 390 px

- **Labels:** in-scene labels use compact pills (number + position) and stay legible. The skills are in the printed team sheet below.
- **Stat strip:** two columns, with the fifth stat spanning both rather than orphaned. Values never wrap (`whitespace-nowrap`).
- **Lineup card:** it now fits one 844 px viewport (it used to be about 1.6 viewports tall). The 96 px portrait sits beside the name, and 27 sits inline with the name.
- **Scorebug:** "Team sheet" fits without truncation.

### 4.7 Motion

- **Easing:** easing is now consistent. Camera uses smootherstep on scroll with a damped follow (rate 14/s). DOM uses the DESIGN_TOKENS curves: reveal 0.8 s `--ease-out-expo`, wipe 0.6 s `--ease-ui`, stagger 100 ms. The scorebug still uses `--ease-out-expo` at 500 ms (header token).
- **Scroll/camera disconnect:** the one disconnected moment, team news to team sheet, is fixed (P1). The remaining weak moment is the handover (V6).

### 4.8 Handover rework (round 2)

The direction: no see-through stadium at any point; the globe blends into the ground; the stadium assembles on scroll; the globe is gone before any stadium geometry shows; the camera stays level with no speed bumps.

- **Globe (`GlobeIntro.tsx`, `groundBlend.ts`):** every globe material is opaque. Over `t = 0.48 to 0.64` a shader mixes each globe pixel's *colour* into the plinth colour at the point where the view ray meets the ground. At `t = 0.64` the globe is exactly ground-coloured and is hidden, so the swap to the real plinth is pixel-identical. Measured frame-to-frame change through the swap stays within video-codec noise (no pop).
- **Assembly (`handover.ts`, `HandoverSync` in `StadiumCanvas.tsx`):** pitch surface grows from the centre mark (`0.64 to 0.72`); Law 1 lines draw centre first, then outward along `|z| + 0.35|x|`, so the centre circle and halfway line come first and the goal lines last, all drawn progressively (`0.70 to 0.82`); stands and goals extrude up from the ground (`0.78 to 0.90`); floodlights rise last (`0.88 to 0.97`). All stages scale from zero and are pure functions of scroll, so it reverses exactly.
- **Opacity:** the old `applyStadiumOpacity` crossfade is gone. Goal nets, previously 18%-opacity planes, are now an opaque wire mesh. The one non-opaque material left is the shadow catcher (a `ShadowMaterial` that only darkens the ground where stands cast shadows). It isn't stadium geometry and the probe exempts it by name.
- **Camera:** unchanged single quintic descent to `aerial`, and the globe now finishes turning by `t = 0.60`. A new test checks the descent speed rises once and falls once (no speed bumps).
- **Gate:** `check:transitions` now also reads a scene-graph probe on every step (180 steps). It fails if globe and stadium geometry are both on screen, or if any visible globe or stadium material is transparent or below opacity 1. Section 0 is now sampled over its pinned range, so all 120 steps fall inside the move. Result: 0 failures.
- **Captions and scorebug:** retimed to the assembly (arrival caption `0.88 to 0.98`, scorebug from `0.92`). Pinned stage 230 to 270 svh to give the assembly room.
- **Observed, not changed:** as the globe finishes blending there is a brief, near-blank paper beat (a fraction of a second at capture pace, `handover-after-1440.jpg` frame 7) before the pitch surface appears. It passes the paper-share gate (max 35.6%) because of the plinth tint. Starting the pitch surface slightly earlier would shorten it, but that would mean overlapping the globe, which your rule forbids.
- **Phone:** the globe still reads pale on phones (scene fog over the pulled-back camera). Unchanged from v2; noted for a later pass.

**Lineup reveal timing (re-measured, as asked):** card and stats fully shown at about **8 s at 390** and about **16 s at 1440** in `docs/slice/v3`. The 1440 figure is inflated by the capture script's wheel stepping, which runs a 3 s scroll in 7.8 s (`fps.json`, `globeMoveMs`). In page terms, the reveal now arrives after about 2.7 viewport heights of scroll, up from 2.3, because the assembly needs the longer stage. Against BRIEF 1.1's 15 s, that needs a real-reader check: a normal wheel or trackpad pace covers 2.7 viewports well inside 15 s, but someone who lingers on the globe will not.

### 4.9 Gripper CI evidence (read-only)

`refs/GRIPPER/.github/workflows/ci.yml`, job `backend`:
- `services:` `pgvector/pgvector:pg16` (health-checked) and `redis:7` (health-checked).
- `REQUIRE_INTEGRATION: "1"` ("Integration tests FAIL (instead of skipping) if Postgres/Redis are missing").
- Step "Integration tests (real Postgres + pgvector + Redis, restricted role)": `pytest tests -m "integration and not model"`, run as the restricted runtime role after migrations.

Collected locally (`pytest --collect-only`, no bytecode or cache written; `git status` in GRIPPER was clean before and after): **409 total = 198 unit + 209 integration + 2 model.** CI runs 407 of them on every push and pull request; the 2 model tests (real BGE embedding model) run only through the manual `workflow_dispatch` job. Per Levi's rule, the strip shows "409 tests"; the label says "Backend suite, integration on real Postgres, pgvector and Redis".

---

## 5. Conflicts and BRIEF.md Edits

**Status (round 2): all four applied to `docs/BRIEF.md` with Levi's approval.** 5.3 was applied with one added limit: "→" is allowed only in before/after figures (stats, metrics), never as decoration in prose or headings.

### 5.1 Section 2 camera: BRIEF 4 vs BRIEF 6.4

Section 4's table says section 2 is a "Main-camera 3D view". 6.4 says the formation is drawn own goal at the bottom, which a West-stand camera cannot do. **Recommendation: 6.4 wins** (non-negotiable 2.3). Implemented as F1. Proposed edit, section 4 table, row 2, "Primary visual" column:

> ~~Main-camera 3D view of the pitch + in-scene 4-3-3 formation~~
> High behind-goal 3D view from our own end (own goal at the bottom, per 6.4) + in-scene 4-3-3 formation

### 5.2 Skill-to-role mapping: BRIEF 6.4 vs CONTENT.md

Proposed edit, 6.4, replacing the midfield and front-three bullets:

> - Midfield, links everything: data access and backend (SQL/ORMs/Redis at DM, Python/FastAPI at RCM with No. 27, TypeScript/Node/APIs at LCM).
> - Front three, where results show: interfaces and AI (React/Next.js, RAG and retrieval, model orchestration). D3 sits on the bench.

### 5.3 Before/after figures: BRIEF 3.3

The arrow is not a dash, but say so explicitly so later phases don't "fix" it. Proposed addition under the em dash bullet in 3.3:

> Use "→" for before/after figures (30 → 12 min) and "to" for ranges (111 to 130 ms). Never a dash for either.

### 5.4 Portrait viewports: BRIEF 6.5

Proposed addition at the end of 6.5:

> - Portrait phones: a preset may define a separate portrait frame (higher or steeper, same side of the pitch) when its landscape frame cannot show the required players at 390 px. It never crosses to the other side of the 180-degree line.

---

## 6. Waiting on Levi

1. **V1, portrait in kit:** the kit photo at `capture/photo/levi.jpg` (still the suit headshot as of 2026-12-11).
2. **`content.ts`:** update the Gripper figure to 409 (Levi, in the recruiter portfolio repo).
3. **Section 3, your notes:** laptop and phone fps from `?debug=1`, plus first-10-seconds impressions.
4. **Outside reviewers:** rows in section 2.

---

## 7. Gates (this branch)

| Gate | Result |
|---|---|
| `npm run lint` | Pass |
| `npm run typecheck` | Pass |
| `npm test` | 35/35 pass (8 files; round 2 adds `handover`, rewrites the globe crossfade test as a no-speed-bump test) |
| `npm run build` | Pass |
| `npm run check:transitions` | 0 failures: paper share (section 0 max 35.6%, team sheet 8.4%) and handover probe (180 steps) |
| Lighthouse accessibility | 100 mobile, 100 desktop (two runs each) |
| After capture | `docs/slice/v3/` (videos, contact sheets, `handover-before-1440.jpg`, `handover-after-1440.jpg`, stills, `fps.json`); before in `docs/slice/v3/before/` |
