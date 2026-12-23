// A host for tests: signals, a scheduler that only moves when told to, and a server that answers from records.
// `window()` loads the real init.js, family.js and view.js against it.
const Module = require("node:module");
const words = { en: require("../../locales/en.json"), es: require("../../locales/es.json") };

const node = (type) => (...args) => ({ type, props: Object.assign({}, ...args.filter((a) => a && typeof a === "object" && !Array.isArray(a) && !a.type)), args });
const ui = new Proxy({}, {
  get: (_, type) => (type === "each" ? (rows, key, version, build) => rows.map((row, i) => host.memo(`each:${key(row, i)}`, version(row, i), () => build(row, i))) : node(type)),
});
const load = Module._load;
Module._load = function (request, ...rest) {
  if (request === "@opencode/ui") {
    return ui;
  }
  if (request === "@opencode/plugin") {
    return { defineWindow: (setup) => setup };
  }
  return load.call(this, request, ...rest);
};

/** Lets every promise already settled run on. */
const settle = () => new Promise((done) => setImmediate(done));

let host;

function signal() {
  let version = 0;
  const all = new Set();
  return {
    Connect: (fn) => (all.add(fn), { Disconnect: () => all.delete(fn) }),
    Fire: (...args) => {
      version += 1;
      all.forEach((fn) => fn(...args));
    },
    Version: () => version,
  };
}

