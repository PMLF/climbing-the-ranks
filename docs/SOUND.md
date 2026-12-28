# Sound: what was found, and what is proposed

Nothing here is in the game yet. It waits for the owner to have listened to the sample.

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

1. Make everything in the browser. If the crowd does not convince, only the crowd becomes a recording (CC0, two or three short files served by the game).
2. Sound only for what happens on the pitch: kick, frame, net, whistle, and a crowd that rises for a goal and groans for a miss. Nothing for ordinary buttons, and no music.
3. The size of the crowd follows the club, and training has none.
4. One switch in the menu, remembered by the browser. Nothing is ever said by sound alone.
