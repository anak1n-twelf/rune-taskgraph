// View tests: `@opencode/ui` is replaced by a recorder, so a render is a plain tree of { type, args } to search.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const ui = new Proxy({}, {
  get: (_, type) =>
    type === "each" ? (rows, _key, _version, build) => rows.map(build) :
    (type === "surface" || type === "canvas" || type === "virtualList" ? undefined : (...args) => ({ type, args })),
});
const load = Module._load;
Module._load = function (request, ...rest) {
  return request === "@opencode/ui" ? ui : load.call(this, request, ...rest);
};
const never = new Promise(() => {});
globalThis.task = { spawn: (fn, ...args) => void fn(...args), wait: () => never, defer: () => {}, delay: () => {} };
const Model = require("../model");
const View = require("../view");
const words = require("../locales/en.json");

const signal = () => ({ Connect() {}, Fire() {}, Version: () => 0 });
const NAMES = { "deepseek-v4.1-flash": { modelName: "DeepSeek V4.1 Flash", providerName: "OpenCode Go" } };

function setup(mode, running = {}, extra = {}) {
  const calls = [];
  const asked = [];
  const services = {
    Images: { FromSvg: () => 1, Release() {} },
    Theme: { Current: () => ({ id: "t" }), Resolve: () => "#000000ff", IsDark: () => false, Changed: signal() },
    I18n: { Locale: () => ({ id: "en" }), Date: () => "10:32", T: (k) => k, Changed: signal() },
    System: { Now: () => 5000, CopyText() {} },
    Toast: { Success() {} },
    Models: { Get: (provider, id) => NAMES[id] ?? {}, Changed: signal() },
  };
  const session = (id, parentID, extra) => ({ id, parentID, title: "Task " + id, agent: "explore", time: { created: 1000, idle: 4000 }, ...extra });
  const infos = {
    ses_0: session("ses_0", undefined, { model: { id: "opus", providerID: "claude-agent", variant: "medium" } }),
    ses_1: session("ses_1", "ses_0", { model: { id: "deepseek-v4.1-flash", providerID: "opencode-go", variant: "high" } }),
    ses_2: session("ses_2", "ses_0", extra),
  };
  const tree = Model.buildTaskTree({ root: infos.ses_0, sessions: [infos.ses_1, infos.ses_2], running, summaries: {} });
  const family = {
    id: 1, version: 1, timingVersion: 1, infos, root: infos.ses_0, running, prompts: {}, details: {}, sessionId: "ses_0",
    rounds: {}, tools: {}, wantRounds() {}, wantTools: (id) => asked.push(id),
    getTree: () => tree, stats: Model.collectStats(tree, false), ensurePolling() {}, wantContent() {}, refresh() {},
  };
  const view = View.new({
    ctx: { GetService: (n) => services[n], CreateSignal: signal, Disposing: signal() },
    families: { changed: signal(), timing: signal(), dropped: signal(), of: () => family, find: () => family },
    t: (key, args) => (words[key] ?? words[key + ".other"] ?? key).replace(/\{\{(\w+)\}\}/g, (_, k) => args?.[k] ?? ""),
    prefs: { Get: () => ({ mode, fold: false, autofit: true }), Set() {}, Version: () => 0 },
    uiChanged: signal(),
    openNode: (id) => calls.push(["node", id]),
    openDetail: (id) => calls.push(["detail", id]),
    openTranscript: (id) => calls.push(["transcript", id]),
    openPrompt() {}, openTasks() {}, panelId: "tasks",
  });
  const host = { Memo: (key, version, build) => build(), Size: () => ({ width: 620, height: 800 }) };
  const draw = (name, props) => view[name](new Proxy(host, { get: (t, k) => t[k] ?? (() => undefined) }), props);
  return { calls, draw, asked, family, view };
}

function walk(node, visit) {
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, visit));
  } else if (typeof node === "object" && node !== null) {
    visit(node);
    Object.values(node).forEach((n) => walk(n, visit));
  }
}
const pressables = (root, label) => {
  const out = [];
  walk(root, (n) => typeof n.onPress === "function" && n.label === label && out.push(n));
  return out;
};
const strings = (root) => {
  const out = [];
  walk(root, (n) => n.type === "text" && out.push(n.args[n.args.length - 1]));
  return out;
};

const helps = (root) => {
  const out = [];
  walk(root, (n) => typeof n.help === "string" && out.push(n.help));
  return out;
};

