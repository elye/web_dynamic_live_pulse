import { Clock, Eye, EyeOff, FileText, Pin, Users, Zap } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { JoinQr } from "../../components/JoinQr";
import { icons } from "../../constants/kinds";
import { useFitLines } from "../../hooks/useFitLines";
import { hasRevealMode, labels, type Question } from "../../model";
import { traitsOf } from "../../questions";
import { metaOf } from "../../questions/ui/metaRegistry";
import { ResultsVisual } from "../results/ResultsVisual";

export function QuestionStage({
  question,
  preview = false,
  theme = "mint",
  code,
  nameless = false,
  index = 0,
  total = 4,
  reveal = false,
  hidden = false,
  totalPlayers = 0,
  showQr = false,
  accepting = true,
  presenterStatus,
}: {
  question: Question;
  preview?: boolean;
  theme?: string;
  code?: string;
  nameless?: boolean;
  index?: number;
  total?: number;
  reveal?: boolean;
  /** The host hid this on-the-fly question's responses. */
  hidden?: boolean;
  /** Number of players who have joined the room, including those who have not responded. */
  totalPlayers?: number;
  showQr?: boolean;
  /** Whether the room is taking responses; a pause is shown on the slide. */
  accepting?: boolean;
  presenterStatus?: ReactNode;
}) {
  const Icon = icons[question.type];
  const title = useRef<HTMLHeadingElement>(null);
  // Full screen titles start big but never wrap past two lines.
  useFitLines(title, ".slide-only", 2, 28, 56, question.title);
  const { eyebrow, subtitle } = metaOf(question.type);
  const traits = traitsOf(question.type);
  const showStyle = hasRevealMode(question.type)
    ? (question.revealMode ?? traits.defaultRevealMode)
    : undefined;
  const showStyleLabel =
    showStyle === "afterSession"
      ? "No results"
      : showStyle === "onDone"
        ? "Wait for results"
        : showStyle === "live"
          ? "Live results"
          : undefined;
  const hiddenNote =
    question.revealMode === "afterSession"
      ? "Responses stay private during the session and are available to the presenter once it ends."
      : hidden
        ? "The host has hidden the responses for now."
        : "Results stay hidden until the host clicks Reveal results.";
  const responseSummary = `${question.responses || 0} of ${totalPlayers} ${totalPlayers === 1 ? "player" : "players"} responded`;
  return (
    <section
      className={`question-stage theme-${theme} ${code && showQr ? "has-qr" : ""}`}
    >
      {code && showQr && <JoinQr code={code} nameless={nameless} />}
      <div className="stage-top">
        <div className="stage-top-leading">
          <span className="stage-kind">
            <Icon size={15} />
            {labels[question.type]}
          </span>
          {showStyle && showStyleLabel && (
            <span
              className={`stage-show-style ${showStyle}`}
              aria-label={`Show style: ${showStyleLabel}`}
              data-testid="stage-show-style"
            >
              {showStyle === "afterSession" ? (
                <EyeOff size={12} />
              ) : showStyle === "onDone" ? (
                <Clock size={12} />
              ) : (
                <Eye size={12} />
              )}
              {showStyleLabel}
            </span>
          )}
        </div>
        <span className="stage-top-context">
          {preview
            ? "LET’S CHECK IN"
            : code
              ? `JOIN · ${code.slice(0, 3)} ${code.slice(3)}`
              : "LIVE RESULTS"}
        </span>
      </div>
      <div className="stage-title">
        <span className="question-eyebrow">
          {question.author ? (
            <>
              A QUESTION FROM{" "}
              <strong className="author-name">
                {question.author.toLocaleUpperCase()}
              </strong>
            </>
          ) : (
            (eyebrow ?? "A LITTLE CHECK-IN, A BIG CONNECTION")
          )}
        </span>
        {code && question.required && (
          <span
            className="stage-required-badge"
            role="note"
            aria-label="Required. Participants who have not answered must answer before continuing."
            title="Participants who have not answered must answer before continuing."
          >
            <Pin size={18} />
            Required
          </span>
        )}
        <h2 ref={title}>{question.title}</h2>
        {subtitle?.(question)}
      </div>
      {!preview &&
      code &&
      hasRevealMode(question.type) &&
      (question.revealMode !== "live" || hidden) &&
      !reveal ? (
        traits.optionsVisibleWhenHidden || traits.frameVisibleWhenHidden ? (
          <>
            <ResultsVisual question={question} fit concealed />
            <p className="response-hidden-note">
              <strong>{responseSummary}</strong>. {hiddenNote}
            </p>
          </>
        ) : (
          <div className="response-hidden">
            <strong className="response-summary">{responseSummary}</strong>
            <p>{hiddenNote}</p>
          </div>
        )
      ) : (
        <ResultsVisual
          question={question}
          preview={preview}
          reveal={reveal}
          fit
        />
      )}
      <div className="stage-bottom">
        <span className="stage-footer-leading">
          <span className="stage-brand">
            <Zap size={16} fill="currentColor" /> pulse.
          </span>
          {presenterStatus}
        </span>
        {!traits.collectsAnswers ? (
          <span className="sample-label">
            <FileText size={12} /> No responses needed
          </span>
        ) : preview ? (
          <span className="sample-label">
            <Eye size={12} /> Sample responses
          </span>
        ) : (
          <span className="stage-response-count">
            <Users size={16} />
            <strong>{question.responses || 0} responses</strong>
            {code && (
              <>
                <span className="faded">·</span> {totalPlayers} joined
                {!accepting && (
                  <>
                    <span className="faded">·</span> Responses paused
                  </>
                )}
              </>
            )}
          </span>
        )}
        <span>
          {String(index + 1).padStart(2, "0")}{" "}
          <span className="faded">/ {String(total).padStart(2, "0")}</span>
        </span>
      </div>
    </section>
  );
}