/** options: { sessions: record[], messages?: { [id]: message[] (oldest first) }, routed?, panel?, prefs? } */
function createHost(options) {
  let clock = 0;
  let queue = [];
  const at = (seconds, fn) => {
    queue.push({ at: clock + seconds, fn });
    return { cancel() {} };
  };
  const events = {};
  const memos = new Map();
  const h = {
    records: new Map(options.sessions.map((s) => [s.id, s])),
    messages: options.messages ?? {},
    active: {},
    requests: [],
    held: {},
    panel: options.panel ?? "closed",
    routed: options.routed,
    locale: "en",
    open: {},
    opened: [],
    inserted: [],
    hostCalls: 0,
    dark: options.dark === true,
    /** Texts asked for: what a build costs, memoized or not. */
    worded: 0,
    builds: {},
    svgs: 0,
    /** Answers of paths that start with a key wait until it is deleted and `release()` called. */
    hold: undefined,
    held_: [],
    now: 1e6,
    memo(key, version, build) {
      const last = memos.get(key);
      if (last && last.version === version) {
        return last.value;
      }
      h.builds[key] = (h.builds[key] ?? 0) + 1;
      const value = build();
      memos.set(key, { version, value });
      return value;
    },
    emit(type, data) {
      (events[type] ??= signal()).Fire({ type, data });
    },
    async release() {
      const waiting = h.held_;
      h.held_ = [];
      h.hold = undefined;
      waiting.forEach((go) => go());
      await settle();
    },
    /** Runs the tasks due in the next `seconds`, in order. */
    async run(seconds = 0) {
      const until = clock + seconds;
      await settle();
      for (;;) {
        queue.sort((a, b) => a.at - b.at);
        if (queue.length === 0 || queue[0].at > until) {
          break;
        }
        const next = queue.shift();
        h.now += (Math.max(next.at, clock) - clock) * 1000;
        clock = Math.max(next.at, clock);
        next.fn();
        await settle();
      }
      h.now += (until - clock) * 1000;
      clock = until;
    },
    /** Tasks still waiting for their time. */
    waiting: () => queue.length,
    count: (part) => h.requests.filter((r) => r.includes(part)).length,
  };

  function answer(path) {
    const [route, query = ""] = path.split("?");
    const q = Object.fromEntries(query.split("&").map((p) => p.split("=")));
    const all = [...h.records.values()];
    if (route === "/api/session/active") {
      return { data: { ...h.active } };
    }
    if (route === "/api/session") {
      const [archived, from] = q.cursor ? q.cursor.split("_") : [q.archived, 0];
      if (q.parentID) {
        return { data: all.filter((s) => s.parentID === q.parentID) };
      }
      const list = all.filter((s) => String(s.archived === true) === archived).sort((a, b) => b.time.created - a.time.created);
      const page = list.slice(Number(from), Number(from) + 200);
      const next = Number(from) + 200;
      return { data: page, cursor: { next: next < list.length || h.cursorAlways ? `${archived}_${next}` : undefined } };
    }
    const [, , , id, kind] = route.split("/");
    if (kind === "message") {
      let list = (h.messages[id] ?? []).filter((m) => m.type === q.type);
      const [order, from] = q.cursor ? q.cursor.split("_") : [q.order, 0];
      list = order === "desc" ? [...list].reverse() : list;
      const next = Number(from) + Number(q.limit);
      return { data: list.slice(Number(from), next), cursor: { next: next < list.length ? `${order}_${next}` : undefined } };
    }
    return h.records.has(id) ? { data: h.records.get(id) } : undefined;
  }

  const contributions = { panels: {}, slots: {}, menu: {}, popovers: {}, dialogs: {}, mentions: {} };
  const popover = signal();
  const services = {
    Server: {
      RequestAsync: (_method, path) => {
        h.requests.push(path);
        // The answer is what the server knew when it was asked, however late it lands.
        const known = answer(path);
        const json = known && JSON.parse(JSON.stringify(known));
        const response = h.fail && path.includes(h.fail) ? { ok: false, status: 500 } : json ? { ok: true, status: 200, json } : { ok: false, status: 404 };
        if (h.hold && path.includes(h.hold)) {
          return new Promise((done) => h.held_.push(() => done(response)));
        }
        return Promise.resolve(response);
      },
      EncodeUri: encodeURIComponent,
      OnEvent: (type) => (events[type] ??= signal()),
      Connected: signal(),
    },
    Sessions: {
      Get: (id) => ((h.hostCalls += 1), h.held[id] ?? null),
      Routed: () => (h.routed ? { id: h.routed } : null),
      Open: () => [],
      Changed: signal(),
    },
    Layout: {
      PanelState: (_id, sessionId) => (typeof h.panel === "string" ? h.panel : h.panel[sessionId ?? h.routed] ?? "closed"),
      Narrow: () => false,
      RegionOpen: () => false,
      OpenPanel: (id) => h.opened.push(id),
      OpenSettings() {},
    },
    System: { Now: () => h.now, CopyText() {} },
    I18n: {
      Locale: () => ((h.hostCalls += 1), { id: h.locale }),
      T: (key, args) => {
        h.worded += 1;
        const table = words[h.locale];
        const text = table[args && args.count === 1 ? key + ".one" : key + ".other"] ?? table[key] ?? key;
        return text.replace(/\{\{(\w+)\}\}/g, (whole, k) => (args && args[k] !== undefined ? args[k] : args ? "" : whole));
      },
      Date: () => "10:32",
      Changed: signal(),
    },
    Theme: { Current: () => ((h.hostCalls += 1), { id: "t" }), Resolve: (name) => (name === "accent" ? "#4c6fff" : "#000000ff"), IsDark: () => ((h.hostCalls += 1), h.dark === true), Changed: signal() },
    Images: { FromSvg: () => (h.svgs += 1), Release() {} },
    Models: { Get: () => ((h.hostCalls += 1), {}), Changed: signal() },
    Popover: { IsOpen: (id) => h.open[id] === true, Open: (spec) => ((h.open = { [spec.id]: true }), popover.Fire(spec)), Close: () => (h.open = {}) },
    Dialog: { IsOpen: () => false, Open() {}, Close() {} },
    Toast: { Success() {} },
    Tabs: { Open: () => "tab" },
    Commands: { Run() {}, Keybind: () => null },
    Composer: { InsertText: (text) => h.inserted.push(text) },
    Store: {
      Value: (_name, initial) => {
        let value = { ...initial, ...options.prefs };
        const changed = signal();
        return { Get: () => value, Set: (next) => ((value = next), changed.Fire()), Version: () => changed.Version() };
      },
    },
  };
  h.services = services;
  h.ctx = {
    id: "taskgraph",
    contract: "1.22",
    GetService: (name) => services[name],
    CreateSignal: signal,
    Disposing: signal(),
    AddPanel: (spec) => (contributions.panels[spec.id] = spec),
    AddSlot: (spec) => (contributions.slots[spec.id] = spec),
    AddMenuItem: (spec) => (contributions.menu[spec.id] = spec),
    AddPopover: (spec) => (contributions.popovers[spec.id] = spec),
    AddDialog: (spec) => (contributions.dialogs[spec.id] = spec),
    AddMentionProvider: (spec) => (contributions.mentions[spec.id] = spec),
    AddCommand() {},
    AddSettingsPage() {},
  };
  Object.assign(h, contributions);
  h.view = { Memo: h.memo };
  h.drawPanel = (size = {}) => h.panels.tasks.render(h.view, { sessionId: h.routed, width: 620, height: 800, ...size });
  // Each panel has memos of its own.
  const beside = {};
  h.drawPanelOf = (sessionId) => {
    beside[sessionId] ??= { Memo: (key, version, build) => h.memo(sessionId + "/" + key, version, build) };
    return h.panels.tasks.render(beside[sessionId], { sessionId, width: 620, height: 800 });
  };
  h.drawSlot = (id, sessionId = h.routed) => h.slots[id].render(h.view, { sessionId });
  globalThis.task = {
    spawn: (fn, ...args) => (void fn(...args), { cancel() {} }),
    defer: (fn, ...args) => at(0, () => fn(...args)),
    delay: (seconds, fn, ...args) => at(seconds, () => fn(...args)),
    wait: (seconds = 0) => new Promise((done) => at(seconds, done)),
  };
  host = h;
  return h;
}

