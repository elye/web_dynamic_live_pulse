import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import type { PromptOptions } from "./promptTypes";

export function Prompt({
  options,
  onAnswer,
}: {
  options: PromptOptions;
  onAnswer: (answer: boolean) => void;
}) {
  const id = useId();
  const noButton = useRef<HTMLButtonElement>(null);
  const yesButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    noButton.current?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onAnswer(false);
    } else if (
      event.key === "Tab" &&
      event.shiftKey &&
      document.activeElement === noButton.current
    ) {
      event.preventDefault();
      yesButton.current?.focus();
    } else if (
      event.key === "Tab" &&
      !event.shiftKey &&
      document.activeElement === yesButton.current
    ) {
      event.preventDefault();
      noButton.current?.focus();
    }
  }

  return (
    <div className="prompt-overlay">
      <section
        className="prompt-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-message`}
        onKeyDown={handleKeyDown}
      >
        <h2 id={`${id}-title`}>{options.title}</h2>
        <p id={`${id}-message`}>{options.message}</p>
        <div className="prompt-actions">
          <button
            ref={noButton}
            className="button secondary"
            type="button"
            onClick={() => onAnswer(false)}
          >
            {options.noLabel ?? "No"}
          </button>
          <button
            ref={yesButton}
            className="button primary"
            type="button"
            onClick={() => onAnswer(true)}
          >
            {options.yesLabel ?? "Yes"}
          </button>
        </div>
      </section>
    </div>
  );
}
