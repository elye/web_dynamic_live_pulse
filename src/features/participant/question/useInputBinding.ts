import type { ParticipantInputBinding } from "../../../questions/ui/bindings/participant";
import { useParticipant } from "../ParticipantContext";

export function useInputBinding(): ParticipantInputBinding | null {
  const { room, question, currentAnswer, setAnswer, setAnswerQuestion } =
    useParticipant();
  if (!room || !question) return null;
  return {
    question,
    answer: currentAnswer,
    onAnswer(answer) {
      setAnswer(answer);
      setAnswerQuestion(question.id);
    },
  };
}
