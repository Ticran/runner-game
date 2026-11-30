// Combate hibrido prototipo: turnos + esquiva en tiempo real.
// El motor no conoce enemigos concretos: todo llega como datos normalizados.

import { COMBAT } from "./config.js";
import { applyConsequences, registerEffect } from "./decisions.js";
import { checkCondition, matchesValue, recordAction, registerCondition } from "./discovery.js";
import {
  closeInteractionMenu, createInteractionMenu, moveInteractionMenu, selectedAction,
} from "./interactions.js";
import { clamp, overlaps } from "./logic.js";
import { openMessages } from "./messages.js";

const PHASES = {
  intro: ["player"],
  player: ["action"],
  action: ["enemy", "victory", "escape", "resolved", "forgiven"],
  enemy: ["dodge"],
  dodge: ["resolve"],
  resolve: ["player", "victory", "defeat", "escape", "resolved", "forgiven"],
  victory: [],
  defeat: [],
  escape: [],
  resolved: [],
  forgiven: [],
};

const integer = (value, fallback, min, max) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? clamp(Math.round(parsed), min, max) : fallback;
};

// Los datos describen oleadas, no eventos sueltos. Una oleada `line` se
// expande en proyectiles espaciados; `points` enumera orígenes distintos y
// `pause` desplaza el cursor temporal de las oleadas siguientes.
function normalizeEvents(waves = []) {
  const events = [];
  let cursor = 0;
  for (const wave of waves) {
    if (wave.type === "pause" || wave.type === "descanso") {
      cursor += Math.max(0, Number(wave.duration ?? wave.seconds ?? 0.5));
      continue;
    }
    if (wave.type === "line") {
      const count = integer(wave.count, 1, 1, 12);
      const gap = Math.max(0, Number(wave.gap ?? 0.35));
      const at = wave.at === undefined ? cursor : Math.max(0, Number(wave.at));
      for (let index = 0; index < count; index += 1) {
        events.push({ ...wave, index, at: at + index * gap, done: false });
      }
      cursor = at + count * gap;
      continue;
    }
    if (wave.type === "points") {
      const at = wave.at === undefined ? cursor : Math.max(0, Number(wave.at));
      for (const [index, point] of (wave.points ?? []).entries()) {
        events.push({
          ...wave,
          ...point,
          index,
          at: Math.max(0, Number(point.at ?? at)),
          done: false,
        });
      }
      cursor = at + Math.max(0, Number(wave.gap ?? 0));
    }
  }
  return events.sort((a, b) => a.at - b.at);
}

export function normalizeEnemy(raw = {}) {
  const maxHp = integer(raw.maxHp ?? raw.health?.max ?? raw.hp, 20, 1, 999);
  return {
    id: raw.id,
    name: raw.name ?? raw.id ?? "Enemigo",
    appearance: {
      body: raw.appearance?.body ?? "#4b3d55",
      accent: raw.appearance?.accent ?? "#c9a7b5",
      eye: raw.appearance?.eye ?? "#f0dfae",
    },
    maxHp,
    damage: integer(raw.damage, 4, 0, 99),
    state: { ...(raw.state ?? {}) },
    actions: (raw.actions ?? []).map((action, index) => ({
      ...action,
      id: action.id ?? `accion-${index}`,
      label: action.label ?? action.id ?? `Acción ${index + 1}`,
      category: action.category ?? "act",
      when: action.when ?? null,
      consequences: action.consequences ?? [],
      once: action.once ?? action.category !== "attack",
    })),
    patterns: (raw.patterns ?? []).map((pattern, index) => ({
      id: pattern.id ?? `patron-${index}`,
      duration: Math.max(0.5, Number(pattern.duration ?? 3)),
      waves: pattern.waves ?? [],
      events: normalizeEvents(pattern.waves),
    })),
    escape: raw.escape ?? { require: { type: "always" } },
    // Reglas opcionales: permiten definir victorias/derrotas ademas de la vida.
    victoryWhen: raw.victoryWhen ?? null,
    defeatWhen: raw.defeatWhen ?? null,
    behavior: { patternOrder: raw.behavior?.patternOrder ?? [] },
    texts: {
      intro: raw.texts?.intro ?? ["Comienza el encuentro."],
      enemy: raw.texts?.enemy ?? ["El enemigo prepara un ataque."],
      victory: raw.texts?.victory ?? ["Victoria."],
      defeat: raw.texts?.defeat ?? ["Derrota."],
      escape: raw.texts?.escape ?? ["Escapas del encuentro."],
      resolved: raw.texts?.resolved ?? ["El encuentro se resuelve sin pelear."],
      forgiven: raw.texts?.forgiven ?? ["Decides perdonar."],
    },
    outcomes: raw.outcomes ?? {},
  };
}

