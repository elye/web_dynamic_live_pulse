import { test } from "node:test";
import assert from "node:assert/strict";
import { labels, importSession, serializeSession } from "../src/model.ts";
import {
  allKinds,
  buildClipboardPrompt,
  buildSystemPrompt,
  kindCategories,
  promptExamples,
  slideSpecs,
} from "../src/aiPrompt.ts";

test("AI system prompt documents every slide type", () => {
  const prompt = buildSystemPrompt();
  for (const kind of Object.keys(labels)) {
    assert.ok(slideSpecs[kind], `aiPrompt.ts is missing a spec for "${kind}"`);
    assert.ok(prompt.includes(`- "${kind}"`), `prompt omits "${kind}"`);
  }
  assert.deepEqual([...allKinds].sort(), Object.keys(slideSpecs).sort());
});

test("the example JSON embedded in the AI prompt is importable", () => {
  const prompt = buildSystemPrompt();
  const json = prompt.slice(
    prompt.lastIndexOf('{\n  "format": "pulse-session"'),
  );
  const session = importSession(json);
  assert.equal(session.questions.length, allKinds.length);
  const peerpraise = session.questions.find(
    (question) => question.type === "peerpraise",
  );
  assert.equal(peerpraise?.revealMode, "onDone");
  assert.equal(peerpraise?.correct, null);
  assert.deepEqual(peerpraise?.options, []);
  const exported = serializeSession(session);
  const restored = importSession(exported);
  assert.equal(
    restored.questions.find((question) => question.type === "peerpraise")
      ?.revealMode,
    "onDone",
  );
});

test("AI prompt documents required questions and classifies survey, quiz, and presentation types", () => {
  const prompt = buildSystemPrompt();
  assert.ok(
    prompt.includes(
      'Optional "required": true marks a question as **Required**',
    ),
  );
  assert.ok(prompt.includes("marks a question as **Required**"));
  assert.ok(prompt.includes("including scored questions in any reveal mode"));
  assert.ok(
    prompt.includes(
      "still controls whether responses and answers may be visible",
    ),
  );
  assert.ok(prompt.includes('"afterSession"'));
  assert.ok(prompt.includes("presentation order before the current question"));
  assert.ok(prompt.includes("SURVEY, QUIZ, AND PRESENTATION"));
  const { survey, quiz, presentation } = kindCategories();
  assert.deepEqual(
    [...survey, ...quiz, ...presentation].sort(),
    [...allKinds].sort(),
  );
  assert.deepEqual(presentation, ["slide"]);
  for (const kind of survey) {
    assert.ok(!quiz.includes(kind));
  }
  for (const kind of quiz) {
    assert.ok(prompt.includes(`"${kind}"`));
    assert.ok(
      prompt.includes(
        `For scored types (${quiz.map((k) => `"${k}"`).join(", ")})`,
      ),
    );
  }
  assert.ok(promptExamples.length > 0);
  for (const example of promptExamples)
    assert.ok(example.id && example.label && example.hint && example.text);
});

test("clipboard prompt appends the user's request", () => {
  const text = buildClipboardPrompt("  A quiz about space  ");
  assert.ok(text.includes("USER REQUEST\nA quiz about space\n"));
});
