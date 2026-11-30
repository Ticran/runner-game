// Pantalla de combate. La terminal ocupa el centro de la experiencia: el
// historial responde, la entrada se ve y las señales de peligro se leen antes
// de que el patrón llegue.

import { VIEW, COMBAT } from "../engine/config.js";
import { drawFrame, drawCentered } from "../art/gameAtlas.js";
import { wrapSegment, visibleText, isTyping } from "../engine/messages.js";
import { laneRect, laneOf } from "../engine/combat.js";
import { COLORS, panel, rect, border, text, wrapped, bar, divider, scanlines, vignette } from "./ui.js";

const PHASE_LABELS = {
  intro: "CONECTANDO",
  command: "TERMINAL LISTA",
  telegraph: "PATRÓN DETECTADO",
  dodge: "ESQUIVÁ",
  outcome: "CIERRE",
};

function drawArena(ctx, runtime) {
  const arena = runtime.arena;
  panel(ctx, arena.x, arena.y, arena.w, arena.h, { alpha: 0.94, edge: "#2b4a52" });
  const third = arena.h / 3;
  for (let lane = 0; lane < 3; lane += 1) {
    const y = arena.y + lane * third;
    rect(ctx, arena.x + 1, y + third - 1, arena.w - 2, 1, "#29424a");
    for (let x = arena.x + 8; x < arena.x + arena.w - 8; x += 16) {
      rect(ctx, x, y + third / 2, 6, 1, "#243840");
    }
  }

  if (runtime.phase === "telegraph" || runtime.phase === "dodge") {
    const lanes = runtime.pattern?.lanes ?? [];
    for (const lane of lanes) {
      const box = laneRect(lane, arena);
      const pulse = 0.16 + Math.sin(runtime.time * 12) * 0.08;
      ctx.save();
      ctx.globalAlpha = pulse + (runtime.phase === "dodge" ? 0.16 : 0);
      rect(ctx, box.x + 2, box.y + 2, box.w - 4, box.h - 4, COLORS.alert);
      ctx.restore();
      rect(ctx, box.x + 2, box.y + 2, box.w - 4, 1, COLORS.alert);
      rect(ctx, box.x + 2, box.y + box.h - 3, box.w - 4, 1, COLORS.alert);
    }
  }

  const enemyX = arena.x + arena.w / 2;
  const enemyY = arena.y + 52 + Math.sin(runtime.time * 2.4) * 3;
  const bob = Math.floor(runtime.time * 3) % 2;
  ctx.save();
  if (runtime.flash.enemy > 0) {
    ctx.globalAlpha = 0.65 + Math.sin(runtime.time * 40) * 0.3;
  }
  drawCentered(ctx, `enemy.${runtime.enemy.id}.${bob}`, enemyX, enemyY, 1.35);
  ctx.restore();
  text(ctx, runtime.enemy.name, enemyX, arena.y + 8, { size: 10, align: "center", color: COLORS.magenta, weight: "bold" });
  bar(ctx, enemyX - 60, arena.y + 22, 120, 6, runtime.enemyHp, runtime.enemy.maxHp, {
    fill: runtime.enemyHp / runtime.enemy.maxHp < 0.35 ? COLORS.alert : COLORS.magenta,
  });

  const player = runtime.player;
  ctx.save();
  if (runtime.flash.player > 0) {
    ctx.globalAlpha = 0.6 + Math.sin(runtime.time * 36) * 0.3;
  }
  drawFrame(ctx, "char.lee.down.0", Math.round(player.x - 1), Math.round(player.y - 5));
  ctx.restore();

  const lane = laneOf(player, arena);
  text(ctx, `FILA: ${lane === "top" ? "ALTA" : lane === "mid" ? "MEDIA" : "BAJA"}`, arena.x + 8, arena.y + arena.h - 14, {
    size: 9,
    color: runtime.phase === "dodge" ? COLORS.alert : COLORS.dim,
  });
  text(ctx, `INTEGRIDAD ${runtime.player.hp}/${runtime.player.maxHp}`, arena.x + arena.w - 8, arena.y + arena.h - 14, {
    size: 9,
    align: "right",
    color: runtime.player.hp < 6 ? COLORS.alert : COLORS.cyan,
  });
  if (runtime.guard) text(ctx, "INTERFAZ BLINDA DA", arena.x + arena.w / 2, arena.y + arena.h - 14, { size: 9, align: "center", color: COLORS.accent });
}

