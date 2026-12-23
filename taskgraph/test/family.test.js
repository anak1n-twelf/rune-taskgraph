// The family store against a fake server and a hand-driven clock: what it reads, when, and whose data it shows.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { createHost, createFamily, createWindow, session, said, asked } = require("./support/host");
const Model = require("../model");

const twoFamilies = () => [session("a0"), session("a1", "a0"), session("b0"), session("b1", "b0")];
const titles = (tree) => (tree ? [tree.title].concat(tree.children.map((c) => c.title)) : undefined);
async function follow(h, family, id) {
  h.routed = id;
  family.ensure(id);
  await h.run(1);
}

describe("the family shown is the session's own", () => {
  test("switching to another family drops the old one before the new one is in", async () => {
    const h = createHost({ sessions: twoFamilies(), routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Task a1"]);
    h.hold = "/api/session";
    await follow(h, family, "b0");
    assert.equal(family.sessionId, "b0");
    assert.equal(family.getTree(), undefined);
    assert.equal(family.loading, true);
    await h.release();
    await h.run(1);
    assert.deepEqual(titles(family.getTree()), ["Task b0", "Task b1"]);
  });

  test("a family that cannot be read shows as failed, never as the one before", async () => {
    const h = createHost({ sessions: twoFamilies(), routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.fail = "/api/session/b0";
    await follow(h, family, "b0");
    assert.equal(family.failed, true);
    assert.equal(family.getTree(), undefined);
  });

  test("a child of the family on screen keeps it, without reading it again", async () => {
    const h = createHost({ sessions: twoFamilies(), routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.requests.length = 0;
    await follow(h, family, "a1");
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Task a1"]);
    assert.equal(h.requests.length, 0);
  });

  test("two surfaces that name different families do not reload each other's away", async () => {
    const h = createHost({ sessions: twoFamilies(), routed: "a0" });
    const family = createFamily(h);
    for (let i = 0; i < 10; i++) {
      family.ensure("b0");
      family.ensure("a0");
      await h.run(1);
    }
    assert.equal(family.sessionId, "a0");
    assert.ok(h.count("/api/session/b0") <= 1, `${h.count("/api/session/b0")} reads of the other family`);
  });
});

describe("network with the panel closed", () => {
  const family100 = () => [session("m")].concat(Array.from({ length: 99 }, (_, i) => session("s" + i, "m")));
  test("no message is read, and a usage event asks for nothing", async () => {
    const h = createHost({ sessions: family100(), routed: "m" });
    const family = createFamily(h);
    await follow(h, family, "m");
    assert.equal(h.count("/message"), 0);
    assert.equal(family.getTree().children.length, 99);
    h.requests.length = 0;
    for (let i = 1; i <= 20; i++) {
      h.emit("session.usage.updated", { sessionID: "s1", cost: 0, tokens: { input: i, output: 1 } });
      await h.run(1);
    }
    assert.deepEqual(h.requests, []);
  });

  test("the tokens that came meanwhile are there once something draws them", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    family.getTree();
    h.emit("session.usage.updated", { sessionID: "a1", tokens: { input: 70, output: 7 } });
    family.wantContent();
    await h.run(1);
    assert.equal(family.getTree().children[0].tokens.input, 70);
  });

  test("usage is followed while something draws it, even where the host does not call the panel visible", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    h.active = { a1: { type: "running" } };
    const family = createFamily(h);
    await follow(h, family, "a0");
    family.wantContent();
    await h.run(1);
    family.wantContent();
    h.messages.a1 = [said("Half way")];
    h.emit("session.usage.updated", { sessionID: "a1", tokens: { input: 70, output: 7 } });
    await h.run(1);
    assert.equal(family.getTree().children[0].preview, "Half way");
    // Nobody drew that change: it is closed again.
    h.requests.length = 0;
    h.emit("session.usage.updated", { sessionID: "a1", tokens: { input: 80, output: 7 } });
    await h.run(1);
    assert.deepEqual(h.requests, []);
  });

  test("a subagent without a title is still named by its prompt", async () => {
    const h = createHost({
      sessions: [session("a0"), session("a1", "a0", { title: "New session" }), session("a2", "a0")],
      messages: { a1: [asked("Count the files")], a2: [asked("Other")] },
      routed: "a0",
    });
    const family = createFamily(h);
    await follow(h, family, "a0");
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Count the files", "Task a2"]);
    assert.equal(h.count("/message"), 1);
  });

  test("opening the panel reads prompts and replies", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], messages: { a1: [asked("Do it"), said("Done it")] }, routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.panel = "visible";
    family.ensurePolling();
    await h.run(1);
    const node = family.getTree().children[0];
    assert.equal(node.prompt, "Do it");
    assert.equal(node.preview, "Done it");
  });

  test("what a panel draws is read even where the host does not call it visible", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], messages: { a1: [asked("Do it"), said("Done it")] }, routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    family.wantContent();
    await h.run(1);
    assert.equal(family.getTree().children[0].preview, "Done it");
  });

  test("Summarize subagents reads what it needs first, and writes only in the session it was asked in", async () => {
    const options = { sessions: [session("a0"), session("a1", "a0"), session("b0")], messages: { a1: [asked("Do it"), said("Done it")] }, routed: "a0" };
    const h = createWindow(options);
    h.drawSlot("composer-strip");
    await h.run(1);
    assert.equal(h.menu.summarize.enabled(), true);
    h.menu.summarize.run();
    await h.run(1);
    assert.equal(h.inserted.length, 1);
    assert.match(h.inserted[0], /Do it[\s\S]*Done it/);

    const other = createWindow(options);
    other.drawSlot("composer-strip");
    await other.run(1);
    other.hold = "/message";
    other.menu.summarize.run();
    await other.run(0);
    other.routed = "b0";
    await other.release();
    await other.run(1);
    assert.deepEqual(other.inserted, []);
  });
});

