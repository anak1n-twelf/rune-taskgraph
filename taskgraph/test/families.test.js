// Several families at once: two panels side by side, going from one session to another, and what is kept of each.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { createHost, createFamilies, createWindow, find, strings, session, said, asked } = require("./support/host");

const two = () => [session("a0"), session("a1", "a0"), session("a2", "a1"), session("b0"), session("b1", "b0")];
const tasks = (root) => strings(root).filter((s) => s.startsWith("Task "));
/** Draws both panels every quarter of a second, as a busy window would. */
async function live(h, ids, seconds) {
  let roots;
  for (let t = 0; t <= seconds; t += 0.25) {
    roots = ids.map((id) => h.drawPanelOf(id));
    await h.run(0.25);
  }
  return roots;
}
const surface = (root) => find(root, (n) => n.type === "surface")[0].props;
const layer = (root) => find(root, (n) => n.type === "box" && n.props.key === "card-layer")[0].props.pin;

describe("two panels with sessions of different families", () => {
  test("each shows its own, and neither is read again", async () => {
    const h = createWindow({ sessions: two(), routed: "a0", panel: "visible", messages: { a1: [asked("Do A"), said("Did A")], b1: [asked("Do B"), said("Did B")] } });
    let [a, b] = await live(h, ["a0", "b0"], 3);
    h.requests.length = 0;
    [a, b] = await live(h, ["a0", "b0"], 60);
    assert.ok(tasks(a).includes("Task a1") && !tasks(a).some((s) => s.startsWith("Task b")));
    assert.ok(tasks(b).includes("Task b1") && !tasks(b).some((s) => s.startsWith("Task a")));
    assert.ok(strings(a).includes("Did A") && strings(b).includes("Did B"));
    assert.deepEqual([...new Set(h.requests)], ["/api/session/active"]);
  });

  test("each follows its own events, and only its own is drawn again", async () => {
    const h = createWindow({ sessions: two(), routed: "a0", panel: "visible" });
    await live(h, ["a0", "b0"], 3);
    const builds = { ...h.builds };
    h.records.set("b2", session("b2", "b0"));
    h.emit("session.created", { sessionID: "b2", parentID: "b0", title: "Task b2" });
    const [a, b] = await live(h, ["a0", "b0"], 2);
    assert.ok(tasks(b).includes("Task b2"));
    assert.ok(!tasks(a).includes("Task b2"));
    assert.equal(h.builds["a0/panel"], builds["a0/panel"]);
  });

  test("one that cannot be read says so, and the other is not touched; Retry reads only that one", async () => {
    const h = createWindow({ sessions: two(), routed: "a0", panel: "visible" });
    h.fail = "/api/session/b0";
    let [a, b] = await live(h, ["a0", "b0"], 20);
    assert.ok(tasks(a).includes("Task a1"));
    assert.ok(strings(b).includes(require("../locales/en.json")["error.body"]));
    assert.deepEqual(tasks(b), []);
    assert.equal(h.count("/api/session/b0"), 1);
    h.fail = undefined;
    h.requests.length = 0;
    find(b, (n) => n.type === "button")[0].props.onPress();
    [a, b] = await live(h, ["a0", "b0"], 3);
    assert.ok(tasks(b).includes("Task b1"));
    assert.ok(tasks(a).includes("Task a1"));
    assert.equal(h.count("/api/session/a0"), 0);
  });

  test("each has a camera of its own", async () => {
    const h = createWindow({ sessions: two(), routed: "a0", panel: "visible" });
    let [a, b] = await live(h, ["a0", "b0"], 3);
    const before = [layer(a), layer(b)];
    surface(a).onPointerDown({ button: "left", x: 300, y: 300 });
    surface(a).onPointerMove({ buttons: 1, x: 340, y: 330 });
    surface(a).onPointerUp({});
    [a, b] = await live(h, ["a0", "b0"], 1);
    assert.deepEqual(layer(a), { left: before[0].left + 40, top: before[0].top + 30 });
    assert.deepEqual(layer(b), before[1]);
  });

  test("a panel beside the routed session stops being polled once it closes", async () => {
    const h = createWindow({ sessions: two(), routed: "a0", panel: "visible" });
    h.active = { b1: { type: "running" } };
    await live(h, ["a0", "b0"], 6);
    h.requests.length = 0;
    await live(h, ["a0"], 60);
    assert.ok(h.count("b1/message") <= 3, `${h.count("b1/message")} reads`);
  });
});

