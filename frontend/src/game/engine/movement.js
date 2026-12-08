import { PLAYER } from "./config.js";

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function overlaps(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function moveAxis(entity, axis, amount, solids, world) {
  if (!amount) return;
  entity[axis] += amount;
  let box = { x: entity.x, y: entity.y, w: entity.w, h: entity.h };
  for (const solid of solids) {
    if (!overlaps(box, solid)) continue;
    if (axis === "x") entity.x = amount > 0 ? solid.x - entity.w : solid.x + solid.w;
    else entity.y = amount > 0 ? solid.y - entity.h : solid.y + solid.h;
    box = { x: entity.x, y: entity.y, w: entity.w, h: entity.h };
  }
  if (axis === "x") entity.x = clamp(entity.x, 0, world.w - entity.w);
  else entity.y = clamp(entity.y, 0, world.h - entity.h);
}

export function moveEntity(entity, dx, dy, solids, world) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5));
  for (let i = 0; i < steps; i += 1) {
    moveAxis(entity, "x", dx / steps, solids, world);
    moveAxis(entity, "y", dy / steps, solids, world);
  }
}

// El personaje va un poco por debajo del centro: así se ven las fachadas y lo
// que queda adelante al subir, sin que el panel del objetivo lo tape.
const ANCHOR_Y = 0.64;

export function initialCamera(player, view, world) {
  return {
    x: clamp(player.x - view.w / 2, 0, Math.max(0, world.w - view.w)),
    y: clamp(player.y - view.h * ANCHOR_Y, 0, Math.max(0, world.h - view.h)),
  };
}

export function updateCamera(camera, player, view, world, dt) {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  const marginX = view.w * 0.18;
  const marginY = view.h * 0.08;
  let targetX = camera.x;
  let targetY = camera.y;
  if (px - camera.x < view.w / 2 - marginX) targetX = px - (view.w / 2 - marginX);
  else if (px - camera.x > view.w / 2 + marginX) targetX = px - (view.w / 2 + marginX);
  const centerY = view.h * ANCHOR_Y;
  if (py - camera.y < centerY - marginY) targetY = py - (centerY - marginY);
  else if (py - camera.y > centerY + marginY) targetY = py - (centerY + marginY);
  const smooth = 1 - Math.exp(-dt * 9);
  camera.x = clamp(camera.x + (clamp(targetX, 0, world.w - view.w) - camera.x) * smooth, 0, Math.max(0, world.w - view.w));
  camera.y = clamp(camera.y + (clamp(targetY, 0, world.h - view.h) - camera.y) * smooth, 0, Math.max(0, world.h - view.h));
}

export function findInteractable(player, list, radius = 54) {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  let best = null;
  let distance = Infinity;
  for (const item of list) {
    const useRadius = item.interaction?.radius ?? radius;
    const ox = clamp(cx, item.x, item.x + item.w);
    const oy = clamp(cy, item.y, item.y + item.h);
    const d = (cx - ox) ** 2 + (cy - oy) ** 2;
    if (d > useRadius * useRadius || d >= distance) continue;
    distance = d;
    best = item;
  }
  return best;
}

export function createPlayer(spawn) {
  return {
    type: "player",
    variant: "lee",
    x: spawn?.x ?? 100,
    y: spawn?.y ?? 100,
    w: PLAYER.w,
    h: PLAYER.h,
    facing: spawn?.facing ?? "down",
    moving: false,
    step: 0,
  };
}
