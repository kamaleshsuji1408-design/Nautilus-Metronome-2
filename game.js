// ============================================================
// ABYSSAL METRONOME - 2D Underwater Rhythm Game
// Built with HTML5 Canvas, CSS, and Vanilla JavaScript
// ============================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const levelCompleteScreen = document.getElementById("levelCompleteScreen");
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
const energyValueEl = document.getElementById("energyValue");
const timeValueEl = document.getElementById("timeValue");
const objectiveValueEl = document.getElementById("objectiveValue");
const levelValueEl = document.getElementById("levelValue");
const energyBarFillEl = document.getElementById("energyBarFill");
const pauseScreen = document.getElementById("pauseScreen");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const menuFromPauseBtn = document.getElementById("menuFromPauseBtn");
const finalScoreEl = document.getElementById("finalScore");
const bestComboEl = document.getElementById("bestCombo");
const completeScoreEl = document.getElementById("completeScore");
const completeTimeEl = document.getElementById("completeTime");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const menuFromCompleteBtn = document.getElementById("menuFromCompleteBtn");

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
let energy = 100;
let timeLeft = 60;
let objectiveProgress = 0;
let objectiveGoal = 5;
let currentLevel = 1;
let maxUnlockedLevel = 1;

// Timing & Metronome
let lastTime = 0;
let selectedBpm = 96;
let bpm = selectedBpm;
let beatInterval = 60 / bpm; // seconds per beat
let beatTimer = 0;
let corePulse = 0; // 0 to 1 visual pulse
let soundEnabled = true;

// Metronome Pendulum with Movable Weight
const pendulum = {
  length: 155,
  angle: 0,
  maxAngle: 0.48,
  weightPos: 1, // 0 (top/fast) to 3 (bottom/slow)
  positions: [
    { label: "Fast", bpm: 120, ratio: 0.28 },
    { label: "Normal", bpm: 96, ratio: 0.48 },
    { label: "Steady", bpm: 84, ratio: 0.68 },
    { label: "Slow", bpm: 72, ratio: 0.88 }
  ],
  isDragging: false
};

// Entities
let rings = [];
let particles = [];
let bubbles = [];
let kelps = [];
let vents = [];
let platforms = [];
let rocks = [];
let spores = [];
let obstacles = [];
let feedbackTexts = [];

// Playable 2D Underwater Character (Deep-Sea Diver)
const player = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  radius: 20,
  facing: 1, // 1 = right, -1 = left
  swimCycle: 0,
  onGround: false,
  invulnTimer: 0
};
const keys = {};

// Target zone radius around the central Nautilus core
const CORE_RADIUS = 38;
const TARGET_RADIUS = 72;
const HIT_WINDOW = 22; // Forgiving window for beginners

// Optional Web Audio API synth for soft underwater metronome ticks & ambient music
let audioCtx = null;
let ambientOsc1 = null;
let ambientOsc2 = null;
let ambientGain = null;

function startAmbientMusic() {
  if (!soundEnabled || ambientOsc1) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    ambientGain = audioCtx.createGain();
    ambientGain.gain.setValueAtTime(0.025, audioCtx.currentTime);
    ambientGain.connect(audioCtx.destination);

    ambientOsc1 = audioCtx.createOscillator();
    ambientOsc1.type = "sine";
    ambientOsc1.frequency.setValueAtTime(110, audioCtx.currentTime); // Deep A2 pad
    ambientOsc1.connect(ambientGain);
    ambientOsc1.start();

    ambientOsc2 = audioCtx.createOscillator();
    ambientOsc2.type = "triangle";
    ambientOsc2.frequency.setValueAtTime(164.81, audioCtx.currentTime); // Soft E3 fifth
    ambientOsc2.connect(ambientGain);
    ambientOsc2.start();
  } catch {
    // Ignore audio errors
  }
}

