// Sistema visual global: sustituye el suelo procedural por celdas de 16 px del
// atlas Kenney adaptado, manteniendo el tile logico de 32 px del motor.
// Nunca toca geometria, colisiones ni entidades. Si el atlas falta, el suelo
// procedural dibujado por render.js queda intacto.

import { ATLAS_TILE, drawAtlasTile, getAtlas, whenAtlasReady } from "./atlas.js";
import { ROLES, pick, tileHash, inside } from "./tiles.js";
import { drawPrototypePatch } from "./prototypePatch.js";

// Pools verificados contra tilemap_packed.png (27x18, celdas de 16 px).
const SURFACES = {
  road: [
    432, 433, 434, 435, 436, 437, 438, 439, 440, 441,
    459, 460, 461, 462, 463, 464, 465, 466, 467, 468,
  ],
  sidewalk: [8, 9, 10, 11, 12, 13, 14, 15, 35, 36, 37, 38, 39, 40, 41, 42],
  plaza: [9, 10, 11, 12, 15, 88, 89, 90, 91, 92, 93, 94, 95, 96],
  interior: [81, 82, 83, 84, 85, 86, 87, 108, 109, 110, 111, 112, 113, 114, 115],
  brick: [16, 17, 18, 19, 20, 21, 22, 43, 44, 45, 46, 47, 48, 49],
  // Solo IDs opacos: los recortes transparentes se usan como overlays.
  grass: [5, 6, 55, 1, 29],
  tech: [378, 379, 387, 405, 406, 407, 412, 413, 414, 415],
  window: [255, 258, 281, 308, 311, 339, 366, 413, 445, 472],
  door: [312, 339, 366, 446, 472],
};

// Un solo lugar para definir que superficie representa cada zona de cada
// escena. Los indices corresponden a sectors/paths del propio scene data.
const ZONES = {
  prototipo: {
    base: "road",
    sectors: ["interior", "road", "plaza", "interior", "road", "tech"],
    paths: ["road", "road", "plaza", "brick", "plaza", "tech", "interior"],
  },
  patio: {
    base: "sidewalk",
    sectors: ["plaza", "plaza", "plaza"],
    paths: ["plaza", "brick", "plaza", "plaza"],
  },
};

const walls = new Map();
let subscribed = false;

function surfaceAt(scene, cx, cy) {
  const zones = ZONES[scene.id] ?? { base: "sidewalk", sectors: [], paths: [] };
  const wx = cx * ATLAS_TILE + ATLAS_TILE / 2;
  const wy = cy * ATLAS_TILE + ATLAS_TILE / 2;
  const pathIndex = (scene.paths ?? []).findIndex((rect) => inside(rect, wx, wy));
  if (pathIndex !== -1) return zones.paths[pathIndex] ?? zones.base;
  const sectorIndex = (scene.sectors ?? []).findIndex((rect) => inside(rect, wx, wy));
  if (sectorIndex !== -1) return zones.sectors[sectorIndex] ?? zones.base;
  return zones.base;
}

function paintFloor(entry) {
  const { canvas, scene, repaintDecor } = entry;
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cols = Math.ceil(canvas.width / ATLAS_TILE);
  const rows = Math.ceil(canvas.height / ATLAS_TILE);
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      const surface = surfaceAt(scene, cx, cy);
      const pool = SURFACES[surface] ?? SURFACES.sidewalk;
      drawAtlasTile(ctx, pick(pool, cx, cy, 17), cx * ATLAS_TILE, cy * ATLAS_TILE);
    }
  }

  // Maleza y flores como recorte transparente, solo en zonas verdes/plaza.
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      const surface = surfaceAt(scene, cx, cy);
      if (surface !== "grass" && surface !== "plaza") continue;
      const h = tileHash(cx, cy, 53);
      if (h > 0.94) {
        ctx.globalAlpha = 0.9;
        drawAtlasTile(
          ctx,
          pick(ROLES.vegetation, cx, cy, 71),
          cx * ATLAS_TILE,
          cy * ATLAS_TILE,
        );
      } else if (surface === "plaza" && h > 0.975) {
        ctx.globalAlpha = 0.85;
        drawAtlasTile(
          ctx,
          pick(ROLES.flowers, cx, cy, 83),
          cx * ATLAS_TILE,
          cy * ATLAS_TILE,
        );
      }
      ctx.globalAlpha = 1;
    }
  }

  // Se conserva la composicion exacta del primer prototipo dentro del suelo
  // global, sin duplicar su loader.
  drawPrototypePatch(ctx, scene);
  ctx.restore();
  repaintDecor?.(ctx);
}

function subscribe() {
  if (subscribed) return;
  subscribed = true;
  whenAtlasReady(() => {
    for (const entry of walls.values()) paintFloor(entry);
  });
}

// Registra suelo procedural ya dibujado. Cuando el atlas termina de cargar se
// vuelve a pintar completo; antes queda visible el fallback procedural.
export function applyAtlasFloor(canvas, scene, repaintDecor) {
  if (typeof window === "undefined") return;
  walls.set(canvas, { canvas, scene, repaintDecor });
  subscribe();
  if (getAtlas()) paintFloor(walls.get(canvas));
}

// Textura generica por region: util para recortes ya dibujados (agua, etc.).
export function drawAtlasRegion(ctx, role, x, y, w, h, salt = 0) {
  if (!getAtlas()) return false;
  const pool = SURFACES[role] ?? ROLES[role];
  if (!pool) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (let ty = y; ty < y + h; ty += ATLAS_TILE) {
    for (let tx = x; tx < x + w; tx += ATLAS_TILE) {
      drawAtlasTile(ctx, pick(pool, tx, ty, salt), tx, ty);
    }
  }
  ctx.restore();
  return true;
}

// Textura de pared sobre el dibujo procedural existente: se recorta al cuerpo
// del muro para no cambiar sombras, altura ni hitboxes.
export function drawAtlasWall(ctx, wall, sceneId) {
  if (!getAtlas()) return;
  const top = 8;
  const tech =
    (sceneId === "prototipo" && wall.x >= 912 && wall.y >= 552) ||
    (sceneId === "patio" && wall.x >= 632 && wall.y >= 400);
  const pool = tech ? SURFACES.tech : [97, 98, 99, 100, 101, 102, 103];

  ctx.save();
  ctx.beginPath();
  ctx.rect(wall.x, wall.y + top, wall.w, wall.h - top);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.92;
  for (let y = wall.y + top; y < wall.y + wall.h; y += ATLAS_TILE) {
    for (let x = wall.x; x < wall.x + wall.w; x += ATLAS_TILE) {
      drawAtlasTile(ctx, pick(pool, x, y, 29), x, y);
    }
  }
  // Fachadas: ventanas cada 64 px en muros largos no tecnologicos. El clip
  // anterior evita que se salgan del cuerpo del muro.
  if (!tech && !String(wall.id ?? "").startsWith("borde") && wall.w >= 96 && wall.h >= 32) {
    ctx.globalAlpha = 0.9;
    for (let x = wall.x + 16; x + ATLAS_TILE <= wall.x + wall.w; x += 64) {
      drawAtlasTile(ctx, pick(SURFACES.window, x, wall.y, 37), x, wall.y + 16);
    }
  }
  ctx.restore();
}
