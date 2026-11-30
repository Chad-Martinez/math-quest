# UX v2.1 acceptance matrix
Proposed requirements for later implementation, not executed tests. Use IDs in PR evidence table: ID | viewport/state | screenshot/test | pass/fail/approved exception/not verified.

| ID | Required outcome | Evidence |
|---|---|---|
| UX-001 | Landscape tablet first; no overflow at three primary sizes | screenshots + geometry |
| UX-002 | One dominant question, centered hierarchy, concise context | visual comparison |
| UX-003 | Balanced stable footer; primary action stays visible | before/after screenshots |
| UX-004 | Opaque rounded approved panels, consistent type and spacing | visual + computed styles |
| MATH-001 | Added/removed objects distinguishable after success | screenshot + identity checks |
| MATH-002 | Comparison rows no wrap on tablet | later scene tests |
| MATH-003 | Every item countable; conservation, no duplication, no leaks | model tests + screenshot |
| ART-001 | Artwork aspect ratio and basket interior bounds | geometry + visual |
| ART-002 | Clean alpha, grounded sprites, no ground fragments | asset and rendered inspection |
| ART-003 | Speaker faces unobscured | all dialogue screenshots |
| FEEDBACK-001 | Immediate visual correct state, persistent recognition | event + screenshot |
| FEEDBACK-002 | Intermediate and final distinct; explicit continue, finite motion | sequence + tests |
| FEEDBACK-003 | Child-friendly copy; singular/plural, overshoot, misconceptions | fixture tests + review |
| FEEDBACK-004 | Solved objects full opacity, added highlight retained | computed style + screenshot |
| STORY-001 | Filled basket visibly communicates supplies collected | cinematic frames |
| QA-001 | Seven approved reference states, matching fixture | approval register + comparisons |
| QA-002 | Material deviations block acceptance absent explicit exception | review evidence |

Run all existing tests plus variants, seeded saves, both steps, invalid input, undo/reset, overshoot, assistance classification, hints/guided examples, narration cancellation, rapid presses, reduced motion, persistence, exactly-once rewards, map/break restoration, no changed flags. Capture all seven states at 1366×1024, 1194×834, 1024×768, plus tools and support states; verify portrait/desktop/phone fallback. Physical iPad: tap/drag, keyboard, VoiceOver, zoom, narration, success recognition, continue, break/resume and replay; observe whether learner can identify added items without prompting. Record actual evidence only. For an individually authorized incremental fix, inspect affected states and available approved assets; the full seven-state review applies to a full revision. Owner acceptance and release authorization remain separate.
