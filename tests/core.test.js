const test = require("node:test");
const assert = require("node:assert/strict");

const config = require("../js/config.js");
const math = require("../js/math.js");
const storage = require("../js/storage.js");
const state = require("../js/state.js");
const entities = require("../js/entities.js");

function createMemoryStore() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test("config defines 6 ordered chambers with valid themes and boss links", () => {
  assert.equal(config.LEVELS.length, 6);
  let prevTarget = 0;
  for (let i = 0; i < config.LEVELS.length; i++) {
    const lvl = config.LEVELS[i];
    assert.equal(lvl.id, i + 1);
    assert.ok(lvl.targetScore > prevTarget, `Chamber ${lvl.id} target must increase`);
    prevTarget = lvl.targetScore;
    assert.ok(lvl.theme && lvl.theme.sky0 && lvl.theme.accent);
    if (lvl.bossId) {
      assert.ok(config.BOSS_DEFS[lvl.bossId], `Missing boss def: ${lvl.bossId}`);
    }
  }
});

test("math utilities clamp, lerp, formatTime, and computeGrade accurately", () => {
  assert.equal(math.clamp(15, 0, 10), 10);
  assert.equal(math.clamp(-5, 0, 10), 0);
  assert.equal(math.lerp(0, 100, 0.25), 25);
  assert.equal(math.formatTime(0), "0:00");
  assert.equal(math.formatTime(125), "2:05");
  assert.equal(math.computeGrade({ score: 2900, damageTaken: 0, intercepts: 60, victory: true }), "S");
  assert.equal(math.computeGrade({ score: 120, damageTaken: 160, intercepts: 2, victory: false }), "D");
});

test("beam endpoints and distanceToSegment detect hits correctly", () => {
  const seg = math.getBeamEndpoints(450, 346, 240, 0);
  assert.equal(seg.x1, 210);
  assert.equal(seg.x2, 690);
  const onBeam = math.distanceToSegment(450, 346, seg.x1, seg.y1, seg.x2, seg.y2);
  assert.ok(onBeam.distance < 0.001);
  const offBeam = math.distanceToSegment(450, 300, seg.x1, seg.y1, seg.x2, seg.y2);
  assert.equal(Math.round(offBeam.distance), 46);
});

test("storage safely persists scores, settings, progress, and achievements", () => {
  const store = createMemoryStore();
  assert.equal(storage.loadBestScore("campaign", store), 0);
  assert.equal(storage.saveBestScore(250, "campaign", store), 250);
  assert.equal(storage.saveBestScore(120, "campaign", store), 250);
  assert.equal(storage.saveBestScore(400, "endless", store), 400);
  assert.equal(storage.loadBestScore("campaign", store), 250);
  assert.equal(storage.loadBestScore("endless", store), 400);

  const savedSettings = storage.saveSettings({ muted: true, masterVolume: 0.4 }, store);
  assert.equal(savedSettings.muted, true);
  assert.equal(storage.loadSettings(store).masterVolume, 0.4);

  const prog = storage.saveProgress({ unlockedLevel: 3, completedLevels: [1, 2, 2] }, store);
  assert.equal(prog.unlockedLevel, 3);
  assert.deepEqual(prog.completedLevels, [1, 2]);

  storage.saveAchievements(["first_cancel", "first_cancel", "combo_12"], store);
  assert.deepEqual(storage.loadAchievements(store), ["first_cancel", "combo_12"]);

  storage.resetScores(store);
  assert.equal(storage.loadBestScore("campaign", store), 0);
  assert.equal(storage.loadBestScore("endless", store), 0);
});

test("storage survives corrupt JSON without throwing", () => {
  const store = createMemoryStore();
  store.setItem(config.STORAGE_KEYS.SETTINGS, "{bad json");
  const s = storage.loadSettings(store);
  assert.equal(s.masterVolume, config.DEFAULT_SETTINGS.masterVolume);
});

test("state machine enforces valid transitions", () => {
  const seen = [];
  const fsm = state.createStateMachine(config.STATE.MENU, (next, prev) => seen.push([prev, next]));
  assert.equal(fsm.transition(config.STATE.PAUSED), false);
  assert.equal(fsm.transition(config.STATE.PLAYING), true);
  assert.equal(fsm.transition(config.STATE.PAUSED), true);
  assert.equal(fsm.transition(config.STATE.PLAYING), true);
  assert.equal(fsm.transition(config.STATE.VICTORY), true);
  assert.equal(fsm.transition(config.STATE.MENU), true);
  assert.equal(seen.length, 5);
});

test("entities create valid enemies, power-ups, and bosses", () => {
  for (const type of ["thorn", "dart", "briar", "blight"]) {
    const e = entities.createEnemy(type, 450, 300, 120, () => 0.4);
    assert.equal(e.type, type);
    assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y));
    assert.ok(e.hp >= 1 && e.damage > 0);
  }
  const briar = entities.createEnemy("briar", 450, 300, 120, () => 0.2);
  assert.equal(briar.hp, 2);

  const pu = entities.createPowerUp(200, 200, "aegis");
  assert.equal(pu.id, "aegis");
  assert.ok(pu.duration > 0);

  const boss = entities.createBoss("eclipse_overgrowth");
  assert.equal(boss.id, "eclipse_overgrowth");
  assert.ok(boss.hp > 200);
});
