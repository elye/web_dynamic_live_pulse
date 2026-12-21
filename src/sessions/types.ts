import type { Kind, Question } from "../questions/index.ts";

export type Session = {
  id: string;
  title: string;
  theme: string;
  /** Show the join QR code in the corner of every live slide (default on). */
  showQr?: boolean;
  /** Present slides with a dark palette. */
  dark?: boolean;
  /** Generate name-like participant labels instead of asking for names. */
  nameless?: boolean;
  questions: Question[];
  updated: number;
  hostedRooms?: { code: string; token: string }[];
};
export type Room = {
  code: string;
  title: string;
  /** Participants receive generated names and the welcome lobby shows only a count. */
  nameless: boolean;
  active: number;
  /** Participant-specific required questions waiting to be answered before the live slide. */
  requiredQuestionIds?: string[];
  started: boolean;
  accepting: boolean;
  revealed: boolean;
  /** The host has hidden the live responses of an on-the-fly question. */
  hidden?: boolean;
  /** The host is showing the top-10 ranking. */
  ranking: boolean;
  /** The host is holding the room just before revealing the final podium. */
  suspense: boolean;
  /** The host is showing the final podium. */
  podium: boolean;
  ended: boolean;
  cohostConnected?: boolean;
  participants: number;
  participantNames: string[];
  questions: Question[];
  competitive: boolean;
  /** At least one question has a correct answer, so players earn points. */
  scored: boolean;
  /** Set when players write the questions themselves. */
  crowd: {
    kind: Kind;
    /** The host has opened question writing. */
    authoring: boolean;
    /** Questions submitted so far (or in play, once started). */
    submitted: number;
    /** Names of players who have not submitted yet. */
    waiting: string[];
  } | null;
  leaderboard: { name: string; score: number; generated: boolean }[];
  /** The asking player's own place (participants only), even beyond the top 10. */
  me?: {
    rank: number;
    total: number;
    name: string;
    score: number;
    generated: boolean;
  } | null;
};
