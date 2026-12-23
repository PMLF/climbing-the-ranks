# Threat model

A short, honest list of what could go wrong and what we do about it. One page is enough for small projects. Review it whenever a feature adds data, accounts, payments or third-party services.

## What we protect

TODO(start): data, accounts, money, reputation, availability.

## Who might attack, and how

| Threat                                  | Who              | Mitigation                                                                                                                                                       |
| --------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Script injection (XSS)                  | Anyone           | Strict nonce-based CSP, output encoding, input validation                                                                                                        |
| Clickjacking                            | Anyone           | `frame-ancestors 'none'`, `X-Frame-Options`                                                                                                                      |
| Leaked secrets                          | Anyone, bots     | Validated env vars, secret scanning, nothing in the repo                                                                                                         |
| Vulnerable or malicious dependencies    | Supply chain     | Lockfile, audit in CI, Dependabot, package checks before install                                                                                                 |
| Abuse of forms and APIs (spam, floods)  | Bots             | TODO(start): rate limiting and bot protection when forms or APIs exist                                                                                           |
| Tampered build pipeline                 | Supply chain     | Actions pinned to SHAs, least-privilege tokens                                                                                                                   |
| Prompt injection through typed replies  | The player       | Only affects their own game. Answers are checked against a schema and limited to listed effects, and shown as plain text                                         |
| Someone else spending the model key     | Anyone           | Off unless configured; same-origin and rate limit; no free prompts. Do not deploy with a key on a public address                                                 |
| Personal data sent to the model service | The service      | Only the game state and typed replies are sent; the README warns not to type anything personal                                                                   |
| A flaw in the local model program       | Whoever finds it | Sandboxed: no internet, no ports, no personal files; one private socket with a new key each start; pinned version and checked model file (`docs/STORY_MODEL.md`) |
| A bad release of the 3D library         | Supply chain     | Exact version, lockfile, install scripts off when it was added, and the CSP allows no outside scripts or connections                                             |
| TODO(start)                             | TODO(start)      | TODO(start)                                                                                                                                                      |

## Accepted risks

TODO(start): anything knowingly left open, with the reason and when it will be revisited.
