import { Modal } from "../../components/Modal";
import { ShareDetails } from "./ShareDetails";

export function ShareModal({
  code,
  nameless = false,
  credentials,
  canInviteCohost = false,
  cohostConnected = false,
  onClose,
}: {
  code: string;
  nameless?: boolean;
  credentials?: { code: string; token: string } | null;
  canInviteCohost?: boolean;
  cohostConnected?: boolean;
  onClose: () => void;
}) {
  return (
    <Modal title="Bring everyone together" onClose={onClose}>
      <ShareDetails
        code={code}
        nameless={nameless}
        credentials={credentials}
        canInviteCohost={canInviteCohost}
        cohostConnected={cohostConnected}
      />
    </Modal>
  );
}
