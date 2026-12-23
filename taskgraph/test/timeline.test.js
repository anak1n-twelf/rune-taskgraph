const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const Timeline = require("../timeline");

const MIN = 60000;
const at = (created, type = "idle") => ({ type, time: { created } });
const item = (id, rounds, status = "succeeded") => ({ node: { id, title: id, status }, rounds });

describe("rounds", () => {
  test("one run goes from the creation to its idle message", () => {
    assert.deepEqual(Timeline.roundsOf({ time: { created: 100, idle: 900 } }, [at(900)], []), [[100, 900]]);
  });

  test("a resumed session has one round per run, with the pause between them", () => {
    const wakes = [at(100, "user"), at(300, "synthetic"), at(2000, "user"), at(2100, "synthetic")];
    // Newest first, as the server pages them.
    assert.deepEqual(Timeline.roundsOf({ time: { created: 100 } }, [at(2500), at(900)], wakes), [[100, 900], [2000, 2500]]);
  });

  test("a last round without a prompt starts when the session got busy, and an unknown start draws nothing", () => {
    const idles = [at(900), at(2500)];
    assert.deepEqual(Timeline.roundsOf({ time: { created: 100, busy: 2200 } }, idles, []), [[100, 900], [2200, 2500]]);
    assert.deepEqual(Timeline.roundsOf({ time: { created: 100 } }, idles, []), [[100, 900]]);
    assert.deepEqual(Timeline.roundsOf({ time: { created: 100, busy: 2200 } }, idles, [], true), [[2200, 2500]]);
  });

  test("a running session grows to now; one that just settled keeps its bar until it is read", () => {
    const live = { status: "running", startedAt: 100 };
    assert.deepEqual(Timeline.roundsNow(live, undefined, { time: { busy: 100 } }, 700), [[100, 700]]);
    assert.deepEqual(Timeline.roundsNow(live, [[100, 900]], { time: { busy: 2000 } }, 2600), [[100, 900], [2000, 2600]]);
    const settled = { status: "succeeded", startedAt: 100, endedAt: 2700 };
    assert.deepEqual(Timeline.roundsNow(settled, [[100, 900]], { time: { busy: 2000 } }, 9000), [[100, 900], [2000, 2700]]);
    assert.deepEqual(Timeline.roundsNow(settled, undefined, {}, 9000), [[100, 2700]]);
  });
});

describe("tool calls", () => {
  const message = (...calls) => ({ type: "assistant", content: calls.map(([id, ran, completed]) => ({ type: "tool", id, time: { created: ran - 5, ran, completed } })) });

  test("a page read twice counts once, and a call that ends is updated", () => {
    const calls = {};
    assert.equal(Timeline.absorb(calls, [message(["a", 10, 20], ["b", 30, undefined])]), true);
    assert.equal(Timeline.absorb(calls, [message(["a", 10, 20], ["b", 30, undefined])]), false);
    assert.equal(Timeline.absorb(calls, [message(["b", 30, 90]), { type: "user", text: "x" }, { type: "assistant" }]), true);
    assert.deepEqual(calls, { a: [10, 20], b: [30, 90] });
  });

  test("marks keep real lengths, short calls are hairlines, and neighbours never fill the bar", () => {
    assert.deepEqual(Timeline.marks([[250, 500]], 0, 1000, 100, 1000), [[25, 25]]);
    assert.deepEqual(Timeline.marks([[500, undefined]], 0, 1000, 100, 1000), [[50, 50]]);
    const many = Array.from({ length: 500 }, (_, i) => [i * 2, i * 2 + 1]);
    const drawn = Timeline.marks(many, 0, 1000, 100, 1000);
    assert.ok(drawn.length <= 34, String(drawn.length));
    assert.ok(drawn.reduce((sum, m) => sum + m[1], 0) < 60);
    assert.ok(drawn.every((m) => m[0] >= 0 && m[0] + m[1] <= 100.01));
  });
});

describe("batches", () => {
  test("subagents minutes or days apart get their own section, newest first", () => {
    const out = Timeline.batches([item("a", [[0, 2 * MIN]]), item("b", [[3 * MIN, 5 * MIN]]), item("c", [[60 * MIN, 62 * MIN]])], 1e9);
    assert.deepEqual(out.map((b) => b.rows.map((r) => r.node.id)), [["c"], ["a", "b"]]);
    assert.equal(out[1].work, 4 * MIN);
    assert.equal(out[1].peak, 1);
  });

  test("a resumed subagent shows in both batches with that batch's round only", () => {
    const out = Timeline.batches([item("a", [[0, MIN], [60 * MIN, 61 * MIN]])], 1e9);
    assert.deepEqual(out.map((b) => b.rows[0].rounds), [[[60 * MIN, 61 * MIN]], [[0, MIN]]]);
  });

  test("names the one that ran alone at the end, not the next step of a chain nor a live batch", () => {
    const a = item("a", [[0, 8 * MIN]]);
    const b = item("b", [[0, 14 * MIN]]);
    const [both] = Timeline.batches([a, b], 1e9);
    assert.deepEqual([both.last.node.id, both.last.from, both.last.alone, both.peak], ["b", 8 * MIN, 6 * MIN, 2]);
    assert.equal(Timeline.batches([a, item("c", [[9 * MIN, 14 * MIN]])], 1e9)[0].last, undefined);
    assert.equal(Timeline.batches([a, item("d", [[0, 8 * MIN + 20000]])], 1e9)[0].last, undefined);
    const live = Timeline.batches([a, item("e", [[0, 14 * MIN]], "running")], 14 * MIN)[0];
    assert.deepEqual([live.live, live.last], [true, undefined]);
  });
});

test("axis marks fall on round steps and leave room for their labels", () => {
  assert.deepEqual(Timeline.ticks(14.45 * MIN, 280, 56).map((t) => t / MIN), [0, 5, 10]);
  for (const span of [900, 40000, 14 * MIN, 200 * MIN, 90 * 24 * 60 * MIN]) {
    assert.ok(Timeline.ticks(span, 280, 56).length <= 6, String(span));
  }
  assert.deepEqual(Timeline.ticks(0, 280, 56), [0]);
});
