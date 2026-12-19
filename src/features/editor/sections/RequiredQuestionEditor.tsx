import { Pin } from "lucide-react";
import { traitsOf } from "../../../questions";
import type { EditorSectionProps } from "../editorTypes";

export function RequiredQuestionEditor({
  draft,
  setDraft,
  onNotice,
}: EditorSectionProps & { onNotice: (message: string) => void }) {
  return (
    <fieldset className="required-question-editor">
      <legend>Required question</legend>
      <label>
        <input
          type="checkbox"
          aria-label="Require an answer"
          checked={draft.sticky === true}
          onChange={(event) => {
            const required = event.target.checked;
            const scored = traitsOf(draft.type).scored;
            const shouldHideResults =
              required && scored && draft.revealMode !== "afterSession";
            setDraft({
              ...draft,
              sticky: required || undefined,
              ...(required && scored ? { revealMode: "afterSession" } : {}),
            });
            if (shouldHideResults) {
              onNotice(
                "Switched to Don't show to avoid answer leaks to late joiners.",
              );
            }
          }}
        />
        <span>
          <b>
            <Pin size={14} /> Required
          </b>
          <small>
            Late joiners and anyone who has not answered must complete this
            question before continuing.
          </small>
        </span>
      </label>
    </fieldset>
  );
}
