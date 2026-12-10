# Sky Nine — Cloud Catcher

A 60-second booth mini-game for the **Cloud9 x JetBrains: Sky's The Limit
Hackathon 2026 — Category 3 (Event Mini Game)**.

Move the net, catch falling stars, dodge storm bolts, chase the combo.
One mechanic, done well: a fan can walk up, understand it in 5 seconds,
and finish a run in 60 seconds — then the next fan plays.

## How to play

- **Move** — mouse, touch, or ← → keys (A / D also work)
- ★ Star **+10** · ☁ Cloud **+5** · ★ Golden star **+25**
- ⚡ Storm bolt — lose a life, combo resets
- 3 lives, 60 seconds. Catches in a row build a combo multiplier up to ×5.
  A good item that hits the ground also breaks the combo.
- Run ends on timeout or when all 3 lives are gone. Enter your initials
  to save the score on the booth leaderboard (top 5, stored locally in
  the browser — no server, no Wi-Fi needed).

Score tiers: Ground Crew (<120) · Sky Cadet (120+) · Cumulus Climber
(250+) · Stratus Ace (400+) · **Cloud Nine (600+)**.

## Booth-ready

- **Fast:** one run is 60 seconds, attract screen in between.
- **Resets cleanly:** Play again restarts with 0 points / 3 lives; the
  game-over screen returns to the attract screen after 30 s idle
  (any key press / tap resets that countdown).
- **No tutorial needed:** the rules fit on the start screen.
- **Offline:** zero external requests, zero assets to download — the
  whole game is one HTML file + one JS bundle + one CSS file.
- **No login, no install:** runs in any modern browser, phone or desktop.

## Run it

```bash
npm install
npm run build    # -> dist/ (self-contained static site)
npm run preview  # serves dist/ on http://localhost:4173
npm test         # headless Playwright checks (16 checks)
```

Or serve `dist/` from any static host (GitHub Pages, itch.io, …).

## Screenshots

- `scripts/shot-start.png` — start / attract screen
- `scripts/shot-playing.png` — mid-run
- `scripts/shot-gameover.png` — game-over + leaderboard save

## JetBrains tools

See [JETBRAINS.md](JETBRAINS.md) — it records exactly which JetBrains
tools were used, how, and what is still pending on the user's side.
Nothing in this repo claims JetBrains usage that did not happen.

## Originality

All names, artwork and presentation are original (canvas-drawn shapes,
no copied assets). The game is inspired by the energy of esports, not by
any Riot Games title, and uses no Cloud9 / JetBrains / Riot trademarks
in the game itself.

## License

MIT — see [LICENSE](LICENSE).
