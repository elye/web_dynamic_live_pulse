import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequest } from "../src/services/live/request.ts";
import { credentialKey, subscribeLive } from "../src/services/live/recovery.ts";
import { subscribeHeart } from "../src/services/live/subscriptions.ts";

function fakeSocket(connected = true) {
  const listeners = new Map();
  return {
    connected,
    connects: 0,
    calls: [],
    reply: { ok: true },
    timeout(ms) {
      assert.equal(ms, 6000);
      return this;
    },
    async emitWithAck(event, payload) {
      this.calls.push({ event, payload });
      if (this.failure) throw this.failure;
      return this.reply;
    },
    on(event, handler) {
      const handlers = listeners.get(event) ?? new Set();
      handlers.add(handler);
      listeners.set(event, handlers);
    },
    off(event, handler) {
      listeners.get(event)?.delete(handler);
    },
    connect() {
      this.connects++;
    },
    async dispatch(event, payload) {
      if (event === "connect") this.connected = true;
      if (event === "disconnect" || event === "connect_error")
        this.connected = false;
      for (const handler of listeners.get(event) ?? []) await handler(payload);
    },
    count() {
      return [...listeners.values()].reduce((n, set) => n + set.size, 0);
    },
  };
}

test("facade re-exports the singleton service without adding listeners or connecting", async () => {
  const service = await import("../src/services/live/socket.ts");
  const hook = await import("../src/services/live/useLive.ts");
  const before = service.socket.listenersAny().length;
  const facade = await import("../src/live.ts");
  assert.equal(facade.request, service.request);
  assert.equal(facade.onHeart, service.onHeart);
  assert.equal(facade.useLive, hook.useLive);
  assert.equal(service.command, service.request);
  assert.equal(service.socket.connected, false);
  assert.equal(service.socket.active, false);
  assert.equal(service.socket.listenersAny().length, before);
  const handler = () => {};
  const cleanup = facade.onHeart(handler);
  assert.deepEqual(service.socket.listeners("room:heart"), [handler]);
  cleanup();
  assert.deepEqual(service.socket.listeners("room:heart"), []);
});

const credentials = { code: "123456", token: "member" };
const state = { code: credentials.code };
const contracts = [
  ["room:create", { title: "Test", questions: [] }, { token: "host", state }],
  ["room:info", { code: credentials.code }, { nameless: false }],
  ["room:cohost-link", credentials, { key: "invite" }],
  ["room:host", credentials, { state }],
  [
    "room:cohost",
    { code: credentials.code, key: "invite" },
    { token: "invite", state },
  ],
  [
    "room:join",
    { code: credentials.code },
    {
      token: "member",
      name: "Ada",
      generated: false,
      nameChangeUsed: false,
      state,
      submitted: [],
      answers: {},
    },
  ],
  [
    "room:rename",
    { ...credentials, name: "Ada" },
    { name: "Ada", generated: false, nameChangeUsed: true, state },
  ],
  [
    "room:author",
    { ...credentials, question: { title: "Q", options: [], correct: null } },
    {},
  ],
  ["room:vote", { ...credentials, questionId: "q", value: null }, {}],
  [
    "room:upvote",
    { ...credentials, questionId: "q", entrantToken: "other/1" },
    { upvoted: true },
  ],
  ["room:react", credentials, { sent: false }],
  ["room:control", { ...credentials, action: "reset" }, { state }],
  ["room:delete", { hostedRooms: [credentials] }, {}],
];

for (const [event, payload, fields] of contracts) {
  test(`request preserves ${event} payload and ack omissions`, async () => {
    const socket = fakeSocket();
    socket.reply = { ok: true, ...fields };
    const reply = await createRequest(socket)(event, payload);
    assert.equal(reply, socket.reply);
    assert.deepEqual(socket.calls, [{ event, payload }]);
    assert.equal(socket.calls[0].payload, payload);
  });
}

