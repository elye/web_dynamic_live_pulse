import { Pin } from "lucide-react";
import { Toggle } from "../../../components/ui/Controls";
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
      <Toggle
        aria-label="Require an answer"
        checked={draft.required === true}
        onChange={(event) => onRequiredChange(event.target.checked)}
        label={
          <>
            <Pin size={14} aria-hidden="true" /> Required
          </>
        }
        description="Late joiners and anyone who has not answered must complete this question before continuing."
      />
    </fieldset>
  );
}
