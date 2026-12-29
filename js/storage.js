((root, factory) => {
  const api = factory(
    typeof require === "function" ? require("./config.js") : (root.Herbarium && root.Herbarium.config)
  );
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.storage = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (config) => {
  const KEYS = (config && config.STORAGE_KEYS) || {};
  const DEFAULT_SETTINGS = (config && config.DEFAULT_SETTINGS) || {};

  function getStore(customStore) {
    if (customStore) return customStore;
    try {
      if (typeof localStorage !== "undefined" && localStorage) return localStorage;
    } catch {
      return null;
    }
    return null;
  }

  function safeGet(key, fallback, customStore) {
    const store = getStore(customStore);
    if (!store) return fallback;
    try {
      const raw = store.getItem(key);
      return raw === null || raw === undefined ? fallback : raw;
    } catch {
      return fallback;
    }
  }

  function safeSet(key, value, customStore) {
    const store = getStore(customStore);
    if (!store) return false;
    try {
      store.setItem(key, String(value));
      return true;
    } catch {
      return false;
    }
  }

  function safeGetJSON(key, fallback, customStore) {
    const raw = safeGet(key, null, customStore);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function safeSetJSON(key, value, customStore) {
    try {
      return safeSet(key, JSON.stringify(value), customStore);
    } catch {
      return false;
    }
  }

  function loadBestScore(mode = "campaign", customStore) {
    const key = mode === "endless" ? KEYS.ENDLESS_BEST : KEYS.BEST_SCORE;
    const val = Number(safeGet(key, "0", customStore));
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
  }

  function saveBestScore(score, mode = "campaign", customStore) {
    const clean = Math.max(0, Math.floor(Number(score) || 0));
    const current = loadBestScore(mode, customStore);
    if (clean > current) {
      const key = mode === "endless" ? KEYS.ENDLESS_BEST : KEYS.BEST_SCORE;
      safeSet(key, String(clean), customStore);
      return clean;
    }
    return current;
  }

  function loadSettings(customStore) {
    const saved = safeGetJSON(KEYS.SETTINGS, {}, customStore);
    return { ...DEFAULT_SETTINGS, ...(saved && typeof saved === "object" ? saved : {}) };
  }

  function saveSettings(settings, customStore) {
    const merged = { ...DEFAULT_SETTINGS, ...(settings || {}) };
    safeSetJSON(KEYS.SETTINGS, merged, customStore);
    return merged;
  }

  function loadProgress(customStore) {
    const fallback = { unlockedLevel: 1, completedLevels: [] };
    const saved = safeGetJSON(KEYS.PROGRESS, fallback, customStore);
    if (!saved || typeof saved !== "object") return { ...fallback };
    const unlockedLevel = Math.max(1, Math.min(6, Math.floor(Number(saved.unlockedLevel) || 1)));
    const completedLevels = Array.isArray(saved.completedLevels)
      ? [...new Set(saved.completedLevels.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= 6))]
      : [];
    return { unlockedLevel, completedLevels };
  }

  function saveProgress(progress, customStore) {
    const clean = {
      unlockedLevel: Math.max(1, Math.min(6, Math.floor(Number(progress.unlockedLevel) || 1))),
      completedLevels: Array.isArray(progress.completedLevels)
        ? [...new Set(progress.completedLevels.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= 6))]
        : []
    };
    safeSetJSON(KEYS.PROGRESS, clean, customStore);
    return clean;
  }

  function loadAchievements(customStore) {
    const saved = safeGetJSON(KEYS.ACHIEVEMENTS, [], customStore);
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  }

  function saveAchievements(list, customStore) {
    const unique = [...new Set((Array.isArray(list) ? list : []).filter((id) => typeof id === "string"))];
    safeSetJSON(KEYS.ACHIEVEMENTS, unique, customStore);
    return unique;
  }

  function resetScores(customStore) {
    safeSet(KEYS.BEST_SCORE, "0", customStore);
    safeSet(KEYS.ENDLESS_BEST, "0", customStore);
    return true;
  }

  return {
    safeGet,
    safeSet,
    safeGetJSON,
    safeSetJSON,
    loadBestScore,
    saveBestScore,
    loadSettings,
    saveSettings,
    loadProgress,
    saveProgress,
    loadAchievements,
    saveAchievements,
    resetScores
  };
});
