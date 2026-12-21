import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { useJoinUrl } from "../hooks/useJoinUrl";
import { useToast } from "../hooks/useToast";
import { Toast } from "./Toast";

/** Small join QR pinned to the top right of a live slide. */
export function JoinQr({
  code,
  nameless = false,
}: {
  code: string;
  nameless?: boolean;
}) {
  const url = useJoinUrl(code, nameless);
  const [copyError, setCopyError] = useState(false);
  const { toast, showToast, clearToast } = useToast();
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (copyError) {
      linkInput.current?.focus();
      linkInput.current?.select();
    }
  }, [copyError]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyError(false);
      showToast("Link copied");
    } catch {
      clearToast();
      setCopyError(true);
      linkInput.current?.focus();
      linkInput.current?.select();
    }
  }

  return (
    <div
      className="join-qr"
      title={`Join at ${code.slice(0, 3)} ${code.slice(3)}`}
    >
      <QRCodeSVG
        value={url}
        size={96}
        marginSize={1}
        title="Join session QR code"
        fgColor="#183d35"
        level="M"
      />
      <span>Scan to join</span>
      <strong>
        {code.slice(0, 3)} {code.slice(3)}
      </strong>
      <button type="button" onClick={() => void copyLink()}>
        Copy link
      </button>
      <Toast message={toast} portal />
      {copyError && <p role="status">Copy the link below</p>}
      {copyError && (
        <input
          ref={linkInput}
          aria-label="Participant link"
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}
