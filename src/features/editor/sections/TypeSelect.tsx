import { useId } from "react";
import { Field } from "../../../components/ui/Field";
import { Select } from "../../../components/ui/Controls";
import { kindGroups } from "../../../constants/kinds";
import { labels, newQuestion, type Kind } from "../../../model";
import { definitionOf } from "../../../questions";
import type { EditorSectionProps } from "../editorTypes";

/** Switching type starts a fresh question of that kind but keeps id (and title). */
export function TypeSelect({ draft, setDraft }: EditorSectionProps) {
  const id = useId();
  return (
    <Field label="Question type" htmlFor={id}>
      <Select
        id={id}
        value={draft.type}
        onChange={(event) => {
          const type = event.target.value as Kind;
          setDraft({
            ...newQuestion(type),
            id: draft.id,
            title: definitionOf(type).fixedTitle ?? draft.title,
          });
        }}
      >
        {kindGroups.map((group) => (
          <optgroup key={group.title} label={group.title}>
            {group.kinds.map((kind) => (
              <option key={kind} value={kind}>
                {labels[kind]}
              </option>
            ))}
          </optgroup>
        ))}
      </Select>
    </Field>
  );
}