test("two sessions of one family asked for at once end in one family", async () => {
  const h = createHost({ sessions: two(), routed: "a0" });
  const families = createFamilies(h);
  families.of("a0");
  families.of("a2");
  await h.run(2);
  assert.equal(families.of("a0"), families.of("a2"));
  assert.equal(families.of("a2").getTree().id, "a0");
});

test("a session its family does not list still shows that family", async () => {
  const h = createHost({ sessions: two().concat(session("r", "a0", { metadata: { evolve: { reviewer: true } } })), routed: "a0" });
  const families = createFamilies(h);
  families.of("a0");
  families.of("r");
  await h.run(5);
  h.requests.length = 0;
  for (let i = 0; i < 10; i++) {
    assert.equal(families.of("r").getTree().id, "a0");
    assert.equal(families.of("a0").getTree().id, "a0");
    await h.run(1);
  }
  assert.deepEqual(h.requests, []);
});

describe("going from one session to another", () => {
  const go = async (h, families, id) => {
    h.routed = id;
    for (let i = 0; i < 4; i++) {
      families.of(id);
      await h.run(1);
    }
  };
  test("only a few unseen families are kept, and they ask for nothing", async () => {
    const all = Array.from({ length: 10 }, (_, i) => [session("r" + i), session("c" + i, "r" + i)]).flat();
    const h = createHost({ sessions: all, routed: "r0" });
    const families = createFamilies(h);
    for (let i = 0; i < 10; i++) {
      await go(h, families, "r" + i);
    }
    const kept = Array.from({ length: 10 }, (_, i) => "r" + i).filter((id) => families.find(id));
    assert.ok(kept.length <= 5 && kept.includes("r8") && kept.includes("r9"), kept.join());
    h.requests.length = 0;
    h.emit("session.execution.started", { sessionID: "c8" });
    await h.run(2);
    assert.deepEqual(h.requests, []);
    // It changed while nobody looked: it is read again when somebody does.
    await go(h, families, "r8");
    assert.equal(families.of("r8").getTree().children.length, 1);
    assert.ok(h.count("/api/session/r8") > 0);
  });

  test("side chats: one list page where there is no more, and none again inside the family", async () => {
    const h = createHost({ sessions: two(), routed: "a0" });
    // The server names a next page even after the last one.
    h.cursorAlways = true;
    const families = createFamilies(h);
    await go(h, families, "a0");
    assert.equal(h.count("archived="), 2);
    assert.equal(h.count("cursor="), 0);
    h.requests.length = 0;
    for (const id of ["a1", "a2", "a0", "a1"]) {
      await go(h, families, id);
    }
    assert.deepEqual(h.requests, []);
  });

  test("two families read at once share the lists", async () => {
    const h = createHost({ sessions: two(), routed: "a0" });
    const families = createFamilies(h);
    families.of("a0");
    families.of("b0");
    await h.run(2);
    assert.equal(h.count("archived="), 2);
  });
});

