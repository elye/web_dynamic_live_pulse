# Pulse architecture and UI restructure plan

**Date:** 21 December 2026  
**Baseline inspected:** `b577643`  
**Status:** Phase 1 baseline committed. Phase 2 foundations and pilot implemented and verified against the baseline; visual acceptance is pending before broader adoption.

## 1. Recommendation and scope

**Restructure incrementally; do not rewrite Pulse or replace its question platform.** The existing per-question definition/registry architecture is a good foundation. The main opportunities are clearer session/application/presentation boundaries, smaller state owners, and a shared UI system that replaces screen-specific styling decisions.

User-confirmed direction:

- Refine the existing Pulse identity: green, mint, coral accents, soft surfaces, existing typography families and terminology.
- Prioritize maintainable code and usable desktop/mobile layouts. Production persistence and multi-server hosting are a separate future track.
- Initial planning is complete. Implementation is now authorized, starting with Phases 1–2; create a local Git commit at each verified stage. Obtain pilot acceptance before broad visual adoption.
- Preserve every existing function, question type, saved-session field, import/export format and user-facing term.

This is a modular React/Express application, not a proposal for microservices, microfrontends, a new framework, a CSS framework migration, or a new state-management dependency. Introduce an abstraction only where it removes an observed coupling or repeated UI pattern.

### Requirements normalized from the request

