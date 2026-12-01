# Approval register

Creative design, assets, implementation and deployment are separate decisions. “Pending” means there is no recorded approval for the dedicated scene revision. The First Playable can already contain a corresponding activity. Tests and merges are deployment or verification evidence and do not establish creative or user acceptance on their own.

## Verified baseline

Scene 01’s art and implementation were approved in the welcome review, including the portrait revision and overlapping-pose fix. The owner approved the Scene 02 kit and initial release, then explicitly requested publication of the bubble-placement revision and confirmed the result with “Looks good.” Scene 03 was authorized from the approved map kit, and the owner explicitly approved publishing after reviewing its development branch. Physical iPad acceptance of Scene 03 remains unrecorded.

| Scene | Creative design | Graphical assets | Implementation | Deployment and evidence |
| --- | --- | --- | --- | --- |
| 01 Welcome | Approved welcome composition and personalized copy | Approved Scene 01 assets and dedicated portrait background | Owner accepted final single-pose revision | Live via [welcome](https://github.com/Chad-Martinez/math-quest/pull/5), [refinement](https://github.com/Chad-Martinez/math-quest/pull/6) and [pose fix](https://github.com/Chad-Martinez/math-quest/pull/7) |
| 02 The Missing Egg | Approved four-beat storyboard and copy | Approved Scene 02 kit | Owner accepted the published bubble-placement revision | Live via [scene implementation](https://github.com/Chad-Martinez/math-quest/pull/8) and [bubble placement](https://github.com/Chad-Martinez/math-quest/pull/9) |
| 03 Adventure Map | Approved island kit and corrected route | Approved Scene 03 kit for map use | Owner approved publication after branch review | Live via [PR 10](https://github.com/Chad-Martinez/math-quest/pull/10). Pages built [the merge commit](https://github.com/Chad-Martinez/math-quest/commit/98c2e598b547b711f25a2f5573c115c7d2c0e041) on 2026-11-28 UTC. Browser smoke test reached Berry Grove and verified resume through the map. |
| 04 Berry Grove | Scene 04 storyboard described as approved in the implementation request; A+C UX direction approved separately | Original Scene 04 assets supplied for the scene; v2.1 asset use pending review | Owner requested publication of Scene 04; separate visual acceptance unrecorded. UX v2.0 visual result: changes requested, not accepted | Scene 04 merged in [PR 13](https://github.com/Chad-Martinez/math-quest/pull/13); UX v2.0 merged in [PR 21](https://github.com/Chad-Martinez/math-quest/pull/21) and [Pages deployment succeeded](https://github.com/Chad-Martinez/math-quest/actions/runs/46218217245). Physical iPad acceptance is unrecorded. |
| 05 Velociraptor Trail | Approved six-beat Scene 05 storyboard and written specifications | Approved Scene 05 kit artwork | Owner approved publication on 2026-11-28 UTC, after reviewing the development branch. Physical iPad acceptance is unrecorded. | Publication authorized through [PR 14](https://github.com/Chad-Martinez/math-quest/pull/14). Build and deployment evidence is tracked in the [GitHub Pages environment](https://github.com/Chad-Martinez/math-quest/deployments/github-pages). |
| 06 Triceratops Bridge | Approved Bridge v2.0 storyboard and specifications | Approved individual characters and provisional bridge crops | Owner approved publication on 2026-11-28 UTC after development branch review. Physical iPad acceptance is unrecorded. | Publication authorized through [PR 15](https://github.com/Chad-Martinez/math-quest/pull/15). Build and deployment evidence is tracked in the [GitHub Pages environment](https://github.com/Chad-Martinez/math-quest/deployments/github-pages). |
| 07 Stegosaurus Wiggle Meadow | Approved seven-beat storyboard and written specifications | Approved individual characters and dedicated meadow backgrounds | Owner approved publication on 2026-11-28 after development branch review. Physical iPad acceptance is unrecorded. | Publication authorized through [PR 16](https://github.com/Chad-Martinez/math-quest/pull/16). Build and deployment evidence is tracked in the [GitHub Pages environment](https://github.com/Chad-Martinez/math-quest/deployments/github-pages). |
| 08 Mosasaurus Crystal Lagoon | Approved six-beat storyboard and written specifications | Original character art and standalone backgrounds. Marker, holder, and effects are provisional. | Owner approved publication on 2026-11-28 after development branch review. Physical iPad acceptance is unrecorded. | Publication authorized through [PR 17](https://github.com/Chad-Martinez/math-quest/pull/17). Build and deployment evidence is tracked in the [GitHub Pages environment](https://github.com/Chad-Martinez/math-quest/deployments/github-pages). |
| 09 Ankylosaurus Crystal Cave | Pending | Pending | Pending | First Playable activity live. Dedicated revision pending. |
| 10 Egg Discovery | Pending | Pending | Pending | First Playable discovery live. Dedicated revision pending. |
| 11 Chapter Celebration | Pending | Pending | Pending | First Playable finale live. Dedicated revision pending. |

The pending design and asset fields refer to full-scene revisions, including where an approved Scene 03 map sprite exists. The [First Playable release](https://github.com/Chad-Martinez/math-quest/pull/1) supplies the existing baseline. Earlier rows cite the owner decisions and public PRs. The exact dates of those owner decisions are unrecorded.

## Gameplay UX decisions

| Item | Creative / documentation decision | Implementation and deployment |
| --- | --- | --- |
| Gameplay UX v2.0 A+C | Combined Concept A and C creative direction approved. | Visual implementation: changes requested, not accepted. Published via PR 21 and the Pages run linked above; publication is not visual acceptance. |
| UX v2.1 documentation | Reconciliation authorized for a development branch. | Documentation review pending; no gameplay work or deployment authorized by this decision. |
| UX v2.1 Berry Grove | Seven detailed state references and final visual tokens pending approval; proposed copy, timings and asset changes also await applicable approval. | Owner selected incremental live UX refinement and authorized publication of the reviewed Berry Grove question panel, workspace grouping, control bar and vertical layout refinements on 2026-11-30. Seven full-scene references and final tokens remain provisional; physical iPad acceptance and deployment verification remain unrecorded. |

On 2026-11-30, the owner confirmed approval of removing the illustrated basket from the interactive Berry Grove workspace and authorized Fix 03B grouping for local review. The owner subsequently authorized merging and publishing the reviewed refinements. Narrative and cinematic basket artwork is retained; deployment verification is separate.

On 2026-11-30, the owner approved the locally reviewed Berry Grove gameplay character placement and berry interaction refinements (Fixes 05 and 05B) for merge and publication. The existing T-Rex idle and speaking sprites retain embedded ground patches and opaque light areas; phone grounding and physical iPad verification remain open. Deployment verification is separate.

On 2026-11-30, the owner visually accepted Berry Grove Fix 06 for the intermediate success state, subject to the three consistency refinements specified with the Fix 07 request. Fix 07 and those refinements are authorized for local review only; owner acceptance and deployment are pending.

The owner subsequently accepted the Fix 07B Step 2 equation, legend and instruction refinements and authorized applying the Step 1 celebration style to the solved Step 2 state. The owner requested merge and publication of these reviewed changes on 2026-11-30; separate visual acceptance of the Step 2 success presentation and deployment verification remain unrecorded.

The owner authorized Berry Grove Fix 08 corrective feedback for local implementation and visual review, then requested merge and publication on 2026-11-30. Separate visual acceptance and deployment verification remain unrecorded.

The owner authorized local dialogue-placement refinements for the Berry Grove clue and Velociraptor Trail story screens, then requested merge and publication on 2026-11-30. Separate visual acceptance and deployment verification remain unrecorded.

## Berry Grove UX v2.1 deployment verification

The Berry Grove intermediate and final-step feedback and added-berry refinements were merged in [PR 32](https://github.com/Chad-Martinez/math-quest/pull/32). GitHub Pages [successfully deployed merge commit 34cd64b](https://github.com/Chad-Martinez/math-quest/actions/runs/46535725949) on 2026-11-30 UTC. The Berry Grove browser suite passed against the published site in Chromium with emulated tablet, phone and desktop viewports, including success states, berry interaction, support and save/resume. Physical iPad Safari, software keyboard and VoiceOver checks remain unrecorded.

The Berry Grove question panel, workspace, grouping and control-bar refinements were merged in [PR 26](https://github.com/Chad-Martinez/math-quest/pull/26). GitHub Pages [successfully deployed merge commit 9e39185](https://github.com/Chad-Martinez/math-quest/actions/runs/46479582128) on 2026-11-30 UTC. The Berry Grove browser suite passed against the published site in Chromium with emulated tablet, phone and desktop viewports, covering gameplay, support, save/resume and simulated viewport changes. Physical iPad Safari, software keyboard and VoiceOver checks remain unrecorded.

On 2026-11-30, the owner reported that the software keyboard concealed the answer field on iPad Chrome and authorized publishing the focused viewport fix for physical-device testing. Physical-device verification and acceptance remain pending.

## Dialogue and narration revision

On 2026-11-29, the owner approved merging and publishing the Welcome and Missing Egg bubble styling, compact Missing Egg dialogue, Adventure Map narration placement, and Berry Grove opening dialogue and narration revision. Physical iPad acceptance is unrecorded. This decision does not approve the pending Berry Grove UX v2.1 gameplay revision.

On 2026-11-29, the owner authorized publication of the shared Listen control and the reviewed welcome, map, and stop dialogue button refinements. Deployment verification is separate from this authorization. Physical iPad acceptance remains unrecorded.

## Record a decision

For each change record the scene and kit/version, decision type, owner decision and date when known, reference or PR, what remains open, and any verified deployment commit, date and checks. Keep owner acceptance, device verification and Pages publication distinguishable. Preserve prior approvals when reviewing a narrow follow-up. Use “unrecorded” when evidence is missing. Keep private learner details out of the record.
