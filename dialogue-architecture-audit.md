# Math Quest — Dialogue Architecture Audit

This inspection describes the current working tree, including the in-progress Berry Grove refinement. It was read-only; no application files were changed and no tests were run.

## Overview

The current architecture is **scene-oriented JavaScript content with a shared browser text-to-speech controller**. Some scenes identify individual dialogue lines and speakers, but there is no repository-wide dialogue schema, character voice registry, audio-file playback path, or localization layer.

| Area | Current implementation |
|---|---|
| Dialogue storage | JavaScript modules, principally scene-specific `*-content.js` files, plus strings embedded in scene controllers and UI modules. |
| JSON | Dialogue objects have JSON-like syntax, and some scene metadata mentions `dialogue.json`, but implemented scenes import JavaScript modules. No dialogue JSON files or runtime dialogue fetches were found. |
| Organization | Primarily by scene and beat. Many lines include a speaker, but there is no central character dialogue catalog. |
| Mathematical feedback | Shares scene content files and interpolation in some cases, but follows separate question, validation, feedback, and UI paths from narrative dialogue. |
| Narration | Optional **Listen** controls use the browser's speech synthesis API. |
| Prerecorded audio | No existing per-line audio asset mapping or audio-file player was found. |
| Identifiers | Some scenes have local line keys; others use array positions or controller constants. There is no consistent, globally unique, explicitly stable line-ID contract. |
| Expressions and animation | Generally selected by scene beat, phase, line index, and controller logic; some scene data supplies poses. Dialogue lines do not consistently carry animation cues. |

## Dialogue storage and organization

Berry Grove stores speaker and text records under local keys in [`js/berry-grove-content.js`](js/berry-grove-content.js). A beat references those keys, and the controller looks up the line in [`js/berry-grove.js`](js/berry-grove.js):

```js
const dialogueId = verified ? berryChallenge.steps[...].correctDialogue
  : beat.dialogueIds[line];
const speech = berryDialogue.lines[dialogueId];
```

The ellipsis above abbreviates the conditional index in the repository code. Velociraptor Trail uses a similar keyed format in [`js/velociraptor-content.js`](js/velociraptor-content.js), although its dialogue object has a different shape.

Other scenes use different structures:

- [`js/triceratops-content.js`](js/triceratops-content.js) and [`js/crystal-lagoon-content.js`](js/crystal-lagoon-content.js) group `[speaker, text]` pairs in beat arrays.
- [`js/wiggle-meadow-content.js`](js/wiggle-meadow-content.js) mixes arrays of speaker/text pairs with single speaker and dialogue fields.
- [`js/missing-egg.js`](js/missing-egg.js) embeds each line directly alongside its pose.
- [`js/welcome.js`](js/welcome.js), [`js/adventure-map-data.js`](js/adventure-map-data.js), and [`js/chapter-ui.js`](js/chapter-ui.js) also contain hardcoded narrative copy.

Character attribution exists in much of the content, but character dialogue is distributed among scenes rather than collected by character.

## Static dialogue and dynamic mathematics

Narrative lines and math content overlap in scene content modules, but they are not handled through one uniform architecture. Berry Grove's content includes narrative lines, questions, hints, incorrect-answer feedback, and correct-dialogue references in [`js/berry-grove-content.js`](js/berry-grove-content.js). Its question builder derives totals, missing quantities, and feedback from the current problem:

```js
const total = red + blue;
const missing = target - total;
const values = Object.freeze({ red, blue, target, total, missing });
```

The same values fill placeholders through `fillBerryCopy` in [`js/berry-grove-state.js`](js/berry-grove-state.js). Trail reuses that helper; Bridge and Lagoon each define near-identical replacement functions in their respective state modules. Lagoon also derives number-word values for particular lines in [`js/crystal-lagoon-state.js`](js/crystal-lagoon-state.js).

Personalization is authored directly into approved strings; it is not generated from a name setting or profile. Numeric values are generated from the active problem and substituted into templates such as `{target}` and `{missing}`.

Correct feedback can be a speaker-attributed narrative bubble. Incorrect feedback often follows a separate path: for example, Bridge and Lagoon select feedback and a speaker for the submitted answer, then write a status message rather than render a shared dialogue line. See [`js/triceratops-bridge.js`](js/triceratops-bridge.js). Some validation and workspace messages are also embedded directly in controllers or model modules.

## Narration and audio

[`js/narration.js`](js/narration.js) accepts text or a function returning text. When the learner taps Listen, it converts mathematical symbols to spoken words, creates a `SpeechSynthesisUtterance`, selects the first available local English voice when possible, and calls `speech.speak()`:

