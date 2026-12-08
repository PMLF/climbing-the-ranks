# Climbing the Ranks

A story-driven football career RPG where your decisions and dice rolls shape your life, on and off the pitch.

**Status:** first playable version: create a 17-year-old, pick a club, and play a season of weekly training, story decisions with dice rolls, and matches in a four-country world with leagues, cups and continental competitions. Careers run season after season with promotion, relegation, European competitions and a life off the pitch. 18 story events so far (40 planned). See [`docs/BRIEF.md`](docs/BRIEF.md).

## Quick start

Requires Node 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

## Commands

| Command                   | What it does                                                  |
| ------------------------- | ------------------------------------------------------------- |
| `npm run dev`             | Start the development server                                  |
| `npm run check`           | Lint, type-check, formatting, unit tests with coverage, build |
| `npm run test`            | Unit tests                                                    |
| `npm run test:e2e`        | Build, then run browser and accessibility tests               |
| `npm run lint:fix`        | Fix lint problems automatically                               |
| `npm run format`          | Format all files                                              |
| `npm run audit`           | Fail on high or critical dependency vulnerabilities           |
| `npm run check:leftovers` | List scaffold placeholders that still need replacing          |

Browser tests need a browser: run `npx playwright install chromium` once, or set `PW_CHANNEL=chrome` to use an installed Chrome.

## Structure

```
src/
  app/            Pages, layouts, route handlers, global styles and tokens
  lib/            Shared code (validated environment variables)
  proxy.ts        Per-request Content-Security-Policy
e2e/              Browser and accessibility tests
docs/             Brief, architecture, decisions, rules, threat model
scripts/          Small project scripts
.github/          CI, Dependabot, pull request template
```

## Licence

All rights reserved. See [`LICENSE`](LICENSE).
