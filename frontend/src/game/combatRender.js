// Dibujo del combate: Canvas 2D, sin recursos externos. La arena es ajena al
// escenario de exploracion y usa la misma caja de mensajes que el motor.

import { drawCharacter, drawEnemySprite, drawProjectile, drawUiFrame } from "./art/sprites.js";
import { drawAtlasRegion } from "./art/worldArt.js";
import { COMBAT, DIALOGUE, PALETTE, VIEW } from "./config.js";
import { hasNextPage, isTyping, visibleText } from "./messages.js";

function panel(g, x, y, w, h) {
  if (drawUiFrame(g, x, y, w, h, "tech")) return;
  g.fillStyle = "rgba(5, 9, 13, 0.88)";
  g.fillRect(x, y, w, h);
  g.strokeStyle = "#4a5d61";
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = "rgba(150, 185, 180, 0.12)";
  g.fillRect(x + 1, y + 1, w - 2, 1);
}

function bar(g, x, y, w, current, max, color, label) {
  g.fillStyle = "rgba(0, 0, 0, 0.55)";
  g.fillRect(x, y, w, 10);
  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  g.fillStyle = ratio > 0.35 ? color : "#c46b6b";
  g.fillRect(x + 1, y + 1, Math.floor((w - 2) * ratio), 8);
  g.strokeStyle = "#65757a";
  g.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
  g.font = "10px monospace";
  g.fillStyle = PALETTE.textDim;
  g.fillText(`${label} ${current}/${max}`, x, y + 22);
}

function drawEcho(g, look, cx, baseY, sway, body, t) {
  for (let layer = 2; layer >= 0; layer -= 1) {
    const offset = layer * 6 + Math.sin(t * 3 + layer) * 2;
    g.globalAlpha = layer === 0 ? 1 : 0.2;
    g.fillStyle = layer === 0 ? body : look.accent;
    g.fillRect(cx - 22 + offset, baseY - 22 + sway - layer * 3, 44, 40);
    g.fillRect(cx - 28 + offset, baseY - 10 + sway - layer * 3, 56, 13);
    for (let i = 0; i < 4; i += 1) {
      g.fillRect(cx - 20 + i * 11 + offset, baseY + 16 + sway, 5, 4 + (i % 2) * 5);
    }
  }
  g.globalAlpha = 1;
  g.fillStyle = look.eye;
  g.fillRect(cx - 10, baseY - 8 + sway, 6, 4);
  g.fillRect(cx + 4, baseY - 8 + sway, 6, 4);
}

function drawCore(g, look, cx, baseY, sway, body, t) {
  g.save();
  g.translate(cx, baseY - 2 + sway);
  g.strokeStyle = look.accent;
  g.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    g.save();
    g.rotate(t * 0.35 + (i * Math.PI) / 4);
    g.strokeRect(-24, -24, 48, 48);
    g.restore();
  }
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(0, -24);
  g.lineTo(22, 0);
  g.lineTo(0, 24);
  g.lineTo(-22, 0);
  g.closePath();
  g.fill();
  const pulse = 5 + Math.sin(t * 4) * 1.5;
  g.fillStyle = look.eye;
  g.fillRect(-pulse, -pulse, pulse * 2, pulse * 2);
  g.restore();
}

function drawEnemy(g, runtime, t) {
  const look = runtime.enemy.appearance;
  const { arena } = runtime;
  const cx = arena.x + arena.w / 2;
  const baseY = arena.y + 52;
  const sway = Math.sin(t * 2) * 2;
  const body = runtime.flash.enemy > 0 ? "#f4d9e6" : look.body;

  g.fillStyle = "rgba(0, 0, 0, 0.35)";
  g.beginPath();
  g.ellipse(cx, baseY + 26, 34, 8, 0, 0, Math.PI * 2);
  g.fill();

  if (drawEnemySprite(
    g,
    runtime.enemy.id,
    cx,
    baseY,
    sway,
    Math.floor(t * 3) % 2,
    runtime.flash.enemy,
  )) {
    if (runtime.flash.enemy > 0) {
      g.font = "bold 14px monospace";
      g.fillStyle = "#ffe6a8";
      g.fillText(`-${runtime.lastDamage}`, cx + 34, baseY - 18);
    }
    return;
  }

  if (runtime.enemy.id === "nucleo-ia") {
    drawCore(g, look, cx, baseY, sway, body, t);
  } else if (runtime.enemy.id === "sombra-prueba") {
    drawEcho(g, look, cx, baseY, sway, body, t);
  } else {
    g.fillStyle = body;
    g.fillRect(cx - 24, baseY - 24 + sway, 48, 46);
    g.fillRect(cx - 30, baseY - 12 + sway, 60, 22);
    g.fillStyle = look.accent;
    g.fillRect(cx - 30, baseY - 12 + sway, 60, 3);
    g.fillRect(cx - 18, baseY + 16 + sway, 36, 3);
    g.fillStyle = look.eye;
    g.fillRect(cx - 12, baseY - 8 + sway, 7, 5);
    g.fillRect(cx + 5, baseY - 8 + sway, 7, 5);
  }

  if (runtime.flash.enemy > 0) {
    g.font = "bold 14px monospace";
    g.fillStyle = "#ffe6a8";
    g.fillText(`-${runtime.lastDamage}`, cx + 34, baseY - 18);
  }
}