function stopAmbientMusic() {
  try {
    if (ambientOsc1) {
      ambientOsc1.stop();
      ambientOsc1.disconnect();
      ambientOsc1 = null;
    }
    if (ambientOsc2) {
      ambientOsc2.stop();
      ambientOsc2.disconnect();
      ambientOsc2 = null;
    }
    if (ambientGain) {
      ambientGain.disconnect();
      ambientGain = null;
    }
  } catch {
    // Ignore audio errors
  }
}

function playButtonSound() {
  playTone(620, 0.06, "sine", 0.05);
}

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
// UNDERWATER TRENCH ENVIRONMENT (Vents, Platforms, Rocks, Bubbles, Glow)
// ============================================================
function initBackground() {
  bubbles = [];
  const bubbleCount = Math.floor((width * height) / 20000);
  for (let i = 0; i < bubbleCount; i++) {
    bubbles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 4.5,
      speed: 18 + Math.random() * 38,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.15 + Math.random() * 0.35
    });
  }

  // Hydrothermal ocean vents along the trench floor
  vents = [];
  const ventPositions = [0.16, 0.38, 0.64, 0.85];
  for (const pos of ventPositions) {
    vents.push({
      x: width * pos + (Math.random() - 0.5) * 30,
      w: 28 + Math.random() * 18,
      h: 42 + Math.random() * 28,
      phase: Math.random() * Math.PI * 2,
      bubbleTimer: 0
    });
  }

  // Moving underwater rock platforms with varied speeds & timing patterns
  const speedMult = currentLevel >= 2 ? 1.45 : 1;
  platforms = [
    { baseX: width * 0.1, baseY: height * 0.64, x: 0, y: 0, prevX: 0, prevY: 0, w: 130, h: 22, dx: 55 * speedMult, dy: 0, speed: 1.4 * speedMult, phase: 0 },
    { baseX: width * 0.78, baseY: height * 0.58, x: 0, y: 0, prevX: 0, prevY: 0, w: 140, h: 22, dx: -65 * speedMult, dy: 0, speed: 1.9 * speedMult, phase: Math.PI * 0.5 },
    { baseX: width * 0.16, baseY: height * 0.36, x: 0, y: 0, prevX: 0, prevY: 0, w: 105, h: 18, dx: 0, dy: 38 * speedMult, speed: 1.2 * speedMult, phase: Math.PI },
    { baseX: width * 0.74, baseY: height * 0.32, x: 0, y: 0, prevX: 0, prevY: 0, w: 110, h: 18, dx: 40 * speedMult, dy: 24 * speedMult, speed: 2.2 * speedMult, phase: Math.PI * 1.3 }
  ];
  for (const p of platforms) {
    p.x = p.baseX;
    p.y = p.baseY;
    p.prevX = p.x;
    p.prevY = p.y;
  }

  // Additional obstacles for Level 2+ (glowing sea urchins / mines)
  obstacles = [];
  if (currentLevel >= 2) {
    obstacles = [
      { baseX: width * 0.32, baseY: height * 0.48, x: 0, y: 0, r: 16, dx: 0, dy: 32, speed: 1.8, phase: 0 },
      { baseX: width * 0.68, baseY: height * 0.46, x: 0, y: 0, r: 16, dx: 0, dy: -36, speed: 2.1, phase: Math.PI * 0.7 },
      { baseX: width * 0.5, baseY: height * 0.78, x: 0, y: 0, r: 18, dx: 0, dy: 18, speed: 1.5, phase: Math.PI }
    ];
  }
  if (currentLevel >= 3) {
    obstacles.push(
      { baseX: width * 0.25, baseY: height * 0.28, x: 0, y: 0, r: 17, dx: 55, dy: 20, speed: 2.3, phase: 0.4 },
      { baseX: width * 0.75, baseY: height * 0.72, x: 0, y: 0, r: 17, dx: -60, dy: -22, speed: 2.5, phase: 1.8 }
    );
  }

  // Seafloor rocks
  rocks = [];
  const rockCount = Math.max(10, Math.floor(width / 120));
  for (let i = 0; i < rockCount; i++) {
    rocks.push({
      x: (i + 0.5) * (width / rockCount) + (Math.random() - 0.5) * 40,
      r: 18 + Math.random() * 28
    });
  }

  // Glowing bioluminescent spores
  spores = [];
  const sporeCount = Math.max(18, Math.floor(width / 65));
  for (let i = 0; i < sporeCount; i++) {
    spores.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 12,
      vy: -6 - Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() > 0.4 ? "#48dbfb" : "#1dd1a1"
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
  const t = performance.now() * 0.001;
  const surge = currentLevel >= 3 ? 1 + 0.25 * Math.sin(t * 0.9) : 1;
  for (const p of platforms) {
    p.prevX = p.x;
    p.prevY = p.y;
    const wave = Math.sin(t * p.speed * surge + p.phase);
    p.x = p.baseX + wave * p.dx;
    p.y = p.baseY + wave * p.dy;
  }

  for (const o of obstacles) {
    o.x = o.baseX + Math.sin(t * o.speed + o.phase) * (o.dx || 0);
    o.y = o.baseY + Math.sin(t * o.speed + o.phase) * o.dy;
  }

  for (const b of bubbles) {
    b.y -= b.speed * dt;
    b.wobble += dt * 2;
    b.x += Math.sin(b.wobble) * 10 * dt;
    if (b.y < -10) {
      b.y = height + 10;
      b.x = Math.random() * width;
    }
  }

  // Emit bubbles from hydrothermal vents
  for (const v of vents) {
    v.bubbleTimer += dt;
    if (v.bubbleTimer > 0.35) {
      v.bubbleTimer = 0;
      if (bubbles.length < 120) {
        bubbles.push({
          x: v.x + (Math.random() - 0.5) * 10,
          y: height - v.h,
          r: 2 + Math.random() * 3.5,
          speed: 36 + Math.random() * 30,
          wobble: Math.random() * Math.PI * 2,
          alpha: 0.45
        });
      }
    }
  }

  // Drift bioluminescent spores
  for (const s of spores) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.phase += dt * 2.5;
    if (s.y < -10) {
      s.y = height + 10;
      s.x = Math.random() * width;
    }
    if (s.x < -10) s.x = width + 10;
    if (s.x > width + 10) s.x = -10;
  }
}

