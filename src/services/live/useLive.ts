import { useEffect, useEffectEvent, useState } from "react";
import { readStored, store } from "../../model.ts";
import type { Room } from "../../model.ts";
import type {
  Answer,
  AuthoredQuestion,
  Credentials,
  Role,
} from "./contracts.ts";
import { credentialKey, subscribeLive } from "./recovery.ts";
import { request, socket } from "./socket.ts";

export function useLive(
  role: Role,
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
  const key = credentialKey(role, code);
  const notifyRestored = useEffectEvent((restoredRoom: Room) =>
    onRestored?.(restoredRoom),
  );
  useEffect(() => {
    return subscribeLive(
      {
        socket,
        request,
        readStored,
        store,
        search: () => window.location.search,
      },
      role,
      code,
      {
        setRoom,
        setConnected,
        setError,
        setSubmitted,
        setAnswers,
        setAuthored,
        setReset,
        notifyRestored,
      },
    );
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
