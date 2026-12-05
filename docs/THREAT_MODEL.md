# Threat model

A short, honest list of what could go wrong and what we do about it. One page is enough for small projects. Review it whenever a feature adds data, accounts, payments or third-party services.

## What we protect

TODO(start): data, accounts, money, reputation, availability.

## Who might attack, and how

| Threat                                      | Who          | Mitigation                                                             |
| ------------------------------------------- | ------------ | ---------------------------------------------------------------------- |
| Script injection (XSS)                      | Anyone       | Strict nonce-based CSP, output encoding, input validation              |
| Clickjacking                                | Anyone       | `frame-ancestors 'none'`, `X-Frame-Options`                            |
| Leaked secrets                              | Anyone, bots | Validated env vars, secret scanning, nothing in the repo               |
| Vulnerable or malicious dependencies        | Supply chain | Lockfile, audit in CI, Dependabot, package checks before install       |
| Abuse of forms and APIs (spam, floods)      | Bots         | TODO(start): rate limiting and bot protection when forms or APIs exist |
| Tampered build pipeline                     | Supply chain | Actions pinned to SHAs, least-privilege tokens                         |
| Prompt injection (if AI features are added) | Anyone       | TODO(start): only if the project uses AI                               |
| TODO(start)                                 | TODO(start)  | TODO(start)                                                            |

## Accepted risks

TODO(start): anything knowingly left open, with the reason and when it will be revisited.
