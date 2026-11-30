// Sistema modular de NPCs: datos, estado de partida, movimiento y dialogos.
// Reutiliza colisiones, condiciones y registro de acciones del motor.

import { INTERACT_RADIUS } from "./config.js";
import { checkCondition, isVisible, matchesValue, recordAction, registerCondition } from "./discovery.js";
import { matchesWhen } from "./interactions.js";
import { movePlayer, overlaps } from "./logic.js";

const DEFAULT_MOVEMENT = {
  static: { enabled: true, facePlayer: false, lookRadius: 120 },
  patrol: {
    enabled: true,
    speed: 62,
    wait: 0.8,
    loop: true,
    faceDirection: true,
    facePlayer: false,
    lookRadius: 120,
    points: [],
  },
};

const DEFAULT_APPEARANCE = {
  body: "#5c7f76",
  accent: "#d8c17a",
  trim: "#263b3c",
  mark: "punto",
};

export function normalizeNpc(raw) {
  const behavior = raw.behavior ?? (raw.movement?.points?.length ? "patrol" : "static");
  const kind = behavior === "patrol" ? "patrol" : "static";
  const movement = {
    ...DEFAULT_MOVEMENT[kind],
    ...(raw.movement ?? {}),
    facePlayer: raw.facePlayer ?? raw.movement?.facePlayer ?? DEFAULT_MOVEMENT[kind].facePlayer,
    lookRadius: raw.lookRadius ?? raw.movement?.lookRadius ?? DEFAULT_MOVEMENT[kind].lookRadius,
    points: (raw.movement?.points ?? []).map((point) => ({ ...point })),
  };

  return {
    id: raw.id,
    name: raw.name ?? raw.id,
    type: raw.type ?? "npc",
    appearance: { ...DEFAULT_APPEARANCE, ...(raw.appearance ?? {}) },
    x: raw.x,
    y: raw.y,
    w: raw.w ?? 16,
    h: raw.h ?? 24,
    facing: raw.facing ?? "down",
    behavior: kind,
    movement,
    interaction: {
      radius: raw.interaction?.radius ?? INTERACT_RADIUS,
      label: raw.interaction?.label ?? "Hablar",
      area: raw.interaction?.area ? { ...raw.interaction.area } : null,
    },
    dialogue: raw.dialogue ?? { variants: [{ lines: ["..."] }] },
    visible: raw.visible ?? null,
    hidden: Boolean(raw.hidden),
    state: { ...(raw.state ?? {}) },
  };
}

function initialEntry(npc) {
  return {
    conversations: 0,
    introduced: false,
    actions: [],
    state: { ...(npc.state ?? {}) },
    position: { x: npc.x, y: npc.y },
    facing: npc.facing ?? "down",
    pathIndex: 0,
    wait: npc.movement?.wait ?? 0,
    paused: npc.movement?.paused ?? false,
  };
}

// El estado se crea una vez por partida, con todos los escenarios, para que
// cambiar de mapa no reinicie conversaciones ni banderas de los NPCs.
export function createNpcState(scenes) {
  const list = Array.isArray(scenes) ? scenes : [scenes];
  const state = {};
  for (const scene of list) {
    for (const npc of scene?.npcs ?? []) {
      if (!state[npc.id]) state[npc.id] = initialEntry(npc);
    }
  }
  return state;
}

function ensureEntry(npc, npcState) {
  if (!npcState[npc.id]) npcState[npc.id] = initialEntry(npc);
  return npcState[npc.id];
}

export function createNpcRuntimes(scene, npcState = {}) {
  return (scene.npcs ?? []).map((npc) => {
    const entry = ensureEntry(npc, npcState);
    return {
      ...npc,
      isNpc: true,
      label: npc.name,
      x: entry.position.x,
      y: entry.position.y,
      facing: entry.facing,
      pathIndex: entry.pathIndex ?? 0,
      wait: entry.wait ?? 0,
      moving: false,
      def: npc,
      state: entry,
    };
  });
}

export function isNpcVisible(npc, ctx) {
  if (!isVisible(npc, ctx?.discovery)) return false;
  if (!npc.visible) return true;
  return checkCondition(npc.visible, ctx);
}

export function npcInteractables(npcs, ctx) {
  return npcs.filter((npc) => isNpcVisible(npc, ctx));
}

function syncRuntime(npc) {
  npc.state.position.x = npc.x;
  npc.state.position.y = npc.y;
  npc.state.facing = npc.facing;
  npc.state.pathIndex = npc.pathIndex;
  npc.state.wait = npc.wait;
}

function faceToward(npc, target) {
  if (!target) return;
  const dx = target.x + (target.w ?? 0) / 2 - (npc.x + npc.w / 2);
  const dy = target.y + (target.h ?? 0) / 2 - (npc.y + npc.h / 2);
  if (Math.abs(dx) > Math.abs(dy)) npc.facing = dx > 0 ? "right" : "left";
  else npc.facing = dy > 0 ? "down" : "up";
}

function withinLook(npc, player, radius) {
  const dx = player.x + player.w / 2 - (npc.x + npc.w / 2);
  const dy = player.y + player.h / 2 - (npc.y + npc.h / 2);
  return dx * dx + dy * dy <= radius * radius;
}

function pointIsFree(point, npc, scene) {
  const box = { x: point.x, y: point.y, w: npc.w, h: npc.h };
  const inside =
    box.x >= 0 &&
    box.y >= 0 &&
    box.x + box.w <= scene.world.w &&
    box.y + box.h <= scene.world.h;
  return inside && !scene.solids.some((solid) => overlaps(box, solid));
}