for (const mode of ["graph", "tree", "time"]) {
  describe(mode, () => {
    test("a press on a subagent shows its detail; the arrow button opens its conversation", () => {
      const { calls, draw } = setup(mode);
      const root = draw("panel", { sessionId: "ses_0", width: 620, height: 800 });
      const card = pressables(root, "Task ses_1");
      assert.equal(card.length, 1);
      card[0].onPress();
      // The main session is the one on screen: only the two subagents carry the button.
      const open = pressables(root, words["detail.open"]);
      assert.equal(open.length, 2);
      open[0].onPress();
      assert.deepEqual(calls, [["detail", "ses_1"], ["node", "ses_1"]]);
    });

    test("every node names its model: the catalog's name, else the id, and nothing when unknown", () => {
      const { draw } = setup(mode);
      const root = draw("panel", { sessionId: "ses_0", width: 620, height: 800 });
      // The timeline keeps the model in each row's tooltip, after the title.
      const text = mode === "time" ? helps(root).map((s) => s.replace(/^Task \w+ · [^·]+ · /, "")) : strings(root);
      assert.ok(text.includes("DeepSeek V4.1 Flash · high"));
      assert.ok(text.includes("opus · medium"));
      assert.equal(text.filter((s) => / · (high|medium)$/.test(s)).length, 2);
      assert.ok(!text.some((s) => /undefined|null/.test(String(s))));
    });
  });
}

test("the detail popover opens the conversation, unless it is the one on screen", () => {
  const { calls, draw } = setup("graph");
  const button = (data) => {
    const out = [];
    walk(draw("detail", { data }), (n) => n.text === words["detail.open"] && out.push(n));
    return out;
  };
  button({ id: "ses_1" })[0].onPress();
  assert.deepEqual(calls, [["transcript", "ses_1"]]);
  assert.equal(button({ id: "ses_0", current: true }).length, 0);
});

test("the detail popover names model and provider", () => {
  const { draw } = setup("graph");
  const text = strings(draw("detail", { data: { id: "ses_1" } }));
  assert.ok(text.includes("DeepSeek V4.1 Flash · high"));
  assert.ok(text.includes("OpenCode Go"));
});

describe("timeline", () => {
  const bars = (root, max) => {
    const out = [];
    walk(root, (n) => n.pin && typeof n.w === "number" && out.push(n.pin.left + n.w));
    assert.ok(out.length > 0);
    assert.ok(out.every((right) => right <= max + 0.01), `${Math.max(...out)} > ${max}`);
  };
  test("bars stay inside the panel at every width", () => {
    for (const width of [260, 360, 619, 620, 1000]) {
      const { draw } = setup("time");
      bars(draw("panel", { sessionId: "ses_0", width, height: 800 }), width >= 620 ? width - 32 - 210 - 156 : width - 32);
    }
  });

  test("reads no tool calls: the rows do not show them", () => {
    const { draw, asked } = setup("time");
    draw("panel", { sessionId: "ses_0", width: 360, height: 800 });
    assert.deepEqual(asked, []);
  });

  const fills = (root) => {
    const out = [];
    walk(root, (n) => n.pin && n.fill && n.fill !== "border-weak" && out.push(n.fill));
    return out;
  };
  test("a running subagent grows in the accent colour, one that waits for you in amber", () => {
    const live = { time: { created: 1000, busy: 1000 } };
    const draw = (running) => fills(setup("time", running, live).draw("panel", { sessionId: "ses_0", width: 360, height: 800 }));
    assert.deepEqual(draw({ ses_2: true }), ["icon-weaker", "icon-weaker", "accent"]);
    assert.deepEqual(draw({ ses_2: "attention" }), ["icon-weaker", "icon-weaker", "status-warning"]);
  });

  test("a session at work now shows as finished in an older batch", () => {
    // The main session runs; both subagents ended.
    const { draw } = setup("time", { ses_0: true });
    const root = draw("panel", { sessionId: "ses_0", width: 360, height: 800 });
    const loaders = [];
    walk(root, (n) => n.type === "loader" && loaders.push(n));
    assert.equal(loaders.length, 0);
  });
});

test("the panel camera state stays acyclic for the host object model", () => {
  const { draw, view } = setup("graph");
  draw("panel", { sessionId: "ses_0", width: 620, height: 800 });
  draw("panel", { sessionId: "ses_0", width: 620, height: 800 });
  // The official runtime rejects assigning objects that contain a circular value.
  assert.doesNotThrow(() => JSON.stringify(view._state));
  const cams = Object.values(view._state.cameras);
  assert.equal(cams.length, 1);
  assert.equal(typeof cams[0].last, "number");
  assert.ok(Object.values(cams[0].panels).every((id) => typeof id === "number"));
});
