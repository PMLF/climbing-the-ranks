# Sound: what was found, and what is proposed

Nothing here is in the game yet. A first sample, made entirely by the browser, was turned down by the owner: the crowd sounded like the sea, the post like a small bell, and the whistle was annoying. A second one uses recordings and waits to be heard.

## What browsers allow

- Sound may only start after the player has pressed something. An audio context made before that is `suspended`, and has to be resumed inside a press ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)). The game always has one: "Continue" or "Kick off".
- On an iPhone the silent switch can mute this kind of sound, and the page is suspended when it goes to the background. Both are what a player expects from a game, so nothing is done against it.
- Sound that plays by itself for more than three seconds needs a way to turn it off (WCAG 1.4.2).

## Where the sounds come from

|                       | Made by the browser (Web Audio)   | Recorded files                                       |
| --------------------- | --------------------------------- | ---------------------------------------------------- |
| Weight                | A few kilobytes of code           | Tens to hundreds of kilobytes for each sound         |
| Licences              | None                              | One to check and record per file: only CC0 is simple |
| Security policy (CSP) | Unchanged                         | Unchanged, if the files are served by the game       |
| Kick, post, net, dice | Expected to be good               | Good                                                 |
| Whistle               | Expected to be good               | Good                                                 |
| Crowd                 | The hard one, to be judged by ear | Better                                               |

No subscription, purchase or new dependency is needed for either.

## Proposal

1. Recordings for the crowd, the ball, the post and the whistle, cut short and served by the game. Only what is CC0.
2. Sound only for what happens on the pitch: kick, frame, whistle, and a crowd that sings, rises for a goal and groans for a miss. Nothing for ordinary buttons, and no music.
3. The whistle is seldom heard, short and low.
4. The size of the crowd follows the club, and training has none.
5. One switch in the menu, remembered by the browser. Nothing is ever said by sound alone.

## Recordings in the second sample

| For               | Freesound              | By                          |
| ----------------- | ---------------------- | --------------------------- |
| Crowd             | 206003                 | habbis92                    |
| Singing           | 829454                 | itmightgetloud              |
| Goal              | 528799                 | D.jones                     |
| Miss              | 612131                 | felix.blume                 |
| Kicks and touches | 813402, 816823, 788268 | Luisa_Sanchez, amsaenz03    |
| Post, over a kick | Impact Sounds          | Kenney                      |
| Whistle           | 538422, 218318         | Rosa-Orenes256, SpliceSound |

They were taken from public projects that list them as CC0 1.0. Before any goes into the game, its licence is read on its own page, and the singing is listened to for the name of a real club.
