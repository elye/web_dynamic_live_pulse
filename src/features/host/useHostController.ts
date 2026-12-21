import { useEffect, useRef, useState } from "react";
import { request, useLive } from "../../live";
import {
  newSession,
  readStored,
  store,
  type Kind,
  type Question,
  type Room,
  type Session,
} from "../../model";
import { useFullscreen } from "../../hooks/useFullscreen";
import type { CoverOptions } from "./studio/background";
import { useSessionMusic } from "./useSessionMusic";

export function useHostController(cohostMode = false) {
  const [sessions, setSessions] = useState<Session[]>(() => {
    if (cohostMode) return [];
    const saved = readStored<Session[] | null>("pulse:sessions", null);
    if (
      !Array.isArray(saved) ||
      !saved.every(
        (session) =>
          Array.isArray(session.questions) && session.questions.length,
      )
    )
      return [newSession()];
    return saved;
  });
  const [sessionId, setSessionId] = useState(() =>
    readStored<string>("pulse:selected", ""),
  );
  const [selected, setSelected] = useState(0);
  const [page, setPage] = useState<
    "studio" | "sessions" | "templates" | "results"
  >(() =>
    cohostMode || readStored("pulse:host", null) ? "studio" : "sessions",
  );
  const [modal, setModal] = useState<
    | "add"
    | "share"
    | "new"
    | "help"
    | "end"
    | "reset"
    | "delete"
    | "import"
    | "aiprompt"
    | "simulate"
    | "presentsim"
    | "crowd"
    | null
  >(null);
  const [deletingSession, setDeletingSession] = useState<Session[] | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState("");
  const [emptySession] = useState(() => newSession("blank"));
  const [editing, setEditing] = useState<Question | null>(null);
  const [presenting, setPresenting] = useState(cohostMode);
  const fullscreen = useFullscreen();
  const { exit: exitFullscreen } = fullscreen;
  useEffect(() => {
    if (!presenting) void exitFullscreen();
  }, [presenting, exitFullscreen]);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  // Background images live in memory only (object URLs), keyed by session id.
  const [backgrounds, setBackgrounds] = useState<Record<string, string>>({});
  // White wash opacity (0-100) over each session's background image.
  const [washes, setWashes] = useState<Record<string, number>>({});
  // Per session: show the unwashed image as the first and/or last screen.
  const [covers, setCovers] = useState<Record<string, CoverOptions>>({});
  // Room codes whose opening image was dismissed, and whose closing image is showing.
  const [openingDismissed, setOpeningDismissed] = useState<string | null>(null);
  const [closingShown, setClosingShown] = useState<string | null>(null);
  // Position the next added question is inserted at; null appends to the end.
  const [insertIndex, setInsertIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const cohostCode = cohostMode
    ? new URLSearchParams(window.location.search).get("code") || ""
    : "";
  const live = useLive(
    cohostMode ? "cohost" : "host",
    cohostCode,
    restoreSessionRoom,
  );
  const { room, connected, error, setError } = live;
  const roomCode = room?.code;
  const roomEnded = room?.ended;
  const previousRoom = useRef<{ code: string; ended: boolean } | null>(null);
  useEffect(() => {
    const previous = previousRoom.current;
    if (
      roomEnded &&
      previous &&
      previous.code === roomCode &&
      !previous.ended
    ) {
      setPresenting(false);
      setPage("results");
      setModal(null);
    }
    previousRoom.current =
      roomCode && roomEnded !== undefined
        ? { code: roomCode, ended: roomEnded }
        : null;
  }, [roomCode, roomEnded]);
  const session =
    sessions.find((item) => item.id === sessionId) ||
    sessions[0] ||
    emptySession;
  const currentIndex =
    room && !room.ended
      ? room.active
      : Math.min(selected, session.questions.length - 1);
  // A player-made room has no questions until the game starts; fall back to the draft.
  const question =
    (room && !room.ended ? room.questions[room.active] : undefined) ??
    session.questions[Math.max(0, currentIndex)] ??
    session.questions[0];
  const isLive = !!room && !room.ended;
  const inLobby = isLive && !room.started;
  const questionList = isLive ? room.questions : session.questions;
  const cover = covers[session.id] ?? {};
  const hasCoverImage = !!backgrounds[session.id];
  const openingCover =
    isLive &&
    !room.started &&
    hasCoverImage &&
    !!cover.opening &&
    openingDismissed !== room.code;
  const closingEnabled = hasCoverImage && !!cover.closing;
  const closingCover = isLive && closingEnabled && closingShown === room.code;
  const music = useSessionMusic({
    sessionId: session.id,
    isLive,
    notify: setNotice,
  });
  useEffect(() => {
    if (cohostMode) return;
    store("pulse:sessions", sessions);
    store("pulse:selected", sessions.length ? session.id : "");
  }, [cohostMode, sessions, session.id]);
  function restoreSessionRoom(restoredRoom: Room) {
    if (cohostMode) {
      const cohostSession: Session = {
        id: `cohost-${restoredRoom.code}`,
        title: restoredRoom.title,
        theme: "mint",
        nameless: restoredRoom.nameless,
        questions: restoredRoom.questions,
        updated: Date.now(),
      };
      setSessions([cohostSession]);
      setSessionId(cohostSession.id);
      setSelected(restoredRoom.active);
      setPage("studio");
      setPresenting(true);
      return;
    }
    const credentials = readStored<{
      code: string;
      token: string;
      sessionId?: string;
    } | null>("pulse:host", null);
    if (!credentials || credentials.sessionId) return;
    const original = sessions.find(
      (item) =>
        item.title === restoredRoom.title &&
        (item.nameless === true) === restoredRoom.nameless &&
        JSON.stringify(
          item.questions.map(({ type, title, options, correct }) => ({
            type,
            title,
            options,
            correct,
          })),
        ) ===
          JSON.stringify(
            restoredRoom.questions.map(({ type, title, options, correct }) => ({
              type,
              title,
              options,
              correct,
            })),
          ),
    );
    if (!original) return;
    store("pulse:host", { ...credentials, sessionId: original.id });
    setSessions((items) =>
      items.map((item) =>
        item.id === original.id
          ? {
              ...item,
              hostedRooms: [
                ...(item.hostedRooms || []).filter(
                  (entry) => entry.code !== credentials.code,
                ),
                { code: credentials.code, token: credentials.token },
              ],
            }
          : item,
      ),
    );
  }
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function updateSession(changes: Partial<Session>) {
    setSessions((items) =>
      items.map((item) =>
        item.id === session.id
          ? { ...item, ...changes, updated: Date.now() }
          : item,
      ),
    );
  }
  function createSession(template: string) {
    const created = newSession(template);
    setSessions((items) => [...items, created]);
    setSessionId(created.id);
    setSelected(0);
    setPage("studio");
    setModal(null);
  }
  function confirmDeleteSession(item: Session | Session[]) {
    setDeleteError("");
    setDeletingSession(Array.isArray(item) ? item : [item]);
  }
  async function deleteSession() {
    if (!deletingSession?.length) return;
    setBusy(true);
    setDeleteError("");
    const credentials = live.credentials();
    const deletingIds = new Set(deletingSession.map((item) => item.id));
    const hostedRooms = deletingSession.flatMap(
      (item) => item.hostedRooms || [],
    );
    if (
      credentials?.sessionId &&
      deletingIds.has(credentials.sessionId) &&
      !hostedRooms.some((entry) => entry.code === credentials.code)
    )
      hostedRooms.push({ code: credentials.code, token: credentials.token });
    const deletingCurrentRoom =
      !!credentials &&
      hostedRooms.some((entry) => entry.code === credentials.code);
    try {
      if (hostedRooms.length) await request("room:delete", { hostedRooms });
      const remaining = sessions.filter((item) => !deletingIds.has(item.id));
      const nextId = deletingIds.has(session.id)
        ? remaining[0]?.id || ""
        : session.id;
      store("pulse:sessions", remaining);
      store("pulse:selected", nextId);
      setSessions(remaining);
      setSessionId(nextId);
      setSelected(0);
      if (deletingCurrentRoom) {
        live.setRoom(null);
        live.saveCredentials(null);
      }
      setDeletingSession(null);
      setPresenting(false);
      setPage("sessions");
      setNotice(
        deletingSession.length === 1 ? "Session deleted" : "Sessions deleted",
      );
    } catch (failure) {
      setDeleteError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function startSession(
    simulatedPlayers?: number,
    target: Session = session,
  ) {
    setBusy(true);
    setError("");
    try {
      const reply = await request("room:create", {
        title: target.title,
        questions: target.questions,
        nameless: target.nameless === true,
        ...(simulatedPlayers
          ? { simulation: { players: simulatedPlayers } }
          : {}),
      });
      const credentials = { code: reply.state!.code, token: reply.token! };
      live.saveCredentials({ ...credentials, sessionId: target.id });
      setSessions((items) =>
        items.map((item) =>
          item.id === target.id
            ? {
                ...item,
                hostedRooms: [...(item.hostedRooms || []), credentials],
                updated: Date.now(),
              }
            : item,
        ),
      );
      setSessionId(target.id);
      live.setRoom(reply.state!);
      setSelected(0);
      setPage("studio");
      setPresenting(true);
      setModal(null);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function startCrowdSession(
    crowdKind: Kind,
    media?: { background?: File | null; music?: File | null },
  ) {
    setBusy(true);
    setError("");
    try {
      const created: Session = {
        ...newSession("blank"),
        title: "Player-made questions",
      };
      const reply = await request("room:create", {
        title: created.title,
        questions: created.questions,
        crowdKind,
      });
      if (media?.background) setBackground(media.background, created.id);
      if (media?.music) music.setTrack(media.music, created.id);
      const credentials = { code: reply.state!.code, token: reply.token! };
      live.saveCredentials({ ...credentials, sessionId: created.id });
      setSessions((items) => [
        ...items,
        { ...created, hostedRooms: [credentials] },
      ]);
      setSessionId(created.id);
      live.setRoom(reply.state!);
      setSelected(0);
      setPage("studio");
      setPresenting(true);
      setModal(null);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  /** Hosts the session of the finished room again, with a fresh room code and no responses. */
  async function restartSession() {
    if (!room?.ended) return;
    if (room.crowd) {
      await startCrowdSession(room.crowd.kind);
      return;
    }
    const original = sessions.find((item) =>
      item.hostedRooms?.some((entry) => entry.code === room.code),
    );
    if (!original) {
      setError("This session is no longer saved on this device.");
      return;
    }
    await startSession(undefined, original);
  }
  async function control(action: string, index?: number) {
    setBusy(true);
    setError("");
    try {
      const reply = await request("room:control", {
        ...live.credentials(),
        action,
        index,
      });
      live.setRoom(reply.state!);
      if (action !== "end") setClosingShown(null);
      if (action === "end") {
        setPresenting(false);
        setPage("results");
        setModal(null);
      } else if (action === "reset") setModal(null);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function move(direction: number) {
    const destination = currentIndex + direction;
    if (destination < 0 || destination >= questionList.length) return;
    setClosingShown(null);
    if (isLive) void control("select", destination);
    else setSelected(destination);
  }
  function reorder(direction: number) {
    const destination = currentIndex + direction;
    if (destination < 0 || destination >= session.questions.length) return;
    const questions = [...session.questions];
    [questions[currentIndex], questions[destination]] = [
      questions[destination],
      questions[currentIndex],
    ];
    updateSession({ questions });
    setSelected(destination);
  }
  function moveQuestion(from: number, to: number) {
    if (
      from === to ||
      from < 0 ||
      to < 0 ||
      from >= session.questions.length ||
      to >= session.questions.length
    )
      return;
    const questions = [...session.questions];
    const [moved] = questions.splice(from, 1);
    questions.splice(to, 0, moved);
    updateSession({ questions });
    setSelected(to);
  }
  function setBackground(file: File | null, id = session.id) {
    if (file && !file.type.startsWith("image/")) {
      setNotice("Choose an image file.");
      return;
    }
    setBackgrounds((current) => {
      if (current[id]) URL.revokeObjectURL(current[id]);
      const { [id]: _removed, ...rest } = current;
      return file ? { ...rest, [id]: URL.createObjectURL(file) } : rest;
    });
  }
  function setWash(value: number) {
    setWashes((current) => ({ ...current, [session.id]: value }));
  }
  function setCoverOption(key: keyof CoverOptions, value: boolean) {
    setCovers((current) => ({
      ...current,
      [session.id]: { ...current[session.id], [key]: value },
    }));
  }
  function dismissOpening() {
    if (room) setOpeningDismissed(room.code);
  }
  function showClosing() {
    if (room) setClosingShown(room.code);
  }
  /** Enter the presentation view and the browser's fullscreen, or leave both. */
  function presentFullscreen() {
    if (fullscreen.fullscreen) {
      void fullscreen.exit();
      return;
    }
    setPresenting(true);
    void fullscreen.enter();
  }
  return {
    cohostMode,
    music,
    backgrounds,
    setBackground,
    washes,
    setWash,
    cover,
    setCoverOption,
    openingCover,
    closingEnabled,
    closingCover,
    dismissOpening,
    showClosing,
    sessions,
    setSessions,
    sessionId,
    setSessionId,
    selected,
    setSelected,
    page,
    setPage,
    modal,
    setModal,
    deletingSession,
    setDeletingSession,
    deleteError,
    setDeleteError,
    emptySession,
    editing,
    setEditing,
    presenting,
    setPresenting,
    fullscreen,
    presentFullscreen,
    busy,
    setBusy,
    search,
    setSearch,
    notice,
    setNotice,
    insertIndex,
    setInsertIndex,
    dragIndex,
    setDragIndex,
    dragOverIndex,
    setDragOverIndex,
    live,
    room,
    connected,
    error,
    setError,
    session,
    currentIndex,
    question,
    isLive,
    inLobby,
    questionList,
    restoreSessionRoom,
    updateSession,
    createSession,
    confirmDeleteSession,
    deleteSession,
    startSession,
    startCrowdSession,
    restartSession,
    control,
    move,
    reorder,
    moveQuestion,
  };
}

export type HostController = ReturnType<typeof useHostController>;
