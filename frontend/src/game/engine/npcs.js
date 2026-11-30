// NPCs: estado persistente por partida, patrullas simples y diálogos por
// variantes. Reutiliza condiciones y efectos del motor.

import { checkCondition } from "./conditions.js";
import { applyEffects } from "./effects.js";
import { moveEntity, overlaps } from "./movement.js";

export function ensureNpcState(run, npc) {
  if (!run.npc[npc.id]) {
    run.npc[npc.id] = {
      conversations: 0,
      introduced: false,
      state: { ...(npc.state ?? {}) },
      x: npc.x,
      y: npc.y,
      pathIndex: 0,
      wait: 0,
      facing: npc.facing ?? "down",
    };
  }
  return run.npc[npc.id];
}

export function createNpcRuntimes(scene, run) {
  return (scene.npcs ?? []).map((npc) => {
    const state = ensureNpcState(run, npc);
    return {
      ...npc,
      isNpc: true,
      label: npc.name,
      x: state.x ?? npc.x,
      y: state.y ?? npc.y,
      w: npc.w ?? 14,
      h: npc.h ?? 20,
      facing: state.facing ?? "down",
      moving: false,
      state,
    };
  });
}

export function isNpcVisible(npc, ctx) {
  return !npc.visible || checkCondition(npc.visible, ctx);
}

function pointIsFree(point, npc, scene) {
  const box = { x: point.x, y: point.y, w: npc.w, h: npc.h };
  return (
    box.x >= 0 && box.y >= 0 &&
    box.x + box.w <= scene.world.w && box.y + box.h <= scene.world.h &&
    !scene.solids.some((solid) => overlaps(box, solid))
  );
}

export function updateNpcs(npcs, dt, ctx) {
  for (const npc of npcs) {
    if (!isNpcVisible(npc, ctx) || ctx.blocked || npc.movement?.enabled === false) {
      npc.moving = false;
      continue;
    }
    const points = npc.movement?.points ?? [];
    if (npc.behavior !== "patrol" || !points.length) {
      npc.moving = false;
      continue;
    }
    if (npc.state.wait > 0) {
      npc.state.wait = Math.max(0, npc.state.wait - dt);
      npc.moving = false;
      continue;
    }
    let index = npc.state.pathIndex ?? 0;
    let point = null;
    for (let i = 0; i < points.length; i += 1) {
      const candidate = points[(index + i) % points.length];
      if (pointIsFree(candidate, npc, ctx.scene)) {
        point = candidate;
        index = (index + i) % points.length;
        break;
      }
    }
    if (!point) {
      npc.moving = false;
      continue;
    }
    npc.state.pathIndex = index;
    const dx = point.x - npc.x;
    const dy = point.y - npc.y;
    const distance = Math.hypot(dx, dy);
    const speed = npc.movement.speed ?? 50;
    if (distance < 1 || speed <= 0) {
      npc.x = point.x;
      npc.y = point.y;
      npc.state.pathIndex = (index + 1) % points.length;
      npc.state.wait = npc.movement.wait ?? 0.6;
      npc.moving = false;
    } else {
      const step = Math.min(distance, speed * dt);
      moveEntity(npc, (dx / distance) * step, (dy / distance) * step, ctx.scene.solids, ctx.scene.world);
      npc.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      npc.moving = true;
      if (Math.hypot(point.x - npc.x, point.y - npc.y) < 1.5) {
        npc.state.pathIndex = (index + 1) % points.length;
        npc.state.wait = npc.movement.wait ?? 0.6;
        npc.moving = false;
      }
    }
    npc.state.x = npc.x;
    npc.state.y = npc.y;
    npc.state.facing = npc.facing;
  }
}

function variantsOf(npc) {
  const dialogue = npc.dialogue ?? {};
  if (Array.isArray(dialogue)) return [{ lines: dialogue }];
  if (dialogue.variants?.length) return dialogue.variants;
  return [{ lines: dialogue.lines ?? ["..."] }];
}

export function selectDialogue(npc, ctx) {
  const values = { ...npc.state.state, conversations: npc.state.conversations };
  return variantsOf(npc).find((variant) => !variant.when || checkCondition(variant.when, { ...ctx, npcState: values }))
    ?? { lines: ["..."] };
}

export function talkToNpc(npc, ctx) {
  const variant = selectDialogue(npc, ctx);
  npc.state.conversations += 1;
  npc.state.introduced = true;
  applyEffects(variant.effects ?? [], ctx);
  if (variant.decision) ctx.pending.decision = variant.decision;
  const lines = Array.isArray(variant.lines) ? variant.lines : [variant.lines ?? "..."];
  return { lines, speaker: npc.name, portrait: npc.portrait ?? npc.id };
}
