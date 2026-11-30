// Combate híbrido: el jugador escribe comandos en una terminal ficticia y
// después esquiva un patrón telegrafiado con WASD. Cada agente tiene reglas
// propias declaradas en datos: módulos vulnerables, patrones y salidas.

import { COMBAT } from "./config.js";
import { applyEffects } from "./effects.js";
import { clamp } from "./movement.js";
import { openMessages } from "./messages.js";
import { parseCommand } from "./terminal.js";

const LANES = ["top", "mid", "bottom"];

export function normalizeEncounter(raw) {
  return {
    id: raw.id,
    name: raw.name,
    portrait: raw.portrait ?? raw.id,
    playerHp: raw.playerHp ?? COMBAT.player.hp,
    intro: raw.intro ?? ["Comienza la conexión."],
    enemy: {
      id: raw.enemy?.id ?? raw.id,
      name: raw.enemy?.name ?? raw.name,
      maxHp: raw.enemy?.maxHp ?? 16,
      damage: raw.enemy?.damage ?? 4,
      weakness: raw.enemy?.weakness ?? null,
      trait: raw.enemy?.trait ?? null,
      patterns: (raw.enemy?.patterns ?? []).map((pattern, index) => ({
        id: pattern.id ?? `patron-${index}`,
        lanes: pattern.lanes ?? ["mid"],
        duration: Math.max(0.8, pattern.duration ?? 1.8),
        damage: pattern.damage ?? raw.enemy?.damage ?? 4,
        message: pattern.message ?? "El agente lanza un paquete de decisión.",
        track: Boolean(pattern.track),
        doubleIfRepeat: Boolean(pattern.doubleIfRepeat),
      })),
      order: raw.enemy?.order ?? [],
    },
    actions: [
      ...(raw.actions ?? []).map((action, index) => ({
        ...action,
        id: action.id ?? `accion-${index}`,
        command: action.command ?? "analizar",
        target: action.target ?? null,
        effects: action.effects ?? [],
        once: Boolean(action.once),
      })),
      {
        id: "usar-bateria",
        label: "Usar batería de respaldo",
        command: "usar",
        target: "bateria",
        when: { type: "item", id: "bateria" },
        heal: 5,
        effects: [{ type: "removeItem", id: "bateria" }],
        message: "Conectás la batería. La interfaz vuelve a tener un poco de aire.",
      },
    ],
    outcome: raw.outcome ?? {},
    hints: raw.hints ?? [],
  };
}

export function createCombatRuntime(encounter) {
  const e = encounter.enemy;
  const arena = { ...COMBAT.arena };
  return {
    encounter,
    enemy: e,
    enemyState: { ...(e.state ?? {}) },
    phase: "intro",
    phaseTime: 0,
    arena,
    player: {
      x: arena.x + arena.w / 2 - COMBAT.player.w / 2,
      y: arena.y + arena.h - COMBAT.player.h - 12,
      w: COMBAT.player.w,
      h: COMBAT.player.h,
      speed: COMBAT.player.speed,
      hp: encounter.playerHp,
      maxHp: encounter.playerHp,
    },
    enemyHp: e.maxHp,
    history: [],
    outbox: [...encounter.intro],
    buffer: "",
    cursor: 0,
    patternIndex: 0,
    pattern: null,
    danger: null,
    guard: false,
    lastCommand: "",
    usedActions: new Set(),
    flash: { enemy: 0, player: 0 },
    shake: 0,
    result: null,
    readyToFinish: false,
    time: 0,
  };
}

function log(runtime, prefix, text) {
  runtime.history.push(`${prefix} ${text}`);
  if (runtime.history.length > COMBAT.maxHistory) runtime.history.shift();
}

export function combatContext(runtime, ctx) {
  return { ...ctx, combat: runtime, encounter: runtime.encounter };
}

function nextPattern(runtime) {
  const patterns = runtime.enemy.patterns;
  if (!patterns.length) return null;
  const order = runtime.enemy.order;
  if (order.length) {
    const id = order[runtime.patternIndex % order.length];
    return patterns.find((pattern) => pattern.id === id) ?? patterns[0];
  }
  return patterns[runtime.patternIndex % patterns.length];
}

function flushOutbox(runtime, messages) {
  if (messages.open || !runtime.outbox.length) return;
  openMessages(messages, runtime.outbox.shift(), {
    speed: 42,
    linesPerPage: 3,
    charsPerLine: 62,
  });
}

