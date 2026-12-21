import { Check } from "lucide-react";
import { pickedOptions } from "../choiceInput";
import type { ParticipantInputBinding } from "../bindings/participant";

export function ChoiceOptions({
  bindings,
  twoColumns = true,
}: {
  bindings: ParticipantInputBinding;
  twoColumns?: boolean;
}) {
  const { question, answer: currentAnswer, onAnswer } = bindings;
  const isMultiple = question.multiple === true;
  const selectedOptions = pickedOptions(currentAnswer);
  return (
    <div
      className={`answer-options ui-choice-options ui-surface ${twoColumns && question.options.length >= 4 ? "two-col" : ""}`}
    >
      {isMultiple && (
        <small className="multi-hint">Select all that apply</small>
      )}
      {question.options.map((option, index) => {
        const chosen = isMultiple
          ? selectedOptions.includes(index)
          : currentAnswer === index;
        return (
          <button
            type="button"
            key={index}
            className={`answer-option ${chosen ? "chosen" : ""}`}
            onClick={() => {
              onAnswer(
                isMultiple
                  ? chosen
                    ? selectedOptions.filter((item) => item !== index)
                    : [...selectedOptions, index]
                  : index,
              );
            }}
            aria-pressed={chosen}
          >
            <span className={`option-letter color-${index % 4}`}>
              {String.fromCharCode(65 + index)}
            </span>
            <span>{option}</span>
            <Check
              size={20}
              aria-hidden="true"
              style={{ visibility: chosen ? "visible" : "hidden" }}
            />
          </button>
        );
      })}
    </div>
  );
}
