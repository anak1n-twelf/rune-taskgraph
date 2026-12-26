# Task graph — plugin manual

The live subagent hierarchy of the session on screen, as a card graph, a tree or a timeline.

- [What it does](#what-it-does)
- [Install](#install) · [Uninstall](#uninstall)
- [Compatibility](#compatibility)
- [Commands and settings](#commands-and-settings)
- [How it reads a session](#how-it-reads-a-session)
- [Modules](#modules)
- [Data and privacy](#data-and-privacy)
- [Troubleshooting](#troubleshooting)
- [Changelog](CHANGELOG.md)

## What it does

![The Tasks panel](docs/images/panel.png)

A session that spawns subagents is a tree the transcript does not show. The plugin reads the routed session from the
OpenCode server and draws that tree in a **Tasks** panel:

- **Nodes.** The main session and every subagent under it, with the task title, model, prompt preview, token usage and
  elapsed time; the detail popover adds the agent and the provider.
- **States.** Running, done, error, stopped and idle, taken from live activity and the session outcome.
- **Two views.** Tree for the shape of the work, graph for the content of each task.
- **A button to the conversation.** The arrow on a card or a row enters that subagent in the same tab, as a press on it
  in the chat does; `Esc` goes back to the main session. A press on the node opens its detail. On a host without
  `Tabs.Open`, the detail's **Open transcript** falls back to the Side chat plugin's panel.
- **Fold and auto-fit.** Completed branches can fold into one card per parent, and auto-fit follows the graph until you
  zoom, then pans new tasks into view.
- **In the composer.** When the session has subagents, a compact strip above the composer shows how many exist and
  how many are running, and opens the Tasks panel. `@task:` mentions list the session's subagents, and **Summarize
  subagents** in the composer's `+` menu inserts a summary of the finished ones into the prompt.
- **In the titlebar.** While any subagent is running or failed, a compact "N running / M failed" badge opens the
  Tasks panel.

It is a read-only view: it never starts, stops or edits a session.

## Install

```sh
opencode plugin add github:anak1n-twelf/rune-taskgraph#main
```

With `#main`, OpenCode Desktop checks for updates at startup and every 24 hours, installs the new version and reloads
the plugin; if the new version fails to load, the previous one keeps working. Without `#main`, the plugin stays on the
installed version and `opencode plugin update` updates it.

At the first start, OpenCode Desktop shows its trust card for the plugin: enable **Task graph**. Open a session with
subagents. The panel is in the side region; **Open task graph** in the palette opens it (`Ctrl+Alt+Shift+T`).

To disable it without uninstalling, use **Settings › Extensions › Plugins** (the switch turns off only the desktop UI;
**Reload** reloads it after a failure). For a package install you can also add `-rune-taskgraph` to `"plugins"` in
`opencode.jsonc` (the package name, not the manifest id `taskgraph`). A zip or copied folder is not a `"plugins"` entry:
in testing neither `-taskgraph` nor `-rune-taskgraph` turned it off, so use the switch or remove the folder.

**Coming from a zip or a manual copy?** Remove it before installing the package: `%APPDATA%\rune-opencode\plugins\taskgraph`
(zip), or the folder you copied or added to `"plugins"` in `opencode.jsonc` (manual install). With both a package and a
local copy present, **Settings › Extensions › Plugins** listed the local copy as **Installed** with its folder path and
showed no package row or `Duplicate plugin ID` error; the package card still appeared under **Available to all projects**.
Remove the copy you do not use so it is clear which one runs.

### Manual install (zip or copy)

Download `taskgraph-*.zip` from the [latest release](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest) and
extract it into `%APPDATA%\rune-opencode\plugins` (or a folder passed to `--plugin-dir`), so `taskgraph/plugin.toml` ends
up inside it. Restart Rune and enable **Task graph** in **Settings › Extensions › Plugins**. `dev/update.ps1` updates
this zip copy only; remove the package first if you switch.

You can also clone this repository and copy `taskgraph/` into `~/.config/opencode/plugins/` (Windows:
`%USERPROFILE%\.config\opencode\plugins\`), or add its local path to `"plugins"` in `~/.config/opencode/opencode.jsonc`.

### Uninstall

Run `opencode plugin remove github:anak1n-twelf/rune-taskgraph#main`. For a zip or manual install, delete the folder. It
keeps no data outside the plugin store; disabling it leaves that store untouched.

## Compatibility

| Build | What loads | Notes |
| --- | --- | --- |
| OpenCode Desktop (contract 1.22) and later | `init.js` and the `.js` modules | Plugin contract 1.22; the runtime is JavaScript (Psychoscript, CommonJS) |
| OpenCode Rune 1.13 (Luau) | retired 2026-12-08 | the `.luau` tree was removed; only `init.js` ships |

Runs on Windows, macOS and Linux (tested on Windows); `plugin.toml` declares no `os` restriction. The plugin uses
official host APIs only: `Sessions`, `Server`, `Layout`, `Tabs`, `Composer`, the Store, `ui.*`, panels, slots, menus and
the `@` mention provider.

## Commands and settings

| Item | Id | What it does |
| --- | --- | --- |
| Open task graph | `taskgraph.open` | Opens the panel in the side region (`Ctrl+Alt+Shift+T`) |
| Task graph settings | `taskgraph.settings` | Jumps to **Settings › Tasks** |
| Tasks panel | `taskgraph.tasks` | The graph itself, no launcher |
| Detail popover | `taskgraph.detail` | From a press on a card or row: agent, model, provider, prompt, state and timing |
| Composer `+` › Summarize subagents | `taskgraph.summarize` | Inserts a summary of finished subagents into the composer |
| `@task:` mention | `taskgraph.subagents` | Lists the loaded session's subagents in the composer picker |
| Composer strip / titlebar badge | `taskgraph.composer-strip`, `taskgraph.titlebar-badge` | Open the Tasks panel; shown only with subagents to report |

Settings:

- **Default view** — `graph`, `tree` or `time`.
- **Fold completed** — group finished subagents into one card per parent.
- **Auto-fit the graph** — re-fit when tasks appear or the panel resizes, until you zoom; after that new tasks are panned
  into view.
- **Open Tasks when a subagent starts** — open the panel on the first child.
- **Don't open on narrow windows** — skip the automatic open when the window is small.
- **Show the subagent strip above the composer** — show or hide the `composer.before` strip (on by default).
- **Show the subagent counter in the title bar** — show or hide the `titlebar.end` badge (on by default).

## How it reads a session

The plugin asks the OpenCode server for the routed session and its children, then groups messages and parts per
session. A child is a session whose parent is another session's id; the agent comes from the session data. States come
from live activity and the session outcome: a session marked busy is **running**; once settled, `succeeded` is **done**,
`failed` is **error**, `interrupted` is **stopped** and anything else is **idle**. The activity line comes from the
newest assistant messages: a running or streaming tool, a reasoning block, or a summary of the tools used.

Nothing is inferred from the name of a task or from its text.

## Modules

| File | Role |
| --- | --- |
| `init.js` | Window half: panel, popover, dialog, commands, settings, slots |
| `family.js` | Loads the session family; live states, prompts, activity details and polling |
| `hierarchy.js` | Recursive session loader with bounded concurrency |
| `graph.js` | Card layout, folding and camera math |
| `timeline.js` | Rounds and batches of the timeline |
| `view.js` | Panel, Tree and Graph renderings, slots, detail popover and prompt dialog |
| `activity.js` | Activity line and reply preview from assistant messages |
| `model.js` | Task tree, states, stats and session record helpers |
| `text.js` | Text helpers (trim, clip, tag stripping, token and duration formatting) |

## Data and privacy

The graph is built from the session the app already has open. The plugin stores only its own settings (view, fold,
auto-fit, auto-open, narrow-window, strip and title-bar badge visibility) in OpenCode Desktop's plugin store. It writes
no files, keeps no history and sends nothing anywhere.

## Troubleshooting

- **The panel is empty.** The session has no subagents yet, or the tab shows a draft. Open a session whose agent called
  `task` and the nodes appear as they start.
- **It does not open by itself.** Check **Open Tasks when a subagent starts** and, on a small window,
  **Don't open on narrow windows**.
- **Old state after a manual update.** A plugin is loaded at startup: **Reload** it in Settings › Extensions › Plugins.
- **Errors.** Open the plugin menu (⋯) › **Inspect** to see its log and heap, as with any OpenCode Desktop plugin.

## License

MIT. See [`../LICENSE`](../LICENSE).
