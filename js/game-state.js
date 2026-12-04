export function createInitialGameState({prestige = 0, power = 1, bossWarnings = 0} = {}) {
  return {
    points: 0,
    total: 0,
    xp: 0,
    level: 1,
    power,
    auto: 0,
    clicks: 0,
    owned: {},
    start: Date.now(),
    prestige,
    history: Array(28).fill(0),
    fraudHistory: Array(28).fill(0),
    fraudSeconds: 0,
    fraudGraph: 0,
    today: 0,
    todayDate: new Date().toLocaleDateString('sv-SE'),
    badHits: 0,
    badStreak: 0,
    lastClick: Date.now(),
    secrets: 0,
    unlocked: {},
    bugs: [],
    bossWarnings
  };
}

export function mergeSavedGameState(state, saved) {
  return {
    ...state,
    ...saved,
    unlocked: saved.unlocked || {},
    badHits: saved.badHits || 0,
    badStreak: saved.badStreak || 0,
    bossWarnings: Number(saved.bossWarnings) || 0,
    secrets: saved.secrets || 0,
    bugs: saved.bugs || [],
    fraudHistory: saved.fraudHistory || Array(28).fill(0),
    history: saved.history || Array(28).fill(0),
    fraudSeconds: saved.fraudSeconds || 0,
    lastClick: saved.lastClick || Date.now(),
    todayDate: saved.todayDate || ''
  };
}

export function normalizeGameState(state, currentDate) {
  state.points = Number(state.points) || 0;
  state.total = Number(state.total) || 0;
  state.owned = state.owned && typeof state.owned === 'object' ? state.owned : {};
  state.fraudHistory = Array.isArray(state.fraudHistory) ? state.fraudHistory : Array(28).fill(0);
  state.history = Array.isArray(state.history) ? state.history : Array(28).fill(0);
  state.fraudSeconds = state.fraudSeconds || 0;
  state.fraudGraph = Number(state.fraudGraph) || 0;
  state.bossWarnings = Number(state.bossWarnings) || 0;
  state.lastClick = state.lastClick || Date.now();

  if (state.todayDate !== currentDate) {
    state.today = 0;
    state.todayDate = currentDate;
  }

  return state;
}
