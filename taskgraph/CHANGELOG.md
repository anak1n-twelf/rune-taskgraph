# Changelog

## Unreleased

- **OpenCode Desktop package.** Root `package.json` (version 0.7.0) exports `./gui-experimental` so `opencode plugin add github:anak1n-twelf/rune-taskgraph#main` installs the plugin.
- **Verification and release automation.** `dev/verify.mjs` checks the package, manifest, syntax, locales and that no fonts are bundled; CI runs it with the unit tests, and tagged releases build the zip and notes from this changelog.
- **Docs and templates.** The root README, new Spanish README, SECURITY, CONTRIBUTING and the GitHub issue and PR templates now describe OpenCode Desktop, its package install and cross-platform support.

## 0.7.0 - 2026-12-25

- **A quieter timeline.** Each session is one line of text and a thin bar. What ended is neutral, fainter if
  it was stopped; colour is only for what runs, failed or needs you. Each batch says when it ran and
  how many subagents it had, over a scale with only its start and end. Any state but done is written out. The grid,
  the tool marks, the legend and the grey box are gone. State and model are in the row's tooltip and in the detail, and the arrow
  to the conversation appears when you point at a row. The timeline no longer reads tool calls, so it opens lighter.

## 0.6.1 - 2026-12-22

- **The Tasks panel draws again.** The camera kept a reference to its panel while the panel kept a reference to its
  camera, and the runtime refuses to store a circular value. Both are now kept apart.

## 0.6.0 - 2026-12-22

- **Never another session's graph.** Going from one session to another shows "Loading…" until its own subagents are in.
  Before, the panel, the strip, the badge, `@task:` and **Summarize subagents** could use the previous session's.
- **Quiet while the panel is closed.** Prompts and replies are read only while something shows them. **Summarize
  subagents** reads what it needs when you choose it. Before, a session with 100 subagents cost hundreds of requests.
- **The graph stays where you leave it.** Dragging a zoomed graph no longer jumps to a card, and Alt + wheel keeps the
  point under the pointer in place on small graphs too. A subagent that appears while you drag is brought into view when
  you let go.
- **"Needs you" shows at once,** with the panel closed too, instead of at the next update.
- **Solid cards.** Folded, finished and selected cards no longer let the grid or a theme's wallpaper through.
- **Clearer colours.** The state reads as a tinted pill, each model has its own dot, and the card you are on carries the
  theme's accent.
- **Nothing gets lost in between.** A subagent created while the graph loads stays in it, a late answer no longer replaces
  a newer one, and side chats are found however many sessions came after them.
- **Lighter.** A drag moves the graph without rebuilding cards, header, strip or badge; long prompts are no longer walked
  whole on every change; the timeline reads only what is new once a subagent ends; and the one-second clock runs only
  while a running subagent is on screen.
- **It opens for every real subagent,** also when an Evolve reviewer starts right after it.
- **Changing the language** also changes the activity of each card.
- Removed code that only a retired test build of OpenCode used.

## 0.5.0 - Unreleased

- **A button to the conversation.** The arrow on each card and tree row enters that subagent in the same tab, as a
  press on it in the chat does: breadcrumb on top, `Esc` back to the main session, the graph still beside it. A press
  on the card shows its detail, which has the same button. Side chat is no longer needed to read a subagent.
- **Timeline, a third view.** A bar per subagent, from start to end, with its tool calls marked inside: what ran at the
  same time, what was a pause, and which one ran alone while the others were done. Subagents started more than five
  minutes apart get a section of their own, newest first, so a session left overnight stays readable. In a narrow panel
  names sit above their bar, which takes the whole width. It works on past sessions too.
- **The model of every node.** Cards, tree rows and the detail popover name the model each session runs with, by its
  catalog name and variant (`DeepSeek V4.1 Flash · high`); the detail adds the provider. It replaces the
  "Continuable" tag, which every subagent card repeated, and follows a session that switches model.
- **Needs you.** A subagent waiting for a permission or an answer shows in amber and in the counts.
- **Lighter on large families.** A card redraws only when its own data changes, long trees draw only the rows on
  screen, and new subagents join the graph without reading the whole family again.
- **Solid cards.** Folded, finished and selected cards no longer let the grid or a theme's wallpaper through.
- **OpenCode Desktop package.** `opencode plugin add github:anak1n-twelf/rune-taskgraph#main` installs and updates it.

## 0.4.2 - 2026-12-18

- **Smooth dragging on the official host.** Wheel and drag repaints now schedule with `task.defer` (at the end of
  the event batch, before the frame) instead of a 24 ms delay, so panning follows the display refresh rate up to
  240 Hz and no longer sits at ~40 fps with a 24 ms lag. The card layer is built in world coordinates inside a
  pinned, clipped box at the camera offset and memoized by layout data, zoom, selected session, theme and locale:
  while the zoom does not change, a drag only moves the box and rebuilds no card.

## 0.4.1 - 2026-12-18

- **Switches for the composer strip and the titlebar badge.** Settings › Task graph gains **Show the subagent strip
  above the composer** and **Show the subagent counter in the title bar**, both on by default (stored settings without
  the new keys keep them visible). Toggling a switch shows or hides that contribution immediately, without a reload.

