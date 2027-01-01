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

## 010. All rights reserved

**Why:** Private project that may be marketed later. Can be changed before any public release.

## 011. Skip link test uses Option+Tab on WebKit for macOS

**Why:** Safari on macOS only moves focus to links with Option+Tab by default, so the template test failed locally. Other engines and Linux CI keep using Tab.

## 012. Four screens; panels instead of pages

**Why:** The owner wants it simple. Start, new career, play and season end. People, table and news are panels.

## 013. Rolls are derived from the save seed

**Why:** Reloading a save can't reroll a bad result, and any save can be reproduced in tests.

## 014. Public profiles are fixed; hidden twists are drawn per save

**Replaced by 100.**

**Why:** Keeps the same world in every save while making each story different. Needs the owner's confirmation.

## 015. People are created when met, not up front

**Why:** The world does not need a profile for everyone, only for people the player meets. Club people were generated from a fixed world seed, which 100 changed; family, friends and agent use the save seed.

## 016. Small, balanced qualification for cup and continental places

**Why:** With four leagues, only the top 2 of each first division enter the main continental competition and places 3 and 4 the second, so competitions stay balanced and small. Single-match knockouts keep them simple.

## 017. Object-injection lint rule is off for game rules and screens only

**Why:** `src/game` and `src/components` index records by typed ids and attribute names that come from code. Visitor input never becomes a key: imported saves are validated by a schema first. The rule stays on everywhere else.

## 018. Coverage is measured on business logic; screens are covered by browser tests

**Why:** The brief asks for 80% on business logic. Screens (`src/components`) are exercised end to end in `e2e/` with accessibility checks instead of unit tests.

## 019. Zod runs without run-time code generation in the browser

**Why:** The strict CSP forbids `eval`-style code and Firefox reports Zod's feature check as a violation. `z.config({ jitless: true })` in `src/game/state.ts` avoids it without weakening the CSP (AGENTS.md rule 6).

## 020. Matches are played one key moment at a time

**Why:** The player should feel they decide the outcome. The simulation gives the score the match would have had, and the player's choices on a few key moments add or remove goals. The final score replaces the simulated one for the league table and for cup and continental progress (saved as `overrides`).

## 021. Training has focus, intensity and energy

**Why:** Training was a choice with no cost. Intensity now trades faster progress for energy and injury risk, and tired players do worse in rolls and matches.

## 022. Saves from before this version are not loaded

**Why:** Club names and ids changed, so the save version went from 1 to 2. Older saves are ignored instead of breaking.

## 023. Club colours are data, not design tokens

**Why:** Badge and kit colours in `src/game/world.ts` identify clubs and are the one place raw colours are allowed.

## 024. The play screen is a chat, replacing the pop-up panels

**Why:** The owner wants the story to read as a conversation with its history. The save keeps the last 400 entries. This replaces decision 012's panels with side columns on desktop and tabs on phones.

## 025. The live match can be paused and skipped, and honours reduced motion

**Why:** Accessibility rules require a way to stop moving or blinking content, and flashing stays at one blink a second. With reduced motion on, nothing blinks.

## 026. Saves from the previous version are not loaded

**Why:** The story history and pre-season changed the shape of a save (version 3).

## 027. The look follows the Roots game

**Why:** The owner liked it. Cool neutrals with one pitch green, a mown-grass and goal-net background, hairline panels without shadows, label-and-value rows and block meters. In dark mode the primary button uses dark text, because white on that green fails contrast.

## 028. The married-name rule waits for a partner storyline

**Why:** There are no partners or marriage in the game yet, so there is nothing to apply it to. It is recorded in the brief (requirement 48).

## 029. Starters can be substituted, and players can be booked or sent off

**Why:** Cards and substitutions need to happen to be shown, and being taken off is when skipping becomes possible. A bad strength-based challenge earns a card; a red card ends the player's match. Suspensions are not modelled yet.

## 030. Unlimited seasons, ending only in retirement

**Why:** A season rollover is the same code run again, so careers go on indefinitely. A career ends when the player retires: it can be chosen from 32 and is forced at 40, since a footballer cannot play for ever. Speed and strength decline from 31.

## 031. European format with eight clubs (replaces decision 016)

**Why:** It keeps the shape of the Champions League: one league-phase table (six games each), 1st and 2nd straight to the semi-finals, 3rd to 6th in a play-off, 7th and 8th out; two-legged ties and a single final.

## 032. Promotion, relegation and the first season's places

**Why:** Two clubs go up and two down in each country. The first season has no results to go on, so Europe and the super cups are filled by club strength.

## 033. Partners are women and appear from age 18

**Why:** The owner described the player's girlfriend, in a men's football setting. Romance starts at 18 and partners are never younger than 18.

## 034. Saves from the previous version are not loaded

**Why:** Seasons, European competitions and club movement changed the shape of a save (version 4).

## 035. Club jobs are seats, and only changes are saved

**Why:** A club's people are made from the fixed world seed, so a save records only the jobs that have changed hands. Someone the player knows keeps one identity: when they move they take that job at their new club, so they can be met again. Managers go after relegation or a poor finish (and some halfway through), players move or retire. Older saves still load.

## 036. A departure is agreed first and happens after the goodbye

**Why:** Saves hold a short list of people on their way out, with a reason and a week. When it is due, the goodbye is that week's scene and the move happens after the player answers, so the choice can still keep them. One departure is held at a time, to keep goodbyes rare enough to matter.

## 037. Goodbyes and reunions are templates cast with whoever they concern

**Why:** One text per reason covers captains, team-mates, rivals and managers, and the save only stores an id such as `farewell:choice:friend`. Unknown ids are ignored.

## 038. A storyline is a chain of scenes scheduled by the choices

**Why:** No new machinery or saved state per story: each outcome schedules the next chapter, so branching is just data. The schedule carries over the summer. A chapter says what it needs to still make sense (the same club, the same person); otherwise the story ends quietly. At most three run before another can start.

## 039. No story text says how a match went

**Why:** Matches are decided by the engine after the scene. Outcomes talk about training, people and feelings, so they can never contradict the result.

## 040. A second way to tell the story: a language model writes the weekly scenes

**Why:** The owner is playing the game themself and wants richer dialogue, cause and effect and answers in their own words. Written careers are unchanged and make no calls. The model only writes: the engine rolls the dice, fixes the size of every change and refuses anything outside a short list of consequences. The server route takes a description of the game rather than a prompt, is off unless configured, and keeps the key out of the browser. It speaks the common OpenAI chat format with plain `fetch`, so the service can be changed in settings and no dependency is added.

**Consequences:** Generated scenes can be less believable or consistent than written ones, and depend on a service's limits. A failed request can be retried or the scene skipped, so a save is never stuck. Pre-season, goodbyes, reunions and matches stay written.

## 041. Key moments can be shown in 3D, with three.js

**Why:** The owner wants to see a shot and have it move like a real one. three.js (MIT, no dependencies of its own) draws in the browser the game already runs in; a game engine would mean a second program and a large download. It is loaded only when a shot is about to be taken. The version is pinned to 0.187.0 because 0.188.0 was two days old when it was added, and new releases are given time in case one is compromised.

**Consequences:** The page needs WebGL 2 and says so when it is missing. The Content-Security-Policy is unchanged.

## 042. Movements are worked out in code, not recorded

