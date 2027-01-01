# Project brief: Climbing the Ranks

Status: **approved** by the owner on 2026-12-05, with free club choice added.

## 1. Pitch and audience

A realistic, text-based football career RPG where your decisions and dice rolls branch into different futures, and you keep playing to see what happens next. For adults who like football and story-driven games, playing in short sessions, mostly on a phone.

## 2. Goals, success signals, non-goals

**Goals:** a playable one-season MVP quickly; a world that feels alive; characters who feel like people; saves that unfold differently. What sets it apart from similar games is the story and its dice-driven branching decisions.

**Success signals:** you want to start a second career; two careers feel clearly different; a few testers finish a season unprompted.

**Not in the MVP:** tactics or squad management, manager career, leaderboard, accounts, cloud saves, AI at runtime (since added as an option, see requirement 68), art, languages other than English, real clubs or people.

## 3. Scope

**MVP**

- Character creation: name, nationality (any country in the world), position (GK, RB, CB, LB, CDM, CM, CAM, LW, RW, ST), background, attribute points, strengths and one flaw. Position affects attributes, rivals for the shirt, match moments and story events. Age 17.
- First club: take one of **three offers** shaped by your character, or **choose freely** from any of the clubs. Bigger clubs are harder: playing time depends on how good you are compared with the squad.
- A world of several countries with leagues of different strength (stronger and weaker leagues, as in real life) and clubs of better and worse quality than yours. England (four divisions), Spain and Italy (two each) and Portugal (five, the last of them the top leagues of four districts), 352 clubs in the leagues, with the formats of 2026/27. Offers come from the lowest division of the chosen country.
- Clubs go by names of the game's own, and fit the towns and the football of their country.
- Fixed starting world: the same clubs, rivalries and finances in every save. The people at the clubs are others in each one. From there each save evolves its own way.
- **People are created when you meet them.** Nobody gets a profile until your paths cross. A person is made at the start of the game or later in the story, and the list grows as your career does: teammates, coaches, referees at your matches, family, a partner, best friends, your agent, brand people, journalists, rivals. Each has a personality, strengths, flaws and a way of speaking. Everybody comes from the save's own seed, so the same club has another coach, captain and dressing room in every career.
- **Relevance follows your life.** Only the people you interact with are developed. Everyone else exists as a name and a rating, enough for match and table simulation.
- **People are remembered.** After you move, former colleagues keep their history with you, even when they change clubs or retire.
- **Player record (a panel, not a screen):** age, attributes, stats by season, career history by club, team trophies and individual awards (top scorer, player of the month or season, young player).
- **Live world:** other leagues produce results, tables, transfers, sackings and news while you play, in simplified form.
- Weekly loop: training (the coach decides what, the player how hard, with energy and injury risk, and a drill to play in 3D), story scene, then a match in which the player decides a few key moments, then consequences. The player's choices change the score, so the match is not just a simulation.
- **Profiles:** names of people and clubs shown in the story and in matches open a profile (who they are, personality, how they feel about you, or the club's badge, kit, level and standing).
- **Visual identity:** every club has a badge and a kit; colours show risk (Safe, Balanced, Risky), results and meters, always with words as well.
- **Risk and reward:** most decisions offer a safe, a balanced and a risky option. The obvious option is easiest and pays least; the risky one is hard and can change your career, or hurt it. Each option shows its risk (Safe, Balanced, Risky) before you choose.
- **Dice checks:** a d20 roll plus your attributes, form and relationship with the person involved, against the option's difficulty. Four results: disaster, setback, success, triumph. Even a disaster moves the story on rather than ending it.
- About 200 story events, including 20 storylines of several chapters, adapted by each character's personality, plus a shuffled deck of off-pitch life events (family, money, media, health) and quiet weeks, so no week is ever empty.
- **Calendar close to real life:** a season from August to May, a transfer window in summer and another in January, midweek cup matches and a winter slowdown.
- **Competitions** (superseded by requirement 74): the league (18 matches), a **domestic cup** for all 20 clubs of a country (knockout, single match, so a lower club can beat a bigger one), and a **continental competition** for the clubs that qualify. Qualification is deliberately tight: from each country's first division only the top 2 enter the main continental competition, and places 3 and 4 enter a second one. With four leagues that is eight clubs each, a knockout of three rounds. The qualifiers are chosen when the save is created, as the strongest clubs of each country, so they run from the first season. A club that reaches them in your first season is playable in them too.
- One season, one transfer window with a possible move, and an end-of-season summary.

### Keeping it simple (four screens)

1. **Start:** continue, new career, import or export a save.
2. **New career:** one page with the character, then the club (three offers, or browse all clubs).
3. **Play:** the only game screen, laid out as a chat. The middle holds the story so far (conversations, choices and their effects, training sessions, matches), and the current question is asked at the bottom. On a desktop your player and people are on one side, and the league table, cup runs and news on the other. On a phone the story fills the screen and those sit behind the Me, People and Club tabs.
4. **Season end:** summary and what comes next.

### Variety from data, not code

One small engine does all of the work and the variety lives in content data. Every save differs through:

- **Hidden potential:** a starting potential is rolled and hidden. The goal is to become the best in the world, and your decisions and rolls make it more or less likely along the way, so nothing is fixed.
- **Per-save secrets:** who somebody seems to be is on their profile, and a hidden twist is drawn as well (the agent is skimming money, the manager is about to be sacked, a rival is playing hurt). It only comes out if conditions are met.
- **Tags:** outcomes leave tags (rivalry, scandal, injury, favour owed). Later events require or react to tags, so different histories unlock different stories without extra code.
- **Delayed consequences:** many outcomes schedule an event for weeks later, so a decision comes back.
- **Weighted draws:** among eligible events, the next one is picked at random, with the save's seed.
- **Rolls tied to the save:** results come from the seed and the moment, so reloading doesn't reroll a bad result.

**Later:** Brazil, France and Germany (committed, some time after the MVP), more countries and divisions, more content packs; more calendars (for example year-round seasons); manager career (age 40, not committed), leaderboard, Portuguese.

## 4. Key journeys

1. New player: create a character, take an offer or pick a club, finish the first week.
2. Play a week: train, face a decision, roll, play the match, see what changed.
3. Return later and continue exactly where you left off.
4. Reach the transfer window and stay or move.
5. Finish the season, read the summary, start a different career.

## 5. Devices (confirmed)

Mobile first from 320 px to wide desktop, portrait and landscape. Current and previous versions of Chrome, Edge, Safari and Firefox, iOS Safari and Android Chrome. Touch, mouse and keyboard.

## 6. Content and assets

All text is written during development by the AI assistant; the owner reviews it and does not write. Every person met in the game has a profile (personality, strengths, flaws, way of speaking), and scenes are assembled from those profiles, so any club can be fully developed without hand-writing each one. Names fit the person's country. No art: type, colour and simple symbols. Countries and cities are real; clubs go by names of the game's own; people are invented, and any resemblance to real people is a coincidence. No badges, real competition names or likenesses. Content is structured data, validated automatically (no broken branches or unreachable events).

## 7. Tech stack

`PMLF/project-starter` template: Next.js, React, TypeScript strict. Game rules are a pure TypeScript module, separate from the interface, with a seeded random generator so any save can be reproduced in tests. Saves stay in the browser, versioned, with export and import. A save holds the seed and what changed, not the whole world, so it stays small. Players can edit exported saves; that is accepted for a single-player game. No game engine or database is needed.

## 8. Data, privacy, security

No accounts, personal data or analytics in the MVP. Imported saves are untrusted and validated. Strict security headers come from the template. A leaderboard would later need server-side score validation and rate limits.

## 9. Quality targets

Lighthouse (mobile) 95 or higher; 80% or higher test coverage on game rules; WCAG 2.2 AA. Automated season simulations check that every career can be finished.

## 10. Hosting and cost

Vercel, private repository. Aim: no running costs. Before any commercial launch, check whether the hosting plan allows commercial use. A domain is optional and not bought without approval.

## 11. Acceptance criteria

- A new player can create a character and reach the first match on a 320 px phone.
- Every club that can be offered or joined can be played to the end of the season, and the people you meet there have full profiles.
- A person is only created when you first interact with them, and is somebody else in every save.
- A player of any nationality can be created, with fitting names for them and their family.
- The player panel shows age, attributes, stats, history, team trophies and individual awards, and they update after matches and at season end.
- A domestic cup and a continental competition run in the first season. The qualifiers are fixed when the save is created and are the strongest clubs of each country.
- The leagues are not equally strong: clubs in stronger countries have higher ratings, as in real life, and results show it.
- Dates follow a realistic season, with transfer windows in summer and January.
- Each of the ten positions can be chosen and changes attributes, match moments and some events.
- After a transfer, people from the old club can reappear and refer to shared history, including after they move or retire.
- Results, tables, cup rounds, transfers and news change in other countries during the season.
- Fixed-world facts are identical across two new saves; outside characters differ.
- Two seeds with different choices produce different events, results and endings, shown by an automated test that plays many seasons and counts distinct stories.
- Every decision has at least two options with different risk, and the risky option has a higher reward than the safe one on average.
- Reloading a save does not change a roll that has already happened.
- The whole game uses four screens; people, table and news are panels.
- The same choice can succeed or fail on the roll, and each outcome leads to different follow-ups.
- Characters refer back to earlier decisions, and their traits change how they speak.
- Closing and reopening the browser keeps the save.
- A full season runs with no dead ends, and no event repeats within it (quiet weeks and life events fill gaps).
- The game works fully by keyboard and passes automated accessibility checks.

## 12. Project rules and standards

- Keep code clean at all times. Review for bugs, contradictions, code smells, security and accessibility after each finished feature, and fully before any release.
- No AI calls while playing. The owner does not write content. No art. English only. Realistic tone.
- Decisions and consequences come first; tactics are not the focus.
- Applies: code quality, responsive, security (tier M), accessibility, performance, design, testing. Not applicable now: payments, authentication, database, i18n, LLM features, leaderboard anti-cheat.

## 13. Modules

Game loop and save system only.

## 14. Risks, open questions, requirements

**Risks:** the larger world adds work, so it is built with one league first and then expanded; scenes assembled from profiles can sound alike; writing volume and consistency; repetition after several careers; luck feeling unfair; a long career needing much more content than one season. Similar browser games exist. What sets this one apart is the story, the branching decisions and the life outside football: little to manage, a lot to decide.

**Build order:** first one playable week at one Portuguese club, then the rest of that league, then the other countries. The cup and continental competitions are part of the first season from the start. **Open questions:** none blocking.

**Requirements list**

1. Football RPG in the spirit of Dungeons and Dragons, with a player or manager role.
2. Create your own character: name, role, position (GK, RB, CB, LB, CDM, CM, CAM, LW, RW, ST), strengths and role-specific traits.
3. Player starts at 17, manager at 40; the MVP is player only.
4. Choose the first club: from offers or by free pick.
5. Fixed starting leagues, clubs, rivalries, finances and club people.
6. Other characters may be pre-loaded or generated per save.
7. Potential to become the best in the world through good decisions and luck.
8. Branching decisions and rolls that make you want to continue.
9. Relationships with teammates, staff, agent and others.
10. Saves, matches, training weeks, transfer windows and seasons feel different.
11. Low running cost: no AI needed to play. Owner does not write or draw.
12. Realistic tone; personalities, strengths and flaws shape speech and narrative.
13. English only for now.
14. Quick working MVP; may be marketed later.
15. Clean code with periodic reviews, including security and accessibility.
16. Built with the build-quality-project skill and the `project-starter` template.
17. Earlier choices: private repository, public players, mobile first. Leaderboard moved to "later".
18. People at the player's current club are the best developed, plus a circle elsewhere from crossed paths, friendships and rivalries.
19. People from past clubs stay known, even after they move or retire.
20. Several countries, with better and worse clubs than the player's; realistic club names based on real cities.
21. The story and DnD-like branching decisions are the main difference; the world feels live.
22. Keep it simple, with few screens.
23. High-risk, high-reward decisions; the obvious choice is safer and pays less.
24. A lot of unpredictability and variety between saves without much code complexity.
25. People are only created when the player interacts with them; the list grows with the story.
26. Any nationality; national team and its competitions after the MVP.
27. Calendars close to real life, with cup and continental competitions and balanced qualification.
28. A panel showing the player's age, stats, history, trophies and attributes.
29. Risk labels are Safe, Balanced and Risky. The ceiling is to become the best in the world, made more or less likely by decisions and rolls.
30. Cup and continental competitions from the first season; qualifiers chosen at the start of the save from the strongest clubs. Leagues of unequal strength.
31. Realistic club names using each country's prefixes and suffixes (FC, SC, CD, União, Utd, CF, AC, US and so on).
32. The player picks the country to start in first, then gets three offers from that country's clubs.
33. Every club has a badge and a kit.
34. Names of people and clubs in the main area open profiles, so the player always knows who they are dealing with.
35. A more visual game: colour cues and clear hierarchy.
36. Training that matters: the coach decides what to work on, the player plays the drill in 3D and decides how hard to work, with visible progress, energy and injury risk.
37. Matches with decisions: key moments where the player's choices and rolls change the score and their own numbers.
38. The play screen looks like a chat: history above, the current decision at the bottom; information beside it on desktop and behind tabs on phones.
39. A pre-season build-up before the first match introduces teammates, family and friends and the manager.
40. A match card is shown first and the player starts it. A slowly pulsing minute counter runs at a fifth of a second per minute until a decision, and goals blink for three seconds.
41. More dialogue and depth in the characters and how they get on.
42. No catchphrase on a person's profile and no "what they want" section; dialogue is plain speech.
43. The match card itself shows the match data, not a bar above the story.
44. No skipping while the player is on the pitch. A substitute can skip to coming on; anyone not playing, or taken off, can skip to full time.
45. A calmer design with more space and clearer hierarchy, following the look of the owner's Roots game.
46. The pause button is on the match card, as an icon only.
47. Goals, substitutions and yellow and red cards have icons.
48. The player gives a first and a last name; parents and siblings share the last name. When marriage exists in the game, a wife or husband takes the player's last name after their own.
49. A short description follows a person's name, such as "João Silva, captain of AD Lourinhã".
50. What follows a decision appears one entry at a time, with a short delay and a smooth animation.
51. Much longer name lists.
52. Partners: meeting someone from age 18, being together, moving in, engagement and marriage, with break-ups possible.
53. The pause button is at the top right of the match card, with "Paused" beside it; clicking things does not make the screen jump.
54. Pop-ups match the rest of the game's design.
55. European competitions shaped like the Champions League: the Champions Cup and the Europa Cup. (Superseded by requirement 74.)
56. Promotion and relegation, domestic super cups and a European super cup.
57. (Superseded by requirement 74: the real number of places of each country.)
58. League tables mark the title in gold, Champions Cup places in blue, Europa Cup places in brick, Conference Cup places and promotion in green, promotion play-offs in blue, survival play-offs in amber and relegation in red.
59. Seasons carry on without limit until the player retires.
60. Living clubs: managers are sacked, players move and retire, and the people the player knows keep their history wherever they go.
61. A move by someone the player knows is shown as a horizontal card: the person, a green arrow, and the new club's badge and name.
62. Leaving is part of the story: people say goodbye and explain themselves, can sometimes be talked into staying, and meet the player again later.
63. Falling out can end a stay: a conflict can make someone ask to leave, or the manager decide to move them on.
64. Many more story scenes, including ones that depend on form, age and playing abroad.
65. Real variety: problems, conflicts and good things, enough that the story feels rich.
66. Big topics do not end in one scene: they last, and branch into other things, good or bad.
67. Matches run faster.
68. A new career can choose written scenes, or scenes a language model writes while playing (the owner's own use; replaces "no AI at runtime" for those careers).
69. In generated careers, what you did comes back later: facts are remembered and open storylines return.
70. Generated dialogue is richer and can run for more than one answer.
71. Some generated scenes let you answer in your own words; the dice still decide how it goes.
72. Key moments of a match can be seen and played in 3D, with movement as realistic as possible and a simple look: rounded players, a night stadium, a plain crowd. No walking around in 3D outside matches. The shot, the pass, the header, the tackle, sliding or standing, and the goalkeeper's save are part of matches; the owner has approved the run and the strike and asked for other movements to follow. Each one is shown to the owner as a short video. The owner also wants moments where the choice between a safe pass, a shot and a riskier pass is made in the play itself.
73. The national team: only players who stand out or have a name are called up, from good clubs, as in real life. Someone at a second-division club with few wins is never called up. In the end the best players available are called up, by quality or by form, so a country with fewer good players calls up more modest ones. Competitions are similar to the real ones, with generic names.
74. Leagues that feel like those of each country, with clubs that go by names of the game's own. First and second divisions of the countries in the game, the Portuguese leagues down to the third and the English down to the fourth. Competitions have their real formats: leagues, play-offs, cups and European qualification.
75. Every club has its own colours, at home and away.
76. A path to best in the world. Every season the player is ranked against the best players in the world, who are invented. The best thirty are on the shortlist for World Player of the Year, and the winner is named in the autumn. The steps on the way are visible. It is possible, but rare, and depends on decisions, dice, club and matches played.
77. More scenes, and a clearer link between what the player chooses and what happens later: the story names the choice behind a scene.
78. The game has to be robust: careers never get stuck, and a saved career is never lost to a mistake without the player knowing.
79. Scenes seldom repeat within a career, unless they are ordinary in a footballer's life.
80. The player decides whether to marry and whether to end a relationship. In doubt, the game follows real life.
81. Moments in 3D vary: each one is made up when it comes, with offside, and is never one the player cannot succeed in. Blocks, a striker with his back to goal and corners are played in 3D too. So is setting up a team-mate in front of goal.
82. In practice, players wear orange and yellow bibs. Each colour is a side.
83. Taking penalties and free kicks is something the player has to earn, by gaining status in the team.
84. In 3D the player aims everything with a ball by pulling it back with a finger: a shot or a pass, low or high, to whom and where. The play waits for the player. Little text, one or two circles at most and only for timing. No rolling instead of playing.
85. The player can buy an energy drink before or during a match. Its price goes up with the player's wage, so that it always costs something.
86. A team-mate who is set up tries to place the shot: it can go in, be saved, hit the frame or miss.
87. On a phone the player can always see where the club is in the league.
88. The main action and the most important facts stand out on every screen, with small animations that show what changed.
89. During a match the player chooses between attacking, balanced and defensive, and between pushing harder, balanced and saving energy, with an energy bar on the screen.
90. No two careers begin alike: how the club found the player, the scenes of the first pre-season, their order and the clubs that make an offer all change.
91. A shot that is saved, blocked or hits the frame and stays in play is contested by the players near it. The player can get a second shot out of it, a team-mate can score and a defender can clear, and it never leads to a goal at the other end.
92. Every career is its own: the same club has other people in it, with other names, personalities, pasts and ways of getting on with each other.
93. A goalkeeper dives where the player swipes, nearer or further, and the timing matters.
94. Corners that are cleared or saved are contested like any other loose ball.
95. Only text that means something stays on the screen. What can be said with an icon, a bar or a colour is, as long as it is obvious.
96. The player chooses a shirt number from three when a career starts. The higher their standing at the club and in football, the better the numbers they can have, up to any in the team.
97. A beginner without the quality for a big club has no place in its squad. The club tries to arrange loans, and the player accepts or turns down the offers as they come.
98. The stronger the opponent, the harder the player's own moments, and the weaker the easier, in balance: there is always a way to succeed, and the player's ability counts for more than the opponent's.
99. New players get help when they need it: short, visual, once, and there to look up again. It never blocks the game.
100. More scenes for long careers, and more for the first years. The biggest stories are not in every career.
101. Sound is to be added to the game. What is possible has been looked into first (see SOUND.md).
102. Moments in 3D are decided more by skill than by luck. Aiming, going past somebody, blocking and tackling each have a right moment that can be seen, and it is shown afterwards whether the player was early or late. Some luck remains, and gets smaller as the player improves during the career.
103. A week sometimes ends with something left open that makes the player want to see the next one. It is always answered in the next week, and there are few of them, so that they keep their pull.
104. A rival for the whole career: he starts when the player does, goes up or down, and turns up again in big matches.
105. The ball is always seen coming, on a phone too.
106. The Portuguese leagues go down to the fourth division and, under it, the top district leagues of Leiria, Lisbon, Porto and Setúbal only, each in its real format and with its district cup. The other districts only have the clubs that are needed to come up. Clubs go by names of the game's own.
107. The first release is played at `pedrofonseca.dev/climbing-the-ranks`, next to the owner's other projects. Nothing made for testing is in it.
108. The game can be installed on a phone, iPhone and Android, straight from the site and without an app store.
109. In every play the player, the ball and whatever matters are in the picture from the first moment. The play stops for aiming when the ball touches the player, not before. When passing is the safer choice, it has to look like it: the player's own way to goal is closed and the team-mate's is open. A goal always counts.
110. Winning a trophy with the team and going up a division are celebrated in 3D. So are the prize for the best player in the world and the Golden Boot. Other individual prizes get a card of their own that looks like a prize.
111. The player's body never hides the goal while aiming.
112. A moment played in 3D can be downloaded as a video, with a small button next to "Watch again".
113. A match, a season, a career, a transfer and the player next to his rival can each be shared as a picture. Celebrations can be shared as a video. The phone's own share menu opens where there is one, and otherwise the file is downloaded. Pictures and videos carry the address of the game.
114. A link challenges a friend to start at the same club with the same luck and get further.
115. The player's goals and assists must not unbalance matches: a small club does not win everything because of him, and a much stronger opponent is rarely beaten. He gets fewer chances in harder matches. It should be easy to do well, but not that easy.
