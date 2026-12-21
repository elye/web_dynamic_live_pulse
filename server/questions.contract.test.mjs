import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildSystemPrompt } from "../src/aiPrompt.ts";
import { importSession, newSession, serializeSession } from "../src/model.ts";
import {
  aggregateResults,
  createQuestion,
  definitionOf,
  describeAnswer,
  kinds,
  isKind,
  parseAnswer,
  parseQuestion,
  serializeQuestion,
  simulateAnswer,
  upvotePolicy,
} from "../src/questions/index.ts";

// These checks run over every registered question type, so a new type is held to the
// same contract automatically the moment it is added to the registry.

const newId = () => "id";
const seeded = () => {
  let state = 7;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
};
const env = {
  upvotes: () => 0,
  myUpvotes: () => 0,
  targetName: () => "Someone",
  participantName: () => "Someone",
};

test("the registry lists each type once, with its own definition", () => {
  assert.equal(new Set(kinds).size, kinds.length);
  for (const kind of kinds) assert.equal(definitionOf(kind).kind, kind);
});

test("the renamed multiple-choice quiz kind replaces the old quiz identifier", () => {
  assert.ok(kinds.includes("multi-choice-quiz"));
  assert.equal(isKind("quiz"), false);
  assert.throws(
    () => parseQuestion({ type: "quiz" }, { newId }),
    /Unsupported question type/,
  );
});

for (const kind of kinds) {
  test(`${kind}: created, serialised and parsed back to the same question`, () => {
    const created = createQuestion(kind, newId);
    const exported = serializeQuestion(created);
    const parsed = parseQuestion(exported, { newId });
    assert.deepEqual(serializeQuestion(parsed), exported);
    assert.equal(parsed.type, kind);
  });

  test(`${kind}: simulated answers are accepted, described and totalled`, () => {
    const definition = definitionOf(kind);
    const question = createQuestion(kind, newId);
    if (!definition.traits.collectsAnswers) return;
    const random = seeded();
    const answers = Array.from({ length: 8 }, () => {
      const answer = simulateAnswer(question, random);
      assert.deepEqual(parseAnswer(question, answer), answer);
      assert.ok(describeAnswer(question, answer).length > 0);
      return answer;
    });
    const rows = aggregateResults(
      question,
      answers.map((answer, index) => [`token-${index}`, answer]),
      env,
    );
    assert.ok(Array.isArray(rows));
  });

  test(`${kind}: traits agree with the rest of the definition`, () => {
    const { traits, options } = definitionOf(kind);
    if (traits.scored)
      assert.ok(options, "scored types need options to choose from");
    if (!traits.collectsAnswers) assert.equal(traits.revealMode, false);
    assert.ok(definitionOf(kind).prompt.purpose);
    assert.ok(definitionOf(kind).label);
  });

  test(`${kind}: has every file a question type needs`, () => {
    for (const file of [
      "definition.ts",
      "ui.tsx",
      "results.tsx",
      "input.tsx",
      "editor.tsx",
      "author.tsx",
    ])
      assert.ok(
        existsSync(join("src", "questions", "types", kind, file)),
        `src/questions/types/${kind}/${file} is missing`,
      );
    const { label, hint, tagline } = definitionOf(kind);
    for (const text of [label, hint, tagline]) assert.ok(text.trim());
  });

  test(`${kind}: the AI prompt describes it and every field it exports`, () => {
    const prompt = buildSystemPrompt();
    const { prompt: spec } = definitionOf(kind);
    assert.ok(prompt.includes(`- "${kind}" (`), "missing from the type list");
    assert.ok(prompt.includes(spec.purpose) && prompt.includes(spec.rules));
    const own = Object.keys(serializeQuestion(createQuestion(kind, newId)));
    const universal = ["type", "title", "options", "correct"];
    // revealMode, competitive and showRanking are explained for every type that has them.
    const shared = ["revealMode", "competitive", "showRanking"];
    for (const field of own.filter((name) => !universal.includes(name)))
      assert.ok(
        shared.includes(field) || spec.rules.includes(field),
        `the AI rules for "${kind}" do not mention its field "${field}"`,
      );
  });
}

test("scored questions can be required in every reveal mode", () => {
  for (const revealMode of ["live", "onDone", "afterSession"]) {
    const requiredQuiz = {
      ...createQuestion("multi-choice-quiz", newId),
      revealMode,
      required: true,
    };
    const requiredSession = JSON.parse(
      serializeSession({ ...newSession("blank"), questions: [requiredQuiz] }),
    );
    const requiredImport = importSession(JSON.stringify(requiredSession));
    assert.equal(requiredImport.questions[0].required, true, revealMode);
    assert.equal(requiredImport.questions[0].revealMode, revealMode);
    assert.equal(
      JSON.parse(serializeSession(requiredImport)).questions[0].required,
      true,
      revealMode,
    );
  }
});

for (const kind of kinds) {
  test(`${kind}: JSON import rejects a malformed question`, () => {
    const session = JSON.parse(
      serializeSession({
        ...newSession("blank"),
        title: "t",
        questions: [createQuestion(kind, newId)],
      }),
    );
    const attempt = (change) => {
      const copy = structuredClone(session);
      change(copy.questions[0]);
      return () => importSession(JSON.stringify(copy));
    };
    assert.doesNotThrow(attempt(() => {}));
    assert.throws(attempt((question) => (question.type = "nope")));
    const universal = ["type", "title", "options", "correct"];
    for (const field of Object.keys(session.questions[0]))
      if (!universal.includes(field))
        assert.throws(
          attempt((question) => (question[field] = { invalid: true })),
          undefined,
          `"${kind}" accepts a malformed "${field}"`,
        );
  });
}

