import { useId } from "react";
import { Field } from "../../../components/ui/Field";
import { Textarea } from "../../../components/ui/Controls";
import { definitionOf } from "../../../questions";
import type { EditorSectionProps } from "../../../questions/ui/editor";

/** The question title, or its fixed wording for types that always ask the same thing. */
export function TitleFields({
  draft,
  setDraft,
  label = "Your question",
}: EditorSectionProps & { label?: string }) {
  const id = useId();
  const fixedTitle = definitionOf(draft.type).fixedTitle;
  return fixedTitle ? (
    <div className="fixed-question">
      <span>Question</span>
      <p>{fixedTitle}</p>
    </div>
  ) : (
    <Field label={label} htmlFor={id}>
      <Textarea
        id={id}
        autoFocus
        required
        maxLength={200}
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        rows={3}
      />
    </Field>
  );
}
