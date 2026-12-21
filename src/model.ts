/** Compatibility facade; new code can import the focused session/storage modules. */
import {
  definitionOf,
  kinds,
  type Kind,
  type RevealMode,
} from "./questions/index.ts";

export type { Session, Room } from "./sessions/types.ts";
export { createId } from "./sessions/identity.ts";
export { newQuestion, newSession } from "./sessions/templates.ts";
export { importSession, serializeSession } from "./sessions/backup.ts";
export { readStored, store } from "./services/storage/local.ts";
export { exportSession, exportResults } from "./services/storage/download.ts";

export {
  canBeRequired,
  canCompete,
  defaultRevealMode,
  defaultVoteColors,
  hasRevealMode,
  isVoteColorsValid,
  manyOptionLabels,
  manyOptionLength,
  manyOptionsGrid,
  manyOptionsMax,
  manyOptionsMaxColumns,
  manyOptionsMaxRows,
  othersLabel,
  twoTruthsTitle,
  voteColor,
  voteColorsMax,
} from "./questions/index.ts";
export type {
  Kind,
  PollDisplay,
  Question,
  RevealMode,
  VoteColor,
} from "./questions/index.ts";

export const revealModes: RevealMode[] = ["live", "onDone", "afterSession"];

export const labels = Object.fromEntries(
  kinds.map((kind) => [kind, definitionOf(kind).label]),
) as Record<Kind, string>;
