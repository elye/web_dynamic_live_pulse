import { LoaderCircle, Send } from "lucide-react";
import { useParticipant } from "../../ParticipantContext";
import { Button } from "../../../../components/ui/Button";

export function SubmitButton() {
  const { busy, connected, ready, question, room } = useParticipant();
  if (!room || !question) return null;
  return (
    <Button
      type="submit"
      variant="primary"
      className="full"
      aria-label="Send response"
      aria-busy={busy}
      disabled={busy || !connected || !ready}
    >
      {busy ? (
        <LoaderCircle className="spin" size={18} />
      ) : (
        <>
          <Send size={17} />
          Send response
        </>
      )}
    </Button>
  );
}
