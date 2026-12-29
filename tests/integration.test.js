const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const config = require("../js/config.js");
const audio = require("../js/audio.js");
const math = require("../js/math.js");

const root = path.resolve(__dirname, "..");

test("index.html loads modules in deterministic dependency order before script.js", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, [
    "js/config.js",
    "js/math.js",
    "js/storage.js",
    "js/state.js",
    "js/audio.js",
    "js/renderer.js",
    "js/entities.js",
    "script.js"
  ]);
});

test("every getElementById referenced by script.js exists in index.html", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "script.js"), "utf8");
  const htmlIds = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const refIds = [...js.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(refIds.length >= 40, "Expected comprehensive DOM bindings");
  for (const id of refIds) {
    assert.ok(htmlIds.has(id), `Missing DOM element #${id} in index.html`);
  }
});

test("audio engine degrades gracefully in headless environments without throwing", () => {
  const engine = audio.createAudioEngine({ masterVolume: 0.6, muted: false });
  assert.equal(engine.unlock(), false);
  assert.doesNotThrow(() => {
    engine.playSpore(3, true);
    engine.playShatter(true);
    engine.playBeamDeflect();
    engine.playCancel();
    engine.playCrystalHit();
    engine.playDash();
    engine.playPowerUp();
    engine.playLevelUp();
    engine.playBossWarning();
    engine.playAchievement();
    engine.playClick();
  });
  assert.equal(engine.toggleMute(), true);
  assert.equal(engine.getSettings().muted, true);
});

test("spore weightedPick covers all configured botanical spore types", () => {
  const defs = Object.values(config.SPORE_TYPES);
  const picks = new Set();
  for (let i = 0; i < 200; i++) {
    const picked = math.weightedPick(defs, () => (i % 100) / 100);
    picks.add(picked.id);
  }
  assert.equal(picks.size, defs.length);
});

test("style.css defines required layout, accessibility, and responsive classes", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  for (const token of [".hud", ".overlay", ".level-grid", ".ach-card", ".touch-controls", ".sr-only", "prefers-reduced-motion", "@media (max-width: 640px)"]) {
    assert.ok(css.includes(token), `Missing CSS rule/token: ${token}`);
  }
});