let instanceCounter = 0;

export function normalizeEncounter(raw = {}) {
  return {
    id: raw.id,
    name: raw.name ?? raw.id,
    playerHp: integer(raw.playerHp, COMBAT.player.hp, 1, 999),
    enemy: normalizeEnemy(raw.enemy),
  };
}

export function createCombatRuntime(encounter) {
  const arena = { ...COMBAT.arena };
  const enemy = encounter.enemy;
  return {
    instance: ++instanceCounter,
    encounterId: encounter.id,
    enemy,
    phase: "intro",
    phaseTime: 0,
    arena,
    player: {
      x: arena.x + arena.w / 2 - COMBAT.player.w / 2,
      y: arena.y + arena.h - COMBAT.player.h - 10,
      w: COMBAT.player.w,
      h: COMBAT.player.h,
      speed: COMBAT.player.speed,
      hp: encounter.playerHp,
      maxHp: encounter.playerHp,
    },
    patternQueue: [...enemy.behavior.patternOrder],
    enemyHp: enemy.maxHp,
    enemyState: { ...enemy.state },
    menu: createInteractionMenu(),
    outbox: [...enemy.texts.intro],
    patternIndex: 0,
    dodge: null,
    pendingOutcome: null,
    result: null,
    readyToFinish: false,
    flash: { enemy: 0, player: 0 },
    log: [],
    lastDamage: 0,
    damageDealt: 0,
    damageTaken: 0,
    usedActions: new Set(),
  };
}

// Un unico `phase` y una tabla de transiciones evita ejecutar dos fases a la vez.
export function setPhase(runtime, phase) {
  if (!runtime || !PHASES[runtime.phase]?.includes(phase)) return false;
  runtime.phase = phase;
  runtime.phaseTime = 0;
  return true;
}

export function combatContext(runtime, ctx) {
  return { ...ctx, combat: runtime };
}

export function openCombatMenu(runtime, ctx) {
  const full = combatContext(runtime, ctx);
  const actions = runtime.enemy.actions.filter((action) => {
    if (action.once && runtime.usedActions.has(action.id)) return false;
    return !action.when || checkCondition(action.when, full);
  });
  runtime.menu.options = actions;
  runtime.menu.target = { label: `ACCIÓN · ${runtime.enemy.name}` };
  runtime.menu.index = 0;
  runtime.menu.kind = "combat";
  runtime.menu.open = actions.length > 0;
  return runtime.menu.open;
}

export function moveCombatMenu(runtime, delta) {
  moveInteractionMenu(runtime.menu, delta);
}

export function confirmCombatAction(runtime, ctx) {
  if (runtime.phase !== "player" || !runtime.menu.open) return null;
  const action = selectedAction(runtime.menu);
  closeInteractionMenu(runtime.menu);
  if (!action) return null;

  const full = combatContext(runtime, ctx);
  recordAction(ctx.discovery, { id: runtime.enemy.id }, { id: action.id });
  runtime.log.push(`${runtime.enemy.id}:${action.id}`);

  const groupId = `combat:${runtime.instance}:${action.id}`;
  const result = applyConsequences(action.consequences, full, groupId);
  runtime.outbox.push(...result.messages);

  if (action.category === "attack") {
    const damage = integer(action.damage, runtime.enemy.damage, 0, 999);
    runtime.enemyHp = Math.max(0, runtime.enemyHp - damage);
    runtime.damageDealt += damage;
    runtime.lastDamage = damage;
    runtime.flash.enemy = 0.28;
    runtime.outbox.push(`${action.message ?? "Atacas."} Causas ${damage} de daño.`);
    runtime.pendingOutcome = runtime.enemyHp === 0 ? "victory" : "enemy";
  } else if (action.category === "escape") {
    const canEscape = !action.escape?.require || checkCondition(action.escape.require, full);
    if (canEscape) {
      runtime.outbox.push(action.escape?.successMessage ?? action.message ?? "Escapas.");
      runtime.pendingOutcome = "escape";
    } else {
      runtime.outbox.push(action.escape?.failMessage ?? "No puedes escapar todavía.");
      runtime.pendingOutcome = "enemy";
    }
  } else {
    if (action.message) runtime.outbox.push(action.message);
    runtime.pendingOutcome = action.outcome ?? "enemy";
  }

  if (action.once) runtime.usedActions.add(action.id);
  if (!setPhase(runtime, "action")) return null;
  return action;
}

