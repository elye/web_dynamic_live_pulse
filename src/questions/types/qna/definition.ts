import { defineQuestion, parseText, pick } from "../../platform/define.ts";
import { sentences } from "../../platform/samples.ts";
import { simulateQnaUpvotes } from "./simulation.ts";

export const qna = defineQuestion({
  kind: "qna",
  label: "Q&A",
  hint: "Participants submit and upvote live questions",
  tagline: "Submit and upvote live questions.",
  traits: { revealMode: false, resultsAlwaysVisible: true, upvotes: true },
  options: null,
  settings: [
    "maxSubmissions",
    "upvoteMode",
    "upvoteLimit",
    "totalUpvoteLimit",
    "showSubmitterNames",
  ],
  create: () => ({
    title: "Ask us anything",
    options: [],
    correct: null,
  }),
  parse({
    maxSubmissions,
    upvoteMode,
    upvoteLimit,
    totalUpvoteLimit,
    showSubmitterNames,
  }) {
    if (
      showSubmitterNames !== undefined &&
      typeof showSubmitterNames !== "boolean"
    )
      throw new Error("Q&A show submitter names must be true or false.");
    if (
      maxSubmissions !== undefined &&
      (typeof maxSubmissions !== "number" ||
        !Number.isInteger(maxSubmissions) ||
        maxSubmissions < 1 ||
        maxSubmissions > 10)
    )
      throw new Error("Q&A allows 1 to 10 questions per participant.");
    if (
      upvoteMode !== undefined &&
      upvoteMode !== "perQuestion" &&
      upvoteMode !== "total"
    )
      throw new Error("Q&A vote mode must be per-question or total.");
    if (
      upvoteLimit !== undefined &&
      (typeof upvoteLimit !== "number" ||
        !Number.isInteger(upvoteLimit) ||
        upvoteLimit < 1 ||
        upvoteLimit > 3)
    )
      throw new Error("Q&A vote weight must be between 1 and 3.");
    if (
      totalUpvoteLimit !== undefined &&
      (typeof totalUpvoteLimit !== "number" ||
        !Number.isInteger(totalUpvoteLimit) ||
        totalUpvoteLimit < 1 ||
        totalUpvoteLimit > 5)
    )
      throw new Error("Q&A total vote limit must be between 1 and 5.");
    return {
      ...(maxSubmissions === undefined ? {} : { maxSubmissions }),
      ...(upvoteMode === undefined ? {} : { upvoteMode }),
      ...(upvoteLimit === undefined ? {} : { upvoteLimit }),
      ...(totalUpvoteLimit === undefined ? {} : { totalUpvoteLimit }),
      ...(showSubmitterNames === undefined ? {} : { showSubmitterNames }),
    };
  },
  serialize: ({
    maxSubmissions,
    upvoteMode,
    upvoteLimit,
    totalUpvoteLimit,
    showSubmitterNames,
  }) => ({
    ...(maxSubmissions === undefined ? {} : { maxSubmissions }),
    ...(upvoteMode === undefined ? {} : { upvoteMode }),
    ...(upvoteLimit === undefined ? {} : { upvoteLimit }),
    ...(totalUpvoteLimit === undefined ? {} : { totalUpvoteLimit }),
    ...(showSubmitterNames === undefined ? {} : { showSubmitterNames }),
  }),
  answer: {
    parse: (_question, value) => parseText(value, 280),
    describe: (_question, answer) => String(answer),
    simulate: (_question, random) => pick(random, sentences),
    limit: (question) => question.maxSubmissions ?? 3,
    requiredComplete: (_question, stored) =>
      Array.isArray(stored) ? stored.length > 0 : stored !== undefined,
  },
  results: {
    aggregate: (question, values, env) =>
      (values as string[])
        .map((text, index) => ({
          id: env.submissionIds[index],
          text,
          ...(env.isViewer?.(env.tokens[index]) ? { isOwn: true } : {}),
          ...(question.showSubmitterNames
            ? { author: env.participantName(env.tokens[index]) }
            : {}),
          count: env.upvotes(env.submissionIds[index]),
          ...(env.myUpvotes
            ? { myVote: env.myUpvotes(env.submissionIds[index]) }
            : {}),
        }))
        .sort((first, second) => second.count - first.count),
  },
  simulateUpvotes: simulateQnaUpvotes,
  upvotePolicy: (question) =>
    question.upvoteMode === "total"
      ? {
          perEntryLimit: question.totalUpvoteLimit ?? 3,
          totalLimit: question.totalUpvoteLimit ?? 3,
        }
      : { perEntryLimit: question.upvoteLimit ?? 1 },
  prompt: {
    purpose:
      "Open Q&A. Participants may submit questions and independently upvote any submitted question without submitting one themselves. Results are always live.",
    rules:
      "options: []. correct: null. No revealMode. Optional showSubmitterNames: boolean, default false; when true, show the participant's name on their posts. Optional maxSubmissions: integer 1-10, default 3, maximum questions each participant may submit. Optional upvoteMode: 'perQuestion' or 'total'; missing means 'perQuestion'. In perQuestion mode, optional upvoteLimit: integer 1-3, default 1, maximum vote weight per submitted question. In total mode, optional totalUpvoteLimit: integer 1-5, default 3, maximum total votes per participant across all submitted questions; votes may be stacked on one submission.",
  },
});