function drawBackground(timeSec) {
  // Deep-sea trench gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#052642");
  grad.addColorStop(0.55, "#031528");
  grad.addColorStop(1, "#010710");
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

  // Trench side cliffs
  ctx.fillStyle = "#020d1a";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.22);
  ctx.lineTo(width * 0.09, height * 0.45);
  ctx.lineTo(width * 0.06, height * 0.72);
  ctx.lineTo(width * 0.14, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(width, height * 0.2);
  ctx.lineTo(width * 0.91, height * 0.48);
  ctx.lineTo(width * 0.94, height * 0.75);
  ctx.lineTo(width * 0.86, height);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Underwater rock platforms with glowing cyan rim
  for (const p of platforms) {
    ctx.save();
    ctx.fillStyle = "#071d33";
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.w, p.h, 8);
    ctx.fill();

    ctx.strokeStyle = "rgba(72, 219, 251, 0.55)";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#48dbfb";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(p.x + 6, p.y + 1);
    ctx.lineTo(p.x + p.w - 6, p.y + 1);
    ctx.stroke();
    ctx.restore();
  }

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

  // Hydrothermal ocean vents with glowing fissures
  for (const v of vents) {
    const glow = 0.55 + Math.sin(timeSec * 2.5 + v.phase) * 0.25;
    ctx.save();
    ctx.fillStyle = "#071626";
    ctx.beginPath();
    ctx.moveTo(v.x - v.w / 2, height);
    ctx.lineTo(v.x - v.w * 0.25, height - v.h);
    ctx.lineTo(v.x + v.w * 0.25, height - v.h);
    ctx.lineTo(v.x + v.w / 2, height);
    ctx.closePath();
    ctx.fill();

    // Glowing vent opening
    const ventGrad = ctx.createRadialGradient(
      v.x,
      height - v.h,
      2,
      v.x,
      height - v.h,
      28
    );
    ventGrad.addColorStop(0, `rgba(0, 210, 211, ${glow})`);
    ventGrad.addColorStop(1, "rgba(0, 210, 211, 0)");
    ctx.fillStyle = ventGrad;
    ctx.beginPath();
    ctx.arc(v.x, height - v.h, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Seafloor rocks
  for (const r of rocks) {
    ctx.fillStyle = "#041221";
    ctx.beginPath();
    ctx.arc(r.x, height, r.r, Math.PI, 0);
    ctx.fill();
  }

  // Glowing bioluminescent spores
  for (const s of spores) {
    const alpha = 0.35 + Math.sin(s.phase) * 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0.1, alpha);
    ctx.fillStyle = s.color;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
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
  lives = currentLevel >= 3 ? 4 : 3;
  energy = 100;
  timeLeft = 60;
  objectiveProgress = 0;
  objectiveGoal = currentLevel >= 3 ? 12 : currentLevel >= 2 ? 8 : 5;
  pendulum.maxAngle = currentLevel >= 3 ? 0.65 : currentLevel >= 2 ? 0.58 : 0.48;
  bpm = selectedBpm;
  initBackground();
  beatInterval = 60 / bpm;
  beatTimer = 0;
  rings = [];
  particles = [];
  feedbackTexts = [];

  // Place player on the left side of the trench
  player.x = width * 0.22;
  player.y = height * 0.5;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;

  updateHUD();
  startScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  levelCompleteScreen.classList.add("hidden");
  hud.classList.remove("hidden");

  gameState = "PLAYING";
  spawnRing();
  startAmbientMusic();
  playTone(440, 0.12, "sine", 0.06);
}

function updateLevelButtons() {
  levelBtns.forEach((btn) => {
    const lvl = Number(btn.dataset.level);
    const metaEl = btn.querySelector(".level-meta");
    if (lvl <= maxUnlockedLevel) {
      btn.classList.remove("locked");
      btn.disabled = false;
      const labels = { 1: "Easy • 84 BPM", 2: "Normal • 96 BPM", 3: "Hard • 100 BPM" };
      metaEl.textContent = labels[lvl] || "";
    } else {
      btn.classList.add("locked");
      btn.disabled = true;
      metaEl.textContent = `🔒 Complete Level ${lvl - 1}`;
    }
  });
}

function completeLevel() {
  gameState = "LEVEL_COMPLETE";
  const timeBonus = Math.ceil(timeLeft) * 15;
  const energyBonus = Math.ceil(energy) * 5;
  const livesBonus = lives * 100;
  score += timeBonus + energyBonus + livesBonus;

  if (currentLevel < 3) {
    maxUnlockedLevel = Math.max(maxUnlockedLevel, currentLevel + 1);
    updateLevelButtons();
  }
  hud.classList.add("hidden");
  completeScoreEl.textContent = `${score} (+${timeBonus + energyBonus + livesBonus} bonus)`;
  completeTimeEl.textContent = `${Math.ceil(timeLeft)}s`;
  levelCompleteScreen.classList.remove("hidden");
  playTone(523, 0.12, "sine", 0.08);
  setTimeout(() => playTone(659, 0.14, "sine", 0.08), 110);
  setTimeout(() => playTone(784, 0.18, "sine", 0.09), 220);
  setTimeout(() => playTone(1046, 0.28, "sine", 0.09), 340);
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
  levelValueEl.textContent = currentLevel;
  scoreValueEl.textContent = score;
  comboValueEl.textContent = `${combo}x`;
  livesValueEl.textContent = "♥".repeat(Math.max(0, lives)) || "—";
  energyValueEl.textContent = `${Math.ceil(energy)}%`;
  energyBarFillEl.style.width = `${Math.max(0, Math.min(100, energy))}%`;
  timeValueEl.textContent = `${Math.ceil(timeLeft)}s`;
  timeValueEl.style.color = timeLeft <= 10 ? "#ff6b81" : "#ffffff";
  objectiveValueEl.textContent = `${objectiveProgress}/${objectiveGoal}`;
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
    energy = Math.min(100, energy + 8);
    timeLeft += isPerfect ? 2 : 1;
    objectiveProgress += 1;
    if (objectiveProgress >= objectiveGoal) {
      updateHUD();
      completeLevel();
      return;
    }
    corePulse = 1;

    addFeedback(isPerfect ? "PERFECT!" : "GOOD!", isPerfect ? "#48dbfb" : "#1dd1a1");
    spawnParticles(centerX, centerY, isPerfect ? "#48dbfb" : "#1dd1a1", 22);
    playTone(isPerfect ? 660 : 520, 0.14, "sine", 0.09);

    // Gently increase tempo and award combo bonus time every 5 combo
    if (combo % 5 === 0) {
      timeLeft += 5;
      addFeedback("COMBO BONUS! +5s", "#ffd32a");
      if (bpm < 136) {
        bpm += 4;
        beatInterval = 60 / bpm;
      }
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

function resolveCircleRect(cx, cy, r, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r || distSq === 0) return null;
  const dist = Math.sqrt(distSq);
  const overlap = r - dist;
  return { nx: dx / dist, ny: dy / dist, overlap };
}

function resolveCircleCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  const minDist = r1 + r2;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist || distSq === 0) return null;
  const dist = Math.sqrt(distSq);
  return { nx: dx / dist, ny: dy / dist, overlap: minDist - dist };
}

