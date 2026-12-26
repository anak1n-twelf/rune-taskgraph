# Contributing

Task graph is licensed under the MIT License in `LICENSE`. By submitting a contribution you agree that it may be
distributed under that license, and that you have the rights needed to submit it.

## Changes

- Keep the diff small.
- Plugins are JS only (`init.js`, Psychoscript runtime); there is no `.luau` tree. Modules are CommonJS and stay parseable with `node --check`.
- Add every user-facing string to both `taskgraph/locales/en.json` and `taskgraph/locales/es.json`.
- Run `node dev/verify.mjs` and `node --test taskgraph/test/*.test.js` before opening a pull request; CI runs both. With pnpm, `pnpm verify` and `pnpm test` run the same scripts.
- There are unit tests in `taskgraph/test` but no automated UI tests: load the plugin in OpenCode Desktop and look at the app.
- Do not commit credentials, session ids, real transcripts or personal absolute paths.

## Reports

Use the issue templates for bugs and features. Report vulnerabilities through GitHub Security Advisories, as described
in `SECURITY.md`.