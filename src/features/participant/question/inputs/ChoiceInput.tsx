import type { QuestionInputProps } from "../../../../questions/ui/bindings/participant";
import { ChoiceOptions } from "../../../../questions/ui/components/ChoiceOptions";
import { useInputBinding } from "../useInputBinding";

type Props = QuestionInputProps & { twoColumns?: boolean };

/** Compatibility bridge for type inputs that have not yet received bindings. */
export function ChoiceInput({ bindings, twoColumns = true }: Props) {
  return bindings ? (
    <ChoiceOptions bindings={bindings} twoColumns={twoColumns} />
  ) : (
    <ContextChoiceInput twoColumns={twoColumns} />
  );
}

function ContextChoiceInput({ twoColumns }: { twoColumns: boolean }) {
  const bindings = useInputBinding();
  return bindings ? (
    <ChoiceOptions bindings={bindings} twoColumns={twoColumns} />
  ) : null;
}
