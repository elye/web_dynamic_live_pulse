import { useCallback, useRef, useState } from "react";
import { Prompt } from "./Prompt";
import type { PromptOptions } from "./promptTypes";

export function usePrompt() {
  const [options, setOptions] = useState<PromptOptions | null>(null);
  const resolveAnswer = useRef<((answer: boolean) => void) | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const ask = useCallback(
    (request: PromptOptions) =>
      new Promise<boolean>((resolve) => {
        previousFocus.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        resolveAnswer.current = resolve;
        setOptions(request);
      }),
    [],
  );

  const answer = useCallback((accepted: boolean) => {
    const resolve = resolveAnswer.current;
    resolveAnswer.current = null;
    setOptions(null);
    resolve?.(accepted);
    requestAnimationFrame(() => previousFocus.current?.focus());
  }, []);

  const prompt = options ? (
    <Prompt options={options} onAnswer={answer} />
  ) : null;
  return { ask, prompt };
}
