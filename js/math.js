((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.math = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function distanceToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { distance: Math.hypot(px - x1, py - y1), t: 0, cx: x1, cy: y1 };
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return { distance: Math.hypot(px - cx, py - cy), t, cx, cy };
  }

  function getBeamEndpoints(cx, cy, halfW, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x1: cx - cos * halfW,
      y1: cy - sin * halfW,
      x2: cx + cos * halfW,
      y2: cy + sin * halfW
    };
  }

  function weightedPick(items, rng = Math.random) {
    const total = items.reduce((sum, item) => sum + (item.weight || 1), 0);
    let r = rng() * total;
    for (const item of items) {
      r -= item.weight || 1;
      if (r <= 0) return item;
    }
    return items[items.length - 1];
  }

  function computeGrade(stats) {
    const score = Number(stats.score || 0);
    const damage = Number(stats.damageTaken || 0);
    const intercepts = Number(stats.intercepts || 0);
    const victory = Boolean(stats.victory);
    let points = 0;
    if (victory) points += 35;
    points += Math.min(35, Math.floor(score / 70));
    points += Math.min(20, Math.floor(intercepts / 3));
    if (damage === 0) points += 20;
    else if (damage <= 40) points += 10;
    else if (damage >= 120) points -= 10;

    if (points >= 90) return "S";
    if (points >= 70) return "A";
    if (points >= 50) return "B";
    if (points >= 30) return "C";
    return "D";
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, "0")}`;
  }

  return {
    clamp,
    lerp,
    dist,
    distanceToSegment,
    getBeamEndpoints,
    weightedPick,
    computeGrade,
    formatTime
  };
});
