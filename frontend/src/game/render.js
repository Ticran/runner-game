import { applyAtlasFloor, drawAtlasRegion, drawAtlasWall } from "./art/worldArt.js";
import { drawCharacter, drawProp, drawUiFrame, hasSprites, npcVariant } from "./art/sprites.js";
import { DIALOGUE, PALETTE, TILE, VIEW } from "./config.js";
import { isVisible } from "./discovery.js";
import { getObjectState } from "./interactions.js";
import { hasNextPage, isTyping, visibleText } from "./messages.js";

// Solo hay un escenario activo por canvas: al cargarlo se fijan paleta e id.
let palette = PALETTE;
let activeScene = null;

// Todo el arte se dibuja en canvas con una paleta comun: no hay recursos
// externos que puedan desentonar. Los ids de forma son estables para que el
// suelo no parpadee entre fotogramas.
function hash(x, y, salt = 0) {
  let n =
    Math.imul(x + 374761393, 668265263) ^
    Math.imul(y + salt + 1442695041, 2246822519);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function speck(g, x, y, color, alpha = 1) {
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fillRect(x, y, 1, 1);
  g.globalAlpha = 1;
}

function drawTuft(g, x, y) {
  g.fillStyle = "#3c5145";
  g.fillRect(x, y - 3, 1, 4);
  g.fillRect(x + 2, y - 4, 1, 5);
  g.fillRect(x + 4, y - 2, 1, 3);
  g.fillStyle = "#4b6453";
  g.fillRect(x + 1, y - 2, 1, 2);
  g.fillRect(x + 3, y - 3, 1, 2);
}

function drawCrack(g, x, y, seed) {
  g.strokeStyle = "rgba(16, 21, 26, 0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + 4 + hash(seed, 1) * 5, y + 2);
  g.lineTo(x + 10 + hash(seed, 2) * 6, y + 1 + hash(seed, 3) * 5);
  g.stroke();
}

function drawPathTile(g, x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  g.fillStyle = palette.pathGrout;
  g.fillRect(x, y, TILE, TILE);
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const h = hash(tx * 2 + col, ty * 2 + row, 31);
      const bx = x + col * 16 + (row % 2 ? 1 : 0);
      const by = y + row * 16;
      g.fillStyle = h > 0.5 ? palette.path : palette.pathAlt;
      g.fillRect(bx + 1, by + 1, 14, 14);
      g.fillStyle = "rgba(190, 205, 205, 0.06)";
      g.fillRect(bx + 1, by + 1, 14, 1);
      if (h > 0.86) speck(g, bx + 5, by + 8, "#1b2228", 0.6);
    }
  }
}

function drawRug(g, item) {
  const { x, y, w, h } = item;
  g.fillStyle = "rgba(8, 12, 16, 0.35)";
  g.fillRect(x + 3, y + 4, w, h);
  g.fillStyle = "#4c3a38";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#6b4b43";
  g.fillRect(x + 5, y + 5, w - 10, h - 10);
  g.fillStyle = "#3b2d2f";
  g.fillRect(x + 11, y + 11, w - 22, h - 22);
  g.fillStyle = "#8a6652";
  for (let i = x + 16; i < x + w - 12; i += 14) {
    g.fillRect(i, y + 8, 5, 2);
    g.fillRect(i, y + h - 10, 5, 2);
  }
  g.fillStyle = "#5d413c";
  g.fillRect(x + w / 2 - 8, y + h / 2 - 1, 16, 2);
  g.fillRect(x + w / 2 - 1, y + h / 2 - 8, 2, 16);
}

function drawCable(g, item) {
  const { x, y, w, h } = item;
  g.save();
  g.lineWidth = 4;
  g.lineCap = "round";
  g.strokeStyle = "rgba(9, 13, 16, 0.85)";
  g.beginPath();
  g.moveTo(x, y);
  g.bezierCurveTo(x + w * 0.28, y - h * 0.6, x + w * 0.62, y + h, x + w, y + h * 0.15);
  g.stroke();
  g.lineWidth = 1;
  g.strokeStyle = "rgba(140, 156, 152, 0.22)";
  g.stroke();
  g.restore();
}