## 0.4.0 - 2026-12-18

- **Contract 1.22.** The plugin now declares `contract = "1.22"` and uses the host slots, menus and mention providers
  added in 1.22. Each new contribution is guarded so a host that rejects it leaves the rest of the plugin loading; no
  new capability is needed.
- **Subagent strip above the composer.** `composer.before` shows a compact "N subagents · M running" strip when the
  session has subagents and opens the Tasks panel on press; it renders nothing otherwise.
- **`@task:` mentions.** A mention provider lists the session's subagents already loaded in memory (synchronous, at
  most 32 items), with their state and agent as description.
- **Summarize subagents.** The composer's `+` menu gains **Summarize subagents**, which inserts a plain-text summary
  of the finished subagents (title, state, prompt and newest reply previews) into the active composer.
- **Titlebar badge.** `titlebar.end` shows "N running / M failed" while any subagent is running or failed and opens
  the Tasks panel on press.

## 0.3.5 - 2026-12-18

- **Official OpenCode Desktop 2.6+ keeps the plugin camera.** Official hosts on contract 1.22 ship a 2D vector `ui.canvas`
  alongside `ui.chart`; the plugin now uses the host pan/zoom camera only where `ui.canvas` is the fork's (no
  `ui.chart`) and routes official hosts to the `ui.surface` camera, so the graph no longer lands in a corner without
  pan, zoom or toolbar zoom controls. Thanks to @giannisCKS for the report and fix in #2.
- **Smooth panning and zooming on `ui.surface`.** The layout cache no longer rebuilds on every pointer event (folds
  carry their own counter), the connector SVG is cached once per layout as a raster capped at 1.5× and scaled by the GPU,
  the dot grid is rasterized at 1× up to 1600 px, wheel and drag repaints coalesce in a 24 ms task, and off-screen cards are culled
  (±48 px). Batched wheel events now accumulate instead of overwriting each other, and sub-pixel scroll deltas are
  no longer dropped.

## 0.3.4 - 2026-12-17

- **Installer and updater point at `init.js`.** The README agent-install prompt and `dev/update.ps1` now check for
  `taskgraph/init.js` instead of the retired `init.luau`, `plugin.schema.json` expects `.js` entry modules, and the
  repo docs drop their last Luau references. No plugin code changed in this release.

## 0.3.3 - 2026-12-13

- **No cut cards in either camera.** When the panel resizes or the graph grows, the zoom is pulled back to the
  whole-graph fit even after zooming or panning (the scroll fallback included), so every card stays whole on
  screen; a zoom still holds until the next resize or new node.

## 0.3.2 - 2026-12-13

- **Very responsive, and fast.** Auto-fit now shrinks to 0.4 so the whole graph fits the panel on resize or when
  nodes appear (no more half-cut cards at the readable floor); a new node straddling an edge is panned wholly
  into view, and one whole card is always on screen. The connector raster is cached by layout geometry at a
  quantized zoom and the dot grid by 64 pt buckets, so resize drags and polls do not re-rasterize every frame.

## 0.3.1 - 2026-12-13

- **The graph never leaves the panel.** With the surface camera, resizing the window recentres a moved graph that
  fits or re-clamps one that does not, a new node that appears off-screen is panned into view at the current zoom,
  and at least one card is always visible (the Luau tree's resize clamp, down on every draw).

## 0.3.0 - 2026-12-10

- **Evolve reviewers are not subagents.** Sessions marked `metadata.evolve.reviewer` (the Evolve plugin's hidden
  review forks) are left out of the tree and no longer open the Tasks panel on their own. The mark arrives right
  after the fork is created, so auto-open reads the session once more before revealing the panel.
- **Tokens and elapsed time on every node.** Cards and tree rows now show each session's compact token total and
  duration (previously only inside the detail popover), so a stuck subagent is visible at a glance.
- **JS only.** The retired Luau tree is removed; the plugin ships the JavaScript modules only.

## 0.2.0 - 2026-12-03

- **Open a child or a side chat in the Side chat panel.** With the Side chat plugin loaded, a node opens its session
  in the Side chat panel (cross-plugin panels, contract 1.15). Below 1.15 the button stays disabled with a note.
- **A camera of its own.** Drag the background or turn the wheel to pan, Shift + wheel pans sideways, Alt + wheel
  zooms around the pointer (the host keeps Ctrl + wheel). Zoom buttons zoom around the centre and Fit recentres.
- **The graph stays in the panel.** In the Luau tree, panning, zooming or resizing keeps at least 72 points of the
  graph in view. The JavaScript tree does not clamp yet.
- Targets official OpenCode Rune only; the README no longer mentions a fork.

## 0.1.0 - 2026-12-03

First public release.

- Live subagent hierarchy of the routed session, as a tree or a card graph.
- Model, task, state and time per node, read from the session's own messages and tool calls.
- Ships the JavaScript modules that Rune dev-1391 and later load, next to the Luau tree that 1.13 builds load.
