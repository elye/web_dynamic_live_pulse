import { definitionOf } from "../questions/index.ts";
import type { Room } from "./types.ts";

export function serializeResults(room: Room): string {
  const rows: (string | number)[][] = [
    ["Session", "Question", "Type", "Response", "Count"],
  ];
  room.questions.forEach((question) =>
    (question.results || []).forEach((result) =>
      rows.push([
        room.title,
        question.title,
        definitionOf(question.type).label,
        result.target ? `For ${result.target}: ${result.text}` : result.text,
        result.count,
      ]),
    ),
  );
  return rows
    .map((row) =>
      row
        .map(
          (value) =>
            `"${String(value)
              .replace(/^[=+@-]/, "'$&")
              .replaceAll('"', '""')}"`,
        )
        .join(","),
    )
    .join("\r\n");
}
