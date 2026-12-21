import type { ReactNode } from "react";
import { Input } from "../../../components/ui/Controls";

/** Shared row presentation; option limits, correctness and removal stay with the caller. */
export function OptionRow({
  value,
  onValue,
  label,
  maxLength,
  placeholder,
  prefix,
  suffix,
  appearance = "standard",
}: {
  value: string;
  onValue: (value: string) => void;
  label: string;
  maxLength: number;
  placeholder?: string;
  prefix: ReactNode;
  suffix?: ReactNode;
  appearance?: "standard" | "legacy";
}) {
  return (
    <div className="option-editor">
      {prefix}
      <Input
        appearance={appearance}
        aria-label={label}
        required
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onValue(event.target.value)}
      />
      {suffix}
    </div>
  );
}