function drawTerminal(ctx, runtime, run, isTouch) {
  const panelBox = COMBAT.panel;
  panel(ctx, panelBox.x, panelBox.y, panelBox.w, panelBox.h, { alpha: 0.97, edge: "#3f6f74" });
  text(ctx, "TERMINAL · v0.4", panelBox.x + 10, panelBox.y + 8, { size: 10, color: COLORS.cyan, weight: "bold" });
  text(ctx, PHASE_LABELS[runtime.phase] ?? runtime.phase, panelBox.x + panelBox.w - 10, panelBox.y + 8, {
    size: 9,
    align: "right",
    color: runtime.phase === "dodge" ? COLORS.alert : COLORS.dim,
  });
  divider(ctx, panelBox.x + 8, panelBox.y + 24, panelBox.w - 16);

  drawFrame(ctx, `portrait.${runtime.encounter.portrait}`, panelBox.x + 10, panelBox.y + 32, 24, 24);
  text(ctx, "ENLACE", panelBox.x + 40, panelBox.y + 34, { size: 9, color: COLORS.dim });
  text(ctx, runtime.enemy.name, panelBox.x + 40, panelBox.y + 47, { size: 10, color: COLORS.magenta });
  divider(ctx, panelBox.x + 8, panelBox.y + 62, panelBox.w - 16);

  const maxChars = 31;
  const rows = runtime.history.flatMap((line) => wrapSegment(line || " ", maxChars));
  const visible = rows.slice(-8);
  let y = panelBox.y + 70;
  for (const row of visible) {
    const tone = row.startsWith("!!") || row.startsWith("!") ? COLORS.alert : row.startsWith(">") ? COLORS.cyan : COLORS.dim;
    text(ctx, row.slice(0, maxChars), panelBox.x + 10, y, { size: 9, color: tone, shadow: false });
    y += 12;
  }

  const inputY = panelBox.y + panelBox.h - 40;
  if (isTouch) {
    text(ctx, runtime.phase === "command" ? "Entrada táctil abajo" : "Entrada táctil", panelBox.x + 12, inputY + 3, {
      size: 10,
      color: COLORS.dim,
    });
  } else {
    rect(ctx, panelBox.x + 8, inputY - 4, panelBox.w - 16, 30, "#0a161c");
    border(ctx, panelBox.x + 8, inputY - 4, panelBox.w - 16, 30, runtime.phase === "command" ? COLORS.cyan : COLORS.edge);
    text(ctx, "lee@", panelBox.x + 12, inputY + 3, { size: 10, color: COLORS.accent });
    const cursor = Math.floor(runtime.time * 2) % 2 === 0 ? "▌" : " ";
    text(ctx, `${runtime.buffer}${cursor}`, panelBox.x + 44, inputY + 3, { size: 10, color: COLORS.text });
  }

  const known = [...run.commands].sort().join(" ");
  wrapped(ctx, `COMANDOS: ${known}`, panelBox.x + 10, panelBox.y + panelBox.h - 8, panelBox.w - 20, {
    size: 8,
    color: COLORS.dim,
    gap: 10,
  });
}

function drawCombatDialogue(ctx, messages, isTouch) {
  if (!messages.open) return;
  const x = 22;
  const y = VIEW.h - 70;
  const w = VIEW.w - 44;
  panel(ctx, x, y, w, 58, { alpha: 0.98 });
  const lines = visibleText(messages).split("\n");
  lines.slice(0, 2).forEach((line, index) => text(ctx, line, x + 10, y + 8 + index * 18, { size: 11, color: COLORS.text }));
  if (!isTyping(messages)) {
    text(ctx, isTouch ? "Tocá para seguir" : "E / Enter · continuar", x + w - (isTouch ? 100 : 130), y + 40, {
      size: 9,
      color: COLORS.cyan,
    });
  }
}

export function renderCombat(ctx, state) {
  const runtime = state.combat;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  gradient.addColorStop(0, "#0b1921");
  gradient.addColorStop(1, "#070e14");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let x = 0; x < VIEW.w; x += 20) rect(ctx, x, 0, 1, VIEW.h, "#10232b");
  for (let y = 0; y < VIEW.h; y += 20) rect(ctx, 0, y, VIEW.w, 1, "#10232b");

  ctx.save();
  if (runtime.shake > 0 && state.settings.screenShake) {
    ctx.translate(Math.sin(runtime.time * 60) * runtime.shake * 6, Math.cos(runtime.time * 48) * runtime.shake * 4);
  }
  text(ctx, runtime.encounter.name, 22, 20, { size: 14, color: COLORS.text, weight: "bold" });
  text(ctx, `ENCUENTRO ${runtime.encounter.id.toUpperCase()}`, 22, 42, { size: 9, color: COLORS.cyan });
  drawArena(ctx, runtime);
  drawTerminal(ctx, runtime, state.run, state.isTouch);
  ctx.restore();

  vignette(ctx, VIEW.w, VIEW.h, "rgba(2,7,11,0.55)");
  scanlines(ctx, VIEW.w, VIEW.h, 0.1);
  drawCombatDialogue(ctx, state.messages, state.isTouch);
}
