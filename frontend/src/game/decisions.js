// Decisiones explicitas e implicitas, consecuencias ordenadas y estado global.
// Reutiliza condiciones, registro de acciones y el menu del motor.

import {
  checkCondition, matchesValue, recordAction, registerCondition,
} from "./discovery.js";
import {
  closeInteractionMenu, createInteractionMenu, lockKey, matchesWhen,
} from "./interactions.js";

const OK = Object.freeze({});
const ok = () => OK;

export function normalizeDecision(raw) {
  return {
    id: raw.id,
    name: raw.name ?? raw.id,
    kind: raw.kind === "implicit" ? "implicit" : "explicit",
    prompt: raw.prompt ?? null,
    once: raw.once !== false,
    cancelable: Boolean(raw.cancelable),
    when: raw.when ?? null,
    require: raw.require ?? null,
    trigger: raw.trigger ?? null,
    options: (raw.options ?? []).map((option) => ({
      ...option,
      id: option.id,
      label: option.label ?? option.id,
      when: option.when ?? null,
      consequences: option.consequences ?? [],
    })),
    consequences: raw.consequences ?? [],
    cancelConsequences: raw.cancelConsequences ?? [],
  };
}

// El estado es de la partida: App lo crea una vez y lo comparte entre escenarios.
// No copia `discovery` ni `npcState`; solo guarda lo que el sistema de
// decisiones necesita distinguir.
export function createDecisionState(scenes) {
  const list = Array.isArray(scenes) ? scenes : [scenes];
  const definitions = new Map();
  const locks = new Set();
  for (const scene of list) {
    for (const decision of scene?.decisions ?? []) {
      if (decision.id) definitions.set(decision.id, decision);
    }
    for (const key of scene?.lockedInteractions ?? []) locks.add(key);
  }
  return {
    decisions: new Map(),
    flags: {},
    relevantActions: new Set(),
    consequences: new Set(),
    locks,
    definitions,
  };
}

export function hasDecision(state, id) {
  return Boolean(state?.decisions?.has(id));
}

export function getDecisionEntry(state, id) {
  return state?.decisions?.get(id) ?? null;
}

function markDecision(state, decision, optionId) {
  if (!state?.decisions || !decision?.id || typeof optionId !== "string" || !optionId) return false;
  const previous = state.decisions.get(decision.id);
  if (previous && decision.once !== false) return false;
  state.decisions.set(decision.id, {
    id: decision.id,
    option: optionId,
    count: (previous?.count ?? 0) + 1,
  });
  return true;
}

export function getFlag(state, key) {
  return state?.flags?.[key];
}

export function hasConsequence(state, id) {
  return Boolean(state?.consequences?.has(id));
}

// `locks` guarda interacciones bloqueadas. Se expone para que el bucle pueda
// filtrar candidatos antes de mostrar el aviso de interaccion.
export function isLocked(state, entity, action) {
  return Boolean(state?.locks?.has(lockKey(entity, action)));
}

// Convencion: un efecto devuelve `false` si falla, `ok()` si solo muta estado
// y `{ messages }` cuando además debe mostrarse un texto. Así se ejecuta una
// sola vez por consecuencia.
const EFFECTS = {
  flag: ({ key, value }, ctx) => {
    if (typeof key !== "string" || !key) return false;
    ctx.decisions.flags[key] = value;
    return ok();
  },

  decision: ({ id, option }, ctx) => {
    const target = getDecision(ctx, id);
    if (!target) return false;
    return markDecision(ctx.decisions, target, option ?? "indirecta") ? ok() : false;
  },

  action: ({ entity, action }, ctx) => {
    if (typeof entity !== "string" || typeof action !== "string") return false;
    recordAction(ctx.discovery, { id: entity }, { id: action });
    return ok();
  },

  relevantAction: ({ entity, action }, ctx) => {
    if (typeof entity !== "string" || typeof action !== "string") return false;
    recordAction(ctx.discovery, { id: entity }, { id: action });
    ctx.decisions.relevantActions.add(`${entity}:${action}`);
    return ok();
  },

  // Los estados de objetos viven por escenario: solo se parchea el actual.
  // Para afectar a otro escenario se usa una bandera global.
  object: ({ entity, key, value }, ctx) => {
    if (typeof entity !== "string" || typeof key !== "string" || !key) return false;
    if (!ctx.state?.objects || !ctx.scene?.entities?.some((item) => item.id === entity)) return false;
    const current = ctx.state.objects.get(entity) ?? {};
    ctx.state.objects.set(entity, { ...current, [key]: value });
    return ok();
  },

  // El estado del NPC es global; puede modificarse aunque el NPC este en otro
  // escenario, siempre que exista en la partida.
  npc: ({ entity, key, value, area }, ctx) => {
    if (typeof entity !== "string" || typeof key !== "string" || !key) return false;
    const entry = ctx.npcState?.[entity] ?? ctx.npcs?.find((npc) => npc.id === entity)?.state;
    if (!entry) return false;
    if (area === "entry") entry[key] = value;
    else entry.state[key] = value;
    return ok();
  },

  reveal: ({ entity }, ctx) => {
    if (typeof entity !== "string" || !entity) return false;
    ctx.discovery.revealed.add(entity);
    return ok();
  },

  lock: ({ entity, action }, ctx) => {
    if (typeof entity !== "string" || !entity) return false;
    ctx.decisions.locks.add(lockKey(entity, action));
    return ok();
  },

  unlock: ({ entity, action }, ctx) => {
    if (typeof entity !== "string" || !entity) return false;
    ctx.decisions.locks.delete(lockKey(entity, action));
    return ok();
  },

  message: ({ text }) => {
    const lines = Array.isArray(text)
      ? text.filter((line) => typeof line === "string")
      : typeof text === "string" ? [text] : null;
    return lines?.length ? { messages: lines } : false;
  },
};

