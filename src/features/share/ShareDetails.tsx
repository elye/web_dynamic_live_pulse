import { Check, Copy, ExternalLink, Link, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "../../components/IconButton";
import { request } from "../../live";
import { readStored, store } from "../../model";
import { useJoinUrl } from "../../hooks/useJoinUrl";

export function ShareDetails({
  code,
  nameless = false,
  inline = false,
  credentials,
  canInviteCohost = false,
  cohostConnected = false,
}: {
  code: string;
  nameless?: boolean;
  inline?: boolean;
  credentials?: { code: string; token: string } | null;
  canInviteCohost?: boolean;
  cohostConnected?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [cohostKey, setCohostKey] = useState(() =>
    credentials
      ? readStored<string | null>(`pulse:cohost-invite:${code}`, null) || ""
      : "",
  );
  const [cohostError, setCohostError] = useState("");
  const [cohostBusy, setCohostBusy] = useState(false);
  const [cohostCopied, setCohostCopied] = useState(false);
  const [toastVersion, setToastVersion] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  const linkInput = useRef<HTMLInputElement>(null);
  const cohostInput = useRef<HTMLInputElement>(null);
  const url = useJoinUrl(code, nameless);
  const cohostUrl = cohostKey
    ? `${url}&cohost=${encodeURIComponent(cohostKey)}`
    : "";
  const participantPath = `/join?code=${code}${nameless ? "&nameless=1" : ""}`;
  async function copy() {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
      linkInput.current?.focus();
      linkInput.current?.select();
      setCopyError("Copy the link from the field below.");
    }
  }
  async function generateCohostLink() {
    if (!credentials) return;
    setCohostBusy(true);
    setCohostError("");
    setCohostCopied(false);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    try {
      const reply = await request("room:cohost-link", credentials);
      if (!reply.key)
        throw new Error("The server did not return a co-host key.");
      setCohostKey(reply.key);
      store(`pulse:cohost-invite:${code}`, reply.key);
      await copyCohostLink(`${url}&cohost=${encodeURIComponent(reply.key)}`);
    } catch (failure) {
      setCohostError((failure as Error).message);
    } finally {
      setCohostBusy(false);
    }
  }
  async function copyCohostLink(link = cohostUrl) {
    setCohostCopied(false);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    try {
      await navigator.clipboard.writeText(link);
      setCohostError("");
      setToastVersion((version) => version + 1);
      setCohostCopied(true);
      toastTimer.current = setTimeout(() => setCohostCopied(false), 3500);
    } catch {
      cohostInput.current?.focus();
      cohostInput.current?.select();
      setCohostError("Copy the link from the field below.");
    }
  }
  return (
    <div className={`share-content ${inline ? "lobby-share" : ""}`}>
      {!inline && <p className="muted">Your session is ready for company.</p>}
      <div className="qr-frame">
        <QRCodeSVG
          value={url}
          size={inline ? 208 : 180}
          marginSize={4}
          title="Join session QR code"
          fgColor="#183d35"
          level="M"
        />
      </div>
      <span className="eyebrow">ROOM CODE</span>
      <strong className="share-code">
        {code.slice(0, 3)} {code.slice(3)}
      </strong>
      <label className="share-link">
        <Link size={17} />
        <input
          ref={linkInput}
          aria-label="Participant link"
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
        <IconButton
          icon={copied ? Check : Copy}
          label="Copy participant link"
          onClick={copy}
        />
      </label>
      <p className="copy-feedback" role="status">
        {copyError || (copied ? "Link copied" : "")}
      </p>
      <p className="muted small">
        On a local server, participants need the same Wi-Fi.
      </p>
      <a
        className={inline ? "lobby-open-link" : "button primary full"}
        href={participantPath}
        target="_blank"
        rel="noreferrer"
      >
        Open participant view
        <ExternalLink size={16} />
      </a>
      {cohostCopied && (
        <div
          key={toastVersion}
          className="toast cohost-copy-toast"
          role="status"
        >
          <Check size={17} />
          Co-host link copied
        </div>
      )}
      {canInviteCohost && !inline && (
        <section className="cohost-invite" aria-label="Co-host invitation">
          <h3>
            <Users size={16} /> Invite a co-host
          </h3>
          <p>
            A co-host gets presenter controls alongside you. Only one co-host
            can be connected at a time.
          </p>
          {cohostUrl && (
            <label className="share-link">
              <Link size={17} />
              <input
                ref={cohostInput}
                aria-label="Co-host link"
                value={cohostUrl}
                readOnly
                onFocus={(event) => event.target.select()}
              />
              <IconButton
                icon={Copy}
                label="Copy co-host link"
                onClick={() => void copyCohostLink()}
              />
            </label>
          )}
          <button
            className="button secondary full"
            onClick={() => void generateCohostLink()}
            disabled={cohostBusy || cohostConnected || !credentials}
          >
            {cohostBusy
              ? "Generating link..."
              : cohostKey
                ? "Generate a new co-host link"
                : "Generate co-host link"}
          </button>
          <p className="copy-feedback" role="status">
            {cohostConnected
              ? "A co-host is connected."
              : cohostError ||
                "The link grants presenter controls; share it privately."}
          </p>
        </section>
      )}
    </div>
  );
}
