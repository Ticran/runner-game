// Parche exacto del primer prototipo: 8x4 celdas nativas de 16 px sobre el
// rectangulo x=576, y=576, w=128, h=64 del escenario "prototipo".
// El loader vive en atlas.js; este modulo solo compone el parche.

import { ATLAS_TILE, drawAtlasTile, whenAtlasReady } from "./atlas.js";

const ATLAS_COLS = 27;

const PATCH = {
  scene: "prototipo",
  x: 576,
  y: 576,
  w: 128,
  h: 64,
  rows: [
    [9, 10, 9, 10, 11, 12, 9, 15],
    [10, 9, 10, 15, 9, 10, 11, 15],
    [433, 460, 461, 462, 469, 464, 465, 466],
    [460, 461, 433, 462, 467, 468, 464, 460],
  ],
  overlays: [
    { id: 232, col: 0, row: 1 },
    { id: 265, col: 7, row: 1 },
  ],
};

const painted = new WeakSet();

function paint(ctx) {
  if (painted.has(ctx)) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  PATCH.rows.forEach((row, rowIndex) => {
    row.forEach((id, colIndex) => {
      drawAtlasTile(
        ctx,
        id,
        PATCH.x + colIndex * ATLAS_TILE,
        PATCH.y + rowIndex * ATLAS_TILE,
      );
    });
  });
  for (const overlay of PATCH.overlays) {
    drawAtlasTile(
      ctx,
      overlay.id,
      PATCH.x + overlay.col * ATLAS_TILE,
      PATCH.y + overlay.row * ATLAS_TILE,
    );
  }
  ctx.restore();
  painted.add(ctx);
}

export function drawPrototypePatch(ctx, scene) {
  if (scene?.id !== PATCH.scene || typeof window === "undefined") return;
  whenAtlasReady(() => paint(ctx));
}

export { PATCH as PROTOTYPE_PATCH, ATLAS_COLS };
