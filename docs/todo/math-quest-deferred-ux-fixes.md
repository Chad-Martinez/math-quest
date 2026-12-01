# Math Quest — Deferred Gameplay UX v2.1 refinements

**Destination:** `docs/todo/math-quest-deferred-ux-fixes.md`<br>
**Status:** Deferred / not authorized for implementation yet<br>
**Reference scene:** Scene 04 — Brachiosaurus Berry Grove<br>
**Repository:** `/Users/chadcito/Code/math-quest`

## Purpose and release decision

The owner is prioritizing a playable end-to-end Dinosaur Island adventure for child playtesting. Fixes 08B, 08C and 09 are intentionally deferred, not cancelled or accepted. Complete Fix 10 (final cinematic), Fix 11 (regression testing and documentation), and a controlled rollout of the approved general gameplay improvements to the other stops first. Perform chapter-wide regression testing again after rollout. Do not merge or deploy without separate owner authorization.

Use the Incremental Live UX Refinement workflow in the applicable AGENTS.md and design documentation. Preserve existing uncommitted work. This backlog is a record of future work, not authorization to implement it now. Reconcile conflicting historical specifications when each fix is authorized. Proposed wording and visual values below remain subject to live owner review.

## Current baseline and evidence

Fixes 01–05 established the shared Listen control, compact question/equation layout, opaque aligned gameplay panels, borderless illustrated mathematical objects, groups of ten with subdivisions of five, compact workspace footer, aligned bottom controls, keyboard-aware answer entry, and improved character placement. Fix 06 established a prominent intermediate success message, verified equation with checkmark and T-Rex celebration. Fix 07 established gold-ring highlighting of added berries and a non-countable legend. Fix 08A introduced supportive corrective feedback but is only partially verified.

A reported repeated-incorrect-answer state showed the same encouragement and check-the-entered-number guidance across retries. The Try with help action was available but wrapped to a second row and extended below the visible gameplay area. The action opened a separate worked example, followed by a similar practice problem. The modal uses older controls, technical terminology, repeated story text and individually bordered berries. When math tools were opened in guided Step 2, the berries stacked vertically, requiring substantial scrolling and separating the equation from the answer controls. No Listen control was visible in the supplied modal screenshots. These observations establish visual/interaction defects; they do not establish the underlying CSS cause, actual attempt thresholds, narration implementation, or whether completing practice restores the original problem. Inspect those in the repository before changing behavior.

## Fix 08B — Progressive assistance and help placement

**Status:** Deferred; high usability priority.<br>
**Dependencies:** Existing Fix 08A feedback and existing assisted-learning policy. Can be implemented before 08C.

### Objective

Offer increasingly useful support when a learner struggles, without flooding the screen, forcing assistance, exposing the answer prematurely or confusing model exploration with assessed attempts.

### Required work

