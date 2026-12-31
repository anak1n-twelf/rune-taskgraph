// Pure-module tests: they run in plain Node (`npm test`) and never load the host.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const Text = require("../text");
const Model = require("../model");
const Graph = require("../graph");
const Activity = require("../activity");

const session = (id, parentID, extra) => ({ id, parentID, title: id, time: { created: Number(id.replace(/\D/g, "")) || 0 }, ...extra });

function tree(extra) {
  return Model.buildTaskTree({
    root: session("ses_0"),
    sessions: [session("ses_1", "ses_0"), session("ses_2", "ses_0"), session("ses_3", "ses_1")],
    running: { ses_2: true },
    summaries: {},
    ...extra,
  });
}

describe("text", () => {
  test("stripTag removes every block, case-insensitively, and keeps the rest", () => {
    const s = "a<System-Reminder x=1>hidden</system-reminder>b<system-reminder>more</SYSTEM-REMINDER>c";
    assert.equal(Text.squash(Text.stripTag(s, "system-reminder")), "a b c");
  });

  test("stripTag leaves a longer tag name and an unclosed tag alone", () => {
    assert.equal(Text.stripTag("x<background-resultx>y</background-resultx>", "background-result"), "x<background-resultx>y</background-resultx>");
    assert.equal(Text.stripTag("x<system-reminder>never closed", "system-reminder"), "x<system-reminder>never closed");
  });

  test("clip cuts by code points and ends with an ellipsis", () => {
    assert.equal(Text.clip("abcdef", 10), "abcdef");
    assert.equal(Text.clip("abcdef", 4), "abc…");
    assert.equal(Text.len(Text.clip("😀😀😀😀😀", 3)), 3);
  });

  test("cleanPrompt drops reminders and squashes whitespace", () => {
    assert.equal(Model.cleanPrompt("  do\n\nthis <system-reminder>noise</system-reminder> now "), "do this now");
    assert.equal(Model.cleanPrompt(undefined), "");
  });
});

describe("cutting long text", () => {
  const texts = ["", "plain text here", "🙂".repeat(30), "a🙂b".repeat(20), "é漢字🙂 ".repeat(15), "x".repeat(19) + "🙂🙂", "y".repeat(20) + " "];
  test("cuts at the same code point as expanding the whole text would", () => {
    for (const text of texts) {
      for (const n of [1, 2, 19, 20, 21, 40, 60]) {
        const points = [...text];
        assert.equal(Text.head(text, n), points.slice(0, n).join(""), JSON.stringify([text, n]));
        const cut = points.length <= n ? text : points.slice(0, n - 1).join("").replace(/[ \t\n\v\f\r]+$/, "") + "…";
        assert.equal(Text.clip(text, n), cut, JSON.stringify([text, n]));
      }
    }
  });
  test("a long prompt is never walked whole", () => {
    const walk = String.prototype[Symbol.iterator];
    let walked = 0;
    String.prototype[Symbol.iterator] = function () {
      walked += this.length;
      return walk.call(this);
    };
    try {
      Text.clip("x".repeat(4000), 220);
      Text.clip("x".repeat(4000), 20000);
    } finally {
      String.prototype[Symbol.iterator] = walk;
    }
    assert.ok(walked < 1000, `${walked} characters`);
  });
});

