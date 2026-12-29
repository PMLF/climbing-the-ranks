# Climbing the Ranks

A story-driven football career RPG where your decisions and dice rolls shape your life, on and off the pitch.

**Status:** ready for a first release. Create a 17-year-old, pick a club, and play a whole career: weekly training, story decisions with dice rolls, and matches with the big moments in 3D, in leagues and cups with promotion, relegation, European competitions, a national team and a life off the pitch. See [`docs/BRIEF.md`](docs/BRIEF.md).

## Quick start

Requires Node 22 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

## Generated stories (optional)

A career can be told with the written scenes, or with scenes a language model writes as you play, where you can also answer in your own words. The second choice appears on the new career screen once a model is set in `.env.local`. Any service that speaks the OpenAI chat format works; `.env.example` has settings for Google Gemini, Groq and Ollama.

1. Get a free key (for Gemini, at [aistudio.google.com](https://aistudio.google.com)), or run a model on your computer with Ollama, which needs no key.
2. Fill in `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY` in `.env.local`. Never commit that file.
3. Restart `npm run dev` and choose "Written as you play" for a new career.

The model receives your career (including the name you gave your player) and what you type. Free services may keep it or use it, so do not type anything personal. This is meant for your own use: do not put a server with your key on a public address.

## The site

`npm run build:site` makes the game as plain files in `out/`, with no server and no generated stories. Set `NEXT_PUBLIC_BASE_PATH` to the folder it will be served from. The `Pages` workflow does it for `pedrofonseca.dev/climbing-the-ranks`, only when it is started by hand.

## Commands

| Command                   | What it does                                                  |
| ------------------------- | ------------------------------------------------------------- |
| `npm run dev`             | Start the development server                                  |
| `npm run check`           | Lint, type-check, formatting, unit tests with coverage, build |
| `npm run build:site`      | Build the game without a server, into `out/`                  |
| `npm run test`            | Unit tests                                                    |
| `npm run test:e2e`        | Build, then run browser and accessibility tests               |
| `npm run lint:fix`        | Fix lint problems automatically                               |
| `npm run format`          | Format all files                                              |
| `npm run audit`           | Fail on high or critical dependency vulnerabilities           |
| `npm run check:leftovers` | List scaffold placeholders that still need replacing          |

Browser tests need a browser: run `npx playwright install chromium` once, or set `PW_CHANNEL=chrome` to use an installed Chrome, or `PW_EXECUTABLE` to the path of a Chromium.

CI tests each change in two browsers, and in all of them once a week. To run them all now: `gh workflow run ci.yml`.

To judge a movement frame by frame: `node scripts/contact-sheet/sheet.mjs OUT_DIR "kick|from=-0.3&to=0.3&view=side"`.

## For development

- `/shot`, `/free-kick`, `/attack`, `/finish`, `/header`, `/aerial`, `/stop`, `/lay-off`, `/corner`, `/tackle` and `/save`: the 3D moments one at a time, for the browser tests. They only exist in a build with `PRACTICE_PAGES=1`.
- `scripts/story-model`: a story model that runs on the owner's Mac. See [`docs/STORY_MODEL.md`](docs/STORY_MODEL.md).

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

## A work of fiction

Climbing the Ranks is an unofficial game. The people in it are invented, and any resemblance to real people is a coincidence. Clubs and competitions go by names of the game's own, and their players, staff, results and stories are made up. The game is not connected to, approved by or sponsored by any real club, league or federation, and uses no badges, sponsors or logos of theirs.

## Licence

All rights reserved. See [`LICENSE`](LICENSE).