function drawPuddle(g, item) {
  const { x, y, rx, ry } = item;
  g.fillStyle = "rgba(12, 18, 23, 0.45)";
  g.beginPath();
  g.ellipse(x + 2, y + 2, rx + 2, ry + 1, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = palette.water;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.clip();
  g.globalAlpha = 0.75;
  drawAtlasRegion(
    g,
    "water",
    Math.floor(x - rx),
    Math.floor(y - ry),
    Math.ceil(rx * 2),
    Math.ceil(ry * 2),
    91,
  );
  g.restore();
  g.strokeStyle = "rgba(160, 196, 190, 0.28)";
  g.lineWidth = 1;
  g.beginPath();
  g.ellipse(x - 2, y - 1, rx * 0.55, ry * 0.45, 0, Math.PI * 1.05, Math.PI * 1.75);
  g.stroke();
}

// El suelo es estatico: se genera una vez por escenario y se recorta por frame.
export function createFloor(scene) {
  palette = scene.visual.palette;
  activeScene = scene.id;
  const { world, sectors, paths, decor } = scene;
  const canvas = document.createElement("canvas");
  canvas.width = world.w;
  canvas.height = world.h;
  const g = canvas.getContext("2d");

  for (let ty = 0; ty < world.h / TILE; ty += 1) {
    for (let tx = 0; tx < world.w / TILE; tx += 1) {
      const x = tx * TILE;
      const y = ty * TILE;
      g.fillStyle = hash(tx, ty) > 0.5 ? palette.floor : palette.floorAlt;
      g.fillRect(x, y, TILE, TILE);
      g.fillStyle = palette.grout;
      g.fillRect(x, y, TILE, 1);
      g.fillRect(x, y, 1, TILE);

      for (let i = 0; i < 3; i += 1) {
        const hx = hash(tx, ty, i + 41);
        const hy = hash(tx, ty, i + 71);
        speck(
          g,
          x + 2 + Math.floor(hx * (TILE - 4)),
          y + 2 + Math.floor(hy * (TILE - 4)),
          hx > 0.5 ? "#454f56" : "#20272d",
          0.35,
        );
      }
      if (hash(tx, ty, 7) > 0.92)
        drawCrack(g, x + 5, y + 9, hash(tx, ty, 91) * 1000);
      if (hash(tx, ty, 11) > 0.87)
        drawTuft(g, x + 6 + Math.floor(hash(tx, ty, 13) * 16), y + 24);
    }
  }

  for (const sector of sectors) {
    g.fillStyle = sector.color;
    g.fillRect(sector.x, sector.y, sector.w, sector.h);
  }

  for (const path of paths) {
    for (let y = path.y; y < path.y + path.h; y += TILE) {
      for (let x = path.x; x < path.x + path.w; x += TILE) {
        if (x + TILE <= world.w && y + TILE <= world.h) drawPathTile(g, x, y);
      }
    }
  }

  // La decoracion tambien sale de los datos del escenario.
  for (const item of decor) drawSprite(g, item, {});

  const marginX = Math.min(80, world.w / 6);
  const marginY = Math.min(80, world.h / 6);
  const pebbles = Math.round((world.w * world.h) / (1440 * 960) * 34);
  for (let i = 0; i < pebbles; i += 1) {
    const x = marginX + hash(i, 3, 5) * (world.w - marginX * 2);
    const y = marginY + hash(i, 9, 6) * (world.h - marginY * 2);
    g.fillStyle = "rgba(18, 24, 29, 0.5)";
    g.beginPath();
    g.ellipse(x, y, 3 + hash(i, 12) * 5, 2 + hash(i, 15) * 2, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Suelo global con arte del pack. Si el atlas todavia no cargo, el propio
  // modulo vuelve a pintar el suelo cuando este listo; antes queda el suelo
  // procedural como fallback. No toca camara, colisiones ni entidades.
  applyAtlasFloor(canvas, scene, (ctx) => {
    palette = scene.visual.palette;
    for (const item of decor) drawSprite(ctx, item, {});
  });

  return canvas;
}

// Registro de dibujo: el motor no decide como se ve cada tipo de entidad.
// Para usar sprites reales basta registrar otro dibujante con el mismo tipo.
const SPRITES = new Map();

export function registerSprite(type, draw) {
  SPRITES.set(type, draw);
}

function drawSprite(ctx, item, env) {
  const draw = SPRITES.get(item.type);
  if (draw) {
    draw(ctx, item, env);
    return;
  }
  // Un tipo sin dibujante se marca para detectarlo durante las pruebas.
  ctx.fillStyle = "#7a4a52";
  ctx.fillRect(item.x, item.y, item.w ?? 8, item.h ?? 8);
  ctx.strokeStyle = "#e0b0b0";
  ctx.strokeRect(item.x + 0.5, item.y + 0.5, (item.w ?? 8) - 1, (item.h ?? 8) - 1);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWall(ctx, wall) {
  const top = 8;
  ctx.fillStyle = "rgba(5, 8, 12, 0.45)";
  ctx.fillRect(wall.x + 3, wall.y + top + 4, wall.w, wall.h);

  ctx.fillStyle = palette.stoneBody;
  ctx.fillRect(wall.x, wall.y + top, wall.w, wall.h - top);
  drawAtlasWall(ctx, wall, activeScene);

  ctx.save();
  ctx.beginPath();
  ctx.rect(wall.x, wall.y + top, wall.w, wall.h - top);
  ctx.clip();
  ctx.strokeStyle = palette.mortar;
  ctx.lineWidth = 1;
  for (let y = wall.y + top + 12; y < wall.y + wall.h; y += 12) {
    ctx.beginPath();
    ctx.moveTo(wall.x, y + 0.5);
    ctx.lineTo(wall.x + wall.w, y + 0.5);
    ctx.stroke();
    const offset = ((y - wall.y) / 12) % 2 ? 12 : 28;
    for (let x = wall.x + offset; x < wall.x + wall.w; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, y - 12);
      ctx.lineTo(x + 0.5, y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
  ctx.fillRect(wall.x, wall.y + top, wall.w, 1);
  ctx.restore();

  ctx.fillStyle = palette.stoneTop;
  ctx.fillRect(wall.x, wall.y, wall.w, top);
  ctx.fillStyle = "rgba(214, 226, 224, 0.16)";
  ctx.fillRect(wall.x, wall.y, wall.w, 1);
  ctx.fillStyle = palette.stoneDark;
  ctx.fillRect(wall.x, wall.y + top, 2, wall.h - top);
  ctx.fillRect(wall.x + wall.w - 2, wall.y + top, 2, wall.h - top);
}

function drawCrate(ctx, p, env) {
  const open = getObjectState(env?.state, p).abierta === true;
  if (drawProp(ctx, open ? "crateOpen" : "crate", p.x, p.y, p.w, p.h, 31)) {
    if (open) {
      ctx.fillStyle = "rgba(6, 10, 12, 0.88)";
      ctx.fillRect(p.x + 4, p.y + 3, p.w - 8, 9);
      ctx.fillStyle = palette.woodLight;
      ctx.fillRect(p.x + 2, p.y - 3, p.w - 4, 4);
    }
    return;
  }
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.fillRect(p.x + 3, p.y + 4, p.w, p.h);
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = palette.wood;
  for (let row = 0; row < 3; row += 1) {
    ctx.fillRect(p.x + 2, p.y + 2 + row * 15, p.w - 4, 13);
  }
  ctx.fillStyle = "rgba(20, 14, 10, 0.55)";
  ctx.fillRect(p.x + 2, p.y + 16, p.w - 4, 2);
  ctx.strokeStyle = palette.woodLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + 3, p.y + 3);
  ctx.lineTo(p.x + p.w - 3, p.y + p.h - 3);
  ctx.moveTo(p.x + p.w - 3, p.y + 3);
  ctx.lineTo(p.x + 3, p.y + p.h - 3);
  ctx.stroke();
  ctx.fillStyle = palette.metalLight;
  for (const [nx, ny] of [[4, 4], [p.w - 5, 4], [4, p.h - 5], [p.w - 5, p.h - 5]]) {
    ctx.fillRect(p.x + nx, p.y + ny, 2, 2);
  }
  if (open) {
    ctx.fillStyle = "rgba(6, 10, 12, 0.88)";
    ctx.fillRect(p.x + 4, p.y + 3, p.w - 8, 9);
    ctx.fillStyle = palette.woodLight;
    ctx.fillRect(p.x + 2, p.y - 3, p.w - 4, 4);
    ctx.fillStyle = "rgba(224, 210, 172, 0.22)";
    ctx.fillRect(p.x + 7, p.y + 5, p.w - 14, 1);
  }
}

function drawBarrel(ctx, p) {
  if (drawProp(ctx, "barrel", p.x, p.y, p.w, p.h, 43)) return;
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2 + 2, p.y + p.h, p.w / 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.woodDark;
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + 6, p.w / 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(p.x, p.y + 6, p.w, p.h - 11);
  ctx.fillStyle = palette.wood;
  for (let i = 1; i < 4; i += 1)
    ctx.fillRect(p.x + i * (p.w / 4) - 1, p.y + 6, 2, p.h - 11);
  ctx.fillStyle = palette.metal;
  ctx.fillRect(p.x - 1, p.y + 12, p.w + 2, 4);
  ctx.fillRect(p.x - 1, p.y + p.h - 12, p.w + 2, 4);
  ctx.fillStyle = palette.woodLight;
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + 5, p.w / 2 - 3, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLamp(ctx, p, lit) {
  const cx = p.x + p.w / 2;
  if (drawProp(ctx, lit ? "lamp" : "lampDim", p.x - 6, p.y, p.w + 12, p.h, 57)) {
    if (lit) {
      const glow = ctx.createRadialGradient(cx, p.y + 14, 2, cx, p.y + 14, 28);
      glow.addColorStop(0, "rgba(240, 180, 94, 0.28)");
      glow.addColorStop(1, "rgba(240, 180, 94, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 28, p.y - 14, 56, 56);
    }
    return;
  }
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, p.y + p.h, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.metal;
  ctx.fillRect(cx - 3, p.y + 18, 6, p.h - 18);
  ctx.fillRect(cx - 8, p.y + p.h - 4, 16, 4);
  ctx.fillStyle = palette.stoneDark;
  ctx.fillRect(cx - 7, p.y + 8, 14, 12);
  ctx.fillStyle = lit ? palette.lamp : "#5d5a52";
  ctx.fillRect(cx - 5, p.y + 10, 10, 8);
  ctx.fillStyle = lit ? "#ffe0a0" : "#46443f";
  ctx.fillRect(cx - 2, p.y + 11, 3, 5);
  ctx.fillStyle = palette.stoneTop;
  ctx.fillRect(cx - 9, p.y + 6, 18, 3);
  ctx.fillRect(cx - 6, p.y + 3, 12, 3);
  if (lit) {
    const glow = ctx.createRadialGradient(cx, p.y + 14, 2, cx, p.y + 14, 28);
    glow.addColorStop(0, "rgba(240, 180, 94, 0.28)");
    glow.addColorStop(1, "rgba(240, 180, 94, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 28, p.y - 14, 56, 56);
  }
}

function drawFountain(ctx, p, t, ripples) {
  const cx = p.x + p.w / 2;
  drawProp(ctx, "fountainRim", p.x, p.y, p.w, p.h, 71);
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.beginPath();
  ctx.ellipse(cx + 3, p.y + p.h, p.w / 2 + 3, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.stoneDark;
  ctx.beginPath();
  ctx.ellipse(cx, p.y + 20, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.stoneBody;
  ctx.beginPath();
  ctx.ellipse(cx, p.y + 16, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.water;
  ctx.beginPath();
  ctx.ellipse(cx, p.y + 16, p.w / 2 - 10, p.h / 2 - 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, p.y + 16, p.w / 2 - 10, p.h / 2 - 9, 0, 0, Math.PI * 2);
  ctx.clip();
  drawAtlasRegion(
    ctx,
    "water",
    Math.round(cx - p.w / 2 + 10),
    Math.round(p.y + 25 - p.h / 2),
    Math.max(1, p.w - 20),
    Math.max(1, p.h - 18),
    101,
  );
  ctx.restore();
  ctx.strokeStyle = "rgba(180, 210, 203, 0.3)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 2; i += 1) {
    const r = 8 + ((t * 6 + i * 11) % 22);
    ctx.globalAlpha = 0.35 - r / 90;
    ctx.beginPath();
    ctx.ellipse(cx, p.y + 16, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.stoneTop;
  ctx.fillRect(cx - 4, p.y + 4, 8, 14);
  ctx.fillStyle = palette.waterLight;
  ctx.fillRect(cx - 1, p.y + 5 + Math.sin(t * 4) * 1, 2, 6);
  for (const ripple of ripples) {
    const r = 6 + ripple.age * 34;
    ctx.globalAlpha = Math.max(0, 0.6 - ripple.age * 0.5);
    ctx.strokeStyle = "#b6d8d0";
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawWorkbench(ctx, p) {
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.fillRect(p.x + 4, p.y + 6, p.w, p.h);
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(p.x, p.y + 8, p.w, p.h - 8);
  ctx.fillStyle = palette.wood;
  ctx.fillRect(p.x - 3, p.y, p.w + 6, 12);
  ctx.fillStyle = palette.woodLight;
  ctx.fillRect(p.x - 3, p.y, p.w + 6, 2);
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(p.x + 6, p.y + 20, p.w - 12, 3);
  ctx.fillStyle = palette.metal;
  ctx.fillRect(p.x + 16, p.y + 3, 22, 3);
  ctx.fillRect(p.x + 18, p.y + 1, 4, 6);
  ctx.fillRect(p.x + 76, p.y + 4, 6, 2);
  ctx.fillStyle = palette.metalLight;
  ctx.fillRect(p.x + 62, p.y + 3, 10, 3);
  ctx.save();
  ctx.globalAlpha = 0.55;
  drawProp(ctx, "workbench", p.x, p.y + 6, p.w, p.h - 6, 83);
  ctx.restore();

  // Mostrador de disquería: cuaderno, fundas y un motivo geométrico que
  // recuerda al cartel de la banda sin reproducir su tipografía.
  ctx.fillStyle = "#d8cfb8";
  ctx.fillRect(p.x + 38, p.y - 5, 26, 13);
  ctx.fillStyle = "#8c3f3a";
  ctx.fillRect(p.x + 38, p.y - 5, 3, 13);
  ctx.fillStyle = "rgba(40, 42, 44, 0.55)";
  for (let i = 0; i < 3; i += 1) ctx.fillRect(p.x + 45, p.y - 2 + i * 3, 15, 1);
  ctx.fillStyle = "#242a30";
  ctx.fillRect(p.x + 92, p.y - 12, 20, 20);
  ctx.fillStyle = "#5c3536";
  ctx.fillRect(p.x + 96, p.y - 8, 12, 12);
  ctx.strokeStyle = "rgba(220, 200, 170, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x + 102, p.y - 2, 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#9e4a42";
  ctx.fillRect(p.x + 8, p.y - 9, 3, 10);
  ctx.fillRect(p.x + 17, p.y - 9, 3, 10);
  ctx.fillRect(p.x + 8, p.y - 6, 12, 3);
}

function drawBench(ctx, p) {
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.fillRect(p.x + 3, p.y + 5, p.w, p.h);
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(p.x, p.y + 10, p.w, 10);
  ctx.fillStyle = palette.wood;
  ctx.fillRect(p.x, p.y + 5, p.w, 7);
  ctx.fillStyle = palette.woodLight;
  ctx.fillRect(p.x, p.y + 5, p.w, 1);
  ctx.fillStyle = palette.stoneDark;
  ctx.fillRect(p.x + 8, p.y + 20, 8, p.h - 20);
  ctx.fillRect(p.x + p.w - 16, p.y + 20, 8, p.h - 20);
  ctx.save();
  ctx.globalAlpha = 0.6;
  drawProp(ctx, p.screen ? "benchScreen" : "bench", p.x, p.y + 4, p.w, Math.max(10, p.h - 6), 97);
  ctx.restore();
  if (p.screen) {
    ctx.fillStyle = "#0c161a";
    ctx.fillRect(p.x + 24, p.y - 22, p.w - 48, 22);
    ctx.strokeStyle = "#59757a";
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x + 24.5, p.y - 21.5, p.w - 49, 21);
    ctx.fillStyle = "rgba(126, 196, 180, 0.55)";
    ctx.fillRect(p.x + 29, p.y - 17, p.w - 58, 2);
    ctx.fillRect(p.x + 29, p.y - 12, p.w - 70, 1);
    ctx.fillRect(p.x + 29, p.y - 8, p.w - 64, 1);
    ctx.fillStyle = "rgba(240, 180, 94, 0.75)";
    ctx.fillRect(p.x + p.w - 34, p.y - 5, 4, 2);
  }
}

function drawBoard(ctx, p, env) {
  const active = getObjectState(env?.state, p).activo === true;
  ctx.fillStyle = "rgba(4, 7, 10, 0.4)";
  ctx.fillRect(p.x + 3, p.y + 5, p.w, p.h);
  ctx.fillStyle = palette.woodDark;
  ctx.fillRect(p.x + 26, p.y + 26, 10, p.h - 26);
  ctx.fillRect(p.x, p.y + 6, p.w, 32);
  ctx.fillStyle = palette.wood;
  ctx.fillRect(p.x + 3, p.y + 9, p.w - 6, 26);
  ctx.fillStyle = palette.woodLight;
  ctx.fillRect(p.x + 3, p.y + 9, p.w - 6, 2);
  ctx.fillStyle = "rgba(35, 25, 20, 0.5)";
  ctx.fillRect(p.x + 10, p.y + 17, p.w - 20, 1);
  ctx.fillRect(p.x + 10, p.y + 23, p.w - 28, 1);
  ctx.fillRect(p.x + 10, p.y + 29, p.w - 22, 1);
  ctx.save();
  ctx.globalAlpha = 0.7;
  drawProp(ctx, active ? "boardOn" : "board", p.x + 2, p.y + 7, p.w - 4, 28, 109);
  ctx.restore();
  if (active) {
    ctx.fillStyle = palette.lamp;
    ctx.fillRect(p.x + 14, p.y + 14, p.w - 28, 3);
    ctx.fillStyle = "rgba(240, 180, 94, 0.28)";
    ctx.fillRect(p.x + 10, p.y + 12, p.w - 20, 8);
  }
}

function drawRock(ctx, p) {
  if (drawProp(ctx, "rock", p.x, p.y, p.w, p.h, 121)) return;
  ctx.fillStyle = "rgba(4, 7, 10, 0.35)";
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2 + 2, p.y + p.h, p.w / 2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.stoneBody;
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2 + 3, p.w / 2, p.h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.stoneTop;
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2 - 2, p.y + p.h / 2, p.w / 2 - 5, p.h / 2 - 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSigil(ctx, item) {
  const { x, y, w, h } = item;
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = "rgba(240, 180, 94, 0.16)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = palette.lamp;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h / 2);
  ctx.lineTo(x + w / 2, y + 2);
  ctx.lineTo(x + w - 4, y + h / 2);
  ctx.lineTo(x + w / 2, y + h - 2);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = palette.lamp;
  ctx.fillRect(x + w / 2 - 1, y + h / 2 - 1, 2, 2);
  ctx.restore();
}

function drawRubble(g, item) {
  const { x, y, w, h } = item;
  if (drawProp(g, "rubble", x, y, w, h, 131)) return;
  for (let i = 0; i < 5; i += 1) {
    const cx = x + hash(i, 61) * w;
    const cy = y + hash(i, 67) * h;
    const r = 2 + hash(i, 71) * 3;
    g.fillStyle = palette.stoneBody;
    g.beginPath();
    g.ellipse(cx, cy, r, r * 0.6, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = palette.stoneTop;
    g.fillRect(Math.round(cx - r / 2), Math.round(cy - r * 0.5), 2, 1);
  }
}

function drawPlayerFallback(ctx, player, t) {
  const x = player.x;
  const y = player.y;
  const bob = player.moving
    ? Math.round(Math.sin(player.step * 1.6))
    : Math.round(Math.sin(t * 2) * 0.5);
  const stride = player.moving ? Math.floor(player.step) % 2 : 0;
  const side = player.facing === "left" || player.facing === "right";

  ctx.fillStyle = "rgba(3, 6, 9, 0.5)";
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 21, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, bob);

  // Piernas y botas
  ctx.fillStyle = "#29313a";
  ctx.fillRect(x + (stride ? 5 : 4), y + 16, 4, 5);
  ctx.fillRect(x + (stride ? 10 : 11), y + 16, 4, 5);
  ctx.fillStyle = "#171d23";
  ctx.fillRect(x + (stride ? 4 : 3), y + 20, 6, 2);
  ctx.fillRect(x + (stride ? 10 : 11), y + 20, 6, 2);

  // Capa y brazos
  ctx.fillStyle = palette.clothDark;
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 9);
  ctx.lineTo(x + 13, y + 9);
  ctx.lineTo(x + 15, y + 18);
  ctx.lineTo(x + 1, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = palette.cloth;
  ctx.fillRect(x + 4, y + 10, 8, 6);
  ctx.fillStyle = "rgba(190, 220, 215, 0.12)";
  ctx.fillRect(x + 5, y + 10, 2, 5);
  ctx.fillStyle = palette.clothDark;
  ctx.fillRect(x + 1, y + 11 + stride, 3, 5);
  ctx.fillRect(x + 12, y + 11 + (1 - stride), 3, 5);

  // Cabeza, cabello y bufanda
  ctx.fillStyle = palette.skin;
  ctx.fillRect(x + 5, y + 3, 7, 7);
  ctx.fillStyle = palette.hair;
  ctx.fillRect(x + 4, y + 1, 9, 4);
  ctx.fillRect(x + 4, y + 4, 2, 4);
  ctx.fillRect(x + 11, y + 4, 2, 3);
  if (player.facing === "up") {
    ctx.fillRect(x + 5, y + 3, 7, 4);
  } else if (player.facing === "down") {
    ctx.fillStyle = "#242024";
    ctx.fillRect(x + 6, y + 6, 1, 2);
    ctx.fillRect(x + 10, y + 6, 1, 2);
  } else {
    const ex = side && player.facing === "left" ? x + 6 : x + 10;
    ctx.fillStyle = "#242024";
    ctx.fillRect(ex, y + 6, 1, 2);
  }
  ctx.fillStyle = palette.scarf;
  ctx.fillRect(x + 4, y + 9, 9, 2);
  ctx.fillRect(x + (player.facing === "right" ? 11 : 3), y + 10, 2, 4);

  ctx.restore();
}

function drawNpcFallback(ctx, npc, env) {
  const x = Math.round(npc.x);
  const y = Math.round(npc.y);
  const w = npc.w ?? 16;
  const h = npc.h ?? 24;
  const look = npc.appearance ?? {};
  const body = look.body ?? "#5c7f76";
  const accent = look.accent ?? "#d8c17a";
  const trim = look.trim ?? "#263b3c";
  const bob = npc.moving ? Math.round(Math.sin(env.t * 9)) : 0;
  const top = y + bob;

  ctx.save();
  ctx.fillStyle = "rgba(4, 7, 10, 0.42)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 2, y + h, w * 0.55, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = trim;
  ctx.fillRect(x + 3, top + h - 7, 4, 6);
  ctx.fillRect(x + w - 7, top + h - 7, 4, 6);

  ctx.fillStyle = body;
  ctx.fillRect(x + 2, top + 8, w - 4, h - 14);
  ctx.fillStyle = accent;
  ctx.fillRect(x + 2, top + 8, w - 4, 3);
  ctx.fillStyle = trim;
  ctx.fillRect(x + 2, top + h - 8, w - 4, 2);

  ctx.fillStyle = palette.skin;
  ctx.fillRect(x + 4, top + 1, w - 8, 8);
  ctx.fillStyle = look.hair ?? trim;
  ctx.fillRect(x + 4, top + 1, w - 8, 3);

  ctx.fillStyle = "#242024";
  if (npc.facing === "down") {
    ctx.fillRect(x + 6, top + 6, 1, 2);
    ctx.fillRect(x + w - 7, top + 6, 1, 2);
  } else if (npc.facing === "up") {
    ctx.fillRect(x + 4, top + 1, w - 8, 5);
  } else {
    ctx.fillRect(npc.facing === "left" ? x + 5 : x + w - 6, top + 6, 1, 2);
  }

  ctx.fillStyle = accent;
  const mx = x + w / 2;
  const my = top + 14;
  if (look.mark === "barra") {
    ctx.fillRect(mx - 3, my, 6, 2);
  } else if (look.mark === "cruz") {
    ctx.fillRect(mx - 1, my - 2, 2, 6);
    ctx.fillRect(mx - 3, my, 6, 2);
  } else if (look.mark === "diamante") {
    ctx.fillRect(mx - 1, my - 3, 2, 2);
    ctx.fillRect(mx - 3, my - 1, 6, 2);
    ctx.fillRect(mx - 1, my + 1, 2, 2);
  } else {
    ctx.fillRect(mx - 1, my - 1, 2, 2);
  }
  ctx.restore();
}

function drawPlayer(ctx, player, t) {
  if (hasSprites()) {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    ctx.save();
    ctx.fillStyle = "rgba(3, 6, 9, 0.5)";
    ctx.beginPath();
    ctx.ellipse(x + 8, y + 21, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawCharacter(ctx, "player", x, y + player.h, {
      facing: player.facing,
      moving: player.moving,
      step: player.step,
    });
    return;
  }
  drawPlayerFallback(ctx, player, t);
}

function drawNpc(ctx, npc, env) {
  if (hasSprites()) {
    const x = Math.round(npc.x);
    const y = Math.round(npc.y);
    const h = npc.h ?? 24;
    ctx.save();
    ctx.fillStyle = "rgba(4, 7, 10, 0.42)";
    ctx.beginPath();
    ctx.ellipse(x + (npc.w ?? 16) / 2 + 2, y + h, (npc.w ?? 16) * 0.55, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawCharacter(ctx, npcVariant(npc), x, y + h, {
      facing: npc.facing,
      moving: npc.moving,
      step: env.t * 2,
    });

    // El marcador de cada NPC se mantiene para que siga siendo reconocible.
    const look = npc.appearance ?? {};
    const accent = look.accent ?? "#d8c17a";
    const mx = x + (npc.w ?? 16) / 2;
    const my = y + 13;
    ctx.save();
    ctx.fillStyle = accent;
    if (look.mark === "barra") ctx.fillRect(mx - 3, my, 6, 2);
    else if (look.mark === "cruz") {
      ctx.fillRect(mx - 1, my - 2, 2, 6);
      ctx.fillRect(mx - 3, my, 6, 2);
    } else if (look.mark === "diamante") {
      ctx.fillRect(mx - 1, my - 3, 2, 2);
      ctx.fillRect(mx - 3, my - 1, 6, 2);
      ctx.fillRect(mx - 1, my + 1, 2, 2);
    } else ctx.fillRect(mx - 1, my - 1, 2, 2);
    ctx.restore();
    return;
  }
  drawNpcFallback(ctx, npc, env);
}

// Dibujantes procedurales por defecto. Cada uno recibe (ctx, entidad, entorno)
// para que un futuro sprite pueda sustituirlo sin tocar este archivo.
const isObjectLit = (state, item) =>
  getObjectState(state, item).lit ?? item.lit ?? true;

registerSprite("wall", (ctx, item) => drawWall(ctx, item));
registerSprite("crate", (ctx, item, env) => drawCrate(ctx, item, env));
registerSprite("barrel", (ctx, item) => drawBarrel(ctx, item));
registerSprite("lamp", (ctx, item, env) =>
  drawLamp(ctx, item, isObjectLit(env.state, item)),
);
registerSprite("fountain", (ctx, item, env) =>
  drawFountain(ctx, item, env.t, env.state.ripples),
);
registerSprite("workbench", (ctx, item) => drawWorkbench(ctx, item));
registerSprite("bench", (ctx, item) => drawBench(ctx, item));
registerSprite("board", (ctx, item, env) => drawBoard(ctx, item, env));
registerSprite("rock", (ctx, item) => drawRock(ctx, item));
registerSprite("rug", (ctx, item) => drawRug(ctx, item));
registerSprite("cable", (ctx, item) => drawCable(ctx, item));
registerSprite("puddle", (ctx, item) => drawPuddle(ctx, item));
registerSprite("rubble", (ctx, item) => drawRubble(ctx, item));
registerSprite("sigil", (ctx, item) => drawSigil(ctx, item));
registerSprite("npc", (ctx, item, env) => drawNpc(ctx, item, env));
registerSprite("player", (ctx, item, env) => drawPlayer(ctx, item, env.t));

let lightCanvas = null;
function getLightCanvas() {
  if (!lightCanvas) {
    lightCanvas = document.createElement("canvas");
    lightCanvas.width = VIEW.w;
    lightCanvas.height = VIEW.h;
  }
  return lightCanvas;
}

function cutLight(lctx, x, y, radius, strength) {
  const gradient = lctx.createRadialGradient(x, y, 4, x, y, radius);
  gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  lctx.fillStyle = gradient;
  lctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawLighting(ctx, camera, player, state, entities, visual) {
  const layer = getLightCanvas();
  const lctx = layer.getContext("2d");
  lctx.clearRect(0, 0, VIEW.w, VIEW.h);
  lctx.fillStyle = `rgba(6, 10, 17, ${visual.ambient})`;
  lctx.fillRect(0, 0, VIEW.w, VIEW.h);

  lctx.globalCompositeOperation = "destination-out";
  cutLight(
    lctx,
    player.x + player.w / 2 - camera.x,
    player.y + player.h / 2 - camera.y,
    visual.playerLightRadius,
    0.6,
  );
  for (const prop of entities) {
    if (prop.type !== "lamp") continue;
    if (!(getObjectState(state, prop).lit ?? prop.lit ?? true)) continue;
    cutLight(
      lctx,
      prop.x + prop.w / 2 - camera.x,
      prop.y + 12 - camera.y,
      visual.lampRadius,
      visual.lampStrength,
    );
  }
  lctx.globalCompositeOperation = "source-over";
  ctx.drawImage(layer, 0, 0);

  ctx.globalCompositeOperation = "screen";
  for (const prop of entities) {
    if (prop.type !== "lamp") continue;
    if (!(getObjectState(state, prop).lit ?? prop.lit ?? true)) continue;
    const x = prop.x + prop.w / 2 - camera.x;
    const y = prop.y + 12 - camera.y;
    const warm = ctx.createRadialGradient(x, y, 0, x, y, 80);
    warm.addColorStop(0, "rgba(232, 158, 68, 0.09)");
    warm.addColorStop(1, "rgba(232, 158, 68, 0)");
    ctx.fillStyle = warm;
    ctx.fillRect(x - 80, y - 80, 160, 160);
  }
  ctx.globalCompositeOperation = "source-over";

  const vignette = ctx.createRadialGradient(
    VIEW.w / 2,
    VIEW.h / 2,
    VIEW.h * 0.25,
    VIEW.w / 2,
    VIEW.h / 2,
    VIEW.w * 0.72,
  );
  vignette.addColorStop(0, "rgba(2, 4, 8, 0)");
  vignette.addColorStop(1, "rgba(2, 4, 8, 0.58)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawDust(ctx, camera, t, world, count) {
  ctx.fillStyle = "rgba(206, 220, 214, 0.20)";
  for (let i = 0; i < count; i += 1) {
    const wx = hash(i, 21, 3) * world.w;
    const wy = hash(i, 27, 9) * world.h;
    const drift = hash(i, 33) * 6 + 3;
    const x = ((wx - camera.x * 0.85 + t * drift) % (VIEW.w + 20)) - 10;
    const y = ((wy - camera.y * 0.85 + Math.sin(t + i) * 8) % (VIEW.h + 20)) - 10;
    ctx.globalAlpha = 0.25 + hash(i, 41) * 0.5;
    ctx.fillRect(Math.round(x), Math.round(y), hash(i, 45) > 0.8 ? 2 : 1, 1);
  }
  ctx.globalAlpha = 1;
}

function drawPrompt(ctx, item, camera, t) {
  const cx = item.x + item.w / 2 - camera.x;
  const y = item.y - 18 - camera.y + Math.sin(t * 3) * 2;
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const text = item.isNpc ? "[E] Hablar" : "[E] Interactuar";
  const width = ctx.measureText(text).width + 14;
  const boxX = cx - width / 2;
  if (!drawUiFrame(ctx, boxX, y - 9, width, 18, "panel")) {
    roundRect(ctx, boxX, y - 9, width, 18, 3);
    ctx.fillStyle = "rgba(11, 17, 23, 0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(220, 205, 176, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.fillStyle = palette.text;
  ctx.fillText(text, cx, y + 0.5);

  ctx.beginPath();
  ctx.moveTo(cx - 3, y + 9);
  ctx.lineTo(cx + 3, y + 9);
  ctx.lineTo(cx, y + 13);
  ctx.closePath();
  ctx.fillStyle = "rgba(11, 17, 23, 0.92)";
  ctx.fill();

  if (item.label) {
    ctx.font = "8px ui-monospace, monospace";
    ctx.fillStyle = "rgba(214, 222, 216, 0.62)";
    ctx.fillText(item.label, cx, y - 15);
  }
}

function drawKey(ctx, x, y, label) {
  const width = label.length * 6 + 10;
  if (!drawUiFrame(ctx, x, y, width, 15, "panel")) {
    roundRect(ctx, x, y, width, 15, 3);
    ctx.fillStyle = "rgba(16, 23, 29, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(190, 204, 203, 0.45)";
    ctx.stroke();
  }
  ctx.fillStyle = palette.text;
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + width / 2, y + 8);
  return width;
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = "…";
  let candidate = text;
  while (candidate.length > 1 && ctx.measureText(`${candidate}${ellipsis}`).width > maxWidth) {
    candidate = candidate.slice(0, -1);
  }
  return `${candidate}${ellipsis}`;
}

function drawHUD(ctx, scene, uiBlocked, hud = {}) {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.font = "9px ui-monospace, monospace";
  const title = fitText(ctx, scene.name.toUpperCase(), 360);
  ctx.fillStyle = "rgba(214, 222, 216, 0.62)";
  ctx.fillText(title, 14, 20);
  ctx.fillStyle = "rgba(214, 222, 216, 0.28)";
  ctx.fillRect(14, 26, ctx.measureText(title).width, 1);

  // Objetivo y registro se apartan durante dialogos y menus: la conversacion
  // o la decision deben llevar la atencion, no la orientacion de fondo.
  if (uiBlocked) return;
  if (hud.objective) {
    ctx.fillStyle = "rgba(214, 222, 216, 0.78)";
    ctx.fillText(fitText(ctx, `OBJETIVO · ${hud.objective}`, hud.register?.length ? 320 : 560), 14, 42);
  }
  if (hud.register?.length) {
    const line = `REGISTRO · ${hud.register.join(" · ")}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(156, 169, 173, 0.66)";
    ctx.fillText(fitText(ctx, line, hud.objective ? 280 : 500), VIEW.w - 14, 42);
    ctx.textAlign = "left";
  }

  let x = 14;
  const y = VIEW.h - 24;
  for (const label of ["W", "A", "S", "D"]) {
    x += drawKey(ctx, x, y, label) + 3;
  }
  ctx.fillStyle = "rgba(214, 222, 216, 0.72)";
  ctx.fillText("mover", x + 3, y + 11);
  x += 45;
  x += drawKey(ctx, x, y, "E") + 3;
  ctx.fillText("interactuar", x + 3, y + 11);
  x += ctx.measureText("interactuar").width + 16;
  ctx.fillStyle = "rgba(214, 222, 216, 0.42)";
  ctx.fillText("1-9 escena", x, y + 11);
}

function drawMessage(ctx, messages) {
  if (!messages.open) return;
  const { x, y, w, h, fontSize, lineHeight } = DIALOGUE;

  ctx.save();
  ctx.globalAlpha = 0.97;
  if (!drawUiFrame(ctx, x, y, w, h, "panel")) {
    roundRect(ctx, x, y, w, h, 5);
    ctx.fillStyle = "#0b1218";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#5d6a68";
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#8d7360";
  ctx.fillRect(x + 10, y + 9, 3, 11);
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(215, 190, 145, 0.75)";
  ctx.fillText("MENSAJE", x + 20, y + 15);

  ctx.font = `${fontSize}px ui-monospace, monospace`;
  ctx.fillStyle = palette.text;
  const lines = visibleText(messages).split("\n");
  const top = y + h / 2 + 6 - (DIALOGUE.linesPerPage * lineHeight) / 2;
  for (let i = 0; i < DIALOGUE.linesPerPage; i += 1) {
    if (lines[i] === undefined) break;
    ctx.fillText(lines[i], x + 20, top + i * lineHeight + lineHeight / 2);
  }

  ctx.textAlign = "right";
  ctx.font = "9px ui-monospace, monospace";
  const blink = Math.floor(messages.blink * 2) % 2 === 0;
  if (hasNextPage(messages)) {
    ctx.fillStyle = blink ? "rgba(215, 190, 145, 0.95)" : "rgba(215, 190, 145, 0.35)";
    ctx.fillText("▼ más   E/Enter", x + w - 14, y + h - 14);
  } else if (!isTyping(messages)) {
    ctx.fillStyle = "rgba(156, 169, 173, 0.72)";
    ctx.fillText("E/Enter cerrar", x + w - 14, y + h - 14);
  }
  ctx.restore();
}

function drawMenu(ctx, menu) {
  if (!menu.open || !menu.options.length) return;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const isDecision = menu.kind === "decision";
  const width = 168;
  const rowH = 18;
  const height = menu.options.length * rowH + 24 + (isDecision ? 14 : 0);
  const x = VIEW.w / 2 - width / 2;
  const y = Math.max(8, DIALOGUE.y - height - 8);

  if (!drawUiFrame(ctx, x, y, width, height, "tech")) {
    roundRect(ctx, x, y, width, height, 4);
    ctx.fillStyle = "rgba(10, 16, 21, 0.95)";
    ctx.fill();
    ctx.strokeStyle = "rgba(215, 190, 145, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.font = "8px ui-monospace, monospace";
  ctx.fillStyle = "rgba(215, 190, 145, 0.7)";
  const title = isDecision
    ? `DECISIÓN · ${menu.target?.label ?? ""}`
    : menu.target?.label ?? "OBJETO";
  ctx.fillText(title, x + 12, y + 11);

  menu.options.forEach((option, index) => {
    const rowY = y + 24 + index * rowH + rowH / 2;
    const selected = index === menu.index;
    if (selected) {
      ctx.fillStyle = "rgba(215, 190, 145, 0.12)";
      ctx.fillRect(x + 4, rowY - rowH / 2 + 1, width - 8, rowH - 2);
      ctx.font = "10px ui-monospace, monospace";
      ctx.fillStyle = palette.lamp;
      ctx.fillText("›", x + 10, rowY);
    }
    ctx.font = "10px ui-monospace, monospace";
    ctx.fillStyle = selected ? palette.text : "rgba(214, 222, 216, 0.6)";
    ctx.fillText(option.label, x + 24, rowY);
  });

  if (isDecision) {
    ctx.font = "8px ui-monospace, monospace";
    ctx.fillStyle = "rgba(156, 169, 173, 0.7)";
    const hint = menu.cancelable ? "E elegir · Esc cancelar" : "E elegir";
    ctx.fillText(hint, x + 12, y + height - 8);
  }
  ctx.restore();
}

export function drawWorld(ctx, { scene, floor, camera, player, state, discovery, npcs = [], messages, menu, nearby, t, hud = {} }) {
  palette = scene.visual.palette;
  const camX = Math.round(camera.x);
  const camY = Math.round(camera.y);

  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.drawImage(
    floor,
    camX,
    camY,
    VIEW.w,
    VIEW.h,
    0,
    0,
    VIEW.w,
    VIEW.h,
  );

  ctx.save();
  ctx.translate(-camX, -camY);
  const visible = scene.entities.filter((entity) => isVisible(entity, discovery));
  const drawables = [...visible.filter((entity) => !entity.hidden), ...npcs, player];
  drawables.sort((a, b) => a.y + a.h - (b.y + b.h));
  const env = { t, state };
  for (const entity of drawables) drawSprite(ctx, entity, env);
  // Lo que estaba oculto se dibuja encima para no quedar tapado por el objeto.
  for (const entity of visible) {
    if (entity.hidden) drawSprite(ctx, entity, env);
  }
  ctx.restore();

  drawLighting(ctx, camera, player, state, visible, scene.visual);
  drawDust(ctx, camera, t, scene.world, scene.visual.dust);

  const uiBlocked = messages.open || menu.open;
  if (nearby && !uiBlocked) drawPrompt(ctx, nearby, camera, t);
  drawHUD(ctx, scene, uiBlocked, hud);
  drawMenu(ctx, menu);
  drawMessage(ctx, messages);
}
