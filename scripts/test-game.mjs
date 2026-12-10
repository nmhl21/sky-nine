// Sky Nine end-to-end UI test — Playwright headless Chromium vs dist/.
// Serves dist/ with python http.server on :4173, then checks:
//  (a) page loads with no page errors and no external (non-localhost) requests
//  (b) start screen shows; clicking Play starts a 60s run, HUD visible
//  (c) debug spawn: a star dropped on the net scores (+10 x combo); a bolt
//      dropped on the net costs a life and resets the combo
//  (d) forcing timeLeft ~0 ends the run with the game-over screen; saving
//      initials writes the leaderboard; Play again restarts cleanly
//  (e) keyboard: arrow keys move the net
import { chromium } from '/home/hatch/workspace/makefun-token-radar/shot/node_modules/playwright-core/index.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = 4173;
const BASE = `http://localhost:${PORT}/`;

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', path.join(ROOT, 'dist')], {
  stdio: 'ignore',
});

async function waitForServer(tries = 30) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

let browser;
try {
  if (!(await waitForServer())) throw new Error('static server did not come up');
  if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('dist/index.html missing');

  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const errors = [];
  const external = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://localhost') && !u.startsWith('data:')) external.push(u);
  });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  check('page loads, start screen visible', await page.locator('#screen-start').isVisible());
  check('no page errors on load', errors.length === 0, errors.join(' | '));
  check('no external requests', external.length === 0, external.join(' | '));
  check('title is Sky Nine', (await page.title()).includes('Sky Nine'));

  // (b) start the game
  await page.click('#btn-start');
  await page.waitForTimeout(300);
  check('HUD visible after Play', await page.locator('#hud').isVisible());
  check('mode is playing', await page.evaluate(() => window.__skynine.state.mode === 'playing'));
  check('timer starts at 60', await page.evaluate(() => window.__skynine.state.timeLeft <= 60 && window.__skynine.state.timeLeft > 58));

  // (e) keyboard moves the net
  const x0 = await page.evaluate(() => window.__skynine.state.playerX);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(400);
  await page.keyboard.up('ArrowRight');
  const x1 = await page.evaluate(() => window.__skynine.state.playerX);
  check('ArrowRight moves net right', x1 > x0 + 20, `x ${x0.toFixed(0)} -> ${x1.toFixed(0)}`);

  // (c) star on the net scores; bolt costs a life
  const before = await page.evaluate(() => ({ score: window.__skynine.state.score, lives: window.__skynine.state.lives }));
  await page.evaluate(() => {
    const s = window.__skynine.state;
    window.__skynine.spawn('star', s.playerX);
    const it = s.items[s.items.length - 1];
    it.y = 520; it.vy = 0; // place it right in the net
  });
  await page.waitForTimeout(300);
  const afterStar = await page.evaluate(() => ({ score: window.__skynine.state.score, caught: window.__skynine.state.caught }));
  check('catching a star scores +10', afterStar.score === before.score + 10 && afterStar.caught === 1, `score ${before.score} -> ${afterStar.score}`);

  await page.evaluate(() => {
    const s = window.__skynine.state;
    window.__skynine.spawn('bolt', s.playerX);
    const it = s.items[s.items.length - 1];
    it.y = 520; it.vy = 0;
  });
  await page.waitForTimeout(300);
  const afterBolt = await page.evaluate(() => ({ lives: window.__skynine.state.lives, streak: window.__skynine.state.streak }));
  check('bolt costs one life, resets streak', afterBolt.lives === before.lives - 1 && afterBolt.streak === 0, `lives ${before.lives} -> ${afterBolt.lives}`);

  // (d) force the clock to end the run
  await page.evaluate(() => { window.__skynine.state.timeLeft = 0.2; });
  await page.waitForTimeout(800);
  check('game-over screen shows on timeout', await page.locator('#screen-over').isVisible());
  check('final score shown', (await page.locator('#final-score').textContent()) === String(afterStar.score));

  await page.fill('#initials', 'TST');
  await page.click('#btn-save');
  await page.waitForTimeout(300);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('skynine-board-v1') || '[]'));
  check('initials saved to local leaderboard', saved.length === 1 && saved[0].name === 'TST' && saved[0].score === afterStar.score, JSON.stringify(saved));

  await page.click('#btn-again');
  await page.waitForTimeout(300);
  const restarted = await page.evaluate(() => ({
    mode: window.__skynine.state.mode,
    score: window.__skynine.state.score,
    lives: window.__skynine.state.lives,
  }));
  check('Play again restarts clean (0 pts, 3 lives)', restarted.mode === 'playing' && restarted.score === 0 && restarted.lives === 3, JSON.stringify(restarted));

  // Let it run a few seconds naturally: items spawn, timer ticks.
  await page.waitForTimeout(4000);
  const live = await page.evaluate(() => ({
    elapsed: window.__skynine.state.elapsed,
    timeLeft: window.__skynine.state.timeLeft,
    items: window.__skynine.state.items.length,
  }));
  check('natural play: timer ticks, items spawn', live.elapsed > 3 && live.timeLeft < 60 && live.items > 0, JSON.stringify(live));

  await page.screenshot({ path: path.join(ROOT, 'scripts', 'shot-playing.png') });
  check('no page errors after full flow', errors.length === 0, errors.join(' | '));
} catch (e) {
  check('test run completed without exception', false, String(e && e.message || e));
} finally {
  if (browser) await browser.close();
  server.kill();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
}
