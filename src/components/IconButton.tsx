import { type LucideIcon } from "lucide-react";

export function IconButton({
  icon: Icon,
  label,
  onClick,
  disabled = false,
  className = "",
  appearance = "legacy",
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  appearance?: "standard" | "legacy";
}) {
  return (
    <button
      type="button"
      className={`icon-button ${appearance === "standard" ? "ui-button ui-button--ghost ui-icon-button" : ""} ${className}`}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <Icon size={18} />
    </button>
  );
}
