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
  settings: ["maxSubmissions", "upvoteLimit"],
  create: () => ({
    title: "Ask us anything",
    options: [],
    correct: null,
  }),
  parse({ maxSubmissions, upvoteLimit }) {
    if (
      maxSubmissions !== undefined &&
      (typeof maxSubmissions !== "number" ||
        !Number.isInteger(maxSubmissions) ||
        maxSubmissions < 1 ||
        maxSubmissions > 10)
    )
      throw new Error("Q&A allows 1 to 10 questions per participant.");
    if (
      upvoteLimit !== undefined &&
      (typeof upvoteLimit !== "number" ||
        !Number.isInteger(upvoteLimit) ||
        upvoteLimit < 1 ||
        upvoteLimit > 3)
    )
      throw new Error("Q&A vote weight must be between 1 and 3.");
    return {
      ...(maxSubmissions === undefined ? {} : { maxSubmissions }),
      ...(upvoteLimit === undefined ? {} : { upvoteLimit }),
    };
  },
  serialize: ({ maxSubmissions, upvoteLimit }) => ({
    ...(maxSubmissions === undefined ? {} : { maxSubmissions }),
    ...(upvoteLimit === undefined ? {} : { upvoteLimit }),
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
    aggregate: (_question, values, env) =>
      (values as string[])
        .map((text, index) => ({
          id: env.submissionIds[index],
          text,
          count: env.upvotes(env.submissionIds[index]),
          ...(env.myUpvotes
            ? { myVote: env.myUpvotes(env.submissionIds[index]) }
            : {}),
        }))
        .sort((first, second) => second.count - first.count),
  },
  simulateUpvotes: simulateQnaUpvotes,
  prompt: {
    purpose:
      "Open Q&A. Participants may submit questions and independently upvote any submitted question without submitting one themselves. Results are always live.",
    rules:
      "options: []. correct: null. No revealMode. Optional maxSubmissions: integer 1-10, default 3, maximum questions each participant may submit. Optional upvoteLimit: integer 1-3, default 1, maximum vote weight each participant may assign to each question.",
  },
});