/** The families of a window, without the window around them. */
const createFamilies = (h, onSubagent) => require("../../family").new(h.ctx, { panelId: "tasks", t: h.services.I18n.T, onSubagent });

/** What one surface sees of them: the family of the session it was last told to follow with `ensure`. */
function createFamily(h, onSubagent) {
  const families = createFamilies(h, onSubagent);
  let session;
  const own = {
    changed: families.changed,
    ensure(id) {
      session = id;
      families.of(id);
    },
    ensurePolling: () => families.of(session).ensurePolling(session),
  };
  return new Proxy(own, {
    get: (_, key) => own[key] ?? families.of(session)[key],
    set: (_, key, value) => ((families.of(session)[key] = value), true),
  });
}

function createWindow(options) {
  const h = createHost(options);
  require("../../init")(h.ctx);
  return h;
}

function walk(root, visit) {
  if (Array.isArray(root)) {
    root.forEach((n) => walk(n, visit));
  } else if (typeof root === "object" && root !== null) {
    visit(root);
    Object.values(root).forEach((n) => walk(n, visit));
  }
}
const find = (root, test) => {
  const out = [];
  walk(root, (n) => !out.includes(n) && test(n) && out.push(n));
  return out;
};
const strings = (root) => find(root, (n) => n.type === "text").map((n) => String(n.args[n.args.length - 1]));

const session = (id, parentID, extra) => ({ id, parentID, title: "Task " + id, agent: "explore", outcome: "succeeded", time: { created: 1000, idle: 4000 }, ...extra });
const said = (text, created = 2000) => ({ type: "assistant", time: { created }, content: [{ type: "text", text }] });
const asked = (text, created = 1000) => ({ type: "user", time: { created }, text });

module.exports = { createHost, createFamilies, createFamily, createWindow, settle, find, strings, session, said, asked };