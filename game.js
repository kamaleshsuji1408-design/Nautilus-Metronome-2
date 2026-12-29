// ============================================================
// ABYSSAL METRONOME - 2D Underwater Rhythm Game
// Built with HTML5 Canvas, CSS, and Vanilla JavaScript
// ============================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const hud = document.getElementById("hud");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const mainMenuCard = document.getElementById("mainMenuCard");
const instructionsCard = document.getElementById("instructionsCard");
const levelsCard = document.getElementById("levelsCard");
const instructionsBtn = document.getElementById("instructionsBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const levelsBtn = document.getElementById("levelsBtn");
const closeLevelsBtn = document.getElementById("closeLevelsBtn");
const soundBtn = document.getElementById("soundBtn");
const selectedLevelLabel = document.getElementById("selectedLevelLabel");
const levelBtns = document.querySelectorAll(".level-btn");

const scoreValueEl = document.getElementById("scoreValue");
const comboValueEl = document.getElementById("comboValue");
const livesValueEl = document.getElementById("livesValue");
const finalScoreEl = document.getElementById("finalScore");
const bestComboEl = document.getElementById("bestCombo");

// Game State
let gameState = "MENU"; // "MENU" | "PLAYING" | "GAMEOVER"
let width = 0;
let height = 0;
let centerX = 0;
let centerY = 0;

let score = 0;
let combo = 0;
let bestCombo = 0;
let lives = 3;

// Timing & Metronome
let lastTime = 0;
let selectedBpm = 96;
let bpm = selectedBpm;
let beatInterval = 60 / bpm; // seconds per beat
let beatTimer = 0;
let corePulse = 0; // 0 to 1 visual pulse
let soundEnabled = true;

// Entities
let rings = [];
let particles = [];
let bubbles = [];
let kelps = [];
let feedbackTexts = [];

// Target zone radius around the central Nautilus core
const CORE_RADIUS = 38;
const TARGET_RADIUS = 72;
const HIT_WINDOW = 22; // Forgiving window for beginners

// Optional Web Audio API synth for soft underwater metronome ticks
let audioCtx = null;

function playTone(freq, duration, type = "sine", volume = 0.08) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors if browser blocks autoplay
  }
}

// Resize canvas to fill the browser window
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  centerX = width / 2;
  centerY = height / 2;
  initBackground();
}

window.addEventListener("resize", resize);

// ============================================================
// UNDERWATER BACKGROUND (Bubbles & Swaying Kelp)
// ============================================================
function initBackground() {
  bubbles = [];
  const bubbleCount = Math.floor((width * height) / 22000);
  for (let i = 0; i < bubbleCount; i++) {
    bubbles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 4.5,
      speed: 18 + Math.random() * 35,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.35
    });
  }

  kelps = [];
  const kelpCount = Math.max(8, Math.floor(width / 110));
  for (let i = 0; i < kelpCount; i++) {
    kelps.push({
      x: (i + 0.5) * (width / kelpCount) + (Math.random() - 0.5) * 40,
      height: 110 + Math.random() * 140,
      segments: 7,
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 0.8
    });
  }
}

function updateBackground(dt) {
  for (const b of bubbles) {
    b.y -= b.speed * dt;
    b.wobble += dt * 2;
    b.x += Math.sin(b.wobble) * 10 * dt;
    if (b.y < -10) {
      b.y = height + 10;
      b.x = Math.random() * width;
    }
  }
}

