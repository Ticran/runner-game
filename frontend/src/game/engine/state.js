// Estado de una partida. Todo lo que vive acá es serializable: los Sets y Maps
// se convierten a arrays en save.js y se reconstruyen al cargar.

export const SAVE_VERSION = 6;

export function createRun() {
  return {
    version: SAVE_VERSION,
    startedAt: Date.now(),
    chapter: 1,
    sceneId: "barrio",
    player: { x: 440, y: 214, facing: "left" },
    flags: {},
    discovered: new Set(),
    revealed: new Set(),
    actions: new Set(),
    items: new Map([["telefono", 1]]),
    // Comandos que Lee ya recordó: desbloquean la terminal y el cuaderno (J).
    commands: new Set(),
    quests: {},
    npc: {},
    relationships: {},
    objects: {},
    // Estado de cada computadora y cuántas veces se delegó en NORA (0 a 5).
    terminals: {},
    dependency: 0,
    history: ["Llegás a la Cota Vieja con el teléfono en la mano."],
  };
}

export function hasItem(run, id, amount = 1) {
  return (run?.items?.get?.(id) ?? 0) >= amount;
}

export function isDiscovered(run, id) {
  return Boolean(run?.discovered?.has?.(id));
}

export function getQuest(run, id) {
  return run?.quests?.[id] ?? null;
}

export function addHistory(run, text) {
  if (!text) return;
  run.history.push(String(text));
  if (run.history.length > 80) run.history.shift();
}

const copy = (value) => JSON.parse(JSON.stringify(value ?? {}));

export function serializeRun(run) {
  return {
    version: SAVE_VERSION,
    startedAt: run.startedAt,
    chapter: run.chapter,
    sceneId: run.sceneId,
    player: { ...run.player },
    flags: { ...run.flags },
    discovered: [...run.discovered],
    revealed: [...run.revealed],
    actions: [...run.actions],
    items: [...run.items],
    commands: [...run.commands],
    quests: copy(run.quests),
    npc: copy(run.npc),
    relationships: { ...run.relationships },
    objects: copy(run.objects),
    terminals: copy(run.terminals),
    dependency: run.dependency,
    history: [...(run.history ?? [])],
  };
}

export function hydrateRun(data) {
  if (!data || data.version !== SAVE_VERSION) return null;
  const run = createRun();
  run.startedAt = data.startedAt ?? run.startedAt;
  run.chapter = Number(data.chapter) || 1;
  run.sceneId = data.sceneId ?? run.sceneId;
  run.player = { ...run.player, ...(data.player ?? {}) };
  run.flags = { ...(data.flags ?? {}) };
  run.discovered = new Set(data.discovered ?? []);
  run.revealed = new Set(data.revealed ?? []);
  run.actions = new Set(data.actions ?? []);
  run.items = new Map(data.items ?? []);
  run.commands = new Set(data.commands ?? []);
  run.quests = copy(data.quests);
  run.npc = copy(data.npc);
  run.relationships = { ...(data.relationships ?? {}) };
  run.objects = copy(data.objects);
  run.terminals = copy(data.terminals);
  run.dependency = Number(data.dependency) || 0;
  run.history = [...(data.history ?? [])];
  return run;
}
