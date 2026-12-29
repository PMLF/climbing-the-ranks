# Threat model

A short, honest list of what could go wrong and what we do about it. One page is enough for small projects. Review it whenever a feature adds data, accounts, payments or third-party services.

## What we protect

The player's career, which is kept only in their own browser; the owner's model key and quota, when stories are written by a model; and the owner's computer, when the model runs on it. There are no accounts, payments or stored personal data.

## Who might attack, and how

| Threat                                  | Who              | Mitigation                                                                                                                                                       |
| --------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Script injection (XSS)                  | Anyone           | Strict nonce-based CSP, output encoding, input validation                                                                                                        |
| Clickjacking                            | Anyone           | `frame-ancestors 'none'`, `X-Frame-Options`                                                                                                                      |
| Leaked secrets                          | Anyone, bots     | Validated env vars, secret scanning, nothing in the repo                                                                                                         |
| A tampered save file                    | Whoever sent it  | Checked against a schema when imported, and shown only as plain text                                                                                             |
| Vulnerable or malicious dependencies    | Supply chain     | Lockfile, audit in CI, Dependabot, package checks before install                                                                                                 |
| Abuse of forms and APIs (spam, floods)  | Bots             | The only endpoint is the story one: off unless configured, same-origin and rate limited                                                                          |
| Tampered build pipeline                 | Supply chain     | Actions pinned to SHAs, least-privilege tokens                                                                                                                   |
| Prompt injection through typed replies  | The player       | Only affects their own game. Answers are checked against a schema and limited to listed effects, and shown as plain text                                         |
| Someone else spending the model key     | Anyone           | Off unless configured; same-origin and rate limit; no free prompts. Do not deploy with a key on a public address                                                 |
| Personal data sent to the model service | The service      | Only the game state and typed replies are sent; the README warns not to type anything personal                                                                   |
| A flaw in the local model program       | Whoever finds it | Sandboxed: no internet, no ports, no personal files; one private socket with a new key each start; pinned version and checked model file (`docs/STORY_MODEL.md`) |
| A bad release of the 3D library         | Supply chain     | Exact version, lockfile, install scripts off when it was added, and the CSP allows no outside scripts or connections                                             |

## Accepted risks

- Players can edit their own saves, or what a 3D moment comes to. It is a single-player game with no leaderboard, so it only affects them. Revisit if scores are ever shared.
- The site on GitHub Pages cannot send headers. Each page carries its own policy instead, which allows only the scripts it was built with, by hash, and connections to the same address. What a page cannot say about itself is missing: `frame-ancestors` (another site can put the game in a frame), `nosniff`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`. There is nothing to log in to, buy or send, so a frame has nothing to steal. Revisit if the game ever gets accounts or a server.
- On `pedrofonseca.dev` the game shares its address, and so its browser storage, with the portfolio and the other games there. A script on any of them could read or change a career. They all belong to the owner, and a career is not a secret.
- For one published flaw in the local model program no confirmed fix has been found; the sandbox limits what it could reach. Settle it before the model is connected to the game. See `docs/STORY_MODEL.md`.
