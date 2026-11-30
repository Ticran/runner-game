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
  // Si el sistema pide menos movimiento, la sacudida arranca apagada. El
  // jugador todavía puede prenderla desde Configuración.
  const reduce = typeof window !== "undefined"
    && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const base = { ...DEFAULT_SETTINGS, ...(reduce ? { screenShake: false } : {}) };
  const store = storage();
  if (!store) return base;
  try {
    return { ...base, ...JSON.parse(store.getItem(SETTINGS_KEY) ?? "{}") };
  } catch {
    return base;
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
