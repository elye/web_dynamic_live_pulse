import { NumberInput } from "../../../components/NumberInput";
import type { EditorSection, QuestionEditor } from "../../ui/editor";

const QnaSettings: EditorSection = ({ draft, setDraft }) => {
  const upvoteMode = draft.upvoteMode ?? "perQuestion";
  return (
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
          <b>Show participant names</b>
          <small>
            Display each participant’s name on their questions for everyone.
          </small>
        </span>
        <input
          type="checkbox"
          checked={draft.showSubmitterNames === true}
          onChange={(event) =>
            setDraft({ ...draft, showSubmitterNames: event.target.checked })
          }
        />
      </label>
      <fieldset className="qna-voting-settings">
        <legend>Voting</legend>
        <div
          className="qna-vote-mode"
          role="radiogroup"
          aria-label="Voting limit"
        >
          <label>
            <input
              type="radio"
              name="qna-upvote-mode"
              value="perQuestion"
              checked={upvoteMode === "perQuestion"}
              onChange={() => setDraft({ ...draft, upvoteMode: "perQuestion" })}
            />
            <span>
              <b>Vote per question</b>
              <small>Set the maximum votes for each submitted question.</small>
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="qna-upvote-mode"
              value="total"
              checked={upvoteMode === "total"}
              onChange={() => setDraft({ ...draft, upvoteMode: "total" })}
            />
            <span>
              <b>Limit votes across all questions</b>
              <small>
                Distribute a shared vote allowance across submissions.
              </small>
            </span>
          </label>
        </div>
        {upvoteMode === "perQuestion" ? (
          <label>
            <span>
              <b>Vote weight per question</b>
              <small>
                Each participant can assign this many votes to one question.
                Default is 1.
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
        ) : (
          <label>
            <span>
              <b>Total votes per participant</b>
              <small>Votes may be stacked on one question. Default is 3.</small>
            </span>
            <NumberInput
              aria-label="Total votes per participant"
              required
              min={1}
              max={5}
              step={1}
              value={draft.totalUpvoteLimit ?? 3}
              onValue={(value) =>
                setDraft({
                  ...draft,
                  totalUpvoteLimit: Math.max(1, Math.min(5, Math.round(value))),
                })
              }
            />
          </label>
        )}
      </fieldset>
    </fieldset>
  );
};

export const editor: QuestionEditor = {
  settings: [QnaSettings],
  isValid: ({
    maxSubmissions = 3,
    upvoteMode = "perQuestion",
    upvoteLimit = 1,
    totalUpvoteLimit = 3,
  }) =>
    Number.isInteger(maxSubmissions) &&
    maxSubmissions >= 1 &&
    maxSubmissions <= 10 &&
    ["perQuestion", "total"].includes(upvoteMode) &&
    Number.isInteger(upvoteLimit) &&
    upvoteLimit >= 1 &&
    upvoteLimit <= 3 &&
    Number.isInteger(totalUpvoteLimit) &&
    totalUpvoteLimit >= 1 &&
    totalUpvoteLimit <= 5,
};
