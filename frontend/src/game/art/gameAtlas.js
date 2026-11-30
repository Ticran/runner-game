// Carga del atlas original generado por tools/generate_game_art.py.
// Todo el juego dibuja desde acá: no hay recursos externos ni placeholders.

import { GAME_ART } from "./gameArt.js";

const TILE = GAME_ART.__atlas.tile;

let image = null;
let loading = null;
const listeners = new Set();

function fallbackColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue} 24% 32%)`;
}

export function ensureArt() {
  if (typeof window === "undefined" || image || loading) return image;
  loading = import("../../assets/tiles/sin-sugerencias.png")
    .then((module) => {
      const url = module.default ?? module;
      const loaded = new Image();
      loaded.decoding = "async";
      return new Promise((resolve, reject) => {
        loaded.onload = () => resolve(loaded);
        loaded.onerror = () => reject(new Error("No se pudo cargar el atlas"));
        loaded.src = url;
      });
    })
    .then((loaded) => {
      image = loaded;
      for (const callback of [...listeners]) callback(loaded);
      listeners.clear();
    })
    .catch(() => {
      // Sin atlas el juego sigue funcionando con bloques de color.
    });
  return image;
}

export function whenArtReady(callback) {
  ensureArt();
  if (image) {
    callback(image);
    return () => {};
  }
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getArt() {
  return image;
}

export function frameSize(name) {
  const info = GAME_ART[name];
  return info ? { w: info.w, h: info.h } : { w: TILE, h: TILE };
}

export function drawFrame(ctx, name, x, y, width, height) {
  const info = GAME_ART[name];
  const w = width ?? info?.w ?? TILE;
  const h = height ?? info?.h ?? TILE;
  if (image && info) {
    ctx.drawImage(image, info.col * TILE, info.row * TILE, info.w, info.h, x, y, w, h);
    return true;
  }
  ctx.fillStyle = fallbackColor(name);
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  return false;
}

export function drawTiled(ctx, name, x, y, width, height) {
  const info = GAME_ART[name];
  const w = info?.w ?? TILE;
  const h = info?.h ?? TILE;
  const left = Math.floor(x / w) * w;
  const top = Math.floor(y / h) * h;
  const right = x + width;
  const bottom = y + height;
  for (let ty = top; ty < bottom; ty += h) {
    for (let tx = left; tx < right; tx += w) {
      drawFrame(ctx, name, tx, ty, w, h);
    }
  }
}

// Dibuja un objeto ancho sin repetirlo en vertical: los bordes izquierdo y
// derecho quedan fijos y el centro se repite en horizontal. Sirve para
// mostradores, bancos y consolas largas.
export function drawWide(ctx, name, x, y, width, height, slice = []) {
  const info = GAME_ART[name];
  if (!image || !info) {
    drawFrame(ctx, name, x, y, width, height);
    return false;
  }
  const [left = 8, right = 8] = slice;
  const sx = info.col * TILE;
  const sy = info.row * TILE;
  const srcW = info.w;
  const srcH = info.h;
  const midSrcW = Math.max(1, srcW - left - right);
  const midW = Math.max(0, width - left - right);
  if (left > 0) ctx.drawImage(image, sx, sy, left, srcH, x, y, left, height);
  if (right > 0) ctx.drawImage(image, sx + srcW - right, sy, right, srcH, x + width - right, y, right, height);
  for (let dx = 0; dx < midW; dx += midSrcW) {
    const part = Math.min(midSrcW, midW - dx);
    ctx.drawImage(image, sx + left, sy, part, srcH, x + left + dx, y, part, height);
  }
  return true;
}

export function drawCentered(ctx, name, cx, cy, scale = 1) {
  const { w, h } = frameSize(name);
  drawFrame(ctx, name, Math.round(cx - (w * scale) / 2), Math.round(cy - (h * scale) / 2), w * scale, h * scale);
}

export { TILE };
