# Contributing

Thanks for helping. A few ground rules keep the project healthy.

1. **Start from the brief.** Read `docs/BRIEF.md` and `docs/PROJECT_RULES.md`. If your change isn't covered, open an issue or ask first.
2. **Set up:** Node 22+, `npm install`, copy `.env.example` to `.env.local`.
3. **Work in small branches** and commit with conventional messages (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
4. **Before opening a pull request**, run `npm run check` (and `npm run test:e2e` for UI changes). The pre-commit hook runs lint and type checks for you.
5. **Include tests** for logic and for user-visible behaviour, and keep accessibility in mind: keyboard use, focus, contrast, labels.
6. **Don't add secrets, personal data or unlicensed assets.** Record new assets and dependencies in `docs/ASSETS_AND_LICENSES.md`.
7. **Explain notable decisions** in `docs/DECISIONS.md` and user-visible changes in `CHANGELOG.md`.

AI assistants should also read [`AGENTS.md`](AGENTS.md).
