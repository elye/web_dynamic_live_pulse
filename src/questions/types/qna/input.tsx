import { QnaSession } from "../../../features/participant/question/QnaSession";
import { useParticipant } from "../../../features/participant/ParticipantContext";
import { type QuestionInput } from "../../ui/input";

function QnaScreen() {
  const { question } = useParticipant();
  return (
    <>
      {question?.showSubmitterNames && (
        <p className="qna-name-notice">
          Your name will be visible to everyone on your questions.
        </p>
      )}
      <QnaSession />
    </>
  );
}

export const input: QuestionInput = {
  Screen: QnaScreen,
  clearsAfterSubmit: true,
};