function updatePlayer(dt) {
  const moveAccel = 1400;
  const dragX = 6.5;
  const gravity = 460; // gentle underwater gravity
  const jumpForce = -340;

  let ax = 0;
  if (keys["ArrowLeft"] || keys["KeyA"]) ax -= 1;
  if (keys["ArrowRight"] || keys["KeyD"]) ax += 1;

  player.vx += ax * moveAccel * dt;
  player.vx -= player.vx * dragX * dt;
  player.x += player.vx * dt;

  // Apply gentle underwater gravity
  player.vy += gravity * dt;
  player.y += player.vy * dt;

  player.onGround = false;

  // Accurate circle-vs-AABB collision with moving platforms
  for (const p of platforms) {
    const hit = resolveCircleRect(player.x, player.y, player.radius, p.x, p.y, p.w, p.h);
    if (hit) {
      player.x += hit.nx * hit.overlap;
      player.y += hit.ny * hit.overlap;
      if (hit.ny < -0.5 && player.vy >= 0) {
        player.vy = 0;
        player.onGround = true;
        player.x += p.x - p.prevX;
        player.y += p.y - p.prevY;
      } else if (hit.ny > 0.5 && player.vy < 0) {
        player.vy = 0;
      } else if (Math.abs(hit.nx) > 0.5) {
        player.vx = 0;
      }
    }
  }

  // Circle-vs-circle collision with seafloor rocks
  for (const rock of rocks) {
    const hit = resolveCircleCircle(player.x, player.y, player.radius, rock.x, height, rock.r);
    if (hit) {
      player.x += hit.nx * hit.overlap;
      player.y += hit.ny * hit.overlap;
      if (hit.ny < -0.5 && player.vy > 0) {
        player.vy = 0;
        player.onGround = true;
      }
    }
  }

  // Circle-vs-circle collision with central Nautilus Core
  const coreHit = resolveCircleCircle(player.x, player.y, player.radius, centerX, centerY, CORE_RADIUS);
  if (coreHit) {
    player.x += coreHit.nx * coreHit.overlap;
    player.y += coreHit.ny * coreHit.overlap;
    player.vx += coreHit.nx * 60;
    player.vy += coreHit.ny * 60;
  }

  // Circle-vs-circle collision with Level 2+ obstacles (with fair invulnerability frames)
  if (player.invulnTimer > 0) {
    player.invulnTimer -= dt;
  } else {
    for (const o of obstacles) {
      const hit = resolveCircleCircle(player.x, player.y, player.radius, o.x, o.y, o.r);
      if (hit) {
        player.x += hit.nx * hit.overlap;
        player.y += hit.ny * hit.overlap;
        player.vx = hit.nx * 220;
        player.vy = hit.ny * 220;
        player.invulnTimer = 1.2;
        energy = Math.max(0, energy - 15);
        addFeedback("SPIKE! -15%", "#ff6b81");
        playTone(140, 0.14, "sawtooth", 0.06);
        updateHUD();
        break;
      }
    }
  }

  // Collect glowing bioluminescent spores on contact
  for (const s of spores) {
    if (Math.hypot(player.x - s.x, player.y - s.y) < player.radius + s.r + 4) {
      score += 10;
      energy = Math.min(100, energy + 12);
      updateHUD();
      spawnParticles(s.x, s.y, s.color, 8);
      playTone(740, 0.05, "sine", 0.03);
      s.y = height + 10;
      s.x = Math.random() * width;
    }
  }

  // Land on seafloor
  const floorY = height - 24;
  if (player.y + player.radius >= floorY) {
    player.y = floorY - player.radius;
    player.vy = 0;
    player.onGround = true;
  }

  // Keep player inside horizontal & top bounds
  const pad = 28;
  player.x = Math.max(pad, Math.min(width - pad, player.x));
  if (player.y < pad) {
    player.y = pad;
    player.vy = Math.max(0, player.vy);
  }

  if (Math.abs(player.vx) > 8) {
    player.facing = player.vx > 0 ? 1 : -1;
  }

  const speed = Math.hypot(player.vx, player.vy);
  player.swimCycle += dt * (3 + speed * 0.035);
}

