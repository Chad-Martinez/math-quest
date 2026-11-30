# Scene production standard

## Authorized workflows

**Full Scene Production:** For new scenes, obtain creative design, storyboard, graphical asset and implementation specification approvals; verify visually, obtain owner acceptance, and obtain separate deployment authorization.

**Incremental Live UX Refinement:** For an existing scene, begin only with an explicitly authorized, narrowly scoped specification. Implement that fix, render and verify it locally, stop for owner review, refine from feedback, and record the approved result in applicable standards. Start the next fix only when authorized. Proposed tokens are starting points, and neither they nor an unreviewed render are approved standards. After explicit owner acceptance, the render may become the authoritative visual reference. Seven state references and final tokens are not prerequisites for an individual authorized fix. All mathematical, educational, accessibility, progress, asset, testing and release safeguards remain in force.

## Before implementation

1. Read the applicable agent instructions and [approval register](approval-register.md). Identify the authorized scene, approved kit revision, exact content and the existing entry, exit and resume behavior.
2. Inventory artwork and dependencies. Review the preceding and following scene, shared components, tests and [release scope](release-scope.md). Use the approved written behavior and mathematical requirements if a composition reference differs. Bring material creative or behavior conflicts to the owner.
3. Use the [scene-kit starter](../templates/scene-kit/README.md) to keep a single source for each detail. An existing approved kit can organize the same information differently.

## Composition and interaction

Layer approved environment, sprites, props and semantic controls. Use actual HTML for dialogue and actions. Preserve character proportions and feet or waterline. Use supplied orientation variants and keep focal landmarks, controls and safe areas visible. A previously approved scene may highlight a baked-in prop in place; revised uses must also satisfy the [asset production standard](asset-production-standard.md). Report differences from approved art, including crops, overlaps and visual compromises.

For individually authorized gameplay UX revisions, follow the [gameplay design system](gameplay-design-system.md) and [specification authority](specification-authority.md); preserve scene-specific supports and personalization.

For approved art use and sprite inspection, follow the [asset production standard](asset-production-standard.md); follow the [interaction standard](gameplay-interaction-standard.md) for feedback and narrative consequences.

Show one approved dialogue segment at a time. **Listen** speaks that segment on request and can stop or replay it. Keep the text usable when speech is unavailable. Cancel obsolete narration on advance, exit or reset. Maintain predictable focus and provide alternatives to drag. Follow the [educational requirements](educational-requirements.md) for interactive math and parent guidance.

Give each mathematical challenge distinctive objects and interactions. Consecutive challenges may repeat a mechanic when the sequence serves an explicit instructional purpose.

Make each solution advance the central mission by removing an obstacle, discovering a clue, or changing the game world. A celebration can accompany that consequence.

## Design review guard

Before marking scene work ready for review, assess the actual rendered result against the written specification, approved artwork, approval register and relevant neighboring scenes. Apply each check to the affected story, learning and transition states; record approved scene-specific exceptions rather than forcing every screen into one layout.

1. **Composition and layers:** Where a full-screen illustrated story is specified, verify the environment reaches every viewport edge and navigation, characters, dialogue and actions sit over the intended artwork. Check intentional crops, landmarks, character grounding and speaker association. Learning screens may use a different approved composition.
2. **Interaction and attention:** Check readable dialogue, one clear primary action, visible controls, touch targets, safe areas, no unintended scrolling or overlap, reduced motion and optional narration. Inspect meaningful intermediate and completion states, not only the arrival screen.
3. **Orientation and comparison:** Capture iPad portrait and landscape and representative phone portrait and landscape; include desktop where relevant. Compare each affected state to approved references and comparable approved scenes. Inspect animation sequences separately when changed. Note deviations and provisional or low-resolution artwork.
4. **Independent review:** Have a reviewer who did not implement the change inspect the specification, rendered evidence and diff when available. If delegation is unavailable or not authorized, perform a separate review pass after implementation without relying on the implementer's summary; label it as self-review. Neither kind of review replaces the owner's approval.
5. **Evidence and disposition:** Include a concise table in the PR or handoff: `standard | evidence (state, viewport and screenshot or test) | pass / fail / approved exception / not verified`. Report unresolved failures and missing evidence explicitly. Keep the change in draft until required failures are fixed or the owner approves a concrete exception. Never describe untested physical devices as tested. Approval and publication remain separate decisions.

Use the [automated story layout guard](testing.md#illustrated-story-layout-guard) where applicable. Passing geometry assertions is not proof of visual quality, correct stacking in every state, creative approval or physical-device acceptance.

## Animation and state

Record each sequence’s trigger, target, frames or start and end pose, anchors, delay, duration, easing, completion, cancellation and reduced-motion outcome. Use the kit’s timing. For example, Scene 03 uses four walk frames at roughly 8–10 fps and path travel at roughly 1.2–1.6 seconds. Those choices belong to that scene.

Use CSS, SVG or the Web Animations API where they fit the existing implementation. Use finite movement to direct attention or show a mathematical change. Avoid flashing, perpetual decoration and looping calls to action. Keep reasoning screens calm. Make controls available and offer a skip for nonessential waits. Prevent rapid input from causing duplicate navigation or rewards. Tear down timers, frame callbacks, listeners and speech when their scene or activity ends. Reduced motion reaches the same settled pose, focus and logical destination. Renders and previews leave learning outcomes and rewards alone.

## Handoff

Run the suites applicable to the change. Capture meaningful settled states and dynamic sequences separately, compare the composition with the approved references, and report actual results, changed files, limitations and physical iPad checks. Include what the owner should review. Record decisions in the [approval register](approval-register.md). An approved development preview and a verified Pages deployment are separate records.

## UX v2.1 authority and review

Read [specification authority](specification-authority.md) and the applicable state contract. Under incremental live UX refinement, compare the authorized fix with its written specification and available approved references at primary tablet sizes; identify provisional choices and unresolved asset blockers. Record relevant evidence using the [acceptance matrix](ux-v2-1-acceptance.md). Owner review, merge authorization and deployment authorization remain separate.