function finish(runtime, outcome, text) {
  runtime.result = { outcome, encounterId: runtime.encounter.id, enemyId: runtime.enemy.id };
  runtime.outbox.push(text);
  runtime.phase = "outcome";
  runtime.phaseTime = 0;
}

function executeAction(runtime, action, ctx) {
  const full = combatContext(runtime, ctx);
  applyEffects(action.effects, full);
  if (action.message) log(runtime, "·", action.message);

  let damage = action.damage ?? 0;
  const weakness = runtime.enemy.weakness;
  if (damage && weakness && action.module === weakness.module && runtime.enemyState[weakness.revealKey ?? "vulnerable"]) {
    damage = Math.round(damage * (weakness.multiplier ?? 2));
    log(runtime, "!", `Módulo ${weakness.module} expuesto: daño crítico.`);
    runtime.flash.enemy = 0.5;
  }
  if (action.guard) runtime.guard = true;
  if (action.heal) {
    runtime.player.hp = Math.min(runtime.player.maxHp, runtime.player.hp + action.heal);
    log(runtime, "+", `Recuperás ${action.heal} puntos de integridad.`);
  }
  if (damage) {
    const floor = runtime.encounter.id === "nucleo-ia" ? 1 : 0;
    runtime.enemyHp = Math.max(floor, runtime.enemyHp - damage);
    runtime.damage = damage;
    runtime.flash.enemy = 0.35;
    log(runtime, ">", `Daño ${damage}. Núcleo: ${runtime.enemyHp}/${runtime.enemy.maxHp}.`);
    if (floor && runtime.enemyHp === floor) {
      log(runtime, "!!", "El Núcleo se recompone. Solo una respuesta escrita lo cierra.");
    }
  }
  if (action.once) runtime.usedActions.add(action.id);
  if (action.outcome) {
    finish(runtime, action.outcome, action.resultText ?? "La conexión se cierra.");
    return;
  }
  if (runtime.enemyHp <= 0) {
    finish(runtime, "victory", "El agente se apaga. La terminal queda en silencio.");
    return;
  }
  const pattern = nextPattern(runtime);
  if (!pattern) {
    finish(runtime, "victory", "El agente no tiene más patrones. La conexión se cierra.");
    return;
  }
  runtime.pattern = pattern;
  runtime.phase = "telegraph";
  runtime.phaseTime = 0;
  log(runtime, "!!", pattern.message);
}

export function submitCommand(runtime, input, ctx) {
  if (runtime.phase !== "command") return null;
  const parsed = parseCommand(input, combatContext(runtime, ctx));
  const typed = String(input ?? "").trim();
  if (typed) log(runtime, "lee@", typed);
  if (!parsed.ok) {
    log(runtime, "!", parsed.error);
    runtime.history.push("");
    runtime.buffer = "";
    return parsed;
  }
  if (parsed.command.id === "ayuda") {
    log(runtime, "·", "Comandos: " + [...ctx.run.commands].sort().join(", "));
    runtime.buffer = "";
    return parsed;
  }
  if (parsed.command.id === "estado") {
    log(runtime, "·", `Integridad ${runtime.player.hp}/${runtime.player.maxHp} · Agente ${runtime.enemyHp}/${runtime.enemy.maxHp} · foco ${runtime.guard ? "protegido" : "abierto"}`);
    runtime.buffer = "";
    return parsed;
  }
  if (!parsed.action) {
    log(runtime, "!", parsed.error ?? "Sin respuesta del agente.");
    runtime.buffer = "";
    return parsed;
  }
  if (parsed.action.once && runtime.usedActions.has(parsed.action.id)) {
    log(runtime, "!", "Ese procedimiento ya fue ejecutado.");
    runtime.buffer = "";
    return parsed;
  }
  runtime.lastCommand = parsed.command.id;
  runtime.buffer = "";
  executeAction(runtime, parsed.action, ctx);
  return parsed;
}

export function appendTerminalKey(runtime, event) {
  if (runtime.phase !== "command") return;
  if (event.code === "Backspace") {
    runtime.buffer = runtime.buffer.slice(0, -1);
    return;
  }
  if (event.code === "Space") {
    if (runtime.buffer.length < 32 && !runtime.buffer.endsWith(" ")) runtime.buffer += " ";
    return;
  }
  const value = event.key;
  if (value && /^[a-zA-Z0-9?]$/.test(value) && runtime.buffer.length < 32) {
    runtime.buffer += value.toLowerCase();
  }
}

