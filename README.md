<div align="center">

# Task Graph

**See what the agent is doing: the live subagent hierarchy of the session on screen, as a card graph, a tree or a timeline.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-taskgraph?label=release)](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest)
[![OpenCode Rune](https://img.shields.io/badge/OpenCode%20Rune-1.22%2B-6f42c1)](https://github.com/anomalyco/opencode-rune)
[![Platform](https://img.shields.io/badge/platform-Windows-2ea44f)](taskgraph/README.md#compatibility)

[Feature tour](#feature-tour) · [Install](#install) · [Install with an agent](#install-with-an-agent) · [Updating](#updating) · [Repository](#repository-layout) · [Docs](#project-docs) · [Español](taskgraph/README.es.md)

</div>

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

The panel lists the main session and every subagent under it, with the model that ran each one, the task it was given
and the time it has taken. Parent and child are read from the session data, not guessed from names.

### Three views, one state

**Graph** shows each task as a card with its model, its prompt preview and its state; **Tree** is for reading who
delegates to whom; **Timeline** draws a bar per subagent from start to end with its tool calls marked inside.
Switching view keeps the selection, the scroll position and the fold state. The default view is a setting.

### States that come from the session

A node is **running** while the session is busy, **done** when it settled as succeeded, **failed** when it failed,
**stopped** when interrupted and **idle** otherwise; a subagent waiting for a permission or an answer shows **needs
you** in amber and in the counts. Nothing is inferred from the text of a task. Each node also shows its token usage
and elapsed time, so a stuck subagent is visible at a glance.

### Follows the session, and the window

The plugin reads the routed session, so a second window shows its own graph. **Auto-fit the graph** re-fits when
tasks appear or the panel resizes until you zoom, then pans new tasks into view; **Fold completed** collapses finished
branches so a long run stays readable. On a narrow window it does not open by itself, and it can open **Tasks** when a
subagent starts if you want to watch from the first second.

## Install

```sh
opencode plugin add github:anak1n-twelf/rune-taskgraph#main
```

With `#main`, OpenCode Desktop checks for updates at startup and every 24 hours, installs the new version and reloads
the plugin; if the new version fails to load, the previous one keeps working. Without `#main`, the plugin stays on the
installed version and `opencode plugin update` updates it. The plugin is GUI only: it has no server part and declares
no capabilities.

At the first start, OpenCode Desktop shows its trust card for the plugin: enable **Task graph**. Open a session with
subagents and run **Open task graph** from the palette (`Ctrl+Alt+Shift+T`), or let it open itself with **Open Tasks
when a subagent starts**.

To disable it without uninstalling, use **Settings › Extensions › Plugins** (the switch turns off only the desktop UI;
**Reload** reloads it after a failure). For a package install you can also add `-rune-taskgraph` to `"plugins"` in
`opencode.jsonc` (the package name, not the manifest id `taskgraph`). A zip or copied folder is not a `"plugins"` entry:
in testing neither `-taskgraph` nor `-rune-taskgraph` turned it off, so use the switch or remove the folder. Remove the
package with `opencode plugin remove github:anak1n-twelf/rune-taskgraph#main`.

**Coming from a zip or a manual copy?** Remove it before installing the package: `%APPDATA%\rune-opencode\plugins\taskgraph`
(zip), or the folder you copied or added to `"plugins"` in `opencode.jsonc` (manual install). With both a package and a
local copy present, **Settings › Extensions › Plugins** listed the local copy as **Installed** with its folder path and
showed no package row or `Duplicate plugin ID` error; the package card still appeared under **Available to all projects**.
Remove the copy you do not use so it is clear which one runs.

### Manual install (zip)

Download `taskgraph-*.zip` from the [latest release](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest) and
extract it into `%APPDATA%\rune-opencode\plugins` (or any folder passed to `--plugin-dir`), so you end up with
`%APPDATA%\rune-opencode\plugins\taskgraph\plugin.toml`. Restart Rune and enable **Task graph** in
**Settings › Extensions › Plugins**. `dev/update.ps1` updates this zip copy only; do not enable it both from the
profile and from `--plugin-dir`.

Requirements: **OpenCode Rune 1.22+** (plugin contract 1.22); built and tested on **Windows**. Full guide, module table
and troubleshooting in [`taskgraph/README.md`](taskgraph/README.md).

## Install with an agent

Copy this prompt into OpenCode (or any agent with shell access) on the Windows machine.

```text
Install the Task graph plugin for OpenCode Rune on this Windows machine.

Source: https://github.com/anak1n-twelf/rune-taskgraph (branch main)

1. Check for an old zip or manual copy: %APPDATA%\rune-opencode\plugins\taskgraph. If it is a junction or reparse
   point, stop and tell me: it is a development checkout. If it is a normal folder, stop and ask me before removing it;
   with both present the Plugins page listed the local copy instead of the package row. Also check whether "plugins" in
   %USERPROFILE%\.config\opencode\opencode.jsonc lists taskgraph by local path; if so, tell me.
2. Run: opencode plugin add github:anak1n-twelf/rune-taskgraph#main
   If opencode is not on PATH, use the opencode CLI shipped with OpenCode Rune.
3. Do not edit other plugins or other entries in opencode.json. Do not start, restart or reconfigure Rune. Report the
   installed version and tell me to enable Task graph when OpenCode Desktop shows its trust card, and to reload it in
   Settings > Extensions > Plugins if needed.

If anything fails, stop and show me the error.
```

The agent needs network access; no admin rights.

## Updating

With `#main`, OpenCode checks for updates at startup and every 24 hours, installs the newer commit and reloads the
plugin; if the new version fails to load, the previous one keeps working. Without `#main`, run `opencode plugin update`.
Settings live in OpenCode Desktop's plugin store, outside the package folder, so updates keep them. See the
[changelog](taskgraph/CHANGELOG.md) for what changed.

A zip install is updated with `dev/update.ps1` (zip installs only) or by replacing the `taskgraph` folder and reloading
in **Settings › Extensions › Plugins › Task graph › Reload**. Remove one install before switching between zip and
package. Releases are public; if GitHub rate-limits the API, set `GITHUB_TOKEN` (or pass `-Token`), or download the zip
by hand from the Releases page.

## Repository layout

| Path | What it is |
| --- | --- |
| `taskgraph/` | The plugin: `plugin.toml`, JS modules, locales, README (EN/ES), CHANGELOG |
| `taskgraph/init.js` | Window half: panel, page, commands, settings, popover |
| `taskgraph/family.js` | Reads the session tree: parent links, agents, models and states |
| `taskgraph/hierarchy.js` | Turns the session list into nodes, order and fold state |
| `taskgraph/graph.js` · `view.js` | The three renderings: card graph, tree and timeline |
| `taskgraph/timeline.js` | Rounds, tool calls and batches of the timeline |
| `taskgraph/activity.js` · `model.js` · `text.js` | Activity, records and text helpers |
| `taskgraph/test/` | Node tests for the family loader, model, views, timeline and window host |
| `dev/check.ps1` | Checks `package.json` and loads the plugin in an isolated Rune instance, printing what the host logs |
| `dev/check-package.mjs` | Checks `package.json`: version, export targets and packaged runtime files |
| `dev/update.ps1` | Downloads the latest release, backs up and replaces a zip install (zip installs only) |
| `package.json` | Root package for `opencode plugin add`: `exports` the GUI manifest (`./gui-experimental`) and a tight `files` list |
| `plugin.schema.json` | Schema for `plugin.toml` (editor hint) |
| `.github/` | Issue and PR templates |

## Project docs

- [Plugin manual](taskgraph/README.md) — features, compatibility, modules, troubleshooting.
- [Security](SECURITY.md) — what the plugin reads and how to report a vulnerability.
- [Contributing](CONTRIBUTING.md) — license of contributions, locales and the test plan.
- [Code of conduct](CODE_OF_CONDUCT.md).
- [Changelog](taskgraph/CHANGELOG.md).

## Development

```powershell
powershell -ExecutionPolicy Bypass -File dev/check.ps1 -Only taskgraph -Root "$env:TEMP\rune-taskgraph-check"
```

Use a different `-Root` per run. Add `-Exe D:/path/to/opencode-desktop.exe` for the daily build. The isolated instance
replaces the OpenCode background service while it runs, so do not run it from inside the app you are using.

Run `node dev/check-package.mjs` to check the root package (`dev/check.ps1` runs it first), and the Node suites with
`node --test taskgraph/test/*.test.js`; they cover the family loader, model, views, timeline and window host. There are no
automated UI tests: load the plugin and look at the app. Every module is JavaScript for Rune dev-1391 and later; every
user-facing string goes in both locales.

## License

MIT. See [`LICENSE`](LICENSE).
