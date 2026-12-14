# Matchday 27 · Next release implementation plan

## Creative direction

Follow No. 27 through one home broadcast. The spectator arrives from Cheminy, meets Levi, watches a decision unfold on the pitch, and discovers who helped make DeLand home. The emotional question raised by the flight is “What makes this place home for him?” Full time should answer it. The guided edition should take roughly two to three minutes at the visitor’s own pace. Keep Quick view available throughout.

The current build earns attention through its satellite descent and camera work. Attention falls when team news becomes a sheet of metrics, “In the dressing room” keeps us high over an empty pitch, and the home stand becomes a backdrop for employment history. The next release should spend its production effort on people, editorial cuts and one playable replay. Preserve the model’s matte lighting, pitch geometry, scorebug and real geographic imagery.

## The first playable edit

Build a short internal preview from three moments in the existing scroll. Land at Spec Martin and cut to Levi turning in a plain green No. 27 shirt. Jump to Mukwano and let a visitor run the same two funding requests twice under different rules. Jump to the west stand and match its green-and-white display to a real image of Levi working with a Stetson or DeLand collaborator. Let that person describe one thing they did together. Use this edit to decide whether the three ingredients work before expanding all nine chapters.

## Chapter treatment

| Chapter | What the spectator sees or does | Implementation and editorial decision |
|---|---|---|
| Pre-match | Follow the existing Kween–DeLand flight. At touchdown, see Levi at ground level. | Preserve the aerial alignment. Time the first human image to the handover. Record one sentence from Levi about arriving in DeLand. Use a real recollection and keep the geographic opening within its existing target of about 15 seconds at the reference scroll pace. |
| Team news | Meet Levi in kit, see his face, name and 27. | Finish the real portrait capture required by the brief. Use a filmed turn and a matching still while the 3D portrait is prepared. Move the five technical metrics into project evidence. Avoid implying a varsity playing history. |
| Team sheet | See the whole 4-3-3, then select No. 27 to learn why backend work sits in midfield. | Hold the clean formation for one beat. Highlight a selected line and expose its skills in a compact caption. Make the existing HTML roster available by keyboard and on phones. Prevent the intro panel from covering players. |
| First half | Watch three distinct engineering moments. Gripper declines an answer with weak evidence. Mukwano offers the playable decision. Floor localisation lets the visitor change sensor noise. | Give each project one question, one observed outcome and one link to evidence. Reuse the existing simulator and offer a full-screen link. Put the longer case study and stack behind an explicit action. |
| Half-time | Come close enough to hear Levi’s words through silent captions. | Replace the overhead pitch and long paragraph with a filmed detail, a portrait and a short first-person memory. Ask about a specific moment growing up as the seventh of fourteen or becoming first in the family to attend college. Let Levi choose the detail and approve the edit. |
| Second half | Watch a compact transfer timeline; pause on one decision made with another person. | Retain Airtel, Stetson and the summer placements in order. Use one verified outcome at the featured stop. Put credentials and extended role descriptions in the programme. |
| Home end | See the stand from a spectator’s height. Cut from the display to people in a real place. | Give a Stetson relationship and a DeLand relationship distinct scenes. Each gets a named collaborator if they choose, an image, and an account of what each person contributed. Separate actual supporter footage from service work. Describe HHI, Bonner and outreach participants in their own roles. |
| Stoppage time | See one current problem on Levi’s desk and what he is trying next. | Tie the added-time board to a dated, verified work-in-progress artifact. Replace the broad list of interests. Retire the item when it becomes stale. |
| Full time | Return to an image or gesture from arrival. Levi answers what home means now. | Hold the dusk shot long enough to register. Follow it with Levi’s own closing line, then contact, programme and replay links. Move the internship ask below the emotional ending. |

## Signature replay · Mukwano

1. Start with a labelled fictional example. A circle has 100 units available. Two independently valid requests of 80 arrive together. Ask “Can both go through?” Show the shared balance and each request.
2. Offer “Check both at once” and “Finish one before checking the next.” In the first illustrative run, both requests see 100 and their combined commitments exceed the available balance by 60. In the serialized run the second checks a balance of 20 and cannot spend 80. Verify the precise product behaviour against the actual implementation before final copy.
3. Map the two requests to two runs on the pitch. Pause at the shared checkpoint. Keep both numbers visible at the decision. Synchronize the pitch, ledger and short commentary from a single sequence of states. Visitors can switch rules, step backward, replay or continue scrolling.
4. End with a captured product result, the relevant test, Levi’s role, and one limitation. Mark sample data and distinguish the illustrative unsafe run from actual product behaviour. Use the same sequence to render an ordered HTML explanation with working controls when WebGL or motion is disabled.
5. Prototype in two dimensions first. Advance to the stadium when a nontechnical viewer can explain why one request waits. Reuse the passing-move geometry and camera presets. While the visitor operates replay controls, give those controls ownership of replay progress and return control predictably when they leave.

## Production and implementation order