export function registerEffect(type, apply) {
  EFFECTS[type] = apply;
}

// Ejecuta en orden y devuelve los mensajes que debe mostrar el bucle. Un grupo
// ya ejecutado no vuelve a aplicarse: asi una decision unica no duplica effects.
export function applyConsequences(consequences = [], ctx, groupId = null) {
  const messages = [];
  if (groupId && ctx.decisions?.consequences?.has(groupId)) {
    return { applied: 0, skipped: consequences.length, messages };
  }

  let applied = 0;
  let skipped = 0;
  for (const effect of consequences) {
    const run = effect && EFFECTS[effect.type];
    const result = run ? run(effect, ctx) : false;
    if (!result || result === false) {
      skipped += 1;
      continue;
    }
    applied += 1;
    if (Array.isArray(result.messages)) messages.push(...result.messages);
    else if (typeof result.messages === "string") messages.push(result.messages);
  }
  if (groupId) ctx.decisions.consequences.add(groupId);
  return { applied, skipped, messages };
}

export function getDecision(ctx, id) {
  return ctx?.decisions?.definitions?.get(id)
    ?? ctx?.scene?.decisions?.find((decision) => decision.id === id)
    ?? null;
}

export function getAvailableOptions(decision, ctx) {
  if (!decision) return [];
  return decision.options.filter((option) =>
    typeof option.id === "string" && option.id &&
    (!option.when || matchesWhen(option.when, {}, ctx)));
}

export function chooseDecision(decision, option, ctx) {
  if (!decision || !option || !decision.options.includes(option)) return null;
  if (decision.once && hasDecision(ctx.decisions, decision.id)) return null;
  if (option.when && !matchesWhen(option.when, {}, ctx)) return null;

  const common = applyConsequences(
    decision.consequences,
    ctx,
    `decision:${decision.id}:common`,
  );
  const chosen = applyConsequences(
    option.consequences,
    ctx,
    `decision:${decision.id}:${option.id}`,
  );
  markDecision(ctx.decisions, decision, option.id);
  return {
    decision,
    option,
    messages: [...common.messages, ...chosen.messages],
  };
}

export function createDecisionMenu() {
  const menu = createInteractionMenu();
  menu.kind = "decision";
  return menu;
}

export function openDecisionMenu(menu, decision, ctx) {
  if (!menu || menu.open || !decision) return false;
  if (decision.when && !matchesWhen(decision.when, {}, ctx)) return false;
  if (decision.once && hasDecision(ctx.decisions, decision.id)) return false;
  const options = getAvailableOptions(decision, ctx);
  if (!options.length) return false;

  menu.target = {
    id: decision.id,
    label: decision.prompt ?? decision.name ?? decision.id,
  };
  menu.options = options;
  menu.index = 0;
  menu.open = true;
  menu.kind = "decision";
  menu.decisionId = decision.id;
  menu.cancelable = decision.cancelable;
  return true;
}

export function confirmDecisionMenu(menu, ctx) {
  if (!menu.open || menu.kind !== "decision") return null;
  const decision = getDecision(ctx, menu.decisionId);
  const option = menu.options[menu.index] ?? null;
  closeInteractionMenu(menu);
  if (!decision || !option) return null;
  const result = chooseDecision(decision, option, ctx);
  return result ?? { decision, option: null, messages: [], rejected: true };
}

export function cancelDecisionMenu(menu, ctx) {
  if (!menu.open || menu.kind !== "decision") return null;
  const decision = getDecision(ctx, menu.decisionId);
  if (!decision?.cancelable) return null;
  closeInteractionMenu(menu);
  const result = applyConsequences(
    decision.cancelConsequences,
    ctx,
    `cancel:${decision.id}`,
  );
  return { decision, cancelled: true, messages: result.messages };
}

// Solo las decisiones declaradas como implicitas se evalulan: caminar o abrir
// un menu comun no se convierte en decision narrativa.
export function evaluateImplicitDecisions(ctx) {
  const found = [];
  for (const decision of ctx.scene?.decisions ?? []) {
    if (decision.kind !== "implicit" || !decision.id) continue;
    if (decision.once && hasDecision(ctx.decisions, decision.id)) continue;
    if (decision.when && !matchesWhen(decision.when, {}, ctx)) continue;
    if (decision.require && !checkCondition(decision.require, ctx)) continue;
    if (!checkCondition(decision.trigger, ctx)) continue;

    markDecision(ctx.decisions, decision, "implicita");
    const result = applyConsequences(
      decision.consequences,
      ctx,
      `implicit:${decision.id}`,
    );
    found.push({ decision, messages: result.messages });
  }
  return found;
}

// Condiciones nuevas, registradas en el mismo registro que ya usa el motor.
registerCondition("decision", ({ id, option }, ctx) => {
  const entry = getDecisionEntry(ctx?.decisions, id);
  if (!entry) return false;
  if (!option) return true;
  const options = Array.isArray(option) ? option : [option];
  return options.includes(entry.option);
});

registerCondition("flag", ({ key, value }, ctx) =>
  matchesValue(ctx?.decisions?.flags?.[key], value));

registerCondition("unlocked", ({ entity, action }, ctx) =>
  !ctx?.decisions?.locks?.has(lockKey(entity, action)));

registerCondition("locked", ({ entity, action }, ctx) =>
  Boolean(ctx?.decisions?.locks?.has(lockKey(entity, action))));

registerCondition("relevantAction", ({ entity, action }, ctx) =>
  Boolean(ctx?.decisions?.relevantActions?.has(`${entity}:${action}`)));

registerCondition("consequence", ({ id }, ctx) =>
  Boolean(ctx?.decisions?.consequences?.has(id)));
