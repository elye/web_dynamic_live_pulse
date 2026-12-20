import { NumberInput } from "../../../components/NumberInput";
import type { EditorSection, QuestionEditor } from "../../ui/editor";

const QnaSettings: EditorSection = ({ draft, setDraft }) => (
  <fieldset className="qna-settings-editor">
    <label>
      <span>
        <b>Questions per participant</b>
        <small>
          Participants may submit up to this many questions. Default is 3.
        </small>
      </span>
      <NumberInput
        aria-label="Questions per participant"
        required
        min={1}
        max={10}
        step={1}
        value={draft.maxSubmissions ?? 3}
        onValue={(value) =>
          setDraft({
            ...draft,
            maxSubmissions: Math.max(1, Math.min(10, Math.round(value))),
          })
        }
      />
    </label>
    <label>
      <span>
        <b>Vote weight per question</b>
        <small>
          Each participant can assign this many votes to one question. Default
          is 1.
        </small>
      </span>
      <NumberInput
        aria-label="Vote weight per question"
        required
        min={1}
        max={3}
        step={1}
        value={draft.upvoteLimit ?? 1}
        onValue={(value) =>
          setDraft({
            ...draft,
            upvoteLimit: Math.max(1, Math.min(3, Math.round(value))),
          })
        }
      />
    </label>
  </fieldset>
);

export const editor: QuestionEditor = {
  settings: [QnaSettings],
  isValid: ({ maxSubmissions = 3, upvoteLimit = 1 }) =>
    Number.isInteger(maxSubmissions) &&
    maxSubmissions >= 1 &&
    maxSubmissions <= 10 &&
    Number.isInteger(upvoteLimit) &&
    upvoteLimit >= 1 &&
    upvoteLimit <= 3,
};
