import { Pin } from "lucide-react";
import type { EditorSectionProps } from "../editorTypes";

export function RequiredQuestionEditor({
  draft,
  onRequiredChange,
}: EditorSectionProps & {
  onRequiredChange: (required: boolean) => void;
}) {
  return (
    <fieldset className="required-question-editor">
      <legend>Required question</legend>
      <label>
        <input
          type="checkbox"
          aria-label="Require an answer"
          checked={draft.required === true}
          onChange={(event) => onRequiredChange(event.target.checked)}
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
