import { Pin } from "lucide-react";
import type { EditorSectionProps } from "../editorTypes";

export function StickyQuestionEditor({ draft, setDraft }: EditorSectionProps) {
  return (
    <fieldset className="sticky-question-editor">
      <legend>Sticky question</legend>
      <label>
        <input
          type="checkbox"
          aria-label="Ask late joiners"
          checked={draft.sticky === true}
          onChange={(event) =>
            setDraft({ ...draft, sticky: event.target.checked || undefined })
          }
        />
        <span>
          <b>
            <Pin size={14} /> Ask late joiners
          </b>
          <small>
            Participants who join after this question has been presented will
            answer it before rejoining the live questions.
          </small>
        </span>
      </label>
    </fieldset>
  );
}
