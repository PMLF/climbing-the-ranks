# Project starter

A minimal, quality-first starting point for apps, games and websites. It contains only what almost every project needs, with security, accessibility and testing already wired in. Anything else is added later as an optional module, so there is nothing to clean up.

> **Starting a new project from this template?** Open [`docs/START_HERE.md`](docs/START_HERE.md) first. When you finish it, replace this README with your project's own (the structure is at the bottom of this file).

## What's included

- **Next.js** (App Router) and **TypeScript** in strict mode
- **Security**: strict nonce-based Content-Security-Policy, HSTS and other headers, validated environment variables, no framework banner, health endpoint
- **Accessibility**: skip link, visible focus, reduced-motion and dark-mode support, automated axe checks on every build
- **Design tokens**: colours, type, spacing and motion in one place (`src/app/globals.css`)
- **Quality tooling**: ESLint (accessibility and security rules), Prettier, pre-commit hooks, unit tests (Vitest), browser tests (Playwright on desktop and mobile)
- **CI**: lint, types, tests, build, accessibility, Lighthouse budgets, dependency audit and secret scan, with third-party actions pinned to commit SHAs
- **Docs skeleton**: brief, architecture, decisions, project rules, threat model, security policy and an `AGENTS.md` so AI assistants can contribute safely
- **SEO basics**: metadata, `robots.txt`, `sitemap.xml`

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

## Adding features

Add only what the approved brief needs. Typical add-on modules: authentication, database, internationalisation, payments, forms and email, CMS or admin area, analytics, AI features, a game loop. Each one comes with its own tests, docs and security review. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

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

No licence is included on purpose: choose one per project (see `docs/START_HERE.md`).