function startDodge(runtime) {
  const patterns = runtime.enemy.patterns;
  const ordered = runtime.patternQueue.length
    ? runtime.patternQueue[runtime.patternIndex % runtime.patternQueue.length]
    : null;
  const pattern = (ordered
    ? patterns.find((item) => item.id === ordered)
    : patterns[runtime.patternIndex % patterns.length]) ?? patterns[0];
  if (!pattern) {
    runtime.pendingOutcome = "enemy";
    setPhase(runtime, "resolve");
    return;
  }
  runtime.player.x = runtime.arena.x + runtime.arena.w / 2 - runtime.player.w / 2;
  runtime.player.y = runtime.arena.y + runtime.arena.h - runtime.player.h - 10;
  runtime.dodge = {
    patternId: pattern.id,
    elapsed: 0,
    duration: pattern.duration,
    events: pattern.events.map((event) => ({ ...event, done: false })),
    projectiles: [],
    nextId: 1,
    damageTaken: 0,
    hits: 0,
  };
  setPhase(runtime, "dodge");
}

const arenaX = (event, arena, fallback) =>
  event.x ?? (event.xRatio === undefined ? fallback : arena.x + arena.w * event.xRatio);
const arenaY = (event, arena, fallback) =>
  event.y ?? (event.yRatio === undefined ? fallback : arena.y + arena.h * event.yRatio);

const ATTACKS = {
  line: (event, runtime) => {
    const w = integer(event.w, 12, 2, 80);
    const h = integer(event.h, 12, 2, 80);
    const speed = Math.max(0, Number(event.speed ?? 90));
    const arena = runtime.arena;
    const from = event.from ?? "left";
    const base = {
      w, h,
      damage: integer(event.damage, runtime.enemy.damage, 0, 99),
      color: event.color ?? "#d98a86",
    };
    if (from === "right") return {
      ...base, x: arena.x + arena.w,
      y: arenaY(event, arena, arena.y + arena.h / 2), vx: -speed, vy: 0,
    };
    if (from === "top") return {
      ...base, x: arenaX(event, arena, arena.x + arena.w / 2),
      y: arena.y, vx: 0, vy: speed,
    };
    if (from === "bottom") return {
      ...base, x: arenaX(event, arena, arena.x + arena.w / 2),
      y: arena.y + arena.h, vx: 0, vy: -speed,
    };
    return {
      ...base, x: arena.x,
      y: arenaY(event, arena, arena.y + arena.h / 2), vx: speed, vy: 0,
    };
  },
  points: (event, runtime) => {
    const arena = runtime.arena;
    return {
      x: Number(arenaX(event, arena, arena.x + arena.w / 2)),
      y: Number(arenaY(event, arena, arena.y)),
      w: integer(event.w, 10, 2, 80),
      h: integer(event.h, 10, 2, 80),
      vx: Number(event.vx ?? 0),
      vy: Number(event.vy ?? 90),
      damage: integer(event.damage, runtime.enemy.damage, 0, 99),
      color: event.color ?? "#c7a3d8",
    };
  },
};

export function registerAttack(type, spawn) {
  ATTACKS[type] = spawn;
}

function updateDodge(runtime, dt, input) {
  const dodge = runtime.dodge;
  if (!dodge) return;
  dodge.elapsed += dt;

  const arena = runtime.arena;
  let dx = Number(input?.dx ?? 0);
  let dy = Number(input?.dy ?? 0);
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
  }
  runtime.player.x = clamp(
    runtime.player.x + dx * runtime.player.speed * dt,
    arena.x, arena.x + arena.w - runtime.player.w,
  );
  runtime.player.y = clamp(
    runtime.player.y + dy * runtime.player.speed * dt,
    arena.y, arena.y + arena.h - runtime.player.h,
  );

  for (const event of dodge.events) {
    if (event.done || dodge.elapsed < event.at) continue;
    event.done = true;
    const spawn = ATTACKS[event.type];
    if (!spawn) continue;
    const projectile = spawn(event, runtime);
    if (projectile) dodge.projectiles.push({ ...projectile, id: dodge.nextId++ });
  }

  for (const projectile of dodge.projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    if (projectile.hit || !overlaps(runtime.player, projectile)) continue;
    // Una colision se contabiliza una sola vez: el proyectil se descarta.
    projectile.hit = true;
    dodge.damageTaken += projectile.damage;
    dodge.hits += 1;
    runtime.flash.player = 0.28;
  }
  dodge.projectiles = dodge.projectiles.filter((projectile) =>
    !projectile.hit &&
    projectile.x + projectile.w > arena.x &&
    projectile.x < arena.x + arena.w &&
    projectile.y + projectile.h > arena.y &&
    projectile.y < arena.y + arena.h);

  if (dodge.elapsed >= dodge.duration) finishDodge(runtime);
}

