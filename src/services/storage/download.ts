import { serializeSession } from "../../sessions/backup.ts";
import { serializeResults } from "../../sessions/results.ts";
import type { Session, Room } from "../../sessions/types.ts";

export function exportSession(session: Session) {
  const url = URL.createObjectURL(
    new Blob([serializeSession(session)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${
    session.title
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "session"
  }.pulse.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportResults(room: Room) {
  const csv = serializeResults(room);
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8;" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `pulse-${room.code}-results.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
