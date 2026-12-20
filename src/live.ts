import { useEffect, useEffectEvent, useState } from "react";
import { io } from "socket.io-client";
import { readStored, store } from "./model";
import type { Room } from "./model";

const socket = io({ autoConnect: false });
type Credentials = {
  code: string;
  token: string;
  name?: string;
  generated?: boolean;
  nameChangeUsed?: boolean;
  sessionId?: string;
};
type Reply = {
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

export async function request(event: string, payload: object): Promise<Reply> {
  if (!socket.connected)
    throw new Error("Not connected yet. Please try again in a moment.");
  let reply: Reply;
  try {
    reply = await socket.timeout(6000).emitWithAck(event, payload);
  } catch {
    throw new Error("The server did not respond. Please try again.");
  }
  if (!reply.ok) throw new Error(reply.error || "Something went wrong.");
  return reply;
}

/** Subscribe to hearts sent by participants (delivered to the host only). */
export function onHeart(handler: (payload: { kind?: string }) => void) {
  socket.on("room:heart", handler);
  return () => {
    socket.off("room:heart", handler);
  };
}

export function useLive(
  role: "host" | "cohost" | "audience",
  code = "",
  onRestored?: (room: Room) => void,
) {
  const [room, setRoom] = useState<Room | null>(null);
  const [connected, setConnected] = useState(socket.connected);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [authored, setAuthored] = useState<AuthoredQuestion | undefined>();
  const [reset, setReset] = useState({ questionId: "", count: 0 });
  const key =
    role === "host"
      ? "pulse:host"
      : role === "cohost"
        ? `pulse:cohost:${code}`
        : `pulse:participant:${code}`;
  const notifyRestored = useEffectEvent((restoredRoom: Room) =>
    onRestored?.(restoredRoom),
  );
  useEffect(() => {
    const restore = async () => {
      setConnected(true);
      const invite = new URLSearchParams(window.location.search);
      const inviteCode = invite.get("code");
      const inviteKey = invite.get("cohost");
      const saved =
        role === "cohost" && inviteCode === code && inviteKey
          ? { code, token: inviteKey }
          : readStored<Credentials | null>(key, null);
      if (!saved) return;
      try {
        const event =
          role === "host"
            ? "room:host"
            : role === "cohost"
              ? "room:cohost"
              : "room:join";
        const payload =
          role === "cohost" ? { code: saved.code, key: saved.token } : saved;
        const reply = await request(event, payload);
        setRoom(reply.state!);
        setSubmitted(reply.submitted || []);
        setAnswers(reply.answers || {});
        setAuthored(reply.authored);
        if (role === "cohost" && reply.token)
          store(key, { code: saved.code, token: reply.token });
        if (role === "audience" && saved && reply.name)
          store(key, {
            ...saved,
            name: reply.name,
            generated: reply.generated === true,
            nameChangeUsed: reply.nameChangeUsed === true,
          });
        notifyRestored(reply.state!);
      } catch (failure) {
        setError((failure as Error).message);
        setRoom(null);
        store(key, null);
      }
    };
    const disconnected = () => setConnected(false);
    const expired = () => {
      setRoom(null);
      store(key, null);
      setError("This room expired. Start or join a new session.");
    };
    const deleted = ({ code: deletedCode }: { code: string }) => {
      const saved = readStored<Credentials | null>(key, null);
      if (saved?.code !== deletedCode) return;
      setRoom(null);
      setSubmitted([]);
      setAnswers({});
      store(key, null);
      if (role !== "host")
        setError("The host deleted this session. Join another room.");
    };
    const questionReset = ({ questionId }: { questionId: string }) => {
      setSubmitted((items) => items.filter((id) => id !== questionId));
      setAnswers((items) => {
        const { [questionId]: _cleared, ...rest } = items;
        return rest;
      });
      setReset((current) => ({ questionId, count: current.count + 1 }));
    };
    socket.on("connect", restore);
    socket.on("disconnect", disconnected);
    socket.on("connect_error", disconnected);
    socket.on("room:state", setRoom);
    socket.on("room:expired", expired);
    socket.on("room:deleted", deleted);
    socket.on("room:reset", questionReset);
    if (socket.connected) void restore();
    else socket.connect();
    return () => {
      socket.off("connect", restore);
      socket.off("disconnect", disconnected);
      socket.off("connect_error", disconnected);
      socket.off("room:state", setRoom);
      socket.off("room:expired", expired);
      socket.off("room:deleted", deleted);
      socket.off("room:reset", questionReset);
    };
  }, [code, key, role]);
  return {
    room,
    setRoom,
    connected,
    error,
    setError,
    submitted,
    setSubmitted,
    answers,
    setAnswers,
    authored,
    reset,
    credentials: () => readStored<Credentials | null>(key, null),
    saveCredentials: (credentials: Credentials | null) =>
      store(key, credentials),
  };
}
