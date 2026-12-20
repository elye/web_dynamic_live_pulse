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
  const remainingQuestions = Math.max(0, maxSubmissions - submissionCount);
  const remainingLabel =
    remainingQuestions === 0
      ? "No questions remaining"
      : `${remainingQuestions} question${remainingQuestions === 1 ? "" : "s"} remaining`;
  return (
    <div className="qna-session">
      <div className="qna-submission-count" role="status">
        <strong>{remainingLabel}</strong>
        <span>
          {submissionCount} of {maxSubmissions} submitted. You can vote without
          submitting.
        </span>
      </div>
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
        </form>
      ) : isFullySubmitted ? (
        <div className="qna-submitted-note">
          <CheckCheck size={20} />
          You’ve reached your question limit.
        </div>
      ) : (
        <div className="qna-submitted-note">
          <Pause size={20} />
          Your host has paused new questions.
        </div>
      )}
      <ResultsVisual
        question={question}
        onUpvote={(entrantId, value) => void upvote(entrantId, value)}
      />
    </div>
  );
}