function jumpPlayer() {
  if (gameState !== "PLAYING" || energy < 4) return;
  energy = Math.max(0, energy - 4);
  // Allow jumping from ground or swimming upward anytime underwater
  player.vy = -340;
  player.onGround = false;
  spawnParticles(player.x, player.y + 14, "#7fdbff", 6);
  playTone(360, 0.07, "sine", 0.04);
}

function interactWithObjects() {
  if (gameState !== "PLAYING") return;

  // Check nearby hydrothermal vents
  for (const v of vents) {
    const dist = Math.hypot(player.x - v.x, player.y - (height - v.h));
    if (dist < 85) {
      player.vy = -420; // Vent geyser boost!
      score += 25;
      timeLeft += 2;
      updateHUD();
      spawnParticles(v.x, height - v.h, "#00d2d3", 16);
      feedbackTexts.push({
        text: "VENT BOOST! +25 (+2s)",
        color: "#00d2d3",
        x: player.x,
        y: player.y - 30,
        life: 0.75
      });
      playTone(580, 0.12, "triangle", 0.06);
      return;
    }
  }

  // Check nearby Nautilus Core
  const coreDist = Math.hypot(player.x - centerX, player.y - centerY);
  if (coreDist < TARGET_RADIUS + 40) {
    handleBeatInput();
  }
}

