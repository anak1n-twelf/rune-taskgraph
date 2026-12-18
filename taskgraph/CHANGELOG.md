# Changelog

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
