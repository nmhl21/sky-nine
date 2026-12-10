// Sky Nine — Cloud Catcher
// A 60-second booth mini-game: move the net, catch falling stars, dodge storm bolts.
// Vanilla JS + Canvas. No network, no login, no external assets — fully self-contained.

const W = 800;
const H = 600;
const GAME_SECONDS = 60;
const NET_Y = 522;
const NET_HALF = 58;
const BOARD_KEY = "skynine-board-v1";
const BEST_KEY = "skynine-best-v1";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hud = document.getElementById("hud");
const hudScore = document.getElementById("hud-score");
const hudTime = document.getElementById("hud-time");
const hudLives = document.getElementById("hud-lives");
const hudCombo = document.getElementById("hud-combo");
const screenStart = document.getElementById("screen-start");
const screenOver = document.getElementById("screen-over");
const bestLine = document.getElementById("best-line");
const leaderboardEl = document.getElementById("leaderboard");
const finalScoreEl = document.getElementById("final-score");
const finalTierEl = document.getElementById("final-tier");
const finalStatsEl = document.getElementById("final-stats");
const initialsInput = document.getElementById("initials");
const savedNote = document.getElementById("saved-note");
const idleCountEl = document.getElementById("idle-count");

// Scale canvas for device pixel ratio (crisp on booth screens / phones).
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

const state = {
  mode: "start", // start | playing | over
  score: 0,
  lives: 3,
  streak: 0,
  timeLeft: GAME_SECONDS,
  elapsed: 0,
  caught: 0,
  boltsHit: 0,
  bestCombo: 1,
  playerX: W / 2,
  targetX: W / 2,
  keys: { left: false, right: false },
  items: [],
  particles: [],
  spawnIn: 0.5,
  flash: 0,
  shake: 0,
  idleIn: 30,
  saved: false,
};

function comboMult() {
  return Math.min(5, 1 + Math.floor(state.streak / 2));
}

function tierFor(score) {
  if (score >= 600) return "☁️ CLOUD NINE — legendary run!";
  if (score >= 400) return "🌤️ Stratus Ace — booth champion material";
  if (score >= 250) return "⛅ Cumulus Climber — solid flying";
  if (score >= 120) return "🌥️ Sky Cadet — warming up";
  return "🌫️ Ground Crew — one more try?";
}

// --- persistence (local only; booth leaderboard lives in this browser) ---
function loadBoard() {
  try {
    return JSON.parse(localStorage.getItem(BOARD_KEY) || "[]");
  } catch {
    return [];
  }
}
function loadBest() {
  return Number(localStorage.getItem(BEST_KEY) || 0);
}
function saveScore(name, score) {
  const board = loadBoard();
  board.push({ name: (name || "AAA").toUpperCase().slice(0, 3), score, at: Date.now() });
  board.sort((a, b) => b.score - a.score);
  const top = board.slice(0, 5);
  try {
    localStorage.setItem(BOARD_KEY, JSON.stringify(top));
    if (score > loadBest()) localStorage.setItem(BEST_KEY, String(score));
  } catch {
    /* storage unavailable (private mode) — game still works */
  }
  return top;
}
function renderBoard() {
  const board = loadBoard();
  const best = loadBest();
  bestLine.textContent = `Best score: ${best}`;
  leaderboardEl.innerHTML = board.length
    ? board.map((e, i) => `<li>${i + 1}. <b>${e.name}</b> — ${e.score}</li>`).join("")
    : "<li>No scores yet — be the first!</li>";
}

// --- spawning ---
const rand = (a, b) => a + Math.random() * (b - a);
function pickType() {
  const r = Math.random();
  if (r < 0.45) return "star";
  if (r < 0.75) return "cloud";
  if (r < 0.83) return "gold";
  return "bolt";
}
function spawn(type = pickType(), x = rand(30, W - 30)) {
  const speed = Math.min(330, 150 + state.elapsed * 4.5);
  state.items.push({
    type,
    x,
    y: -30,
    vy: rand(speed * 0.85, speed * 1.25),
    vx: rand(-18, 18),
    r: type === "cloud" ? 26 : type === "bolt" ? 20 : 18,
    rot: rand(0, Math.PI * 2),
    vr: rand(-1.5, 1.5),
  });
}

