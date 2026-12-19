import { Pin } from "lucide-react";
import { canCompete, labels } from "../../../model";
import { inputOf } from "../../../questions/ui/inputRegistry";
import { useParticipant } from "../ParticipantContext";

/** `finale` keeps the room banner and progress but drops the question itself (podium and suspense slides). */
export function QuestionHeader({ finale = false }: { finale?: boolean }) {
  const { live, room, question, isRequiredBackfill } = useParticipant();
  if (!room || !question) return null;
  const { Header } = inputOf(question.type);
  return (
    <>
      <div className="participant-room">
        <span>{room.title}</span>
        <span>
          {room.code.slice(0, 3)} {room.code.slice(3)}
        </span>
      </div>
      <div className="participant-progress">
        {room.questions.map((item, index) => (
          <span
            key={item.id}
            className={index <= room.active ? "complete" : ""}
          />
        ))}
      </div>
      {finale ? null : (
        <>
          <span className="eyebrow">
            {question.required && (
              <span
                className={`participant-required-status ${isRequiredBackfill ? "previous" : "current"}`}
                role="status"
                aria-label={`Required question, ${isRequiredBackfill ? "presented earlier" : "current"}`}
              >
                <Pin size={12} />
                <strong>Required</strong>
                <span>{isRequiredBackfill ? "Presented" : "Current"}</span>
              </span>
            )}
            QUESTION {room.active + 1} OF {room.questions.length} ·{" "}
            {labels[question.type]}
          </span>
          {question.author && (
            <span className="participant-author">
              A question from{" "}
              <strong className="author-name">{question.author}</strong>
            </span>
          )}
          <h1>{question.title}</h1>
          {Header && <Header />}
          {question.author &&
            question.author === live.credentials()?.name &&
            canCompete(question.type) && (
              <p className="author-note">
                You wrote this one, so it won’t score for you.
              </p>
            )}
        </>
      )}
    </>
  );
}
