// The real window (init.js, view.js, family.js) on a fake host: the camera, what a frame costs, the clock, auto-open.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const { createWindow, find, strings, session, said } = require("./support/host");

const SIZE = { width: 620, height: 800 };
async function opened(count, extra = {}) {
  const sessions = [session("m")].concat(Array.from({ length: count }, (_, i) => session("s" + i, "m")));
  const h = createWindow({ sessions, routed: "m", panel: "visible", ...extra });
  h.drawPanel(SIZE);
  await h.run(1);
  h.drawPanel(SIZE);
  await h.run(1);
  h.drawPanel(SIZE);
  return h;
}
const surface = (root) => find(root, (n) => n.type === "surface")[0].props;
const layer = (root) => find(root, (n) => n.type === "box" && n.props.key === "card-layer")[0].props.pin;
const zoomOf = (root) => find(root, (n) => n.type === "text" && n.args[0] === "{1}%")[0].args[2];
const press = (root, label) => find(root, (n) => n.type === "iconButton" && n.props.label === label)[0].props.onPress();
const redraw = async (h, size = SIZE) => {
  await h.run(0);
  return h.drawPanel(size);
};
async function drag(h, dx, dy, steps = 10) {
  let root = h.drawPanel(SIZE);
  surface(root).onPointerDown({ button: "left", x: 300, y: 300 });
  for (let i = 1; i <= steps; i++) {
    surface(root).onPointerMove({ buttons: 1, x: 300 + (dx * i) / steps, y: 300 + (dy * i) / steps });
    root = await redraw(h);
  }
  return root;
}

describe("camera", () => {
  test("a drag leaves the graph where the reader put it, even with no whole card on screen", async () => {
    const h = await opened(8);
    let root = h.drawPanel(SIZE);
    for (let i = 0; i < 6; i++) {
      press(root, "Zoom in");
      root = await redraw(h);
    }
    assert.ok(zoomOf(root) >= 150);
    let last = layer(root);
    surface(root).onPointerDown({ button: "left", x: 300, y: 300 });
    let moved = 0;
    for (let i = 1; i <= 60; i++) {
      surface(root).onPointerMove({ buttons: 1, x: 300 - i * 5, y: 300 - i * 5 });
      root = await redraw(h);
      const now = layer(root);
      // Each step moves by exactly the pointer's 5 points, or stops at the clamp.
      for (const side of ["left", "top"]) {
        const step = now[side] - last[side];
        assert.ok(Math.abs(step + 5) < 0.01 || Math.abs(step) < 0.01, `jumped ${step} at step ${i}`);
        moved += Math.abs(step);
      }
      last = now;
    }
    assert.ok(moved > 200);
  });

  test("Alt + wheel keeps the point under the pointer in place on a graph that fits", async () => {
    const h = await opened(1);
    let root = h.drawPanel(SIZE);
    press(root, "Zoom out");
    root = await redraw(h);
    press(root, "Zoom out");
    root = await redraw(h);
    const k0 = zoomOf(root) / 100;
    const p0 = layer(root);
    const at = { x: p0.left + 40, y: p0.top + 30 };
    surface(root).onScroll({ alt: true, dx: 0, dy: -100, ...at });
    root = await redraw(h);
    const p1 = layer(root);
    const k1 = Math.exp(-0.15) * k0;
    assert.ok(Math.abs((at.x - p1.left) / k1 - (at.x - p0.left) / k0) < 1.5, "x moved");
    assert.ok(Math.abs((at.y - p1.top) / k1 - (at.y - p0.top) / k0) < 1.5, "y moved");
  });

  test("Alt + wheel at x or y = 0 zooms at that edge, not the viewport centre", async () => {
    for (const at of [{ x: 0, y: 120 }, { x: 120, y: 0 }, { x: 0, y: 0 }]) {
      const h = await opened(1);
      let root = h.drawPanel(SIZE);
      press(root, "Zoom out");
      root = await redraw(h);
      press(root, "Zoom out");
      root = await redraw(h);
      const k0 = zoomOf(root) / 100;
      const p0 = layer(root);
      surface(root).onScroll({ alt: true, dx: 0, dy: -100, ...at });
      root = await redraw(h);
      const p1 = layer(root);
      const k1 = Math.exp(-0.15) * k0;
      assert.ok(Math.abs((at.x - p1.left) / k1 - (at.x - p0.left) / k0) < 1.5, "x moved at " + JSON.stringify(at));
      assert.ok(Math.abs((at.y - p1.top) / k1 - (at.y - p0.top) / k0) < 1.5, "y moved at " + JSON.stringify(at));
    }
  });

  test("a card that appears during a drag is brought into view after the release", async () => {
    const h = await opened(2);
    let root = await drag(h, -400, -500);
    const before = layer(root);
    h.records.set("new", session("new", "m", { time: { created: 9000 } }));
    h.emit("session.created", { sessionID: "new", parentID: "m", title: "Fresh" });
    root = await redraw(h);
    assert.deepEqual(layer(root), before);
    surface(root).onPointerUp();
    root = await redraw(h);
    assert.ok(strings(root).includes("Fresh"));
    assert.notDeepEqual(layer(root), before);
  });
});

