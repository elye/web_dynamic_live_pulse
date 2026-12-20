import {
  blankDraft,
  isOptionListValid,
  type QuestionAuthor,
} from "../../ui/author";
import {
  MultipleToggle,
  authorOptionsFields,
} from "../../../features/crowd/authorFields";

const Options = authorOptionsFields({
  legend: "Answer options",
  hasCorrect: true,
  multipleCorrect: true,
});
const optionsValid = isOptionListValid("multi-choice-quiz");

export const author: QuestionAuthor = {
  blank: () => blankDraft("multi-choice-quiz", ["", ""]),
  titleLabel: "Your question",
  Fields: (props) => (
    <>
      <MultipleToggle {...props} />
      <Options {...props} />
    </>
  ),
  isValid: (draft) =>
    optionsValid(draft) &&
    !(draft.multiple === true && !(draft.corrects ?? []).length),
};