test("request preserves explicit zero/undefined, rejection errors and never retries timeouts", async () => {
  const socket = fakeSocket();
  const request = createRequest(socket);
  const payload = {
    ...credentials,
    questionId: "q",
    entrantToken: "other",
    value: 0,
    extra: undefined,
  };
  await request("room:upvote", payload);
  assert.equal(socket.calls[0].payload, payload);
  assert.ok(Object.hasOwn(socket.calls[0].payload, "extra"));
  socket.reply = { ok: false, error: "Rejected" };
  await assert.rejects(request("room:vote", {}), { message: "Rejected" });
  socket.reply = { ok: false };
  await assert.rejects(request("room:vote", {}), {
    message: "Something went wrong.",
  });
  socket.failure = new Error("timeout");
  for (const event of ["room:create", "room:vote", "room:delete"]) {
    const before = socket.calls.length;
    await assert.rejects(request(event, {}), {
      message: "The server did not respond. Please try again.",
    });
    assert.equal(socket.calls.length, before + 1);
  }
  socket.connected = false;
  const before = socket.calls.length;
  await assert.rejects(request("room:vote", {}), {
    message: "Not connected yet. Please try again in a moment.",
  });
  assert.equal(socket.calls.length, before);
});

function recovery(role, saved = credentials, search = "", connected = false) {
  const socket = fakeSocket(connected);
  socket.reply = { ok: true, state };
  const key = credentialKey(role, credentials.code);
  const storage = new Map([[key, saved]]);
  const writes = [];
  const values = {
    room: null,
    connected: false,
    error: "",
    submitted: ["q", "q", "other"],
    answers: { q: "old", other: "keep" },
    authored: { title: "old" },
    reset: { questionId: "", count: 0 },
  };
  const setters = Object.fromEntries(
    Object.keys(values).map((field) => [
      `set${field[0].toUpperCase()}${field.slice(1)}`,
      (value) => {
        values[field] =
          typeof value === "function" ? value(values[field]) : value;
      },
    ]),
  );
  const restored = [];
  const cleanup = subscribeLive(
    {
      socket,
      request: createRequest(socket),
      readStored: (key, fallback) => storage.get(key) ?? fallback,
      store: (key, value) => {
        storage.set(key, value);
        writes.push([key, value]);
      },
      search: () => search,
    },
    role,
    credentials.code,
    { ...setters, notifyRestored: (room) => restored.push(room) },
  );
  return { socket, key, storage, writes, values, restored, cleanup };
}

test("role keys, host recovery and listener cleanup retain one socket", async () => {
  assert.equal(credentialKey("host", "ignored"), "pulse:host");
  assert.equal(credentialKey("cohost", "123456"), "pulse:cohost:123456");
  assert.equal(credentialKey("audience", "123456"), "pulse:participant:123456");
  const saved = { ...credentials, sessionId: "draft" };
  const live = recovery("host", saved);
  assert.equal(live.socket.connects, 1);
  assert.equal(live.socket.count(), 7);
  await live.socket.dispatch("connect");
  assert.deepEqual(live.socket.calls, [{ event: "room:host", payload: saved }]);
  assert.equal(live.values.room, state);
  assert.deepEqual(live.values.submitted, []);
  assert.deepEqual(live.values.answers, {});
  assert.equal(live.values.authored, undefined);
  assert.deepEqual(live.restored, [state]);
  assert.deepEqual(live.writes, []);
  await live.socket.dispatch("disconnect");
  assert.equal(live.values.connected, false);
  await live.socket.dispatch("connect");
  await live.socket.dispatch("connect_error");
  assert.equal(live.values.connected, false);
  assert.equal(live.socket.calls.length, 2);
  const unrelated = () => {};
  live.socket.on("room:state", unrelated);
  live.cleanup();
  assert.equal(live.socket.count(), 1);
});

test("cohost matching invite wins; mismatched invite uses stored key without forwarding metadata", async () => {
  for (const [search, token] of [
    ["?code=123456&cohost=invite", "invite"],
    ["?code=other&cohost=invite", "member"],
  ]) {
    const live = recovery(
      "cohost",
      { ...credentials, sessionId: "draft" },
      search,
    );
    live.socket.reply = { ok: true, state, token };
    await live.socket.dispatch("connect");
    assert.deepEqual(live.socket.calls, [
      { event: "room:cohost", payload: { code: credentials.code, key: token } },
    ]);
    assert.deepEqual(live.storage.get(live.key), {
      code: credentials.code,
      token,
    });
    live.cleanup();
  }
});

