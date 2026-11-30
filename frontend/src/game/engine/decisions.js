// Decisiones explícitas: el mismo menú de interacción, con opciones y efectos.

import { checkCondition } from "./conditions.js";
import { applyEffects } from "./effects.js";
import { closeMenu } from "./interactions.js";

const DECISIONS = new Map();

export function defineDecision(def) {
  DECISIONS.set(def.id, def);
  return def;
}

export function getDecision(id) {
  return DECISIONS.get(id) ?? null;
}

export function allDecisions() {
  return [...DECISIONS.values()];
}

export function openDecision(id, ctx) {
  const def = getDecision(id);
  if (!def) return false;
  if (def.once !== false && ctx.run.actions.has(`decision:${id}`)) return false;
  if (def.when && !checkCondition(def.when, ctx)) return false;
  const options = def.options.filter((option) => !option.when || checkCondition(option.when, ctx));
  if (!options.length) return false;
  ctx.menu.options = options;
  ctx.menu.target = { id: def.id, label: def.prompt ?? def.name ?? def.id };
  ctx.menu.index = 0;
  ctx.menu.kind = "decision";
  ctx.menu.decisionId = id;
  ctx.menu.open = true;
  return true;
}

export function confirmDecision(ctx) {
  const def = getDecision(ctx.menu.decisionId);
  const option = ctx.menu.options[ctx.menu.index];
  closeMenu(ctx.menu);
  if (!def || !option) return false;
  ctx.run.actions.add(`decision:${def.id}`);
  if (option.message) ctx.pending.messages.push(option.message);
  applyEffects(option.effects, ctx);
  return true;
}