**Why:** No animation files to find, license or download. A movement says where the hips, feet and hands go over time, and the body works out the rest with bones of fixed length. Tests check what makes a movement look wrong: sliding feet, stretched limbs, jumps, a foot that misses the ball. How natural it looks is still judged by eye, with `scripts/contact-sheet`.

**Reference:** The run's leg angles, contact times and arm swing, and the lean into the kick, were measured from the Carnegie Mellon motion capture database (runs 09_01 and 35_17, football kicks 10_03 and 11_01; free to use). Only the measurements are used: no recorded movement is in the project.

## 043. A shot is decided when it is taken; the picture only shows it

**Why:** The same rule as the dice: the result comes from the seeded generator, so slow motion and replays always match and the game does not depend on how fast a device draws. The ring on the goal is exactly the area the ball can land in, and grows towards the corners, so the player sees the risk instead of being told about it.

## 044. A local story model runs in llama.cpp, shut in by the macOS sandbox, instead of Ollama

**Why:** Ollama is a background service with an open port and a downloader. llama.cpp is one program that can be started by hand, given one private socket and refused everything else. Details in `docs/STORY_MODEL.md`. It is an experiment and not connected to the game.

## 045. In a match, a 3D shot replaces the roll, and is kept the moment the ball is struck

**Why:** The player's aim should matter, and so should who they have become: the same modifier that is added to a roll makes the ring on the goal smaller or larger. With the best aim an average player scores about four times in ten and a very good one about six, close to what a good roll gives. The result is saved before it is shown, and comes from the career's own seed, so closing the page does not give a second try. A miss never leads to a goal at the other end, as a bad roll can: that would feel like a punishment for something the player did not see.

**Consequences:** Rolling stays as a choice for each shot and as a setting kept in the browser, not in the career, because it depends on the device. If the 3D part cannot load, the match goes on with a roll.

## 046. A sliding tackle is a matter of timing, and the good moment is shown

**Why:** A defender should have something to do that is not aiming. The forward pushes the ball ahead and catches up with it, as a dribbler does, and the slide wins the ball while it is away from his feet. The circle on the grass is full exactly when a slide started then would win it. The player's modifier makes that moment longer or shorter, so attributes matter as much as in a roll. There is no luck in it, unlike the shot, because missing a well-timed tackle would feel unfair.

**Consequences:** Someone with quick reactions can win most tackles; anyone who would rather not depend on them can roll. Leaving once the run has started counts as not tackling. The slide, the forward's jump and his fall were worked out by hand and judged by eye: no measurements of tackles were found.

## 047. A save is a choice of when to dive

**Why:** Keepers trade reach for certainty: whoever goes early gets to the corners but is guessing. A ring on the goal always holds the spot the ball is going to and closes in during the run-up and the flight. Attributes make the ring smaller from the start. The flight is shown at half speed until the dive, because at full speed nobody could react to a shot from 16 metres.

**Consequences:** Which shot it is comes from the career seed, so it would be the same after a reload. For that reason a goal is recorded as soon as the run-up starts, and the dive replaces it. Leaving or reloading halfway therefore costs the goal. The tackle and the save share one screen (`TimedGame`) and one base scene (`TimedScene`).

## 048. A header is a place to aim and a moment to jump

**Why:** A cross asks for both at once: where to put it and when to go. A clean jump gives a firm header that lands inside the ring on the goal, by the same rules as a shot. A jump that is slightly off still meets the ball, but it is weaker and less accurate; one that is far off misses it. The circle in the air is full exactly when a jump would be clean. Attributes change both the ring and how long that moment lasts.

**Consequences:** The last steps before the jump are stretched or shortened to fit the moment chosen, as players do, so the foot that pushes off can be either one. Leaving once the run has started counts as not jumping. "Head it back across goal" became "Head it at goal", so that the choice says what is played. The movement was worked out by hand and judged by eye: no measurements of headers were used.

## 049. An attack is one choice, made on the run

**Why:** The owner asked for moments where the player can opt for a safe pass, a shot or a riskier pass. Choosing from a list and then playing the choice would take the decision out of the play, so the whole moment is played: the three options stay open until a defender arrives. Each one changes as the run goes on, and the picture shows it. The safe pass always arrives, and is worth more once the defender has been drawn in. The shot gets easier from nearer. The ball in behind is the best chance of a goal, but only just before the runner passes the last defender: earlier it is cut out, later it is offside.

**Consequences:** Such a moment has one way in ("Run at them") in 3D, and its three options to roll for without it; there is no "Roll instead" inside, because there would be three things to roll. Losing the ball never leads to a goal at the other end, as with shots. Everyone runs in a straight line at a steady speed, which keeps offside exact and testable. The body takes up part of the last stride before a kick, so a planted foot can slide a little; the alternative was hips that lurch forward.

## 050. No two breaks are the same

**Why:** With everyone always starting in the same places, the right moment for the ball in behind could be learnt by heart. Now the side the runner is on, how early the run gets past the last defender, how soon and from what angle the other defender arrives, and where everyone starts are drawn for each break, so that the moment has to be seen.

**Consequences:** In a match the draw comes from the career's seed, so leaving and coming back shows the same break. The ranges are narrow enough that every break leaves time for all three choices and no completed pass rolls through a defender; the tests check this over many breaks. The texts and the help no longer say left or right.

## 051. In goal, the safe choice faces the easier shot

**Why:** A review compared playing each moment in 3D with rolling for it. Staying back in a one on one is labelled Safe but was much harder than the Balanced dive for a long shot, because the shot came from nearer at the same speed. A forward who is through now places the ball, and a long shot is struck hard, which is also how it tends to go.

**Consequences:** A test keeps the safe one easier. The other moments were in line with their labels.

## 052. Only a goalkeeper's mistake is a goal for the other side

**Why:** The owner does not want a failed moment to give the other team a goal, whether it is played in 3D or rolled for. Before, a bad roll could, and so could a missed tackle in 3D. Goalkeepers are the exception, because a shot that is not saved is a goal. This replaces what 045 and 049 say about bad rolls.

**Consequences:** A mistake still costs match rating, more for a bigger risk, and the chance itself. Defenders who are beaten are saved by the keeper, the post or a team-mate. Matches are a little easier for outfield players who roll. A test keeps the table and the texts in line with this.

## 053. A call-up needs a good club, a winning team, minutes, form and level