test("a resize inside one 8pt bucket still derives the layout for the exact width", async () => {
  const sessions = [session("m")].concat(Array.from({ length: 4 }, (_, i) => session("s" + i, "m")));
  const h = createWindow({ sessions, routed: "m", panel: "visible" });
  h.drawPanel({ width: 537, height: 800 });
  await h.run(1);
  const at537 = zoomOf(h.drawPanel({ width: 537, height: 800 }));
  const at538 = zoomOf(h.drawPanel({ width: 538, height: 800 }));
  // A fresh render at 538 gives the layout the exact width calls for.
  const fresh = createWindow({ sessions, routed: "m", panel: "visible" });
  fresh.drawPanel({ width: 538, height: 800 });
  await fresh.run(1);
  const direct538 = zoomOf(fresh.drawPanel({ width: 538, height: 800 }));
  assert.ok(at537 !== direct538, "the layout changes across this threshold");
  assert.equal(at538, direct538, "a 1pt resize must not keep the old layout");
});

describe("what a frame costs", () => {
  test("a drag builds no card, no header, no strip and no badge", async () => {
    const h = await opened(30, {});
    h.records.set("s0", session("s0", "m", { outcome: "failed" }));
    h.emit("session.execution.failed", { sessionID: "s0" });
    await h.run(1);
    const frame = () => (h.drawPanel(SIZE), h.drawSlot("composer-strip"), h.drawSlot("titlebar-badge"));
    frame();
    await drag(h, 6, 6, 1);
    frame();
    const builds = { ...h.builds };
    h.worded = 0;
    await drag(h, 20, 20, 10);
    frame();
    assert.equal(h.worded, 0);
    const grown = Object.keys(h.builds).filter((key) => h.builds[key] !== builds[key]);
    assert.deepEqual(grown, ["panel"]);
  });

  test("a poll that changes one session rebuilds one card", async () => {
    const h = await opened(12);
    const builds = { ...h.builds };
    h.emit("session.usage.updated", { sessionID: "s3", tokens: { input: 5000, output: 10 } });
    await redraw(h);
    const cards = Object.keys(h.builds).filter((key) => key.startsWith("memo:card:") && h.builds[key] !== builds[key]);
    assert.deepEqual(cards, ["memo:card:s3"]);
  });

  test("with the panel closed nothing waits for its turn, even while a subagent runs", async () => {
    const h = createWindow({ sessions: [session("m"), session("s0", "m")], routed: "m" });
    h.active = { s0: { type: "running" } };
    h.drawSlot("composer-strip");
    await h.run(5);
    assert.equal(h.drawSlot("composer-strip") !== null, true);
    assert.equal(h.waiting(), 0);
  });

  test("the clock ticks only while a running family is drawn", async () => {
    const h = await opened(2);
    const still = h.builds.panel;
    for (let i = 0; i < 5; i++) {
      await h.run(1);
      h.drawPanel(SIZE);
    }
    assert.equal(h.builds.panel, still);
    h.active = { s1: { type: "running" } };
    h.emit("session.execution.started", { sessionID: "s1" });
    await redraw(h);
    const before = h.builds.panel;
    for (let i = 0; i < 5; i++) {
      await h.run(1);
      h.drawPanel(SIZE);
    }
    assert.ok(h.builds.panel - before >= 4);
  });
});

