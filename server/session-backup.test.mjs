import { test } from "node:test";
import assert from "node:assert/strict";
import { importSession, newSession, serializeSession } from "../src/model.ts";
import { serializeResults } from "../src/sessions/results.ts";

test("backup byte limit counts UTF-8 bytes at the import boundary", () => {
  const data = JSON.parse(serializeSession(newSession("blank")));
  const base = JSON.stringify({ ...data, padding: "" });
  const remaining = 128 * 1024 - new TextEncoder().encode(base).byteLength;
  const padding =
    "é".repeat(Math.floor(remaining / 2)) + " ".repeat(remaining % 2);
  const atLimit = JSON.stringify({ ...data, padding });
  assert.equal(new TextEncoder().encode(atLimit).byteLength, 128 * 1024);
  assert.equal(importSession(atLimit).title, data.title);
  assert.throws(
    () => importSession(JSON.stringify({ ...data, padding: padding + "é" })),
    /128 KB/,
  );
});

test("pure results serialization preserves target labels and spreadsheet escaping", () => {
  const [question] = newSession().questions;
  const csv = serializeResults({
    title: '=A1,"quoted"',
    questions: [
      {
        ...question,
        title: "Line one\nLine two",
        results: [
          { text: "+answer", count: 2 },
          { text: 'Great "work"', count: 1, target: "Alex" },
        ],
      },
    ],
  });
  assert.equal(
    csv,
    '"Session","Question","Type","Response","Count"\r\n"\'=A1,""quoted""","Line one\nLine two","Word cloud","\'+answer","2"\r\n"\'=A1,""quoted""","Line one\nLine two","Word cloud","For Alex: Great ""work""","1"',
  );
});

test("session JSON round-trips all question types without credentials, results, or IDs", () => {
  const original = newSession();
  original.theme = "peach";
  original.nameless = true;
  original.dark = true;
  original.hostedRooms = [{ code: "123456", token: "private-host-token" }];
  original.questions[0].results = [{ text: "private response", count: 1 }];
  original.questions[1].pollDisplay = "pie";
  original.questions[0].required = true;
  const json = serializeSession(original);
  for (const secret of [
    original.id,
    original.questions[0].id,
    "private-host-token",
    "private response",
    "123456",
  ])
    assert.equal(json.includes(secret), false);
  const restored = importSession(json);
  assert.equal(serializeSession(restored), json);
  assert.notEqual(restored.id, original.id);
  assert.notEqual(restored.questions[0].id, original.questions[0].id);
  assert.equal(restored.hostedRooms, undefined);
  assert.equal(restored.questions[2].correct, 1);
  assert.equal(restored.questions[1].pollDisplay, "pie");
  assert.equal(restored.questions[0].required, true);
  assert.equal(restored.nameless, true);
  assert.equal(restored.dark, true);
  assert.equal(importSession(serializeSession(newSession())).dark, false);
});

test("malformed and invalid backups are rejected without partial imports", () => {
  assert.throws(() => importSession("{"), /Invalid JSON/);
  assert.throws(() => importSession("null"), /object/);
  assert.throws(() => importSession(" ".repeat(128 * 1024 + 1)), /128 KB/);
  const valid = JSON.parse(serializeSession(newSession()));
  const invalid = [
    [{ ...valid, version: 2 }, /version 1/],
    [{ ...valid, title: " " }, /title/],
    [{ ...valid, theme: "unknown" }, /theme/],
    [{ ...valid, nameless: "yes" }, /nameless/],
    [{ ...valid, dark: "yes" }, /dark/],
    [{ ...valid, questions: [] }, /1 to 30/],
    [{ ...valid, questions: Array(31).fill(valid.questions[0]) }, /1 to 30/],
    [
      { ...valid, questions: [{ ...valid.questions[0], type: "bad" }] },
      /unsupported/,
    ],
    [
      { ...valid, questions: [{ ...valid.questions[1], options: ["", "A"] }] },
      /nonempty/,
    ],
    [
      { ...valid, questions: [{ ...valid.questions[2], correct: 7 }] },
      /zero-based/,
    ],
    [
      { ...valid, questions: [{ ...valid.questions[0], options: ["A"] }] },
      /empty options/,
    ],
    [
      {
        ...valid,
        questions: [{ ...valid.questions[1], pollDisplay: "donut" }],
      },
      /pollDisplay/,
    ],
    [
      {
        ...valid,
        questions: [{ ...valid.questions[0], required: "yes" }],
      },
      /required" field must be true or false/,
    ],
  ];
  for (const [input, message] of invalid)
    assert.throws(() => importSession(JSON.stringify(input)), message);
});
