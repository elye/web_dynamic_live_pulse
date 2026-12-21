import type { Dispatch, SetStateAction } from "react";
import type { Room } from "../../model.ts";
import type {
  Answer,
  AuthoredQuestion,
  Credentials,
  Reply,
  Role,
} from "./contracts.ts";
import type { LiveSocket } from "./subscriptions.ts";

type Setter<Value> = Dispatch<SetStateAction<Value>>;
type RecoveryState = {
  setRoom: Setter<Room | null>;
  setConnected: Setter<boolean>;
  setError: Setter<string>;
  setSubmitted: Setter<string[]>;
  setAnswers: Setter<Record<string, Answer>>;
  setAuthored: Setter<AuthoredQuestion | undefined>;
  setReset: Setter<{ questionId: string; count: number }>;
  notifyRestored: (room: Room) => void;
};
type RecoveryServices = {
  socket: LiveSocket;
  request: (event: string, payload: object) => Promise<Reply>;
  readStored: <Value>(key: string, fallback: Value) => Value;
  store: (key: string, value: unknown) => void;
  search: () => string;
};

export function credentialKey(role: Role, code: string) {
  return role === "host"
    ? "pulse:host"
    : role === "cohost"
      ? `pulse:cohost:${code}`
      : `pulse:participant:${code}`;
}

/** Own exactly the listeners previously owned by useLive's effect. */
export function subscribeLive(
  { socket, request, readStored, store, search }: RecoveryServices,
  role: Role,
  code: string,
  {
    setRoom,
    setConnected,
    setError,
    setSubmitted,
    setAnswers,
    setAuthored,
    setReset,
    notifyRestored,
  }: RecoveryState,
) {
  const key = credentialKey(role, code);
  const restore = async () => {
    setConnected(true);
    const invite = new URLSearchParams(search());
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
}
