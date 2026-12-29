((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.config = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  const WIDTH = 900;
  const HEIGHT = 600;

  const STORAGE_KEYS = {
    BEST_SCORE: "herbarium_interferometer_best",
    ENDLESS_BEST: "herbarium_interferometer_endless_best",
    SETTINGS: "herbarium_interferometer_settings",
    PROGRESS: "herbarium_interferometer_progress",
    ACHIEVEMENTS: "herbarium_interferometer_achievements"
  };

  const STATE = {
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    GAME_OVER: "gameover",
    VICTORY: "victory"
  };

  const MODE = {
    CAMPAIGN: "campaign",
    ENDLESS: "endless"
  };

  const DEFAULT_SETTINGS = {
    masterVolume: 0.7,
    sfxVolume: 0.85,
    ambientVolume: 0.45,
    muted: false,
    screenShake: true,
    reducedMotion: false,
    touchControls: "auto",
    pointerSensitivity: 1.0
  };

  const SPORE_TYPES = {
    nectar: {
      id: "nectar",
      label: "Golden Nectar",
      radius: 9,
      value: 10,
      color: "#f4c95d",
      core: "#fffdf0",
      life: 10.5,
      weight: 56
    },
    dew: {
      id: "dew",
      label: "Emerald Dew",
      radius: 11.5,
      value: 25,
      heal: 6,
      color: "#6ef0d2",
      core: "#f0fffb",
      life: 9.5,
      weight: 22
    },
    pollen: {
      id: "pollen",
      label: "Prism Pollen",
      radius: 10.5,
      value: 18,
      cooldownReduce: 0.65,
      color: "#5bb4ff",
      core: "#eef7ff",
      life: 9.0,
      weight: 14
    },
    violet: {
      id: "violet",
      label: "Violet Resonance",
      radius: 12,
      value: 30,
      comboBonus: 2,
      color: "#c17aff",
      core: "#fbf0ff",
      life: 8.5,
      weight: 8
    }
  };

  const POWERUP_TYPES = {
    aegis: {
      id: "aegis",
      label: "Aegis Dome",
      duration: 7.5,
      color: "#6ef0d2",
      symbol: "◇"
    },
    overcharge: {
      id: "overcharge",
      label: "Overcharge",
      duration: 7.0,
      color: "#f4c95d",
      symbol: "⚡"
    },
    magnet: {
      id: "magnet",
      label: "Magnet Bloom",
      duration: 8.0,
      color: "#5bb4ff",
      symbol: "◎"
    },
    timedew: {
      id: "timedew",
      label: "Time Dew",
      duration: 6.5,
      color: "#c17aff",
      symbol: "◷"
    },
    mend: {
      id: "mend",
      label: "Crystal Mend",
      duration: 0,
      heal: 25,
      color: "#7effb2",
      symbol: "+"
    }
  };

  const LEVELS = [
    {
      id: 1,
      name: "Sunlit Atrium",
      subtitle: "Morning mist across the brass dome",
      targetScore: 260,
      thornBaseInterval: 1.42,
      sporeBaseInterval: 1.38,
      thornSpeedBase: 108,
      enemyPool: ["thorn"],
      bossId: null,
      theme: {
        sky0: "#1e615d",
        sky1: "#164a42",
        sky2: "#0e312b",
        sky3: "#091f1b",
        sunHalo: "rgba(255, 240, 185, 0.36)",
        accent: "#6ef0d2",
        accentAlt: "#f4c95d"
      }
    },
    {
      id: 2,
      name: "Fern Gallery",
      subtitle: "Quickening fronds and darting brambles",
      targetScore: 620,
      thornBaseInterval: 1.24,
      sporeBaseInterval: 1.32,
      thornSpeedBase: 124,
      enemyPool: ["thorn", "dart"],
      bossId: null,
      theme: {
        sky0: "#195a49",
        sky1: "#114338",
        sky2: "#0b2e26",
        sky3: "#071c17",
        sunHalo: "rgba(190, 255, 210, 0.28)",
        accent: "#70f5b5",
        accentAlt: "#e9c46a"
      }
    },
    {
      id: 3,
      name: "Orchid Rotunda",
      subtitle: "Armored briars guard the warden",
      targetScore: 1050,
      thornBaseInterval: 1.16,
      sporeBaseInterval: 1.26,
      thornSpeedBase: 132,
      enemyPool: ["thorn", "dart", "briar"],
      bossId: "bramble_warden",
      theme: {
        sky0: "#34465e",
        sky1: "#213f47",
        sky2: "#13292b",
        sky3: "#09171a",
        sunHalo: "rgba(255, 190, 215, 0.25)",
        accent: "#ff9bb5",
        accentAlt: "#6ef0d2"
      }
    },
    {
      id: 4,
      name: "Twilight Apiary",
      subtitle: "Weaving blight orbs drift at dusk",
      targetScore: 1550,
      thornBaseInterval: 1.04,
      sporeBaseInterval: 1.20,
      thornSpeedBase: 142,
      enemyPool: ["thorn", "dart", "briar", "blight"],
      bossId: null,
      theme: {
        sky0: "#2e315c",
        sky1: "#1f324d",
        sky2: "#122433",
        sky3: "#08121c",
        sunHalo: "rgba(244, 201, 93, 0.24)",
        accent: "#f4c95d",
        accentAlt: "#a98cff"
      }
    },
    {
      id: 5,
      name: "Obsidian Glasshouse",
      subtitle: "High-frequency interference under storm light",
      targetScore: 2150,
      thornBaseInterval: 0.94,
      sporeBaseInterval: 1.15,
      thornSpeedBase: 154,
      enemyPool: ["thorn", "dart", "briar", "blight"],
      bossId: null,
      theme: {
        sky0: "#232d3d",
        sky1: "#172b30",
        sky2: "#0d1f21",
        sky3: "#061012",
        sunHalo: "rgba(110, 200, 255, 0.22)",
        accent: "#5bb4ff",
        accentAlt: "#c17aff"
      }
    },
    {
      id: 6,
      name: "Grand Herbarium",
      subtitle: "Purge the Eclipse Overgrowth",
      targetScore: 2800,
      thornBaseInterval: 0.88,
      sporeBaseInterval: 1.10,
      thornSpeedBase: 162,
      enemyPool: ["thorn", "dart", "briar", "blight"],
      bossId: "eclipse_overgrowth",
      theme: {
        sky0: "#2a1f47",
        sky1: "#1b333a",
        sky2: "#102124",
        sky3: "#071113",
        sunHalo: "rgba(196, 130, 255, 0.28)",
        accent: "#c17aff",
        accentAlt: "#6ef0d2"
      }
    }
  ];

  const BOSS_DEFS = {
    bramble_warden: {
      id: "bramble_warden",
      name: "Bramble Warden",
      subtitle: "Armored Thorn Guardian",
      maxHp: 180,
      radius: 40,
      speed: 78,
      orbitY: 132,
      fireInterval: 2.0,
      color: "#e84a5f",
      accent: "#ff9bb5",
      scoreReward: 320
    },
    eclipse_overgrowth: {
      id: "eclipse_overgrowth",
      name: "Eclipse Overgrowth",
      subtitle: "Ancient Conservatory Sovereign",
      maxHp: 280,
      radius: 48,
      speed: 92,
      orbitY: 126,
      fireInterval: 1.55,
      color: "#b45cff",
      accent: "#6ef0d2",
      scoreReward: 600
    }
  };

  const ACHIEVEMENTS = [
    { id: "first_cancel", name: "Destructive Harmony", desc: "Trigger your first wave cancellation.", icon: "✦" },
    { id: "combo_12", name: "Botanical Virtuoso", desc: "Reach a 12x spore collection combo.", icon: "◈" },
    { id: "beam_deflect_10", name: "Brass Deflector", desc: "Shatter 10 threats with the tilted beam.", icon: "═" },
    { id: "warden_slayer", name: "Warden Slayer", desc: "Defeat the Bramble Warden.", icon: "❖" },
    { id: "flawless_chamber", name: "Untouched Crystal", desc: "Clear a chamber without crystal damage.", icon: "◇" },
    { id: "spore_collector", name: "Master Botanist", desc: "Gather 40 luminous spores in one run.", icon: "✿" },
    { id: "conservatory_champion", name: "Grand Curator", desc: "Complete all 6 chambers in Campaign.", icon: "♛" }
  ];

  return {
    WIDTH,
    HEIGHT,
    STORAGE_KEYS,
    STATE,
    MODE,
    DEFAULT_SETTINGS,
    SPORE_TYPES,
    POWERUP_TYPES,
    LEVELS,
    BOSS_DEFS,
    ACHIEVEMENTS
  };
});
