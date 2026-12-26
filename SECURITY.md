# Security

Task graph is local code. It runs inside OpenCode Desktop with the privileges of the user who launched the app.

It reads the sessions the OpenCode server already exposes to the window, and stores its own settings (view, fold,
auto-fit, auto-open, narrow-window and visibility switches) in OpenCode Desktop's plugin store. It writes no files,
starts no processes, opens no network connections of its own and edits no session.

Review the source before you install it. Do not install it into the application directory, and do not load it both
from `~/.config/opencode/plugins` and from a local path in `opencode.jsonc`.

## Reporting a vulnerability

Report vulnerabilities privately with a GitHub Security Advisory on this repository. Please do not file a public issue
for a problem that is still unfixed. We will acknowledge a report within 7 days.

In the report, include the plugin version, the OpenCode Desktop version and a minimal way to reproduce the issue. Do not
include real session transcripts, credentials or personal paths.