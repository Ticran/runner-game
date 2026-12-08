// Primitivas de interfaz dibujadas en canvas: paneles, texto, barras y listas.
// Todo usa el mismo vocabulario visual que el atlas.

import { wrapSegment } from "../engine/messages.js";

// Afiche fotocopiado: negro, hueso y rojo. Ocre para las luces, violeta NORA.
export const COLORS = {
  ink: "#0c0a0b",
  panel: "#131012",
  panelSoft: "#1d181a",
  edge: "#57463f",
  edgeBright: "#d9cdb4",
  text: "#ece3cf",
  dim: "#9d9082",
  accent: "#e8ab3f",
  cyan: "#cbb994",
  magenta: "#b48ae0",
  alert: "#ee5246",
  green: "#a2bd6c",
  blood: "#8e231d",
};

export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function border(ctx, x, y, w, h, color, thickness = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}

export function panel(ctx, x, y, w, h, options = {}) {
  const bg = options.bg ?? COLORS.panel;
  const edge = options.edge ?? COLORS.edge;
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 0.96;
  rect(ctx, x, y, w, h, bg);
  if (options.stripes !== false) {
    ctx.globalAlpha = (options.alpha ?? 0.96) * 0.35;
    for (let line = y + 3; line < y + h - 2; line += 5) rect(ctx, x + 2, line, w - 4, 1, "#ffffff08");
    ctx.globalAlpha = options.alpha ?? 0.96;
  }
  border(ctx, x, y, w, h, edge);
  if (options.corners !== false) {
    rect(ctx, x, y, 5, 1, COLORS.edgeBright);
    rect(ctx, x, y, 1, 5, COLORS.edgeBright);
    rect(ctx, x + w - 6, y + h - 1, 5, 1, COLORS.edgeBright);
    rect(ctx, x + w - 1, y + h - 6, 1, 5, COLORS.edgeBright);
  }
  ctx.restore();
}

export function text(ctx, value, x, y, options = {}) {
  const size = options.size ?? 11;
  ctx.save();
  ctx.font = `${options.weight ?? ""} ${size}px ${options.family ?? 'ui-monospace, "Courier New", monospace'}`.trim();
  ctx.textAlign = options.align ?? "left";
  ctx.textBaseline = options.baseline ?? "top";
  if (options.shadow !== false) {
    ctx.fillStyle = options.shadowColor ?? "#060405";
    ctx.fillText(String(value ?? ""), Math.round(x) + 1, Math.round(y) + 1);
  }
  ctx.fillStyle = options.color ?? COLORS.text;
  ctx.fillText(String(value ?? ""), Math.round(x), Math.round(y));
  ctx.restore();
}

export function textLines(ctx, lines, x, y, options = {}) {
  const gap = options.gap ?? options.size ?? 11;
  const list = Array.isArray(lines) ? lines : [lines];
  list.forEach((line, index) => text(ctx, line, x, y + index * gap, options));
  return y + list.length * gap;
}

export function wrapped(ctx, value, x, y, width, options = {}) {
  const size = options.size ?? 11;
  const charWidth = size * 0.62;
  const maxChars = Math.max(8, Math.floor(width / charWidth));
  const lines = wrapSegment(value, maxChars);
  return textLines(ctx, lines, x, y, { ...options, size, gap: options.gap ?? size + 5 });
}

export function bar(ctx, x, y, w, h, value, max, options = {}) {
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  rect(ctx, x, y, w, h, options.back ?? "#2c2224");
  rect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * ratio), h - 2, options.fill ?? COLORS.cyan);
  border(ctx, x, y, w, h, options.edge ?? COLORS.edge);
}

export function menuList(ctx, options, index, x, y, width, config = {}) {
  const row = config.row ?? 20;
  const size = config.size ?? 11;
  options.forEach((option, i) => {
    const label = typeof option === "string" ? option : option.label;
    const selected = i === index;
    if (selected) {
      rect(ctx, x, y + i * row, width, row, config.activeBg ?? "#4f1c19");
      text(ctx, "›", x + 5, y + i * row + 3, { size, color: COLORS.cyan });
    }
    text(ctx, label, x + (selected ? 17 : 10), y + i * row + 3, {
      size,
      color: selected ? COLORS.text : config.dim ?? COLORS.dim,
    });
  });
}

export function divider(ctx, x, y, w, color = COLORS.edge) {
  rect(ctx, x, y, w, 1, color);
  rect(ctx, x, y + 1, Math.floor(w * 0.3), 1, "#ffffff10");
}

export function tag(ctx, label, x, y, color = COLORS.accent) {
  text(ctx, label, x, y, { size: 9, color, weight: "bold" });
}

export function scanlines(ctx, width, height, alpha = 0.08) {
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let y = 0; y < height; y += 3) rect(ctx, 0, y, width, 1, "#000000");
  ctx.restore();
}

export function vignette(ctx, width, height, color = "rgba(8,4,6,0.5)") {
  const gradient = ctx.createRadialGradient(width / 2, height / 2, height * 0.28, width / 2, height / 2, height * 0.86);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}
