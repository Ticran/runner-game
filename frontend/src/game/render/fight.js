// Dibujo de la pelea: la arena donde se esquiva y el mástil donde se toca.

import { ARENA, LEVELS, warningRect } from "../engine/fight.js";
import { drawCentered } from "../art/gameAtlas.js";
import { COLORS, rect, border, text } from "./ui.js";

const LANE_KEYS = ["J", "K", "L"];
const LANE_COLORS = ["#e0603c", "#e8b04a", "#6fd0c4"];
const NOTE_SPEED = 110;

function alpha(ctx, value, draw) {
  ctx.save();
  ctx.globalAlpha = value;
  draw();
  ctx.restore();
}

function drawWarnings(ctx, fight) {
  for (const hazard of fight.hazards) {
    const shown = warningRect(hazard, fight.time);
    if (!shown) continue;
    const age = fight.time - hazard.t0;
    const live = age >= hazard.warn;
    const progress = Math.min(1, age / hazard.warn);
    alpha(ctx, live ? 0.85 : 0.1 + progress * 0.25, () => rect(ctx, shown.x + 1, shown.y + 1, shown.w - 2, shown.h - 2, live ? "#ffd3c0" : COLORS.alert));
    border(ctx, shown.x + 1, shown.y + 1, shown.w - 2, shown.h - 2, COLORS.alert);
  }
}

function drawRings(ctx, fight) {
  for (const hazard of fight.hazards) {
    if (hazard.kind !== "ring") continue;
    const age = fight.time - hazard.t0;
    if (age < 0) continue;
    const radius = Math.max(0, (age - hazard.warn) * hazard.speed);
    const from = hazard.gap + hazard.gapSize / 2;
    ctx.save();
    ctx.strokeStyle = radius ? COLORS.magenta : "rgba(214,120,214,0.45)";
    ctx.lineWidth = radius ? 6 : 2;
    ctx.beginPath();
    // Antes de salir se ve dónde va a estar el hueco.
    ctx.arc(hazard.cx, hazard.cy, radius || 46, from, from + Math.PI * 2 - hazard.gapSize);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBullets(ctx, fight) {
  for (const hazard of fight.hazards) {
    if (hazard.kind !== "bullet" || hazard.done || hazard.aim) continue;
    const age = fight.time - hazard.t0;
    if (age < 0) continue;
    const x = hazard.x + hazard.vx * age;
    const y = hazard.y + hazard.vy * age;
    rect(ctx, x - 5, y - 3, 8, 7, COLORS.magenta);
    rect(ctx, x + 2, y - 11, 2, 10, COLORS.magenta);
    rect(ctx, x - 3, y - 2, 3, 3, "#fff0ff");
  }
}

function drawDodge(ctx, state, fight) {
  rect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, "#0b0a0d");
  for (let x = ARENA.x + 35; x < ARENA.x + ARENA.w; x += 35) rect(ctx, x, ARENA.y, 1, ARENA.h, "#18151c");
  for (let y = ARENA.y + 30; y < ARENA.y + ARENA.h; y += 30) rect(ctx, ARENA.x, y, ARENA.w, 1, "#18151c");

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();
  alpha(ctx, 0.35, () => drawCentered(ctx, `enemy.nora.${Math.floor(fight.clock * 3) % 2}`, ARENA.x + ARENA.w / 2, ARENA.y + 18, 1));
  drawWarnings(ctx, fight);
  drawRings(ctx, fight);
  drawBullets(ctx, fight);

  const { player } = fight;
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  if (fight.dashing > 0) {
    alpha(ctx, 0.35, () => drawCentered(ctx, "hero.lee.down.0", cx - fight.facing.dx * 22, cy - fight.facing.dy * 22 - 8, 1));
  }
  alpha(ctx, fight.safe > 0 && Math.floor(fight.clock * 16) % 2 ? 0.35 : 1, () => drawCentered(ctx, "hero.lee.down.0", cx, cy - 8, 1));
  // El recuadro claro es lo único que puede recibir golpes.
  border(ctx, player.x, player.y, player.w, player.h, "rgba(255,255,255,0.8)");
  ctx.restore();
  border(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, "#5a3a34");

  const ready = fight.cooldown <= 0;
  // En celular el panel termina en la arena: la barra va por dentro.
  const barY = ARENA.y + ARENA.h + (state.isTouch ? -8 : 3);
  rect(ctx, ARENA.x + 3, barY, 60, 4, "#241c20");
  rect(ctx, ARENA.x + 3, barY, 60 * (1 - Math.min(1, fight.cooldown / 0.8)), 4, ready ? COLORS.accent : "#6a5440");
  if (!state.isTouch) text(ctx, "DASH · Espacio", ARENA.x + 66, ARENA.y + ARENA.h + 1, { size: 8, color: ready ? COLORS.accent : COLORS.dim });
}

function drawRiff(ctx, state, fight) {
  const width = 46;
  const left = ARENA.x + (ARENA.w - width * 3) / 2;
  const line = ARENA.y + ARENA.h - 24;
  rect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, "#0b0a0d");
  rect(ctx, left - 6, ARENA.y, width * 3 + 12, ARENA.h, "#1c1210");
  for (let lane = 0; lane < 3; lane += 1) {
    const x = left + lane * width + width / 2;
    rect(ctx, x - 1, ARENA.y, 2, ARENA.h, "#6b5a50");
    border(ctx, x - 15, line - 6, 30, 12, LANE_COLORS[lane]);
    if (!state.isTouch) text(ctx, LANE_KEYS[lane], x, line + 10, { size: 10, align: "center", color: LANE_COLORS[lane], weight: "bold" });
  }
  rect(ctx, left - 6, line, width * 3 + 12, 1, "#e8d6b8");

  for (const note of fight.notes) {
    const y = line - (note.time - (fight.time - fight.latency)) * NOTE_SPEED;
    if (y < ARENA.y + 4 || y > ARENA.y + ARENA.h - 6 || note.state === "perfecto" || note.state === "bien") continue;
    const x = left + note.lane * width + width / 2;
    rect(ctx, x - 12, y - 4, 24, 9, note.state === "fallo" ? "#4a4048" : LANE_COLORS[note.lane]);
    rect(ctx, x - 8, y - 2, 16, 2, "rgba(255,255,255,0.6)");
  }

  const judged = fight.judgement;
  if (judged && fight.clock - judged.time < 0.35) {
    const x = left + judged.lane * width + width / 2;
    alpha(ctx, 0.5, () => rect(ctx, x - 15, line - 6, 30, 12, judged.text === "¡No!" ? COLORS.alert : "#fff4d8"));
    text(ctx, judged.text, left + width * 1.5, line - 34, { size: 12, align: "center", color: judged.text === "¡No!" ? COLORS.alert : COLORS.accent, weight: "bold" });
  }
  if (fight.combo > 2) text(ctx, `x${fight.combo}`, ARENA.x + ARENA.w - 16, ARENA.y + 12, { size: 18, align: "right", color: COLORS.accent, weight: "bold" });
  text(ctx, "TOCÁ", ARENA.x + 14, ARENA.y + 12, { size: 16, color: COLORS.accent, weight: "bold" });
  border(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, "#5a3a34");
}

