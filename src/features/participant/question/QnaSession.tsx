import { CheckCheck, LoaderCircle, Pause, Send } from "lucide-react";
import { ResultsVisual } from "../../results/ResultsVisual";
import { useParticipant } from "../ParticipantContext";

export function QnaSession() {
  const {
    busy,
    setAnswer,
    setAnswerQuestion,
    room,
    connected,
    question,
    currentAnswer,
    submissionCount,
    maxSubmissions,
    isFullySubmitted,
    vote,
    upvote,
  } = useParticipant();
  if (!room || !question) return null;
  return (
    <div className="qna-session">
      {!isFullySubmitted && room.accepting ? (
        <form onSubmit={vote} className="answer-form qna-submit-form">
          <label>
            Ask a question (optional)
            <textarea
              rows={3}
              maxLength={280}
              required
              placeholder="What would you like to ask?"
              value={String(currentAnswer)}
              onChange={(event) => {
                setAnswer(event.target.value);
                setAnswerQuestion(question.id);
              }}
            />
            <small className="character-count">
              {String(currentAnswer).length} / 280
            </small>
          </label>
          <button
            className="button primary full"
            disabled={
              busy ||
              !connected ||
              !(typeof currentAnswer === "string" && currentAnswer.trim())
            }
          >
            {busy ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <>
                <Send size={17} />
                Submit question
              </>
            )}
          </button>
          <small className="qna-submission-count">
            {submissionCount} of {maxSubmissions} questions submitted. You can
            vote without submitting.
          </small>
        </form>
      ) : isFullySubmitted ? (
        <div className="qna-submitted-note">
          <CheckCheck size={20} />
          You’ve submitted {submissionCount} questions. You can still vote.
        </div>
      ) : (
        <div className="qna-submitted-note">
          <Pause size={20} />
          Your host has paused new questions. You can still vote.
        </div>
      )}
      <ResultsVisual
        question={question}
        onUpvote={(entrantId, value) => void upvote(entrantId, value)}
      />
    </div>
  );
}
