import { Download, Trash2 } from "lucide-react";
import { Modal } from "../../../components/Modal";
import { exportSession } from "../../../model";
import { useHost } from "../HostContext";

export function DeleteSessionModal() {
  const {
    deletingSession,
    setDeletingSession,
    deleteError,
    busy,
    deleteSession,
  } = useHost();
  if (!deletingSession?.length) return null;
  const single = deletingSession.length === 1;
  return (
    <Modal
      title={single ? "Delete entire session?" : "Delete selected sessions?"}
      onClose={() => {
        if (!busy) setDeletingSession(null);
      }}
    >
      <p className="muted delete-session-warning">
        {single
          ? `Delete "${deletingSession[0].title}" and all its questions?`
          : `Delete ${deletingSession.length} selected sessions and all their questions?`}{" "}
        Any linked live rooms and responses will also be deleted, and connected
        participants will be removed. This cannot be undone.
      </p>
      {deleteError && (
        <p className="error-banner" role="alert">
          {deleteError}
        </p>
      )}
      <div className="modal-actions session-delete-actions">
        {single && (
          <button
            className="button secondary"
            onClick={() => exportSession(deletingSession[0])}
          >
            <Download size={16} />
            Export JSON
          </button>
        )}
        <button
          className="button secondary"
          disabled={busy}
          onClick={() => setDeletingSession(null)}
        >
          Cancel
        </button>
        <button
          className="button danger"
          disabled={busy}
          onClick={() => void deleteSession()}
        >
          <Trash2 size={16} />
          {busy ? "Deleting..." : single ? "Delete session" : "Delete sessions"}
        </button>
      </div>
    </Modal>
  );
}