function drawBackground(timeSec) {
  // Deep-sea gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#052642");
  grad.addColorStop(0.55, "#031528");
  grad.addColorStop(1, "#010812");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle surface light rays
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const rayX = width * (0.18 + i * 0.22) + Math.sin(timeSec * 0.4 + i) * 30;
    const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 80, height * 0.75);
    rayGrad.addColorStop(0, "rgba(72, 219, 251, 0.08)");
    rayGrad.addColorStop(1, "rgba(72, 219, 251, 0)");
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rayX - 40, 0);
    ctx.lineTo(rayX + 60, 0);
    ctx.lineTo(rayX + 180, height * 0.85);
    ctx.lineTo(rayX - 10, height * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Swaying kelp silhouettes at the bottom
  for (const k of kelps) {
    ctx.save();
    ctx.strokeStyle = "rgba(6, 52, 68, 0.75)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(k.x, height);
    const segH = k.height / k.segments;
    for (let s = 1; s <= k.segments; s++) {
      const sway = Math.sin(timeSec * k.speed + k.phase + s * 0.5) * (s * 4.5);
      ctx.lineTo(k.x + sway, height - s * segH);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Rising bubbles
  for (const b of bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(127, 219, 255, ${b.alpha})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha * 0.8})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// ============================================================
// GAMEPLAY LOGIC
// ============================================================
function startGame() {
  score = 0;
  combo = 0;
  bestCombo = 0;
  lives = 3;
  bpm = selectedBpm;
  beatInterval = 60 / bpm;
  beatTimer = 0;
  rings = [];
  particles = [];
  feedbackTexts = [];

  updateHUD();
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  hud.classList.remove("hidden");

  gameState = "PLAYING";
  spawnRing();
  playTone(440, 0.12, "sine", 0.06);
}

function endGame() {
  gameState = "GAMEOVER";
  hud.classList.add("hidden");
  finalScoreEl.textContent = score;
  bestComboEl.textContent = `${bestCombo}x`;
  gameOverScreen.classList.remove("hidden");
  playTone(180, 0.35, "triangle", 0.09);
}

function updateHUD() {
  scoreValueEl.textContent = score;
  comboValueEl.textContent = `${combo}x`;
  livesValueEl.textContent = "♥".repeat(Math.max(0, lives)) || "—";
}

function spawnRing() {
  const startRadius = Math.max(width, height) * 0.42;
  rings.push({
    radius: startRadius,
    speed: (startRadius - TARGET_RADIUS) / (beatInterval * 2), // arrives in 2 beats
    hit: false,
    color: Math.random() > 0.3 ? "#48dbfb" : "#00d2d3"
  });
}

function spawnParticles(x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 180;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.6 + Math.random() * 0.3,
      maxLife: 0.9,
      color,
      size: 2 + Math.random() * 3.5
    });
  }
}

function addFeedback(text, color) {
  feedbackTexts.push({
    text,
    color,
    x: centerX,
    y: centerY - TARGET_RADIUS - 26,
    life: 0.75
  });
}

function handleBeatInput() {
  if (gameState !== "PLAYING") return;

  // Find the closest un-hit ring to the target radius
  let bestRing = null;
  let bestDiff = Infinity;

  for (const ring of rings) {
    if (ring.hit) continue;
    const diff = Math.abs(ring.radius - TARGET_RADIUS);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestRing = ring;
    }
  }

  if (bestRing && bestDiff <= HIT_WINDOW) {
    bestRing.hit = true;
    const isPerfect = bestDiff <= 10;
    combo += 1;
    if (combo > bestCombo) bestCombo = combo;

    const points = (isPerfect ? 100 : 50) + combo * 10;
    score += points;
    corePulse = 1;

    addFeedback(isPerfect ? "PERFECT!" : "GOOD!", isPerfect ? "#48dbfb" : "#1dd1a1");
    spawnParticles(centerX, centerY, isPerfect ? "#48dbfb" : "#1dd1a1", 22);
    playTone(isPerfect ? 660 : 520, 0.14, "sine", 0.09);

    // Gently increase tempo every 5 combo
    if (combo % 5 === 0 && bpm < 136) {
      bpm += 4;
      beatInterval = 60 / bpm;
    }
  } else {
    // Missed timing
    combo = 0;
    lives -= 1;
    addFeedback("MISS", "#ff6b81");
    playTone(150, 0.18, "sawtooth", 0.05);
    if (lives <= 0) {
      updateHUD();
      endGame();
      return;
    }
  }

  updateHUD();
}

