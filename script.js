(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const scoreValue = document.getElementById("scoreValue");
  const bestValue = document.getElementById("bestValue");
  const waveValue = document.getElementById("waveValue");
  const comboValue = document.getElementById("comboValue");
  const livesValue = document.getElementById("livesValue");
  const pulseFill = document.getElementById("pulseFill");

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
  const endlessBtn = document.getElementById("endlessBtn");
  const levelsBtn = document.getElementById("levelsBtn");
  const levelSelectMenu = document.getElementById("levelSelectMenu");
  const levelGrid = document.getElementById("levelGrid");
  const levelBackBtn = document.getElementById("levelBackBtn");
  const settingsBtn = document.getElementById("settingsBtn");
  const settingsMenu = document.getElementById("settingsMenu");
  const settingsCloseBtn = document.getElementById("settingsCloseBtn");
  const pauseSettingsBtn = document.getElementById("pauseSettingsBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const masterVolInput = document.getElementById("masterVolInput");
  const sfxVolInput = document.getElementById("sfxVolInput");
  const ambientVolInput = document.getElementById("ambientVolInput");
  const sensitivityInput = document.getElementById("sensitivityInput");
  const muteToggleInput = document.getElementById("muteToggleInput");
  const shakeToggleInput = document.getElementById("shakeToggleInput");
  const motionToggleInput = document.getElementById("motionToggleInput");
  const touchModeSelect = document.getElementById("touchModeSelect");
  const resetScoresBtn = document.getElementById("resetScoresBtn");
  const achievementsBtn = document.getElementById("achievementsBtn");
  const achievementsMenu = document.getElementById("achievementsMenu");
  const achievementsGrid = document.getElementById("achievementsGrid");
  const achBackBtn = document.getElementById("achBackBtn");
  const achievementToast = document.getElementById("achievementToast");
  const liveAnnouncer = document.getElementById("liveAnnouncer");
  const victoryMenu = document.getElementById("victoryMenu");
  const victoryGrade = document.getElementById("victoryGrade");
  const victoryScore = document.getElementById("victoryScore");
  const victoryBest = document.getElementById("victoryBest");
  const victoryTime = document.getElementById("victoryTime");
  const victoryStats = document.getElementById("victoryStats");
  const victoryEndlessBtn = document.getElementById("victoryEndlessBtn");
  const victoryMenuBtn = document.getElementById("victoryMenuBtn");
  const finalGrade = document.getElementById("finalGrade");
  const gameOverStats = document.getElementById("gameOverStats");
  const waveLabel = document.getElementById("waveLabel");
  const touchControls = document.getElementById("touchControls");
  const touchTiltLeft = document.getElementById("touchTiltLeft");
  const touchTiltRight = document.getElementById("touchTiltRight");
  const touchDash = document.getElementById("touchDash");
  const touchPulse = document.getElementById("touchPulse");
  const muteBtn = document.getElementById("muteBtn");
  const pauseBtn = document.getElementById("pauseBtn");

  const { config, math, storage, state: stateMod, audio: audioMod, renderer: rendererMod, entities } = window.Herbarium;
  const userSettings = storage.loadSettings();
  const audio = audioMod.createAudioEngine(userSettings);

  let unlockedAchievements = new Set(storage.loadAchievements());
  let settingsReturnState = STATE.MENU;
  let toastTimer = null;

  function announce(msg) {
    if (liveAnnouncer) liveAnnouncer.textContent = msg;
  }

  function unlockAchievement(id) {
    if (unlockedAchievements.has(id)) return;
    const def = config.ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    unlockedAchievements.add(id);
    storage.saveAchievements([...unlockedAchievements]);
    audio.playAchievement();
    if (achievementToast) {
      achievementToast.textContent = `${def.icon} Medal Unlocked: ${def.name}`;
      achievementToast.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => achievementToast.classList.add("hidden"), 3200);
    }
    announce(`Medal unlocked: ${def.name}`);
  }

  function syncTouchControls() {
    if (!touchControls) return;
    const isTouchCapable = typeof window !== "undefined" && (("ontouchstart" in window) || navigator.maxTouchPoints > 0 || window.innerWidth <= 768);
    const mode = userSettings.touchControls || "auto";
    const show = gameState === STATE.PLAYING && (mode === "on" || (mode === "auto" && isTouchCapable));
    touchControls.classList.toggle("hidden", !show);
  }

  function syncSettingsUI() {
    if (masterVolInput) masterVolInput.value = String(userSettings.masterVolume);
    if (sfxVolInput) sfxVolInput.value = String(userSettings.sfxVolume);
    if (ambientVolInput) ambientVolInput.value = String(userSettings.ambientVolume);
    if (sensitivityInput) sensitivityInput.value = String(userSettings.pointerSensitivity || 1);
    if (muteToggleInput) muteToggleInput.checked = Boolean(userSettings.muted);
    if (shakeToggleInput) shakeToggleInput.checked = Boolean(userSettings.screenShake);
    if (motionToggleInput) motionToggleInput.checked = Boolean(userSettings.reducedMotion);
    if (touchModeSelect) touchModeSelect.value = userSettings.touchControls || "auto";
    syncSettingsUI();
    syncTouchControls();
  }

  function renderLevelGrid() {
    if (!levelGrid) return;
    levelGrid.innerHTML = "";
    config.LEVELS.forEach((lvl) => {
      const unlocked = lvl.id <= progress.unlockedLevel;
      const done = progress.completedLevels.includes(lvl.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-tile";
      btn.disabled = !unlocked;
      btn.innerHTML = `<div class="lvl-num">Chamber ${lvl.id}${done ? " ✓" : ""}</div><div class="lvl-name">${lvl.name}</div><div class="lvl-meta">${unlocked ? `Target: ${lvl.targetScore}${lvl.bossId ? " • Boss" : ""}` : "Locked"}</div>`;
      btn.addEventListener("click", () => {
        levelSelectMenu.classList.add("hidden");
        startGame(lvl.id, config.MODE.CAMPAIGN);
      });
      levelGrid.appendChild(btn);
    });
  }

  function renderAchievementsGrid() {
    if (!achievementsGrid) return;
    achievementsGrid.innerHTML = "";
    config.ACHIEVEMENTS.forEach((a) => {
      const unlocked = unlockedAchievements.has(a.id);
      const card = document.createElement("div");
      card.className = `ach-card${unlocked ? " unlocked" : ""}`;
      card.innerHTML = `<div class="ach-icon">${a.icon}</div><div><div class="ach-title">${a.name}</div><div class="ach-desc">${a.desc}</div></div>`;
      achievementsGrid.appendChild(card);
    });
  }

  function openSettings(fromState) {
    settingsReturnState = fromState;
    syncSettingsUI();
    mainMenu.classList.add("hidden");
    pauseMenu.classList.add("hidden");
    settingsMenu.classList.remove("hidden");
  }

  function closeSettings() {
    settingsMenu.classList.add("hidden");
    if (settingsReturnState === STATE.PAUSED) pauseMenu.classList.remove("hidden");
    else mainMenu.classList.remove("hidden");
  }

  function syncMuteUI() {
    if (!muteBtn) return;
    muteBtn.textContent = userSettings.muted ? "🔇" : "🔊";
    muteBtn.setAttribute("aria-pressed", String(Boolean(userSettings.muted)));
    if (muteToggleInput) muteToggleInput.checked = Boolean(userSettings.muted);
  }
  const WIDTH = config.WIDTH;
  const HEIGHT = config.HEIGHT;
  function configureCanvasDPR() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(WIDTH * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  configureCanvasDPR();
  window.addEventListener("resize", configureCanvasDPR);
  const STATE = config.STATE;

  const fsm = stateMod.createStateMachine(STATE.MENU);
  let gameState = STATE.MENU;
  let gameMode = config.MODE.CAMPAIGN;
  let progress = storage.loadProgress();
  let currentLevelIdx = 0;
  let currentTheme = config.LEVELS[0].theme;
  let banner = { title: "", subtitle: "", timer: 0, maxTimer: 2.6 };
  let damageTaken = 0;
  let levelDamageStart = 0;
  let runTime = 0;
  let cancelsUsed = 0;
  let intercepts = 0;
  let score = 0;
  let bestScore = storage.loadBestScore("campaign");
  let wave = 1;
  let combo = 0;
  let maxCombo = 0;
  let sporesCollected = 0;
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
    angle: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashCooldownMax: 1.8,
    vx: 0,
    vy: 0,
    trail: []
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
    maxAngle: 0.48,
    tiltSpeed: 2.05,
    halfW: 240,
    yOffset: 46,
    flashTimer: 0
  };
  let beamDeflects = 0;

  const interferometer = {
    activeTimer: 0,
    duration: 0.95,
    cooldown: 0,
    cooldownMax: 1.6
  };

  let spores = [];
  let thorns = [];
  let powerUps = [];
  let activeBuffs = { aegis: 0, overcharge: 0, magnet: 0, timedew: 0 };
  let powerUpTimer = 11;
  let activeBoss = null;
  let spawnedBosses = new Set();
  let particles = [];
  let floatingTexts = [];
  let hitstopTimer = 0;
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
    if (waveLabel) waveLabel.textContent = gameMode === config.MODE.ENDLESS ? "Wave" : "Chamber";
    waveValue.textContent = gameMode === config.MODE.ENDLESS ? String(wave) : String(getActiveLevel().id);
    if (comboValue) { const mult = Math.min(5, 1 + Math.floor(combo / 4)); comboValue.textContent = combo >= 4 ? `x${mult} (${combo})` : `x${mult}`; }
    livesValue.textContent = `${Math.max(0, Math.round((crystal.hp / crystal.maxHp) * 100))}%`;
    if (pulseFill) {
      const ready = 1 - math.clamp(interferometer.cooldown / interferometer.cooldownMax, 0, 1);
      pulseFill.style.width = `${Math.round(ready * 100)}%`;
      pulseFill.style.opacity = ready >= 0.99 ? "1" : "0.65";
    }
  }

  function setState(next) {
    fsm.force(next);
    gameState = next;
    mainMenu.classList.toggle("hidden", next !== STATE.MENU);
    pauseMenu.classList.toggle("hidden", next !== STATE.PAUSED);
    gameOverMenu.classList.toggle("hidden", next !== STATE.GAME_OVER);
    if (victoryMenu) victoryMenu.classList.toggle("hidden", next !== STATE.VICTORY);
    if (next === STATE.PLAYING) { levelSelectMenu.classList.add("hidden"); settingsMenu.classList.add("hidden"); achievementsMenu.classList.add("hidden"); }
    hud.classList.toggle("hidden", next === STATE.MENU);
    syncTouchControls();
    hud.setAttribute("aria-hidden", String(next === STATE.MENU));
    canvas.classList.toggle("playing", next === STATE.PLAYING);
    if (next !== STATE.PLAYING) {
      keys.clear();
      pointer.active = false;
    }
  }

  function showBanner(title, subtitle, duration = 2.6) {
    banner = { title, subtitle, timer: duration, maxTimer: duration };
  }

  function getActiveLevel() {
    return config.LEVELS[math.clamp(currentLevelIdx, 0, config.LEVELS.length - 1)];
  }

  function resetGame(startLevel = 1, mode = null) {
    if (mode) gameMode = mode;
    currentLevelIdx = math.clamp(startLevel - 1, 0, config.LEVELS.length - 1);
    const lvl = getActiveLevel();
    currentTheme = lvl.theme;
    bestScore = storage.loadBestScore(gameMode);
    damageTaken = 0;
    levelDamageStart = 0;
    runTime = 0;
    cancelsUsed = 0;
    intercepts = 0;
    showBanner(
      gameMode === config.MODE.ENDLESS ? "ENDLESS CONSERVATORY" : `CHAMBER ${lvl.id}: ${lvl.name.toUpperCase()}`,
      gameMode === config.MODE.ENDLESS ? "Survive escalating interference waves" : lvl.subtitle
    );
    score = 0;
    wave = 1;
    combo = 0;
    maxCombo = 0;
    sporesCollected = 0;
    comboTimer = 0;
    shakeTime = 0;
    sporeTimer = 0.2;
    thornTimer = 1.0;

    crystal.hp = crystal.maxHp;
    crystal.hitFlash = 0;
    beam.angle = 0;
    beam.flashTimer = 0;
    beamDeflects = 0;
    interferometer.activeTimer = 0;
    interferometer.cooldown = 0;

    player.x = WIDTH / 2;
    player.y = HEIGHT / 2 + 88;
    player.invuln = 1.2;
    player.angle = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.vx = 0;
    player.vy = 0;
    player.trail = [];

    spores = [];
    thorns = [];
    powerUps = [];
    activeBuffs = { aegis: 0, overcharge: 0, magnet: 0, timedew: 0 };
    powerUpTimer = 11;
    activeBoss = null;
    spawnedBosses = new Set();
    particles = [];
    floatingTexts = [];
    hitstopTimer = 0;

    for (let i = 0; i < 4; i++) {
      spawnSpore();
    }

    updateHUD();
  }

  function startGame(startLevel = 1, mode = null) {
    const lvlNum = typeof startLevel === "number" ? startLevel : 1;
    audio.unlock();
    audio.playClick();
    resetGame(lvlNum, mode || gameMode);
    setState(STATE.PLAYING);
  }

  function spawnBossIfNeeded() {
    if (gameMode !== config.MODE.CAMPAIGN || activeBoss) return;
    const lvl = getActiveLevel();
    if (!lvl.bossId || spawnedBosses.has(lvl.bossId)) return;
    if (score >= lvl.targetScore - 80) {
      activeBoss = entities.createBoss(lvl.bossId);
      spawnedBosses.add(lvl.bossId);
      audio.playBossWarning();
      showBanner(activeBoss.name.toUpperCase(), "Use Spacebar Pulse to shatter its core!", 3.2);
    }
  }

  function damageBoss(amount, label = "") {
    if (!activeBoss) return;
    activeBoss.hp = Math.max(0, activeBoss.hp - amount);
    activeBoss.hitFlash = 0.25;
    addBurst(activeBoss.x, activeBoss.y, activeBoss.accent, 18, 220);
    if (label) addFloatingText(activeBoss.x, activeBoss.y - 38, `${label} -${amount}`, activeBoss.accent, 15);
    if (activeBoss.hp <= activeBoss.maxHp * 0.5 && activeBoss.phase === 1) {
      activeBoss.phase = 2;
      activeBoss.speed *= 1.32;
      activeBoss.fireInterval *= 0.78;
      showBanner(`${activeBoss.name.toUpperCase()} — ENRAGED`, "Wave frequency escalating!", 2.2);
    }
    if (activeBoss.hp <= 0) {
      const reward = activeBoss.scoreReward || 300;
      score += reward;
      bestScore = storage.saveBestScore(score, gameMode);
      addBurst(activeBoss.x, activeBoss.y, "#6ef0d2", 36, 280);
      addBurst(activeBoss.x, activeBoss.y, "#f4c95d", 24, 240);
      addFloatingText(activeBoss.x, activeBoss.y, `+${reward} DEFEATED!`, "#f4c95d", 20);
      audio.playLevelUp();
      hitstopTimer = 0.08;
      const defeatedId = activeBoss.id;
      activeBoss = null;
      maybeDropPowerUp(WIDTH / 2, 160, 1.0);
      if (defeatedId === "bramble_warden" && typeof unlockAchievement === "function") {
        unlockAchievement("warden_slayer");
      }
      updateHUD();
    }
  }

  function updateBoss(dt) {
    if (!activeBoss) return;
    if (activeBoss.hitFlash > 0) activeBoss.hitFlash = Math.max(0, activeBoss.hitFlash - dt);
    if (activeBoss.entering) {
      activeBoss.y += 95 * dt;
      if (activeBoss.y >= activeBoss.targetY) {
        activeBoss.y = activeBoss.targetY;
        activeBoss.entering = false;
      }
      return;
    }
    activeBoss.x += activeBoss.dir * activeBoss.speed * dt;
    if (activeBoss.x < 120) { activeBoss.x = 120; activeBoss.dir = 1; }
    if (activeBoss.x > WIDTH - 120) { activeBoss.x = WIDTH - 120; activeBoss.dir = -1; }
    activeBoss.fireTimer -= dt;
    if (activeBoss.fireTimer <= 0) {
      activeBoss.fireTimer = activeBoss.fireInterval;
      const count = activeBoss.phase === 2 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 0.24;
        const aim = Math.atan2(crystal.y - activeBoss.y, crystal.x - activeBoss.x) + spread;
        const spd = 155 + activeBoss.phase * 25;
        thorns.push({
          type: activeBoss.id === "eclipse_overgrowth" ? "blight" : "thorn",
          x: activeBoss.x,
          y: activeBoss.y + activeBoss.radius * 0.5,
          vx: Math.cos(aim) * spd,
          vy: Math.sin(aim) * spd,
          baseAngle: aim,
          phase: i * 1.4,
          r: 12,
          hp: 1,
          maxHp: 1,
          damage: 14,
          scoreValue: 6,
          rot: aim,
          rotSpeed: 4,
          color: activeBoss.color,
          stroke: activeBoss.accent
        });
      }
    }
    if (player.dashTimer > 0 && Math.hypot(player.x - activeBoss.x, player.y - activeBoss.y) < player.radius + activeBoss.radius) {
      player.dashTimer = 0;
      damageBoss(18, "STRIKE");
    }
  }

  function advanceChamberIfReady() {
    if (gameMode !== config.MODE.CAMPAIGN) return;
    if (typeof activeBoss !== "undefined" && activeBoss) return;
    const lvl = getActiveLevel();
    if (score < lvl.targetScore) return;
    if (lvl.bossId && (typeof spawnedBosses === "undefined" || !spawnedBosses.has(lvl.bossId))) {
      return;
    }
    if (!progress.completedLevels.includes(lvl.id)) {
      progress.completedLevels.push(lvl.id);
    }
    if (currentLevelIdx < config.LEVELS.length - 1) {
      currentLevelIdx += 1;
      const next = getActiveLevel();
      currentTheme = next.theme;
      progress.unlockedLevel = Math.max(progress.unlockedLevel, next.id);
      storage.saveProgress(progress);
      levelDamageStart = damageTaken;
      crystal.hp = Math.min(crystal.maxHp, crystal.hp + 15);
      audio.playLevelUp();
      showBanner(`CHAMBER ${next.id}: ${next.name.toUpperCase()}`, next.subtitle, 3.0);
      addBurst(crystal.x, crystal.y, next.theme.accent, 28, 250);
    } else {
      storage.saveProgress(progress);
      if (typeof triggerVictory === "function") triggerVictory();
    }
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
    activeBoss = null;
    powerUps = [];
    floatingTexts = [];
    banner.timer = 0;
    currentTheme = config.LEVELS[0].theme;
    setState(STATE.MENU);
  }

  function triggerGameOver() {
    bestScore = storage.saveBestScore(score, gameMode);
    const grade = math.computeGrade({ score, damageTaken, intercepts, victory: false });
    if (finalGrade) finalGrade.textContent = grade;
    finalScore.textContent = String(score);
    finalBest.textContent = String(bestScore);
    finalWave.textContent = gameMode === config.MODE.ENDLESS ? String(wave) : String(getActiveLevel().id);
    if (gameOverStats) {
      gameOverStats.textContent = `Spores: ${sporesCollected} • Intercepts: ${intercepts} • Max Combo: ${maxCombo} • Cancels: ${cancelsUsed} • Time: ${math.formatTime(runTime)}`;
    }
    announce(`Game Over. Final score ${score}, Grade ${grade}.`);
    updateHUD();
    setState(STATE.GAME_OVER);
  }

  function triggerVictory() {
    bestScore = storage.saveBestScore(score, config.MODE.CAMPAIGN);
    unlockAchievement("conservatory_champion");
    if (damageTaken - levelDamageStart === 0) unlockAchievement("flawless_chamber");
    const grade = math.computeGrade({ score, damageTaken, intercepts, victory: true });
    if (victoryGrade) victoryGrade.textContent = grade;
    if (victoryScore) victoryScore.textContent = String(score);
    if (victoryBest) victoryBest.textContent = String(bestScore);
    if (victoryTime) victoryTime.textContent = math.formatTime(runTime);
    if (victoryStats) {
      victoryStats.textContent = `Spores: ${sporesCollected} • Beam Deflects: ${beamDeflects} • Max Combo: ${maxCombo} • Cancels: ${cancelsUsed} • Damage: ${damageTaken}`;
    }
    announce(`Victory! All chambers preserved. Score ${score}, Grade ${grade}.`);
    updateHUD();
    setState(STATE.VICTORY);
  }

  function addFloatingText(x, y, text, color = "#eefaf5", size = 15) {
    if (floatingTexts.length > 32) floatingTexts.shift();
    floatingTexts.push({ x, y, text, color, size, life: 0.78, maxLife: 0.78, vy: -46 });
  }

  const MAX_PARTICLES = 180;
  function addBurst(x, y, color, count = 12, speed = 150) {
    const actualCount = userSettings.reducedMotion ? Math.max(3, Math.floor(count * 0.4)) : count;
    while (particles.length + actualCount > MAX_PARTICLES) particles.shift();
    for (let i = 0; i < actualCount; i++) {
      const a = (Math.PI * 2 * i) / actualCount + Math.random() * 0.4;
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
    const pad = 48;
    let x = pad + Math.random() * (WIDTH - pad * 2);
    let y = pad + Math.random() * (HEIGHT - pad * 2);
    if (Math.hypot(x - player.x, y - player.y) < 110) {
      x = WIDTH - x;
      y = HEIGHT - y;
    }
    if (Math.hypot(x - crystal.x, y - crystal.y) < 76) {
      y = y < HEIGHT / 2 ? Math.max(pad, y - 92) : Math.min(HEIGHT - 96, y + 92);
    }
    const types = Object.values(config.SPORE_TYPES);
    const def = math.weightedPick(types);
    spores.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 14,
      type: def.id,
      r: def.radius,
      value: def.value,
      heal: def.heal || 0,
      cooldownReduce: def.cooldownReduce || 0,
      comboBonus: def.comboBonus || 1,
      color: def.color,
      core: def.core || "#fffdf0",
      pulse: Math.random() * Math.PI * 2,
      life: def.life,
      maxLife: def.life
    });
  }

  function spawnThorn(forcedType = null) {
    let type = forcedType;
    const lvl = getActiveLevel();
    if (!type) {
      const pool = gameMode === config.MODE.ENDLESS
        ? (wave >= 5 ? ["thorn", "dart", "briar", "blight"] : wave >= 3 ? ["thorn", "dart", "briar"] : ["thorn", "dart"])
        : lvl.enemyPool;
      type = pool[Math.floor(Math.random() * pool.length)];
    }
    const speedBase = lvl.thornSpeedBase + (gameMode === config.MODE.ENDLESS ? wave * 10 : Math.floor((wave - 1) * 5));
    thorns.push(entities.createEnemy(type, crystal.x, crystal.y, speedBase));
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

  function triggerDash() {
    if (gameState !== STATE.PLAYING || player.dashCooldown > 0) return;
    player.dashTimer = 0.22;
    player.dashCooldown = player.dashCooldownMax;
    player.invuln = Math.max(player.invuln, 0.26);
    audio.playDash();
    addBurst(player.x, player.y, "#6ef0d2", 10, 140);
  }

  function maybeDropPowerUp(x, y, chance = 0.14) {
    if (powerUps.length >= 2 || Math.random() > chance) return;
    const p = entities.createPowerUp(x, y);
    if (p) powerUps.push(p);
  }

  function applyPowerUp(p) {
    audio.playPowerUp();
    addBurst(p.x, p.y, p.color, 18, 190);
    if (p.id === "mend") {
      crystal.hp = Math.min(crystal.maxHp, crystal.hp + (p.heal || 25));
      addFloatingText(crystal.x, crystal.y - 38, `+${p.heal || 25}% MEND`, p.color, 16);
      updateHUD();
      return;
    }
    activeBuffs[p.id] = Math.max(activeBuffs[p.id] || 0, p.duration || 6);
    addFloatingText(p.x, p.y - 16, p.label.toUpperCase(), p.color, 16);
  }

  function activateInterferometer() {
    if (gameState !== STATE.PLAYING || interferometer.cooldown > 0) return;

    cancelsUsed += 1;
    if (cancelsUsed === 1) unlockAchievement("first_cancel");
    interferometer.activeTimer = interferometer.duration;
    interferometer.cooldown = interferometer.cooldownMax * (activeBuffs.overcharge > 0 ? 0.5 : 1);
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

    if (activeBoss) {
      const dmg = activeBuffs.overcharge > 0 ? 48 : 34;
      damageBoss(dmg, "INTERFERENCE!");
    }
    if (canceled >= 3) hitstopTimer = 0.045;
    if (canceled > 0) {
      score += canceled * 10;
      addFloatingText(crystal.x, crystal.y - 46, `CANCELED x${canceled}!`, "#6ef0d2", 18);
      wave = 1 + Math.floor(score / 120);
      bestScore = storage.saveBestScore(score, gameMode);
      updateHUD();
    }

    // Center glowing cancellation burst
    audio.playCancel();
    addBurst(crystal.x, crystal.y, "#e8fff9", 26, 260);
    addBurst(crystal.x, crystal.y, "#4da8ff", 14, 210);
    addBurst(crystal.x, crystal.y, "#b45cff", 14, 210);
  }

  function updateGame(dt) {
    if (hitstopTimer > 0) { hitstopTimer = Math.max(0, hitstopTimer - dt); return; }
    runTime += dt;
    if (banner.timer > 0) banner.timer = Math.max(0, banner.timer - dt);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (crystal.hitFlash > 0) crystal.hitFlash = Math.max(0, crystal.hitFlash - dt);
    if (beam.flashTimer > 0) beam.flashTimer = Math.max(0, beam.flashTimer - dt);
    for (const k of Object.keys(activeBuffs)) {
      if (activeBuffs[k] > 0) activeBuffs[k] = Math.max(0, activeBuffs[k] - dt);
    }
    if (interferometer.activeTimer > 0) interferometer.activeTimer = Math.max(0, interferometer.activeTimer - dt);
    if (interferometer.cooldown > 0) { interferometer.cooldown = Math.max(0, interferometer.cooldown - dt); if (pulseFill) { const ready = 1 - math.clamp(interferometer.cooldown / interferometer.cooldownMax, 0, 1); pulseFill.style.width = `${Math.round(ready * 100)}%`; pulseFill.style.opacity = ready >= 0.99 ? "1" : "0.65"; } }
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

    const moveSpeed = player.speed * (player.dashTimer > 0 ? 2.15 : 1);
    const prevX = player.x;
    const prevY = player.y;
    if (dx !== 0 || dy !== 0) {
      pointer.active = false;
      const len = Math.hypot(dx, dy);
      player.x += (dx / len) * moveSpeed * dt;
      player.y += (dy / len) * moveSpeed * dt;
    } else if (pointer.active) {
      const tx = pointer.x - player.x;
      const ty = pointer.y - player.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 5) {
        const sens = Number(userSettings.pointerSensitivity) || 1.0;
        const step = Math.min(dist, moveSpeed * 1.2 * sens * dt);
        player.x += (tx / dist) * step;
        player.y += (ty / dist) * step;
      } else {
        pointer.active = false;
      }
    }
    if (Math.hypot(player.x - prevX, player.y - prevY) > 1.2 && !userSettings.reducedMotion) {
      player.trail.push({ x: prevX, y: prevY, life: 0.18, r: player.radius * (player.dashTimer > 0 ? 0.95 : 0.72) });
      if (player.trail.length > 14) player.trail.shift();
    }
    for (let i = player.trail.length - 1; i >= 0; i--) {
      player.trail[i].life -= dt;
      if (player.trail[i].life <= 0) player.trail.splice(i, 1);
    }

    const margin = player.radius + 8;
    player.x = Math.max(margin, Math.min(WIDTH - margin, player.x));
    player.y = Math.max(margin, Math.min(HEIGHT - margin, player.y));
    player.angle += dt * 1.8;

    const activeLvl = getActiveLevel();
    sporeTimer -= dt;
    if (sporeTimer <= 0 && spores.length < 7) {
      spawnSpore();
      sporeTimer = Math.max(0.7, activeLvl.sporeBaseInterval - (gameMode === config.MODE.ENDLESS ? wave * 0.03 : 0));
    }

    powerUpTimer -= dt;
    if (powerUpTimer <= 0 && powerUps.length < 2) {
      const pu = entities.createPowerUp(
        110 + Math.random() * (WIDTH - 220),
        110 + Math.random() * (HEIGHT - 230)
      );
      if (pu) powerUps.push(pu);
      powerUpTimer = 15 + Math.random() * 6;
    }

    for (let i = powerUps.length - 1; i >= 0; i--) {
      const p = powerUps[i];
      p.pulse += dt * 4;
      p.life -= dt;
      if (p.life <= 0) {
        powerUps.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - p.x, player.y - p.y) < player.radius + p.r + 6) {
        applyPowerUp(p);
        powerUps.splice(i, 1);
      }
    }

    thornTimer -= dt;
    if (thornTimer <= 0) {
      spawnThorn();
      const base = activeLvl.thornBaseInterval - (gameMode === config.MODE.ENDLESS ? wave * 0.045 : 0);
      thornTimer = Math.max(0.48, base * (activeBoss ? 1.45 : 1));
    }

    for (let i = spores.length - 1; i >= 0; i--) {
      const s = spores[i];
      s.pulse += dt * 4.2;
      if (activeBuffs.magnet > 0) {
        const mdx = player.x - s.x;
        const mdy = player.y - s.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist > 4 && mdist < 280) {
          s.x += (mdx / mdist) * 240 * dt;
          s.y += (mdy / mdist) * 240 * dt;
        }
      }
      s.x = math.clamp(s.x + (s.vx || 0) * dt, 34, WIDTH - 34);
      s.y = math.clamp(s.y + (s.vy || 0) * dt, 34, HEIGHT - 92);
      s.life -= dt;
      if (s.life <= 0) {
        spores.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - s.x, player.y - s.y) < player.radius + s.r + 5) {
        combo += (s.comboBonus || 1);
        if (combo > maxCombo) maxCombo = combo;
        if (combo >= 12) unlockAchievement("combo_12");
        sporesCollected += 1;
        if (sporesCollected >= 40) unlockAchievement("spore_collector");
        comboTimer = 3.1;
        const mult = Math.min(5, 1 + Math.floor(combo / 4));
        const gained = s.value * mult;
        score += gained;
        addFloatingText(s.x, s.y - 8, mult > 1 ? `+${gained} x${mult}` : `+${gained}`, s.color, mult > 1 ? 16 : 14);
        wave = 1 + Math.floor(score / 120);
        if (s.heal > 0 && crystal.hp < crystal.maxHp) {
          crystal.hp = Math.min(crystal.maxHp, crystal.hp + s.heal);
          addFloatingText(crystal.x, crystal.y - 34, `+${s.heal}% HP`, "#6ef0d2", 13);
        }
        if (s.cooldownReduce > 0 && interferometer.cooldown > 0) {
          interferometer.cooldown = Math.max(0, interferometer.cooldown - s.cooldownReduce);
          addFloatingText(s.x, s.y - 24, "PULSE +", "#5bb4ff", 12);
        }
        bestScore = storage.saveBestScore(score, gameMode);
        audio.playSpore(combo, s.value >= 25);
        addBurst(s.x, s.y, s.color, 14, 170);
        spores.splice(i, 1);
        updateHUD();
      }
    }

    for (let i = thorns.length - 1; i >= 0; i--) {
      const t = thorns[i];
      const slowFactor = activeBuffs.timedew > 0 ? 0.5 : 1;
      if (t.type === "blight") {
        t.phase = (t.phase || 0) + dt * 4.2 * slowFactor;
        const perp = t.baseAngle + Math.PI / 2;
        const sway = Math.sin(t.phase) * 72;
        t.x += (t.vx + Math.cos(perp) * sway) * dt * slowFactor;
        t.y += (t.vy + Math.sin(perp) * sway) * dt * slowFactor;
      } else {
        t.x += t.vx * dt * slowFactor;
        t.y += t.vy * dt * slowFactor;
      }
      t.rot += t.rotSpeed * dt;

      if (t.x < -60 || t.x > WIDTH + 60 || t.y < -60 || t.y > HEIGHT + 60) {
        thorns.splice(i, 1);
        continue;
      }

      // Tilted brass beam physically deflects and shatters shadow thorns
      const beamSeg = math.getBeamEndpoints(crystal.x, crystal.y + beam.yOffset, beam.halfW, beam.angle);
      const beamHit = math.distanceToSegment(t.x, t.y, beamSeg.x1, beamSeg.y1, beamSeg.x2, beamSeg.y2);
      if (beamHit.distance < t.r + 7) {
        score += 8;
        beamDeflects += 1;
        if (beamDeflects >= 10) unlockAchievement("beam_deflect_10");
        intercepts += 1;
        addFloatingText(beamHit.cx, beamHit.cy - 10, "+8 DEFLECT", "#f4c95d", 13);
        beam.flashTimer = 0.22;
        wave = 1 + Math.floor(score / 120);
        bestScore = storage.saveBestScore(score, gameMode);
        audio.playBeamDeflect();
        addBurst(beamHit.cx, beamHit.cy, "#f4c95d", 10, 180);
        addBurst(beamHit.cx, beamHit.cy, "#6ef0d2", 6, 140);
        thorns.splice(i, 1);
        updateHUD();
        continue;
      }

      // Player prism intercepts and shatters enemies to protect the crystal
      const hitRadius = player.radius + t.r + (player.dashTimer > 0 ? 10 : 3);
      if (Math.hypot(player.x - t.x, player.y - t.y) < hitRadius) {
        if ((t.hp || 1) > 1 && player.dashTimer <= 0) {
          t.hp -= 1;
          t.vx *= -0.7;
          t.vy *= -0.7;
          audio.playShatter(true);
          addBurst(t.x, t.y, "#ff8fa3", 8, 120);
          addFloatingText(t.x, t.y - 12, "CRACK!", "#ff9bb5", 13);
          continue;
        }
        const pts = t.scoreValue || 6;
        score += pts;
        intercepts += 1;
        wave = 1 + Math.floor(score / 120);
        addFloatingText(t.x, t.y - 6, `+${pts}`, t.stroke || "#6ef0d2", 13);
        bestScore = storage.saveBestScore(score, gameMode);
        audio.playShatter(t.type === "briar");
        addBurst(t.x, t.y, t.color || "#6ef0d2", 12, 165);
        maybeDropPowerUp(t.x, t.y, t.type === "briar" ? 0.3 : 0.1);
        thorns.splice(i, 1);
        updateHUD();
        continue;
      }

      // Enemy hits the central crystal payload
      if (Math.hypot(crystal.x - t.x, crystal.y - t.y) < crystal.radius + t.r - 4) {
        if (activeBuffs.aegis > 0) {
          audio.playBeamDeflect();
          addBurst(t.x, t.y, "#6ef0d2", 14, 170);
          addFloatingText(crystal.x, crystal.y - 42, "SHIELDED", "#6ef0d2", 13);
          thorns.splice(i, 1);
          continue;
        }
        const dmg = t.damage || 18;
        damageTaken += dmg;
        crystal.hp = Math.max(0, crystal.hp - dmg);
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
    spawnBossIfNeeded();
    updateBoss(dt);
    advanceChamberIfReady();
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function drawBackground() {
    const theme = typeof currentTheme !== "undefined" ? currentTheme : rendererMod.DEFAULT_THEME;
    const reduced = Boolean(userSettings.reducedMotion);
    rendererMod.drawConservatoryGlass(ctx, WIDTH, HEIGHT, elapsed, theme, reduced);
    rendererMod.drawBrassRings(ctx, WIDTH, HEIGHT, elapsed, reduced);
    rendererMod.drawHangingVines(ctx, elapsed, reduced);
    rendererMod.drawLabDecorations(ctx, WIDTH, HEIGHT, elapsed, reduced);

    for (const m of ambientMotes) {
      ctx.fillStyle = `hsla(${m.hue}, 82%, 76%, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPowerUp(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const pulse = 1 + Math.sin(p.pulse) * 0.12;
    ctx.scale(pulse, pulse);
    const alpha = p.life < 2.5 ? 0.5 + 0.5 * Math.abs(Math.sin(elapsed * 12)) : 1;
    ctx.globalAlpha = alpha;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r * 2.1);
    glow.addColorStop(0, p.color);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0e2b26";
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -p.r);
    ctx.lineTo(p.r, 0);
    ctx.lineTo(0, p.r);
    ctx.lineTo(-p.r, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fffdf6";
    ctx.font = "700 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.symbol || "★", 0, 1);
    ctx.restore();
  }

  function drawBoss() {
    if (!activeBoss) return;
    const b = activeBoss;
    ctx.save();
    ctx.translate(b.x, b.y);
    const pulse = 1 + Math.sin(elapsed * 4.5) * 0.05;
    const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, b.radius * 2.2);
    aura.addColorStop(0, b.hitFlash > 0 ? "rgba(255,255,255,0.65)" : b.accent);
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.rotate(elapsed * (b.phase === 2 ? 0.9 : 0.45));
    ctx.scale(pulse, pulse);
    const petals = b.id === "eclipse_overgrowth" ? 12 : 8;
    ctx.fillStyle = b.hitFlash > 0 ? "#ffffff" : b.color;
    ctx.strokeStyle = b.accent;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < petals * 2; i++) {
      const r = i % 2 === 0 ? b.radius : b.radius * 0.58;
      const a = (Math.PI * i) / petals;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#162d2a";
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.phase === 2 ? "#ffe066" : b.accent;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Boss HP bar at top of canvas
    ctx.save();
    const bw = 360;
    const bx = WIDTH / 2 - bw / 2;
    const by = 18;
    ctx.fillStyle = "rgba(7, 22, 19, 0.86)";
    ctx.strokeStyle = "#d4af5a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx - 10, by - 4, bw + 20, 38, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = b.accent;
    ctx.font = "700 11px \"Segoe UI\", system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(b.name.toUpperCase(), bx, by + 10);
    ctx.fillStyle = "#eefaf5";
    ctx.textAlign = "right";
    ctx.fillText(`${Math.ceil(b.hp)} / ${b.maxHp}`, bx + bw, by + 10);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(bx, by + 18, bw, 9, 999);
    ctx.fill();
    const ratio = math.clamp(b.hp / b.maxHp, 0, 1);
    const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    barGrad.addColorStop(0, b.color);
    barGrad.addColorStop(1, b.accent);
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by + 18, bw * ratio, 9, 999);
    ctx.fill();
    ctx.restore();
  }

  function drawBanner() {
    if (banner.timer <= 0) return;
    const progressRatio = banner.timer / banner.maxTimer;
    const alpha = progressRatio > 0.8 ? (1 - progressRatio) / 0.2 : Math.min(1, progressRatio / 0.25);
    ctx.save();
    ctx.globalAlpha = math.clamp(alpha, 0, 1);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(7, 22, 19, 0.78)";
    ctx.strokeStyle = "rgba(244, 201, 93, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(WIDTH / 2 - 210, 74, 420, 62, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4c95d";
    ctx.font = "800 18px \"Segoe UI\", system-ui, sans-serif";
    ctx.fillText(banner.title, WIDTH / 2, 100);
    ctx.fillStyle = "#cdebe2";
    ctx.font = "500 13px \"Segoe UI\", system-ui, sans-serif";
    ctx.fillText(banner.subtitle, WIDTH / 2, 121);
    ctx.restore();
  }

  function drawChamberProgressBar() {
    if (gameMode !== config.MODE.CAMPAIGN) return;
    const lvl = getActiveLevel();
    const prevTarget = currentLevelIdx > 0 ? config.LEVELS[currentLevelIdx - 1].targetScore : 0;
    const span = Math.max(1, lvl.targetScore - prevTarget);
    const ratio = math.clamp((score - prevTarget) / span, 0, 1);
    const bw = 280;
    const bx = WIDTH / 2 - bw / 2;
    const by = HEIGHT - 22;
    ctx.save();
    ctx.fillStyle = "rgba(6, 20, 18, 0.72)";
    ctx.strokeStyle = "rgba(244, 201, 93, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 8, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lvl.theme.accent;
    ctx.beginPath();
    ctx.roundRect(bx + 1, by + 1, Math.max(0, (bw - 2) * ratio), 6, 999);
    ctx.fill();
    ctx.restore();
  }

  function drawActiveBuffBadges() {
    const entries = Object.entries(activeBuffs).filter(([, t]) => t > 0);
    if (entries.length === 0) return;
    ctx.save();
    entries.forEach(([key, rem], idx) => {
      const def = config.POWERUP_TYPES[key] || { label: key, color: "#6ef0d2", symbol: "★" };
      const x = 16;
      const y = 16 + idx * 30;
      ctx.fillStyle = "rgba(8, 24, 21, 0.82)";
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, 138, 24, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`${def.symbol} ${def.label}`, x + 10, y + 12);
      ctx.fillStyle = "#eefaf5";
      ctx.textAlign = "right";
      ctx.fillText(`${rem.toFixed(1)}s`, x + 128, y + 12);
    });
    ctx.restore();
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

    const fadeAlpha = s.life < 2.2 ? (0.45 + 0.55 * Math.abs(Math.sin(elapsed * 12))) : 1;
    ctx.globalAlpha = fadeAlpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(0, 0, s.r + Math.sin(s.pulse) * 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = s.core || "#fffdf0";
    ctx.beginPath();
    ctx.arc(-s.r * 0.25, -s.r * 0.25, s.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawThorn(t) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.rot);

    if (t.type === "dart") {
      ctx.fillStyle = "rgba(255, 159, 67, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.color || "#ff9f43";
      ctx.strokeStyle = t.stroke || "#ffe2b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(t.r + 5, 0);
      ctx.lineTo(-t.r, -t.r * 0.72);
      ctx.lineTo(-t.r * 0.55, 0);
      ctx.lineTo(-t.r, t.r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (t.type === "briar") {
      ctx.fillStyle = "rgba(155, 35, 67, 0.3)";
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = (t.hp || 1) > 1 ? "#9b2343" : "#e84a5f";
      ctx.strokeStyle = (t.hp || 1) > 1 ? "#ffcfdf" : "#ff8fa3";
      ctx.lineWidth = (t.hp || 1) > 1 ? 2.6 : 1.6;
      ctx.beginPath();
      const spikes = 8;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? t.r : t.r * 0.62;
        const a = (Math.PI * i) / spikes;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (t.type === "blight") {
      ctx.fillStyle = "rgba(168, 85, 247, 0.28)";
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#a855f7";
      ctx.strokeStyle = "#e9d5ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, t.r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fdf4ff";
      ctx.beginPath();
      ctx.arc(-3, -3, t.r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.fillStyle = "rgba(255, 107, 122, 0.22)";
    ctx.beginPath();
    ctx.arc(0, 0, t.r + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.color || "#e84a5f";
    ctx.strokeStyle = t.stroke || "#ffb3bc";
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

    if (activeBuffs.aegis > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(110, 240, 210, 0.78)";
      ctx.fillStyle = "rgba(110, 240, 210, 0.12)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, crystal.radius + 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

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

    // Ornate brass pedestal base under crystal
    ctx.fillStyle = "#4d3c1b";
    ctx.strokeStyle = "#d4af5a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-26, 54);
    ctx.lineTo(26, 54);
    ctx.lineTo(18, 42);
    ctx.lineTo(-18, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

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
    ctx.strokeStyle = isHit ? "#ff8fa3" : (beam.flashTimer > 0 ? "#ffe9a8" : "#6ef0d2");
    ctx.lineWidth = beam.flashTimer > 0 ? 4 : 2;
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
    for (const tr of player.trail) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, tr.life / 0.18) * 0.32;
      ctx.fillStyle = player.dashTimer > 0 ? "#f4c95d" : "#6ef0d2";
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * (tr.life / 0.18), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.dashCooldown > 0) {
      const ready = 1 - math.clamp(player.dashCooldown / player.dashCooldownMax, 0, 1);
      ctx.strokeStyle = "rgba(244, 201, 93, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ready);
      ctx.stroke();
    }

    if (activeBuffs.magnet > 0) {
      ctx.strokeStyle = "rgba(91, 180, 255, 0.36)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 24 + Math.sin(elapsed * 5) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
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

  function drawFloatingTexts() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ft of floatingTexts) {
      const alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${ft.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(6, 20, 18, 0.72)";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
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
    if (shakeTime > 0 && userSettings.screenShake && !userSettings.reducedMotion) {
      const sx = (Math.random() - 0.5) * shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    drawBackground();
    if (activeBuffs.timedew > 0) {
      ctx.fillStyle = "rgba(160, 110, 255, 0.08)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    drawInterferometerDevices();
    drawCrystalPayload();

    if (gameState !== STATE.MENU) {
      for (const s of spores) drawSpore(s);
      for (const p of powerUps) drawPowerUp(p);
      for (const t of thorns) drawThorn(t);
      drawBoss();
      drawPlayer();
      drawParticles();
      drawFloatingTexts();
      drawActiveBuffBadges();
      drawChamberProgressBar();
      drawBanner();
    }

    ctx.restore();
  }

  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    const dt = Number.isFinite(rawDt) ? math.clamp(rawDt, 0, 0.05) : 0.016;
    lastTime = now;
    elapsed += dt;

    updateAmbient(dt);
    if (gameState === STATE.MENU && !userSettings.reducedMotion) {
      beam.angle = Math.sin(elapsed * 0.6) * 0.14;
      crystal.hitFlash = 0;
    }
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
    if (!rect.width || !rect.height) return;
    pointer.x = math.clamp(((clientX - rect.left) / rect.width) * WIDTH, 0, WIDTH);
    pointer.y = math.clamp(((clientY - rect.top) / rect.height) * HEIGHT, 0, HEIGHT);
    pointer.active = true;
  }

  window.addEventListener("blur", () => {
    keys.clear();
    pointer.active = false;
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    triggerDash();
  });

  canvas.addEventListener("mousemove", (e) => {
    if (gameState === STATE.PLAYING) updatePointer(e.clientX, e.clientY);
  });

  canvas.addEventListener("touchmove", (e) => {
    if (gameState === STATE.PLAYING && e.touches[0]) {
      e.preventDefault();
      updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  canvas.addEventListener("touchend", () => {
    pointer.active = false;
  });

  window.addEventListener("pointerdown", () => { audio.unlock(); }, { once: true });

  window.addEventListener("keydown", (e) => {
    audio.unlock();
    const isButton = e.target && (e.target.tagName === "BUTTON" || e.target.tagName === "INPUT" || e.target.tagName === "SELECT");
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code) || (e.code === "Space" && !isButton)) {
      e.preventDefault();
    }
    if (e.code === "KeyM") {
      audio.unlock();
      userSettings.muted = audio.toggleMute();
      storage.saveSettings(userSettings);
      syncMuteUI();
      return;
    }
    if (e.code === "Escape") {
      if (!settingsMenu.classList.contains("hidden")) { closeSettings(); return; }
      if (!levelSelectMenu.classList.contains("hidden")) { levelSelectMenu.classList.add("hidden"); mainMenu.classList.remove("hidden"); return; }
      if (!achievementsMenu.classList.contains("hidden")) { achievementsMenu.classList.add("hidden"); mainMenu.classList.remove("hidden"); return; }
      togglePause();
      return;
    }
    if (e.code === "KeyP") {
      togglePause();
      return;
    }
    if (e.code === "KeyR" && gameState === STATE.PAUSED) {
      startGame(gameMode === config.MODE.ENDLESS ? 1 : getActiveLevel().id, gameMode);
      return;
    }
    if (e.code === "Enter" && gameState === STATE.GAME_OVER) {
      startGame(1, gameMode);
      return;
    }
    if (e.code === "Space") {
      activateInterferometer();
      return;
    }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      triggerDash();
      return;
    }
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", () => startGame(1, config.MODE.CAMPAIGN));
  endlessBtn.addEventListener("click", () => startGame(1, config.MODE.ENDLESS));
  levelsBtn.addEventListener("click", () => { audio.unlock(); audio.playClick(); renderLevelGrid(); mainMenu.classList.add("hidden"); levelSelectMenu.classList.remove("hidden"); });
  levelBackBtn.addEventListener("click", () => { audio.playClick(); levelSelectMenu.classList.add("hidden"); mainMenu.classList.remove("hidden"); });
  settingsBtn.addEventListener("click", () => { audio.unlock(); audio.playClick(); openSettings(STATE.MENU); });
  pauseSettingsBtn.addEventListener("click", () => { audio.playClick(); openSettings(STATE.PAUSED); });
  settingsCloseBtn.addEventListener("click", () => { audio.playClick(); closeSettings(); });
  pauseRestartBtn.addEventListener("click", () => startGame(gameMode === config.MODE.ENDLESS ? 1 : getActiveLevel().id, gameMode));
  achievementsBtn.addEventListener("click", () => { audio.unlock(); audio.playClick(); renderAchievementsGrid(); mainMenu.classList.add("hidden"); achievementsMenu.classList.remove("hidden"); });
  achBackBtn.addEventListener("click", () => { audio.playClick(); achievementsMenu.classList.add("hidden"); mainMenu.classList.remove("hidden"); });
  victoryEndlessBtn.addEventListener("click", () => startGame(1, config.MODE.ENDLESS));
  victoryMenuBtn.addEventListener("click", () => { audio.playClick(); goToMenu(); });
  restartBtn.addEventListener("click", () => startGame(1, gameMode));

  function updateSetting(key, val) {
    userSettings[key] = val;
    storage.saveSettings(userSettings);
    audio.setSettings(userSettings);
    syncMuteUI();
    syncTouchControls();
  }
  masterVolInput.addEventListener("input", (e) => updateSetting("masterVolume", Number(e.target.value)));
  sfxVolInput.addEventListener("input", (e) => updateSetting("sfxVolume", Number(e.target.value)));
  ambientVolInput.addEventListener("input", (e) => updateSetting("ambientVolume", Number(e.target.value)));
  sensitivityInput.addEventListener("input", (e) => updateSetting("pointerSensitivity", Number(e.target.value)));
  muteToggleInput.addEventListener("change", (e) => updateSetting("muted", Boolean(e.target.checked)));
  shakeToggleInput.addEventListener("change", (e) => updateSetting("screenShake", Boolean(e.target.checked)));
  motionToggleInput.addEventListener("change", (e) => updateSetting("reducedMotion", Boolean(e.target.checked)));
  touchModeSelect.addEventListener("change", (e) => updateSetting("touchControls", e.target.value));
  resetScoresBtn.addEventListener("click", () => {
    storage.resetScores();
    bestScore = 0;
    updateHUD();
    audio.playClick();
  });

  function bindHoldButton(btn, keyCode) {
    if (!btn) return;
    const down = (e) => { e.preventDefault(); keys.add(keyCode); };
    const up = (e) => { e.preventDefault(); keys.delete(keyCode); };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointerleave", up);
    btn.addEventListener("pointercancel", up);
  }
  bindHoldButton(touchTiltLeft, "ArrowLeft");
  bindHoldButton(touchTiltRight, "ArrowRight");
  touchDash.addEventListener("pointerdown", (e) => { e.preventDefault(); triggerDash(); });
  touchPulse.addEventListener("pointerdown", (e) => { e.preventDefault(); activateInterferometer(); });
  window.addEventListener("resize", syncTouchControls);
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