function drawPlayer(timeSec) {
  const bob = Math.sin(timeSec * 3) * 4;
  const tilt = Math.max(-0.25, Math.min(0.25, player.vy * 0.0012)) * player.facing;
  const kick = Math.sin(player.swimCycle) * 7;

  ctx.save();
  if (player.invulnTimer > 0 && Math.floor(timeSec * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  ctx.translate(player.x, player.y + bob);
  ctx.scale(player.facing, 1);
  ctx.rotate(tilt);

  // Soft bioluminescent aura
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  aura.addColorStop(0, "rgba(72, 219, 251, 0.28)");
  aura.addColorStop(1, "rgba(72, 219, 251, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  // Animated flippers
  ctx.fillStyle = "#00a8cc";
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-28, 10 + kick);
  ctx.lineTo(-24, 2 + kick);
  ctx.closePath();
  ctx.fill();

  // Diver suit body
  ctx.fillStyle = "#0b2d48";
  ctx.strokeStyle = "#48dbfb";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-14, -10, 26, 20, 10);
  ctx.fill();
  ctx.stroke();

  // Helmet & glowing visor
  ctx.fillStyle = "#103e60";
  ctx.beginPath();
  ctx.arc(8, -2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#7fdbff";
  ctx.shadowColor = "#48dbfb";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(12, -2, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function updateGame(dt) {
  // Drain energy and countdown timer
  energy = Math.max(0, energy - 2.5 * dt);
  timeLeft = Math.max(0, timeLeft - dt);
  if (energy <= 0 || timeLeft <= 0) {
    updateHUD();
    endGame();
    return;
  }
  updateHUD();

  updatePlayer(dt);
  // Update pendulum swing synced to beatInterval
  const swingSpeed = Math.PI / beatInterval;
  pendulum.angle = Math.sin(performance.now() * 0.001 * swingSpeed) * pendulum.maxAngle;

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

function setPendulumPosition(pos) {
  const clamped = Math.max(0, Math.min(pendulum.positions.length - 1, pos));
  if (clamped === pendulum.weightPos) return;
  pendulum.weightPos = clamped;
  bpm = pendulum.positions[clamped].bpm;
  beatInterval = 60 / bpm;
  playTone(440 + (3 - clamped) * 70, 0.08, "triangle", 0.06);
}

function drawPendulum() {
  const pivotX = centerX;
  const pivotY = centerY - 12;
  const tipX = pivotX + Math.sin(pendulum.angle) * pendulum.length;
  const tipY = pivotY - Math.cos(pendulum.angle) * pendulum.length;

  ctx.save();
  // Pendulum rod
  ctx.strokeStyle = "rgba(127, 219, 255, 0.65)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // Notch positions along the rod
  for (let i = 0; i < pendulum.positions.length; i++) {
    const r = pendulum.positions[i].ratio * pendulum.length;
    const nx = pivotX + Math.sin(pendulum.angle) * r;
    const ny = pivotY - Math.cos(pendulum.angle) * r;
    ctx.fillStyle = i === pendulum.weightPos ? "#48dbfb" : "rgba(127, 219, 255, 0.35)";
    ctx.beginPath();
    ctx.arc(nx, ny, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Movable sliding weight
  const activeRatio = pendulum.positions[pendulum.weightPos].ratio;
  const wx = pivotX + Math.sin(pendulum.angle) * (activeRatio * pendulum.length);
  const wy = pivotY - Math.cos(pendulum.angle) * (activeRatio * pendulum.length);

  ctx.translate(wx, wy);
  ctx.rotate(pendulum.angle);
  ctx.fillStyle = "#0b2d48";
  ctx.strokeStyle = "#48dbfb";
  ctx.lineWidth = 2.5;
  ctx.shadowColor = "#48dbfb";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(-14, -9, 28, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGame() {
  drawPendulum();

  // Draw Level 2+ spiked urchin obstacles
  for (const o of obstacles) {
    ctx.save();
    ctx.fillStyle = "#2d0b1a";
    ctx.strokeStyle = "#ff6b81";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#ff6b81";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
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
    drawPlayer(timestamp / 1000);
  }

  requestAnimationFrame(loop);
}

// Start & Restart Buttons
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

nextLevelBtn.addEventListener("click", () => {
  currentLevel += 1;
  const bpms = [84, 96, 100, 128];
  const currentIdx = bpms.indexOf(selectedBpm);
  selectedBpm = bpms[Math.min(bpms.length - 1, currentIdx + 1)];
  startGame();
});

menuFromCompleteBtn.addEventListener("click", () => {
  levelCompleteScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  gameState = "MENU";
});

// Menu Navigation & Sound Toggle
instructionsBtn.addEventListener("click", () => {
  playButtonSound();
  mainMenuCard.classList.add("hidden");
  instructionsCard.classList.remove("hidden");
});

closeInstructionsBtn.addEventListener("click", () => {
  playButtonSound();
  instructionsCard.classList.add("hidden");
  mainMenuCard.classList.remove("hidden");
});

levelsBtn.addEventListener("click", () => {
  playButtonSound();
  mainMenuCard.classList.add("hidden");
  levelsCard.classList.remove("hidden");
});

closeLevelsBtn.addEventListener("click", () => {
  playButtonSound();
  levelsCard.classList.add("hidden");
  mainMenuCard.classList.remove("hidden");
});

levelBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const lvl = Number(btn.dataset.level);
    if (lvl > maxUnlockedLevel) return;
    levelBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentLevel = lvl;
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
    if (gameState === "PLAYING") startAmbientMusic();
  } else {
    stopAmbientMusic();
  }
});

function togglePause() {
  if (gameState === "PLAYING") {
    gameState = "PAUSED";
    pauseScreen.classList.remove("hidden");
    playButtonSound();
  } else if (gameState === "PAUSED") {
    gameState = "PLAYING";
    pauseScreen.classList.add("hidden");
    playButtonSound();
  }
}

pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", togglePause);
menuFromPauseBtn.addEventListener("click", () => {
  playButtonSound();
  pauseScreen.classList.add("hidden");
  hud.classList.add("hidden");
  startScreen.classList.remove("hidden");
  stopAmbientMusic();
  gameState = "MENU";
});

// Keyboard & Pointer Input
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Escape" || e.code === "KeyP") {
    if (gameState === "PLAYING" || gameState === "PAUSED") {
      togglePause();
      return;
    }
  }
  if (gameState !== "PLAYING") return;

  if (e.code === "ArrowUp" || e.code === "KeyW") {
    e.preventDefault();
    if (!e.repeat) jumpPlayer();
  } else if (e.code === "KeyE" || e.code === "KeyF") {
    if (!e.repeat) interactWithObjects();
  } else if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault();
    if (!e.repeat) handleBeatInput();
  } else if (e.code === "Digit1") {
    setPendulumPosition(0);
  } else if (e.code === "Digit2") {
    setPendulumPosition(1);
  } else if (e.code === "Digit3") {
    setPendulumPosition(2);
  } else if (e.code === "Digit4") {
    setPendulumPosition(3);
  } else if (e.code === "BracketLeft") {
    setPendulumPosition(pendulum.weightPos - 1);
  } else if (e.code === "BracketRight") {
    setPendulumPosition(pendulum.weightPos + 1);
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

canvas.addEventListener("pointerdown", (e) => {
  if (gameState !== "PLAYING") return;

  // Check if clicking near the pendulum rod to slide the weight
  const pivotX = centerX;
  const pivotY = centerY - 12;
  const dx = e.clientX - pivotX;
  const dy = pivotY - e.clientY;
  const dist = Math.hypot(dx, dy);

  if (dy > 15 && dist <= pendulum.length + 20) {
    pendulum.isDragging = true;
    const ratio = dist / pendulum.length;
    let closest = 0;
    let minDiff = Infinity;
    pendulum.positions.forEach((p, idx) => {
      const diff = Math.abs(p.ratio - ratio);
      if (diff < minDiff) {
        minDiff = diff;
        closest = idx;
      }
    });
    setPendulumPosition(closest);
    return;
  }

  handleBeatInput();
});

canvas.addEventListener("pointermove", (e) => {
  if (!pendulum.isDragging || gameState !== "PLAYING") return;
  const pivotX = centerX;
  const pivotY = centerY - 12;
  const dist = Math.hypot(e.clientX - pivotX, pivotY - e.clientY);
  const ratio = Math.max(0.2, Math.min(0.95, dist / pendulum.length));
  let closest = 0;
  let minDiff = Infinity;
  pendulum.positions.forEach((p, idx) => {
    const diff = Math.abs(p.ratio - ratio);
    if (diff < minDiff) {
      minDiff = diff;
      closest = idx;
    }
  });
  setPendulumPosition(closest);
});

window.addEventListener("pointerup", () => {
  pendulum.isDragging = false;
});

// Initialize
selectedBpm = 84;
updateLevelButtons();
resize();
requestAnimationFrame(loop);