```js
const utterance = new SpeechSynthesisUtterance(copy);
utterance.lang = lang;
utterance.rate = rate;
const local = speech.getVoices?.().find(
  voice => voice.localService && voice.lang.startsWith('en')
);
```

The controller manages Listen/Stop state, cancellation, errors, and an unavailable-speech message. Scene transitions call `stopSpeech`; the shared dialogue view passes displayed text to Listen in [`js/chapter-scene-ui.js`](js/chapter-scene-ui.js). There are exceptions to a one-line recording model: Meadow appends its movement instruction to dialogue for narration, and gameplay controls can read composed problem text.

No per-line audio files, audio references, or `Audio` playback implementation were found. The current `listen` interface receives text rather than a line ID, speaker, or recording URL. Prerecorded files would therefore need a playback and content-mapping extension. Actual browser voice availability and sound were not tested in this inspection.

## Identifiers, expressions, and motion

Berry Grove and Trail have useful **scene-local** keys such as `arrival1` and `correct`, but these names recur across scenes and no documented stability or versioning guarantee was found. Bridge and Lagoon identify a line through a beat key and array index; inserting or reordering a line changes that reference. Missing Egg similarly relies on an array index. These formats cannot all serve as durable recording or translation identifiers without an added contract.

Pose association is also mixed:

- Missing Egg puts `pose` and `dialogue` in the same beat object, then assigns both when showing a beat ([`js/missing-egg.js`](js/missing-egg.js)).
- Trail looks up dialogue by ID, selects a pose from the beat, and adds animation conditions based on phase and line index ([`js/velociraptor-trail.js`](js/velociraptor-trail.js)).
- Berry Grove chooses poses using beat data plus phase, line, and motion conditions ([`js/berry-grove.js`](js/berry-grove.js)).
- The shared dialogue renderer uses the speaker for the displayed label and `data-speaker`; it does not choose a voice or animate an actor.

This supports the existing choreography, but the relationship between a specific line and its expression is sometimes implicit in controller logic.

## Documented requirements

The repository establishes **behavioral and production requirements**, but no comprehensive technical dialogue schema or requirements for voice casting, audio assets, stable line IDs, or localization were found.

- [`docs/scene-production.md`](docs/scene-production.md) requires one approved segment at a time, optional Listen with stop and replay, readable text without speech, and cancellation on advance, exit, or reset.
- [`js/AGENTS.md`](js/AGENTS.md) requires approved dialogue verbatim and quantities, feedback, and visuals derived from the same validated question.
- [`docs/child-facing-language.md`](docs/child-facing-language.md) governs approved personalization and clear, mathematically accurate language; its replacement examples are explicitly proposed rather than approved copy.
- [`docs/architecture.md`](docs/architecture.md) describes the static browser application and generated math. [`docs/architecture-review.md`](docs/architecture-review.md) already notes repeated dialogue markup and scene-owned timing.

## Readiness for future capabilities

- **Dedicated AI-generated voices for each dinosaur:** Speaker fields provide a starting point in many scenes, but the shared narration API discards speaker identity. A voice mapping and a playback interface that receives speaker or line metadata would be needed. Browser voices alone would vary by device.
- **Prerecorded narration:** Static lines could be mapped to local audio assets after assigning durable IDs. Playback must preserve existing stop, replay, cancellation, failure, and text-access behavior. Composed narration, including Meadow instructions, needs an explicit recording unit.
- **Dynamic mathematical dialogue:** Text generation already derives values from the active problem, and browser speech can read the result. Prerecording needs a deliberate strategy: complete recordings for bounded variants, carefully assembled recordings, or a synthesis fallback. Each has implications for natural phrasing and coverage.
- **Localization:** Distributed strings, English-specific symbol pronunciation, simple placeholder replacement, and inconsistent identifiers make localization a substantial extraction and review effort. Plurals, number words, word order, accessibility labels, and audio would all need locale-aware treatment.

## Recommended direction

If this work is authorized later, introduce a small, consistent dialogue contract incrementally: **scene-qualified stable line IDs**, speaker identifiers, approved text templates, and optional audio and choreography references. Keep the current scene controllers and progression ownership, and adapt the shared narration interface to accept structured content while retaining text-only fallback.

Consolidate placeholder handling with explicit missing-value checks and locale-aware formatting, while continuing to derive math from the validated question. Inventory static lines, dynamic variants, composed Listen text, and feedback separately before choosing a recording strategy. Preserve exact approved copy and existing accessibility and cancellation behavior, and obtain the owner's creative approval for voice performances and any dialogue changes.
