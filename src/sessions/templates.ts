import {
  createQuestion,
  type Kind,
  type Question,
} from "../questions/index.ts";
import { createId } from "./identity.ts";
import type { Session } from "./types.ts";

export function newQuestion(type: Kind): Question {
  return createQuestion(type, createId);
}

export function newSession(template = "checkin"): Session {
  const questions =
    template === "trivia"
      ? [
          { ...newQuestion("multi-choice-quiz"), competitive: true },
          {
            ...newQuestion("multi-choice-quiz"),
            title: "How many hearts does an octopus have?",
            options: ["One", "Two", "Three", "Four"],
            correct: 2,
            competitive: true,
          },
          newQuestion("cloud"),
        ]
      : template === "retro"
        ? [
            {
              ...newQuestion("cloud"),
              title: "Describe this sprint in one word.",
            },
            { ...newQuestion("text"), title: "What went really well?" },
            newQuestion("poll"),
            newQuestion("text"),
          ]
        : template === "blank"
          ? [newQuestion("cloud")]
          : [
              newQuestion("cloud"),
              newQuestion("poll"),
              newQuestion("multi-choice-quiz"),
              newQuestion("text"),
            ];
  return {
    id: createId(),
    title:
      {
        checkin: "Team check-in",
        trivia: "The big team quiz",
        retro: "Sprint retrospective",
        blank: "Untitled session",
      }[template] || "Team check-in",
    theme: "mint",
    questions,
    updated: Date.now(),
  };
}
