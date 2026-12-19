# Task graph — plugin manual

The live subagent hierarchy of the session on screen, as a tree or a card graph.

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

- **Nodes.** The main session and every subagent under it, with the agent, the model, the task, token usage and elapsed time.
- **States.** Running, waiting on a tool, done and failed, taken from the session's own messages and parts.
- **Two views.** Tree for the shape of the work, cards for the content of each task.
- **Follow.** New tasks can be brought into view, completed branches can fold, and the panel can open itself when a
  subagent starts.
- **In the composer.** When the session has subagents, a compact strip above the composer shows how many exist and
  how many are running, and opens the Tasks panel. `@task:` mentions list the session's subagents, and **Summarize
  subagents** in the composer's `+` menu inserts a summary of the finished ones into the prompt.
- **In the titlebar.** While any subagent is running or failed, a compact "N running / M failed" badge opens the
  Tasks panel.

It is a read-only view: it never starts, stops or edits a session.

## Install

1. Copy `taskgraph/` into `%APPDATA%\rune-opencode\plugins\taskgraph`, or pass the parent folder with `--plugin-dir`
   for a development check. Never both at the same time.
2. Restart Rune if the panel does not appear, then **Settings › Extensions › Plugins › Task graph** and enable it.
3. Open a session with subagents. The panel is in the side region; **Open task graph** in the palette opens it.

### Uninstall

Disable it in **Settings › Extensions › Plugins**, or delete the `taskgraph` folder. It keeps no data outside the
plugin store; disabling it leaves that store untouched.

## Compatibility

| Build | What loads | Notes |
| --- | --- | --- |
| Rune 1.22 (dev-1493) and later | `init.js` and the `.js` modules | Plugin contract 1.22; the runtime is JavaScript (Psychoscript, CommonJS) |
| Rune 1.13 (Luau) | retired 2026-12-08 | the `.luau` tree was removed; only `init.js` ships |

Windows is the supported platform. The plugin uses official host APIs only: `Sessions`, `Models`, `Layout`,
`Composer`, the Store, `ui.*`, slots, menus and the `@` mention provider.

## Commands and settings

| Item | Id | What it does |
| --- | --- | --- |
| Open task graph | `taskgraph.open` | Opens the panel in the side region (`Ctrl+Alt+Shift+T`) |
| Task graph settings | `taskgraph.settings` | Jumps to **Settings › Task graph** |
| Tasks panel | `taskgraph.tasks` | The graph itself, no launcher |
| Detail popover | `taskgraph.detail` | One node: agent, model, prompt, state and timing |
| Composer `+` › Summarize subagents | `taskgraph.summarize` | Inserts a summary of finished subagents into the composer |
| `@task:` mention | `taskgraph.subagents` | Lists the loaded session's subagents in the composer picker |
| Composer strip / titlebar badge | `taskgraph.composer-strip`, `taskgraph.titlebar-badge` | Open the Tasks panel; shown only with subagents to report |

Settings:

- **Default view** — `tree` or `cards`.
- **Fold completed** — collapse branches whose subagents ended.
- **Follow new tasks** — keep the newest node in view.
- **Open Tasks when a subagent starts** — open the panel on the first child.
- **Don't open on narrow windows** — skip the automatic open when the window is small.
- **Show the subagent strip above the composer** — show or hide the `composer.before` strip (on by default).
- **Show the subagent counter in the title bar** — show or hide the `titlebar.end` badge (on by default).

## How it reads a session

The plugin asks the OpenCode server for the routed session and its children, then groups messages and parts per
session. A child is a session whose parent is another session's id; an agent and a model come from the message that
spawned it. States come from the last message and its parts:

- a unfinished part, or a running tool, is **waiting**;
- a turn that is still producing messages is **running**;
- a final assistant message is **done**;
- an error part or a session marked as failed is **failed**.

Nothing is inferred from the name of a task or from its text.

## Modules

| File | Role |
| --- | --- |
| `init.js` | Window half: panel, page, commands, settings, popover |
| `family.js` | Reads the session tree and its messages |
| `hierarchy.js` | Nodes, order and fold state |
| `graph.js` | Layout for the card graph |
| `view.js` | The two renderings |
| `activity.js` | Activity and timing per node |
| `model.js` | Records and normalisation |
| `text.js` | Text helpers (titles, previews, byte cuts) |

## Data and privacy

The graph is built from the session the app already has open. The plugin stores only its own settings (view, fold,
follow, auto-open, strip and badge visibility) in Rune's plugin store. It writes no files, keeps no history and sends nothing anywhere.

## Troubleshooting

- **The panel is empty.** The session has no subagents yet, or the tab shows a draft. Open a session whose agent called
  `task` and the nodes appear as they start.
- **It does not open by itself.** Check **Open Tasks when a subagent starts** and, on a small window,
  **Don't open on narrow windows**.
- **Old state after an update.** A plugin is loaded at startup: **Reload** it in Settings › Extensions › Plugins.
- **Errors.** Open the plugin menu (⋯) › **Inspect** to see its log and heap, as with any Rune plugin.

## License

MIT. See [`../LICENSE`](../LICENSE).
