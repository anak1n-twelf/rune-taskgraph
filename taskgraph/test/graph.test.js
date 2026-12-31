// Card graph: folding settled branches, including deep chains where the settled check used to be quadratic.
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const Graph = require("../graph");

function node(id, status, children) {
  return { id: id, status: status, title: id, preview: "", children: children || [] };
}

function chain(n, status) {
  let current = node("n" + (n - 1), status);
  for (let i = n - 2; i >= 0; i--) {
    current = node("n" + i, status, [current]);
  }
  return current;
}

describe("buildCards", () => {
  test("a deep settled chain stays one agent card per level", () => {
    const root = chain(2000, "succeeded");
    const cards = Graph.buildCards(root, { auto: true, folded: {}, expanded: {}, keep: {} }, () => "");
    let card = cards;
    let depth = 1;
    while (card.children.length) {
      assert.equal(card.children.length, 1);
      assert.equal(card.children[0].kind, "agent");
      card = card.children[0];
      depth += 1;
    }
    assert.equal(depth, 2000);
    assert.equal(card.id, "n1999");
  });

  test("two settled children fold into one card; a running child stays out", () => {
    const root = node("root", "running", [node("a", "succeeded"), node("b", "succeeded"), node("c", "running")]);
    const cards = Graph.buildCards(root, { auto: true, folded: {}, expanded: {}, keep: {} }, () => "");
    assert.deepEqual(cards.children.map((c) => c.kind), ["agent", "fold"]);
    assert.equal(cards.children[0].id, "c");
    assert.deepEqual(cards.children[1].fold.memberIds, ["a", "b"]);
  });

  test("a running node deep in a chain keeps its ancestors as agent cards", () => {
    const root = chain(50, "succeeded");
    let cursor = root;
    while (cursor.children.length) cursor = cursor.children[0];
    cursor.status = "running";
    const cards = Graph.buildCards(root, { auto: true, folded: {}, expanded: {}, keep: {} }, () => "");
    let card = cards;
    let agents = 1;
    while (card.children.length) {
      assert.equal(card.children[0].kind, "agent");
      card = card.children[0];
      agents += 1;
    }
    assert.equal(agents, 50);
    assert.equal(card.id, "n49");
  });

  test("manual folds still apply to settled children only", () => {
    const root = node("root", "running", [node("done", "succeeded"), node("live", "running")]);
    const cards = Graph.buildCards(root, { auto: false, folded: { done: true, live: true }, expanded: {}, keep: {} }, () => "");
    assert.deepEqual(cards.children.map((c) => c.kind), ["agent", "fold"]);
    assert.equal(cards.children[0].id, "live");
    assert.equal(cards.children[1].fold.memberIds[0], "done");
  });
});
