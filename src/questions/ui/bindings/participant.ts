import type { Question } from "../../registry.ts";
import type { AnswerValue } from "../input.ts";

/** The form's touched value, not its resolved/submitted answer or room snapshot. */
export type ParticipantInputBinding = {
  question: Question;
  answer: AnswerValue;
  onAnswer: (answer: AnswerValue) => void;
};

export type QuestionInputProps = {
  /** Optional while existing type inputs migrate from their feature context. */
  bindings?: ParticipantInputBinding;
};