// Los puntos son validados por datos: no hay pathfinding. Si un punto deja de
// ser seguro se salta al siguiente para no dejar el NPC atascado.
function nextFreePoint(npc, scene) {
  const points = npc.movement.points ?? [];
  if (!points.length) return null;
  for (let i = 0; i < points.length; i += 1) {
    const index = (npc.pathIndex + i) % points.length;
    if (pointIsFree(points[index], npc, scene)) return { point: points[index], index };
  }
  return null;
}

export function updateNpcs(npcs, dt, ctx) {
  const scene = ctx.scene;
  const player = ctx.player;
  for (const npc of npcs) {
    if (!isNpcVisible(npc, ctx)) continue;
    const movement = npc.movement ?? {};
    const canLook = movement.facePlayer && player && withinLook(npc, player, movement.lookRadius ?? npc.interaction.radius * 2);

    if (ctx.dialogueOpen || npc.state.paused || movement.enabled === false) {
      npc.moving = false;
      syncRuntime(npc);
      continue;
    }

    if (npc.behavior !== "patrol" || !movement.points?.length) {
      npc.moving = false;
      if (canLook) faceToward(npc, player);
      syncRuntime(npc);
      continue;
    }

    if (canLook && !movement.faceDirection) faceToward(npc, player);

    if (npc.wait > 0) {
      npc.wait = Math.max(0, npc.wait - dt);
      npc.moving = false;
      syncRuntime(npc);
      continue;
    }

    const next = nextFreePoint(npc, scene);
    if (!next) {
      npc.moving = false;
      syncRuntime(npc);
      continue;
    }
    npc.pathIndex = next.index;

    const dx = next.point.x - npc.x;
    const dy = next.point.y - npc.y;
    const distance = Math.hypot(dx, dy);
    const speed = Math.max(0, movement.speed ?? 0);
    if (distance < 1 || speed === 0) {
      npc.x = next.point.x;
      npc.y = next.point.y;
      npc.moving = false;
      npc.pathIndex = movement.loop === false && next.index === movement.points.length - 1
        ? next.index
        : (next.index + 1) % movement.points.length;
      npc.wait = movement.wait ?? 0;
      syncRuntime(npc);
      continue;
    }

    const step = Math.min(distance, speed * dt);
    movePlayer(npc, (dx / distance) * step, (dy / distance) * step, scene.solids, scene.world);
    if (movement.faceDirection !== false) {
      if (Math.abs(dx) > Math.abs(dy)) npc.facing = dx > 0 ? "right" : "left";
      else npc.facing = dy > 0 ? "down" : "up";
    }
    npc.moving = true;

    if (Math.hypot(next.point.x - npc.x, next.point.y - npc.y) < 1) {
      npc.pathIndex = movement.loop === false && next.index === movement.points.length - 1
        ? next.index
        : (next.index + 1) % movement.points.length;
      npc.wait = movement.wait ?? 0;
      npc.moving = false;
    }
    syncRuntime(npc);
  }
}

export function setNpcPaused(npc, paused) {
  npc.state.paused = Boolean(paused);
  if (npc.state.paused) npc.moving = false;
  return npc.state.paused;
}

// La condicion `npc` permite escribir `when` sobre conversaciones, banderas o
// acciones del personaje sin crear un sistema de condiciones paralelo.
registerCondition("npc", ({ entity, key, value }, ctx) => {
  const runtime = ctx?.npcs?.find((item) => item.id === entity);
  const entry = runtime?.state ?? ctx?.npcState?.[entity] ?? {};
  const values = { ...entry, ...(entry.state ?? {}) };
  const initial = ctx?.scene?.npcs?.find((item) => item.id === entity)?.state ?? {};
  return matchesValue(values[key] ?? initial[key], value);
});

function dialogueVariants(dialogue) {
  if (Array.isArray(dialogue)) return [{ lines: dialogue }];
  if (dialogue?.variants?.length) return dialogue.variants;
  if (dialogue?.lines) return [{ lines: dialogue.lines, effect: dialogue.effect }];
  return [{ lines: ["..."] }];
}

export function selectDialogue(npc, ctx) {
  const values = { ...npc.state, ...(npc.state?.state ?? {}) };
  for (const variant of dialogueVariants(npc.dialogue)) {
    if (!variant.when || matchesWhen(variant.when, values, ctx)) return variant;
  }
  return { lines: ["..."] };
}

// La variante se elige antes de incrementar el contador: asi `conversations: 0`
// describe la primera charla y `conversations: 1` la segunda.
export function talkToNpc(npc, ctx) {
  const variant = selectDialogue(npc, ctx);
  const lines = Array.isArray(variant.lines) ? variant.lines : [variant.lines ?? ""];
  const effect = variant.effect ?? npc.dialogue?.effect;
  const actionId = npc.dialogue?.actionId ?? "hablar";

  npc.state.conversations = (npc.state.conversations ?? 0) + 1;
  npc.state.introduced = true;
  npc.state.actions.push(actionId);
  if (effect) Object.assign(npc.state.state, effect);
  if (ctx?.player) faceToward(npc, ctx.player);
  syncRuntime(npc);

  recordAction(ctx?.discovery, npc, { id: actionId });
  // La variante puede abrir una decision explicita al terminar el dialogo.
  if (variant.decision) ctx.pendingDecisionId = variant.decision;
  return lines;
}