test("the panel shows its session's family or that it is loading, never another's", async () => {
  const h = createWindow({ sessions: [session("a0"), session("a1", "a0"), session("b0"), session("b1", "b0")], routed: "a0", panel: "visible" });
  h.drawPanel(SIZE);
  await h.run(1);
  assert.ok(strings(h.drawPanel(SIZE)).includes("Task a1"));
  h.hold = "/api/session";
  h.routed = "b0";
  // The very first frame, before anything was asked.
  assert.ok(!strings(h.drawPanel(SIZE)).some((s) => s.startsWith("Task a")));
  assert.deepEqual(h.mentions.subagents.query("", { sessionId: "b0" }), []);
  await h.run(1);
  assert.ok(!strings(h.drawPanel(SIZE)).some((s) => s.startsWith("Task a")));
  assert.equal(h.drawSlot("composer-strip"), null);
  await h.release();
  await h.run(1);
  assert.ok(strings(h.drawPanel(SIZE)).includes("Task b1"));
});

test("a language change reaches the cards", async () => {
  const h = await opened(1, { messages: { s0: [said("ok")] } });
  assert.ok(strings(h.drawPanel(SIZE)).includes("Done"));
  h.locale = "es";
  h.services.I18n.Changed.Fire();
  const text = strings(await redraw(h));
  assert.ok(text.includes(require("../locales/es.json")["state.done"]));
  assert.ok(!text.includes("Done"));
});

test("cards stand on a solid base: nothing behind them shows through", async () => {
  for (const dark of [false, true]) {
    const h = await opened(3, { prefs: { fold: true }, dark });
    const root = h.drawPanel(SIZE);
    const base = (key) => find(root, (n) => n.props && n.props.key === key)[0].props;
    const solid = dark ? "surface-1" : "bg-base";
    assert.equal(base("at:card:m").fill, solid);
    assert.equal(base("at:card:m").gradient, undefined);
    assert.equal(base("at:card:m").shadow, "raised");
    assert.equal(base("card:m").opacity, undefined);
    assert.equal(base("card:m").fill, undefined);
    assert.equal(base("card:m").gradient.length, 2);
    assert.equal(base("fold:m").fill, solid);
    assert.ok(find(root, (n) => n.type === "row" && n.props.fill === "status-success-bg").length > 0);
  }
  const open = await opened(1);
  const done = find(open.drawPanel(SIZE), (n) => n.props && n.props.key === "card:s0")[0].props;
  assert.equal(done.opacity, undefined);
  assert.equal(done.gradient, undefined);
});

describe("opening by itself", () => {
  const burst = async (events, records = []) => {
    const h = createWindow({ sessions: [session("m")].concat(records), routed: "m" });
    h.drawSlot("composer-strip");
    await h.run(1);
    events.forEach((data) => h.emit("session.created", data));
    await h.run(2);
    return h.opened;
  };
  const reviewer = session("r", "m", { metadata: { evolve: { reviewer: true } } });
  test("a reviewer last in a burst does not hide the real subagent before it", async () => {
    assert.deepEqual(await burst([{ id: "s", sessionID: "s", parentID: "m" }, { id: "r", sessionID: "r", parentID: "m" }], [reviewer, session("s", "m")]), ["tasks"]);
  });
  test("a reviewer alone opens nothing", async () => {
    assert.deepEqual(await burst([{ id: "r", sessionID: "r", parentID: "m" }], [reviewer]), []);
  });
});