function banner(ctx, title, detail, color) {
  alpha(ctx, 0.82, () => rect(ctx, ARENA.x, ARENA.y + 56, ARENA.w, 58, "#050406"));
  text(ctx, title, ARENA.x + ARENA.w / 2, ARENA.y + 66, { size: 18, align: "center", color, weight: "bold" });
  if (detail) text(ctx, detail, ARENA.x + ARENA.w / 2, ARENA.y + 94, { size: 9, align: "center", color: COLORS.text });
}

export function drawFight(ctx, state, fight, canEase) {
  // En escritorio sobra alto: la arena va centrada en el panel.
  ctx.save();
  if (!state.isTouch) ctx.translate(0, 44);
  if (fight.phase === "riff") drawRiff(ctx, state, fight);
  else drawDodge(ctx, state, fight);

  const touch = state.isTouch;
  if (fight.result === "defeat") {
    const retry = touch ? "Tocá «Otra vez»" : "Enter: otra vez · ESC: salir";
    const ease = canEase && !touch ? " · B: bajar a Acústico" : "";
    banner(ctx, "TE DESCONECTÓ", `${retry}${ease}`, COLORS.alert);
  } else if (fight.phase === "intro") {
    const how = touch ? "joystick para moverte, botón para el dash" : "WASD o flechas, Espacio para el dash";
    banner(ctx, "¡ESQUIVÁ!", fight.round === 0 ? `${how}. Después tocás el riff.` : "", COLORS.alert);
  } else if (fight.phase === "impact") {
    banner(ctx, fight.note, "", fight.note.startsWith("¡") ? COLORS.accent : COLORS.dim);
  } else if (fight.phase === "riff" && fight.time < 1.2 && fight.round === 0) {
    const keys = touch ? "Tocá el botón del carril" : "J K L";
    text(ctx, `${keys} cuando la nota llegue a la línea`, ARENA.x + ARENA.w / 2, ARENA.y + 40, { size: 9, align: "center", color: COLORS.text });
  }
  if (fight.flash > 0) alpha(ctx, fight.flash * 0.5, () => rect(ctx, ARENA.x, ARENA.y, ARENA.w, ARENA.h, COLORS.alert));
  ctx.restore();
}

export const levelName = (fight) => LEVELS[fight.level].name;
