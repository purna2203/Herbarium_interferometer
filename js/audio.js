((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.audio = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, () => {
  function createAudioEngine(initialSettings = {}) {
    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let ambientGain = null;
    let ambientOscA = null;
    let ambientOscB = null;
    let ambientStarted = false;

    const settings = {
      masterVolume: initialSettings.masterVolume ?? 0.7,
      sfxVolume: initialSettings.sfxVolume ?? 0.85,
      ambientVolume: initialSettings.ambientVolume ?? 0.45,
      muted: Boolean(initialSettings.muted)
    };

    function getAudioContextClass() {
      if (typeof window === "undefined") return null;
      return window.AudioContext || window.webkitAudioContext || null;
    }

    function applyVolumes() {
      if (!ctx || !masterGain || !sfxGain || !ambientGain) return;
      const now = ctx.currentTime;
      const master = settings.muted ? 0 : Math.max(0, Math.min(1, settings.masterVolume));
      masterGain.gain.setTargetAtTime(master, now, 0.03);
      sfxGain.gain.setTargetAtTime(Math.max(0, Math.min(1, settings.sfxVolume)), now, 0.03);
      ambientGain.gain.setTargetAtTime(Math.max(0, Math.min(1, settings.ambientVolume)) * 0.14, now, 0.08);
    }

    function ensureContext() {
      if (ctx) {
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        return true;
      }
      const AC = getAudioContextClass();
      if (!AC) return false;
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        sfxGain = ctx.createGain();
        ambientGain = ctx.createGain();
        sfxGain.connect(masterGain);
        ambientGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        applyVolumes();
        return true;
      } catch {
        ctx = null;
        return false;
      }
    }

    function startAmbient() {
      if (ambientStarted || !ensureContext()) return;
      try {
        ambientOscA = ctx.createOscillator();
        ambientOscB = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 340;
        ambientOscA.type = "sine";
        ambientOscB.type = "triangle";
        ambientOscA.frequency.value = 110;
        ambientOscB.frequency.value = 164.81;

        ambientOscA.connect(filter);
        ambientOscB.connect(filter);
        filter.connect(ambientGain);

        ambientOscA.start();
        ambientOscB.start();
        ambientStarted = true;
      } catch {
        ambientStarted = false;
      }
    }

    function playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.15, gain = 0.22, delay = 0 }) {
      if (settings.muted || !ensureContext()) return;
      try {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gain, now + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(env);
        env.connect(sfxGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        // Ignore audio scheduling errors in restricted browsers
      }
    }

    function playSpore(combo = 1, isRare = false) {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const base = pentatonic[Math.min(pentatonic.length - 1, Math.max(0, combo % pentatonic.length))];
      playTone({ freq: base, endFreq: base * 1.15, type: "sine", duration: 0.16, gain: 0.16 });
      if (isRare) {
        playTone({ freq: base * 1.5, type: "triangle", duration: 0.24, gain: 0.14, delay: 0.05 });
      }
    }

    function playShatter(heavy = false) {
      playTone({
        freq: heavy ? 220 : 320,
        endFreq: heavy ? 70 : 120,
        type: "triangle",
        duration: heavy ? 0.16 : 0.1,
        gain: heavy ? 0.22 : 0.14
      });
      playTone({ freq: 880, endFreq: 420, type: "sine", duration: 0.08, gain: 0.06, delay: 0.02 });
    }

    function playBeamDeflect() {
      playTone({ freq: 620, endFreq: 980, type: "sine", duration: 0.14, gain: 0.14 });
      playTone({ freq: 310, endFreq: 465, type: "triangle", duration: 0.12, gain: 0.09 });
    }

    function playCancel() {
      playTone({ freq: 196, endFreq: 587.33, type: "sine", duration: 0.42, gain: 0.22 });
      playTone({ freq: 293.66, endFreq: 880, type: "triangle", duration: 0.48, gain: 0.16, delay: 0.03 });
      playTone({ freq: 392, endFreq: 1174.66, type: "sine", duration: 0.55, gain: 0.12, delay: 0.06 });
    }

    function playCrystalHit() {
      playTone({ freq: 180, endFreq: 58, type: "sawtooth", duration: 0.26, gain: 0.18 });
      playTone({ freq: 520, endFreq: 140, type: "triangle", duration: 0.2, gain: 0.12 });
    }

    function playDash() {
      playTone({ freq: 280, endFreq: 760, type: "sine", duration: 0.12, gain: 0.12 });
    }

    function playPowerUp() {
      playTone({ freq: 523.25, type: "triangle", duration: 0.14, gain: 0.16 });
      playTone({ freq: 659.25, type: "triangle", duration: 0.16, gain: 0.16, delay: 0.07 });
      playTone({ freq: 783.99, type: "sine", duration: 0.26, gain: 0.18, delay: 0.14 });
    }

    function playLevelUp() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, i) => {
        playTone({ freq: n, type: "triangle", duration: 0.22, gain: 0.14, delay: i * 0.08 });
      });
    }

    function playBossWarning() {
      playTone({ freq: 110, endFreq: 92, type: "sawtooth", duration: 0.35, gain: 0.15 });
      playTone({ freq: 110, endFreq: 86, type: "sawtooth", duration: 0.35, gain: 0.15, delay: 0.4 });
    }

    function playAchievement() {
      playTone({ freq: 659.25, type: "sine", duration: 0.14, gain: 0.14 });
      playTone({ freq: 987.77, type: "triangle", duration: 0.28, gain: 0.16, delay: 0.08 });
    }

    function playClick() {
      playTone({ freq: 660, endFreq: 520, type: "sine", duration: 0.05, gain: 0.08 });
    }

    function setSettings(next = {}) {
      if (typeof next.masterVolume === "number") settings.masterVolume = next.masterVolume;
      if (typeof next.sfxVolume === "number") settings.sfxVolume = next.sfxVolume;
      if (typeof next.ambientVolume === "number") settings.ambientVolume = next.ambientVolume;
      if (typeof next.muted === "boolean") settings.muted = next.muted;
      applyVolumes();
    }

    function getSettings() {
      return { ...settings };
    }

    function toggleMute() {
      settings.muted = !settings.muted;
      applyVolumes();
      return settings.muted;
    }

    function unlock() {
      if (ensureContext()) {
        startAmbient();
        return true;
      }
      return false;
    }

    return {
      unlock,
      setSettings,
      getSettings,
      toggleMute,
      playSpore,
      playShatter,
      playBeamDeflect,
      playCancel,
      playCrystalHit,
      playDash,
      playPowerUp,
      playLevelUp,
      playBossWarning,
      playAchievement,
      playClick
    };
  }

  return { createAudioEngine };
});
