// Loader unico del atlas Kenney adaptado. El PNG se importa de forma dinamica
// con ruta literal para que Vite lo procese; en Node no se ejecuta porque el
// codigo solo corre cuando hay window.

const ATLAS_TILE = 16;
const ATLAS_COLS = 27;

let image = null;
let loading = null;
const callbacks = new Set();

export function getAtlas() {
  return image;
}

export function whenAtlasReady(callback) {
  ensureAtlas();
  if (image) {
    callback(image);
    return () => {};
  }
  callbacks.add(callback);
  return () => callbacks.delete(callback);
}

export function ensureAtlas() {
  if (typeof window === "undefined" || image || loading) return image;
  loading = import("../../assets/tiles/rpg-urban-warm.png")
    .then((module) => {
      const url = module.default ?? module;
      const loaded = new Image();
      loaded.decoding = "async";
      return new Promise((resolve, reject) => {
        loaded.onload = () => resolve(loaded);
        loaded.onerror = () => reject(new Error("No se pudo cargar el atlas visual"));
        loaded.src = url;
      });
    })
    .then((loaded) => {
      image = loaded;
      for (const callback of [...callbacks]) callback(loaded);
      callbacks.clear();
    })
    .catch(() => {
      // Sin atlas se conservan todos los dibujantes procedurales.
    });
  return image;
}

export function drawAtlasTile(ctx, id, x, y) {
  if (!image) return false;
  const col = id % ATLAS_COLS;
  const row = Math.floor(id / ATLAS_COLS);
  ctx.drawImage(
    image,
    col * ATLAS_TILE,
    row * ATLAS_TILE,
    ATLAS_TILE,
    ATLAS_TILE,
    x,
    y,
    ATLAS_TILE,
    ATLAS_TILE,
  );
  return true;
}

export { ATLAS_TILE };