These IDs are planning references, not new domain terminology. The user request and confirmations are the specification; [AGENTS.md](../../AGENTS.md) and the [Question Architecture contract](../../README.md#question-architecture) supply project constraints.

| ID      | Requirement                                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| REQ-001 | Preserve functionality, terminology, question semantics and user journeys.                                                     |
| REQ-002 | Separate session/survey composition, question behavior and presentation responsibilities without duplicating models.           |
| REQ-003 | Improve maintainability and state/update isolation; distinguish this from server capacity.                                     |
| REQ-004 | Establish one shared visual system and reusable controls across host, participant, authoring and results.                      |
| REQ-005 | Use readable, restrained typography, spacing and alignment rather than tiny controls or oversized ordinary UI.                 |
| REQ-006 | Provide purposeful desktop, tablet and mobile layouts, including keyboard/zoom accessibility.                                  |
| REQ-007 | Preserve a specialized, readable audience presentation surface, all themes, background images and fullscreen behavior.         |
| REQ-008 | Keep question editors, participant inputs and result states visually consistent without flattening type-specific interactions. |
| REQ-009 | Preserve local storage, live-room/reconnect behavior, import/export and deletion guarantees throughout migration.              |
| REQ-010 | Stage the work into reversible increments with evidence-based acceptance gates and directly related documentation.             |

## 2. Evidence and limits

### UI findings verified in source and browser

| Evidence                                                                                                                                                | Finding                                                                                                                                                 | Consequence for the plan                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| [base.css](../../src/styles/base.css), [buttons.css](../../src/styles/buttons.css)                                                                      | Root text is 14px; standard buttons use 11px; shared icon buttons are 29px square.                                                                      | Define semantic text sizes and interaction sizes centrally, not with a global zoom or blanket font-size replacement.                                |
| [layout.css](../../src/styles/layout.css)                                                                                                               | At 390px, a persistent 57px sidebar reduces usable width; breadcrumb text computes to 9px.                                                              | Replace the permanent narrow-screen sidebar with a labelled navigation disclosure.                                                                  |
| [participant.css](../../src/styles/participant.css), [QuestionEditor](../../src/features/editor/QuestionEditor.tsx)                                     | Mobile join uses a 17px button and 18px name input, while editor buttons are 11px and inputs 13px.                                                      | Make ordinary forms share a scale; allow deliberate room-code/display exceptions.                                                                   |
| [styles](../../src/styles/)                                                                                                                             | Measured 21 CSS files, 8,987 lines, 476 explicit pixel font-size declarations, 40 distinct pixel font sizes (5–84px), and 42 `!important` declarations. | Consolidate ownership and tokens. These counts do **not** mean all declarations are defective: thumbnails and projected slides legitimately differ. |
| [OptionsEditor](../../src/features/editor/sections/OptionsEditor.tsx), [authorFields](../../src/features/crowd/authorFields.tsx)                        | Host and player option forms repeat row structure, correct-answer controls and remove/add affordances, but their policies differ.                       | Extract controlled visual rows; keep validation, limits and correctness transformations with their existing owners.                                 |
| [QuestionStage](../../src/features/stage/QuestionStage.tsx), [ResultsVisual](../../src/features/results/ResultsVisual.tsx)                              | Shared stage and result dispatch already exist and use traits/registries.                                                                               | Improve these seams rather than create a second renderer or branch by kind outside questions.                                                       |
| [SlideFit](../../src/features/host/studio/SlideFit.tsx), [useSlideScale](../../src/hooks/useSlideScale.ts), [results.css](../../src/styles/results.css) | Fullscreen uses a 1100×700 logical reference surface; results also use fitted sizes.                                                                    | Separate presentation typography from app typography and check effective rendered size, not just CSS values before transforms.                      |
| [index.css](../../src/styles/index.css), [README](../../README.md#project-structure)                                                                    | Global style order determines precedence. The README says motion must be last, but dark styles are currently imported after motion.                     | Establish explicit ownership/order and align documentation during migration; do not blindly reorder everything.                                     |

**Browser audit:** a temporary frontend-only preview was inspected. Library views were inspected at 1440×1000 and 1500×752; library, studio, editor and join at 390×844. The inspected library/studio/join views had no page-level horizontal overflow. The mobile studio still used a 218px-high thumbnail rail, a 35px-high toolbar, and 29px icon buttons. The problem observed is reading/interaction density and hierarchy, not a claimed universal overflow failure.

The live backend was intentionally not started; its reconnect message was expected. This is **not** a full live-workflow, contrast, screen-reader, Safari, performance or load audit. Those checks are implementation gates below. No test pass or throughput improvement is claimed by this plan.

### Architecture findings from source analysis

| Source anchor                                                                                 | Observed responsibility/coupling                                                                                                | Recommended seam                                                                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `src/features/host/useHostController.ts:142,236,281,373,428` (536 lines measured)             | One controller owns draft persistence, deletion, room creation/control, navigation and ephemeral media.                         | Split ownership/lifetimes behind the existing controller API before changing screen composition.                              |
| `src/features/participant/useParticipantController.ts:56,78,125,206,234` (319 lines measured) | Required-backlog projection, draft ownership/reset rounds, join/recovery, voting and player authoring are coordinated together. | Extract pure derived state and focused draft/command hooks without changing transition precedence or ack ordering.            |
| `src/model.ts:40,162,170,250,266,272`                                                         | Session/room types, templates, codecs, local storage and browser download effects share a module.                               | Separate pure session model/backup functions from browser effects; retain compatible exports.                                 |
| `src/live.ts:6,47,68`                                                                         | A singleton connection, generic string-event requests and role recovery share the client module.                                | Add typed internal event/payload/ack mappings and focused subscriptions; keep the protocol and singleton behavior.            |
| `src/questions/registry.ts:54`, `src/questions/ui/`                                           | Survey/Quiz/Presentation are derived groups; five existing UI seams already separate type responsibilities.                     | Retain the taxonomy and extension platform. Do not build a new survey schema or renderer registry.                            |
| `server/index.mjs:52`, `server/rooms.mjs:782`                                                 | Broadcasts create personalized snapshots, including role-dependent results, required backlog and voting metadata.               | Treat projections as a correctness/privacy boundary. Measure before caching; do not share a single audience snapshot blindly. |

These are structural observations, **not measured runtime bottlenecks**. A 536-line controller is evidence of multiple responsibilities, not sufficient reason by itself for a framework or state-library replacement. Detailed analysis covered the entry surface, host workspace, participant client, room service and scaffold; the plan below is the implementation scope, not every file in that inventory.

### Preserve existing strengths

- One folder per question kind, registry-driven traits and UI seams, shared server/browser definition logic.
- Existing `Modal` based on native dialog, accessible names on icon buttons, fieldsets/radios/checkboxes, and reduced-motion support.
- Shared stage/results, fit helpers and word-cloud geometry checks.
- Existing server contracts/golden fixtures and extensive browser journey coverage.
- Existing local drafts and explicit live-room limitations; do not imply cloud storage has been added.

## 3. Technical context and constraints

| Area          | Decision                                                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack         | Keep React 19, TypeScript 6, Vite 8, Express 5 and Socket.IO 4. Package upgrades are not part of this restructure.                                                                                   |
| Runtime       | Keep the declared Node.js `>=22.18` support, needed for shared erasable TypeScript. Audit environment reported Node 24.3.0; it is not a substitute for minimum-version validation.                   |
| Storage       | Keep browser-local draft persistence and in-memory live rooms, with the documented limits and restart/expiry behavior.                                                                               |
| Styling       | Keep plain CSS under [src/styles](../../src/styles/), semantic custom properties, explicit surface scopes and reusable React controls. No compulsory Tailwind/CSS-in-JS/component-library migration. |
| Tests         | Keep native Node tests and Playwright; reuse existing fixtures and helpers.                                                                                                                          |
| Performance   | Measure render fan-out, expensive visual work and transport payloads before selecting optimizations; no invented latency/capacity target.                                                            |
| Compatibility | Existing routes, tokens, socket event names, acknowledgements, fields, defaults, limits and `pulse-session` v1 remain stable.                                                                        |

### Project-rule check / applied guidelines

- **Pass:** retain the question scaffold and its six-file contract; never hand-edit registries to move/add kinds.
- **Pass:** no literal-kind branching outside [src/questions](../../src/questions/); new shared capability belongs in the generic platform or UI contract.
- **Pass:** domain definitions remain React/DOM-free and Node-importable; UI dependencies never leak into server modules.
- **Pass:** no stored-field renames and no regeneration of the golden fixture to hide a regression.
- **Pass:** shared primitives do not import features or business state; styles stay under [src/styles](../../src/styles/).
- **Pass:** use project tooling and focused checks; format changed files only.
- No source-to-target framework guideline applies: this is a same-stack refactor. The existing question architecture and project conventions are the relevant transformation rules.

## 4. Shared design system

### 4.1 Foundations

Establish a small token vocabulary in proposed `src/styles/tokens.css`. Keep neutral app surfaces distinct from mint/peach/lilac/sky slide surfaces.

| Foundation               | Proposed default / rule                                                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typography families      | Preserve DM Sans for ordinary UI and Manrope for headings/brand. Keep fallbacks and verify layout before/after fonts load.                          |
| Root                     | `100%` browser font size; do not force a smaller root or disable user text scaling.                                                                 |
| Body and editable inputs | 1rem, normally 16px at the default browser setting; line height about 1.5.                                                                          |
| Controls / field labels  | 0.875–1rem, normally 14–16px. Inputs stay at least 1rem on mobile; verify real iOS focus behavior.                                                  |
| Secondary metadata       | 0.8125–0.875rem, normally 13–14px. 0.75rem/12px only for nonessential compact metadata, never essential instructions/actions.                       |
| Section heading          | 1.125–1.25rem, normally 18–20px.                                                                                                                    |
| Page heading             | Responsive 1.5–2rem, normally 24–32px. No 50px hero heading on routine workflows.                                                                   |
| Participant question     | Responsive 1.25–1.75rem, normally 20–28px, with natural wrapping.                                                                                   |
| Room code / projection   | Explicit display tokens; larger text is intentional. Not governed by the ordinary body scale.                                                       |
| Spacing                  | 4, 8, 12, 16, 24, 32, 48px-equivalent tokens, expressed relative to the base where appropriate.                                                     |
| Shape                    | A small consistent set: controls 8px, panels 12px, dialogs 16px, pill only for badges/chips.                                                        |
| Touch targets            | Default 44×44 CSS px or larger for controls, including icons; smaller visual icon inside full target. Coarse-pointer layouts never depend on hover. |
| Content widths           | Bounded forms approximately 40rem; participant content approximately 44rem; large host workspaces may use the available width.                      |
| Contrast                 | Measure WCAG AA: 4.5:1 ordinary text; 3:1 large text and relevant UI boundaries/states. Muted text is still readable.                               |
| Motion                   | Respect reduced motion; keep focus and state feedback meaningful without animation.                                                                 |

Token roles: `--color-text`, `--color-text-muted`, `--color-surface`, `--color-surface-subtle`, `--color-border`, `--color-action`, `--color-danger`, `--color-focus`, `--space-*`, `--text-*`, `--radius-*`, `--control-height`, and a documented overlay/z-index scale. Exact colors are chosen by measured contrast while retaining Pulse's palette, not by inventing new branding.

**Do not** increase all pixels globally, apply transform scaling to normal forms, or enforce ordinary UI minimums inside purely decorative thumbnails. Thumbnail text is supplementary: each selectable item still exposes a readable title, kind and state outside its miniature.

### 4.2 Primitives and compositions

Proposed `src/components/ui/` owns domain-free primitives:

- `Button`, evolved `IconButton`: explicit variant/size, safe default `type="button"`, disabled and pending states; forms explicitly request submit.
- `Field`, `TextInput`, `TextArea`, `Select`, adapted `NumberInput`: consistent label, description, error and counter placement; stable IDs/`aria-describedby`; preserve controlled values and native semantics.
- `Checkbox`, `RadioGroup`, `ToggleField`: common target size and alignment without changing behavior.
- `Dialog`, `DialogHeader`, `DialogBody`, `DialogActions`: build on the existing native dialog rather than replacing it with a fragile custom overlay.
- `Badge`, `Notice`, `EmptyState`, `Surface`: consistent status, feedback and empty states; status never conveyed by color alone.

Proposed `src/components/layout/` owns `Stack`, `Inline`, `PageHeader` and `ActionBar` only where repetition warrants them. Do not build a general-purpose schema-driven form framework.

Question-aware compositions belong under proposed `src/questions/ui/components/`, not general primitives: `QuestionHeading`, `OptionRow`, `AnswerChoice`, `ResponseSummary` and `ResultFrame`. These receive props rather than importing host/participant controllers. Type-specific semantics stay in the type folder; reusable visual families use the existing UI contracts.

### 4.3 CSS ownership and migration

1. Introduce tokens without changing current values, then migrate one primitive/surface at a time to the new scale.
2. Namespace new primitives (`.ui-button`, `.ui-field`, etc.) and use explicit variants, not globally generic `.primary`/`.small` selectors for new code.
3. Keep foundation/primitive files separate from feature files and presentation overrides. Split large participant/results sheets by owned concern, not an arbitrary line count.
4. Use common viewport tiers for shells; allow component/container-specific wrapping where actual content demands it. Avoid another breakpoint for each question kind.
5. Preserve `data-stage-dark` as **slide-only** scope. Do not turn a slide setting into global dark mode.
6. Migrate to an explicit cascade-layer order only as a complete cascade decision. Unlayered legacy rules outrank normal layered rules: never place only new rules in low-priority layers and compensate with `!important`. Namespaced unlayered primitives are the safe first increment.
7. Keep old classnames/import shims temporarily where existing consumers/tests need them. Remove one only after its consumers are migrated; no permanent parallel styling system.
8. Document exceptions for fitted charts, cloud canvas, axis labels and slide imagery. Keep motion/accessibility precedence explicit and update the README to match the implemented order.

## 5. Experience design by surface

### Desktop host

- Keep **My sessions**, **Templates**, **Results**, **Session studio**, **Present live**, **Present with simulation**, **Edit question**, **More settings** and all existing operation labels.
- Use one page header: title/status left, primary action right, secondary actions grouped. Keep destructive actions separate from Present/Add/Save.
- Library cards share predictable title, question count, status, and action positions. Preserve search and bulk-selection behavior. Secondary inspiration content follows the user's sessions without dominating the main workflow.
- Studio has one question navigator and a flexible central preview. Group the existing controls into question actions, session settings and live presentation controls; do not show duplicate competing actions solely because space exists.
- Keep edit-in-dialog behavior. At desktop size, use a bounded readable form with grouped basic fields and the existing **More settings** disclosure, not a giant full-width form.

### Tablet and mobile host

Proposed shell tiers are small `<48rem`, medium `48–75rem`, wide `>=75rem`, adjusted only after content/zoom checks.

- Below the medium tier, remove the persistent desktop sidebar. Offer a labelled navigation button and a keyboard-accessible drawer with the same destinations. Existing operations remain reachable, not simply hidden.
- Use a full-width content column with 16px-equivalent gutters. Do not shrink the entire desktop studio to fit.
- Replace postage-stamp-only question navigation with readable compact cards/list rows: number, question title, type and state. Put secondary actions in a labelled menu. Retain accessible move-up/down as an alternative to dragging.
- Keep current question, Edit, Add, previous/next and presentation actions easy to reach. Place secondary session settings in a disclosure/sheet without renaming their labels.
- Long editor forms use a near-full-height native dialog: stable heading, one scrollable body, sticky actions only if they do not obscure content. Verify nested confirmation prompts and restoration of focus.
- Use `dvh`/`svh` and safe-area padding where appropriate; avoid fixed heights that assume the software keyboard is closed.
- Do not re-mount a draft form or reset answer/selection state when the viewport crosses a breakpoint.

### Participant and player authoring

- A consistent question frame: room/connection context, kind/progress, readable prompt, instructions, answer area, feedback, primary action.
- Keep the specialized interactions: multiple selections, ranking/match reorder, slider alternatives, allocation totals, grid placement, Q&A submissions/upvotes, private peer praise, and authored questions. Consistency is in framing/spacing/state feedback, not making them all look like a poll.
- Use shared field/option primitives for participant authoring and host editing, with role-specific adapters for policy and payload.
- Default to one column for long option text. Only use multiple columns where labels fit at the readable text size.
- Preserve all states: disconnected/reconnecting, waiting, required, accepting, paused, submitted (including remaining submissions), live results, hidden results, reveal, ranking, suspense, podium and finished.
- Keep acknowledgement-based success and current retry behavior. A visual pending state must not silently add automatic resubmission of answers or destructive commands.
- Submit/action areas may be sticky only with matching scroll padding and safe-area/keyboard checks. Reactions and participant context must not cover an input or primary action.

### Stage, fullscreen and results

- Use one question/result implementation with explicit rendering context: thumbnail, studio preview, audience stage, participant reveal, session results. Context affects layout/typography, **never** result visibility or scoring.
- Preserve the current fullscreen contract: audience content and existing control visibility behavior; do not add permanent host chrome to the projected slide.
- Preserve QR toggles, room code, response counts, required markers, themes, dark slides, background image/wash and music controls.
- Give prompt, visualization, QR and footer defined layout areas rather than overlapping absolute fixes. Long titles and maximum-option cases are mandatory design examples.
- Keep fitting as a bounded final step for projected content. Measure effective text size after scaling; change layout/wrapping before shrinking text to unreadable sizes. Do not truncate the only accessible answer or introduce auto-pagination that alters what the audience sees without a separate decision.
- Results pages use the same chart tokens, legends, option colors and summaries as live views. Charts retain text equivalents and do not rely only on color. Preserve concealed options/axes/ranges and never expose counts or correct answers that the server withheld.

### Accessibility acceptance for every surface

Keyboard order follows visual reading order; all actions have accessible names; dialogs trap focus natively and restore it; menus/disclosures announce expanded state; errors associate with fields and live status changes do not flood announcements. Validate 200% text zoom and reflow down to a 320 CSS-pixel content viewport (including the existing 360px body minimum), portrait/landscape, touch and keyboard. Real iOS/Android checks remain required before claiming mobile parity; Chromium emulation alone does not prove software-keyboard or Safari behavior.

## 6. Compatibility ledger

### Vocabulary and domain meaning

**Survey**, **Quiz** and **Presentation** remain the existing question groups. A session can contain all three. Do not introduce a parallel `Survey` persistence entity, split sessions by group, or create three competing question engines. “Presentation” as a picker group means information-only questions; the internal presentation renderer displays **all** groups. “Question” remains the existing generic stored concept, including Title & description.

Do not normalize contextual labels into one new term: **Show results**, **Reveal results**, **Hide then Show**, **Show on the fly**, **Don't show**, **No results**, **Wait for results** and **Live results** have existing roles. Preserve those roles and strings. Any disagreement between documentation and executable behavior is resolved against the definition, parser and tests before implementation, not by changing behavior during restyling.

### Question parity checklist

The registry remains the source of truth. This human-readable list records the inspected baseline and must not become a second runtime registry.

| Existing question label | Non-negotiable behavior during UI migration                                                                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Word cloud              | Submission limits/remaining count, aggregation, high-DPI glyph layout, accessible text list, simulator and tracked layout patch.                                             |
| Multiple choice         | Single/multiple selection, each existing response display, percentages based on participants rather than forcing a 100% sum.                                                 |
| Many options            | Up to 30 options, search with persistent selected items, Others, multiple answers, custom vote-color steps and grid shape; remains not player-authorable.                    |
| Ranking                 | Complete ordering, drag and move controls, Borda aggregation; no leaderboard scoring.                                                                                        |
| Slider                  | Numeric range/step, alternative answers, numeric histogram/average separate from alternatives.                                                                               |
| Q&A                     | Multi-submit limits, own-question marker, optional names, both vote budgets, vote removal, always-live entries and upvotes still available while new submissions are paused. |
| 100 Points              | Exact allocation total, synchronized slider/number controls, aggregation and ordering.                                                                                       |
| 2x2 Grid                | Four axis labels, pointer/keyboard-accessible placement, coordinate bounds, individual points and average.                                                                   |
| Peer praise             | Private assignment, solo/self fallback, reveal policy and recipient attribution.                                                                                             |
| Open response           | Text constraints, retained personal answer and response list.                                                                                                                |
| Multiple choice quiz    | Single/multiple correct answers, partial credit, wrong-option zero score, speed scoring, reveal and ranking.                                                                 |
| True or false           | Existing two editable options, correct answer and scoring behavior.                                                                                                          |
| Two truths and a lie    | Fixed prompt, three statements, selected lie, one-column statements and player authoring.                                                                                    |
| Match                   | Paired lists, server jumble/privacy, drag and move controls, per-pair partial credit and result percentages.                                                                 |
| Title & description     | Markdown description, no answer controls/reactions-as-answers/scoring, no response-summary entry; ordinary navigation and heart reactions preserved.                         |

Keyboard access is a target quality requirement; this table does not claim every existing bespoke input already meets it. Add an equivalent accessible input path where needed without changing the answer payload.

### Session and room parity

- Local drafts, templates, search, session/question duplication, ordering, single/bulk deletion and empty-library reload behavior.
- Create/edit/import/export with existing defaults, limits, IDs and omission semantics; JSON backups remain `pulse-session` v1 and results remain CSV in the existing format.
- Required-question backlog for late arrivals and its current interaction with scoring and reveal; same navigation order and same presenter view.
- Welcome, start, pause/reopen, reset current question, reveal, ranking, suspense/podium, previous/direct-next, end and restart; the main next action and direct arrow navigation remain distinct.
- Named/nameless identity, one-time generated-name replacement, refresh/rejoin recovery and remembered personal answers.
- Player-made authoring/edit-until-start, shuffled play order, skipped non-submitters and author scoring exemptions; live player-made content does not become saved studio questions.
- Co-host invitation, single co-host limit, invalidation, recovery/continuation and shared results; no role escalation introduced by new UI adapters.
- Simulation, real players joining simulated rooms, preview samples never becoming real answers, all existing simulator settings and limits.
- Hearts remain transient, rate-limited and excluded from answers/scores/exports; reduced-motion behavior remains.
- Slide theme/dark settings retain persistence/export behavior. Background image, wash, opening/closing cover choices and music file stay ephemeral as today; music volume retains its existing local behavior. Do not silently start storing media.

### Supplied bulk-deletion contract

The user supplied a read-only snapshot of `session-bulk-delete.spec.ts`. Reuse its semantic expectations in the existing [browser suite](../../e2e/) without editing the attachment:

1. Selection survives searches; **Select all visible** selects only matching visible sessions, while the action count includes all selected sessions.
2. Cancel does not mutate the library or room state; successful deletion persists after reload, including deletion of the last session.
3. Authorize all hosted-room deletions before performing any: one invalid token must leave **both** draft sessions and the live room intact.
4. Successful deletion notifies connected participants, prevents rejoining the deleted room and clears the appropriate saved host connection (`pulse:host`).
5. Mobile selection controls and the confirmation dialog remain usable at 390px.

Do not replace atomic authorization with parallel per-card deletion as part of component extraction.

## 7. Verification strategy and release gates

**App type:** mixed React SPA + HTTP/Socket.IO backend. **Primary stack:** existing Node test runner for domain/real-socket contracts, existing Playwright for browser workflows, TypeScript build and oxlint. No Docker, database or mock cloud is needed for the current real in-memory application; introducing those would change the scope.

### Evidence before implementation

Record fresh command results at implementation start; this planning-only change does not claim a passing baseline. Capture representative current screens and exact user-facing labels with synthetic data. Record which current checks fail, if any, separately from restructure regressions. Do not accept a new failure merely because a previous suite had another failure.

The implementation baseline should include normal and maximum-content cases, empty/error/reconnecting/disabled states, all registered question types and all three groups. Capture charts after fonts/canvas layout settle, with deterministic inputs and animations controlled. Keep confidential real-room data out of screenshots and fixtures.

### Legacy test assets and preservation

**Decision: reuse with minimal edits.** Keep existing tests in place; do not copy them into a replacement project or rewrite working journeys for new markup.

| Source                          | Assets / semantic gate                                                                                                                                                                                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User-provided                   | Read-only session bulk-deletion snapshot: preserve the search-selection, atomic failure, notification and persistence cases in section 6.                                                                                                                                         |
| Discovered: domain              | [questions.contract.test.mjs](../../server/questions.contract.test.mjs), [questions.golden.test.mjs](../../server/questions.golden.test.mjs), [session-backup.test.mjs](../../server/session-backup.test.mjs), [ai-prompt.test.mjs](../../server/ai-prompt.test.mjs).             |
| Discovered: live behavior       | [rooms.test.mjs](../../server/rooms.test.mjs), [simulation.test.mjs](../../server/simulation.test.mjs), [match.test.mjs](../../server/match.test.mjs).                                                                                                                            |
| Discovered: host/storage        | [editor.spec.ts](../../e2e/editor.spec.ts), [backup.spec.ts](../../e2e/backup.spec.ts), [bulk-delete.spec.ts](../../e2e/bulk-delete.spec.ts), session bulk-deletion suite, [lifecycle.spec.ts](../../e2e/lifecycle.spec.ts), [restart.spec.ts](../../e2e/restart.spec.ts).        |
| Discovered: participant/state   | [audience-flow.spec.ts](../../e2e/audience-flow.spec.ts), [required.spec.ts](../../e2e/required.spec.ts), [nameless.spec.ts](../../e2e/nameless.spec.ts), [crowd.spec.ts](../../e2e/crowd.spec.ts), [cohost.spec.ts](../../e2e/cohost.spec.ts), type-specific specs.              |
| Discovered: presentation/layout | [layout.spec.ts](../../e2e/layout.spec.ts), [fullscreen.spec.ts](../../e2e/fullscreen.spec.ts), [cloud.spec.ts](../../e2e/cloud.spec.ts), [cover.spec.ts](../../e2e/cover.spec.ts), [music.spec.ts](../../e2e/music.spec.ts), [simulation.spec.ts](../../e2e/simulation.spec.ts). |

Keep role/name selectors where possible. If a CSS selector must change because its owner genuinely moved, change only that selector and preserve the assertion's meaning. New coverage should protect new responsive/accessibility behavior or a changed seam, not assert internal folder layouts or trivially restate token values. Preserve the registry-wide checks; do not maintain a second hard-coded test list of kinds.

### Critical journeys and acceptance

1. **Library → studio → backup → restore:** title/order/settings survive round-trip; local persistence and existing labels remain; selection/deletion behaves exactly as section 6.
2. **Host → lobby → two participants → each question family:** unchanged valid/invalid submission rules, correct counts, own-answer recovery and concealed data; participants remain connected after responsive layout changes.
3. **Pause/reset/reveal/required backlog → next → end → restart:** the same transition order, score timing and privacy; reset affects only the chosen question; restart creates a new room.
4. **Player-made session and co-host:** authoring, author exemptions, invite restrictions and host departure continuation remain; errors stay visible and actionable.
5. **Presentation:** identical logical slide in preview/fullscreen with no overlapping QR/footer/title/results; controls hide/return correctly, keyboard navigation and native fullscreen exit remain; background/music/cover lifecycle preserved.
6. **Mobile/accessibility:** complete authoring and answering without pinch-zoom, unintended sideways page scrolling, inaccessible hover actions, clipped errors or keyboard-obscured submit controls.

### Layout and state matrix

- App widths: 320 (reflow), 390 (current phone baseline), 768, 1024, 1440 CSS pixels. Include a short-height phone and landscape, not only 1000px-tall screenshots.
- Audience stage: retain existing 1920×1080, 1024×768, 2560×1000 and 800×1200 coverage; add focused cases only if a changed layout needs them.
- Normal and 200% text scaling; real browser zoom/reflow checks rather than treating a CSS transform as zoom.
- All four slide moods, stage-only dark, image/wash, fonts loaded/fallback, reduced motion, keyboard and coarse pointer.
- Every kind: editor, participant input or non-answer screen, preview, empty/hidden/live/revealed states where applicable, and results. Run the full cross-product only where shared infrastructure changed; use representative visual families plus every-kind smoke checks otherwise.
- Readable maximum-length labels/titles, maximum options, many players, no results, multiple submissions, reconnect, pending and error feedback.
- For charts/clouds retain geometry/overlap checks. `noOverflow()` alone does not prove labels, touch targets or controls are usable.

### Execution policy

For each increment run the smallest existing tests covering the changed seam, plus applicable type/lint checks. Record commands, exit codes, pass/fail/skip counts, viewport and any selector changes. Before merging a cross-cutting milestone run the complete existing gate:

```bash
npx tsc -b
npm run lint
npm test
npm run build
npm run test:e2e
```

These commands are **planned**, not reported as run during this documentation task. Use the existing Playwright setup and helpers; verify `/api/health` and that any reused server belongs to the intended workspace before running browser tests. Use isolated browser contexts and test-owned rooms; delete only owned resources and stop only processes started for the check. Do not delete another user's local sessions or reuse a production room.

**Environment/fallback matrix:**

- Node.js and npm are required for the app, tests and browser tier. If absent, restore the supported runtime; there is no meaningful no-Node substitute for this stack.
- A Playwright browser binary is required for automated browser acceptance. If it is missing, restore that missing prerequisite using the existing tooling. If unavailable, source review/manual inspection is partial evidence only; browser acceptance remains blocked rather than marked passed.
- Live integration uses the real current in-memory room implementation and Socket.IO, not a stub that could hide protocol regressions. Each test owns setup/teardown through existing helpers. Persistence tests use fresh browser storage and known fixtures.
- Docker/cloud infrastructure is out of scope, not an unavailable capability requiring a substitute database.
- Browser font/network availability must be recorded for visual comparisons; retain the bundled cloud font and patch. An unavailable webfont is not proof of correct loaded-font geometry.
- Real iOS/Android and assistive-technology checks are a separate manual gate; Chromium emulation is not a substitute. If unavailable, record the limitation explicitly.

### Definition of done and rollback

A slice is complete only when its preserved behaviors pass, new UI meets the scale/layout/accessibility rules, and its old path/style can be retired without unmigrated consumers. Approve a pilot at desktop and phone sizes before repeating its design across all types. Final review compares the compatibility ledger and user-supplied test expectations against results, not just green screenshots.

Keep each slice independently revertible. Do not combine persistent schema changes, socket changes and a visual rewrite in one step. Compatibility facades let old/new UI coexist during migration without duplicating the live subscription or browser storage. Roll back a slice if behavior or readability fails; do not regenerate golden data or silently remove a test assertion. Any deliberately accepted pre-existing failure must be identified by name and evidence.

## 8. Target architecture and dependency rules

### Ownership boundaries

| Boundary                    | Owns                                                                                                                        | Must not own                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Session model/composition   | Session envelope, ordered questions, theme/name settings, templates and backup normalization.                               | React controls, active socket subscriptions, a separate model for each question group.                         |
| Question platform and types | Existing registry, behavior traits, validation, serialization, answers, scoring/aggregation and per-type UI seams.          | Session routing, browser storage, host navigation or a live connection.                                        |
| Question UI bindings        | Adapt role state/actions into the existing type UI contract; shared visual families and controlled field/option components. | A second source of answer/reveal policy or direct transport calls from leaf controls.                          |
| Presentation                | Shared framing and rendering for preview/audience/results, fit/layout, theme tokens and accessible visualization.           | Mutating rooms, reading host/participant contexts, interpreting secret answers or inventing permission policy. |
| Session library             | Search, selection, templates, import/export dialogs and session results workflow.                                           | Question-specific parsing or its own parallel persistence writer.                                              |
| Host application            | Compose library/studio/live workflows, commands, modals and presenter-only controls.                                        | Reimplementing question semantics or chart rendering.                                                          |
| Participant application     | Join/recovery, current visible screen, answer draft/submission and participant actions.                                     | Full host room state, unauthorized results or duplicated serializers.                                          |
| Adapters                    | Existing browser persistence and real-time request/subscription contracts, isolated behind stable functions.                | Rendering or silently changing event/retry/timeout semantics.                                                  |
| Server                      | Authoritative room lifecycle, access control, projections, votes/scores and simulation orchestration.                       | Importing React/browser modules or trusting a UI visibility flag for privacy.                                  |

Dependency direction:

```mermaid
flowchart TD
  Entry[Existing entry points] --> Host[Host application]
  Entry --> Participant[Participant application]
  Host --> Sessions[Session library and model]
  Host --> Presentation[Shared presentation]
  Participant --> Presentation
  Host --> Bindings[Question UI bindings]
  Participant --> Bindings
  Presentation --> QuestionUI[Question UI registries]
  Bindings --> QuestionUI
  QuestionUI --> Types[Question types and platform]
  Sessions --> Types
  Host --> Adapters[Storage and real-time adapters]
  Participant --> Adapters
  QuestionUI --> UI[Shared UI primitives]
  Presentation --> UI
  Server[Server room domain] --> Types
```

No arrows point from primitives to questions/features, from presentation to host/participant state, or from the pure question/session model to browser APIs. The transport API is a boundary, not permission to import the client singleton into a visual component.

### Suggested structure, not a mass-move instruction

Existing names below are retained unless the owning responsibility actually changes. Proposed directories are introduced only when the corresponding slice migrates their consumers.

```text
src/
  App.tsx, Pulse.tsx                 Keep thin existing entry/routing surfaces
  model.ts                          Temporary compatible exports while session responsibilities move
  live.ts                           Stable compatibility facade; one connection owner
  sessions/
    types.ts                        Session envelope; reuse question types
    backup.ts                       Existing import/export and normalization semantics
    templates.ts                    Existing templates and seed composition
  services/
    storage/                        Browser persistence adapters; unchanged keys/formats
    live/                           Request/subscription lifecycle; unchanged wire protocol
  questions/
    platform/, types/, registry.ts   Keep the established question extension architecture
    ui/
      *Registry.ts                  Keep existing registration seams
      components/                   Controlled shared question UI
      bindings/                     Role adapters, not feature-context imports in each type
  components/
    ui/                             Domain-free accessible controls and feedback
    layout/                         Repeated spacing/page/action compositions
    ...                             Compatibility exports and remaining specialized shared pieces
  presentation/
    stage/                          Stage framing, scale and theme context
    results/                        Reusable visualization families
    lobby/                          Prop-driven shared lobby view, if extracted
    scoring/                        Prop-driven leaderboard/podium view, if extracted
  features/
    sessions/                       Library/templates/import/export/results orchestration
    editor/                         Host question form composition
    host/
      controllers/                  Session workspace, presenter state and commands
      layout/, studio/, modals/     Host-only UI
    participant/
      controllers/                  Join, live snapshot, answer draft and commands
      question/                     Screen composition using typed bindings
    crowd/, share/                  Existing workflows; use shared controls
  styles/
    tokens.css, base.css             Foundation and reset
    ui/                             Buttons, fields, dialogs, surfaces
    host/, participant/             Feature-owned layout
    presentation/, questions/       Stage context and visual family styles
    index.css                       Explicit, documented entry order
server/
  index.mjs, rooms.mjs, simulation.mjs
                                      Public contracts frozen during frontend restructure
```

This is an ownership map, not a requirement to relocate every existing file. Reusable prop-driven visuals can first be extracted from their present files behind re-exports. Keep leaf modules in place when a move adds churn without removing a dependency.

### State and React update isolation

- Separate long-lived server snapshots from local editor/answer drafts, navigation/dialog state and ephemeral presentation media.
- Keep one socket owner with symmetric listener setup/cleanup. A provider split must not reconnect the room, double-register handlers or create extra persistence effects.
- Preserve IDs and state keys through UI/context moves. Resizing, opening a drawer or changing a visual theme must not reset an unsaved draft, selection or submitted answer.
- Start with focused hooks/providers and controlled props using React already installed. Keep stable command/context values where useful, but do not treat `useMemo` as a cure for all consumers subscribing to one changing object.
- Move type inputs away from direct host/participant feature contexts incrementally: add optional typed binding props, adapt existing seams, migrate families, then remove the temporary bridge. Do not weaken `QuestionDefinition` or replace it with `any` to make this easier.
- Derive participant screen selection and host advance steps as pure state decisions where it makes current transitions explicit. Preserve their current precedence, including custom type screens, required backlog and reveal/score stages.
- Profile using the same synthetic workload before/after: participant joins, repeated votes, Q&A updates, dense clouds, host typing and overlay opens. Record React render counts/timing, long tasks and payload sizes. Optimize measured hot paths with bounded memoization/caching; do not cache per-role secret projections under one shared key.
- Existing question and participant limits are not increased by this refactor. Virtualization, optimistic updates, batching and throttling require evidence and preservation of keyboard order, response timing and authoritative counts.

### Extraction contracts that are easy to miss

- Draft session IDs, live room codes and server-canonical question IDs are different identities. Never correlate a live answer to a draft merely because its title or position matches. Preserve `hostedRooms` association and legacy host-credential recovery.
- Keep participant answer draft ownership as question ID **plus reset round**. Required-backlog projection changes only the participant's view; it must not move the shared room's active question or expose revealed answers.
- Keep `pulse:sessions`, `pulse:selected`, `pulse:host`, per-code co-host/participant/author-draft/invite keys and `pulse:musicVolume` unchanged. Preserve malformed-storage recovery and a valid empty session list as distinct cases.
- Co-host mode uses a synthetic session view and must not overwrite the main browser's saved session library.
- The existing request timeout is 6000ms. A timeout means the mutation outcome may be unknown, not that it was rejected. Never introduce automatic retries of create/vote/delete by extracting a command hook.
- Preserve all 13 incoming room events and five notifications (`room:state`, `room:heart`, `room:reset`, `room:deleted`, `room:expired`), their actual payloads, ack omissions, errors and ordering. A vote ack is not a full room snapshot; define each typed reply from the server handler rather than assuming the current generic `Reply` describes every event.
- Object-URL replacement/unmount revocation, music autoplay-gesture fallback, loop/fade timing, preference writes and fullscreen exit cleanup stay owned by a single presentation-lifetime hook.
- AI generation remains clipboard prompt generation based on definitions; this restructure does not add a remote model integration or send session data to a new service.

### Future server scalability track — explicitly separate

A cleaner frontend does not make in-memory rooms durable or allow arbitrary horizontal scaling. Keep existing single-server behavior for this plan. A future production project should first measure room fan-out and projection cost, then design durable state/retention, explicit room ownership/concurrency, multi-node Socket.IO delivery, reconnect/recovery, account/access controls and operational limits together. A Socket.IO adapter alone does not share application room state.

If later server extraction is justified, keep `server/rooms.mjs` as the compatibility facade and split pure projections/serialization, commands and room storage behind it one at a time. Retain all-or-nothing multi-room authorization and a single authoritative score clock. Do not add a database, Redis, microservices, distributed locks or change the room-expiry policy as an incidental part of the UI work.

## 9. Phased implementation and task breakdown

Unchecked tasks remain **future work**. `[Source:]` identifies the existing behavior to preserve; paths after “to” identify proposed destinations. Each task follows section 7's focused verification rule. Keep structural extraction and visual migration in separate commits/reviewable increments.

### Implementation checkpoints

**Phase 1 — baseline at `b577643`, 21 December 2026.** No source drift from the inspected baseline. The compatibility ledger remains applicable, including all 15 question kinds, role-specific snapshots, persisted/ephemeral boundaries and the supplied bulk-session-deletion expectations. No golden fixtures changed.

- `npm test`: 170 passed, zero failed/skipped.
- `npm run lint`: passed with five existing warnings (NumberInput effect, useFitFont twice, PollResults offset, useFitLines). These are not introduced by the restructure.
- `npm run build`: passed, including `tsc -b`.
- `npm run test:e2e` with fresh test-owned servers: **65 passed, one pre-existing failure**. The crowd media test at `e2e/crowd.spec.ts:50` uses `/Multiple choice/`, which matches both Multiple choice and Multiple choice quiz. No production defect inferred; the selector is unchanged in this stage.
- Desktop/mobile layout, fullscreen, audience lifecycle and both session-bulk-deletion tests passed. Existing layout tests captured 390/768/1440px examples.
- An earlier run was interrupted by the workspace restart; a resumed run lost its reused server (connection refused). Neither is accepted as product evidence; the fresh-server result above is authoritative.
- Chromium automation is not a real-device Safari or assistive-technology audit. Server capacity/load claims remain out of scope.

**Phase 2 — shared foundations and pilot.** See [implemented conventions](design-system.md). Added domain-free controls and tokens without globally resizing the app; migrated the editor shell/fields, participant choices and shared Send response action. Registry behavior, numeric transient input, state ownership and existing terminology remain unchanged. Native dialog cleanup now restores opener focus. Header/actions remain outside the editor's scroll region.

- Five new browser regressions first exposed undersized controls/readability, then passed. Existing required-confirmation coverage now also checks keyboard focus cycling.
- `npm test`: 170 passed, zero failures/skips; golden fixture unchanged.
- Full `npm run test:e2e`: **70 passed, the same one pre-existing crowd selector failure**. No new failure. Subsequent dialog-body/scroll refinement: all **16** focused editor/layout/required/slider cases passed.
- Final `npm run build` (including `tsc -b`) passed; lint passed with the same five warnings, no new warning.
- Inspected 390px/1440px editor and participant screenshots, including maximum-length question/choice text and selection/keyboard focus. Checked core token contrast on white: ordinary text 11.65:1, secondary text 6.08:1, control borders 3.32:1, primary action 8.77:1 and focus outline 6.81:1. This is not a complete screen-wide accessibility audit.
- T003–T007 are complete. The user **approved the desktop/mobile pilot and continuation with Phase 3 architecture extraction** after the Phase 2 checkpoint. Legacy shells, thumbnails and projection deliberately retain their prior styling until their planned stages.

**Phase 3 — stable model, transport and question UI boundaries.** T008–T013 are complete; this is a structural checkpoint, not the broader UI rollout.

- Extracted session/room DTOs, templates, JSON backup and CSV serialization into `src/sessions/`; browser storage/download effects now live in `src/services/storage/`. `src/model.ts` remains compatible. Existing storage keys, valid-empty-library behavior and the host's persistence owner are unchanged.
- Extracted typed command/ack mappings, the singleton socket, listener cleanup and role recovery into `src/services/live/`, with `src/live.ts` as a compatibility facade. All 13 commands, five notifications, 6000ms timeout, credential precedence and no-retry behavior remain unchanged.
- Added optional participant input bindings, a context-free choice renderer and a shared option row for host/player authoring. The controller still owns raw drafts and question-ID/reset-round identity; caller-specific option limits, correctness and reindexing remain with callers. Other type inputs intentionally retain their context bridge. Registries, definitions and scaffold templates need no changes.
- `npm test`: **194 passed**, zero failures/skips (24 new session/transport cases). Golden fixture unchanged.
- Focused integrated browser run: **18 passed**. Includes new player-authoring correctness/reindex/reload coverage and desktop/mobile choice reset-round checks, plus import/export, required questions and bulk deletion.
- Full `npm run test:e2e`: **71 passed, the same one pre-existing failure**, exit 1. The named baseline exception is `player-made sessions keep shared host media through authoring and play`, whose `/Multiple choice/` selector is unchanged (now line 154 after adding the new test). No new failures. The full suite is not claimed green.
- `npm run build` (including `tsc -b`) passed; lint passed with the same five baseline warnings. Test-owned servers were used; no deployment, package upgrade, storage migration or wire-format change.
- Phases 4–8 remain future work: host workspace, broader question-family styling, presentation, measured rendering improvements and final acceptance. This stage improves code boundaries, not multi-server capacity.

### Phase 1 — Freeze the baseline and compatibility ledger

**Depends on:** implementation approval. **Requirements:** REQ-001, REQ-009, REQ-010. **Inputs:** sections 2, 6 and 7; current question definitions, actual server handlers, supplied bulk-deletion expectations.

**P1.1 — Establish reproducible behavior and visual evidence.** Keep functionality/terminology fixed before changing layout.

- [x] T001 [Plan:1.1] Confirm the compatibility ledger against current code at implementation start; record any baseline drift in `docs/restructure/plan.md`, including registry kinds, role-specific routes, persisted/ephemeral settings and error labels. [Source: README.md] [Source: src/questions/registry.ts] [Source: src/live.ts]
- [x] T002 [Plan:1.1] Run the existing baseline commands and capture deterministic desktop/mobile examples using `e2e/layout.spec.ts`, `e2e/fullscreen.spec.ts` and `e2e/helpers/`; retain the supplied session-deletion expectations and record failures separately. Do not update golden fixtures. [Source: e2e/layout.spec.ts] [Source: server/questions.golden.test.mjs]

**Exit gate:** a known baseline and reviewed preservation ledger, not assumed green tests.

### Phase 2 — Shared visual foundations and pilot

**Depends on:** Phase 1. **Requirements:** REQ-004, REQ-005, REQ-006, REQ-008. **Inputs:** measured UI evidence and sections 4–5.

**P2.1 — Establish semantic tokens and ownership without a global visual jump.**

- [x] T003 [Plan:2.1] Introduce `src/styles/tokens.css` and explicit surface scopes through `src/styles/index.css`; first map existing values, then apply the approved readable scale to migrated primitives only. [Source: src/styles/base.css] [Source: src/styles/index.css] [Source: src/styles/dark.css]
- [x] T004 [Plan:2.1] Define shared spacing, typography, focus, touch-target and overlay conventions in `docs/restructure/design-system.md`; document thumbnail/projection exceptions and font-loading behavior. [Source: src/styles/buttons.css] [Source: src/styles/participant.css]

**P2.2 — Build composable controls around existing native semantics.**

- [x] T005 [Plan:2.2] Add `src/components/ui/Button.tsx`, `Field.tsx`, controlled text/select/toggle primitives and adapt existing `IconButton.tsx`/`NumberInput.tsx` with compatibility exports; create scoped styles under `src/styles/ui/`. Preserve form submission and numeric transient-input behavior. [Source: src/components/IconButton.tsx] [Source: src/components/NumberInput.tsx] [Source: src/styles/buttons.css]
- [x] T006 [Plan:2.2] Evolve `src/components/Modal.tsx` into shared dialog compositions and unify Notice/EmptyState/ActionBar; preserve native focus behavior, Cancel/Escape, nested confirmation and error announcements. [Source: src/components/Modal.tsx] [Source: src/components/Prompt.tsx] [Source: src/components/Toast.tsx]

**P2.3 — Approve one representative pilot before broad adoption.**

- [x] T007 [Plan:2.3] Apply primitives to one existing edit-question dialog and one participant choice input; compare at 390px and 1440px with longest valid labels, error/disabled/selected states and keyboard focus. Record approved examples in `docs/restructure/design-system.md`; add only focused layout/accessibility regression cases to existing E2E files. [Source: src/features/editor/QuestionEditor.tsx] [Source: src/features/participant/question/inputs/ChoiceInput.tsx] [Source: e2e/editor.spec.ts] [Source: e2e/layout.spec.ts]

**Exit gate:** visual pilot accepted, ordinary inputs readable, controls reachable by keyboard/touch, no form-semantic change. Do not expand a rejected pilot across the whole app.

### Phase 3 — Extract stable model, transport and question UI seams

**Depends on:** Phase 1; P3.3 also consumes Phase 2 primitives. **Requirements:** REQ-001, REQ-002, REQ-003, REQ-009. **Inputs:** section 8 and source-derived contracts. This phase changes ownership, not look or wire behavior.

**P3.1 — Separate pure session data from browser persistence/effects.**

- [x] T008 [Plan:3.1] Extract session DTOs/templates/backup codecs into `src/sessions/types.ts`, `templates.ts` and `backup.ts`, retaining `src/model.ts` exports. Preserve omitted/default fields and canonical import identities. [Source: src/model.ts] [Source: src/aiPrompt.ts]
- [x] T009 [Plan:3.1] Move browser reads/writes/download effects to `src/services/storage/`; keep exact keys, empty-list/malformed-data distinction, hosted-room credentials and existing backup error messages. Leave one persistence owner. [Source: src/model.ts] [Source: src/features/host/useHostController.ts]

**P3.2 — Type the existing live boundary; do not redesign the protocol.**

- [x] T010 [Plan:3.2] Add event-specific command/ack types in `src/services/live/` and adapt `src/live.ts` as a compatibility facade; derive each payload and omission from actual handlers, retaining all events and the 6000ms timeout. [Source: src/live.ts] [Source: server/index.mjs]
- [x] T011 [Plan:3.2] Isolate role recovery/subscription cleanup behind `src/services/live/` hooks while retaining one socket instance; verify co-host keys, participant recovery, reset/deleted/expired notifications and no auto-retry on unknown mutation outcome. [Source: src/live.ts] [Source: src/features/participant/useParticipantController.ts]

**P3.3 — Decouple visual type seams from feature contexts incrementally.**

- [x] T012 [Plan:3.3] Introduce additive controlled role bindings under `src/questions/ui/bindings/` and optional input props in `src/questions/ui/input.ts`; bridge existing callers first. Preserve `Screen`, `Input`, `resolve`, `isReady`, `remember` and ID/reset-round draft ownership. [Source: src/questions/ui/input.ts] [Source: src/features/participant/question/AnswerForm.tsx] [Source: src/features/participant/useParticipantController.ts]
- [x] T013 [Plan:3.3] Extract reusable visual family components under `src/questions/ui/components/` through existing registry consumers; keep type logic and label/field validation in their current definitions. Align scaffold templates only if the additive UI contract requires it, keeping six files and automatic registration intact. [Source: src/features/editor/sections/OptionsEditor.tsx] [Source: src/features/crowd/authorFields.tsx] [Source: scripts/question-templates/]

**Exit gate:** imports/exports, backup round-trips, Node-side question imports and existing live contracts pass unchanged; no extra socket listener or storage writer.

### Phase 4 — Host workspace and responsive studio

**Depends on:** Phase 2 and P3.1–P3.2. **Requirements:** REQ-002, REQ-003, REQ-004, REQ-005, REQ-006, REQ-009. **Inputs:** sections 5–6 and host ownership evidence.

**P4.1 — Split host lifetimes and library ownership.**

- [ ] T014 [US1] [Plan:4.1] Extract focused workspace/content and live-command hooks into `src/features/host/controllers/`, keeping `useHostController.ts` as a composition facade; preserve co-host synthetic sessions, credential association, reset/end/restart side effects and async busy/error cleanup. [Source: src/features/host/useHostController.ts] [Source: src/features/host/HostContext.tsx]
- [ ] T015 [US1] [Plan:4.1] Move library/template workflow ownership toward `src/features/sessions/` while preserving search-independent selection, atomic room authorization before draft deletion and Cancel/reload behavior; adapt host routes without renaming navigation. [Source: src/features/host/library/LibraryPage.tsx] [Source: src/features/host/library/TemplateChoices.tsx] [Source: src/features/host/modals/DeleteSessionModal.tsx]

**P4.2 — Recompose the host UI, not a scaled desktop screenshot.**

- [ ] T016 [US1] [Plan:4.2] Apply shared page headers/action groups and mobile labelled navigation to the existing host shell; retain My sessions/Templates/Results and all import/AI/session operations. [Source: src/features/host/layout/Sidebar.tsx] [Source: src/features/host/layout/TopBar.tsx] [Source: src/styles/layout.css] [Source: src/styles/library.css]
- [ ] T017 [US1] [Plan:4.2] Rebuild responsive studio layout and readable question navigation; consolidate action placement, keep up/down controls, live reorder restrictions, selection identity and all settings reachable. [Source: src/features/host/studio/StudioPage.tsx] [Source: src/features/host/studio/QuestionRail.tsx] [Source: src/features/host/studio/CanvasToolbar.tsx] [Source: src/styles/studio.css] [Source: src/styles/rail.css]

**Exit gate:** create/import/edit/select/delete/present workflows at phone/tablet/desktop widths; supplied bulk-delete cases remain semantically unchanged.

### Phase 5 — Consistent editing, participant state and all question families

**Depends on:** Phase 2 and P3.3; can follow a separate review track from Phase 4 once shared contracts are stable. **Requirements:** REQ-001, REQ-003, REQ-004, REQ-005, REQ-006, REQ-008, REQ-009. **Inputs:** question parity ledger and controlled UI contract.

**P5.1 — Standardize host and player forms without merging their policies.**

- [ ] T018 [US2] [Plan:5.1] Adopt shared fields/dialog sections in `src/features/editor/QuestionEditor.tsx` and section components; preserve More settings, required/reveal confirmation, type-switch defaults and valid-save conditions. [Source: src/features/editor/QuestionEditor.tsx] [Source: src/features/editor/sections/]
- [ ] T019 [US2] [Plan:5.1] Adopt the same controlled option/range/axis visuals in player authoring, keeping its own limits, storage recovery and authorability rules; avoid double-persisting restored drafts. [Source: src/features/crowd/AuthorQuestion.tsx] [Source: src/features/crowd/authorFields.tsx] [Source: src/questions/ui/author.ts]

**P5.2 — Isolate participant draft/connection/screen state.**

- [ ] T020 [US2] [Plan:5.2] Extract focused hooks/selectors into `src/features/participant/controllers/` behind the existing controller; preserve reset-round ownership, required-queue projection, custom screen precedence and acknowledgement-driven answer memory. [Source: src/features/participant/useParticipantController.ts] [Source: src/features/participant/question/QuestionScreen.tsx]
- [ ] T021 [US2] [Plan:5.2] Apply the participant shell, field scale, status feedback and safe mobile action layout across join/lobby/question/submitted/finished pages; retain identity editing, reactions and own-answer cards. [Source: src/features/participant/JoinPage.tsx] [Source: src/features/participant/ParticipantHeader.tsx] [Source: src/features/participant/question/] [Source: src/styles/participant.css]

**P5.3 — Roll out shared framing by visual family, preserving specialized controls.**

- [ ] T022 [US2] [Plan:5.3] Migrate text/cloud, choice/quiz/truefalse/twotruths and many-options per-type UI seams to shared framing and bindings; preserve multi-submit/multi-select/search and every state in section 6. [Source: src/questions/types/cloud/] [Source: src/questions/types/text/] [Source: src/questions/types/poll/] [Source: src/questions/types/multi-choice-quiz/] [Source: src/questions/types/truefalse/] [Source: src/questions/types/twotruths/] [Source: src/questions/types/manyoptions/]
- [ ] T023 [US2] [Plan:5.3] Migrate ranking/match, slider, 100 Points and 2x2 Grid UI seams; preserve payload ordering/coordinates, numeric constraints and accessible alternatives to drag/tap. [Source: src/questions/types/ranking/] [Source: src/questions/types/match/] [Source: src/questions/types/slider/] [Source: src/questions/types/points100/] [Source: src/questions/types/grid2x2/]
- [ ] T024 [US2] [Plan:5.3] Migrate Q&A, peer praise and Title & description UI seams without flattening their custom Screen/visibility/assignment/non-answer behavior; remove temporary context bridges only after every consumer has migrated. [Source: src/questions/types/qna/] [Source: src/questions/types/peerpraise/] [Source: src/questions/types/slide/]

**Exit gate:** every registered type works in host editing and participant mode; player-authorable types work in player forms; stable drafts survive resize/reconnect and reset correctly only on their existing triggers.

### Phase 6 — Shared presentation and results

**Depends on:** Phase 2 and stable Phase 3 UI seams; integrate family changes from Phase 5 before closing this phase. **Requirements:** REQ-001, REQ-002, REQ-004, REQ-005, REQ-006, REQ-007, REQ-008. **Inputs:** section 5 presentation policy and fullscreen contracts.

**P6.1 — One prop-driven presentation layer with explicit display context.**

- [ ] T025 [US3] [Plan:6.1] Extract shared stage/results entry surfaces toward `src/presentation/` with compatible old exports; add a typed rendering-context prop that changes layout only. Host-only actions stay outside the renderer; visibility remains authoritative. [Source: src/features/stage/QuestionStage.tsx] [Source: src/features/results/ResultsVisual.tsx] [Source: src/questions/ui/results.ts]
- [ ] T026 [US3] [Plan:6.1] Rework stage layout/token scopes and media lifetime ownership while preserving slide fill, title fitting, QR, footer, fullscreen keyboard/control hiding, opening/closing covers and music cleanup. [Source: src/features/host/studio/SlideFit.tsx] [Source: src/features/host/studio/FullscreenBar.tsx] [Source: src/features/host/studio/useAdvance.ts] [Source: src/features/host/useSessionMusic.ts] [Source: src/hooks/useFitLines.ts]

**P6.2 — Align reusable results, lobby and scoring views.**

- [ ] T027 [US3] [Plan:6.2] Apply common result/legend/empty-state tokens to visual families and per-type results, retaining chart-specific sizing and concealed modes; verify max-content geometry and textual alternatives before retiring old CSS. [Source: src/features/results/] [Source: src/questions/types/] [Source: src/styles/results.css] [Source: src/styles/cloud.css]
- [ ] T028 [US3] [Plan:6.2] Reuse prop-driven lobby/leaderboard/podium visuals between host, participant and session results; keep role-specific controls, private data and exports outside those views. [Source: src/features/lobby/] [Source: src/features/scoring/] [Source: src/features/sessions/ResultsPage.tsx]

**Exit gate:** all existing fullscreen sizes and flows pass; preview/audience/participant/results show the same allowed data with appropriate readable layout; no diagram/chart/control overlap.

### Phase 7 — Measure update isolation and retire legacy styling

**Depends on:** Phases 4–6. **Requirements:** REQ-003, REQ-004, REQ-005, REQ-006, REQ-007, REQ-010. **Inputs:** measured baseline and migrated owners, not guessed bottlenecks.

**P7.1 — Confirm useful state/render isolation.**

- [ ] T029 [Plan:7.1] Compare before/after host typing, joins/votes, Q&A updates and dense-cloud runs; tune only demonstrated hot paths in controller providers or visual families. Record workload, render/long-task observations and unresolved server limits in `docs/restructure/design-system.md` or the implementation report; no speculative protocol/cache rewrite. [Source: src/features/host/HostContext.tsx] [Source: src/features/participant/ParticipantContext.tsx] [Source: src/components/WordCloud.tsx]

**P7.2 — Finish the ownership transition, not a second permanent styling layer.**

- [ ] T030 [Plan:7.2] Move remaining migrated styles into owned `src/styles/ui/`, `host/`, `participant/`, `presentation/` and `questions/` files; retire only verified-unused selectors, collapse accidental specificity overrides and reconcile motion/dark order. [Source: src/styles/index.css] [Source: src/styles/participant.css] [Source: src/styles/results.css] [Source: src/styles/motion.css] [Source: src/styles/dark.css]
- [ ] T031 [Plan:7.2] Remove compatibility exports/context bridges only after all callers migrate; enforce generic dependency direction and Node-safe question imports with focused boundary checks in the existing test tooling, preserving scaffold/registry guards. [Source: src/model.ts] [Source: src/live.ts] [Source: src/questions/ui/] [Source: server/questions.contract.test.mjs]

**Exit gate:** no new feature depends on a retired style/controller path; fewer ownership collisions without loss of visual/behavior parity. No claimed performance gain without repeatable measurements.

### Phase 8 — Cross-cutting acceptance and documentation

**Depends on:** Phase 7. **Requirements:** REQ-001 through REQ-010. **Inputs:** all ledgers and implementation evidence.

**P8.1 — Complete parity, responsive and accessibility acceptance.**

- [ ] T032 [Plan:8.1] Run the final type/lint/unit/build/E2E gate, preserving all golden/question/backup/wire tests and the user-supplied bulk-deletion semantics; report exact failures/skips rather than weakening assertions. [Source: package.json] [Source: server/questions.contract.test.mjs] [Source: server/questions.golden.test.mjs] [Source: e2e/]
- [ ] T033 [Plan:8.1] Complete section 7's visual, keyboard, zoom/reflow, contrast and real-mobile review; add a small number of focused regression cases for newly introduced navigation/dialog/input behavior in existing layout/editor specs. Record any unverified platform explicitly. [Source: e2e/layout.spec.ts] [Source: e2e/editor.spec.ts] [Source: e2e/helpers/layout.ts]

**P8.2 — Document the implemented architecture and close the migration.**

- [ ] T034 [Plan:8.2] Update `README.md` and `AGENTS.md` with actual ownership/import/style rules and shared UI guidance; preserve question scaffold instructions and current user terminology. Update `docs/restructure/design-system.md` to describe implemented tokens and exceptions, not aspirational ones. [Source: README.md] [Source: AGENTS.md]
- [ ] T035 [Plan:8.2] Mark completed tasks/evidence and any intentionally deferred work in `docs/restructure/plan.md`; verify the repo has no temporary screenshots/scripts, stale facades or changed production storage/protocol/infra accidentally left by the restructure.

**Exit gate:** every requirement has concrete implementation and verification evidence; documentation matches the built code. Production infrastructure remains deferred.

### Dependency and review sequence

Recommended review order is baseline → tokens/primitives and pilot → stable data/transport/binding seams → host / participant / presentation slices → measured cleanup → final acceptance. Host and participant work can be split after shared seams stabilize, but do not edit shared primitive/registry contracts concurrently without coordination. P3.1–P3.2 can be prepared independently of visual foundations; P3.3 waits for the agreed controlled primitive API.

The first implementation approval should cover **Phases 1–2 only**. That yields measurable readability improvements and an approved visual pilot before broad state/layout migration. The remaining tasks are scoped follow-up increments, not permission for a one-shot rewrite.

## 10. Requirement mapping

Implementation-evidence paths below are expected future evidence, not claims that these files/changes already exist.

| Requirement | Description                              | Plan items                                                             | Expected implementation evidence                                                                        |
| ----------- | ---------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| REQ-001     | Functionality and terminology parity     | P1.1, P3.1, P3.2, P3.3, P5.1, P5.2, P5.3, P6.1, P6.2, P8.1, P8.2       | Unchanged definitions/wire behavior, preserved labels, existing contract/golden and browser journeys.   |
| REQ-002     | Session/question/presentation boundaries | P3.1, P3.3, P4.1, P6.1, P6.2, P8.2                                     | Pure session modules, question UI bindings, prop-driven presentation and documented import direction.   |
| REQ-003     | Maintainability and update isolation     | P3.1, P3.2, P3.3, P4.1, P5.2, P7.1, P7.2, P8.2                         | Focused host/participant owners, one live connection, measured render evidence and retired bridges.     |
| REQ-004     | Shared visual system                     | P2.1, P2.2, P2.3, P4.2, P5.1, P5.2, P5.3, P6.1, P6.2, P7.2, P8.1, P8.2 | Tokens, shared primitives/compositions, consistent migrated consumers and documentation.                |
| REQ-005     | Readable font/spacing/alignment          | P2.1, P2.2, P2.3, P4.2, P5.1, P5.2, P5.3, P6.1, P6.2, P7.2, P8.1       | Approved type scale and longest-content screenshots/geometry/focus review.                              |
| REQ-006     | Desktop/mobile/accessibility             | P2.1, P2.2, P2.3, P4.2, P5.1, P5.2, P5.3, P6.1, P6.2, P7.2, P8.1       | Mobile navigation/forms, no clipped actions, touch/keyboard/zoom/contrast and real-device evidence.     |
| REQ-007     | Specialized presentation                 | P6.1, P6.2, P7.2, P8.1, P8.2                                           | Explicit stage context, fullscreen/cover/music/QR parity, effective text-size checks.                   |
| REQ-008     | Consistent question UI                   | P2.2, P2.3, P3.3, P5.1, P5.2, P5.3, P6.1, P6.2, P8.1                   | All registered type seams use shared framing while retaining specialized semantics.                     |
| REQ-009     | Storage/live/deletion compatibility      | P1.1, P3.1, P3.2, P4.1, P5.1, P5.2, P5.3, P8.1                         | Legacy records and backups load; reconnect/reset/atomic deletion scenarios remain unchanged.            |
| REQ-010     | Reversible, verified delivery            | P1.1, P7.1, P7.2, P8.1, P8.2                                           | Independently reviewable slices, command evidence, removed legacy paths, current README/agent guidance. |

## 11. Planning outcome

Re-architecture is warranted at **ownership seams**, not as a replacement of the working question architecture. The highest-value first change is a shared readable design system and responsive host shell, followed by controlled question UI and isolated application state. The plan deliberately protects mixed Survey/Quiz/Presentation sessions, all 15 kinds, live privacy, recovery and export compatibility.

No application code, tests, dependencies or infrastructure were changed for this plan. The planning audit is limited as documented in section 2; application validation belongs to implementation, and production scale remains a separate decision.
