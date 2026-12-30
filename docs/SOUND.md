# Sound

What is heard, why, and where it comes from. How it works is in `src/components/sound.ts` and decision 116.

## What is heard

- Only what happens on the pitch: the ball being struck, a goalkeeper's gloves, the frame of the goal, a short low whistle at kick-off and full time, and the crowd, which murmurs, cheers a goal and groans at a miss. Nothing for buttons, and no music.
- The bigger the club that plays at home, the louder the crowd. Training has none. A goal by the visitors gets a small cheer.
- One button, in the menu and in the match, turns everything off. The browser remembers it.
- Nothing is ever said by sound alone.

## What browsers allow

- Sound may only start after the player has pressed something. An audio context made before that is `suspended`, and has to be resumed inside a press ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)).
- On an iPhone the silent switch can mute this kind of sound, and the page is suspended in the background. Both are what a player expects from a game, so nothing is done against it.
- Sound that plays by itself for more than three seconds needs a way to turn it off (WCAG 1.4.2).

## Recordings

All are Creative Commons 0. The licence of each one from Freesound was read on its own page on 28 or 29 December 2026; Kenney's comes with the files.

| File          | Source                          | By                     |
| ------------- | ------------------------------- | ---------------------- |
| `crowd.mp3`   | Freesound 612131                | felix.blume            |
| `ooh.mp3`     | Freesound 612131                | felix.blume            |
| `goal.mp3`    | Freesound 528799                | D.jones                |
| `kick.mp3`    | Freesound 515908, 499397        | padpad, 16GStepankovaS |
| `save.mp3`    | Freesound 515908, 499397        | padpad, 16GStepankovaS |
| `post.mp3`    | Freesound 813402, Impact Sounds | Luisa_Sanchez, Kenney  |
| `whistle.mp3` | Freesound 538422                | Rosa-Orenes256         |

They were cut, levelled and made softer. The whistling in the crowd is turned down, so that it is not heard coming round again.

Turned down: the first kick, which sounded like a flat ball; a crowd and a post made by the browser, which the owner did not like; a recording of singing, because it is the crowd of a real club; and one of a crowd whose licence could not be read at its source.