function updateGame(dt) {
  // Metronome beat timer
  beatTimer += dt;
  if (beatTimer >= beatInterval) {
    beatTimer -= beatInterval;
    corePulse = 0.6;
    spawnRing();
    playTone(280, 0.05, "sine", 0.03);
  }

  corePulse = Math.max(0, corePulse - dt * 2.5);

  // Update incoming rings
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.radius -= r.speed * dt;

    if (r.hit) {
      rings.splice(i, 1);
      continue;
    }

    // Ring passed the target zone without being hit
    if (r.radius < TARGET_RADIUS - HIT_WINDOW) {
      rings.splice(i, 1);
      combo = 0;
      lives -= 1;
      addFeedback("MISS", "#ff6b81");
      playTone(150, 0.18, "sawtooth", 0.05);
      updateHUD();

      if (lives <= 0) {
        endGame();
        return;
      }
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  // Update floating feedback text
  for (let i = feedbackTexts.length - 1; i >= 0; i--) {
    const f = feedbackTexts[i];
    f.y -= 32 * dt;
    f.life -= dt;
    if (f.life <= 0) {
      feedbackTexts.splice(i, 1);
    }
  }
}

function drawGame() {
  // Target zone ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, TARGET_RADIUS, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(127, 219, 255, 0.35)";
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 8]);
  ctx.stroke();
  ctx.restore();

  // Incoming pulse rings
  for (const r of rings) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, r.radius, 0, Math.PI * 2);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 4;
    ctx.shadowColor = r.color;
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.restore();
  }

  // Central Nautilus Metronome Core
  const pulseRadius = CORE_RADIUS + corePulse * 10;
  ctx.save();
  const coreGrad = ctx.createRadialGradient(
    centerX,
    centerY,
    4,
    centerX,
    centerY,
    pulseRadius
  );
  coreGrad.addColorStop(0, "#ffffff");
  coreGrad.addColorStop(0.5, "#48dbfb");
  coreGrad.addColorStop(1, "rgba(0, 168, 204, 0.15)");

  ctx.beginPath();
  ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  ctx.shadowColor = "#48dbfb";
  ctx.shadowBlur = 24;
  ctx.fill();
  ctx.restore();

  // Particles
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Feedback text
  for (const f of feedbackTexts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 1.5);
    ctx.font = "800 1.25rem 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = f.color;
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 6;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

// ============================================================
// MAIN LOOP & INPUT LISTENERS
// ============================================================
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;

  updateBackground(dt);
  drawBackground(timestamp / 1000);

  if (gameState === "PLAYING") {
    updateGame(dt);
    drawGame();
  }

  requestAnimationFrame(loop);
}

// Start & Restart Buttons
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

// Menu Navigation & Sound Toggle
instructionsBtn.addEventListener("click", () => {
  mainMenuCard.classList.add("hidden");
  instructionsCard.classList.remove("hidden");
});

closeInstructionsBtn.addEventListener("click", () => {
  instructionsCard.classList.add("hidden");
  mainMenuCard.classList.remove("hidden");
});

levelsBtn.addEventListener("click", () => {
  mainMenuCard.classList.add("hidden");
  levelsCard.classList.remove("hidden");
});

closeLevelsBtn.addEventListener("click", () => {
  levelsCard.classList.add("hidden");
  mainMenuCard.classList.remove("hidden");
});

levelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    levelBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedBpm = Number(btn.dataset.bpm);
    const levelName = btn.dataset.name;
    selectedLevelLabel.innerHTML = `Current Depth: <strong>${levelName} (${selectedBpm} BPM)</strong>`;
    playTone(520, 0.08, "sine", 0.05);
  });
});

soundBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? "🔊 Sound: ON" : "🔇 Sound: OFF";
  if (soundEnabled) {
    playTone(600, 0.08, "sine", 0.05);
  }
});

// Keyboard & Pointer Input
window.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "Enter") {
    if (gameState === "PLAYING") {
      e.preventDefault();
      handleBeatInput();
    }
  }
});

canvas.addEventListener("pointerdown", () => {
  if (gameState === "PLAYING") {
    handleBeatInput();
  }
});

// Initialize
resize();
requestAnimationFrame(loop);