function applyPattern(runtime) {
  const pattern = runtime.pattern;
  if (!pattern) return;
  const lane = laneOf(runtime.player, runtime.arena);
  let danger = pattern.lanes;
  if (pattern.track) danger = [lane];
  if (runtime.enemyState.camouflaged) {
    log(runtime, "·", "La lectura no te encuentra: patrón fallido.");
    runtime.enemyState.camouflaged = false;
    runtime.guard = false;
    runtime.patternIndex += 1;
    runtime.phase = "command";
    return;
  }
  if (!danger.includes(lane)) {
    log(runtime, "·", "Esquivaste el paquete. Sin daño.");
  } else {
    let damage = pattern.damage;
    if (pattern.doubleIfRepeat && runtime.lastCommand === runtime.previousCommand) damage += 2;
    if (runtime.guard) damage = Math.max(0, damage - 2);
    runtime.player.hp = Math.max(0, runtime.player.hp - damage);
    runtime.flash.player = 0.45;
    runtime.shake = 0.3;
    log(runtime, "!!", `Impacto: -${damage}. Integridad ${runtime.player.hp}/${runtime.player.maxHp}.`);
  }
  runtime.previousCommand = runtime.lastCommand;
  runtime.guard = false;
  runtime.patternIndex += 1;
  if (runtime.player.hp <= 0) finish(runtime, "defeat", "La conexión se corta. Volvés a la Cota Vieja con menos certezas.");
  else runtime.phase = "command";
}

export function laneOf(player, arena) {
  const third = arena.h / 3;
  const y = player.y + player.h / 2;
  if (y < arena.y + third) return "top";
  if (y < arena.y + third * 2) return "mid";
  return "bottom";
}

export function laneRect(lane, arena) {
  const third = arena.h / 3;
  const index = LANES.indexOf(lane);
  return { x: arena.x, y: arena.y + index * third, w: arena.w, h: third };
}

export function updateCombat(runtime, dt, ctx, messages, input = { dx: 0, dy: 0 }) {
  if (!runtime || runtime.readyToFinish) return;
  runtime.time += dt;
  runtime.phaseTime += dt;
  runtime.flash.enemy = Math.max(0, runtime.flash.enemy - dt);
  runtime.flash.player = Math.max(0, runtime.flash.player - dt);
  runtime.shake = Math.max(0, runtime.shake - dt);
  flushOutbox(runtime, messages);
  if (messages.open || runtime.outbox.length) return;

  if (runtime.phase === "intro") {
    for (const item of runtime.encounter.hints ?? []) {
      if (!item.when || (typeof item.when === "function" ? item.when(ctx) : false)) log(runtime, "·", item.text);
    }
    runtime.phase = "command";
    runtime.phaseTime = 0;
    return;
  }
  if (runtime.phase === "telegraph") {
    if (runtime.phaseTime >= 0.85) {
      runtime.phase = "dodge";
      runtime.phaseTime = 0;
      runtime.danger = { ...runtime.pattern, started: runtime.time };
    }
    return;
  }
  if (runtime.phase === "dodge") {
    const dx = Number(input.dx ?? 0);
    const dy = Number(input.dy ?? 0);
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      runtime.player.x = clamp(runtime.player.x + (dx / length) * runtime.player.speed * dt, runtime.arena.x, runtime.arena.x + runtime.arena.w - runtime.player.w);
      runtime.player.y = clamp(runtime.player.y + (dy / length) * runtime.player.speed * dt, runtime.arena.y, runtime.arena.y + runtime.arena.h - runtime.player.h);
    }
    if (runtime.phaseTime >= runtime.pattern.duration) {
      applyPattern(runtime);
      runtime.danger = null;
      runtime.phaseTime = 0;
    }
    return;
  }
  if (runtime.phase === "outcome") {
    runtime.readyToFinish = true;
  }
}

export function availableActions(runtime, ctx) {
  const full = combatContext(runtime, ctx);
  return runtime.encounter.actions.filter((action) =>
    (!action.when || (typeof action.when === "function" ? action.when(full) : false)));
}