| Milestone | Work and dependencies | Exit evidence |
|---|---|---|
| 1 · Baseline and story | Capture the existing route at 390 and 1440 px. Ask unfamiliar viewers to watch once and retell it. Levi selects a personal memory and identifies willing collaborators. Prepare a shot list and verify claims against existing project sources. | Comparable before frames, unprompted viewer notes, sourced script, media inventory with attribution and permission status. |
| 2 · Capture and prototype | Film Levi in kit, a close detail at half-time, one campus activity and one community activity where appropriate. Collect landscape and portrait framing, short captions and stills. Build the Mukwano prototype with local fixture data while capture proceeds. | All three preview moments can be reviewed together. Use a labelled internal storyboard wherever media is pending. |
| 3 · Integrate the first edit | Extend the existing section registry, camera presets and scroll controls. Update Team news and Home end first. Keep case-study details in semantic HTML. Load new footage near its chapter using a poster and lightweight mobile version. | The first playable edit works by scroll, touch, keyboard and reduced motion. Review the cut with the people represented. |
| 4 · Complete the guided match | Apply the chapter treatments. Establish a few restrained motions visible while scrolling stops, such as a flag and movement in the west stand. Give the home display a visible buildup and a response. Use real Stetson matchday reference for supporter details. | Continuous run from Cheminy to contact, with a legible shot before each major text panel. Personal and community scenes have final assets. |
| 5 · Package and validate | Run existing project gates, device checks and audience sessions. Cut or simplify scenes that obscure the pitch or stall the story. Assemble the programme and repository walkthrough from the finished experience. | Repeatable technical checks, real-device observations, approved editorial credits and a short release decision recording remaining shortcomings. |

The capture schedule determines the earliest complete release. The replay prototype, responsive layouts and repository breakdown can proceed independently. If time tightens, finish the first playable edit and its still-image route before adding more exploration.

## Optional depth and GitHub edition

- Give the replay desk pause, step, reset and direct links to each project moment. Add a short manager’s notebook using a documented failed assumption, the change Levi made, and evidence of the outcome. Credit collaborators and link to a stable source revision.
- After full time, offer three camera destinations using the existing presets. The press box opens the making-of, the tactics board reopens replays, and the home stand holds community stories. Trial these with visitors after the guided edition works. Optional, user-enabled real ambience belongs in this later phase.
- Build a printable HTML match programme from the same verified content. Include Levi’s portrait, contributors, selected moments, credits and contact. Check the print layout and the reading order without the canvas.
- For a GitHub audience, lead the README with a short captioned demonstration and a path to run one replay locally. Document the handover from satellite imagery to stadium geometry with before/after frames and a diagram. Describe one implementation mistake, one performance tradeoff, measured device results, and human and AI contributions accurately.
- The current brief specifies a private portfolio. A public release is a separate owner decision. A standalone passing-move example using synthetic fixtures can serve developers without bundling personal footage. Select a code licence and identify separately licensed media before offering reuse.

## Acceptance checks

- **Editorial:** Show the baseline and new version to separate small groups to reduce familiarity bias. Include Stetson viewers, people unfamiliar with Levi and engineers. After an uninterrupted visit, ask what they remember, who they met, why DeLand matters, and what decision Levi made. As a proposed directional target, four of five fresh viewers should recall a person or relationship and explain one engineering choice without prompting. Record confusion verbatim. Ask what they would revisit and watch whether they actually use replay or exploration.
- **Community:** Ask the featured collaborators whether their role, words and setting feel accurate. Ask a home supporter which detail they recognise. Replace generic crowd gestures with observed details where possible.
- **Mobile:** At 390 px and a midsize viewport, check all formation and replay labels, especially the ends of a passing move. Reserve clear frames for the stand and portrait. Check the actual device with touch, text enlargement and portrait video posters.
- **Accessibility:** Run the existing accessibility checks. Complete the entire story with keyboard, reduced motion and WebGL disabled. Restore focus after closing replay details. Every interactive result has a readable text equivalent. Silent captions carry all necessary speech.
- **Performance:** Use the existing transfer and FPS scripts on a production build. Aim for initial JS below 200 KB gzip, full mobile scroll below 25 MB, a visible hero poster within 2.5 seconds on fast 4G, and at least 30 fps on a representative mid-range phone. Compare against docs/final and confirm on physical hardware. Record cold-cache media bytes and frame drops around the map handover and the first replay.
- **Regression:** Run lint, types, unit tests, build, content, copy and transition checks per the README. Verify chapter jumps, reverse scrolling, reload mid-replay, copy email, keyboard navigation and Quick view. Refresh stills, shot list and content provenance for the delivered cut.

## Where to start in the repository

Use docs/BRIEF.md for the standing requirements and docs/PLAN.md for the existing architecture. Stage the first edit through src/components/sections/MatchdayShell.tsx, src/components/overlays/LineupCard.tsx, src/components/sections/FirstHalf.tsx and src/components/sections/HomeEnd.tsx. Review src/lib/pitch for replay geometry, src/lib/stadium for camera behaviour, and src/content for project facts. Keep the new shot descriptions in docs/SHOTLIST.md and record approved content sources in docs/CONTENT.md as implementation proceeds.
