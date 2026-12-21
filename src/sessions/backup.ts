import {
  parseQuestion,
  serializeQuestion,
  type Question,
} from "../questions/index.ts";
import { createId } from "./identity.ts";
import type { Session } from "./types.ts";

export function serializeSession(session: Session): string {
  return JSON.stringify(
    {
      format: "pulse-session",
      version: 1,
      title: session.title,
      theme: session.theme,
      showQr: session.showQr !== false,
      dark: session.dark === true,
      nameless: session.nameless === true,
      questions: session.questions.map(serializeQuestion),
    },
    null,
    2,
  );
}

export function importSession(json: string): Session {
  if (new TextEncoder().encode(json).byteLength > 128 * 1024)
    throw new Error("JSON must be smaller than 128 KB.");
  let input: unknown;
  try {
    input = JSON.parse(json);
  } catch {
    throw new Error("Invalid JSON. Check the file or pasted text.");
  }
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Expected a Pulse session object.");
  const data = input as Record<string, unknown>;
  if (data.format !== "pulse-session" || data.version !== 1)
    throw new Error(
      "Use a Pulse session export with format pulse-session and version 1.",
    );
  if (
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.length > 100
  )
    throw new Error("Session title must contain 1 to 100 characters.");
  if (
    typeof data.theme !== "string" ||
    !["mint", "peach", "lilac", "sky"].includes(data.theme)
  )
    throw new Error("Choose a supported theme: mint, peach, lilac, or sky.");
  if (data.showQr !== undefined && typeof data.showQr !== "boolean")
    throw new Error("showQr must be true or false.");
  if (data.dark !== undefined && typeof data.dark !== "boolean")
    throw new Error("dark must be true or false.");
  if (data.nameless !== undefined && typeof data.nameless !== "boolean")
    throw new Error("nameless must be true or false.");
  if (
    !Array.isArray(data.questions) ||
    !data.questions.length ||
    data.questions.length > 30
  )
    throw new Error("A session must contain 1 to 30 questions.");
  const questions: Question[] = data.questions.map(
    (item: unknown, index: number) => {
      try {
        return parseQuestion(item, { newId: createId });
      } catch (error) {
        const message = (error as Error).message;
        throw new Error(
          `Question ${index + 1}: ${message.charAt(0).toLowerCase()}${message.slice(1)}`,
        );
      }
    },
  );
  return {
    id: createId(),
    title: data.title.trim(),
    theme: data.theme,
    showQr: data.showQr !== false,
    dark: data.dark === true,
    nameless: data.nameless === true,
    questions,
    updated: Date.now(),
  };
}
