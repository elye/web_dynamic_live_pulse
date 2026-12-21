import type { ReactNode } from "react";

/** Pass the control's id and aria-describedby explicitly so native labels stay intact. */
export function Field({
  label,
  htmlFor,
  description,
  error,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  description?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="ui-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {description && (
        <p id={`${htmlFor}-description`} className="ui-field-description">
          {description}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="ui-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