function drawCombatPlayer(g, runtime) {
  const p = runtime.player;
  g.fillStyle = "rgba(0, 0, 0, 0.4)";
  g.fillRect(p.x + 2, p.y + p.h - 2, p.w, 3);
  if (drawCharacter(g, "player", p.x, p.y + p.h, {
    facing: "down",
    moving: false,
    flash: runtime.flash.player,
  })) return;
  const color = runtime.flash.player > 0 ? "#ffd7d7" : PALETTE.scarf;
  g.fillStyle = PALETTE.skin;
  g.fillRect(p.x + 3, p.y, p.w - 6, 7);
  g.fillStyle = PALETTE.hair;
  g.fillRect(p.x + 3, p.y, p.w - 6, 3);
  g.fillStyle = color;
  g.fillRect(p.x + 2, p.y + 8, p.w - 4, p.h - 8);
  g.fillStyle = PALETTE.clothDark;
  g.fillRect(p.x + 3, p.y + p.h - 5, 3, 5);
  g.fillRect(p.x + p.w - 6, p.y + p.h - 5, 3, 5);
}

function drawMessage(g, messages) {
  if (!messages.open) return;
  const { x, y, w, h, fontSize, lineHeight } = DIALOGUE;
  panel(g, x, y, w, h);
  g.font = `${fontSize}px monospace`;
  g.fillStyle = PALETTE.text;
  const lines = visibleText(messages).split("\n");
  lines.forEach((line, index) => g.fillText(line, x + 14, y + 24 + index * lineHeight));
  if (!isTyping(messages) && (hasNextPage(messages) || messages.blink % 1 < 0.6)) {
    g.fillStyle = PALETTE.lamp;
    g.fillText("▼", x + w - 24, y + h - 12);
  }
}

function drawCombatHint(g, text, layout) {
  if (!text) return;
  g.font = "9px monospace";
  g.fillStyle = "rgba(215, 190, 145, 0.72)";
  const words = text.split(" ");
  const maxWidth = layout.w - 24;
  let line = "";
  let y = layout.y + layout.h - 24;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxWidth && line) {
      g.fillText(line, layout.x + 12, y);
      line = word;
      y += 11;
    } else {
      line = next;
    }
  }
  if (line) g.fillText(line, layout.x + 12, y);
}

export function drawCombat(g, runtime, messages, t, hint = "") {
  const { arena, menu: layout } = COMBAT;
  g.fillStyle = "#111820";
  g.fillRect(0, 0, VIEW.w, VIEW.h);

  g.fillStyle = "rgba(120, 150, 150, 0.06)";
  for (let x = 0; x < VIEW.w; x += 20) g.fillRect(x, 0, 1, VIEW.h);
  for (let y = 0; y < VIEW.h; y += 20) g.fillRect(0, y, VIEW.w, 1);

  g.fillStyle = "#1a252c";
  g.fillRect(arena.x, arena.y, arena.w, arena.h);
  g.save();
  g.globalAlpha = 0.18;
  drawAtlasRegion(g, "tech", arena.x, arena.y, arena.w, arena.h, 149);
  g.restore();
  g.strokeStyle = "#6c8387";
  g.lineWidth = 2;
  g.strokeRect(arena.x + 1, arena.y + 1, arena.w - 2, arena.h - 2);

  const dodge = runtime.dodge;
  for (const projectile of dodge?.projectiles ?? []) {
    if (drawProjectile(g, projectile)) continue;
    g.fillStyle = projectile.color;
    g.fillRect(projectile.x, projectile.y, projectile.w, projectile.h);
    g.fillStyle = "rgba(255, 255, 255, 0.45)";
    g.fillRect(projectile.x + 2, projectile.y + 2, Math.max(0, projectile.w - 4), 2);
  }

  drawEnemy(g, runtime, t);
  drawCombatPlayer(g, runtime);

  bar(g, 24, 14, 220, runtime.enemyHp, runtime.enemy.maxHp, "#c98fa8", runtime.enemy.name);
  bar(g, 380, 14, 236, runtime.player.hp, runtime.player.maxHp, "#7fb3a5", "Vida");

  panel(g, layout.x, layout.y, layout.w, layout.h);
  g.font = "10px monospace";
  g.fillStyle = PALETTE.lamp;
  g.fillText(`FASE: ${runtime.phase.toUpperCase()}`, layout.x + 12, layout.y + 18);

  if (runtime.menu.open) {
    runtime.menu.options.forEach((action, index) => {
      const y = layout.y + 32 + index * 21;
      const active = index === runtime.menu.index;
      g.fillStyle = active ? "#334b50" : "rgba(255, 255, 255, 0.03)";
      g.fillRect(layout.x + 8, y - 12, layout.w - 16, 19);
      if (active) {
        g.fillStyle = PALETTE.lamp;
        g.fillRect(layout.x + 8, y - 12, 2, 19);
      }
      g.font = "12px monospace";
      g.fillStyle = active ? PALETTE.text : PALETTE.textDim;
      g.fillText(`${active ? "▶" : " "} ${action.label}`, layout.x + 16, y);
    });
  } else {
    g.font = "12px monospace";
    g.fillStyle = PALETTE.textDim;
    const hint = runtime.phase === "dodge"
      ? "WASD / FLECHAS para esquivar"
      : runtime.phase === "resolve" ? "Resolviendo..." : "E / ENTER para elegir";
    g.fillText(hint, layout.x + 12, layout.y + 40);
    if (runtime.dodge) {
      g.fillText(`Proyectiles: ${runtime.dodge.projectiles.length}`, layout.x + 12, layout.y + 64);
    }
  }

  drawCombatHint(g, hint, layout);
  drawMessage(g, messages);
}
