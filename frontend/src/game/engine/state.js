// Estado de una partida. Todo lo que vive acá es serializable: los Sets y Maps
// se convierten a arrays en save.js y se reconstruyen al cargar.

export const SAVE_VERSION = 2;

export function createRun() {
  return {
    version: SAVE_VERSION,
    startedAt: Date.now(),
    chapter: 1,
    sceneId: "barrio",
    player: { x: 700, y: 500, facing: "up" },
    flags: {},
    discovered: new Set(),
    revealed: new Set(),
    actions: new Set(),
    // La historia arranca con la factura en el bolsillo: el objeto tiene que
    // existir desde el principio para que el jugador pueda revisarlo.
    items: new Map([["factura", 1]]),
    commands: new Set([
      "ayuda", "estado", "analizar", "hablar", "esperar", "proteger", "usar",
    ]),
    quests: {},
    npc: {},
    relationships: {},
    objects: {},
    history: ["Llegás a la Cota Vieja con la factura en el bolsillo."],
  };
}

export function hasItem(run, id, amount = 1) {
  return (run?.items?.get?.(id) ?? 0) >= amount;
}

export function knowsCommand(run, id) {
  return Boolean(run?.commands?.has?.(id));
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
    quests: JSON.parse(JSON.stringify(run.quests ?? {})),
    npc: JSON.parse(JSON.stringify(run.npc ?? {})),
    relationships: { ...run.relationships },
    objects: JSON.parse(JSON.stringify(run.objects ?? {})),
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
  run.commands = new Set(data.commands ?? run.commands);
  run.quests = JSON.parse(JSON.stringify(data.quests ?? {}));
  run.npc = JSON.parse(JSON.stringify(data.npc ?? {}));
  run.relationships = { ...(data.relationships ?? {}) };
  run.objects = JSON.parse(JSON.stringify(data.objects ?? {}));
  run.history = [...(data.history ?? [])];
  return run;
}
