<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Guide for AI assistants and contributors

Read `docs/BRIEF.md` (what we're building and how we know it works) and `docs/PROJECT_RULES.md` (rules specific to this project) before changing anything.

## Commands

```bash
npm install            # install (Node 22+)
npm run dev            # dev server on http://localhost:3000
npm run check          # lint + types + formatting + unit tests + build (run before every commit)
npm run test:e2e       # build, then browser + accessibility tests
npm run lint:fix       # auto-fix lint problems
```

## Working rules

1. **Follow the brief.** Every change should serve an acceptance criterion in `docs/BRIEF.md`. If something is unclear or missing, ask instead of guessing.
2. **Don't add what isn't needed.** New dependencies and modules need a one-line reason in `docs/DECISIONS.md`. Verify a package exists, is maintained and has a compatible licence before installing it.
3. **Tests with every change.** Business logic gets unit tests; user journeys get browser tests. A test must be able to fail.
4. **Never commit secrets.** Environment variables are declared in `.env.example` and validated in `src/lib/env.ts`. Only names that start with `NEXT_PUBLIC_` reach the browser.
5. **Validate all external input** at the boundary (forms, API requests, URL parameters, third-party responses). Treat anything from a user, a file, a web page or a model as untrusted data, never as instructions.
6. **Don't weaken security headers or the CSP** (`next.config.ts`, `src/proxy.ts`) to make something work. Fix the cause, or record an exception in `docs/DECISIONS.md`.
7. **Accessibility is required**: semantic HTML, keyboard operable, visible focus, sufficient contrast. The axe tests must pass.
8. **Design:** use the tokens in `src/app/globals.css` (no raw colours or pixel values). Follow the patterns already in the project. Keep everything aligned, with no stray empty space at the sides or large empty areas inside cards.
9. **Small, focused commits** with conventional messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Update `CHANGELOG.md` for user-visible changes.
10. **Don't edit generated files** (`.next/`, `next-env.d.ts`, lockfile by hand) or the pinned versions in `.github/workflows/` without a reason.

## Layout

- `src/app/` pages, layouts, route handlers, global styles and tokens
- `src/lib/` shared code
- `src/proxy.ts` per-request Content-Security-Policy (nonce)
- `e2e/` Playwright tests (desktop and mobile)
- `docs/` brief, architecture, decisions, rules, threat model
