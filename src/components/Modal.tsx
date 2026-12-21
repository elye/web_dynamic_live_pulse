import { X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { IconButton } from "./IconButton";

export function Modal({
  title,
  children,
  onClose,
  wide = false,
  appearance = "legacy",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  appearance?: "standard" | "legacy";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Close before React removes the node so the browser can restore focus.
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""} ${appearance === "standard" ? "ui-dialog ui-surface" : ""}`}
      onCancel={onClose}
      aria-label={title}
    >
      <div className="modal-heading">
        <h2>{title}</h2>
        <IconButton
          icon={X}
          label="Close dialog"
          onClick={onClose}
          appearance={appearance}
        />
      </div>
      {children}
    </dialog>
  );
}