function finishDodge(runtime) {
  if (!runtime.dodge || runtime.phase !== "dodge") return;
  const damage = runtime.dodge.damageTaken;
  if (damage) {
    runtime.player.hp = Math.max(0, runtime.player.hp - damage);
    runtime.damageTaken += damage;
    runtime.outbox.push(`Recibes ${damage} de daño. Vida: ${runtime.player.hp}/${runtime.player.maxHp}.`);
  } else {
    runtime.outbox.push("Esquivas el patrón. No recibes daño.");
  }
  runtime.dodge = null;
  // Derrota provisional: no existe guardado todavia. Se marca la bandera, se
  // muestra el mensaje y se devuelve el control al escenario; una futura
  // recarga podra usar esa bandera sin inventar aqui un sistema de guardado.
  if (runtime.player.hp === 0) runtime.pendingOutcome = "defeat";
  setPhase(runtime, "resolve");
}

function enterOutcome(runtime, outcome, ctx) {
  const full = combatContext(runtime, ctx);
  const entry = runtime.enemy.outcomes[outcome] ?? {};
  const result = applyConsequences(
    entry.consequences ?? [],
    full,
    `combat:${runtime.instance}:outcome:${outcome}`,
  );
  runtime.outbox.push(...result.messages);
  if (entry.message ?? runtime.enemy.texts[outcome]) {
    runtime.outbox.push(entry.message ?? runtime.enemy.texts[outcome]);
  }
  runtime.dodge = null;
  runtime.result = { outcome, enemyId: runtime.enemy.id, encounterId: runtime.encounterId };
  const next = { victory: "victory", defeat: "defeat", escape: "escape", resolved: "resolved", forgiven: "forgiven" }[outcome];
  if (next && setPhase(runtime, next)) return true;
  return false;
}

function flushOutbox(runtime, messages) {
  if (messages.open || !runtime.outbox.length) return;
  openMessages(messages, runtime.outbox.shift());
}

export function updateCombat(runtime, dt, ctx, messages, input) {
  if (!runtime || runtime.readyToFinish) return;
  runtime.phaseTime += dt;
  runtime.flash.enemy = Math.max(0, runtime.flash.enemy - dt);
  runtime.flash.player = Math.max(0, runtime.flash.player - dt);
  flushOutbox(runtime, messages);

  if (runtime.phase === "dodge") {
    updateDodge(runtime, dt, input);
    return;
  }
  if (messages.open || runtime.outbox.length) return;

  if (runtime.phase === "intro") {
    openCombatMenu(runtime, ctx);
    setPhase(runtime, "player");
    return;
  }
  if (runtime.phase === "action") {
    const outcome = runtime.pendingOutcome;
    runtime.pendingOutcome = null;
    if (["victory", "escape", "resolved", "forgiven"].includes(outcome)) {
      enterOutcome(runtime, outcome, ctx);
      return;
    }
    runtime.outbox.push(runtime.enemy.texts.enemy[0] ?? runtime.enemy.texts.enemy);
    setPhase(runtime, "enemy");
    return;
  }
  if (runtime.phase === "enemy") {
    startDodge(runtime);
    return;
  }
  if (runtime.phase === "resolve") {
    const outcome = runtime.pendingOutcome;
    runtime.pendingOutcome = null;
    if (["victory", "defeat", "escape", "resolved", "forgiven"].includes(outcome)) {
      enterOutcome(runtime, outcome, ctx);
      return;
    }
    const full = combatContext(runtime, ctx);
    if (runtime.enemy.victoryWhen && checkCondition(runtime.enemy.victoryWhen, full)) {
      enterOutcome(runtime, "victory", ctx);
      return;
    }
    if (runtime.enemy.defeatWhen && checkCondition(runtime.enemy.defeatWhen, full)) {
      enterOutcome(runtime, "defeat", ctx);
      return;
    }
    if (runtime.enemyHp === 0) {
      enterOutcome(runtime, "victory", ctx);
      return;
    }
    if (runtime.player.hp === 0) {
      enterOutcome(runtime, "defeat", ctx);
      return;
    }
    runtime.patternIndex += 1;
    openCombatMenu(runtime, ctx);
    setPhase(runtime, "player");
    return;
  }
  if (["victory", "defeat", "escape", "resolved", "forgiven"].includes(runtime.phase)) {
    runtime.readyToFinish = true;
  }
}

// Registros reutilizados por las consecuencias declaradas en los enemigos.
registerCondition("enemyState", ({ key, value }, ctx) =>
  matchesValue(ctx?.combat?.enemyState?.[key], value));

registerEffect("enemyState", ({ key, value }, ctx) => {
  if (!ctx?.combat || typeof key !== "string" || !key) return false;
  ctx.combat.enemyState[key] = value;
  return {};
});

registerEffect("discover", ({ id }, ctx) => {
  if (typeof id !== "string" || !id || !ctx?.discovery) return false;
  ctx.discovery.found.add(id);
  return {};
});
