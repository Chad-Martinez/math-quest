# Gameplay design system — UX v2.1
Status: combined A+C direction approved; numerical tokens below are proposed starting values, not approved final artwork. Scope: future gameplay revisions individually authorized by the owner. Final values and state references must be approved before Berry Grove UX v2.1 implementation is separately authorized.

## Design intent
Immersive storybook game, not translucent application panels over scenery. Use original logo, character assets, cream parchment, forest green and gold. One dominant centered question, large equation, visible companions, large countable objects, balanced bottom controls. Opaque surfaces, rounded corners, restrained warm outline/shadow; no full-width glass panels, default visible button boxes around every berry, or stretched illustrations. Keyboard focus remains visible.

## Proposed tablet tokens (CSS px at 1024×768; scale with available space)
| Token | Starting value |
|---|---|
| Outer gutter | 16–24 |
| Panel gap | 12–16 |
| Panel padding | 16–24 |
| Corner radius | 18–24 |
| Question | 30–36, bold, centered, max two lines |
| Equation | 44–52, bold |
| Context / labels | 20–24 |
| Success headline | 32–40, bold |
| Primary control | 52–64 high, minimum target 44×44 |
| Berry image | 36–48 where capacity permits; touch region ≥44 where feasible |
| Panel fill | opaque warm cream, sample #FFF4D8 |
| Text / primary | dark green #173F30 / #24613C |
| Accent | gold #D9AE55; pair with text/shape, not color alone |

Use existing approved fonts; verify actual glyph metrics and WCAG AA. Do not substitute fonts or hardcode mockup counts. Test 1366×1024, 1194×834, 1024×768 landscape first; tablet portrait, desktop 1440×900, phone 390×844 and 844×390 supported. Character area starting 24–28% width; flex as needed for math. Header/main/footer starting 12/74/14%; use grid, not fixed viewport percentages. Keep main action centered or consistently right-aligned within a deliberately distributed footer; do not cluster all controls on left. Preserve safe areas, zoom and keyboard access; intentional scroll for small screens/zoom rather than clipping.

## Components
Listen uses the existing cream, forest-green outlined pill and approved typography. Tablet and desktop starting dimensions are 48 pixels high, at least 130 pixels wide, with 16-pixel horizontal padding, a 2-pixel border, 20-pixel text, a 24-pixel speaker icon and an 8-pixel gap. Center the icon and label vertically. While narration plays, show the stop icon and Stop label at the same button dimensions. Place Listen immediately left of the primary action on narrative and map screens. The Welcome screen has no Listen control. Place gameplay Listen in the answer-control area before the answer field and Check Answer. This placement supersedes the prior direction to place narrative Listen beneath the dialogue bubble.

Header retains title, stop, map, grown-ups. Question region shows step, essential context, one question, blank equation when authorized. Full story accessible from secondary control. Workspace uses distinct labeled source rows, stable item pitch and real basket interior placement; no duplicated items. Keep tools and support available according to the current release and explicit owner decisions. The proposed closed default conflicts with the owner’s earlier instruction to open Math tools by default; the current Berry Grove release hides Number line. Do not change either choice without an owner decision. Preserve drawing, hints, breaks, narration and parent support. Restart stop is secondary with existing confirmation. Answer entry and Check Answer stable across steps; success replaces primary action with explicit continue without moving it unexpectedly. Distinguish intermediate/final success using interaction standard.

Comparison rows: separate labels, shared left origin and column pitch, no wrap on landscape tablet for any supported count including overshoot; spare supply separate. Optional empty slots only on request. On narrow fallback use labeled grouped/scrollable model without page overflow or lost correspondence. Preserve image aspect ratios, use independent hit regions and keep solved objects fully opaque. Final pixel-level design is gated on seven approved references.