describe("a session that waits for the user", () => {
  const waiting = async (panel) => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0", { outcome: undefined })], routed: "a0", panel });
    h.active = { a1: { type: "running" } };
    h.held.a1 = { id: "a1", busy: true, status: "busy" };
    const family = createFamily(h);
    await follow(h, family, "a0");
    assert.equal(family.getTree().children[0].status, "running");
    h.held.a1 = { id: "a1", busy: true, status: "waiting-permission" };
    h.services.Sessions.Changed.Fire(h.held.a1);
    await h.run(0);
    return { h, family };
  };
  test("shows at once with the panel closed, and stays through the server's plain 'running'", async () => {
    const { h, family } = await waiting("closed");
    assert.equal(family.getTree().children[0].status, "attention");
    assert.equal(family.stats.attention, 1);
    await h.run(2);
    assert.equal(family.getTree().children[0].status, "attention");
    assert.equal(h.count("/message"), 0);
  });
  test("goes back to running once it is answered", async () => {
    const { h, family } = await waiting("closed");
    h.held.a1 = { id: "a1", busy: true, status: "busy" };
    h.services.Sessions.Changed.Fire(h.held.a1);
    await h.run(1);
    assert.equal(family.getTree().children[0].status, "running");
  });
});

describe("answers and events that cross", () => {
  test("a subagent created while the family is being listed is not lost", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    const family = createFamily(h);
    h.hold = "parentID=a1";
    family.ensure("a0");
    await h.run(1);
    // a0's children are listed already; a1's are not.
    h.records.set("a2", session("a2", "a0"));
    h.emit("session.created", { sessionID: "a2", parentID: "a0", title: "Task a2" });
    await h.release();
    await h.run(1);
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Task a1", "Task a2"]);
  });

  test("a new subagent costs its own record, not the whole family again", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.requests.length = 0;
    h.records.set("a2", session("a2", "a0", { agent: "build" }));
    h.emit("session.created", { sessionID: "a2", parentID: "a0", title: "Task a2" });
    await h.run(0);
    assert.equal(family.getTree().children.length, 2);
    await h.run(1);
    assert.equal(family.getTree().children[1].agent, "build");
    assert.deepEqual(h.requests, ["/api/session/a2", "/api/session/active"]);
  });

  test("an older answer never replaces a newer one", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0", { title: "one" })], routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.hold = "/api/session/a1";
    h.emit("session.renamed", { sessionID: "a1" });
    await h.run(1);
    h.records.set("a1", session("a1", "a0", { title: "two" }));
    h.hold = undefined;
    h.emit("session.renamed", { sessionID: "a1" });
    await h.run(1);
    await h.release();
    await h.run(1);
    assert.deepEqual(titles(family.getTree()), ["Task a0", "two"]);
  });

  test("a run that ends while the active list is on its way stays ended", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    h.active = { a1: { type: "running" } };
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.hold = "/active";
    h.services.Server.Connected.Fire(true);
    await h.run(1);
    h.active = {};
    h.emit("session.execution.succeeded", { sessionID: "a1" });
    await h.release();
    assert.equal(family.running.a1, undefined);
  });

  test("a member marked as an Evolve reviewer leaves, also while the family is being listed", async () => {
    const mark = { evolve: { reviewer: true } };
    const h = createHost({ sessions: [session("a0"), session("a1", "a0"), session("a2", "a0")], routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    h.emit("session.metadata.updated", { sessionID: "a1", metadata: mark });
    await h.run(0);
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Task a2"]);
  });
});

