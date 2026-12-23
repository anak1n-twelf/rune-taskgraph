# Contributing

Task graph is licensed under the MIT License in `LICENSE`. By submitting a contribution you agree that it may be
distributed under that license, and that you have the rights needed to submit it.

## Changes

- Keep the diff small.
- Plugins are JS only (`init.js`, Psychoscript runtime); there is no `.luau` tree. Modules are CommonJS and stay parseable with `node --check`.
- Add every user-facing string to both `taskgraph/locales/en.json` and `taskgraph/locales/es.json`.
- Run the Node suites with `node --test taskgraph/test/*.test.js`; they cover the family loader, model, views,
  timeline and window host. There is no automated UI test, so load the plugin in Rune and look at the app.
- Do not commit credentials, session ids, real transcripts or personal absolute paths.

## Reports

Use the issue templates for bugs and features. Report vulnerabilities through GitHub Security Advisories, as described
in `SECURITY.md`.
