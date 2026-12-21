# Pulse UI foundations — implementation pilot

This documents the **implemented Phase 2 foundation**, not a completed application-wide redesign. Keep the existing Pulse identity and terminology. The [restructure plan](plan.md) tracks the remaining stages and the visual acceptance gate.

## Ownership

- [tokens.css](../../src/styles/tokens.css) owns shared values. Legacy aliases retain their exact values; `--ui-*` tokens supply the new application scale.
- [components/ui](../../src/components/ui/) contains domain-free native controls and composition primitives. It must not import session models, question definitions, feature controllers or live services.
- [controls.css](../../src/styles/ui/controls.css) styles only opt-in primitives. [pilot.css](../../src/styles/ui/pilot.css) temporarily adapts older registry-provided editor sections inside `.ui-dialog` and styles `.ui-choice-options`. Move these adapters into their owning primitives as later stages migrate each family; do not spread selectors across feature stylesheets.
- [index.css](../../src/styles/index.css) loads tokens, the unchanged legacy ordering (including motion then dark), then opt-in UI styles. No CSS layers or `!important` escalation. The new controls explicitly respect reduced motion.
- No new dependencies, question kinds, registry branches, stored fields, wire payloads or state controllers are introduced.

## Visual conventions

| Purpose                         | Implemented convention                                                                             |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| Body and input text             | 16px, line height 1.5                                                                              |
| Labels and button text          | 14px, medium/semibold                                                                              |
| Descriptions and secondary text | 13px, readable dark sage rather than lowered opacity                                               |
| Dialog heading                  | 22px Manrope                                                                                       |
| Spacing                         | 4 / 8 / 12 / 16 / 24 / 32px tokens                                                                 |
| Controls                        | At least 44×44px; choice cards at least 64px high                                                  |
| Radius                          | 10px controls; 16px dialog                                                                         |
| Focus                           | 3px dark-green visible outline, offset 3px                                                         |
| Surfaces                        | White, soft grey-green, dark green primary action; existing option accents retained                |
| Invalid input                   | Error text and an alert, not colour alone; native form validation retained                         |
| Selected choices                | Border/background plus checkmark and `aria-pressed`; reserve checkmark space to avoid text jumping |

The legacy root remains 14px intentionally: changing it globally would resize unreviewed screens. The opt-in typography tokens are currently pixel-based and still respond to browser zoom. A later shell-wide migration can switch the root and tokens together. This stage does not claim full text-only-zoom support across legacy screens.

Font families remain DM Sans for ordinary UI and Manrope for headings. Existing font loading and sans-serif fallbacks remain unchanged. Browser checks await `document.fonts.ready` where geometry is measured. No new remote font dependency is added. Existing stage fitting hooks and their font-ready remeasurement remain unchanged.

**Exceptions:** thumbnail text, projected titles, scaled fullscreen content, response fitting and room-code displays retain their existing specialized rules. `data-stage-dark` still means dark **slides**, not global application dark mode. New application controls use separate colour tokens and remain readable inside a dark-slide host.

## Native components and compatibility

- [Button](../../src/components/ui/Button.tsx): native button attributes, primary/secondary/ghost variants. Defaults to `type="button"`; submission is always explicit `type="submit"`.
- [Field](../../src/components/ui/Field.tsx): visible label associated through `htmlFor`. Supply the matching control ID. Optional descriptions/errors use `<id>-description` / `<id>-error`; callers connect them with `aria-describedby` and set `aria-invalid` when applicable. Errors have `role="alert"`.
- [Input, Textarea, Select, Toggle](../../src/components/ui/Controls.tsx): native controlled values/events and validation attributes. Toggle remains a checkbox, not an invented switch interaction; its full label is clickable and its description is associated.
- [NumberInput](../../src/components/NumberInput.tsx): existing import/API retained. Empty or transient numeric text stays local; only finite, nonempty values reach the owner. The existing value synchronization is unchanged. Optional `appearance="standard"` opts into standalone control styling; legacy consumers retain their layout.
- [IconButton](../../src/components/IconButton.tsx): existing import/API and accessible name retained. `appearance="standard"` provides a 44px target; unmigrated toolbars are not enlarged incidentally.
- [Modal](../../src/components/Modal.tsx): retains native `dialog.showModal()`, Escape cancellation and focus containment. `appearance="standard"` opts in. Layout-effect cleanup calls `close()` before removal so the browser restores opener focus. The editor composes a [DialogBody](../../src/components/ui/DialogBody.tsx) scroll region with a separate ActionBar; long settings remain reachable without covering actions or the close control.
- [ActionBar, Notice, EmptyState](../../src/components/ui/Feedback.tsx): shared action alignment, announced feedback and a reusable non-announcing empty composition. ActionBar is used in the editor; Notice announces invalid slider ranges in the shared range editor. EmptyState is available for subsequent screen migration, not yet adopted across legacy empty states.
- Existing [Prompt](../../src/components/Prompt.tsx) and [Toast](../../src/components/Toast.tsx) keep their focus/announcement ownership. Nested editor confirmation gets scoped readable styling; no replacement focus-trap library is introduced.

## Migrated pilot

### Edit question

The existing editor retains Survey / Quiz / Presentation groups, all registry sections, type-switch reset rules, title/option limits, More settings, Required confirmation and validation. Title/type fields and option text use shared primitives; registry-specific controls receive local adapters rather than changing their definitions. Correct-answer pickers have clickable 44px label targets without enlarging the native radio/check glyph. Save remains a submit action and Cancel/Escape discard unsaved changes.

The dialog is 600px wide on desktop and viewport-bounded with 16px margins on narrow screens. Ordinary controls stay 16px on mobile. Long content scrolls; no breakpoint swaps or remounts the draft.

### Participant choices

Choice inputs preserve their existing single/multiple selection logic, answer ownership and submit flow. Four or more choices keep two columns on desktop but use a single column below 540px. Full labels wrap, including unbroken text. Existing `twoColumns={false}` consumers retain their one-column layout. Selection is operable by Tab, Space and Enter.

The shared Send response action uses Button with an explicit submit type. Busy, disconnected and incomplete states retain the same disabled conditions, and busy state retains its accessible name. Submitted/revealed screens and their precedence are unchanged.

## Verification and acceptance

Focused regression checks live in the existing [editor](../../e2e/editor.spec.ts), [layout](../../e2e/layout.spec.ts) and [required](../../e2e/required.spec.ts) specs. They cover:

- 390px and 1440px layouts, 200-character titles and 100-character choices;
- readable inputs/choices, 44px action targets, no horizontal overflow;
- empty-option disabled Save, negative/leading-zero/empty numeric editing and validation;
- draft retention through resize, saved values, Cancel/Escape and focus restoration;
- nested confirmation keyboard cycling without closing the parent dialog;
- multi-select/deselect with keyboard, selected-state retention through resize, disabled/enabled Send response and successful submission.

Tests produce `test-results/editor-pilot-{390,1440}.png` and `test-results/choice-pilot-{390,1440}.png` for visual review. They are diagnostic screenshots, not golden fixtures. The [plan checkpoint](plan.md#implementation-checkpoints) records baseline and post-change outcomes.

**Acceptance status:** the user approved the desktop/mobile pilot and continuation with Phase 3 architecture extraction after the Phase 2 checkpoint. Broader shell/type-family rollout follows the staged plan and still needs its own verification. Real iOS/Android keyboards, Safari, screen readers, complete contrast/zoom audits and server-capacity measurements are not claimed by this pilot.
