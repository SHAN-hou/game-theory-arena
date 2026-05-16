// Persistent state via localStorage.
const KEY = 'gt_state_v1';

const defaultState = {
  completed: {},   // levelId -> { ts, score?, notes? }
  cards: {},       // cardId -> true if unlocked
  log: []          // [{ ts, levelId, decision, reflection }]
};

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return { ...structuredClone(defaultState), ...parsed };
  } catch (e) {
    console.warn('loadState failed', e);
    return structuredClone(defaultState);
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function markLevelDone(state, levelId, extra = {}) {
  state.completed[levelId] = { ts: Date.now(), ...extra };
  saveState(state);
}

export function unlockCard(state, cardId) {
  state.cards[cardId] = true;
  saveState(state);
}

export function addLog(state, entry) {
  state.log.unshift({ ts: Date.now(), ...entry });
  // keep log capped
  if (state.log.length > 200) state.log.length = 200;
  saveState(state);
}

export function resetState() {
  localStorage.removeItem(KEY);
}
