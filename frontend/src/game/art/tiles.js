// Roles semanticos del atlas derivado. Los IDs se verificaron contra el PNG
// original de Kenney RPG Urban Pack (27x18 celdas de 16x16).

export const ATLAS_TILE = 16;
export const ATLAS_COLS = 27;

export const ROLES = {
  sidewalk: [8, 9, 10, 11, 12, 15, 35, 36, 62, 88, 89, 90, 91, 92, 93, 94, 95, 96],
  road: [
    432, 433, 434, 435, 436, 437, 438, 439, 440, 441,
    459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469,
  ],
  interior: [
    81, 82, 83, 84, 85, 86, 87,
    108, 109, 110, 111, 112, 113, 114, 115,
    116, 117, 118, 119, 120, 121, 122, 123,
  ],
  plaza: [8, 9, 10, 11, 12, 15, 88, 89, 90, 91, 92, 93, 94, 95, 96],
  grass: [0, 1, 2, 3, 4, 5, 6, 7, 27, 28, 29, 30, 31, 32, 33, 34, 54, 55, 56, 57, 58, 59, 60, 61],
  vegetation: [
    232, 233, 234, 235, 236, 237, 238,
    259, 260, 261, 262, 263, 264, 265,
    286, 287, 288, 289, 290, 291, 292,
  ],
  flowers: [259, 260, 265, 288, 289],
  tech: [378, 379, 380, 386, 333, 334],
  techOverlay: [270, 271, 272, 333, 334],
  techWall: [378, 379, 380, 386],
  brick: [97, 98, 99, 100, 101, 102, 103],
  roof: [124, 125, 126, 127, 128, 129, 130, 151, 152, 153, 154, 155, 156, 157],
  water: [
    170, 171, 172, 173, 174, 175, 176, 177,
    197, 198, 199, 200, 201, 202, 203, 204,
    224, 225, 226, 227, 228, 229, 230, 231,
  ],
  panel: [378, 379, 380, 386],
};

export const PROTOTYPE_PATCH = {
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

export function tileHash(x, y, salt = 0) {
  let n =
    Math.imul(x + 374761393, 668265263) ^
    Math.imul(y + salt + 1442695041, 2246822519);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function pick(role, x, y, salt = 0) {
  return role[Math.floor(tileHash(x, y, salt) * role.length) % role.length];
}

export function inside(rect, x, y) {
  return (
    x >= rect.x && x < rect.x + rect.w &&
    y >= rect.y && y < rect.y + rect.h
  );
}

export function zoneFor(scene, x, y) {
  const cx = x + ATLAS_TILE;
  const cy = y + ATLAS_TILE;
  const path = (scene.paths ?? []).findIndex((rect) => inside(rect, cx, cy));
  if (path !== -1) return { kind: "path", index: path };
  const sector = (scene.sectors ?? []).findIndex((rect) => inside(rect, cx, cy));
  if (sector !== -1) return { kind: "sector", index: sector };
  return { kind: "base", index: -1 };
}

export function isTechArea(scene, x, y) {
  if (scene?.id === "prototipo") return x >= 912 && y >= 552;
  if (scene?.id === "patio") return x >= 632 && y >= 400;
  return false;
}
