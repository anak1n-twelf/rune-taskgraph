<div align="center">

# Task Graph

**See what the agent is doing: the live subagent hierarchy of the session on screen, as a card graph, a tree or a timeline.**

[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-taskgraph?label=release)](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest)
[![CI](https://github.com/anak1n-twelf/rune-taskgraph/actions/workflows/ci.yml/badge.svg)](https://github.com/anak1n-twelf/rune-taskgraph/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode%20Desktop-contract%201.22-6f42c1)](https://opencode.ai/docs/build/plugins/gui/)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-2ea44f)](taskgraph/README.md#compatibility)

[Feature tour](#feature-tour) · [Install](#install) · [Install with an agent](#install-with-an-agent) · [Updating](#updating) · [Repository](#repository-layout) · [Docs](#project-docs) · [Español](README.es.md)

</div>

## Quickstart

1. Install: `opencode plugin add github:anak1n-twelf/rune-taskgraph#main`
2. Restart OpenCode Desktop, or reload the plugin in **Settings › Extensions › Plugins**.
3. Open a session with subagents and run **Open task graph** from the palette (`Ctrl+Alt+Shift+T`), or let it open itself when a subagent starts.

A session that spawns subagents becomes a tree you cannot see: the main agent hands work to two or three others, they
hand it on, and the transcript only shows the calls. Task graph draws that tree, live, from the session the tab is
already showing.

It is a view, not a second runtime: no task queue, no extra agent, no database. The graph is built from the messages and
tool calls the OpenCode server already has, so what you see is what happened.

- **Live.** Nodes appear when a subagent starts, change state while it works and settle when it ends.
- **Three readings.** A card graph for the content of each task, a tree for the shape of the work and a timeline for what ran at once.
- **Nothing to configure.** It follows the session in front of you, including a second window with its own session.

## Feature tour

<img src="taskgraph/docs/images/panel.png" alt="The Tasks panel, with the graph of one session" width="470" align="right">

### The hierarchy, live

The panel lists the main session and every subagent under it, with the task title, the model each one runs with, the
prompt preview, token usage and elapsed time. Click a node for its detail; its arrow button enters the conversation in
the same tab, as clicking a subagent in the chat does (`Esc` goes back). Parent and child are read from the session data,
not guessed from names.

### Three views, one state

**Graph** shows each task as a card with its model, prompt preview and state; **Tree** is for reading who delegates to
whom; **Timeline** gives each subagent a line and a thin bar, grouped in batches with when they ran and how many
subagents they had, so you can see what ran at once and what held the rest up. Switching view keeps the selection, the
scroll position and the fold state. The default view is a setting.

### States that come from the session

A node is **running** while the session is busy, **done** when it settled as succeeded, **failed** when it failed,
**stopped** when interrupted and **idle** otherwise. A subagent waiting for a permission or an answer shows **needs
you** in amber and in the counts. Nothing is inferred from the text of a task. Each node also shows its token usage and
elapsed time, so a stuck subagent is visible at a glance.

### Follows the session, and the window

The plugin reads the routed session, so a second window shows its own graph. **Auto-fit the graph** re-fits when tasks
appear or the panel resizes until you zoom, then pans new tasks into view; **Fold completed** collapses finished
branches into one card per parent. On a narrow window it does not open by itself, and it can open **Tasks** when a
subagent starts if you want to watch from the first second. A compact strip above the composer and a badge in the title
bar show subagent counts and open the panel; `@task:` mentions list the session's subagents, and **Summarize subagents**
inserts a summary of the finished ones into the prompt.

## Install

```sh
opencode plugin add github:anak1n-twelf/rune-taskgraph#main
```

With `#main`, OpenCode Desktop checks for updates at startup and every 24 hours, installs the new version and reloads
the plugin; if the new version fails to load, the previous one keeps working.

At the first start, OpenCode Desktop asks permission for the capabilities declared in `taskgraph/plugin.toml`.

To remove it: `opencode plugin remove github:anak1n-twelf/rune-taskgraph#main`. To disable it without removing it, use
**Settings › Extensions › Plugins** (the switch turns off only the desktop UI; **Reload** reloads it after a failure),
or add `-taskgraph` to `"plugins"` in `opencode.jsonc`.

Requirements: **OpenCode Desktop** with plugin contract 1.22, on Windows, macOS or Linux (tested on Windows). If you
installed an earlier manual copy of this plugin in the old plugins folder, remove that folder after installing with the
command above. Full guide, module table and troubleshooting in [`taskgraph/README.md`](taskgraph/README.md).

Manual install: clone the repository into `~/.config/opencode/plugins/` (Windows:
`%USERPROFILE%\.config\opencode\plugins\`), or add its local path to `"plugins"` in
`~/.config/opencode/opencode.jsonc`.

## Install with an agent

Copy this prompt into OpenCode (or any agent with shell access):

```text
Install the Task graph plugin for OpenCode Desktop:

opencode plugin add github:anak1n-twelf/rune-taskgraph#main

Run only that command. Do not touch any other plugin and do not start or restart OpenCode Desktop.
If it succeeds, tell me to reload the plugin in Settings > Extensions > Plugins, or to restart OpenCode Desktop.
If it fails, stop and show me the error.
```

The agent needs a terminal with the `opencode` CLI and network access; no admin rights.

## Updating

With `#main` in the source, OpenCode Desktop checks for updates at startup and every 24 hours, installs the new version
and reloads the plugin; if the new version fails to load, the previous one keeps working.

Without `#main` (`github:anak1n-twelf/rune-taskgraph`), the plugin stays on the installed version and
`opencode plugin update` updates it. For a manual checkout, run `git pull` in the folder and reload it in
**Settings › Extensions › Plugins**.

## Repository layout

| Path | What it is |
| --- | --- |
| `taskgraph/` | The plugin: `plugin.toml`, JS modules, locales, README (EN/ES), CHANGELOG |
| `taskgraph/init.js` | Window half: panel, popover, dialog, commands, settings, slots |
| `taskgraph/family.js` | Loads the session family; live states, prompts, activity details and polling |
| `taskgraph/hierarchy.js` | Recursive session loader with bounded concurrency |
| `taskgraph/graph.js` · `view.js` | Card layout and camera math; panel and its graph, tree and timeline |
| `taskgraph/timeline.js` | Rounds and batches of the timeline |
| `taskgraph/activity.js` · `model.js` · `text.js` | Activity and previews; task tree and states; text helpers |
| `taskgraph/test/` | Node tests for the family loader, model, views, timeline and window host |
| `dev/verify.mjs` | Package, manifest, syntax, locale and font check |
| `dev/check.ps1` | Loads the plugin in an isolated OpenCode Desktop instance and prints what the host logs |
| `plugin.schema.json` | Schema for `plugin.toml` (editor hint) |
| `.github/` | Issue and PR templates, CI, release and gitleaks workflows |

## Project docs

- [Plugin manual](taskgraph/README.md) — features, compatibility, modules, troubleshooting ([Español](taskgraph/README.es.md)).
- [Spanish README](README.es.md).
- [Security](SECURITY.md) — what the plugin reads and how to report a vulnerability.
- [Contributing](CONTRIBUTING.md) — license of contributions, locales and the test plan.
- [Code of conduct](CODE_OF_CONDUCT.md).
- [Changelog](taskgraph/CHANGELOG.md).

## Development

Local checks:

```sh
node dev/verify.mjs
node --test taskgraph/test/*.test.js
```

`node dev/verify.mjs` checks the package, manifest, syntax, locales and that no fonts are bundled;
`node --test taskgraph/test/*.test.js` runs the unit tests in `taskgraph/test/`. With pnpm, `pnpm verify` and `pnpm test` run
the same checks. CI runs both. To load the plugin in an isolated OpenCode Desktop instance and read what the host logs:

```powershell
powershell -ExecutionPolicy Bypass -File dev/check.ps1 -Only taskgraph -Root "$env:TEMP\taskgraph-check"
```

Use a different `-Root` per run. Add `-Exe D:/path/to/opencode-desktop.exe` for a different build. The isolated instance
replaces the OpenCode background service while it runs, so do not run it from inside the app you are using.

There are unit tests in `taskgraph/test` but no automated UI tests: load the plugin and look at the app. Every module
is JavaScript for OpenCode Desktop (contract 1.22); every user-facing string goes in both locales.

## License

MIT. See [`LICENSE`](LICENSE).