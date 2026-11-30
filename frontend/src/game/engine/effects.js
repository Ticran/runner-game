// Efectos narrativos. Es el unico lugar que muta el estado de la partida a
// partir de datos. Combate, diálogos, misiones e interacciones lo reutilizan.

import { checkCondition } from "./conditions.js";

const EFFECTS = {
  flag: ({ key, value = true }, ctx) => {
    if (!key) return false;
    ctx.run.flags[key] = value;
    return true;
  },

  clearFlag: ({ key }, ctx) => {
    if (!key) return false;
    delete ctx.run.flags[key];
    return true;
  },

  discover: ({ id }, ctx) => {
    if (!id) return false;
    for (const item of Array.isArray(id) ? id : [id]) ctx.run.discovered.add(item);
    return true;
  },

  reveal: ({ id }, ctx) => {
    if (!id) return false;
    for (const item of Array.isArray(id) ? id : [id]) ctx.run.revealed.add(item);
    return true;
  },

  action: ({ id }, ctx) => {
    if (!id) return false;
    ctx.run.actions.add(id);
    return true;
  },

  item: ({ id, amount = 1 }, ctx) => {
    if (!id || amount <= 0) return false;
    ctx.run.items.set(id, (ctx.run.items.get(id) ?? 0) + amount);
    return true;
  },

  removeItem: ({ id, amount = 1 }, ctx) => {
    const current = ctx.run.items.get(id) ?? 0;
    if (!id || current < amount) return false;
    if (current === amount) ctx.run.items.delete(id);
    else ctx.run.items.set(id, current - amount);
    return true;
  },

  command: ({ id }, ctx) => {
    if (!id) return false;
    const isNew = !ctx.run.commands.has(id);
    ctx.run.commands.add(id);
    if (isNew) ctx.run.history.push(`comando desbloqueado: ${id}`);
    return true;
  },

  quest: ({ id, status, step, reward = true }, ctx) => {
    if (!id) return false;
    const entry = ctx.run.quests[id] ?? { status: "active", step: 0 };
    if (status) entry.status = status;
    if (step !== undefined) entry.step = step;
    ctx.run.quests[id] = entry;
    if (reward && status === "done") {
      for (const effect of ctx.questRewards?.[id] ?? []) applyEffects([effect], ctx);
    }
    return true;
  },

  npc: ({ id, key, value, conversations }, ctx) => {
    if (!id) return false;
    const entry = ctx.run.npc[id] ?? (ctx.run.npc[id] = { conversations: 0, state: {} });
    if (key) entry.state[key] = value;
    if (conversations !== undefined) entry.conversations = conversations;
    return true;
  },

  relationship: ({ id, delta = 1, value }, ctx) => {
    if (!id) return false;
    const current = ctx.run.relationships[id] ?? 0;
    ctx.run.relationships[id] = value !== undefined ? value : current + delta;
    return true;
  },

  object: ({ entity, key, value }, ctx) => {
    if (!entity || !key) return false;
    const sceneId = ctx.scene?.id;
    const objects = ctx.run.objects[sceneId] ?? (ctx.run.objects[sceneId] = {});
    objects[entity] = { ...(objects[entity] ?? {}), [key]: value };
    return true;
  },

  travel: ({ scene, x, y, chapter }, ctx) => {
    if (!scene) return false;
    ctx.pending.travel = { scene, x, y, chapter };
    return true;
  },

  combat: ({ id }, ctx) => {
    if (!id) return false;
    ctx.pending.combat = id;
    return true;
  },

  ending: ({ id }, ctx) => {
    if (!id) return false;
    ctx.run.flags.ending = id;
    ctx.run.flags.finished = true;
    ctx.pending.ending = id;
    return true;
  },

  heal: ({ amount = 4 }, ctx) => {
    if (!ctx.combat) return false;
    ctx.combat.player.hp = Math.min(ctx.combat.player.maxHp, ctx.combat.player.hp + amount);
    return true;
  },

  enemy: ({ key, value }, ctx) => {
    if (!ctx.combat || !key) return false;
    ctx.combat.enemyState[key] = value;
    return true;
  },

  message: ({ text }, ctx) => {
    const lines = Array.isArray(text) ? text : [text];
    const clean = lines.filter((line) => typeof line === "string" && line.trim());
    if (!clean.length) return false;
    ctx.pending.messages.push(...clean);
    return true;
  },

  conditional: ({ when, then = [], otherwise = [] }, ctx) => {
    const branch = checkCondition(when, ctx) ? then : otherwise;
    return applyEffects(branch, ctx) > 0;
  },
};

export function registerEffect(type, apply) {
  EFFECTS[type] = apply;
}

export function applyEffects(effects = [], ctx) {
  let applied = 0;
  for (const effect of effects) {
    if (!effect) continue;
    const run = EFFECTS[effect.type];
    if (run && run(effect, ctx)) applied += 1;
  }
  return applied;
}