test("participant recovery preserves duplicates, authored answer, metadata and token", async () => {
  const saved = { ...credentials, name: "Before", sessionId: "legacy" };
  const live = recovery("audience", saved);
  const reply = {
    ok: true,
    state,
    token: "not-saved",
    name: "After",
    generated: true,
    nameChangeUsed: true,
    submitted: ["q", "q", "crowd-authored"],
    answers: { q: ["one", "two"] },
    authored: { title: "Draft", options: [], correct: null },
  };
  live.socket.reply = reply;
  await live.socket.dispatch("connect");
  assert.deepEqual(live.socket.calls, [{ event: "room:join", payload: saved }]);
  assert.deepEqual(live.storage.get(live.key), {
    ...saved,
    name: "After",
    generated: true,
    nameChangeUsed: true,
  });
  assert.equal(live.values.submitted, reply.submitted);
  assert.equal(live.values.answers, reply.answers);
  assert.equal(live.values.authored, reply.authored);
  live.cleanup();
});

test("already-connected mount restores once; missing credentials emits nothing", async () => {
  const live = recovery("host", credentials, "", true);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(live.socket.connects, 0);
  assert.equal(live.socket.calls.length, 1);
  live.cleanup();
  const empty = recovery("audience", null);
  await empty.socket.dispatch("connect");
  assert.equal(empty.values.connected, true);
  assert.equal(empty.socket.calls.length, 0);
  empty.cleanup();
});

test("failed recovery clears credentials without retrying or clearing participant state", async () => {
  const live = recovery("audience");
  live.socket.failure = new Error("timeout");
  await live.socket.dispatch("connect");
  assert.equal(live.values.room, null);
  assert.equal(live.storage.get(live.key), null);
  assert.equal(
    live.values.error,
    "The server did not respond. Please try again.",
  );
  assert.deepEqual(live.values.submitted, ["q", "q", "other"]);
  assert.equal(live.socket.calls.length, 1);
  live.cleanup();
});

test("state/reset/deleted/expired notifications preserve their distinct clearing behavior", async () => {
  for (const role of ["host", "cohost", "audience"]) {
    const live = recovery(role);
    await live.socket.dispatch("room:state", state);
    assert.equal(live.values.room, state);
    await live.socket.dispatch("room:reset", { questionId: "q" });
    await live.socket.dispatch("room:reset", { questionId: "q" });
    assert.deepEqual(live.values.submitted, ["other"]);
    assert.deepEqual(live.values.answers, { other: "keep" });
    assert.deepEqual(live.values.reset, { questionId: "q", count: 2 });
    await live.socket.dispatch("room:deleted", { code: "other" });
    assert.equal(live.values.room, state);
    await live.socket.dispatch("room:expired");
    assert.equal(live.values.room, null);
    assert.equal(live.storage.get(live.key), null);
    assert.equal(
      live.values.error,
      "This room expired. Start or join a new session.",
    );
    assert.deepEqual(live.values.submitted, ["other"]);
    assert.deepEqual(live.values.answers, { other: "keep" });
    live.storage.set(live.key, credentials);
    live.values.error = "";
    await live.socket.dispatch("room:deleted", { code: credentials.code });
    assert.equal(live.values.room, null);
    assert.equal(live.storage.get(live.key), null);
    assert.deepEqual(live.values.submitted, []);
    assert.deepEqual(live.values.answers, {});
    assert.deepEqual(live.values.authored, { title: "old" });
    assert.equal(
      live.values.error,
      role === "host"
        ? ""
        : "The host deleted this session. Join another room.",
    );
    live.cleanup();
    assert.equal(live.socket.count(), 0);
  }
});

test("heart subscription forwards unchanged payloads and removes only its own listener", async () => {
  const socket = fakeSocket();
  const hearts = [];
  const cleanup = subscribeHeart(socket, (payload) => hearts.push(payload));
  const other = () => {};
  socket.on("room:heart", other);
  const payload = { kind: "clap" };
  await socket.dispatch("room:heart", payload);
  assert.equal(hearts[0], payload);
  cleanup();
  assert.equal(socket.count(), 1);
  await socket.dispatch("room:heart", {});
  assert.equal(hearts.length, 1);
});
