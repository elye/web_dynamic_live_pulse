import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from "react";

type Appearance = { appearance?: "standard" | "legacy" };

export function Input({
  className = "",
  appearance = "standard",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & Appearance) {
  return (
    <input
      {...props}
      className={`${appearance === "standard" ? "ui-control" : ""} ${className}`.trim()}
    />
  );
}

export function Textarea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`ui-control ${className}`} />;
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`ui-control ${className}`} />;
}

export function Toggle({
  label,
  description,
  className = "",
  id,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  label: ReactNode;
  description?: ReactNode;
}) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;
  return (
    <label className={`ui-toggle ${className}`} htmlFor={inputId}>
      <input
        {...props}
        id={inputId}
        type="checkbox"
        aria-describedby={
          [props["aria-describedby"], descriptionId]
            .filter(Boolean)
            .join(" ") || undefined
        }
      />
      <span>
        <b>{label}</b>
        {description && <small id={descriptionId}>{description}</small>}
      </span>
    </label>
  );
}
