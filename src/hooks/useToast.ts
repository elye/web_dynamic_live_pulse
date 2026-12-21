import { useEffect, useRef, useState } from "react";

const TOAST_DURATION = 3500;

export type ToastMessage = { id: number; text: string };

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [toast]);

  return {
    toast,
    showToast: (text: string) => setToast({ id: ++nextId.current, text }),
    clearToast: () => setToast(null),
  };
}
