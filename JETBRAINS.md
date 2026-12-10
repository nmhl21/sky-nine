# JetBrains tools used — Sky Nine

This file is the honest record for the Devpost submission's
"Tooling Explanation" field. It states exactly what was used, how,
and what is NOT yet done. Do not edit it to claim usage that
did not happen.

## Status (24 Nov 2026)

| Tool | Status | Evidence |
| --- | --- | --- |
| **Junie CLI** (JetBrains AI coding agent, standalone terminal) | **Installed + verified runnable on this VM** — version 26.9.7 (build 3110.7). `--version` and `--help` confirmed working. **No agent task has been run yet** — that needs the user's JetBrains account auth (see blocker below). | `npm install @jetbrains/junie` (v3110.7.0) — install log in STATUS-2026-11-24.md. No `.junie` session folder exists yet, because no authenticated run has happened. |
| WebStorm (JetBrains IDE) | **NOT installed / NOT used yet.** The VM is headless Linux (no desktop GUI) and the user works from his phone — there is no machine here that can run a desktop IDE. | — |
| JetBrains Air | **NOT used.** Air in IDEs is early-access and needs an IDE; the standalone app is a desktop app. The web surface (air.jetbrains.cloud) needs the user's JetBrains account. | — |

## How Junie CLI was verified (no auth, no keys)

```bash
npm install @jetbrains/junie   # @jetbrains/junie 3110.7.0, via npm
./node_modules/.bin/junie --version   # Junie version: 26.9.7 (3110.7)
./node_modules/.bin/junie --help     # full CLI help, incl. --auth and BYOK flags
```

The install was done in `/tmp/junie-check` (scratch, not in this repo)
so the repo contains no Junie binary. Junie CLI is a legitimate,
standalone JetBrains tool: it runs in any terminal, needs no IDE, and
is listed in the hackathon rules as a qualifying tool
("AI Coding Agent Junie").

## What remains — USER-SIDE BLOCKER (do this before submitting)

Junie CLI cannot run an agent task without authentication, and the
agent must NOT log in as the user or use the user's keys. The user
(Nur) must do this himself, once, from his phone:

1. **Create / sign in to a JetBrains account** at
   https://account.jetbrains.com (free; Google/GitHub login works).
2. **Register for the hackathon on Devpost** (cloud9.devpost.com →
   "Join Hackathon"). Within ~5 business days he receives by email
   **1 All Products Pack code + 1 AI Ultimate code** (while supplies
   last). These are the free trial codes for this hackathon.
3. **Get a Junie CLI auth token:** open https://junie.jetbrains.com/cli
   while signed in to the JetBrains account → generate a token.
4. On the VM (or any terminal), run once:
   `junie --auth <token>` — or set a BYOK key flag
   (`--google-api-key`, `--openai-api-key`, …). **Never paste the
   token/key into chat or commit it to the repo.**
5. **Run one real Junie task on this project** (e.g. ask Junie to add
   a feature or review the game code) so the `.junie/` session folder
   exists in the repo as genuine supporting evidence — then update
   this file with what Junie did, and commit `.junie/` as the rules
   encourage ("we encourage committing your .idea, .junie or .air
   folder as supporting evidence").

## Why not WebStorm on this VM?

- WebStorm is **free for non-commercial use** (since Oct 2024) and a
  30-day trial needs no card — the license is not the blocker.
- The blocker is the **machine**: WebStorm is a desktop GUI app. This
  VM has no desktop environment, and the user has no laptop — phone
  only. A desktop IDE cannot be meaningfully "used" here.
- JetBrains IDEs can run headless code inspections from the command
  line, but downloading a ~1 GB IDE to run a token inspection would
  be theatre, not genuine use — so it was not done.
- The honest path is Junie CLI (terminal-native, runs on this VM) +
  the user's own JetBrains account, as above.

## Optional: WebStorm later (if a desktop ever becomes available)

Install WebStorm (free non-commercial licence, JetBrains account
login), open this project folder, and let it format/inspect the code.
Commit the resulting `.idea/` folder as additional evidence and note
it here. This is optional — Junie CLI alone already satisfies the
"at least one JetBrains tool" rule.