**Why:** The owner wants call-ups as in real life, never for someone in a second division with few wins. The research agrees: [at the 2026 World Cup](https://www.cbssports.com/soccer/news/world-cup-2026-squads-by-the-numbers-leagues-oldest-youngest-players-countries/) the strongest leagues supplied most players, and the only second division among the ten leagues with most players had 34. [England players from below the top division](https://www.planetfootball.com/lists-and-rankings/england-players-capped-playing-below-premier-league) are rare exceptions. Managers leave out names who do not play for their club, as [Tuchel did with Grealish](https://cdn-www.shropshirestar.mna.arcpublishing.com/uk-sports/2025/03/14/thomas-tuchel-insists-jack-grealishs-england-omission-is-due-to-lack-of-minutes), but [trust important players for longer](https://www.sbs.com.au/sport/article/international-realities-outweigh-domestic-issues-for-arnolds-socceroos/hkppul74v). So there are six conditions, all of them needed and all shown to the player: club, results, minutes, form, level and fitness. How good the club and the player must be depends on the country.

**Consequences:** The numbers behind the conditions are our own judgement, set by simulating careers, not taken from a source. In the end the best players a country has are called up, by quality or by form, so more of one makes up for less of the other, and a country with a small pool looks further down (the owner's own point, about Cape Verde). There, a second-division player needs a team in the top half that wins at least four matches in ten. Elsewhere it takes ten caps, an outstanding season and a top-three team that wins half its matches. Ten caps, or being far above the squad's level, buys patience with minutes. In the autumn, last season still counts.

## 054. Breaks for national teams sit between weeks

**Why:** Moving club fixtures to make room would change the results of careers already saved. The breaks come after weeks 8, 15, 33 and 40 instead, as [the real calendar now has them](https://thesportingpage.com/international-break-2026-four-match-window-explained/): four matches in one autumn window, two in November and two in March. Seasons alternate between a Nations Cup and qualifying for a summer tournament, of the continent and of the world in turn.

**Consequences:** The season of the player's own nation is worked out from the career's seed and the matches the player took part in; nothing else is saved. Groups are smaller than the real ones. The names are generic, as with clubs. A continent with few nations here has eight at its finals, not sixteen. Caps count apart from the club season. National managers and captains change every few seasons.

## 055. Leagues like the real ones, clubs with names of their own

**Why:** Each country should feel like its football: as many divisions and clubs, in the towns where it is played, with colours that belong there. The clubs and competitions go by names of the game's own. There are no badges, sponsors, makers' marks or real people.

**Consequences:** The files in `src/game/clubs/` hold every name and kit, so any of them is changed in one line. The README says that the game is unofficial and not connected to any real club. Careers saved before this cannot go on, because their clubs no longer exist; the start screen says so. The clubs below the leagues, who come up when others go down, are a selection.

## 056. Home and away kits from short descriptions

**Why:** Over 400 teams need two kits each. A line such as "red white stripes black" gives the shirt, its pattern, the shorts and the socks, and both the drawn kit and the 3D player are made from it.

**Consequences:** The home side wears its own kit. Visitors do too, unless the shirts are too alike; then they wear the away kit, and plain white or black if that clashes as well. About 25 away kits are those announced for 2026/27. The others are the colours each club usually wears away, from general knowledge, not checked one by one.

## 057. Competitions as they are, with a few shortcuts

**Why:** The owner asked for the real formats. The leagues have their real sizes, play-offs and numbers of clubs going up and down. The English second division has the new play-offs for third to eighth, the Italian one skips its play-offs or its survival tie when the gap in points is big, and in Portugal the third from bottom defends its place. The third Portuguese division is played in two series, then in a promotion and a survival phase. Reserve teams cannot reach the first division or their own club's, and do not play in cups. In Europe there are three competitions of 36, with a league phase, a play-off for places 9 to 24, and two-legged ties up to the final.

**Consequences:** What is simpler than in real life: the early rounds of the Spanish cup, before the bigger clubs come in, are shorter; there are no European qualifying rounds, so clubs that would play them start in the league phase; pots go by the clubs' level, not by UEFA's ranking; and clubs from other countries get in by level, because their leagues are not played. The rules of the third Portuguese division are those of 2024/25; the text for 2026/27 was not found.

Who meets whom by place in the draw comes from two fixed tables, found once by a search and checked by the tests. The clubs are then placed in them by lot, so that none meets one of its own country.

## 058. Two matches in a week

**Why:** With 38 or 46 league matches, cups and Europe, one match a week no longer fits in the 40 weeks of a season. A week now has a weekend and a midweek, each with its own match. When a cup tie falls on a matchday, the league match moves to the next midweek both clubs have free, as in real life.

**Consequences:** Training and story still come once a week, so a season has as many decisions as before and more matches. A match costs less energy than it did. National breaks now come after weeks 7, 13, 30 and 40. A round that depends on the weekend's result is only announced once that result is known.

## 059. Matches are simulated once per season

**Why:** A season has about 5,500 matches and is worked out again whenever the player's own result changes something. Simulated scores depend only on the season's seed, the match and the clubs, so they are kept while the season lasts.

**Consequences:** Working out a whole season went from about 50 to 8 milliseconds after the first time, on the machine used for development. A test compares the kept answers with fresh ones.

## 060. A world ranking against invented players

**Why:** The goal of the game is to become the best in the world, and nothing in it said how far away that was. There are 80 star players in every career, all invented, worked out from the career's seed and the year. Each has a country, a club and a peak, grows until 25, fades from 30 and gives way to a new one after sixteen seasons. At the end of a season they and the player are judged on how good they are, how the season went, and what their club won, in a league that counts. Only the player's result is saved.

**Consequences:** Their seasons are not played: they do not appear in line-ups or score in matches. The numbers are our own judgement, set by simulating careers. Of ten simulated careers with sensible choices, two finished a season first, both at 30 or later; careers with only risky choices never got near. A real player with better decisions than that simple rule may do better.

## 061. The winner is named in the autumn

**Why:** As in real life, the shortlist of thirty comes at the end of the season and the winner months later. It gives the next season something to look forward to and makes a scene out of it: a gala in week 9, with the usual choice between safe, balanced and risky. The choice changes morale, reputation and what people think, never who wins, because the season has already decided that.

**Consequences:** The place is kept secret on every screen until then. If the player retires first, or the scene never comes, the winner is named all the same.

## 062. Big clubs come for outstanding players, and limits are harder to reach

**Why:** Simulated careers showed a player among the best anywhere spending ten years at a small club because no big one asked. Offers were looked for near the player's level, which was above every club's. Potential and reputation also reached their maximum in almost every good career, so they said nothing.

**Consequences:** The level used for offers stops just below the biggest clubs', and offers range from clubs a little above the player to some below. Gains in reputation and potential shrink near the maximum, and losses near the minimum. A match has two key moments for a starter and sometimes a third, instead of always three, which brings goals down. The Golden Boot now goes to the player only with at least as many league goals as the best of the other clubs' scorers.

## 063. The story shows its causes

**Why:** Choices already led to later scenes, but nothing on screen said so, and it read as chance. Tags and planned chapters now remember the choice that set them, and the scene that follows starts with a line that names it and how long ago it was. A test fails if a tag is set that no scene reads.

**Consequences:** A save keeps the latest cause of each tag. Scenes can also depend on the last result, goals, rating, being left out, the table, a final or a former club, and those facts are checked, never guessed.

## 064. Every season has its own dice

**Why:** Weeks and match numbers are the same each year, and the dice were worked out from them and the career's seed. So selection, goal minutes and rolls repeated every season. The season is now part of every seed.

**Consequences:** Saved careers carry on, with other luck from here than they would have had.

## 065. Scenes rest, and big steps have their own chance

**Superseded in part by 067:** most scenes now come up once in a career instead of resting.

**Why:** Long careers repeated the same scenes and used up the long stories in the first years. A scene now stays away for four seasons, or one if a new choice gives it a reason, and at most two storylines begin in a season. Measured alone, that rule left players of 19 to 21 with nothing to tell for half a season, so it gives way when fewer than eight scenes are left. Never sooner than after a whole season.

Meeting someone, moving in, proposing and marrying have a fixed chance in a week when they fit. As weights among all the others, each new scene in the game made them rarer.

**Consequences:** In simulated careers there is a scene in about 30 to 35 of the 40 weeks, in every season. More scenes can be added without changing how often the big steps come.

## 066. A save is read back before it replaces the last one

**Why:** A mistake in the game could write a career that no longer opens, over one that did. Every save is now checked as if it were being opened. If that fails, the career stays as it was and the player is told. If the browser has no room, the game goes on from memory and says so.

**Consequences:** Every step costs one more check of the save. The answer is kept, so the screen does not read it again. A test plays careers by pressing any button at any time and checks that they stay readable and never get stuck.

## 067. A scene is told once, unless football repeats it

**Why:** The owner wants few repeats in a career, except for what is ordinary in a footballer's life. A scene now comes up once. Those that are common, such as a contract talk, a derby or a knock in training, are marked with how many seasons they rest. Scenes about a partner or an agent start afresh with a new one. Goodbyes and reunions happen as often as people leave, so each is written in several ways and the one unused for longest is chosen. When a career has little left to tell, there are fewer scenes, not older ones again.

**Consequences:** Four simulated careers of 21 seasons had about 280 scenes each, about 235 of them different. The first seasons have 20 to 30, the last ones 4 to 10. A test plays a whole career and fails if a scene that is not ordinary comes back.

## 068. The player decides about love

**Why:** A proposal, moving in and a separation came up by chance, so a career could end a marriage nobody wanted to end. Now the player asks for each of them in the partner's profile, and a scene follows in the next week. Someone who has been treated badly can still leave, as in real life, but never without warning. The same holds for careers written by a model, which may not marry or separate anybody on its own.

## 069. Open play is made up each time, and proven before it is shown

**Why:** The owner asked for plays that are different every time, as long as none is broken. A play comes from the match's seed: a template (a break, a killer pass, a cut inside, an overlap, a ball out of defence and others), with its own positions, runs and timing. Before it is accepted it is played through by the same rules as the real one. It must leave a real window for each of the three choices, end if nothing is done, keep players apart and stay on the pitch. If a try fails, the next one is made from the same seed.

**Consequences:** 87,000 plays, made with the worst possible player, were checked with no failure. The tests repeat a smaller share of them. Offside is worked out from where everybody stands at the moment of the pass. The same moment is the same play after a reload.

## 070. Whole moments, and dice that agree with them

**Why:** An open play, a penalty and a free kick are one decision made on the pitch, so in 3D they have one button. By dice they keep their three choices. A penalty has its own table of results, because most of them go in.

**Consequences:** Penalties and free kicks are rare in the draw of moments. A free kick is the first shot with other people in the way: the wall covers the near side and jumps, and the keeper stands on the other. The dots show when the ball would hit the wall. Late in a run, holding the ball, and a goalkeeper staying on his line are still only rolled.

## 071. Moments and words come round in turn

**Why:** Each position had four or five kinds of moment, always with the same first sentence, so a striker read each of them more than sixty times in four seasons. There are now ten or more for each position. A career keeps how often each kind has come up: the ones that have come up least go first, and each one goes through its ways of being told before it starts again. Penalties and free kicks stay rare.

**Consequences:** In four simulated seasons a kind of moment comes up about 25 times, and its openings take turns. New moments need no new code when they use a movement the game already has: a spot to head, shoot or save from, or a template for open play. A test checks that every spot can be scored from by the worst player and is not certain for the best.

## 072. People may be silent

**Why:** After every choice somebody said one of four stock sentences. Now most ordinary outcomes speak for themselves, and what is said is not said again for eight seasons. When someone has nothing new to say, they say nothing.

**Consequences:** The same record serves messages between weeks, reactions and half-time (`src/game/heard.ts`).

## 073. Agents, and others who may be men or women

**Why:** Texts are written once, and some people in them may be either. A text writes `{agent:he}`, `{agent:him}` or `{agent:his}`, and the game puts in the right word. Labels of choices avoid the question.

## 074. Staying on your feet is a tackle too

**Why:** Jockeying the forward was only a roll, next to a sliding tackle that could be played. It is the same duel, with the same touches and the same circle on the grass, but the defender steps across and puts a foot in. The good moment lasts longer because it is the safe choice, it is worth less, and a foul costs a free kick and no card.

**Consequences:** `TackleStyle` is `slide` or `stand`, and a moment's option names the one it uses. How long the good moment is and what it is worth now follow the risk of the option, as with every other play.

## 075. Blocks, a striker's back, and corners

**Why:** Three moments were still only rolled. Getting in the way of a shot and dealing with a striker who has his back to you are one play with six ways of doing it: the same circle around the ball, filled when it is time to go, and a different moment for each. They reuse the slide and the standing foot of the tackle. A shot that gets past goes wide or to the keeper, as failures never give away a goal.

A corner is chosen, not timed. In the run-up two team-mates run to the posts and somebody comes short. Markers really follow them or fall behind, and the circles show how much room there is. Somebody in the box always gets free, so there is always a good choice, and it can be seen before the last moment to choose. Straight at goal is possible, and rarely goes in.

**Consequences:** Only single choices, most of them safe ones, are still only rolled.

## 076. The safe choice in front of goal is seen as well

**Why:** Shooting was played and passing was rolled, so whoever chose the safe way missed the best part. Five of those choices are now one play: the ball comes in as it does for a header or a first-time finish, the moment to go is the same, and it goes to a team-mate who runs in and shoots without stopping it. The player times it; the team-mate scores or not by chance, helped a little by how good the player is. He is never offside, and a mistake never gives away a goal.

**Consequences:** "Stop it, and keep the attack going" became "Lay it back for somebody arriving", so that the words fit what is seen. Reading a pass in midfield uses the step in front of a striker from 075. Choices about where to stand (hold the line, step up for offside, keep the shape) stay rolled: there is nothing to time in them.

## 077. Two more choices that were only rolled

**Why:** A lob from far out is the ordinary shot at goal with a slow, high ball and a keeper who is off the line. The metres to run back come off the time there is to react, so the same rule decides it. A miss goes over the bar and not into the grass, which is why aiming low does not make it easy: a good player scores about one in four. Holding off a defender is the lay-back of 076, with the ball played in from midfield and somebody at the player's back. The team-mate shoots from further out, so he scores less often.

## 078. Set pieces are earned

**Why:** Any forward could be handed a penalty, and any midfielder a free kick, from the first week. In a real team it is a matter of standing. There are now two lists at the club, penalties and free kicks, with three places: not on it, second, and first. Going up takes starts for the club (10, then 25), the manager's trust, and composure for penalties or technique for free kicks, measured against the level of the club, so a bigger club asks for more. The manager changes one thing at a time, with weeks in between, and says so. Becoming second leads to a scene where the player can ask to be first, so there is a way that depends on a choice as well.

Two penalties missed in a row, or a manager who cannot stand the player, costs a place. Missed free kicks do not, because most are missed. A new club starts from nothing.

How often they come follows real football: about 0.12 penalties a match for the first choice, and only now and then for the second, when the first is not on the pitch. They no longer depend on the position, except that goalkeepers do not take them. A country has its own takers, so being first at the club only makes the player second there, until they have 15 caps and the level.

**Consequences:** Careers that are not on a list never see these moments. Old saves start off the list and count starts from now on. Corners are still for any midfielder.

## 079. Shoot-outs are played

**Why:** A level cup tie went to penalties with nothing for the player to do, while penalties were already playable and the list of takers had just been made. A shoot-out now goes kick by kick with the real rules: five each, stopping as soon as it cannot be turned round, then one each. It is only for a player who is still on the pitch. First choices take the first, fourth or fifth kick; second choices one from the second to the fourth; the rest wait until the first five are done, so many shoot-outs end without them. For the country, being written down in the scene about the five names counts as being second.

A goalkeeper faces the third kick, the fifth and so on. All of them would be the same play over and over. Most penalties go in past them, and it costs little in the rating.

Kicks are not goals: they do not change the score, the player's goals or the count of missed penalties. A miss can lose the shoot-out, which is not the same as giving the other side a goal.

**Consequences:** When the player is not on the pitch, the shoot-out is still only a result. The goalkeeper never takes one.

## 080. Marks out of ten are drawn towards the middle

**Why:** Played careers gave a goalkeeper less than 4.5 in one match out of five, and a three for a bad afternoon in a match his team won. Real marks are nearly all between five and nine. The raw mark is still the sum of what the player did, but below 6.3 and above 7.5 each step counts for less.

**Consequences:** Averages hardly change for outfield players, and rise for goalkeepers; what counts as a good season for a position (`GOOD_SEASON`) rose with them. Marks already saved stay as they were.

## 081. CI does not test every change in every browser

**Why:** Each push to `main` took about eighty minutes of machine time, more than half of it in browsers, and a private repository has a monthly allowance. `scripts/ci-browsers.mjs` now chooses. A change to the documents alone needs no browser. Any other change runs in Chromium on a big screen and in the Safari engine on a small one: two engines and both layouts. All five run early on Mondays if anything but documents changed in the week, and whenever asked (`gh workflow run ci.yml`).

**Consequences:** A fault that only shows in Firefox, desktop Safari or Chromium on a phone can be on `main` for up to a week. Before a big change goes in, run them all. Pushes to `main` no longer cancel each other, because each one is only tested for what it changed.

## 082. A red card costs more than the match

**Why:** A player who was sent off played the next week as if nothing had happened. Bans follow the real rules, kept simple: two matches for a straight red, one for a second yellow, and one for the fifth yellow in the league, the fourth in Europe or the second for the country. Each of the three keeps its own count, so a ban at home does not keep anybody out of Europe. Yellow cards are forgotten in the summer, bans are not. A match missed through injury counts towards a ban as well.

**Consequences:** Every reckless challenge that went very wrong used to be a red card. With bans, defenders missed too many matches, so it is now a red card about one time in three.

## 083. Extra time, where real competitions have it

**Why:** Level ties went straight to penalties. They now have thirty minutes more, at a little less than a third of the goals of a match, except where real competitions skip them. `settle` works on the score after ninety minutes; the goals of extra time come after it, so what the player does in the 100th minute counts there and can still lead to penalties.

**Consequences:** A season is played again from its seed every time it is opened. Adding extra time to one that had begun would change results the player has already seen, so `extraTime` is off in old saves until their next season, like `oldOrder`.

## 084. Contracts, wages and what money is for

**Why:** Scenes talked about contracts and money, but there were none. A wage comes from the level of the club, the country, how good and how well known the player is, and his age. It is set to real averages: about €65,000 a week in the first English division, €12,000 in the second and a few hundred for a boy in a small club. It is agreed when signing and stays the same until the next contract, so signing for long has a price. In the last year more clubs come in, and they pay more because there is no fee.

Money has few uses on purpose. Most of a wage is taken to be spent; the rest is saved. It buys two things that matter on the pitch, a physio and a cook, whose prices do not change, so they are a real choice in a small club and nothing to think about in a big one. In scenes, sums are written in weeks of wages, so they mean the same to a boy and to a star. There is no debt.

**Consequences:** A club can let a player go, but there is always another that wants him. Careers from before get a contract from what they would earn today. The renewal used to be one scene that came back; there are five now, each told once, and after that the offer comes in the summer.

## 085. Loans

**Why:** For a player of seventeen to twenty-two a season at a smaller club is the ordinary way up, and there was none. `save.loan` holds the club he belongs to; `clubId` is still the club he plays for, so matches, people and tables work as they are. Everything about the contract asks `ownClub`. Two clubs may offer in the summer, where he would be in the team most weeks, and there is a scene in January. It is always the player who decides.

**Consequences:** On loan, scenes that change a contract or sell the player do not come up. He may not play against the club that lent him, so loans are to another division and such cup ties are spent on the bench. Leaving a club empties the lists for penalties, free kicks and the armband there, also for a loan.

## 086. The armband is earned

**Why:** Scenes could make the player vice-captain, and then nothing followed. It now works like the set pieces of 078: age, starts, the manager's trust, and charisma against the level of the club. Vice-captain comes first. Played careers that work on it get there at about twenty-three to twenty-six; careers that do not, never do.

Of the 99 scenes with the captain in them, 35 are about somebody else being captain, which makes no sense once the player is. `hasAnotherCaptain` finds them by their words, in the scene itself or in any chapter it can lead to, and they stop coming up. In the same way nobody gets the armband while a story like that is going on. The old captain stays as the player's second.

**Consequences:** It is kept as a tag, next to the one for vice-captain that saves already had, so no save needs changing. A new scene that mentions a captain is left out for captains without anybody having to remember it.

## 087. Player of the Month

**Why:** It was in the brief. What the player did in the league that month (marks, goals, assists, wins) is compared with a figure drawn for the best of the others. An ordinary player wins it once or twice in a career. Being close is told as well, with the name of the winner, because losing it to somebody is a better story than silence.

**Consequences:** Three league matches are needed, so short months have no prize for the player. The panel counts them in one line.

## 088. One page to try the game on a phone

**Why:** The game had never been played on a real phone, and putting it on a host is a step that has not been decided. `node scripts/phone/build.mjs <file>` puts the whole game in one HTML file, which can be shown as a private page. It uses Vite, which the tests already bring, and stand-ins for the three things the screens take from Next.

**Consequences:** It is for trying only. There is no server behind it, so stories written by a model are not available, and the strict content policy of the real site does not apply there. A career stays in the browser that made it; the save can be exported and imported.

## 089. Everything with a ball is aimed by pulling it back

**Why:** The owner found the moments hard to read: too much text, up to four circles growing and shrinking at once, and buttons that chose for the player. Now the play stops when there is something to decide, the player pulls the ball back like a catapult and lets go, and a dotted line shows where it is meant to go. A pass or a shot, low or high, is where the player points. The play goes on once the ball is let go, and only then is the result decided: attributes, distance and risk say how far from the aim it ends up.

**Consequences:** `AimScene` and `AimGame` are shared by every scene with a ball. Timing is left for tackles, blocks, high balls and saves, with one circle. The picture has three other ways in, for those who cannot drag: a tap and a button, or the arrow keys and Space. Dice for these moments are only there when the browser cannot draw, so they are tested with WebGL turned off.

## 090. The player chooses how to play and how hard to work, not tactics

**Why:** The brief does not want a tactics game, but the owner wants to manage effort. There are two choices of three, about the player and not the team: how far forward to play and how hard to work. They can be changed at any minute. More chances one way cost goals the other way, and hard work costs energy, which is on the match card and makes everything harder once it is low.

**Consequences:** The season is already played from the seed, so a choice adds or takes away moments and goals after that minute only, and what has been told is never changed. The changes are kept with the match (`ways` in the save). A failed moment of the player's still never gives the other side a goal: the goals of an open game come from the match, whatever the player did with the ball.

## 091. The coach decides the training, and the player plays the drill

**Why:** Choosing one of six areas every week was the same screen every week. In real life the coach decides. `training.ts` picks from the position and from what the player lacks, and a rest when energy is low. The drill is the same 3D as in matches, in bibs and with an empty ground.

**Consequences:** One play, and then the week goes on. It was three goes at first, but the way out only came after the third, which felt like being stuck. If it comes off the week is worth a quarter more; if not, or if it is skipped, it is an ordinary week. The coach sometimes works on charisma, or the armband would be out of reach.

## 092. Trying a moment again, only while testing

**Why:** The owner wants to repeat moments while testing them. In the game itself a result stands.

**Consequences:** `NEXT_PUBLIC_RETRY_MOMENTS=1` shows the button. The phone page always has it; a site does not unless somebody turns it on.

## 093. A team-mate's shot is placed, not only decided

**Why:** Whether a team-mate scores is decided by the chance the player gave him. The rest was drawn to fit: every shot that did not go in went straight at the keeper, so it looked as if nobody ever tried to score.

**Consequences:** `mate.ts` draws the shot for open play, lay-offs and corners. When he does not score, about half are saved, a third miss the goal and the others hit the frame. In the rules it is still a chance made, worth the same to the player; only what is seen and told differs.

## 094. Energy drinks cost a share of the wage

**Why:** The owner wants a way to buy energy, at a price that still matters when the player is rich. A fixed price would be too much at the bottom or nothing at the top. A player puts aside about a third of the wage, so a drink costs 12% of a week's wage and the second in a match 24%: one a week can be afforded, two every week cannot.

**Consequences:** The minutes are kept with the match (`drinks` in the save) and older saves have none. As with a change of approach, what has been told is not changed, and what comes after that minute is worked out again.

## 095. Green is for what to do next

**Why:** The names of clubs and people, the titles of scenes and the main button were all the same green, so nothing stood out, and two buttons of the same size asked for the same attention. The owner wants the player's main actions and the most important facts to be what is seen first.

**Consequences:** One full button per screen. What can be done as well is a quiet button (`buttonQuiet`). Names that open a profile take the colour of the text (`nameButton`); names inside a sentence of the story keep the green, or nobody would know they can be pressed. Good and bad always come with a word. The choice of a club in the summer has no fixed button at the bottom: it would be pressed before the offers were seen.

## 096. The place in the league is at the top of a phone

**Why:** On a wide screen the table is always there. On a phone it was two taps away.

**Consequences:** `LeaguePlace` reads the same table as everything else. Before the first match of a season there is no place to show, so it says "Table". The arrow remembers the last change only while the game is open and is not saved.

## 097. A career's opening is drawn once and kept in the save

**Why:** The first pre-season was the same six scenes in the same order, with the same first sentence, and the three offers followed from the name, so the same player got the same clubs. The owner found the start of every save exactly the same.

**Consequences:** The first pre-season still introduces the same people, which the brief asks for, but each one has five or more scenes to be met in (`openings/`). `drawOpening` picks from the seed and leaves out whatever the careers before began with, which each career hands on to the next (`earlier`), until there is nothing new and the oldest come back; after a deleted career there is nothing to leave out. What was drawn is in the save, so new scenes can be added without changing a career that has begun. A career from before has none, and goes on with the first six. The people at a club are others too since 100.

## 098. The right moment is half a second

**Why:** Time slows down before a tackle, a block or a jump so that the moment can be seen coming. It slowed to a fifth of the speed, which stretched the good moment to more than a second, and the owner found it too easy.

**Consequences:** `slowed.ts` holds the one curve for all of them, and a test keeps what an average player gets between a third and eight tenths of a real second, and more for a better player.

## 099. A loose ball belongs to whoever can be there first

**Why:** The owner wants players to go for rebounds. Drawing from a table who gets one would have shown players giving up a ball they were next to.

**Consequences:** `rebound.ts` works out from the flight of the ball and from where everybody is who can reach it, and when. Whoever has just shot sets off a little later. The first shot is decided and shown before the second is aimed, and is the same when both are worked out together. In a match it is already kept as a chance that went, so leaving in the middle does not give another go. A team-mate's goal from a rebound counts for the team and not as an assist, as in real statistics. A goalkeeper off the line and a shoot-out have no rebounds. Corners got theirs later (102).

## 100. The people at the clubs belong to the career

**Why:** The owner wants every save to be unique. The clubs are real ones and stay, but the same club had the same manager, captain, rival and friend in every career, with the same personalities and the same feuds.

**Consequences:** `peopleSeed` in the save is what club people, and how they get on, are made from. In a new career it is the career's seed. A career from before has the old fixed one, so nobody changes name or past halfway through. There are eight pasts for each job at a club instead of three.

## 101. A dive is a swipe, in metres

**Why:** The owner wants to throw the keeper at a spot with a finger, nearer or further, with the moment mattering. Pointing at the ring and pressing a button was a reaction test with the answer drawn on the goal.

**Consequences:** The swipe is measured on the goal line from the keeper's chest, one to one, and `dive.ts` works out when the hands get there and for how long they stay up. The ring turns white with the same function that decides, so it never lies. A tap goes for that spot, and the space bar for the middle of the ring, for whoever cannot swipe. Penalties are read less well than other shots, or they would be too easy.

## 102. The taker follows a corner in

**Why:** A cleared corner falls some 12 to 18 metres out, and the only one with nobody near is the player who took it, 30 metres away.

**Consequences:** He sets off half a second after the kick and a little faster than the rest, as somebody already running. About a third of the clearances come to him, from a hard angle, and the others to team-mates and defenders. Runners in `rebound.ts` have their own start and speed. The first part of the corner is decided before, and does not change with the second shot. Short corners and shots straight from the flag have no second ball.

## 103. Pictures before words, and words underneath

**Why:** The owner wants only meaningful text, and icons, bars and colours for the rest when they are obvious.

**Consequences:** A word goes when the picture beside it says the same, and stays when somebody would have to guess: Safe, Balanced and Risky, the names of attributes, and labels under the icons that are choices. An icon used alone (energy, morale, reputation) is next to its name on the player's panel. The words are still there for screen readers and as tooltips, and that is what the browser tests look for. The sum of a roll and the notes on how a moment was aimed are kept in the save but not shown.

## 104. A shirt number is earned

**Why:** The owner wants a choice of three numbers at the start, and better ones with a higher standing.

**Consequences:** `shirts.ts` has four ranks, from level against the club, reputation, the armband and a season as a regular. The first three offer three numbers each, and the last the whole squad's from 2 to 30. Only a goalkeeper gets the 1. The choice comes at a new club and in a summer when the rank has gone up, never in the middle of a season at the same club. Rank does not go down at a club, because nobody takes a number off a player's back. A career from before keeps the number of its position. The national team uses its own numbers.

## 105. Too far below the team is out of the squad

**Why:** A boy of 17 would not be on the bench of a club at the top. Selection gave anybody who did not start better than an even chance of coming on.

**Consequences:** More than 14 points below the club, a player is left out, and closer than that the chance of coming on falls with the distance. A manager who believes in him bends it, one who doubts him the other way. Eight points or more below, from the first week of a window, `askForLoan` finds a club at his level a week at a time, and none asks twice in a season. Turning them all down is allowed, and costs a season of watching. The scenes and the summer offers from 085 stay.

## 106. The opponent is a number from -1 to 1

**Why:** The strength of the other club decided the score and nothing else: a keeper in the third division saved what one in the first did. The owner asked for a good balance.

**Consequences:** `opponent.ts` works it out from the distance between the two teams (30 rating points are as far as it goes) and, less, from the level they play at. It moves things that exist on the pitch, and not the player's own feet: the keeper's reach by 25 cm, how near a pass a defender gets to it, the chance of going past him, how long the good moment for a tackle or a jump lasts, where a forward places a shot, and how many moments there are. Rolls get 2 points more or less to beat. A shot from the edge of the box by a middling player goes in 54% of the time at best against the poorest side, 43% in an even match and 33% against the best, while the same three shots by a very good one are 68, 54 and 42. Everything stays within the limits that plays are checked against when they are made up, so none becomes impossible. The ring and the Safe, Balanced and Risky labels already include it.

## 107. Tips come up where they are needed, and belong to the browser

**Why:** The owner asked for help for new players, and wants little text and pictures first. A tour at the start is read by nobody and comes before any of it means something. The 3D moments already show an animated finger until the player has done it.

**Consequences:** `tips.ts` keeps which of three tips have been learnt (choices, training, energy), outside the career, so a second career has no lessons and an exported one does not carry them. A tip sits above the answers, takes no focus, blocks nothing, and goes when it is read or when the player does the thing. "How to play" in the menu uses the same pictures. What is stored is checked with Zod, and anything odd means that nothing has been learnt.

## 108. Some stories are not in every career

**Why:** Four long careers played by a script all told the same new stories, because a career of twenty years gets through most of what there is. The owner wants each save to be its own.

**Consequences:** `careers` in a scene's requirements is the share of careers it belongs to, decided by the seed and never changing within one. It is for the biggest stories. Old ones have not been given a share.

## 109. After a parent begins to forget, the other one answers

**Why:** Dozens of scenes and messages have the first parent in them, giving advice and ringing after matches. After the story about forgetting they would read as if it had never happened.

**Consequences:** The story sets `parent-forgets`. From then on `buildCast` puts the second parent in those scenes, scenes with both of them no longer come up, and the first one sends no messages between weeks.

## 110. The circle breathes, and what it shows is what happens

**Why:** The owner felt that some moments in 3D were luck, and some too easy. The ball strayed from where it was aimed by chance, inside a circle the player could do nothing about, and going past a defender was a hidden roll.

**Consequences:** While the player aims, the circle opens and closes (`steady.ts`). How open it is when the ball is let go (`loose`) goes with the aim and decides how far the ball can stray: about half as far as before at best, and about twice at worst. Ability still sets the size and the speed. Going past a defender depends only on the moment, and ability on how long that lasts. The Safe, Balanced and Risky labels do not change with the circle. Without `loose` everything is as it was, for tests and for whatever is worked out ahead. The play waits, so nobody is hurried: the circle comes round again, with keys as well.

A forward who stands up or is slid at pretends to shoot four times in ten. The ring never fills up for it, so it can always be told from the real one, and the camera keeps him in the picture.

Measured with a simulated player who aims within some 12 cm and is 0.12 s off, an average player scores about as often as before or a little more; one who lets go at random clearly less, and one who is accurate clearly more.

## 111. What is left open is decided before it is shown

**Why:** A hint that is not answered, or is answered by something else, is worse than none: the player stops believing them.

**Consequences:** `cliffhanger.ts` runs when a week is over. It picks next week's scene first, puts it in `scheduled` with its people, and only then shows the hint from `stories/hints.ts`. A chapter already due shows its title instead. Nothing is hinted at before a week in which a goodbye, a break for national teams, the summer or a loan could come first. Only scenes that do not depend on the last match or the next opponent have hints, because those are not known yet. A hint is used once in a career. In careers written by a model only chapters are announced, since new stories are the model's to begin.

## 112. The career rival is worked out from the results that are there

**Why:** He has to feel like somebody with a career of his own. Numbers made up next to the league would sooner or later contradict it: a goal in a match that ended 0–0, or seven in a team that scored five.

**Consequences:** `peer.ts` keeps only his level, position, clubs, finished seasons and the matches between the two. Whether he plays, and which goals of his club are his, is decided by the seed for each match, so commentary, table and Golden Boot agree, also when the player changes the result. In code he is the `peer`, because `rival` was already whoever wants the player's shirt.

His level follows the player's from a distance that changes every summer, so that he is ahead in some years and behind in others and never disappears. When he moves he prefers the player's league, or they would hardly ever meet: in three simulated careers with a new club almost every year there were 10 to 13 matches between them. They are never team-mates: if the player signs for his club, he leaves it. That keeps every goal of the player's own team out of his count.

His scenes come up when something calls for them, at most three in a season and each once in a career. They are also part of careers written by a model, which never writes about him itself.

## 113. The camera is worked out from what has to be seen

**Why:** Each kind of play had a camera placed by eye. Measured over many plays on three screens, a cross to head at goal was never in the picture while the player aimed, a cross to shoot nearly never on a phone, and a high ball came into it a quarter of a second before it had to be met.

**Consequences:** `framing.ts` has two pure functions. `framed` gives the closest place from which a list of points is in the picture, for the shape of the screen. `keptIn` turns a picture no more than it takes to have the ball in it. Crosses use the first for the moment that waits for the player, and the rest use the second until the play is decided; then the camera stays where it is rather than jump back. A high ball is now watched along the cross instead of from behind the goal, which also shows the forward coming.

What it costs is size: with the ball eight metres away in the same picture, everybody is smaller while the player aims. The camera goes closer again as the ball is met. Tests play each kind on two phones and a desktop and follow the ball from the boot to the player.

## 114. Four districts are played, and the rest only send clubs up

**Why:** The owner wants to begin a career at the bottom of Portuguese football, in the four districts he chose. The other districts still have to fill the fourth division, or it would only ever have clubs from those four.

**Consequences:** Each Portuguese club has a district. Tier 5 is the four district leagues side by side, and tier 6 is everybody who waits below. `lower.ts` moves them: twenty clubs come into the fourth division each summer, the four district champions and the sixteen best of the other districts. A club that goes down goes to the league of its own district if that is played, and that league then loses as many more clubs, so that its size never changes. A reserve team never plays in the league of its own club.

The fourth division is played as in 2026/27 and grows from 56 to 64 clubs after that season, as the federation has decided. The series are drawn by latitude, which gives exactly the real series of 2026/27; the clubs of the islands are given the latitude of the series they were drawn in.

Simpler than in real life: all four district leagues are single tables played twice around, and the district cups are single ties for the clubs of that league.

A career from before this has no such clubs in its save. It ends its season by the old rules, and `withLowerLeagues` adds the new divisions in the summer, so nothing already played changes.

A player's first club decides how much ability everybody starts with, down to about 40 overall in a district. Clubs abroad do not look at the fourth division or the districts, and Portuguese clubs only two divisions down (`hearsOf`): without that, simulated players went from a district straight to England at 18.

## 115. The public game is plain files, without a server

**Why:** The owner wants it at `pedrofonseca.dev/climbing-the-ranks`, where GitHub Pages serves files and runs nothing. The whole game already runs in the browser. A server would only add generated stories, which must not be public anyway (see THREAT_MODEL.md).

**Consequences:** `npm run build:site` leaves out the API, the proxy and generated stories. The policy that `src/proxy.ts` sends with a nonce is written into every page with hashes by `scripts/site/csp.mjs`, just as strict on scripts. Headers are lost, which is an accepted risk in the threat model. The version with a server stays as it was, for development and tests. The workflow only starts by hand, so merging never publishes.

The practice pages only exist in a build with `PRACTICE_PAGES=1`, and "Try again" is gone from the drills. This replaces what was decided before about both.

## 116. Sound is short recordings, and the ball is heard from how it moves

**Why:** A crowd and a post made by the browser were turned down by the owner. Recordings that are CC0 need no fee and no credit. Naming a moment for every kick in nine kinds of play would be easy to get wrong.

**Consequences:** `contact.ts` compares the speed of the ball from one picture to the next: a sudden change is a kick, the frame if it is there, or a goalkeeper's gloves if a shot is stopped on its line. New kinds of play are heard without more work. The crowd cheers when the ball is in the net in 3D, and the match, which tells the goal afterwards, then stays quiet (`sound.ts`). Watching it again has only the ball. All the files together are about 250 KB and are read at the first match. If one is missing, it is silent.

## 117. A career with a club that is gone does not open

**Why:** Clubs were still renamed and replaced before the first release, and such a career crashed the page.

**Consequences:** `storage.ts` looks for every club in a career before opening it, and says that it is from an older version. After the release, a club may change its name but never its id, so that careers go on.

## 118. An app from the site, not from a store

**Why:** The owner wants the game on the phone's home screen. A page can be installed on both kinds of phone, needs no new dependency, no yearly fee and no review, and is always the same game as the site.

**Consequences:** `public/manifest.webmanifest` describes the app, with relative addresses so that it fits any folder. `scripts/site/worker.mjs` writes a service worker that keeps the whole game, about 4 MB, so that it opens without a connection. Pages are always asked for first, and a new version takes over only once the game has been closed, so nothing changes in the middle of a match. It answers only for its own folder and deletes only its own caches, because other projects share the address. It is only in the build without a server.

On an iPhone there is no button that installs: the menu shows the two steps. The app there does not share the career with Safari, and the menu says how to take it along.

## 119. Passing has to look like the better idea

**Why:** With a cross to lay off, the player stood alone near an open goal and could only pass. Shooting looked better, was refused, and counted as a miss. The camera began at the crosser, far from the player, and it all stopped while the ball was still in the air.

**Consequences:** In `layoff.ts` the player is out to one side, with a defender in front of him or at his back and the keeper on his side, and the team-mate is free. Shooting is allowed and is an ordinary shot, with odds clearly below the pass; the tests compare the two. Aiming at the grass in front of goal is a low shot, by the same rule as in open play (`bounce.ts`).

Crosses, lay-offs and rebounds stop at the touch, so the body meets the ball in a neutral way and turns with the aim afterwards. `comingIn` in `framing.ts` keeps the player, the ball and the goal in one picture from the start, and a forward to stop is seen from the ball's side, with the goal behind. `scenes.test.ts` checks that the player is in the picture in every frame, on three sizes of screen.

## 120. Careers already begun go on

**Why:** The game is public, and people have careers in their browsers that exist nowhere else.

**Consequences:** `src/game/released/` holds careers written by released versions, one of them in the middle of a match. `released.test.ts` opens them and plays them on. They are never made again to fit a change: whatever is new in a save gets a default, and a club keeps its id. A new one is added when the save gets a new shape.

## 121. What is won is part of the story

**Why:** Trophies were a line in a list at the end of a season. The owner wants to see them lifted.

**Consequences:** The story has a new kind of entry, `honour`, and `honours.ts` decides what goes in it. A cup is lifted right after its final, a league or a promotion at the end of the season, and winning the league and going up is one celebration, not two. `Celebration.tsx` shows the big ones over the whole screen as they come up in the story, once: opening a career again does not repeat them, and the card has a button that does. The list of trophies in a save is as before, so careers already begun keep theirs and get the pictures from their names (`prizeOf`).

There is one scene, `CelebrationScene.ts`, for all of them. The movements are in `pitch/celebrate.ts`, worked out from where the prize is, so that hands and prize are always together. The prizes are shapes of the game's own and copy no real one. With less motion it is a still picture, and without 3D there is a drawing.

## 122. The video is made while the replay is shown

**Why:** The owner wants moments to be kept and shown to friends. Recording everything as it is played would cost speed on a phone, for videos that hardly anybody asks for.

**Consequences:** The button plays the replay once more and records it with what the browser already has (`Film.ts`), so there is no new dependency. The video is made on the device and nothing is sent anywhere. It is an MP4 where the browser can make one that phones play, and otherwise a WebM. The crowd is heard, unless the sound is off. A browser that cannot record does not show the button.

## 123. A picture to share is a drawing on the page

**Why:** What is shared should be what was seen before sharing it, with the shirts and badges the game already draws.

**Consequences:** Every picture is an SVG made of the same components as the screens (`components/cards/`), in a size that feeds and phone screens like. `pictureOf.ts` makes a PNG of it in the browser, with no new dependency. It is made as soon as the picture is shown, because a phone only opens its share menu right after a press. Nothing is sent by the game: the player chooses where it goes.

## 124. A challenge is only numbers

**Why:** Anybody can write a link. It must not be able to make the game say something, or start a career that cannot exist.

**Consequences:** The link has a seed, a club, a position and four numbers, and no names or text (`challenge.ts`). Each part is checked, and a link that is not exactly right opens the normal page. It goes after the `#` of the address, which browsers do not send to the server. The friend chooses his own name, nationality and attributes. What there is to beat is kept in the save, in a field that older careers do not need.

## 125. The player is a part of his side's goals, not an extra

**Why:** A match was worked out for the whole team and what the player did was added to it. The owner won a district league in his first season and lost a cup only in the final, with a club rated 30. Simulated seasons at the same club showed the same: a striker who succeeds with two in three of his moments added 1.4 goals a match, and was promoted in 34 of 40 first seasons.

**Consequences:** While he is on the pitch, a part of his side's goals waits for him (`HIS_PART` in `approach.ts`): nearly half for a forward, a third for a midfielder and little for a defender. In goal it is a part of the other side's. Four more things in the same place keep it level. A forward's moments fall by up to 65% with the strength of the other side, where it was 30%, and a starter always keeps one. A side that is behind scores more, and one well ahead needs the player less. `marking` takes moments from a player who has made more than one goal in two matches, this season and the last. None of them comes from a moment that failed.

The same striker now goes up in 13 first seasons of 40. One who succeeds with four in five does in 22, where it was 39, and one with two in five in 3, where it was 26. Against sides about 30 points better he wins one match in 14, where it was one in 7. `balance.test.ts` keeps an eye on it. Matches already played stay as they were, and a career goes on with the next one.
