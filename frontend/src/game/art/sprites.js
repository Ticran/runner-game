// Capa de dibujo de sprites sobre el unico atlas existente.
// No carga imagenes: reutiliza atlas.js y la metadata generada por
// tools/generate_visual_atlas.py. Los dibujos procedurales siguen siendo el
// fallback cuando el atlas todavia no esta listo.

import { ATLAS_TILE, drawAtlasTile, getAtlas } from "./atlas.js";
import { pick } from "./tiles.js";
import { SPRITE_FRAMES } from "./spriteFrames.js";

const DIRECTIONS = ["up", "down", "left", "right"];
const NPC_VARIANTS = SPRITE_FRAMES.__npcIds ?? {};

// Celdas del pack original que representan cada prop. Se teselan dentro del
// rectangulo logico de la entidad, sin tocar x/y/w/h ni colisiones.
export const PROP_TILES = {
  crate: [251, 252, 253, 254, 305, 306],
  crateOpen: [305, 306, 307, 251],
  barrel: [251, 254, 305, 306, 307],
  barrelBlue: [278, 279, 280, 251],
  lamp: [162, 163, 166, 167],
  lampDim: [189, 190, 193, 194],
  fountain: [170, 171, 197, 198, 224, 225],
  fountainRim: [97, 98, 99, 100, 124, 125],
  workbench: [381, 408, 410, 411],
  bench: [381, 381, 355, 356],
  benchScreen: [408, 410, 411, 270],
  board: [408, 409, 410, 411],
  boardOn: [270, 408, 410, 411],
  rock: [16, 17, 18, 43, 44],
  rubble: [16, 43, 44, 97, 98],
  fence: [355, 356, 357, 358],
  sign: [362, 363, 364, 365],
  panel: [378, 379, 387, 405, 406, 412],
  tech: [378, 379, 387, 405, 406, 407, 412, 413, 414, 415],
  window: [255, 258, 281, 308, 311, 339, 366, 413, 445, 472],
  door: [312, 339, 366, 446, 472],
  projectile: [410, 411, 408, 270],
};

export function hasSprites() {
  return Boolean(getAtlas());
}

export function drawFrame(ctx, name, x, y, alpha = 1) {
  const frame = SPRITE_FRAMES[name];
  if (!frame || !getAtlas()) return false;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  frame.ids.forEach((id, index) => {
    const col = index % frame.cols;
    const row = Math.floor(index / frame.cols);
    drawAtlasTile(
      ctx,
      id,
      Math.round(x) + col * ATLAS_TILE,
      Math.round(y) + row * ATLAS_TILE,
    );
  });
  ctx.restore();
  return true;
}

export function drawCharacter(ctx, variant, x, footY, options = {}) {
  const { facing = "down", moving = false, step = 0, flash = 0 } = options;
  const direction = DIRECTIONS.includes(facing) ? facing : "down";
  const frameIndex = moving ? (Math.floor(step * 2) % 2 === 0 ? 1 : 2) : 0;
  const name = `${variant}.${direction}.${frameIndex}`;
  const frame = SPRITE_FRAMES[name];
  if (!frame) return false;
  const w = frame.cols * ATLAS_TILE;
  const h = frame.rows * ATLAS_TILE;
  const dx = Math.round(x);
  const dy = Math.round(footY - h);
  if (!drawFrame(ctx, name, dx, dy)) return false;
  if (flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.7, flash * 1.6);
    ctx.fillStyle = "#fff1f1";
    ctx.fillRect(dx, dy, w, h);
    ctx.restore();
  }
  return true;
}

export function npcVariant(npc) {
  return NPC_VARIANTS[npc?.id] ?? "paseante";
}

export function drawEnemySprite(ctx, enemyId, cx, baseY, sway = 0, frame = 0, flash = 0) {
  const variant = enemyId === "nucleo-ia" ? "core" : "echo";
  const name = `enemy.${variant}.${frame % 2}`;
  const sprite = SPRITE_FRAMES[name];
  if (!sprite) return false;
  const w = sprite.cols * ATLAS_TILE;
  const h = sprite.rows * ATLAS_TILE;
  const dx = Math.round(cx - w / 2);
  const dy = Math.round(baseY + sway - h);
  if (!drawFrame(ctx, name, dx, dy)) return false;
  if (flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, flash * 1.5);
    ctx.fillStyle = "#ffe6ef";
    ctx.fillRect(dx, dy, w, h);
    ctx.restore();
  }
  return true;
}

export function drawProp(ctx, role, x, y, w, h, salt = 0) {
  const pool = PROP_TILES[role];
  if (!pool || !getAtlas()) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const startX = Math.floor(x / ATLAS_TILE) * ATLAS_TILE;
  const startY = Math.floor(y / ATLAS_TILE) * ATLAS_TILE;
  for (let ty = startY; ty < y + h; ty += ATLAS_TILE) {
    for (let tx = startX; tx < x + w; tx += ATLAS_TILE) {
      drawAtlasTile(ctx, pick(pool, tx, ty, salt), tx, ty);
    }
  }
  ctx.restore();
  return true;
}

export function drawProjectile(ctx, projectile) {
  const pool = PROP_TILES.projectile;
  if (!pool || !getAtlas()) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.beginPath();
  ctx.rect(projectile.x, projectile.y, projectile.w, projectile.h);
  ctx.clip();
  drawAtlasTile(ctx, pool[0], projectile.x - 3, projectile.y - 3);
  ctx.restore();
  return true;
}

// Marcos pixelados: se conserva el texto y la geometria de los paneles; solo
// se sustituyen las lineas suaves por esquinas de 2 px y remaches del atlas.
export function drawUiFrame(ctx, x, y, w, h, role = "panel") {
  if (!getAtlas()) return false;
  const pool = PROP_TILES[role] ?? PROP_TILES.panel;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "rgba(6, 11, 15, 0.94)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#5d6a68";
  ctx.fillRect(x + 2, y, w - 4, 2);
  ctx.fillRect(x + 2, y + h - 2, w - 4, 2);
  ctx.fillRect(x, y + 2, 2, h - 4);
  ctx.fillRect(x + w - 2, y + 2, 2, h - 4);
  drawAtlasTile(ctx, pool[0], x, y);
  drawAtlasTile(ctx, pool[0], x + w - ATLAS_TILE, y);
  drawAtlasTile(ctx, pool[0], x, y + h - ATLAS_TILE);
  drawAtlasTile(ctx, pool[0], x + w - ATLAS_TILE, y + h - ATLAS_TILE);
  ctx.restore();
  return true;
}

export { SPRITE_FRAMES };
