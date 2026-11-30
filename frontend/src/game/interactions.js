// Estado de objetos, disponibilidad de acciones y menu de opciones.
// Los tipos de accion se registran aqui; el bucle del juego no los conoce.

import { checkCondition, matchesValue, recordAction } from "./discovery.js";

// Un bloqueo puede ser de una accion concreta (`entidad:accion`) o de toda la
// entidad (`entidad`). Se comparte con el sistema de decisiones.
export const lockKey = (entity, action) => (action ? `${entity}:${action}` : entity);

export function createInteractionState(scene) {
  const objects = new Map();
  for (const entity of scene.entities) {
    if (entity.id) objects.set(entity.id, { ...(entity.state ?? {}) });
  }
  return { objects, ripples: [] };
}

export function getObjectState(state, target) {
  return state?.objects?.get(target.id) ?? target.state ?? {};
}

export function patchObjectState(state, target, patch) {
  const next = { ...getObjectState(state, target), ...patch };
  if (state?.objects) state.objects.set(target.id, next);
  return next;
}

// `when` admite la comparacion simple de estado de antes y condiciones
// registradas por tipo (descubrimientos, acciones previas, etc.).
export function matchesWhen(when, objectState, ctx) {
  if (!when) return true;
  if (when.type) return checkCondition(when, ctx);
  return Object.entries(when).every(([key, value]) =>
    matchesValue(objectState[key], value));
}

function contextOf(value) {
  return value?.state ? value : { state: value };
}

export function availableActions(target, ctxOrState) {
  const ctx = contextOf(ctxOrState);
  const objectState = getObjectState(ctx.state, target);
  const actions = target.actions ?? (target.interaction ? [target.interaction] : []);
  return actions.filter((action) => {
    if (ctx.decisions?.locks?.has(lockKey(target.id, action.id))) return false;
    if (ctx.decisions?.locks?.has(lockKey(target.id))) return false;
    return matchesWhen(action.when, objectState, ctx);
  });
}

function describe(target, action, ctx) {
  const objectState = getObjectState(ctx.state, target);
  const variants = action.descriptions ?? target.descriptions;
  if (variants) {
    for (const entry of variants) {
      if (matchesWhen(entry.when, objectState, ctx)) return entry.text ?? "";
    }
  }
  return action.description ?? target.description ?? "No hay nada destacable.";
}

const HANDLERS = {
  message: (target, action) => action.message ?? target.message ?? "",
  examine: describe,
  lamp: (target, action, ctx) => {
    const current = getObjectState(ctx.state, target);
    const lit = !(current.lit ?? target.state?.lit ?? target.lit ?? true);
    patchObjectState(ctx.state, target, { lit });
    return action.messages?.[String(lit)] ?? (lit ? "Lámpara encendida." : "Lámpara apagada.");
  },
  fountain: (target, action, ctx) => {
    ctx.state.ripples.push({
      x: target.x + target.w / 2,
      y: target.y + 16,
      age: 0,
    });
    return action.message ?? target.message ?? "";
  },
  toggle: (target, action, ctx) => {
    const current = getObjectState(ctx.state, target);
    const key = action.stateKey ?? "activo";
    const value = !(current[key] ?? false);
    patchObjectState(ctx.state, target, { [key]: value });
    return action.messages?.[String(value)] ?? "";
  },
  // El bucle abre el encuentro cuando ya no queden mensajes pendientes.
  encounter: (target, action, ctx) => {
    if (action.encounter) ctx.pendingEncounterId = action.encounter;
    return action.message ?? target.message ?? "Preparas el encuentro.";
  },
};

// Para agregar un tipo de accion nuevo no hace falta tocar GameCanvas.
export function registerInteraction(kind, handler) {
  HANDLERS[kind] = handler;
}

export function runAction(target, action, ctx) {
  recordAction(ctx.discovery, target, action);
  const handler = HANDLERS[action.kind] ?? HANDLERS.message;
  const result = handler(target, action, ctx);
  // Una accion puede desencadenar una decision explicita. El bucle decidira
  // cuando abrirla (despues de mostrar los mensajes pendientes).
  if (action.decision) ctx.pendingDecisionId = action.decision;
  return result;
}

export function createInteractionMenu() {
  return { open: false, target: null, options: [], index: 0, kind: "interaction" };
}

export function openInteractionMenu(menu, target, ctxOrState) {
  menu.options = availableActions(target, ctxOrState);
  menu.target = target;
  menu.index = 0;
  menu.kind = "interaction";
  menu.open = menu.options.length > 0;
  return menu.open;
}

export function moveInteractionMenu(menu, delta) {
  if (!menu.open || !menu.options.length) return;
  const count = menu.options.length;
  menu.index = (menu.index + delta + count) % count;
}

export function closeInteractionMenu(menu) {
  menu.open = false;
  menu.target = null;
  menu.options = [];
  menu.index = 0;
  menu.kind = null;
  menu.decisionId = null;
  menu.cancelable = false;
}

export function selectedAction(menu) {
  return menu.options[menu.index] ?? null;
}

// Una sola accion se ejecuta; varias abren el menu.
export function startInteraction(target, ctx) {
  const actions = availableActions(target, ctx);
  if (!actions.length) return null;
  if (actions.length === 1) return runAction(target, actions[0], ctx);
  openInteractionMenu(ctx.menu, target, ctx);
  return null;
}

export function confirmMenu(ctx) {
  const action = selectedAction(ctx.menu);
  const target = ctx.menu.target;
  closeInteractionMenu(ctx.menu);
  if (!action || !target) return null;
  return runAction(target, action, ctx);
}
