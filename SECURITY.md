# Security policy

## Reporting a vulnerability

Please **don't** open a public issue for security problems. Use GitHub's private vulnerability reporting: open the **Security** tab of this repository and choose **Report a vulnerability**.

Include what you found, how to reproduce it and the impact you see. We'll acknowledge your report, keep you updated and credit you if you wish once it's fixed.

## What we do

- Dependencies are audited in CI and kept current with Dependabot
- Secrets are scanned for on every change and never stored in the repository
- A strict Content-Security-Policy and other security headers are enabled by default
- Third-party build actions are pinned to exact commits
