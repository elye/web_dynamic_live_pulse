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
      <select
        aria-label="Questions per participant"
        value={draft.maxSubmissions ?? 3}
        onChange={(event) =>
          setDraft({ ...draft, maxSubmissions: Number(event.target.value) })
        }
      >
        {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
    </label>
    <label>
      <span>
        <b>Vote weight per question</b>
        <small>
          Each participant can assign this many votes to one question. Default
          is 1.
        </small>
      </span>
      <select
        aria-label="Vote weight per question"
        value={draft.upvoteLimit ?? 1}
        onChange={(event) =>
          setDraft({ ...draft, upvoteLimit: Number(event.target.value) })
        }
      >
        {[1, 2, 3].map((value) => (
          <option key={value} value={value}>
            {value}
          </option>
        ))}
      </select>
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
