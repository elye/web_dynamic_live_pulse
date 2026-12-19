import { Clock, Eye, EyeOff } from "lucide-react";
import { hasRevealMode, type RevealMode } from "../../../model";
import { traitsOf } from "../../../questions";
import type { EditorSectionProps } from "../editorTypes";

export function RevealModeEditor({ draft, setDraft }: EditorSectionProps) {
  if (!hasRevealMode(draft.type)) return null;
  function setMode(revealMode: RevealMode) {
    setDraft({
      ...draft,
      revealMode,
      ...(traitsOf(draft.type).scored && revealMode !== "afterSession"
        ? { sticky: undefined }
        : {}),
    });
  }
  return (
    <fieldset className="reveal-mode-editor">
      <legend>When should responses show?</legend>
      <label>
        <input
          type="radio"
          name="reveal-mode"
          checked={draft.revealMode === "onDone"}
          onChange={() => setMode("onDone")}
        />
        <span>
          <b>
            <Clock className="reveal-icon-hide-then-show" size={14} /> Hide then
            Show
          </b>
          <small>
            Show only how many people responded, then reveal the answers when
            you click Reveal results.
          </small>
        </span>
      </label>
      <label>
        <input
          type="radio"
          name="reveal-mode"
          checked={draft.revealMode === "live"}
          onChange={() => setMode("live")}
        />
        <span>
          <b>
            <Eye size={14} /> Show on the fly
          </b>
          <small>Responses appear live as people answer.</small>
        </span>
      </label>
      <label>
        <input
          type="radio"
          name="reveal-mode"
          checked={draft.revealMode === "afterSession"}
          onChange={() => setMode("afterSession")}
        />
        <span>
          <b>
            <EyeOff className="reveal-icon-dont-show" size={14} /> Don't show
          </b>
          <small>
            Keep responses private throughout the session. After it ends, only
            the presenter can review them. Correct answers are never shown to
            participants.
          </small>
        </span>
      </label>
    </fieldset>
  );
}
