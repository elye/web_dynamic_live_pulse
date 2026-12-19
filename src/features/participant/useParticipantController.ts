import { useEffect, useState, type FormEvent } from "react";
import { request, useLive, type Answer } from "../../live";
import { readStored, store } from "../../model";
import { submissionLimit } from "../../questions";
import { answerReady, type AnswerValue } from "../../questions/ui/input";
import { inputOf } from "../../questions/ui/inputRegistry";
import { type Authored } from "../crowd/authoring";

type ParticipantCredentials = {
  token?: string;
  name?: string;
  generated?: boolean;
  nameChangeUsed?: boolean;
};

export function useParticipantController() {
  const searchParams = new URLSearchParams(window.location.search);
  const initialCode = searchParams.get("code") || "";
  const hintedNameless = searchParams.get("nameless") === "1";
  const [code, setCode] = useState(initialCode);
  const [joinedCode, setJoinedCode] = useState(initialCode);
  const [name, setName] = useState("");
  const storedParticipant = readStored<ParticipantCredentials | null>(
    `pulse:participant:${joinedCode}`,
    null,
  );
  const [participantName, setParticipantName] = useState(
    storedParticipant?.name || "",
  );
  const [participantNameGenerated, setParticipantNameGenerated] = useState(
    storedParticipant?.generated === true ||
      (storedParticipant?.generated === undefined &&
        hintedNameless &&
        storedParticipant?.nameChangeUsed !== true),
  );
  const [nameChangeUsed, setNameChangeUsed] = useState(
    storedParticipant?.nameChangeUsed === true,
  );
  const [nameless, setNameless] = useState<boolean | null>(
    hintedNameless ? true : null,
  );
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<AnswerValue>("");
  const [answerOwner, setAnswerOwner] = useState({ id: "", round: 0 });
  const [upvoted, setUpvoted] = useState<Set<string>>(new Set());
  const [upvoteOwner, setUpvoteOwner] = useState({ id: "", round: 0 });
  const [reactionTap, setReactionTap] = useState({ kind: "", count: 0 });
  const live = useLive("audience", joinedCode);
  const {
    room: liveRoom,
    connected,
    error,
    setError,
    submitted,
    answers,
    reset,
  } = live;
  const requiredQuestionId = liveRoom?.requiredQuestionIds?.[0];
  const requiredQuestionIndex = requiredQuestionId
    ? (liveRoom?.questions.findIndex(
        (item) => item.id === requiredQuestionId,
      ) ?? -1)
    : -1;
  const isRequiredBackfill =
    requiredQuestionIndex >= 0 && requiredQuestionIndex !== liveRoom?.active;
  const room =
    liveRoom && isRequiredBackfill
      ? {
          ...liveRoom,
          active: requiredQuestionIndex,
          accepting: true,
          revealed: false,
          hidden: false,
          ranking: false,
          suspense: false,
          podium: false,
        }
      : liveRoom;
  // A host reset starts a new round, which discards the drafts and upvotes of the old one.
  const round = reset.count;
  const answerQuestion = answerOwner.round === round ? answerOwner.id : "";
  const upvotedQuestion = upvoteOwner.round === round ? upvoteOwner.id : "";
  const setAnswerQuestion = (id: string) => setAnswerOwner({ id, round });
  const setUpvotedQuestion = (id: string) => setUpvoteOwner({ id, round });

  const detectedNameless = room?.nameless ?? nameless;
  const participantNameIsGenerated =
    participantNameGenerated || (room?.nameless === true && !nameChangeUsed);
  const restoring = !room && !error && !!storedParticipant?.token;
  const question = room?.questions[room.active];
  const currentUpvoted =
    upvotedQuestion === question?.id ? upvoted : new Set<string>();
  const currentAnswer = answerQuestion === question?.id ? answer : "";
  const input = question ? inputOf(question.type) : undefined;
  const value =
    question && input?.resolve
      ? input.resolve(question, currentAnswer)
      : currentAnswer;
  const ready = !!question && !!input && answerReady(input, question, value);
  const submissionCount = question
    ? submitted.filter((id) => id === question.id).length
    : 0;
  const maxSubmissions = question ? submissionLimit(question) : 1;
  const hasSubmitted = submissionCount > 0;
  const isFullySubmitted = !!question && submissionCount >= maxSubmissions;

  function setParticipantCode(nextCode: string) {
    setCode(nextCode);
    if (!(nextCode === initialCode && hintedNameless)) setNameless(null);
  }

  useEffect(() => {
    if (code.length !== 6) return;
    let active = true;
    if (!connected)
      return () => {
        active = false;
      };
    void request("room:info", { code })
      .then((reply) => {
        if (active) setNameless(reply.nameless === true);
      })
      .catch(() => {
        if (active) setNameless(null);
      });
    return () => {
      active = false;
    };
  }, [code, connected]);

  async function join(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const saved = readStored<{ token?: string }>(
        `pulse:participant:${code}`,
        {},
      );
      let roomIsNameless = detectedNameless;
      if (roomIsNameless === null) {
        const info = await request("room:info", { code });
        roomIsNameless = info.nameless === true;
        setNameless(roomIsNameless);
      }
      const reply = await request("room:join", {
        code,
        name: roomIsNameless ? undefined : name,
        token: saved.token,
      });
      const assignedName = reply.name || name;
      const generated = reply.generated === true;
      const nameChangeUsed = reply.nameChangeUsed === true;
      store(`pulse:participant:${code}`, {
        code,
        name: assignedName,
        generated,
        nameChangeUsed,
        token: reply.token,
      });
      setParticipantName(assignedName);
      setParticipantNameGenerated(generated);
      setNameChangeUsed(nameChangeUsed);
      live.setRoom(reply.state!);
      live.setSubmitted(reply.submitted || []);
      live.setAnswers(reply.answers || {});
      setJoinedCode(code);
      window.history.replaceState(
        null,
        "",
        `/join?code=${code}${reply.state?.nameless ? "&nameless=1" : ""}`,
      );
      setBusy(false);
    } catch (failure) {
      setError((failure as Error).message);
      setBusy(false);
    }
  }
  async function renameParticipant(nextName: string) {
    const credentials = live.credentials();
    if (!credentials) {
      setError("Join the room before changing your name.");
      return false;
    }
    setBusy(true);
    setError("");
    try {
      const reply = await request("room:rename", {
        ...credentials,
        name: nextName,
      });
      const updatedName = reply.name || nextName.trim();
      const generated = reply.generated === true;
      const nameChangeUsed = reply.nameChangeUsed === true;
      store(`pulse:participant:${credentials.code}`, {
        ...credentials,
        name: updatedName,
        generated,
        nameChangeUsed,
      });
      setParticipantName(updatedName);
      setParticipantNameGenerated(generated);
      setNameChangeUsed(nameChangeUsed);
      return true;
    } catch (failure) {
      setError((failure as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function vote(event: FormEvent) {
    event.preventDefault();
    if (!question || !room) return;
    setBusy(true);
    setError("");
    try {
      await request("room:vote", {
        ...live.credentials(),
        questionId: question.id,
        value,
      });
      live.setAnswers((items) => ({
        ...items,
        [question.id]: input?.remember
          ? input.remember(items[question.id], value)
          : (value as Answer),
      }));
      live.setSubmitted((items) => [...items, question.id]);
      if (input?.clearsAfterSubmit) {
        setAnswer("");
        setAnswerQuestion(question.id);
      }
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sendAuthored(authored: Authored) {
    setBusy(true);
    setError("");
    try {
      await request("room:author", {
        ...live.credentials(),
        question: authored,
      });
      // The server now holds this question, so the saved draft is no longer needed.
      store(`pulse:author-draft:${live.credentials()?.code}`, null);
      live.setSubmitted((items) =>
        items.includes("crowd-authored") ? items : [...items, "crowd-authored"],
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function sendHeart(kind = "heart") {
    setReactionTap((current) => ({ kind, count: current.count + 1 }));
    try {
      await request("room:react", { ...(live.credentials() ?? {}), kind });
    } catch {
      // A dropped heart is harmless; the next tap tries again.
    }
  }
  async function upvote(entrantId: string) {
    if (!question) return;
    const toggle = (current: Set<string>) => {
      const next = new Set(current);
      if (next.has(entrantId)) next.delete(entrantId);
      else next.add(entrantId);
      return next;
    };
    setUpvotedQuestion(question.id);
    setUpvoted(toggle(currentUpvoted));
    try {
      await request("room:upvote", {
        ...live.credentials(),
        questionId: question.id,
        entrantToken: entrantId,
      });
    } catch (failure) {
      setUpvotedQuestion(question.id);
      setUpvoted((current) => toggle(current));
      setError((failure as Error).message);
    }
  }
  return {
    initialCode,
    code,
    setCode: setParticipantCode,
    name,
    setName,
    participantName,
    participantNameGenerated: participantNameIsGenerated,
    nameChangeUsed,
    renameParticipant,
    nameless: detectedNameless,
    setNameless,
    busy,
    setBusy,
    answer,
    setAnswer,
    answerQuestion,
    setAnswerQuestion,
    upvoted,
    setUpvoted,
    upvotedQuestion,
    setUpvotedQuestion,
    reactionTap,
    setReactionTap,
    live,
    room,
    restoring,
    connected,
    error,
    setError,
    submitted,
    answers,
    question,
    isRequiredBackfill,
    currentUpvoted,
    currentAnswer,
    value,
    ready,
    submissionCount,
    maxSubmissions,
    hasSubmitted,
    isFullySubmitted,
    join,
    vote,
    sendAuthored,
    sendHeart,
    upvote,
  };
}

export type ParticipantController = ReturnType<typeof useParticipantController>;
