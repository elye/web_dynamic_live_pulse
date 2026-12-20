import {
  holdsSeveralSubmissions,
  simulateAnswer,
  simulateUpvotes,
  submissionLimit,
  upvotePolicy,
  traitsOf,
} from "../src/questions/index.ts";
import {
  joinRoom,
  rooms,
  snapshot,
  submitUpvote,
  submitVote,
} from "./rooms.mjs";

/**
 * Simulated audiences for rehearsing a session.
 *
 * Everything here is a client of the public room API (`joinRoom`, `snapshot`,
 * `submitVote`, `submitUpvote`): simulated players are ordinary participants,
 * flagged with `simulated: true`, and nothing in rooms.mjs or the socket handlers
 * knows about them. Real players can join, answer and be scored alongside them.
 */

export const maxSimulatedPlayers = 300;
export const joinWindowMs = 10_000;
const answerWindowMs = 8_000;
const tickMs = 250;

const firstNames = [
  "Maya",
  "Liam",
  "Aisha",
  "Noah",
  "Sofia",
  "Ethan",
  "Priya",
  "Lucas",
  "Chloe",
  "Omar",
  "Hana",
  "Mateo",
  "Zoe",
  "Arjun",
  "Ivy",
  "Felix",
  "Nina",
  "Kai",
  "Layla",
  "Theo",
  "Elena",
  "Jonas",
  "Mei",
  "Diego",
  "Ruby",
  "Samir",
  "Alma",
  "Finn",
  "Yara",
  "Leo",
];

/** Validates the requested audience size, returning an integer. */
export function parseSimulatedPlayers(value) {
  if (!Number.isInteger(value) || value < 1 || value > maxSimulatedPlayers)
    throw new Error(`Simulate between 1 and ${maxSimulatedPlayers} players.`);
  return value;
}

