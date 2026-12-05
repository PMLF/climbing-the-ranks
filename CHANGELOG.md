# Changelog

All notable changes are recorded here, newest first. Format based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Added

- Minimal starter core: Next.js and TypeScript, security headers and nonce-based CSP, design tokens, accessibility baseline, unit and browser tests, CI, documentation skeleton.
- CI workflow (quality, e2e, lighthouse, security), Dependabot, pre-commit hook and pull request template.
- Browser tests also run on Firefox and WebKit (`PW_CHROMIUM_ONLY=1` limits them to Chromium; `PORT` changes the test server port).
- CSP no longer upgrades insecure requests on plain-http localhost (fixes WebKit local runs); deployed sites unchanged.