- Inspect existing attempt thresholds, hint levels, assessment events, help eligibility and feedback selection. Establish whether repeated feedback is intentional after the final optional-help offer. Do not invent new thresholds or alter assessment policy without approval.
- Make feedback state-aware: no tools used, partially completed model, correct model with incorrect entry, too few/too many added berries, and repeated difficulty. Never tell the learner to count an incomplete collection as though it were the full answer.
- Progress from encouragement to actionable guidance (e.g., “Count all the berries again,” “Try touching each berry as you count,” “Let's practice together!”). Use existing approved escalation rules. If the learner declines optional help, avoid coercion or endless identical prompts; preserve independent retry and existing authorized guided-learning transitions.
- In Step 2, distinguish the total from the added quantity; refer to gold rings only when relevant. Do not give an answer through an unrequested instructional reveal.
- Move Try with help into the corrective-feedback area or another clearly visible workspace location. Prefer a short action such as “Practice together” paired with the offer. Do not add a second row to the main bottom control bar or obscure answer entry. Use approved button styling, touch targets and keyboard navigation.
- Keep question, equation, berry regions and answer controls visible in landscape layouts. Use available workspace space before increasing panel height. Keep feedback current and non-blocking. Preserve the entered answer and manipulation state.
- Reuse approved personalization, narration preferences, Listen/Stop, accessible status announcements and existing feedback architecture. Do not repeatedly play audio on every manipulation.

### Acceptance criteria

- [ ] Repeated incorrect answers produce appropriate progressive support according to documented policy, with an explicit optional-help offer at the appropriate point.
- [ ] Correct model / incorrect entry guidance differs appropriately from incomplete model guidance.
- [ ] Help action is fully visible without scrolling in primary landscape viewports and does not disrupt the aligned control bar.
- [ ] Empty or invalid input and overshooting do not accidentally count as mathematical mistakes.
- [ ] Declining help, taking help and returning to the problem preserve the documented learning semantics.
- [ ] Correct submission clears corrective feedback and triggers the correct existing success state.
- [ ] Both steps, narration, keyboard behavior, saved progress and assessment events pass regression tests.

## Fix 08C — Practice Together: worked examples and guided practice

**Status:** Deferred; high usability priority.<br>
**Dependencies:** Fix 08B help entry point; current worked-example and transfer-practice educational contract.

### Objective

Replace the inconsistent, text-heavy assistance modal with a coherent child-friendly practice experience using the same approved mathematical components as normal gameplay. Learners requiring help should receive a simpler experience, not a more complicated one.

### Preferred experience (subject to owner review)

Use a dedicated Practice Together mode within the established scene layout, rather than a narrow scrolling modal. Reuse the current illustrated environment, character area, question panel, workspace and aligned controls. Keep a clear “Back to adventure” action. Visually identify practice mode so the learner does not confuse its numbers with the original challenge. If a separate mode is technically unsuitable, propose a wide accessible alternative before proceeding; do not retain the single-column berry layout.

### Educational flow

1. Pause the original problem and preserve its active state.
2. T-Rex demonstrates a similar problem with different numbers, using short narrated prompts and countable objects. Show each mathematical step at the learner's pace; the example's answer may be shown as part of the demonstration.
3. Offer an analogous practice problem with different numbers and optional hints/manipulatives. Preserve the existing distinction between a worked example, guided practice and independently solving the original problem.
4. Guide the learner through the practice steps according to existing educational policy, then return to the exact original problem for application of the skill. Allow an appropriate exit at any stage. Verify current behavior and reconcile any policy differences before changing it.

### UI and interaction requirements

- Use “Let's practice together!”, “Watch how I do it”, “Your turn!”, “Show me”, “Next step” and “Back to adventure” where appropriate; remove learner-facing “Worked example” and “Transfer answer” terminology. Wording is provisional.
- Display only the information needed for the current step; retain essential target and quantity context, with accessible story replay. Avoid redundant full-story paragraphs.
- Reuse the same mathematical rendering components and design tokens rather than copying styles into an independent interface. Inspect CSS scope, grid/flex behavior and container sizing to diagnose the vertical berry stacking defect.
- Show horizontal groups of ten, subdivisions of five, region labels above objects, stable region sizing, original berry art without individual button borders, and gold rings for newly added berries. Use five-by-two fallback if needed. Keep all supported quantities countable.
- Use the approved Listen/Stop, Hint, answer input and primary action styling. Make narration available for demonstration and practice. Preserve numeric keyboard and viewport handling.
- Keep equation, mathematical objects and advancement/answer controls visible together on landscape tablets where feasible. Avoid nested scrolling, clipping and inaccessible controls.
- Use existing approved T-Rex speaking, idle and encouragement poses. No new character assets or mandatory audio are required.
- Keep practice data isolated from the original problem. Preserve quantities, step, verified intermediate result, entered answer, berry identities and positions, existing hint/assistance metadata and persistence semantics. Record participation accurately under existing assessment rules; practice must not award adventure completion or duplicate rewards.
- If an overlay remains, ensure proper focus management, keyboard navigation, accessible naming, scroll behavior and focus restoration.

### Acceptance criteria

- [ ] Demonstration and practice use different examples and do not reveal the active adventure answer.
- [ ] Both practice steps render countable objects horizontally, with approved group structure and no vertical stacking defect.
- [ ] Learner can hear guidance, interact with tools, request hints, submit answers and advance at their own pace.
- [ ] Worked example results and practice feedback are mathematically correct and clearly differentiated.
- [ ] Closing or completing practice restores the original adventure state, with assistance recorded correctly.
- [ ] No duplicate rewards, false independent-success records or problem regeneration.
- [ ] Layout, touch, keyboard and accessibility checks pass at primary landscape and representative portrait widths.

## Fix 09 — Final correct-answer feedback

**Status:** Deferred; polish and emotional payoff.<br>
**Dependencies:** Approved Fix 06 intermediate success and Fix 07 Step 2 highlighting. Coordinate with Fix 10 cinematic transition, which will be completed earlier for the playtest.

### Objective

Make completing both mathematical steps unmistakably rewarding, distinguish final success from intermediate success, and transition naturally to the narrative consequence without requiring a second redundant celebration or bypassing educational semantics.

### Required work

- Immediately fill the Step 2 missing number using the verified answer, display a clear checkmark outside the equation and retain the verified Step 1 equation beneath it.
- Present a prominent personalized headline and mathematically specific reinforcement. Example: “You did it, {learner}! We needed 3 more berries.” Use actual problem quantities, configured name and singular/plural grammar. Use appropriate wording for guided solutions and authorized reveals rather than claiming independent success.
- Keep the verified model fully opaque, with original and added berries identifiable, gold rings intact, groups of ten preserved and no countable legend berry. Disable mutation controls without fading the objects. If solved mentally, show the correct completed model according to existing policy.
- Give T-Rex and, if appropriate approved assets exist, Brachiosaurus a brief expressive reaction. Reuse approved assets; respect reduced motion and narration preferences. No screen-wide flashing, repetitive jumping or forced animation delay.
- Preserve aligned panels and common control heights. Keep Listen/Stop and relevant story replay available. Replace answer controls with a clear story-forward action (provisional: “Let's Pack the Berries!”). Let the learner advance immediately or remain to review the math.
- Use the existing Fix 10 cinematic entry point and verify it receives the same verified active problem. Do not replay the cinematic automatically on reload or duplicate reward events. Do not introduce a second completion mechanism.
- Preserve keyboard dismissal, viewport restoration, persistence, rewards, independent/assisted distinctions and accessibility.

### Acceptance criteria

- [ ] Both equations and all visual quantities are accurate for first-play, replay and legacy saved variants.
- [ ] Final success is visibly more meaningful than Step 1 without excessive distraction.
- [ ] Highlighted berries remain visible and individually countable after submission.
- [ ] The story-forward action works immediately and enters the approved Fix 10 cinematic once per intended transition.
- [ ] Incorrect answers never trigger final success; guided outcomes are represented accurately.
- [ ] Reduced motion, narration cancellation, resume/reload and repeated input do not cause duplicate rewards or incorrect state.

## Common implementation and verification requirements

For each deferred fix, read applicable repository instructions, inspect actual code, preserve unrelated changes and use existing shared components where appropriate. Test primary landscape CSS viewports (1366×1024, 1194×834, 1024×768), desktop and tablet portrait. Verify physical iPad software keyboard behavior separately; emulation is not proof of physical behavior. Preserve legitimate keyboard focus, touch targets of at least 44×44 CSS pixels, original aspect ratios, reduced-motion behavior, existing assessment and progress data. Run relevant automated tests and report actual results, changed files, screenshots, limitations and remaining acceptance items. Do not mark pending work approved without owner review.

## Playtest-first execution order (separate authorization)

### Fix 10 — Final cinematic and basket collection

Finish Berry Grove's narrative payoff using the current final-success flow; do not make Fix 09 a prerequisite. Keep baskets out of the mathematical workspace. Retain the illustrated basket in Brachiosaurus dialogue and cinematic scenes. Show Brachiosaurus collecting/dropping berries into the basket in a visually coherent sequence based on the verified problem. Preserve character identity, undistorted assets, environmental grounding, narration and story advancement. Use truthful quantities if individual berries are shown as countable objects; avoid misleading counts in decorative animation. Inspect available assets and animation capabilities first; any missing artwork should be explicitly reported. Prefer a simple reliable cinematic for this release over elaborate animation. Allow skip/continue, reduced motion, and no duplicate rewards. Review live before acceptance.

### Fix 11 — Berry Grove regression and documentation

Consolidate accepted standards and distinguish approved work from deferred work. Complete the remaining Fix 08A functional tests, especially Step 2 overshooting, undo/reset and recovery to correct answers. Verify help can be entered and exited safely even if its presentation remains deferred. Verify both steps, first play/replay/legacy saves, narration, progress and rewards, navigation, responsive layouts and actual iPad keyboard behavior where available. Record unresolved sprite transparency/ground patches, dialogue architecture questions and deferred UX fixes. Fix release-blocking defects only with appropriate authorization; do not silently expand scope. Produce a known-issues list and playtest readiness report.

### Chapter-wide rollout — after Berry Grove review

Audit all other stops and associated narrative/transition scenes: Velociraptor Trail, Triceratops Bridge, Crystal Lagoon, Crystal Cave and Wiggle Meadow movement break where applicable. Confirm actual scene names and requirements from repository manifests. Apply approved general standards to existing components, not Berry Grove-specific copy or math logic. Reuse shared controls, compact question layout, opaque panels, aligned answer bar, keyboard handling, child-friendly feedback, appropriate character engagement, clear intermediate success and countable object organization. Use groups of ten where appropriate; comparisons such as bridge planks must prioritize separate aligned rows and one-to-one correspondence. Preserve chart/tally structures, equation semantics and scene-specific narrative consequences. Do not force every stop into a berry model or implement deferred 08B/08C/09 by implication.

After rollout, run chapter-wide regression: start new adventure, resume saved adventure, visit stops in order, solve correctly and incorrectly, request help, use movement breaks, verify map locks/progress/rewards and final lost-egg resolution. Inspect all stops at iPad landscape sizes and test on the actual iPad when available. Verify no broken assets, clipping of essential controls, state loss, accidental answer reveals or progression blockers. Existing help presentation defects may remain only if usable enough for the supervised playtest; inability to exit help, submit answers or continue is a blocker and must be addressed before handing the build to the child. Do not call this production-ready solely because the playtest build works.

### Playtest release gate

- All five required stops and final story resolution are reachable and functional.
- Essential input, feedback, help exit and navigation are accessible on the intended device.
- Mathematical answers and saved progress are correct; no duplicate rewards.
- Deferred polish and limitations are documented for the owner.
- Owner separately authorizes any merge or deployment.

Observe where the child hesitates, misreads instructions, requests help, struggles with input or loses interest. Keep the first playtest low-pressure; use findings to prioritize 08B, 08C and 09 rather than assuming every proposed refinement is necessary.
