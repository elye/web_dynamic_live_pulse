import type { Kind, Question, Room } from "../../model.ts";

export type Role = "host" | "cohost" | "audience";
export type Credentials = {
  code: string;
  token: string;
  name?: string;
  generated?: boolean;
  nameChangeUsed?: boolean;
  sessionId?: string;
};

/** What a player sent for one question; the shape depends on the question type. */
export type Answer =
  string | number | number[] | string[] | { x: number; y: number } | null;

/** A player-written question as the player's form holds it. */
export type AuthoredQuestion = {
  title: string;
  options: string[];
  correct: number | null;
  multiple?: boolean;
  corrects?: number[];
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderChoices?: string[];
};

export type ReactionKind = "heart" | "clap" | "smile" | "star" | "tada";
export type ControlAction =
  | "collect"
  | "start"
  | "select"
  | "toggle"
  | "reset"
  | "hide"
  | "show"
  | "reveal"
  | "ranking"
  | "suspense"
  | "podium"
  | "end";
type Authorized = Pick<Credentials, "code" | "token">;
type MemberName = {
  name: string;
  generated: boolean;
  nameChangeUsed: boolean;
};

/** Wire payloads from the 13 listen() handlers in server/index.mjs. */
export type Commands = {
  "room:create": {
    title: string;
    questions: Question[];
    crowdKind?: Kind;
    nameless?: boolean;
    simulation?: { players: number };
  };
  "room:info": { code: string };
  "room:cohost-link": Authorized;
  "room:host": Authorized;
  "room:cohost": { code: string; key: string };
  "room:join": { code: string; name?: string; token?: string };
  "room:rename": Authorized & { name: string };
  "room:author": Authorized & { question: AuthoredQuestion };
  "room:vote": Authorized & { questionId: string; value: Answer };
  "room:upvote": Authorized & {
    questionId: string;
    entrantToken: string;
    value?: number;
  };
  "room:react": Authorized & { kind?: ReactionKind };
  "room:control": Authorized & { action: ControlAction; index?: number };
  "room:delete": { hostedRooms: Authorized[] };
};

/** Success fields are deliberately not widened to a common room snapshot. */
export type SuccessReplies = {
  "room:create": { ok: true; token: string; state: Room };
  "room:info": { ok: true; nameless: boolean };
  "room:cohost-link": { ok: true; key: string };
  "room:host": { ok: true; state: Room };
  "room:cohost": { ok: true; token: string; state: Room };
  "room:join": {
    ok: true;
    token: string;
    state: Room;
    submitted: string[];
    answers: Record<string, Answer>;
    authored?: AuthoredQuestion;
  } & MemberName;
  "room:rename": { ok: true; state: Room } & MemberName;
  "room:author": { ok: true };
  "room:vote": { ok: true };
  "room:upvote": { ok: true; upvoted: boolean };
  "room:react": { ok: true; sent: boolean };
  "room:control": { ok: true; state: Room };
  "room:delete": { ok: true };
};
export type CommandEvent = keyof Commands;
export type FailureReply = { ok: false; error: string };
export type Ack<Event extends CommandEvent> =
  SuccessReplies[Event] | FailureReply;
export type Command = <Event extends CommandEvent>(
  event: Event,
  payload: Commands[Event],
) => Promise<SuccessReplies[Event]>;

export type Notifications = {
  "room:state": (room: Room) => void;
  "room:heart": (payload: { kind?: string }) => void;
  "room:reset": (payload: { questionId: string }) => void;
  "room:deleted": (payload: { code: string }) => void;
  "room:expired": () => void;
};
export type ClientEvents = {
  [Event in CommandEvent]: (
    payload: Commands[Event],
    ack: (reply: Ack<Event>) => void,
  ) => void;
};

/** Legacy facade shape: existing callers may still use dynamic event strings. */
export type Reply = {
  ok: boolean;
  error?: string;
  state?: Room;
  token?: string;
  key?: string;
  name?: string;
  generated?: boolean;
  nameChangeUsed?: boolean;
  nameless?: boolean;
  submitted?: string[];
  answers?: Record<string, Answer>;
  authored?: AuthoredQuestion;
  upvoted?: boolean;
  sent?: boolean;
};
