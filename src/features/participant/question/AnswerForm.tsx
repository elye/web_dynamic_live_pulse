import { inputOf } from "../../../questions/ui/inputRegistry";
import { useParticipant } from "../ParticipantContext";
import { SubmitButton } from "./inputs/SubmitButton";
import { useInputBinding } from "./useInputBinding";

export function AnswerForm() {
  const { room, question, vote } = useParticipant();
  const bindings = useInputBinding();
  if (!room || !question || !bindings) return null;
  const { Input } = inputOf(question.type);
  return (
    <form onSubmit={vote} className="answer-form">
      {Input && <Input bindings={bindings} />}
      <SubmitButton />
    </form>
  );
}