// --- flow ---
function startGame() {
  Object.assign(state, {
    mode: "playing",
    score: 0,
    lives: 3,
    streak: 0,
    timeLeft: GAME_SECONDS,
    elapsed: 0,
    caught: 0,
    boltsHit: 0,
    bestCombo: 1,
    playerX: W / 2,
    targetX: W / 2,
    items: [],
    particles: [],
    spawnIn: 0.6,
    flash: 0,
    saved: false,
  });
  initialsInput.value = "";
  savedNote.classList.add("hidden");
  document.getElementById("save-row").classList.remove("hidden");
  screenStart.classList.add("hidden");
  screenOver.classList.add("hidden");
  hud.classList.remove("hidden");
  updateHud();
}

function endGame(reason) {
  state.mode = "over";
  state.idleIn = 30;
  hud.classList.add("hidden");
  finalScoreEl.textContent = state.score;
  finalTierEl.textContent = tierFor(state.score);
  finalStatsEl.textContent =
    `${reason === "lives" ? "Out of lives — " : ""}${state.caught} caught · best combo ×${state.bestCombo} · ${state.boltsHit} bolt${state.boltsHit === 1 ? "" : "s"} hit`;
  screenOver.classList.remove("hidden");
}

function backToStart() {
  state.mode = "start";
  state.items = [];
  state.particles = [];
  screenOver.classList.add("hidden");
  screenStart.classList.remove("hidden");
  renderBoard();
}

function updateHud() {
  hudScore.textContent = state.score;
  hudTime.textContent = Math.max(0, Math.ceil(state.timeLeft));
  hudLives.textContent = "●".repeat(Math.max(0, state.lives)) + "○".repeat(Math.max(0, 3 - state.lives));
  hudCombo.textContent = `×${comboMult()}`;
}

// --- input: mouse / touch / keyboard ---
function pointerToX(clientX) {
  const rect = canvas.getBoundingClientRect();
  return ((clientX - rect.left) / rect.width) * W;
}
canvas.addEventListener("pointermove", (e) => {
  state.targetX = pointerToX(e.clientX);
});
canvas.addEventListener("pointerdown", (e) => {
  state.targetX = pointerToX(e.clientX);
});
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") state.keys.left = true;
  if (e.key === "ArrowRight" || e.key === "d") state.keys.right = true;
  if (e.key === "Enter" && state.mode === "start") startGame();
  if (e.key === "Enter" && state.mode === "over") startGame();
});
window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") state.keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d") state.keys.right = false;
});
document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-again").addEventListener("click", startGame);
document.getElementById("btn-save").addEventListener("click", () => {
  if (state.saved) return;
  saveScore(initialsInput.value.trim() || "YOU", state.score);
  state.saved = true;
  document.getElementById("save-row").classList.add("hidden");
  savedNote.classList.remove("hidden");
});
// Any interaction on the game-over screen resets the idle countdown.
["pointerdown", "keydown"].forEach((evt) =>
  screenOver.addEventListener(evt, () => {
    state.idleIn = 30;
  }),
);

// --- particles ---
function burst(x, y, color, n = 10) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: rand(-160, 160),
      vy: rand(-190, -20),
      life: rand(0.35, 0.7),
      max: 0.7,
      color,
      r: rand(2, 5),
    });
  }
}

