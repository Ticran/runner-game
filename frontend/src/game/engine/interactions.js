// Estado de objetos, disponibilidad de acciones y menú de interacción.
// Los tipos de acción se registran acá; el bucle del juego no los conoce.

import { checkCondition } from "./conditions.js";
import { applyEffects } from "./effects.js";
import { talkToNpc } from "./npcs.js";

export function getObjectState(ctx, entity) {
  const sceneId = ctx.scene.id;
  return ctx.run.objects?.[sceneId]?.[entity.id] ?? entity.state ?? {};
}

export function patchObjectState(ctx, entity, patch) {
  const sceneId = ctx.scene.id;
  const objects = ctx.run.objects[sceneId] ?? (ctx.run.objects[sceneId] = {});
  objects[entity.id] = { ...getObjectState(ctx, entity), ...patch };
  return objects[entity.id];
}

export function availableActions(target, ctx) {
  return (target.actions ?? []).filter((action) =>
    (!action.when || checkCondition(action.when, ctx)) &&
    (!action.once || !ctx.run.actions.has(`${target.id}:${action.id}`)));
}

const HANDLERS = {
  talk: (target, action, ctx) => {
    const dialogue = talkToNpc(target, ctx);
    if (dialogue.lines.length) ctx.pending.dialogue = dialogue;
    return true;
  },

  message: (target, action, ctx) => {
    if (action.message) ctx.pending.messages.push(action.message);
    return true;
  },

  examine: (target, action, ctx) => {
    const variants = action.descriptions ?? target.descriptions;
    if (variants) {
      const match = variants.find((entry) => !entry.when || checkCondition(entry.when, ctx));
      ctx.pending.messages.push(match?.text ?? action.description ?? "No hay nada nuevo.");
    } else if (action.message) {
      ctx.pending.messages.push(action.message);
    }
    return true;
  },

  toggle: (target, action, ctx) => {
    const key = action.key ?? "abierto";
    const current = getObjectState(ctx, target)[key];
    patchObjectState(ctx, target, { [key]: !current });
    const messages = action.messages ?? {};
    const message = messages[String(!current)] ?? action.message;
    if (message) ctx.pending.messages.push(message);
    return true;
  },

  take: (target, action, ctx) => {
    if (action.taken) return false;
    patchObjectState(ctx, target, { taken: true });
    return true;
  },

  decision: (target, action, ctx) => {
    if (action.decision) ctx.pending.decision = action.decision;
    if (action.message) ctx.pending.messages.push(action.message);
    return true;
  },

  travel: (target, action, ctx) => {
    if (action.message) ctx.pending.messages.push(action.message);
    return true;
  },

  terminal: (target, action, ctx) => {
    if (action.message) ctx.pending.messages.push(action.message);
    return true;
  },

  ending: (target, action, ctx) => {
    if (action.message) ctx.pending.messages.push(action.message);
    return true;
  },
};

export function registerInteraction(kind, handler) {
  HANDLERS[kind] = handler;
}

export function runAction(target, action, ctx) {
  const key = `${target.id}:${action.id}`;
  ctx.run.actions.add(key);
  const handler = HANDLERS[action.kind] ?? HANDLERS.message;
  handler(target, action, ctx);
  applyEffects(action.effects, ctx);
  return true;
}

export function createMenu() {
  return { open: false, target: null, options: [], index: 0, kind: null, decisionId: null };
}

export function openInteractionMenu(menu, target, ctx) {
  menu.options = availableActions(target, ctx);
  menu.target = target;
  menu.index = 0;
  menu.kind = "interaction";
  menu.open = menu.options.length > 1;
  return menu.open;
}

export function moveMenu(menu, delta) {
  if (!menu.open || !menu.options.length) return;
  menu.index = (menu.index + delta + menu.options.length) % menu.options.length;
}

export function closeMenu(menu) {
  menu.open = false;
  menu.target = null;
  menu.options = [];
  menu.index = 0;
  menu.kind = null;
  menu.decisionId = null;
}

export function startInteraction(target, ctx) {
  const actions = availableActions(target, ctx);
  if (!actions.length) return false;
  if (actions.length === 1) return runAction(target, actions[0], ctx);
  openInteractionMenu(ctx.menu, target, ctx);
  return true;
}

export function confirmInteraction(ctx) {
  const action = ctx.menu.options[ctx.menu.index];
  const target = ctx.menu.target;
  closeMenu(ctx.menu);
  if (!action || !target) return false;
  return runAction(target, action, ctx);
}