test("Q&A validates per-question and shared total voting limits", () => {
  const base = serializeQuestion(createQuestion("qna", newId));
  const defaultQuestion = parseQuestion(base, { newId });
  assert.equal(definitionOf("qna").answer.limit(defaultQuestion), 3);
  assert.deepEqual(upvotePolicy(defaultQuestion), { perEntryLimit: 1 });

  const configured = parseQuestion(
    { ...base, maxSubmissions: 10, upvoteLimit: 3 },
    { newId },
  );
  assert.equal(definitionOf("qna").answer.limit(configured), 10);
  assert.equal(configured.upvoteLimit, 3);
  assert.deepEqual(serializeQuestion(configured), {
    ...base,
    maxSubmissions: 10,
    upvoteLimit: 3,
  });

  const totalMode = parseQuestion(
    { ...base, upvoteMode: "total", totalUpvoteLimit: 5 },
    { newId },
  );
  assert.deepEqual(upvotePolicy(totalMode), {
    perEntryLimit: 5,
    totalLimit: 5,
  });
  assert.deepEqual(serializeQuestion(totalMode), {
    ...base,
    upvoteMode: "total",
    totalUpvoteLimit: 5,
  });

  for (const maxSubmissions of [0, 11, 1.5, "3"])
    assert.throws(() => parseQuestion({ ...base, maxSubmissions }, { newId }));
  for (const upvoteLimit of [0, 4, 2.5, "2"])
    assert.throws(() => parseQuestion({ ...base, upvoteLimit }, { newId }));
  for (const upvoteMode of ["invalid", 1, false])
    assert.throws(() => parseQuestion({ ...base, upvoteMode }, { newId }));
  for (const totalUpvoteLimit of [0, 6, 2.5, "3"])
    assert.throws(() =>
      parseQuestion({ ...base, totalUpvoteLimit }, { newId }),
    );
});

test("Q&A submitter name setting round-trips and validates booleans", () => {
  const base = serializeQuestion(createQuestion("qna", newId));
  for (const showSubmitterNames of [true, false]) {
    const raw = { ...base, showSubmitterNames };
    assert.deepEqual(serializeQuestion(parseQuestion(raw, { newId })), raw);
  }
  for (const showSubmitterNames of ["true", 1, null, {}])
    assert.throws(
      () => parseQuestion({ ...base, showSubmitterNames }, { newId }),
      /true or false/,
    );
});

test("slider alternatives are optional, validated, and tallied separately", () => {
  const sliderQuestion = createQuestion("slider", newId);
  const exported = serializeQuestion(sliderQuestion);
  assert.equal(Object.hasOwn(exported, "sliderChoices"), false);

  const configured = parseQuestion(
    { ...exported, sliderChoices: ["I don't know", "More than 10"] },
    { newId },
  );
  assert.deepEqual(configured.sliderChoices, ["I don't know", "More than 10"]);
  assert.equal(parseAnswer(configured, "I don't know"), "I don't know");
  assert.equal(parseAnswer(configured, 5), 5);
  assert.throws(() => parseAnswer(configured, "Not an answer"));
  assert.throws(() =>
    parseQuestion(
      { ...exported, sliderChoices: ["I don't know", "i don't know"] },
      { newId },
    ),
  );

  assert.deepEqual(
    aggregateResults(
      configured,
      [
        ["one", 2],
        ["two", "I don't know"],
        ["three", 10],
        ["four", "More than 10"],
      ],
      env,
    ),
    [
      { text: "Average: 6", count: 2 },
      { text: "2", count: 1 },
      { text: "10", count: 1 },
      { id: "slider-choice-0", text: "I don't know", count: 1 },
      { id: "slider-choice-1", text: "More than 10", count: 1 },
    ],
  );
});

test("the AI prompt's example holds one valid question of every type", () => {
  const prompt = buildSystemPrompt();
  const marker = "follow the structure):\n";
  const example = prompt.slice(prompt.indexOf(marker) + marker.length);
  const session = importSession(example);
  assert.deepEqual(
    session.questions.map((question) => question.type),
    kinds,
  );
});

// A scaffolded type (npm run new:question) is not finished until its TODOs are resolved.
test("no scaffold TODO(new-question) markers remain", () => {
  const left = [];
  const walk = (directory) => {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (readFileSync(path, "utf8").includes("TODO(new-question)"))
        left.push(path);
    }
  };
  walk(join("src", "questions"));
  assert.deepEqual(left, []);
});

// Question-type knowledge belongs in src/questions. Everything else asks the registry.
test("no code outside src/questions branches on a question type", () => {
  const literal = kinds.join("|");
  const pattern = new RegExp(
    `(?:type|kind)\\s*(?:===|!==)\\s*"(?:${literal})"|case "(?:${literal})"|\\[\\s*"(?:${literal})"\\s*,\\s*"(?:${literal})"`,
  );
  const offenders = [];
  const walk = (directory) => {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) {
        if (path !== join("src", "questions")) walk(path);
      } else if (
        /\.(ts|tsx|mjs)$/.test(name) &&
        !name.includes(".test.") &&
        pattern.test(readFileSync(path, "utf8"))
      )
        offenders.push(path);
    }
  };
  walk("src");
  walk("server");
  assert.deepEqual(offenders, []);
});
