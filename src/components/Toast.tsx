import { Check } from "lucide-react";
import { createPortal } from "react-dom";
import type { ToastMessage } from "../hooks/useToast";

export function Toast({
  message,
  portal = false,
}: {
  message: ToastMessage | null;
  portal?: boolean;
}) {
  if (!message) return null;
  const content = (
    <div key={message.id} className="toast transient-toast" role="status">
      <Check size={17} aria-hidden="true" />
      {message.text}
    </div>
  );
  return portal ? createPortal(content, document.body) : content;
}
