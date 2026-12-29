((root, factory) => {
  const api = factory(
    typeof require === "function" ? require("./config.js") : (root.Herbarium && root.Herbarium.config)
  );
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.Herbarium = root.Herbarium || {};
    root.Herbarium.state = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, (config) => {
  const STATE = (config && config.STATE) || {
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    GAME_OVER: "gameover",
    VICTORY: "victory"
  };

  const VALID_TRANSITIONS = {
    [STATE.MENU]: [STATE.PLAYING],
    [STATE.PLAYING]: [STATE.PAUSED, STATE.GAME_OVER, STATE.VICTORY, STATE.MENU],
    [STATE.PAUSED]: [STATE.PLAYING, STATE.MENU],
    [STATE.GAME_OVER]: [STATE.PLAYING, STATE.MENU],
    [STATE.VICTORY]: [STATE.PLAYING, STATE.MENU]
  };

  function createStateMachine(initial = STATE.MENU, onChange = null) {
    let current = initial;

    function get() {
      return current;
    }

    function canTransition(next) {
      if (next === current) return false;
      const allowed = VALID_TRANSITIONS[current] || [];
      return allowed.includes(next);
    }

    function transition(next) {
      if (!canTransition(next)) return false;
      const prev = current;
      current = next;
      if (typeof onChange === "function") {
        onChange(next, prev);
      }
      return true;
    }

    function force(next) {
      const prev = current;
      current = next;
      if (typeof onChange === "function") {
        onChange(next, prev);
      }
      return true;
    }

    return {
      STATE,
      get,
      canTransition,
      transition,
      force,
      isPlaying: () => current === STATE.PLAYING,
      isPaused: () => current === STATE.PAUSED,
      isMenu: () => current === STATE.MENU
    };
  }

  return {
    STATE,
    VALID_TRANSITIONS,
    createStateMachine
  };
});