describe("what is read twice, and what is not", () => {
  test("a session without a prompt is asked once, and again after it runs", async () => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0", panel: "visible" });
    const family = createFamily(h);
    h.routed = "a0";
    family.ensure("a0");
    family.ensurePolling();
    await h.run(60);
    assert.equal(h.count("a1/message?type=user"), 1);
    h.records.set("a1", session("a1", "a0", { time: { created: 1000, busy: 5000, idle: 6000 } }));
    h.messages.a1 = [asked("Now there is one")];
    h.emit("session.execution.succeeded", { sessionID: "a1" });
    await h.run(10);
    assert.equal(family.getTree().children[0].prompt, "Now there is one");
  });

  const call = (id, created, completed) => ({ type: "assistant", time: { created }, content: [{ type: "tool", id, name: "read", state: { status: completed ? "completed" : "running" }, time: { created, completed } }] });
  const history = async (count) => {
    const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
    h.messages.a1 = Array.from({ length: count }, (_, i) => call("c" + i, 1000 + i, 1001 + i));
    h.active = { a1: { type: "running" } };
    const family = createFamily(h);
    await follow(h, family, "a0");
    family.wantTools("a1");
    await h.run(1);
    return { h, family };
  };
  const end = async (h, family) => {
    h.active = {};
    h.emit("session.execution.succeeded", { sessionID: "a1" });
    await h.run(1);
    h.requests.length = 0;
    family.wantTools("a1");
    await h.run(1);
  };
  test("the history read while a session ran is not read again from the start", async () => {
    const { h, family } = await history(200);
    assert.equal(Object.keys(family.tools.a1.calls).length, 200);
    for (let i = 200; i < 230; i++) {
      h.messages.a1.push(call("c" + i, 1000 + i, 1001 + i));
    }
    await end(h, family);
    assert.equal(Object.keys(family.tools.a1.calls).length, 230);
    assert.ok(h.count("/message") <= 2, `${h.count("/message")} pages`);
  });
  test("a session that ran again while nothing drew it is read again, down to where it was", async () => {
    const { h, family } = await history(60);
    await end(h, family);
    assert.equal(h.count("/message"), 1);
    h.emit("session.execution.started", { sessionID: "a1" });
    await h.run(1);
    h.messages.a1.push(call("again", 9000, 9500));
    h.records.set("a1", session("a1", "a0", { time: { created: 1000, busy: 8900, idle: 9600 } }));
    h.emit("session.execution.succeeded", { sessionID: "a1" });
    await h.run(1);
    family.wantTools("a1");
    await h.run(1);
    assert.deepEqual(family.tools.a1.calls.again, [9000, 9500]);
    h.requests.length = 0;
    family.wantTools("a1");
    await h.run(1);
    assert.deepEqual(h.requests, []);
  });
  test("a call that was still open is followed down to where it is", async () => {
    const { h, family } = await history(0);
    h.messages.a1 = Array.from({ length: 100 }, (_, i) => call("c" + i, 1000 + i, i === 10 ? undefined : 1001 + i));
    family.tools = {};
    family.wantTools("a1");
    await h.run(1);
    h.messages.a1[10] = call("c10", 1010, 9000);
    await end(h, family);
    assert.deepEqual(family.tools.a1.calls.c10, [1010, 9000]);
  });

  test("a side chat opened a moment ago is still there after going to another family and back", async () => {
    const h = createHost({ sessions: twoFamilies(), routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    const side = session("side", undefined, { title: "Side", metadata: { sidechat: { parent: "a0", asked: "why?" } } });
    h.records.set("side", side);
    h.emit("session.metadata.updated", { sessionID: "side", metadata: side.metadata, title: "Side" });
    await follow(h, family, "b0");
    await follow(h, family, "a0");
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Task a1", "Side"]);
  });

  test("side chats older than the 200 newest sessions still join", async () => {
    const side = session("side", undefined, { title: "Side", time: { created: 1500 }, metadata: { sidechat: { parent: "a0", asked: "why?" } } });
    const newer = Array.from({ length: 450 }, (_, i) => session("x" + i, undefined, { time: { created: 5000 + i } }));
    const older = Array.from({ length: 900 }, (_, i) => session("y" + i, undefined, { time: { created: 1 + i / 1000 } }));
    const h = createHost({ sessions: [session("a0"), side].concat(newer, older), routed: "a0" });
    const family = createFamily(h);
    await follow(h, family, "a0");
    assert.deepEqual(titles(family.getTree()), ["Task a0", "Side"]);
    // It stops at the page that is older than the family.
    assert.equal(h.count("cursor=false_"), 2);
  });
});

test("the activity follows a language change", async () => {
  const running = { type: "assistant", time: { created: 2000 }, content: [{ type: "tool", id: "t", name: "read", state: { status: "running", input: { path: "a.js" } }, time: { created: 2000 } }] };
  const h = createHost({ sessions: [session("a0"), session("a1", "a0")], messages: { a1: [running] }, routed: "a0", panel: "visible" });
  h.active = { a1: { type: "running" } };
  const family = createFamily(h);
  family.ensure("a0");
  family.ensurePolling();
  await h.run(1);
  assert.equal(family.getTree().children[0].activity, "Reading · a.js");
  h.locale = "es";
  assert.equal(family.getTree().children[0].activity, `${require("../locales/es.json")["activity.active.read"]} · a.js`);
});

test("the tree is the same object until its data changes", async () => {
  const h = createHost({ sessions: [session("a0"), session("a1", "a0")], routed: "a0" });
  const family = createFamily(h);
  await follow(h, family, "a0");
  const tree = family.getTree();
  family.changed.Fire();
  assert.equal(family.getTree(), tree);
  h.emit("session.execution.started", { sessionID: "a1" });
  assert.notEqual(family.getTree(), tree);
  assert.equal(Model.find(family.getTree(), "a1").status, "running");
});