describe("a panel on the tab's root while its subagent is on screen", () => {
  const size = { width: 620, height: 800 };
  test("shows its own family while the strip follows the subagent's; neither is read again", async () => {
    const h = createWindow({
      sessions: two(),
      routed: "b1",
      panel: { a0: "visible", b0: "closed", b1: "closed" },
      messages: { a1: [asked("Do A"), said("Did A")], b1: [asked("Do B"), said("Did B")] },
    });
    const draw = () => ({ panel: h.drawPanelOf("a0", size), strip: h.drawSlot("composer-strip", "b1") });
    let out;
    for (let i = 0; i < 20; i++) {
      out = draw();
      await h.run(0.25);
    }
    out = draw();
    assert.ok(tasks(out.panel).includes("Task a1") && !tasks(out.panel).some((s) => s.startsWith("Task b")));
    assert.ok(strings(out.panel).includes("Did A") && !strings(out.panel).includes("Did B"));
    assert.ok(out.strip !== null && strings(out.strip).some((s) => s.includes("1 subagent")), JSON.stringify(strings(out.strip)));
    h.requests.length = 0;
    for (let i = 0; i < 60 * 4; i++) {
      draw();
      await h.run(0.25);
    }
    assert.deepEqual([...new Set(h.requests)], ["/api/session/active"]);
  });

  test("two panels of different families both work, and only the one whose family changed is built again", async () => {
    const h = createWindow({ sessions: two(), routed: "b1", panel: { a0: "visible", b0: "visible" } });
    let a;
    let b;
    for (let i = 0; i < 12; i++) {
      a = h.drawPanelOf("a0", size);
      b = h.drawPanelOf("b0", size);
      await h.run(0.25);
    }
    assert.ok(tasks(a).includes("Task a1") && !tasks(a).some((s) => s.startsWith("Task b")));
    assert.ok(tasks(b).includes("Task b1") && !tasks(b).some((s) => s.startsWith("Task a")));
    const built = h.builds["b0/panel"];
    h.records.set("a2", session("a2", "a0", { title: "Task a2" }));
    h.emit("session.created", { sessionID: "a2", parentID: "a0", title: "Task a2" });
    for (let i = 0; i < 8; i++) {
      a = h.drawPanelOf("a0", size);
      b = h.drawPanelOf("b0", size);
      await h.run(0.25);
    }
    assert.ok(tasks(a).includes("Task a2"));
    assert.ok(!tasks(b).some((s) => s.startsWith("Task a")));
    assert.equal(h.builds["b0/panel"], built);
  });

  test("a family that fails to load leaves the other panel working; its Retry reads only it", async () => {
    const h = createWindow({ sessions: two(), routed: "b1", panel: { a0: "visible", b0: "visible" }, messages: { a1: [asked("Do A"), said("Did A")] } });
    h.fail = "/api/session/b0";
    let a;
    let b;
    for (let i = 0; i < 16; i++) {
      a = h.drawPanelOf("a0", size);
      b = h.drawPanelOf("b0", size);
      await h.run(0.25);
    }
    assert.ok(tasks(a).includes("Task a1") && strings(a).includes("Did A"));
    assert.deepEqual(tasks(b), []);
    assert.ok(strings(b).includes(require("../locales/en.json")["error.body"]));
    assert.equal(h.count("/api/session/b0"), 1);
    h.fail = undefined;
    h.requests.length = 0;
    find(b, (n) => n.type === "button")[0].props.onPress();
    for (let i = 0; i < 12; i++) {
      a = h.drawPanelOf("a0", size);
      b = h.drawPanelOf("b0", size);
      await h.run(0.25);
    }
    assert.ok(tasks(b).includes("Task b1"));
    assert.equal(h.count("/api/session/a0"), 0);
  });

  test("list pages are read only when a list has more pages, and never again inside the family", async () => {
    const root = session("a0", undefined, { time: { created: 1000, idle: 4000 } });
    const child = session("a1", "a0", { time: { created: 1001, idle: 4000 } });
    const newer = Array.from({ length: 205 }, (_, i) => session("n" + i, undefined, { time: { created: 5000 + i } }));
    const archived = Array.from({ length: 205 }, (_, i) => session("z" + i, undefined, { archived: true, time: { created: 6000 + i } }));
    const h = createWindow({ sessions: [root, child].concat(newer, archived), routed: "a0" });
    h.drawSlot("composer-strip");
    await h.run(2);
    assert.equal(h.count("archived="), 2);
    assert.equal(h.count("cursor="), 2);
    assert.equal(h.count("archived=") + h.count("cursor="), 4);
    h.requests.length = 0;
    for (const id of ["a1", "a0", "a1"]) {
      h.routed = id;
      for (let i = 0; i < 4; i++) {
        h.drawSlot("composer-strip", id);
        await h.run(1);
      }
    }
    assert.deepEqual(h.requests, []);
  });
});