function shuffled(random, items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/** Unique "Maya K." style names, so the lobby and leaderboard read naturally. */
function playerNames(random, count) {
  const initials = "ABCDEFGHIJKLMNOPRSTW".split("");
  const combinations = firstNames.flatMap((first) =>
    initials.map((initial) => `${first} ${initial}.`),
  );
  return shuffled(random, combinations).slice(0, count);
}

/** A plausible answer for `question`, or null when it takes no response. */
export function simulatedAnswer(question, random = Math.random) {
  return simulateAnswer(question, random);
}

/**
 * Starts simulated players for one room: they join at random moments within
 * `joinWindowMs`, then answer each question that opens.
 * Returns `{ stop }`; it also stops itself when the room ends or is removed.
 */
export function startSimulation(
  room,
  players,
  {
    onChange = () => {},
    random = Math.random,
    now = Date.now,
    joinWindow = joinWindowMs,
    answerWindow = answerWindowMs,
    interval = tickMs,
  } = {},
) {
  const startedAt = now();
  const names = playerNames(random, players);
  const joins = names
    .map((name) => ({ name, at: startedAt + random() * joinWindow }))
    .sort((first, second) => first.at - second.at);
  const bots = [];
  /** Question id -> bot token -> when it answers and how many answers remain. */
  const plans = new Map();
  /** Question round -> submitted ids and bot tokens already considered for votes. */
  const upvotePlans = new Map();
  let nextJoin = 0;

  function joinDue(time) {
    let changed = false;
    while (nextJoin < joins.length && joins[nextJoin].at <= time) {
      try {
        const token = joinRoom(room, joins[nextJoin].name);
        room.participants.get(token).simulated = true;
        bots.push(token);
        changed = true;
      } catch {
        // The room is full or ended: no more simulated players can join.
        nextJoin = joins.length;
        break;
      }
      nextJoin++;
    }
    return changed;
  }

  function answerDue(time) {
    if (!room.started || room.ended) return false;
    let changed = false;
    for (const token of bots) {
      const requiredQuestionId = room.requiredQueues.get(token)?.[0];
      const question = requiredQuestionId
        ? room.questions.find((item) => item.id === requiredQuestionId)
        : room.accepting
          ? room.questions[room.active]
          : undefined;
      if (!question || !traitsOf(question.type).collectsAnswers) continue;
      const votes = room.votes.get(question.id);
      // A reset starts a new round, so simulated players answer again.
      const planKey = `${question.id}:${room.resets?.get(question.id) ?? 0}`;
      let plan = plans.get(planKey);
      if (!plan) plans.set(planKey, (plan = new Map()));
      let entry = plan.get(token);
      if (!entry) {
        const given = holdsSeveralSubmissions(question)
          ? (votes.get(token)?.length ?? 0)
          : votes.has(token)
            ? 1
            : 0;
        entry = {
          at: time + 300 + random() * answerWindow,
          left: submissionLimit(question) - given,
        };
        plan.set(token, entry);
      }
      if (entry.left <= 0 || entry.at > time) continue;
      try {
        submitVote(room, token, question.id, simulatedAnswer(question, random));
        changed = true;
        entry.left--;
        entry.at = time + 400 + random() * 1200;
      } catch {
        // Duplicate or invalid answers are dropped; this player is done here.
        entry.left = 0;
      }
    }
    return changed;
  }

  function upvoteDue() {
    if (!room.started || room.ended) return false;
    const targets = new Map();
    for (const token of bots) {
      const requiredQuestionId = room.requiredQueues.get(token)?.[0];
      const question = requiredQuestionId
        ? room.questions.find((item) => item.id === requiredQuestionId)
        : room.questions[room.active];
      if (!question || !traitsOf(question.type).upvotes) continue;
      const planKey = `${question.id}:${room.resets?.get(question.id) ?? 0}`;
      let target = targets.get(planKey);
      if (!target) targets.set(planKey, (target = { question, tokens: [] }));
      target.tokens.push(token);
    }
    if (!targets.size) return false;
    const results = new Map(
      snapshot(room, true).questions.map((question) => [
        question.id,
        question.results,
      ]),
    );
    let changed = false;
    for (const [planKey, { question, tokens }] of targets) {
      const entries = results.get(question.id) ?? [];
      if (!entries.length) continue;
      let plan = upvotePlans.get(planKey);
      if (!plan) {
        plan = { entries: new Set(), tokens: new Set() };
        upvotePlans.set(planKey, plan);
      }
      const newEntries = entries.filter(
        (entry) => entry.id && !plan.entries.has(entry.id),
      );
      const newTokens = tokens.filter((token) => !plan.tokens.has(token));
      if (!newEntries.length && !newTokens.length) continue;
      const policy = upvotePolicy(question);
      const existingUpvotes = room.upvotes.get(question.id) ?? new Map();
      const totalVotesFor = (token) =>
        [...existingUpvotes.values()].reduce(
          (total, voters) => total + (voters.get(token) ?? 0),
          0,
        );
      const makeOpportunity = (token, entry, isNewSubmission) => ({
        participantToken: token,
        submissionId: entry.id,
        isNewSubmission,
        maxWeight:
          policy.perEntryLimit -
          (existingUpvotes.get(entry.id)?.get(token) ?? 0),
        ...(policy.totalLimit === undefined
          ? {}
          : { remainingVotes: policy.totalLimit - totalVotesFor(token) }),
      });
      const opportunities = [];
      for (const entry of newEntries)
        if (entry.id)
          for (const token of tokens)
            opportunities.push(makeOpportunity(token, entry, true));
      for (const token of newTokens)
        for (const entry of entries)
          if (entry.id && plan.entries.has(entry.id))
            opportunities.push(makeOpportunity(token, entry, false));
      for (const vote of simulateUpvotes(question, opportunities, random)) {
        try {
          submitUpvote(
            room,
            vote.participantToken,
            question.id,
            vote.submissionId,
            vote.weight,
          );
          changed = true;
        } catch {
          // Ignore simulated votes rejected by the normal room rules.
        }
      }
      for (const entry of entries) if (entry.id) plan.entries.add(entry.id);
      for (const token of tokens) plan.tokens.add(token);
    }
    return changed;
  }

  const timer = setInterval(() => {
    if (rooms.get(room.code) !== room || room.ended) return stop();
    const time = now();
    const joined = joinDue(time);
    const answered = answerDue(time);
    const upvoted = upvoteDue();
    if (joined || answered || upvoted) onChange(room);
  }, interval);
  timer.unref();

  function stop() {
    clearInterval(timer);
  }
  return { stop };
}

/** Tracks running simulations by room code so the server can stop them. */
export function createSimulationManager({ onChange } = {}) {
  const running = new Map();
  const stop = (code) => {
    running.get(code)?.stop();
    running.delete(code);
  };
  return {
    start(room, players, options = {}) {
      stop(room.code);
      running.set(
        room.code,
        startSimulation(room, players, { onChange, ...options }),
      );
    },
    stop,
    stopAll() {
      for (const code of [...running.keys()]) stop(code);
    },
  };
}
