// Un jugador automático para comprobar que cada ataque se puede ganar.
import { ARENA, PLAYER, updateFight, pressLane, hitAt, warningRect } from "../src/game/engine/fight.js";

const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// El lugar libre más cercano según los avisos que se ven ahora.
function refuge(fight) {
  const warnings = fight.hazards
    .map((hazard) => ({ hazard, rect: warningRect(hazard, fight.time) }))
    .filter((item) => item.rect)
    .sort((a, b) => a.hazard.t0 - b.hazard.t0);
  if (!warnings.length) return null;
  const first = warnings.filter((item) => item.hazard.t0 === warnings[0].hazard.t0).map((item) => item.rect);
  const { x, y } = fight.player;
  const covered = (px, py) => first.some((r) => px < r.x + r.w + 3 && px + PLAYER.w > r.x - 3 && py < r.y + r.h + 3 && py + PLAYER.h > r.y - 3);
  let best = null;
  for (let px = ARENA.x; px <= ARENA.x + ARENA.w - PLAYER.w; px += 5) {
    for (let py = ARENA.y; py <= ARENA.y + ARENA.h - PLAYER.h; py += 5) {
      const distance = Math.hypot(px - x, py - y);
      if (!covered(px, py) && (!best || distance < best.distance)) best = { x: px, y: py, distance };
    }
  }
  return best;
}

// Va hacia el refugio y de paso evita lo que está por tocarlo.
export function dodgeInput(fight) {
  const target = refuge(fight);
  let best = null;
  for (const [dx, dy] of DIRS) {
    let score = 0;
    const length = Math.hypot(dx, dy) || 1;
    const at = (ahead) => [
      clamp(fight.player.x + (dx / length) * PLAYER.speed * ahead, ARENA.x, ARENA.x + ARENA.w - PLAYER.w),
      clamp(fight.player.y + (dy / length) * PLAYER.speed * ahead, ARENA.y, ARENA.y + ARENA.h - PLAYER.h),
    ];
    for (let step = 1; step <= 10; step += 1) {
      const [x, y] = at(step * 0.05);
      if (hitAt(fight, x, y, fight.time + step * 0.05)) score += 100 - step * 6;
    }
    const [nx, ny] = at(0.08);
    if (target) score += Math.hypot(target.x - nx, target.y - ny) / 2;
    else score += Math.hypot(nx - (ARENA.x + ARENA.w / 2), ny - (ARENA.y + ARENA.h / 2)) / 100;
    if (!best || score < best.score) best = { dx, dy, score };
  }
  return { dx: best.dx, dy: best.dy, dash: Boolean(target && target.distance > 38) || best.score > 90 };
}

export function playFight(fight, { dodge = true, riff = "good", seconds = 400 } = {}) {
  const dt = 1 / 60;
  for (let i = 0; i < seconds * 60 && !fight.result; i += 1) {
    if (fight.phase === "riff") {
      if (riff === "good") {
        for (const note of fight.notes) {
          if (!note.state && fight.time >= note.time) pressLane(fight, note.lane);
        }
      } else if (riff === "mash" && i % 3 === 0) {
        pressLane(fight, (i / 3) % 3);
      }
    }
    updateFight(fight, dt, dodge && fight.phase === "dodge" ? dodgeInput(fight) : { dx: 0, dy: 0 });
  }
  return fight;
}