describe("model", () => {
  test("the model: both id spellings, the default variant hidden, a readable label", () => {
    assert.deepEqual(Model.modelOf({ model: { id: "m", providerID: "p", variant: "high" } }), { id: "m", providerID: "p", variant: "high" });
    assert.deepEqual(Model.modelOf({ model: { modelID: "m", providerID: "p", variant: "default" } }), { id: "m", providerID: "p", variant: undefined });
    assert.equal(Model.modelOf({}), undefined);
    assert.equal(Model.modelOf({ model: { id: "" } }), undefined);
    assert.equal(Model.modelLabel({ id: "org/model-x" }), "model-x");
    assert.equal(Model.modelLabel({ id: "m", variant: "high" }, "Model M"), "Model M · high");
    assert.equal(Model.modelLabel(undefined), "");
  });

  test("builds the hierarchy in creation order", () => {
    const root = tree();
    assert.equal(root.role, "main");
    assert.deepEqual(root.children.map((c) => c.id), ["ses_1", "ses_2"]);
    assert.deepEqual(root.children[0].children.map((c) => c.id), ["ses_3"]);
  });

  test("a session with an unknown parent is not attached", () => {
    const root = Model.buildTaskTree({ root: session("ses_0"), sessions: [session("ses_9", "ses_x")], running: {}, summaries: {} });
    assert.equal(root.children.length, 0);
  });

  test("status: running, outcome, idle", () => {
    assert.equal(Model.statusFor({}, true), "running");
    assert.equal(Model.statusFor({ outcome: "failed" }, false), "failed");
    assert.equal(Model.statusFor({ outcome: "weird" }, false), "idle");
  });

  test("a child waiting on the user is in attention, and the stats count it", () => {
    const root = tree({ details: { ses_3: { preview: "", activity: "needs you", state: "attention" } } });
    const child = Model.find(root, "ses_3");
    assert.equal(child.status, "attention");
    assert.equal(Graph.stateOf(child.status), "attention");
    const stats = Model.collectStats(root, false);
    assert.equal(stats.sessions, 3);
    assert.equal(stats.attention, 1);
    assert.equal(stats.running, 1);
  });

  test("busyFromTimes compares the busy and idle marks", () => {
    assert.equal(Model.busyFromTimes({ time: { busy: 5, idle: 3 } }), true);
    assert.equal(Model.busyFromTimes({ time: { busy: 2, idle: 3 } }), false);
    assert.equal(Model.busyFromTimes({}), false);
  });
});

describe("activity", () => {
  test("waiting-permission and waiting-question mean attention", () => {
    assert.equal(Activity.isAttention("waiting-permission"), true);
    assert.equal(Activity.isAttention("waiting-question"), true);
    assert.equal(Activity.isAttention("busy"), false);
    const detail = Activity.detailFrom([], true, { attention: "needs you" }, "waiting-question");
    assert.equal(detail.state, "attention");
    assert.equal(detail.activity, "needs you");
  });

  test("the preview is the newest assistant text", () => {
    const messages = [
      { type: "assistant", content: [{ type: "text", text: "newest answer" }] },
      { type: "assistant", content: [{ type: "text", text: "older" }] },
    ];
    assert.equal(Activity.detailFrom(messages, false, {}, "idle").preview, "newest answer");
  });
});

describe("graph", () => {
  test("states map to card states", () => {
    assert.equal(Graph.stateOf("succeeded"), "done");
    assert.equal(Graph.stateOf("failed"), "error");
    assert.equal(Graph.stateOf("interrupted"), "stopped");
    assert.equal(Graph.stateOf(undefined), "idle");
  });

  test("layout places every visible card and is stable for the same input", () => {
    const root = tree();
    const cards = Graph.buildCards(root, { keep: {}, folded: {}, closed: {} }, (node) => node.summary);
    const a = Graph.layoutCards(cards, 900);
    const b = Graph.layoutCards(cards, 900);
    assert.ok(a.width > 0 && a.height > 0);
    assert.deepEqual(JSON.stringify(a), JSON.stringify(b));
  });

  test("fitView stays between 0.4 and 1.3", () => {
    assert.equal(Graph.fitView({ width: 10, height: 10 }, { width: 5000, height: 5000 }), 1.3);
    assert.equal(Graph.fitView({ width: 100000, height: 100000 }, { width: 300, height: 300 }), 0.4);
  });
});

describe("a script's own calls", () => {
  const script = (state) => ({ type: "assistant", content: [{ type: "tool", name: "execute", state }] });
  const calls = [{ tool: "search", status: "completed" }, { tool: "read", status: "completed" }, { tool: "read", status: "completed" }, { tool: "edit", status: "error" }];

  test("a finished script counts as what it called", () => {
    assert.deepEqual(Activity.read([script({ status: "completed", metadata: { toolCalls: calls } })]).done, ["read", "edit"]);
  });

  test("a script without a list counts as a command", () => {
    assert.deepEqual(Activity.read([script({ status: "completed", metadata: { jobID: "job_1" } })]).done, ["run"]);
    assert.deepEqual(Activity.read([script({ status: "completed" })]).done, ["run"]);
    assert.equal(Activity.read([script({ status: "running", input: {}, metadata: {} })]).work.category, "run");
  });
});
