import { SAVE_VERSION, hydrateRun, serializeRun } from "./state.js";

const SLOT = "sin-sugerencias/save/v2";
const SETTINGS_KEY = "sin-sugerencias/settings/v2";

const storage = () => {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
};

export function saveGame(run) {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(SLOT, JSON.stringify(serializeRun(run)));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(SLOT);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.version !== SAVE_VERSION) {
      store.removeItem(SLOT);
      return null;
    }
    return hydrateRun(parsed);
  } catch {
    return null;
  }
}

export function hasSave() {
  return Boolean(loadGame());
}

export function clearSave() {
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(SLOT);
  } catch {
    // Almacenamiento no disponible: la partida sigue siendo jugable.
  }
}

export const DEFAULT_SETTINGS = {
  textSpeed: 48,
  hints: true,
  screenShake: true,
};

export function loadSettings() {
  const store = storage();
  if (!store) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(store.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
