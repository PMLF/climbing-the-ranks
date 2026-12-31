# Architecture

## Overview

A Next.js application (App Router, TypeScript strict). Pages and route handlers live in `src/app/`. Every request passes through `src/proxy.ts`, which sets a Content-Security-Policy with a fresh nonce, and the response gets static security headers from `next.config.ts`.

```mermaid
flowchart LR
  Browser -->|request| Proxy["src/proxy.ts<br/>CSP with nonce"]
  Proxy --> App["src/app<br/>pages and route handlers"]
  App --> Lib["src/lib<br/>shared code, validated env"]
  App -->|response + security headers| Browser
```

## Key decisions

See [DECISIONS.md](DECISIONS.md) for the reasoning behind each choice.

## Add-on modules

The template starts with the core only. Each module below is added when a project's brief needs it, together with tests, docs and the relevant security review.

| Module                | Typical choices (confirm in the brief)                |
| --------------------- | ----------------------------------------------------- |
| Authentication        | A proven provider or library, never custom crypto     |
| Database              | Managed database with an ORM and versioned migrations |
| Internationalisation  | Externalised strings, locale-aware formatting         |
| Payments / e-commerce | Hosted provider, webhooks verified by signature       |
| Forms and email       | Validation, rate limiting, spam protection            |
| CMS or admin          | Editor access for non-technical people                |
| Analytics             | Privacy-friendly, no cookies where possible           |
| AI features           | Prompt-injection defences, cost caps                  |
| Game loop             | Server-side validation of scores and progress         |

## Data flow

The career lives in the browser's local storage and is checked with Zod whenever it is read or imported. Nothing is sent to a server, except in careers written by a model: there the game state and typed replies go to the story endpoint, and from it to the model that was set up.

## Game structure

- `src/game/` is the game, with no screen code. `rng.ts` (seeded random numbers), `clubs/` (every club, one line each, and the kits), `world.ts` (countries, divisions and clubs), `calendar.ts` (weekends and midweeks), `competitions.ts` (leagues, play-offs, cups, super cups and European competitions, played from the seed), `europe.ts` (the draw of the European league phase), `season.ts` (what changes between seasons), `lower.ts` (the same for the fourth Portuguese division and the districts), `views.ts` (read-only questions the screens ask), `romance.ts` (partner story), `staff.ts` (who holds each club job, and sackings, moves and retirements), `player.ts`, `people.ts` (people created when met), `events.ts` and `scenes.ts` (story content as data), `stories/` (long branching storylines and one-off scenes), `cliffhanger.ts` (what a week leaves open, with the hints in `stories/hints.ts`), `peer.ts` (the career rival, with his scenes in `stories/peer.ts`), `farewell.ts` (goodbyes and reunions, written once and cast with whoever they concern), `dice.ts`, `story.ts` (picks scenes, rolls, applies effects), `match.ts`, `matchplay.ts` (a match as it is played), `moments/` (the key moments, by zone of the pitch), `opponent.ts` (how good the other side is, and what that changes), `approach.ts` (how the player plays and how hard he works, and what it costs), `training.ts` (what the coach wants from the week, and the drill), `takers.ts` (who takes penalties and free kicks, and how it is earned), `shootout.ts` (penalties after a level cup tie, kick by kick), `discipline.ts` (cards that add up, and bans), `contracts.ts` (wages, contracts, savings and paid help), `loans.ts` (who may go on loan, where to, and who asks for him), `shirts.ts` (which numbers the player can have), `captaincy.ts` (the armband, and which scenes have another captain in them), `monthly.ts` (the player of the month), `commentary.ts` (goals and cards as they are told), `heard.ts` (what has been said to the player), `tips.ts` (which tips for new players have been read), `game.ts` (the weekly steps) and `state.ts` (the save, checked with Zod).
- `ranking.ts` holds the best players in the world, how the player compares with them, the steps to the top and the top scorer. `gala.ts` and `galaScenes.ts` are the award: the invitation, the scenes and naming the winner.
- `characters.ts` and `dialogue.ts` hold the people's depth and what they say.
- `openings/` holds how a career begins: how the club found the player, the scenes in which each person can be met, and the draw. `preseason.ts` has the first six of them and the later pre-seasons.
- `src/game/pitch/` is what is played in 3D during matches, also with no screen code: how players move (`run.ts`, `strike.ts`, `kick.ts`, `tackle.ts`, `header.ts`, `keeper.ts`), the flight of the ball (`ball.ts`), who gets to it if it comes back (`rebound.ts`), aiming (`aim.ts`), the circle that opens and closes meanwhile (`steady.ts`), what a team-mate does with the ball (`mate.ts`) and what comes of each play. `generate.ts` makes up an open play from a seed and a template and only accepts it once it has been played through and proven fair; `open.ts` says what comes of it, offside included. `finish.ts` and `header.ts` are the two ways of meeting a cross (`meeting.ts`), `aerial.ts` is a cross into your own box, `stop.ts` a forward to stop near goal, `corner.ts` a corner to take, `layoff.ts` a cross to send on to a team-mate and `wall.ts` a free kick. `shots.ts` turns the player's attributes into how hard a play is, and its result into a match outcome. It is decided and saved before it is shown.
- `src/components/pitch/` draws it with three.js: one scene for each kind of play, over a shared stadium (`PitchView.ts`), cameras worked out from what has to be seen (`framing.ts`), what happens after a shot (`ReboundScene.ts`), a shared way of aiming by pulling the ball back (`AimScene.ts`, on screen `AimGame.tsx`) and, for those with a right moment, a shared clock (`TimedScene.ts`, on screen `TimedGame.tsx`). `Overlay.tsx` is the full-screen dialog they open in, for a moment of a match (`MatchMoment.tsx`) or the drill of the week (`Drill.tsx`).
- `honours.ts` puts what is won in the story, `Celebration.tsx` shows the biggest over the whole screen, and `pitch/CelebrationScene.ts` draws it with the prizes from `pitch/prizes.ts`. `Prize.tsx` has the flat drawings.
- `sharing.ts` works out what a shared picture says, `components/cards/` draws it, and `ShareButton.tsx` shows it, makes a file of it (`pictureOf.ts`) and shares or saves it (`share.ts`, `saveFile.ts`). `challenge.ts` writes and reads the link in `Challenge.tsx`.
- `src/components/` are the four screens (start, new career, play as a chat, season end). `LiveMatch.tsx` runs the on-screen match clock; the game itself has already decided what happens up to the next choice. `useReveal.ts` shows new story entries one at a time.
- `story.ts` also decides what may come up: which facts a scene needs, how long it rests, how many storylines run at once, and the choice behind it (`causes` in the save, shown as a "because" line).
- Everything random is seeded with the career, the season and the week. A seed without the season repeats every year; for matches, use `diceSeed` in `seasonData.ts`.
- `fuzz.test.ts` plays careers by pressing any button at any time. A new kind of step belongs in its list.
- A save holds the seed and what changed. The world's results are replayed from the seed, so reloading never rerolls anything.
