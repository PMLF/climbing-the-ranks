# Decisions

Short records of choices that shape the project. Add a new entry whenever you add a dependency or module, change a default, or accept an exception. Newest at the bottom.

## 001. Next.js, React and TypeScript (strict)

**Why:** A widely used, well-documented stack that suits sites and apps, with strong typing and good tooling. **Alternative:** a plain static site generator for brochure sites that need no interactivity, or a game engine for games. Choose per project in the brief.

## 002. Nonce-based Content-Security-Policy, pages rendered per request

**Why:** A strict CSP with a fresh nonce blocks injected scripts, the most damaging class of web attack. Next.js can only attach nonces to pages rendered per request, so the root layout opts in with `await connection()`.
**Trade-off:** pages are not served as pre-built static files, so they need a server and don't get the same CDN caching. This is fast enough for most projects.
**Alternative:** for a purely static site, drop `src/proxy.ts` and the `connection()` call, and use a hash-based CSP with static pages.

## 003. System font stack, no external requests

**Why:** Fast, private (no third-party font servers, which matters for GDPR) and nothing to block in the CSP. Projects can self-host a brand font when needed.

## 004. Tests: Vitest for logic, Playwright with axe for journeys and accessibility

**Why:** Fast feedback on logic, and real-browser checks on desktop and mobile that include WCAG 2.2 AA automated rules and the security headers.

## 005. Third-party GitHub Actions pinned to commit SHAs

**Why:** Tags can be moved; commit SHAs can't. This protects the build pipeline from a compromised action. Dependabot keeps them current.

## 006. No licence file in the template

**Why:** The right licence differs per project (open source or client work). Choosing one is a step in `START_HERE.md`.

## 007. Code scanning (CodeQL) is not in the template workflows

**Why:** It's free for public repositories but needs a paid plan for private ones, so a default workflow would fail on private repos. Turn it on in repository settings when available.

## 008. CI: four jobs, secret scan with gitleaks, Lighthouse reports kept as artifacts

**Why:** `quality` (lint, types, format, unit tests with coverage, build), `e2e` (Playwright on Chromium, Firefox and WebKit, desktop and mobile, with axe), `lighthouse` (budgets in `lighthouserc.json`) and `security` (`npm audit` plus gitleaks) each fail independently. Lighthouse results are saved as a workflow artifact instead of Google's public temporary storage, so private repositories don't publish reports. Workflow permissions default to read-only. `@lhci/cli` runs through `npx` at a pinned version, so it is not a project dependency.
**Note:** `gitleaks-action` is free for personal accounts but needs a licence key in organisation repositories. Swap it for another scanner there.

## 009. CSP `upgrade-insecure-requests` is skipped for plain-http localhost

**Why:** WebKit (Safari) upgrades `http://localhost` sub-resources to https, which fails, so WebKit browser tests and local production runs broke. Chromium and Firefox exempt localhost. The directive is still sent for every other host and for https, so deployed sites are unchanged. **Exception recorded per AGENTS.md rule 6.**