// --- update ---
function update(dt) {
  if (state.mode === "over") {
    state.idleIn -= dt;
    idleCountEl.textContent = Math.max(0, Math.ceil(state.idleIn));
    if (state.idleIn <= 0) backToStart();
    return;
  }
  if (state.mode !== "playing") return;

  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    updateHud();
    endGame("time");
    return;
  }

  // Player movement: keyboard overrides pointer target while held.
  const KEY_SPEED = 520;
  if (state.keys.left) state.targetX -= KEY_SPEED * dt;
  if (state.keys.right) state.targetX += KEY_SPEED * dt;
  state.targetX = Math.max(NET_HALF, Math.min(W - NET_HALF, state.targetX));
  // Smooth follow (fast enough to feel instant, soft enough to feel good).
  state.playerX += (state.targetX - state.playerX) * Math.min(1, dt * 18);

  // Spawning ramps up over the run.
  state.spawnIn -= dt;
  if (state.spawnIn <= 0) {
    spawn();
    const interval = Math.max(0.42, 0.9 - state.elapsed * 0.008);
    state.spawnIn = rand(interval * 0.75, interval * 1.25);
  }

  // Items fall; catch or miss.
  for (let i = state.items.length - 1; i >= 0; i--) {
    const it = state.items[i];
    it.y += it.vy * dt;
    it.x += it.vx * dt;
    it.rot += it.vr * dt;
    if (it.x < 15 || it.x > W - 15) it.vx *= -1;

    const inNet = Math.abs(it.x - state.playerX) < NET_HALF + 6 && it.y > NET_Y - 26 && it.y < NET_Y + 34;
    if (inNet) {
      if (it.type === "bolt") {
        state.lives -= 1;
        state.boltsHit += 1;
        state.streak = 0;
        state.flash = 0.35;
        state.shake = 0.4;
        burst(it.x, it.y, "#ff5e5e", 14);
        if (state.lives <= 0) {
          state.items.splice(i, 1);
          updateHud();
          endGame("lives");
          return;
        }
      } else {
        const base = it.type === "gold" ? 25 : it.type === "star" ? 10 : 5;
        state.streak += 1;
        state.bestCombo = Math.max(state.bestCombo, comboMult());
        state.score += base * comboMult();
        state.caught += 1;
        burst(it.x, it.y, it.type === "gold" ? "#ffd23e" : it.type === "star" ? "#5ee6ff" : "#ffffff", 10);
      }
      state.items.splice(i, 1);
      updateHud();
      continue;
    }
    if (it.y > H + 40) {
      // A good item that hits the ground breaks the combo.
      if (it.type !== "bolt") state.streak = 0;
      state.items.splice(i, 1);
      updateHud();
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  if (state.flash > 0) state.flash -= dt;
  if (state.shake > 0) state.shake -= dt;
  updateHud();
}

// --- draw ---
const bgStars = Array.from({ length: 70 }, () => ({
  x: rand(0, W), y: rand(0, H * 0.55), r: rand(0.6, 2.2), tw: rand(0, Math.PI * 2),
}));

function drawStar(x, y, r, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    ctx[i === 0 ? "moveTo" : "lineTo"](Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCloud(x, y, r) {
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x - r * 0.55, y + r * 0.12, r * 0.45, 0, Math.PI * 2);
  ctx.arc(x + r * 0.55, y + r * 0.12, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawBolt(x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot * 0.25);
  ctx.fillStyle = "#ffd23e";
  ctx.strokeStyle = "#ff9d00";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(r * 0.25, -r);
  ctx.lineTo(-r * 0.45, r * 0.15);
  ctx.lineTo(-r * 0.05, r * 0.15);
  ctx.lineTo(-r * 0.25, r);
  ctx.lineTo(r * 0.45, -r * 0.15);
  ctx.lineTo(r * 0.05, -r * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (state.shake > 0) ctx.translate(rand(-5, 5), rand(-5, 5));

  // Sky gradient + twinkling stars + moon.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#0b1035");
  grad.addColorStop(0.6, "#1b2a6b");
  grad.addColorStop(1, "#27418f");
  ctx.fillStyle = grad;
  ctx.fillRect(-10, -10, W + 20, H + 20);
  const t = performance.now() / 1000;
  for (const s of bgStars) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + s.tw));
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(700, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0b1035";
  ctx.beginPath();
  ctx.arc(688, 70, 30, 0, Math.PI * 2);
  ctx.fill();

  // Distant drifting clouds.
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  for (let i = 0; i < 3; i++) {
    const cx = ((t * 12 * (i + 1) + i * 260) % (W + 220)) - 110;
    drawCloud(cx, 110 + i * 46, 34);
  }

  // Items.
  for (const it of state.items) {
    if (it.type === "star") drawStar(it.x, it.y, it.r, it.rot, "#5ee6ff");
    else if (it.type === "gold") drawStar(it.x, it.y, it.r + 3, it.rot, "#ffd23e");
    else if (it.type === "cloud") drawCloud(it.x, it.y, it.r);
    else drawBolt(it.x, it.y, it.r, it.rot);
  }

  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Player net (only during play; on the start screen the net rests center).
  if (state.mode !== "over") {
    const px = state.playerX;
    ctx.strokeStyle = "#ffd23e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px - NET_HALF, NET_Y - 14);
    ctx.quadraticCurveTo(px, NET_Y + 34, px + NET_HALF, NET_Y - 14);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - NET_HALF + 8, NET_Y - 12);
    ctx.lineTo(px + NET_HALF - 8, NET_Y - 12);
    ctx.moveTo(px - NET_HALF + 18, NET_Y + 2);
    ctx.lineTo(px + NET_HALF - 18, NET_Y + 2);
    ctx.stroke();
    // Handle.
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(px, NET_Y + 26);
    ctx.lineTo(px, NET_Y + 62);
    ctx.stroke();
  }

  ctx.restore();

  // Red flash on bolt hit.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,40,40,${state.flash})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// --- main loop ---
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}
renderBoard();
requestAnimationFrame(loop);

// Debug hooks for automated (headless) verification only — no gameplay effect.
window.__skynine = {
  state,
  start: startGame,
  spawn,
  end: endGame,
  tierFor,
  GAME_SECONDS,
};
