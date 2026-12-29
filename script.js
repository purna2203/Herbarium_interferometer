(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const scoreValue = document.getElementById("scoreValue");
  const bestValue = document.getElementById("bestValue");
  const waveValue = document.getElementById("waveValue");
  const livesValue = document.getElementById("livesValue");

  const mainMenu = document.getElementById("mainMenu");
  const pauseMenu = document.getElementById("pauseMenu");
  const gameOverMenu = document.getElementById("gameOverMenu");

  const finalScore = document.getElementById("finalScore");
  const finalBest = document.getElementById("finalBest");
  const finalWave = document.getElementById("finalWave");

  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const restartBtn = document.getElementById("restartBtn");
  const menuBtn = document.getElementById("menuBtn");
  const muteBtn = document.getElementById("muteBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  const { config, math, storage, state: stateMod, audio: audioMod } = window.Herbarium;
  const userSettings = storage.loadSettings();
  const audio = audioMod.createAudioEngine(userSettings);

  function syncMuteUI() {
    if (!muteBtn) return;
    muteBtn.textContent = userSettings.muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-pressed", String(Boolean(userSettings.muted)));
  }
  const WIDTH = config.WIDTH;
  const HEIGHT = config.HEIGHT;
  const STATE = config.STATE;

  const fsm = stateMod.createStateMachine(STATE.MENU);
  let gameState = STATE.MENU;
  let score = 0;
  let bestScore = storage.loadBestScore("campaign");
  let wave = 1;
  let combo = 0;
  let comboTimer = 0;
  let shakeTime = 0;
  let shakeIntensity = 0;
  let lastTime = 0;
  let elapsed = 0;

  let sporeTimer = 0;
  let thornTimer = 0;

  const keys = new Set();
  const pointer = { active: false, x: WIDTH / 2, y: HEIGHT / 2 };

  const player = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    radius: 16,
    speed: 360,
    invuln: 0,
    angle: 0
  };

  const crystal = {
    x: WIDTH / 2,
    y: HEIGHT / 2,
    radius: 26,
    hp: 100,
    maxHp: 100,
    hitFlash: 0
  };

  const beam = {
    angle: 0,
    maxAngle: 0.45,
    tiltSpeed: 1.85,
    halfW: 240,
    yOffset: 46
  };

  const interferometer = {
    activeTimer: 0,
    duration: 0.95,
    cooldown: 0,
    cooldownMax: 1.6
  };

  let spores = [];
  let thorns = [];
  let particles = [];
  let ambientMotes = [];

  function initAmbientMotes() {
    ambientMotes = Array.from({ length: 42 }, () => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      r: 1 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 16,
      alpha: 0.15 + Math.random() * 0.4,
      hue: Math.random() > 0.35 ? 162 : 44
    }));
  }

  function updateHUD() {
    scoreValue.textContent = String(score);
    bestValue.textContent = String(bestScore);
    waveValue.textContent = String(wave);
    livesValue.textContent = `${Math.max(0, Math.round((crystal.hp / crystal.maxHp) * 100))}%`;
  }

  function setState(next) {
    fsm.force(next);
    gameState = next;
    mainMenu.classList.toggle("hidden", next !== STATE.MENU);
    pauseMenu.classList.toggle("hidden", next !== STATE.PAUSED);
    gameOverMenu.classList.toggle("hidden", next !== STATE.GAME_OVER);
    hud.classList.toggle("hidden", next === STATE.MENU);
    hud.setAttribute("aria-hidden", String(next === STATE.MENU));
    if (next !== STATE.PLAYING) {
      keys.clear();
      pointer.active = false;
    }
  }

  function resetGame() {
    score = 0;
    wave = 1;
    combo = 0;
    comboTimer = 0;
    shakeTime = 0;
    sporeTimer = 0.2;
    thornTimer = 1.0;

    crystal.hp = crystal.maxHp;
    crystal.hitFlash = 0;
    beam.angle = 0;
    interferometer.activeTimer = 0;
    interferometer.cooldown = 0;

    player.x = WIDTH / 2;
    player.y = HEIGHT / 2 + 88;
    player.invuln = 1.2;
    player.angle = 0;

    spores = [];
    thorns = [];
    particles = [];

    for (let i = 0; i < 4; i++) {
      spawnSpore();
    }

    updateHUD();
  }

  function startGame() {
    audio.unlock();
    audio.playClick();
    resetGame();
    setState(STATE.PLAYING);
  }

  function togglePause() {
    if (gameState === STATE.PLAYING) {
      setState(STATE.PAUSED);
    } else if (gameState === STATE.PAUSED) {
      setState(STATE.PLAYING);
      lastTime = performance.now();
    }
  }

  function goToMenu() {
    setState(STATE.MENU);
  }

  function triggerGameOver() {
    bestScore = storage.saveBestScore(score, "campaign");
    finalScore.textContent = String(score);
    finalBest.textContent = String(bestScore);
    finalWave.textContent = String(wave);
    updateHUD();
    setState(STATE.GAME_OVER);
  }

  function addBurst(x, y, color, count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const s = speed * (0.4 + Math.random() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        r: 2 + Math.random() * 3.5,
        color
      });
    }
  }

  function spawnSpore() {
    const pad = 44;
    let x = pad + Math.random() * (WIDTH - pad * 2);
    let y = pad + Math.random() * (HEIGHT - pad * 2);
    if (Math.hypot(x - player.x, y - player.y) < 110) {
      x = WIDTH - x;
      y = HEIGHT - y;
    }
    const isRare = Math.random() < 0.22;
    spores.push({
      x,
      y,
      r: isRare ? 12 : 9,
      value: isRare ? 25 : 10,
      color: isRare ? "#6ef0d2" : "#f4c95d",
      pulse: Math.random() * Math.PI * 2,
      life: 10
    });
  }

  function spawnThorn() {
    const edge = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) {
      x = Math.random() * WIDTH;
      y = -24;
    } else if (edge === 1) {
      x = WIDTH + 24;
      y = Math.random() * HEIGHT;
    } else if (edge === 2) {
      x = Math.random() * WIDTH;
      y = HEIGHT + 24;
    } else {
      x = -24;
      y = Math.random() * HEIGHT;
    }

    const aimAngle = Math.atan2(crystal.y - y, crystal.x - x) + (Math.random() - 0.5) * 0.25;
    const speed = 115 + wave * 20 + Math.random() * 45;
    thorns.push({
      x,
      y,
      vx: Math.cos(aimAngle) * speed,
      vy: Math.sin(aimAngle) * speed,
      r: 13 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 4.5
    });
  }

  function updateAmbient(dt) {
    for (const m of ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = HEIGHT + 10;
        m.x = Math.random() * WIDTH;
      }
      if (m.x < -10) m.x = WIDTH + 10;
      if (m.x > WIDTH + 10) m.x = -10;
    }
  }

  function activateInterferometer() {
    if (gameState !== STATE.PLAYING || interferometer.cooldown > 0) return;

    interferometer.activeTimer = interferometer.duration;
    interferometer.cooldown = interferometer.cooldownMax;
    shakeTime = 0.2;
    shakeIntensity = 5;

    // Cancel all active shadow thorns as destructive waves neutralize them
    let canceled = 0;
    for (let i = thorns.length - 1; i >= 0; i--) {
      const t = thorns[i];
      addBurst(t.x, t.y, "#6ef0d2", 14, 190);
      thorns.splice(i, 1);
      canceled += 1;
    }

    if (canceled > 0) {
      score += canceled * 10;
      wave = 1 + Math.floor(score / 120);
      bestScore = storage.saveBestScore(score, "campaign");
      updateHUD();
    }

    // Center glowing cancellation burst
    audio.playCancel();
    addBurst(crystal.x, crystal.y, "#e8fff9", 26, 260);
    addBurst(crystal.x, crystal.y, "#4da8ff", 14, 210);
    addBurst(crystal.x, crystal.y, "#b45cff", 14, 210);
  }

  function updateGame(dt) {
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (crystal.hitFlash > 0) crystal.hitFlash = Math.max(0, crystal.hitFlash - dt);
    if (interferometer.activeTimer > 0) interferometer.activeTimer = Math.max(0, interferometer.activeTimer - dt);
    if (interferometer.cooldown > 0) interferometer.cooldown = Math.max(0, interferometer.cooldown - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (keys.has("KeyA")) dx -= 1;
    if (keys.has("KeyD")) dx += 1;

    // Tilt the horizontal beam left/right with ArrowLeft and ArrowRight
    if (keys.has("ArrowLeft")) beam.angle = Math.max(-beam.maxAngle, beam.angle - beam.tiltSpeed * dt);
    if (keys.has("ArrowRight")) beam.angle = Math.min(beam.maxAngle, beam.angle + beam.tiltSpeed * dt);

    if (dx !== 0 || dy !== 0) {
      pointer.active = false;
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * player.speed * dt;
      player.y += (dy / len) * player.speed * dt;
    } else if (pointer.active) {
      const tx = pointer.x - player.x;
      const ty = pointer.y - player.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 4) {
        const step = Math.min(dist, player.speed * 1.15 * dt);
        player.x += (tx / dist) * step;
        player.y += (ty / dist) * step;
      }
    }

    const margin = player.radius + 8;
    player.x = Math.max(margin, Math.min(WIDTH - margin, player.x));
    player.y = Math.max(margin, Math.min(HEIGHT - margin, player.y));
    player.angle += dt * 1.8;

    sporeTimer -= dt;
    if (sporeTimer <= 0 && spores.length < 7) {
      spawnSpore();
      sporeTimer = Math.max(0.75, 1.55 - wave * 0.08);
    }

    thornTimer -= dt;
    if (thornTimer <= 0) {
      spawnThorn();
      thornTimer = Math.max(0.45, 1.35 - wave * 0.09);
    }

    for (let i = spores.length - 1; i >= 0; i--) {
      const s = spores[i];
      s.pulse += dt * 4.2;
      s.life -= dt;
      if (s.life <= 0) {
        spores.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - s.x, player.y - s.y) < player.radius + s.r + 4) {
        combo += 1;
        comboTimer = 2.6;
        const mult = Math.min(4, 1 + Math.floor(combo / 4));
        score += s.value * mult;
        wave = 1 + Math.floor(score / 120);
        if (s.value >= 25 && crystal.hp < crystal.maxHp) {
          crystal.hp = Math.min(crystal.maxHp, crystal.hp + 5);
        }
        bestScore = storage.saveBestScore(score, "campaign");
        audio.playSpore(combo, s.value >= 25);
        addBurst(s.x, s.y, s.color, 14, 170);
        spores.splice(i, 1);
        updateHUD();
      }
    }

    for (let i = thorns.length - 1; i >= 0; i--) {
      const t = thorns[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rot += t.rotSpeed * dt;

      if (t.x < -60 || t.x > WIDTH + 60 || t.y < -60 || t.y > HEIGHT + 60) {
        thorns.splice(i, 1);
        continue;
      }

      // Player prism intercepts and shatters shadow thorns to protect the crystal
      if (Math.hypot(player.x - t.x, player.y - t.y) < player.radius + t.r + 2) {
        score += 5;
        wave = 1 + Math.floor(score / 120);
        bestScore = storage.saveBestScore(score, "campaign");
        audio.playShatter(false);
        addBurst(t.x, t.y, "#6ef0d2", 12, 165);
        thorns.splice(i, 1);
        updateHUD();
        continue;
      }

      // Shadow thorn hits the central crystal payload
      if (Math.hypot(crystal.x - t.x, crystal.y - t.y) < crystal.radius + t.r - 4) {
        crystal.hp = Math.max(0, crystal.hp - 20);
        crystal.hitFlash = 0.35;
        combo = 0;
        shakeTime = 0.32;
        shakeIntensity = 9;
        audio.playCrystalHit();
        addBurst(crystal.x, crystal.y, "#ff6b7a", 24, 220);
        thorns.splice(i, 1);
        updateHUD();

        if (crystal.hp <= 0) {
          triggerGameOver();
          return;
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawConservatoryGlass() {
    // Rich sunlit-to-deep-emerald sky & conservatory gradient
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#1c5a57");
    sky.addColorStop(0.28, "#164840");
    sky.addColorStop(0.68, "#0e312b");
    sky.addColorStop(1, "#091f1b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Warm sunlit halo behind the center dome
    const sunHalo = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.14,
      20,
      WIDTH * 0.5,
      HEIGHT * 0.22,
      WIDTH * 0.62
    );
    sunHalo.addColorStop(0, "rgba(255, 240, 185, 0.34)");
    sunHalo.addColorStop(0.4, "rgba(110, 240, 210, 0.14)");
    sunHalo.addColorStop(1, "rgba(12, 40, 34, 0)");
    ctx.fillStyle = sunHalo;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Animated diagonal sunbeams filtering through the glass roof
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const sway = Math.sin(elapsed * 0.35 + i * 1.4) * 18;
      const x = 140 + i * 195 + sway;
      const beam = ctx.createLinearGradient(x, 0, x + 120, HEIGHT);
      beam.addColorStop(0, "rgba(255, 246, 200, 0.10)");
      beam.addColorStop(0.6, "rgba(160, 250, 220, 0.04)");
      beam.addColorStop(1, "rgba(160, 250, 220, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - 36, 0);
      ctx.lineTo(x + 44, 0);
      ctx.lineTo(x + 190, HEIGHT);
      ctx.lineTo(x + 65, HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Arched glass conservatory wall & roof frame
    ctx.save();
    const paneCount = 6;
    const paneW = WIDTH / paneCount;
    for (let i = 0; i < paneCount; i++) {
      const x = i * paneW;
      const paneGrad = ctx.createLinearGradient(x, 0, x + paneW, HEIGHT * 0.72);
      paneGrad.addColorStop(0, "rgba(220, 255, 245, 0.08)");
      paneGrad.addColorStop(0.5, "rgba(130, 225, 205, 0.03)");
      paneGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = paneGrad;
      ctx.fillRect(x + 2, 0, paneW - 4, HEIGHT - 84);
    }

    // Ironwork mullions and horizontal transoms
    ctx.strokeStyle = "rgba(168, 224, 210, 0.22)";
    ctx.lineWidth = 3;
    for (let i = 1; i < paneCount; i++) {
      const x = i * paneW;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT - 84);
      ctx.stroke();
    }

    ctx.lineWidth = 2.5;
    for (const y of [96, 230, 375]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    // Top arched glass dome ribbing
    ctx.strokeStyle = "rgba(202, 245, 232, 0.28)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, 130, WIDTH * 0.56, 130, 0, Math.PI, 0, false);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(WIDTH / 2, 130, WIDTH * 0.34, 98, 0, Math.PI, 0, false);
    ctx.stroke();

    // Tiled stone/brass floor ledge
    const floorGrad = ctx.createLinearGradient(0, HEIGHT - 84, 0, HEIGHT);
    floorGrad.addColorStop(0, "#1c3b34");
    floorGrad.addColorStop(0.15, "#152f29");
    floorGrad.addColorStop(1, "#0a1916");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, HEIGHT - 84, WIDTH, 84);

    ctx.strokeStyle = "rgba(244, 201, 93, 0.32)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT - 84);
    ctx.lineTo(WIDTH, HEIGHT - 84);
    ctx.stroke();
    ctx.restore();
  }

  function drawFlower(x, y, petalCount, radius, color, centerColor, sway) {
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.fillStyle = color;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(radius * 0.65, 0, radius * 0.55, radius * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLeafCluster(x, y, scale, flip, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.03);
    ctx.scale(flip ? -scale : scale, scale);

    const leaves = [
      { a: -0.9, rx: 14, ry: 44, c: "#1e6e53" },
      { a: -0.45, rx: 15, ry: 52, c: "#288966" },
      { a: 0.0, rx: 13, ry: 56, c: "#34a678" },
      { a: 0.45, rx: 14, ry: 48, c: "#237a5b" },
      { a: 0.9, rx: 12, ry: 40, c: "#1b634b" }
    ];

    for (const l of leaves) {
      ctx.save();
      ctx.rotate(l.a);
      ctx.fillStyle = l.c;
      ctx.beginPath();
      ctx.ellipse(0, -l.ry * 0.65, l.rx, l.ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(180, 255, 220, 0.2)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -l.ry * 1.1);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHangingVines() {
    const anchors = [58, 155, 285, 615, 745, 842];
    ctx.save();
    anchors.forEach((ax, idx) => {
      const length = 75 + (idx % 3) * 34;
      const sway = Math.sin(elapsed * 1.1 + idx * 1.3) * 8;

      ctx.strokeStyle = "#2b8d68";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.quadraticCurveTo(ax + sway * 0.6, length * 0.5, ax + sway, length);
      ctx.stroke();

      for (let i = 1; i <= 4; i++) {
        const t = i / 4.2;
        const lx = ax + sway * t * t;
        const ly = length * t;
        const side = i % 2 === 0 ? 1 : -1;
        ctx.fillStyle = i % 2 === 0 ? "#38b382" : "#26825f";
        ctx.beginPath();
        ctx.ellipse(lx + side * 8, ly, 9, 5, side * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      if (idx % 2 === 1) {
        drawFlower(ax + sway, length + 4, 5, 8, idx === 1 ? "#ff8fa3" : "#f7c86a", "#fff7d6", 0);
      }
    });
    ctx.restore();
  }

  function drawLabDecorations() {
    // Left terracotta planter with lush fern & coral flowers
    ctx.save();
    const swayL = Math.sin(elapsed * 1.2) * 3;
    drawLeafCluster(76, HEIGHT - 76, 1.05, false, swayL);
    drawFlower(52, HEIGHT - 134, 6, 10, "#ff7e8f", "#ffe599", swayL * 0.5);
    drawFlower(102, HEIGHT - 122, 5, 9, "#c49bff", "#fff0a8", swayL * 0.6);

    ctx.fillStyle = "#8e5138";
    ctx.beginPath();
    ctx.moveTo(46, HEIGHT - 82);
    ctx.lineTo(106, HEIGHT - 82);
    ctx.lineTo(96, HEIGHT - 34);
    ctx.lineTo(56, HEIGHT - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a86245";
    ctx.fillRect(42, HEIGHT - 88, 68, 10);

    // Right terracotta planter with botanical foliage & blossoms
    const swayR = Math.sin(elapsed * 1.05 + 1.4) * 3;
    drawLeafCluster(WIDTH - 76, HEIGHT - 76, 1.1, true, swayR);
    drawFlower(WIDTH - 104, HEIGHT - 138, 6, 10, "#ffd166", "#fff8dc", swayR * 0.5);
    drawFlower(WIDTH - 52, HEIGHT - 124, 5, 9, "#ff87ab", "#ffe8a3", swayR * 0.6);

    ctx.fillStyle = "#8e5138";
    ctx.beginPath();
    ctx.moveTo(WIDTH - 106, HEIGHT - 82);
    ctx.lineTo(WIDTH - 46, HEIGHT - 82);
    ctx.lineTo(WIDTH - 56, HEIGHT - 34);
    ctx.lineTo(WIDTH - 96, HEIGHT - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#a86245";
    ctx.fillRect(WIDTH - 110, HEIGHT - 88, 68, 10);

    // Left laboratory bench items: glowing Erlenmeyer flask with rising bubbles
    const fx = 166;
    const fy = HEIGHT - 54;
    ctx.fillStyle = "rgba(110, 240, 210, 0.25)";
    ctx.strokeStyle = "rgba(210, 255, 245, 0.58)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 7, fy - 42);
    ctx.lineTo(fx - 7, fy - 24);
    ctx.lineTo(fx - 22, fy);
    ctx.lineTo(fx + 22, fy);
    ctx.lineTo(fx + 7, fy - 24);
    ctx.lineTo(fx + 7, fy - 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(110, 240, 210, 0.62)";
    ctx.beginPath();
    ctx.moveTo(fx - 13, fy - 14);
    ctx.lineTo(fx - 20, fy - 2);
    ctx.lineTo(fx + 20, fy - 2);
    ctx.lineTo(fx + 13, fy - 14);
    ctx.closePath();
    ctx.fill();

    // Animated bubbles inside flask
    for (let i = 0; i < 3; i++) {
      const bProg = (elapsed * 0.65 + i * 0.33) % 1;
      const bx = fx - 5 + i * 5 + Math.sin(elapsed * 3 + i) * 2;
      const by = fy - 6 - bProg * 30;
      ctx.fillStyle = `rgba(220, 255, 248, ${0.75 * (1 - bProg)})`;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right laboratory specimen jar with glowing amber botanical sample
    const jx = WIDTH - 166;
    const jy = HEIGHT - 54;
    ctx.fillStyle = "rgba(244, 201, 93, 0.16)";
    ctx.strokeStyle = "rgba(220, 255, 245, 0.55)";
    ctx.lineWidth = 2;
    ctx.fillRect(jx - 16, jy - 40, 32, 40);
    ctx.strokeRect(jx - 16, jy - 40, 32, 40);

    // Brass lid
    ctx.fillStyle = "#c99f49";
    ctx.fillRect(jx - 19, jy - 46, 38, 7);

    // Glowing leaf inside jar
    ctx.fillStyle = "rgba(110, 240, 210, 0.72)";
    ctx.beginPath();
    ctx.ellipse(jx, jy - 18 + Math.sin(elapsed * 1.8) * 2, 6, 12, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Small brass test-tube stand on right ledge
    const tx = WIDTH - 236;
    const ty = HEIGHT - 54;
    ctx.strokeStyle = "#c99f49";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tx - 18, ty - 26, 36, 26);
    const tubeColors = ["#ff8fa3", "#6ef0d2", "#f4c95d"];
    tubeColors.forEach((col, i) => {
      const rx = tx - 10 + i * 10;
      ctx.fillStyle = "rgba(220, 255, 245, 0.22)";
      ctx.fillRect(rx - 3, ty - 34, 6, 28);
      ctx.fillStyle = col;
      ctx.fillRect(rx - 2.5, ty - 20 + (i % 2) * 3, 5, 13 - (i % 2) * 3);
    });
    ctx.restore();
  }

  function drawBackground() {
    drawConservatoryGlass();

    // Subtle brass interferometer rings in the center of the conservatory
    ctx.save();
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
      const r = 105 + i * 88 + Math.sin(elapsed * 0.9 + i) * 12;
      ctx.strokeStyle = i % 2 === 0
        ? "rgba(110, 240, 210, 0.14)"
        : "rgba(244, 201, 93, 0.12)";
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    drawHangingVines();
    drawLabDecorations();

    for (const m of ambientMotes) {
      ctx.fillStyle = `hsla(${m.hue}, 82%, 76%, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSpore(s) {
    const glowR = s.r + 6 + Math.sin(s.pulse) * 3;
    ctx.save();
    ctx.translate(s.x, s.y);

    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR * 1.9);
    g.addColorStop(0, s.color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, glowR * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(0, 0, s.r + Math.sin(s.pulse) * 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fffdf0";
    ctx.beginPath();
    ctx.arc(-s.r * 0.25, -s.r * 0.25, s.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawThorn(t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);

    ctx.fillStyle = "rgba(255, 107, 122, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, t.r + 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e84a5f";
    ctx.strokeStyle = "#ffb3bc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? t.r : t.r * 0.45;
      const a = (Math.PI * i) / spikes;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawInterferometerDevices() {
    const cy = HEIGHT / 2;
    const leftX = 46;
    const rightX = WIDTH - 46;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4);

    // Narrow glowing energy channel connecting both devices
    ctx.save();
    const outerGlow = ctx.createLinearGradient(0, cy - 16, 0, cy + 16);
    outerGlow.addColorStop(0, "rgba(110, 240, 210, 0)");
    outerGlow.addColorStop(0.5, `rgba(110, 240, 210, ${0.22 + pulse * 0.14})`);
    outerGlow.addColorStop(1, "rgba(110, 240, 210, 0)");
    ctx.fillStyle = outerGlow;
    ctx.fillRect(leftX + 18, cy - 16, rightX - leftX - 36, 32);

    // Inner narrow beam
    ctx.strokeStyle = "rgba(110, 240, 210, 0.72)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftX + 18, cy);
    ctx.lineTo(rightX - 18, cy);
    ctx.stroke();

    // Bright core filament
    ctx.strokeStyle = "rgba(235, 255, 250, 0.88)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(leftX + 18, cy);
    ctx.lineTo(rightX - 18, cy);
    ctx.stroke();

    // Blue & purple continuous energy waves flowing through the narrow channel
    const chStart = leftX + 22;
    const chEnd = rightX - 22;
    const chLen = chEnd - chStart;
    const waveSamples = 90;
    const cancelProgress = interferometer.activeTimer > 0
      ? interferometer.activeTimer / interferometer.duration
      : 0;
    const waveAmpScale = 1 - cancelProgress * 0.92;

    // Blue wave traveling left -> right
    ctx.save();
    ctx.strokeStyle = cancelProgress > 0 ? "#8cf5e6" : "#4da8ff";
    ctx.shadowColor = cancelProgress > 0 ? "#6ef0d2" : "#4da8ff";
    ctx.shadowBlur = cancelProgress > 0 ? 18 : 10;
    ctx.lineWidth = cancelProgress > 0 ? 3.4 : 2.6;
    ctx.beginPath();
    for (let i = 0; i <= waveSamples; i++) {
      const t = i / waveSamples;
      const x = chStart + t * chLen;
      const env = Math.sin(t * Math.PI);
      const y = cy + Math.sin(t * Math.PI * 10 - elapsed * 6.5) * (10 + 4 * env) * waveAmpScale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Purple wave traveling right -> left
    ctx.strokeStyle = cancelProgress > 0 ? "#e8fff9" : "#b45cff";
    ctx.shadowColor = cancelProgress > 0 ? "#e8fff9" : "#b45cff";
    ctx.shadowBlur = cancelProgress > 0 ? 18 : 10;
    ctx.lineWidth = cancelProgress > 0 ? 3.0 : 2.6;
    ctx.beginPath();
    for (let i = 0; i <= waveSamples; i++) {
      const t = i / waveSamples;
      const x = chStart + t * chLen;
      const env = Math.sin(t * Math.PI);
      const y = cy + Math.sin(t * Math.PI * 10 + elapsed * 6.5) * (10 + 4 * env) * waveAmpScale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Glowing cancellation shockwave rings when Space activates the interferometer
    if (cancelProgress > 0) {
      const expand = 1 - cancelProgress;
      for (let i = 0; i < 3; i++) {
        const r = 24 + expand * (260 + i * 75);
        const alpha = cancelProgress * (0.75 - i * 0.18);
        ctx.strokeStyle = `rgba(170, 255, 240, ${Math.max(0, alpha)})`;
        ctx.lineWidth = 4 - i;
        ctx.beginPath();
        ctx.arc(crystal.x, crystal.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(110, 240, 210, ${cancelProgress * 0.18})`;
      ctx.fillRect(chStart, cy - 22, chLen, 44);
    } else {
      // Destructive interference ripples expanding where the waves collide
      ctx.shadowBlur = 0;
      for (let i = 0; i < 4; i++) {
        const rProg = (elapsed * 0.85 + i * 0.25) % 1;
        const rx = crystal.x + Math.sin(i * 2.1 + elapsed * 0.9) * 140;
        const radius = 6 + rProg * 48;
        const alpha = (1 - rProg) * 0.58;
        ctx.strokeStyle = i % 2 === 0
          ? `rgba(77, 168, 255, ${alpha})`
          : `rgba(180, 92, 255, ${alpha})`;
        ctx.lineWidth = 2 * (1 - rProg * 0.5);
        ctx.beginPath();
        ctx.ellipse(rx, cy, radius, radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Traveling light pulses between devices
    for (let i = 0; i < 3; i++) {
      const t = (elapsed * 0.45 + i / 3) % 1;
      const px = leftX + 20 + t * (rightX - leftX - 40);
      const pxRev = rightX - 20 - t * (rightX - leftX - 40);
      ctx.fillStyle = "rgba(77, 168, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(px, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(196, 115, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(pxRev, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw both left & right interferometer devices
    for (const side of [-1, 1]) {
      const x = side === -1 ? leftX : rightX;
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(side === -1 ? 1 : -1, 1);

      // Device emitter halo
      const halo = ctx.createRadialGradient(14, 0, 2, 14, 0, 34);
      halo.addColorStop(0, "rgba(110, 240, 210, 0.65)");
      halo.addColorStop(1, "rgba(110, 240, 210, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(14, 0, 34, 0, Math.PI * 2);
      ctx.fill();

      // Main brass & emerald chassis
      ctx.fillStyle = "#163b34";
      ctx.strokeStyle = "#c99f49";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-24, -44, 38, 88, 8);
      ctx.fill();
      ctx.stroke();

      // Copper coil bands
      ctx.fillStyle = "#b88a3e";
      ctx.fillRect(-18, -32, 26, 6);
      ctx.fillRect(-18, 26, 26, 6);

      // Emitter nozzle facing inward
      ctx.fillStyle = "#d9b45f";
      ctx.beginPath();
      ctx.moveTo(14, -18);
      ctx.lineTo(24, -10);
      ctx.lineTo(24, 10);
      ctx.lineTo(14, 18);
      ctx.closePath();
      ctx.fill();

      // Glowing lens core
      ctx.fillStyle = "#6ef0d2";
      ctx.beginPath();
      ctx.ellipse(22, 0, 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f4fffb";
      ctx.beginPath();
      ctx.ellipse(22, 0, 2, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Status indicator dots
      ctx.fillStyle = "#f4c95d";
      ctx.beginPath();
      ctx.arc(-5, -14, 3.2, 0, Math.PI * 2);
      ctx.arc(-5, 14, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  function drawCrystalPayload() {
    const bob = Math.sin(elapsed * 2.2) * 5;
    const cx = crystal.x;
    const cy = crystal.y + bob;
    const hpRatio = Math.max(0, crystal.hp / crystal.maxHp);
    const isHit = crystal.hitFlash > 0;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer bioluminescent aura
    const auraR = crystal.radius * 3.1 + Math.sin(elapsed * 3) * 6;
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, auraR);
    aura.addColorStop(0, isHit ? "rgba(255, 107, 122, 0.58)" : "rgba(110, 240, 210, 0.48)");
    aura.addColorStop(0.5, isHit ? "rgba(255, 107, 122, 0.2)" : "rgba(244, 201, 93, 0.16)");
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Circular health ring around crystal
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, crystal.radius + 18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = hpRatio > 0.45 ? "#6ef0d2" : "#ff6b7a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, crystal.radius + 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpRatio);
    ctx.stroke();

    // Crystal facet body
    const bodyGrad = ctx.createLinearGradient(-18, -32, 18, 32);
    if (isHit) {
      bodyGrad.addColorStop(0, "#ffe3e6");
      bodyGrad.addColorStop(0.5, "#ff6b7a");
      bodyGrad.addColorStop(1, "#a62c43");
    } else {
      bodyGrad.addColorStop(0, "#effffa");
      bodyGrad.addColorStop(0.45, "#6ef0d2");
      bodyGrad.addColorStop(1, "#1e8f7f");
    }

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = isHit ? "#ffd6dc" : "#f4fffb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(20, -6);
    ctx.lineTo(13, 24);
    ctx.lineTo(0, 34);
    ctx.lineTo(-13, 24);
    ctx.lineTo(-20, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing core facet
    ctx.fillStyle = isHit ? "rgba(255, 240, 240, 0.65)" : "rgba(255, 250, 210, 0.65)";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(8, -4);
    ctx.lineTo(0, 16);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();

    // Brass pedestal hint & tiltable horizontal beam below crystal
    ctx.restore();
    ctx.save();
    const beamY = crystal.y + beam.yOffset;
    const beamHalfW = beam.halfW;

    ctx.translate(crystal.x, beamY);
    ctx.rotate(beam.angle);

    // Soft glow under the horizontal beam
    const beamGlow = ctx.createLinearGradient(-beamHalfW, 0, beamHalfW, 0);
    beamGlow.addColorStop(0, "rgba(110, 240, 210, 0)");
    beamGlow.addColorStop(0.5, isHit ? "rgba(255, 107, 122, 0.55)" : "rgba(110, 240, 210, 0.5)");
    beamGlow.addColorStop(1, "rgba(110, 240, 210, 0)");
    ctx.fillStyle = beamGlow;
    ctx.fillRect(-beamHalfW, -8, beamHalfW * 2, 16);

    // Metallic brass/teal horizontal beam bar
    const barGrad = ctx.createLinearGradient(0, -5, 0, 5);
    barGrad.addColorStop(0, "#e6c675");
    barGrad.addColorStop(0.5, "#8f6f2e");
    barGrad.addColorStop(1, "#4e3c18");
    ctx.fillStyle = barGrad;
    ctx.fillRect(-beamHalfW, -4, beamHalfW * 2, 8);

    // Glowing energy line along center of beam
    ctx.strokeStyle = isHit ? "#ff8fa3" : "#6ef0d2";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-beamHalfW + 14, 0);
    ctx.lineTo(beamHalfW - 14, 0);
    ctx.stroke();

    // Small brass end caps
    ctx.fillStyle = "#c99f49";
    ctx.fillRect(-beamHalfW - 4, -8, 8, 16);
    ctx.fillRect(beamHalfW - 4, -8, 8, 16);

    // Center pivot ring
    ctx.fillStyle = "#e6c675";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isHit ? "#ff6b7a" : "#6ef0d2";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    if (player.invuln > 0 && Math.floor(elapsed * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, player.radius * 2.4);
    halo.addColorStop(0, "rgba(110, 240, 210, 0.45)");
    halo.addColorStop(1, "rgba(110, 240, 210, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(player.angle);
    ctx.fillStyle = "#6ef0d2";
    ctx.strokeStyle = "#f4fffb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      const px = Math.cos(a) * player.radius;
      const py = Math.sin(a) * player.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f4c95d";
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    drawBackground();
    drawInterferometerDevices();
    drawCrystalPayload();

    if (gameState !== STATE.MENU) {
      for (const s of spores) drawSpore(s);
      for (const t of thorns) drawThorn(t);
      drawPlayer();
      drawParticles();
    }

    ctx.restore();
  }

  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    const dt = Number.isFinite(rawDt) ? math.clamp(rawDt, 0, 0.05) : 0.016;
    lastTime = now;
    elapsed += dt;

    updateAmbient(dt);
    if (gameState === STATE.PLAYING) {
      updateGame(dt);
    }
    render();

    requestAnimationFrame(loop);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && gameState === STATE.PLAYING) {
      setState(STATE.PAUSED);
    } else if (!document.hidden) {
      lastTime = performance.now();
    }
  });

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * WIDTH;
    pointer.y = ((clientY - rect.top) / rect.height) * HEIGHT;
    pointer.active = true;
  }

  canvas.addEventListener("mousemove", (e) => {
    if (gameState === STATE.PLAYING) updatePointer(e.clientX, e.clientY);
  });

  canvas.addEventListener("touchmove", (e) => {
    if (gameState === STATE.PLAYING && e.touches[0]) {
      e.preventDefault();
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
      return;
    }
    if (e.code === "Space") {
      activateInterferometer();
      return;
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", () => {
    audio.playClick();
    togglePause();
  });
  pauseMenuBtn.addEventListener("click", () => {
    audio.playClick();
    goToMenu();
  });
  menuBtn.addEventListener("click", () => {
    audio.playClick();
    goToMenu();
  });
  muteBtn.addEventListener("click", () => {
    audio.unlock();
    userSettings.muted = audio.toggleMute();
    storage.saveSettings(userSettings);
    syncMuteUI();
    audio.playClick();
  });
  pauseBtn.addEventListener("click", () => {
    audio.playClick();
    togglePause();
  });

  syncMuteUI();
  initAmbientMotes();
  updateHUD();
  setState(STATE.MENU);
  lastTime = performance.now();
  requestAnimationFrame(loop);
})();

