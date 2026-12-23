# The story model on this Mac

An experiment: generated careers written by a language model that runs on the owner's Mac, with no key, no cost and nothing sent anywhere. **It is not connected to the game yet.** The game still uses the service set in `.env.local`, if any (see the README).

## What is used

| Part        | Version                        | Checked how                                                                        |
| ----------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| llama.cpp   | 1.2.0, from Homebrew           | `start.mjs` refuses any other version                                              |
| Gemma 4 12B | `gemma-4-12b-it-qat-q4_0.gguf` | `start.mjs` compares the file's SHA-256 with the one Google published, every start |

The model goes in `~/Library/Application Support/climbing-the-ranks/models/`.

## Starting it

```bash
node scripts/story-model/start.mjs    # macOS only; stop with Ctrl+C
```

It first checks that enough memory is free and does not start otherwise. Close big apps (games, browsers) before trying again.

## How it is shut in

- `sandbox.sb` refuses everything by default. The program can read its own files and the model, use the graphics chip, and answer on one socket file. It has no internet, no network ports and no access to the home folder.
- The socket is in a folder only the owner's account can open, and every request needs a key that is made anew at each start and deleted at the end.
- Nothing from the shell's environment, such as other keys, is passed on.
- The web page, file and picture features of llama.cpp are off.
- What the model writes is untrusted: the game checks it against a schema, limits its effects to a fixed list and shows it as plain text.

## Before changing the version

1. Read the [llama.cpp security advisories](https://github.com/ggml-org/llama.cpp/security/advisories) and note whether each one is fixed in the new version.
2. Change `VERSION` in `start.mjs` and the date beside it.
3. Repeat the checks: no internet, no ports, no home folder, and a request without the key is refused.

**Open question:** for one published flaw no confirmed fix was found when 1.2.0 was reviewed. The sandbox limits what a flaw could do, but settle this before the model is connected to the game.

## Still to do

- The writing test: 20 situations, measured for speed, memory, contradictions and repetition. Then the owner reads six scenes without knowing who wrote which (three by the model, three written during development) and decides.
- If it passes, connect the game's server to the socket. If not, stay with the written scenes.
