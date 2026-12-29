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

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const BEST_KEY = "herbarium_interferometer_best";

  const STATE = {
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    GAME_OVER: "gameover"
  };

  let gameState = STATE.MENU;
  let score = 0;
  let bestScore = Number(localStorage.getItem(BEST_KEY)) || 0;
  let wave = 1;
  let lives = 3;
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
    livesValue.textContent = String(lives);
  }

  function setState(next) {
    gameState = next;
    mainMenu.classList.toggle("hidden", next !== STATE.MENU);
    pauseMenu.classList.toggle("hidden", next !== STATE.PAUSED);
    gameOverMenu.classList.toggle("hidden", next !== STATE.GAME_OVER);
    hud.classList.toggle("hidden", next === STATE.MENU);
    hud.setAttribute("aria-hidden", String(next === STATE.MENU));
  }

  function resetGame() {
    score = 0;
    wave = 1;
    lives = 3;
    combo = 0;
    comboTimer = 0;
    shakeTime = 0;
    sporeTimer = 0.2;
    thornTimer = 1.0;

    player.x = WIDTH / 2;
    player.y = HEIGHT / 2;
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
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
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

    const aimAngle = Math.atan2(player.y - y, player.x - x) + (Math.random() - 0.5) * 0.55;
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

  function updateGame(dt) {
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;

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
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem(BEST_KEY, String(bestScore));
        }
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

      if (player.invuln <= 0 && Math.hypot(player.x - t.x, player.y - t.y) < player.radius + t.r - 4) {
        lives -= 1;
        combo = 0;
        player.invuln = 1.4;
        shakeTime = 0.28;
        shakeIntensity = 8;
        addBurst(player.x, player.y, "#ff6b7a", 20, 210);
        thorns.splice(i, 1);
        updateHUD();

        if (lives <= 0) {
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

  function drawBackground() {
    const grad = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.45,
      40,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.65
    );
    grad.addColorStop(0, "#12342c");
    grad.addColorStop(1, "#06110f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.strokeStyle = "rgba(110, 240, 210, 0.08)";
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 4; i++) {
      const r = 110 + i * 95 + Math.sin(elapsed * 0.9 + i) * 14;
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    for (const m of ambientMotes) {
      ctx.fillStyle = `hsla(${m.hue}, 78%, 72%, ${m.alpha})`;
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

    if (gameState !== STATE.MENU) {
      for (const s of spores) drawSpore(s);
      for (const t of thorns) drawThorn(t);
      drawPlayer();
      drawParticles();
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    updateAmbient(dt);
    if (gameState === STATE.PLAYING) {
      updateGame(dt);
    }
    render();

    requestAnimationFrame(loop);
  }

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
    keys.add(e.code);
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", togglePause);
  pauseMenuBtn.addEventListener("click", goToMenu);
  menuBtn.addEventListener("click", goToMenu);

  initAmbientMotes();
  updateHUD();
  setState(STATE.MENU);
  lastTime = performance.now();
  requestAnimationFrame(loop);
})();

