((root, factory) => {
  const api = factory(
    typeof require === "function" ? require("./config.js") : (root.Herbarium && root.Herbarium.config)
  );
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.entities = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (config) => {
  const WIDTH = (config && config.WIDTH) || 900;
  const HEIGHT = (config && config.HEIGHT) || 600;

  function randomEdgeSpawn(rng = Math.random) {
    const edge = Math.floor(rng() * 4);
    if (edge === 0) return { x: rng() * WIDTH, y: -26, edge };
    if (edge === 1) return { x: WIDTH + 26, y: rng() * (HEIGHT - 60), edge };
    if (edge === 2) return { x: rng() * WIDTH, y: HEIGHT + 26, edge };
    return { x: -26, y: rng() * (HEIGHT - 60), edge };
  }

  function createEnemy(type, targetX, targetY, speedBase = 115, rng = Math.random) {
    const spawn = randomEdgeSpawn(rng);
    const aimAngle = Math.atan2(targetY - spawn.y, targetX - spawn.x) + (rng() - 0.5) * 0.22;

    if (type === "dart") {
      const speed = speedBase * 1.48 + rng() * 25;
      return {
        type: "dart",
        x: spawn.x,
        y: spawn.y,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        r: 10,
        hp: 1,
        maxHp: 1,
        damage: 14,
        scoreValue: 9,
        rot: aimAngle,
        rotSpeed: 0,
        color: "#ff9f43",
        stroke: "#ffe2b8"
      };
    }

    if (type === "briar") {
      const speed = speedBase * 0.78 + rng() * 18;
      return {
        type: "briar",
        x: spawn.x,
        y: spawn.y,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        r: 19,
        hp: 2,
        maxHp: 2,
        damage: 26,
        scoreValue: 18,
        rot: rng() * Math.PI * 2,
        rotSpeed: (rng() - 0.5) * 2.2,
        color: "#9b2343",
        stroke: "#ff8fa3"
      };
    }

    if (type === "blight") {
      const speed = speedBase * 0.92 + rng() * 20;
      return {
        type: "blight",
        x: spawn.x,
        y: spawn.y,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        baseAngle: aimAngle,
        speed,
        phase: rng() * Math.PI * 2,
        r: 14,
        hp: 1,
        maxHp: 1,
        damage: 18,
        scoreValue: 14,
        rot: 0,
        rotSpeed: 3.2,
        color: "#a855f7",
        stroke: "#e9d5ff"
      };
    }

    const speed = speedBase + rng() * 38;
    return {
      type: "thorn",
      x: spawn.x,
      y: spawn.y,
      vx: Math.cos(aimAngle) * speed,
      vy: Math.sin(aimAngle) * speed,
      r: 13 + rng() * 4,
      hp: 1,
      maxHp: 1,
      damage: 18,
      scoreValue: 6,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 4.5,
      color: "#e84a5f",
      stroke: "#ffb3bc"
    };
  }

  function createPowerUp(x, y, forceId = null, rng = Math.random) {
    const defs = Object.values((config && config.POWERUP_TYPES) || {});
    if (defs.length === 0) return null;
    const def = forceId ? defs.find((d) => d.id === forceId) || defs[0] : defs[Math.floor(rng() * defs.length)];
    return {
      id: def.id,
      label: def.label,
      color: def.color,
      symbol: def.symbol,
      duration: def.duration || 0,
      heal: def.heal || 0,
      x: Math.max(54, Math.min(WIDTH - 54, x)),
      y: Math.max(54, Math.min(HEIGHT - 104, y)),
      r: 15,
      life: 11,
      pulse: rng() * Math.PI * 2
    };
  }

  function createBoss(bossId) {
    const defs = (config && config.BOSS_DEFS) || {};
    const def = defs[bossId];
    if (!def) return null;
    return {
      id: def.id,
      name: def.name,
      subtitle: def.subtitle,
      x: WIDTH / 2,
      y: -70,
      targetY: def.orbitY,
      radius: def.radius,
      hp: def.maxHp,
      maxHp: def.maxHp,
      speed: def.speed,
      fireTimer: 1.8,
      fireInterval: def.fireInterval,
      phase: 1,
      dir: 1,
      hitFlash: 0,
      color: def.color,
      accent: def.accent,
      scoreReward: def.scoreReward,
      entering: true
    };
  }

  return {
    randomEdgeSpawn,
    createEnemy,
    createPowerUp,
    createBoss
  };
});
