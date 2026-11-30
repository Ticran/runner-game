import { PLAYER } from "./config.js";

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const hitbox = (p) => ({ x: p.x, y: p.y, w: p.w, h: p.h });

export function overlaps(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function moveAxis(player, axis, amount, solids, world) {
  if (!amount) return;
  player[axis] += amount;

  let box = hitbox(player);
  for (const solid of solids) {
    if (!overlaps(box, solid)) continue;
    if (axis === "x") {
      player.x = amount > 0 ? solid.x - player.w : solid.x + solid.w;
    } else {
      player.y = amount > 0 ? solid.y - player.h : solid.y + solid.h;
    }
    box = hitbox(player);
  }

  if (axis === "x") player.x = clamp(player.x, 0, world.w - player.w);
  else player.y = clamp(player.y, 0, world.h - player.h);
}

// Movimiento por ejes: permite deslizarse a lo largo de una pared.
export function movePlayer(player, dx, dy, solids, world) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
  for (let i = 0; i < steps; i += 1) {
    moveAxis(player, "x", dx / steps, solids, world);
    moveAxis(player, "y", dy / steps, solids, world);
  }
}

// La camara solo se desplaza cuando el jugador sale de una zona muerta central.
export function updateCamera(camera, player, view, world, dt, deadzone = 0.16) {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  const halfW = view.w / 2;
  const halfH = view.h / 2;
  const marginX = view.w * deadzone;
  const marginY = view.h * deadzone;

  let targetX = camera.x;
  let targetY = camera.y;
  if (px - camera.x < halfW - marginX)
    targetX = px - (halfW - marginX);
  else if (px - camera.x > halfW + marginX)
    targetX = px - (halfW + marginX);
  if (py - camera.y < halfH - marginY)
    targetY = py - (halfH - marginY);
  else if (py - camera.y > halfH + marginY)
    targetY = py - (halfH + marginY);

  const maxX = world.w - view.w;
  const maxY = world.h - view.h;
  const smooth = 1 - Math.exp(-dt * 8);
  camera.x = clamp(
    camera.x + (clamp(targetX, 0, maxX) - camera.x) * smooth,
    0,
    maxX,
  );
  camera.y = clamp(
    camera.y + (clamp(targetY, 0, maxY) - camera.y) * smooth,
    0,
    maxY,
  );
}

// Cada entidad puede definir su propio `interaction.radius` o `interaction.area`.
// Sin esos campos se conserva el radio global de siempre.
export function findInteractable(player, interactables, radius) {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  let nearest = null;
  let best = Infinity;

  for (const item of interactables) {
    const area = item.interaction?.area;
    const useRadius = item.interaction?.radius ?? radius;
    let distance;

    if (area) {
      if (!overlaps(player, area)) continue;
      distance = 0;
    } else {
      const ox = clamp(cx, item.x, item.x + item.w);
      const oy = clamp(cy, item.y, item.y + item.h);
      distance = (cx - ox) ** 2 + (cy - oy) ** 2;
      if (distance > useRadius * useRadius) continue;
    }

    if (distance < best) {
      best = distance;
      nearest = item;
    }
  }
  return nearest;
}

// El registro de acciones de interaccion vive en interactions.js. Se
// re-exporta aqui para no romper codigo que lo importaba desde este modulo.
export { registerInteraction } from "./interactions.js";

export function createPlayer(spawn) {
  return {
    type: "player",
    x: spawn.x,
    y: spawn.y,
    w: PLAYER.w,
    h: PLAYER.h,
    facing: "down",
    moving: false,
    step: 0,
  };
}
