# Start here

This file guides the first setup of a new project made from this template. **Delete it when every step is done.** CI then starts checking that no placeholders are left (`npm run check:leftovers`).

## 1. Set up the project

- [ ] Clone the new repo, run `npm install`, copy `.env.example` to `.env.local`
- [ ] Rename the project in `package.json` (`name`, `description`), `src/app/layout.tsx` (title and description) and the README
- [ ] Choose a licence and add a `LICENSE` file (open source: MIT or Apache-2.0 are common; client work: "all rights reserved"). None is included on purpose
- [ ] Run `npm run check` and `npm run test:e2e` to confirm everything passes before you change anything

## 2. Define the project (before any feature code)

- [ ] Fill in `docs/BRIEF.md` and get it approved. It defines the acceptance criteria that decide what "works" means
- [ ] Fill in `docs/PROJECT_RULES.md` with rules that apply to this project only
- [ ] Mark each standard in the brief as applies, doesn't apply or adjusted (for example: languages, payments, user accounts)

## 3. Trim to what this project needs

- [ ] Remove anything the brief says isn't needed (for example the health endpoint for a static site)
- [ ] Add only the modules the brief lists (authentication, database, i18n, payments, forms and email, CMS, analytics, AI, game loop...), each with tests and docs
- [ ] Replace the placeholder home page and the colour, type and spacing tokens in `src/app/globals.css`

## 4. Repository settings (on GitHub)

- [ ] Protect `main`: require pull requests and passing CI checks
- [ ] Turn on Dependabot alerts, secret scanning with push protection and private vulnerability reporting. Turn on code scanning (CodeQL) if the repo is public or your plan includes it
- [ ] Turn on two-factor authentication for every account with access
- [ ] Add repository secrets only when needed, never in code

## 5. Before the first release

- [ ] Add `/.well-known/security.txt` with a real contact (sites)
- [ ] Fill in `docs/THREAT_MODEL.md` and `docs/ASSETS_AND_LICENSES.md`
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real address in the hosting settings
- [ ] Privacy policy, cookie behaviour and other legal pages, if the project collects data or sells to consumers
- [ ] Hosting, domain and DNS (default hosting: Vercel for Next.js), monitoring, backups and a rollback plan
- [ ] Production deployment only after the owner approves it

Delete this file, then run `npm run check:leftovers` to confirm nothing is left to replace.
