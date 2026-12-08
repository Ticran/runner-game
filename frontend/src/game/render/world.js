// Render de exploración. Dibuja el atlas con cámara, iluminación ambiental y
// toda la interfaz en canvas para mantener una sola identidad visual.

import { VIEW, WORLD_VIEW, WORLD_ZOOM, MOODS } from "../engine/config.js";
import { drawFrame, drawTiled, drawWide, frameSize } from "../art/gameAtlas.js";
import { visibleText, hasNextPage, isTyping, wrapSegment } from "../engine/messages.js";
import { isNpcVisible } from "../engine/npcs.js";
import { getObjectState, availableActions } from "../engine/interactions.js";
import { clamp } from "../engine/movement.js";
import { discoveryEntries, COLLECTIBLES } from "../content/discoveries.js";
import { isNight, tileName, drawShadow, drawAir, drawSparkle, drawSunset, drawNight } from "./ambience.js";
import { currentTarget } from "../content/quests.js";
import { LESSONS } from "../content/lessons.js";
import { SETTING_ROWS, settingLabel } from "../engine/settings.js";
import { COLORS, panel, rect, text, textLines, wrapped, menuList, divider, scanlines, vignette } from "./ui.js";

// Los personajes son más grandes que su caja: los pies marcan dónde pisan.
function drawCharacter(ctx, state, entity) {
  drawShadow(ctx, state, entity);
  const moving = Math.floor((entity.step ?? state.time * 2) * 3);
  const x = Math.round(entity.x + entity.w / 2);
  const bottom = Math.round(entity.y + entity.h);
  if (entity.animal) {
    const name = `${entity.variant}.${entity.moving ? moving % 2 : 0}`;
    const { w, h } = frameSize(name);
    ctx.save();
    ctx.translate(x, bottom - h);
    if (entity.facing === "left") ctx.scale(-1, 1);
    drawFrame(ctx, name, -w / 2, 0);
    ctx.restore();
    return;
  }
  const name = `hero.${entity.variant ?? entity.id}.${entity.facing ?? "down"}.${entity.moving ? moving % 3 : 0}`;
  const { w, h } = frameSize(name);
  drawFrame(ctx, name, x - w / 2, bottom - h);
}

function drawEntity(ctx, state, entity) {
  // El contexto ya viene trasladado por la cámara en renderWorld(): acá se
  // dibuja en coordenadas de mundo y la cámara solo sirve para recortar.
  const { camera } = state;
  const x = Math.round(entity.x);
  const y = Math.round(entity.y);
  if (
    x + entity.w < camera.x - 64 ||
    y + entity.h < camera.y - 64 ||
    x > camera.x + WORLD_VIEW.w + 64 ||
    y > camera.y + WORLD_VIEW.h + 64
  ) return;
  if (entity.type === "player" || entity.isNpc) {
    drawCharacter(ctx, state, entity);
    return;
  }
  if (entity.draw === "none" || getObjectState(state.gameCtx, entity).hidden) return;
  const tile = tileName(state, entity.tile);
  if (entity.draw === "frame") {
    // A su tamaño, apoyado en la base de la caja que choca.
    const { w, h } = frameSize(tile);
    drawFrame(ctx, tile, Math.round(x + (entity.w - w) / 2), y + entity.h - h);
  } else if (entity.draw === "wide") {
    drawWide(ctx, tile, x, y, entity.w, entity.h, entity.slice);
  } else {
    drawTiled(ctx, tile, x, y, entity.w, entity.h);
  }
  if (COLLECTIBLES.includes(entity.id)) drawSparkle(ctx, entity, state.time);
}

function hexToRgba(hex, alpha) {
  const value = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ""));
  if (!value) return `rgba(255,255,255,${alpha})`;
  const number = parseInt(value[1], 16);
  return `rgba(${(number >> 16) & 255},${(number >> 8) & 255},${number & 255},${alpha})`;
}

function drawInteractionHints(ctx, state) {
  if (!state.settings?.hints) return;
  if (state.menu.open || state.messages.open || state.ui.overlay || state.ui.transition) return;
  const mood = MOODS[state.scene.visual.mood] ?? MOODS.warm;
  const player = state.player;
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const pulse = 0.55 + Math.sin(state.time * 3) * 0.45;
  const color = hexToRgba(mood.accent, 0.35 + pulse * 0.45);
  for (const entity of state.scene.interactables) {
    if (!availableActions(entity, state.gameCtx).length) continue;
    const radius = (entity.interaction?.radius ?? 40) + 18;
    const ox = Math.min(Math.max(cx, entity.x), entity.x + entity.w);
    const oy = Math.min(Math.max(cy, entity.y), entity.y + entity.h);
    if ((cx - ox) ** 2 + (cy - oy) ** 2 > radius * radius) continue;
    const x = Math.round(entity.x) - 3;
    const y = Math.round(entity.y) - 3;
    const w = Math.round(entity.w) + 6;
    const h = Math.round(entity.h) + 6;
    const arm = Math.max(3, Math.min(8, Math.floor(Math.min(w, h) / 3)));
    rect(ctx, x, y, arm, 1, color);
    rect(ctx, x, y, 1, arm, color);
    rect(ctx, x + w - arm, y, arm, 1, color);
    rect(ctx, x + w - 1, y, 1, arm, color);
    rect(ctx, x, y + h - 1, arm, 1, color);
    rect(ctx, x, y + h - arm, 1, arm, color);
    rect(ctx, x + w - arm, y + h - 1, arm, 1, color);
    rect(ctx, x + w - 1, y + h - arm, 1, arm, color);
  }
}

// Flecha sobre lo que lleva al próximo paso. Si quedó fuera de cuadro, se
// pega al borde de la pantalla y apunta hacia allá.
function drawTargetMarker(ctx, state) {
  if (!state.settings?.hints) return;
  const id = currentTarget(state.run, state.scene.id);
  if (!id) return;
  const entity = state.npcs.find((npc) => npc.id === id) ?? state.scene.interactables.find((item) => item.id === id);
  if (!entity) return;
  const x = (entity.x + entity.w / 2 - state.camera.x) * WORLD_ZOOM;
  const head = entity.isNpc ? 38 : 8;
  const y = (entity.y - state.camera.y - head) * WORLD_ZOOM;
  const edge = { left: 22, right: VIEW.w - 22, top: 52, bottom: VIEW.h - 44 };
  const visible = x > 0 && x < VIEW.w && y > -8 && y < VIEW.h - 30;
  const bob = Math.sin(state.time * 4) * 3;
  const px = visible ? x : clamp(x, edge.left, edge.right);
  const py = visible ? y : clamp(y, edge.top, edge.bottom);
  const angle = visible ? Math.PI / 2 : Math.atan2(y - py, x - px);
  ctx.save();
  ctx.translate(Math.round(px), Math.round(py));
  ctx.rotate(angle);
  ctx.translate(bob, 0);
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fillStyle = COLORS.accent;
  ctx.strokeStyle = "#1a1210";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

export function promptLayout(state) {
  const actions = state.prompt?.actions ?? [];
  const label = actions[state.prompt?.index ?? 0]?.label ?? "Mirar";
  const hint = actions.length > 1 ? `${label} · ${actions.length} opciones` : label;
  const width = Math.min(280, 46 + hint.length * 7);
  return { label, hint, x: VIEW.w / 2 - width / 2, y: VIEW.h - 70, width, height: 22 };
}

export function menuLayout(state) {
  const count = state.menu.options.length;
  const longest = Math.max(...state.menu.options.map((option) => option.label.length), 1);
  const width = Math.min(320, 170 + longest * 6);
  const x = VIEW.w / 2 - width / 2;
  const y = Math.max(80, VIEW.h - 130 - count * 19);
  return { x, y, width, count, row: 19, header: 34, listY: y + 32 };
}

function drawDarkness(ctx, state, shade) {
  const mood = MOODS[state.scene.visual.mood] ?? MOODS.warm;
  if (!state.darkCanvas) {
    state.darkCanvas = document.createElement("canvas");
    state.darkCanvas.width = VIEW.w;
    state.darkCanvas.height = VIEW.h;
  }
  const layer = state.darkCanvas;
  const dark = layer.getContext("2d");
  dark.clearRect(0, 0, VIEW.w, VIEW.h);
  dark.globalCompositeOperation = "source-over";
  dark.fillStyle = shade ?? mood.vignette;
  dark.fillRect(0, 0, VIEW.w, VIEW.h);
  dark.globalCompositeOperation = "destination-out";

  const toScreen = (x, y) => [(x - state.camera.x) * WORLD_ZOOM, (y - state.camera.y) * WORLD_ZOOM];
  for (const light of state.scene.visual.lamps ?? []) {
    const [lx, ly] = toScreen(light.x, light.y);
    const radius = (light.radius ?? mood.lampRadius) * WORLD_ZOOM;
    if (lx < -radius || ly < -radius || lx > VIEW.w + radius || ly > VIEW.h + radius) continue;
    const tint = light.color ?? mood.lamp;
    const gradient = dark.createRadialGradient(lx, ly, 6, lx, ly, radius);
    gradient.addColorStop(0, hexToRgba(tint, 0.94));
    gradient.addColorStop(0.55, hexToRgba(tint, 0.6));
    gradient.addColorStop(1, hexToRgba(tint, 0));
    dark.fillStyle = gradient;
    dark.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
  }
  const [px, py] = toScreen(state.player.x + state.player.w / 2, state.player.y + state.player.h / 2);
  const reach = mood.playerRadius * WORLD_ZOOM;
  const playerLight = dark.createRadialGradient(px, py, 4, px, py, reach);
  playerLight.addColorStop(0, "rgba(255,255,255,0.9)");
  playerLight.addColorStop(0.65, "rgba(255,255,255,0.45)");
  playerLight.addColorStop(1, "rgba(255,255,255,0)");
  dark.fillStyle = playerLight;
  dark.fillRect(px - reach, py - reach, reach * 2, reach * 2);
  dark.globalCompositeOperation = "source-over";
  ctx.drawImage(layer, 0, 0);
}

function drawHud(ctx, state) {
  const quiet = !state.messages.open && !state.menu.open && !state.ui.overlay && !state.ui.transition;

  // Una sola franja arriba: dónde estás y qué hacer.
  const place = state.scene.name.toUpperCase();
  const tab = place.length * 6.6 + 18;
  panel(ctx, 8, 8, VIEW.w - 16, 28, { alpha: 0.92 });
  rect(ctx, 9, 9, tab, 26, COLORS.blood);
  text(ctx, place, 18, 17, { size: 10, color: COLORS.text, weight: "bold" });
  const lines = wrapSegment(state.objective, Math.floor((VIEW.w - tab - 40) / 6.4));
  textLines(ctx, lines.slice(0, 2), tab + 18, lines.length > 1 ? 11 : 17, { size: 10, gap: 12, color: COLORS.text });

  const phoneHint =
    state.settings?.hints &&
    !state.run.discovered.has("chat-raro") &&
    !state.run.discovered.has("iris-sabe") &&
    quiet;
  if (phoneHint) {
    text(ctx, state.isTouch ? "☰ · Inventario · Teléfono" : "I · Inventario · Teléfono", VIEW.w - 12, 41, {
      size: 9,
      align: "right",
      color: COLORS.accent,
    });
  }

  if (!state.isTouch && quiet) {
    rect(ctx, 0, VIEW.h - 18, VIEW.w, 18, "rgba(10,8,10,0.66)");
    let kx = 12;
    for (const [key, label] of [["J", "Cuaderno"], ["I", "Inventario"], ["K", "Registro"], ["P", "Guardar"], ["ESC", "Pausa"]]) {
      text(ctx, key, kx, VIEW.h - 14, { size: 9, color: COLORS.accent, weight: "bold" });
      const offset = key.length * 6 + 5;
      text(ctx, label, kx + offset, VIEW.h - 14, { size: 9, color: COLORS.dim });
      kx += offset + label.length * 6 + 16;
    }
  }

  if (state.prompt && quiet) {
    const layout = promptLayout(state);
    panel(ctx, layout.x, layout.y, layout.width, layout.height, { alpha: 0.94, edge: COLORS.blood });
    text(ctx, `${state.isTouch ? "" : "E · "}${layout.hint}`, layout.x + 10, layout.y + 6, { size: 10, color: COLORS.text });
  }

  if (state.ui.toast?.timer > 0) {
    const width = Math.min(360, 30 + state.ui.toast.text.length * 6);
    panel(ctx, VIEW.w / 2 - width / 2, 50, width, 22, { alpha: 0.94, edge: COLORS.accent });
    text(ctx, state.ui.toast.text, VIEW.w / 2 - width / 2 + 10, 56, { size: 10, color: COLORS.accent });
  }
}

function drawDialogue(ctx, state) {
  if (!state.messages.open) return;
  const x = 8;
  const y = VIEW.h - 112;
  const w = VIEW.w - 16;
  const h = 104;
  panel(ctx, x, y, w, h, { alpha: 0.98, edge: COLORS.blood });
  const speaker = state.messages.speaker;
  let left = x + 14;
  if (speaker && state.currentPortrait) {
    rect(ctx, x + 4, y + 4, 96, 96, "#241a1c");
    drawFrame(ctx, `portrait.${state.currentPortrait}`, x + 4, y + 4, 96, 96);
    left = x + 112;
  }
  if (speaker) text(ctx, speaker.toUpperCase(), left, y + 10, { size: 11, color: COLORS.accent, weight: "bold" });
  const lines = visibleText(state.messages).split("\n");
  textLines(ctx, lines, left, y + (speaker ? 32 : 16), {
    size: 12,
    gap: 18,
    color: COLORS.text,
    shadow: false,
  });
  if (!isTyping(state.messages)) {
    const hint = state.isTouch
      ? (hasNextPage(state.messages) ? "Tocá para seguir" : "Tocá para cerrar")
      : (hasNextPage(state.messages) ? "E / Enter · seguir" : "E / Enter · cerrar");
    text(ctx, hint, x + w - 10, y + h - 15, { size: 9, align: "right", color: COLORS.cyan });
  }
}

function drawMenu(ctx, state) {
  if (!state.menu.open) return;
  const layout = menuLayout(state);
  panel(ctx, layout.x, layout.y, layout.width, layout.header + layout.count * layout.row, { alpha: 0.98 });
  text(ctx, state.menu.target?.label ?? "¿Qué hacés?", layout.x + 12, layout.y + 10, { size: 11, color: COLORS.accent, weight: "bold" });
  divider(ctx, layout.x + 10, layout.y + 26, layout.width - 20);
  menuList(ctx, state.menu.options, state.menu.index, layout.x + 8, layout.listY, layout.width - 16, { row: layout.row, size: 10 });
}

function drawOverlay(ctx, state) {
  const overlay = state.ui.overlay;
  if (!overlay) return;
  rect(ctx, 0, 0, VIEW.w, VIEW.h, "rgba(8,5,6,0.8)");
  const x = 46;
  const y = 30;
  const w = VIEW.w - 92;
  const h = VIEW.h - 60;
  panel(ctx, x, y, w, h, { alpha: 0.99 });

  const entries = overlayEntries(state);
  const title = entries.title;
  text(ctx, title, x + 18, y + 14, { size: 15, color: COLORS.accent, weight: "bold" });
  text(ctx, state.isTouch
    ? (overlay === "settings"
      ? "↑ ↓ elegir · ← → cambiar · ✓ aplicar · ✕ cerrar"
      : "↑ ↓ elegir · ✓ confirmar · ✕ cerrar")
    : "W/S o ↑/↓ elegir · E confirmar · ESC cerrar", x + 18, y + 36, { size: 9, color: COLORS.dim });
  divider(ctx, x + 16, y + 54, w - 32);

  if (overlay === "journal") {
    drawJournal(ctx, state, x + 18, y + 64, w - 36);
  } else if (overlay === "inventory") {
    drawInventory(ctx, state, x + 18, y + 64, w - 36, h - 78);
  } else if (overlay === "discovery") {
    drawDiscovery(ctx, state, x + 18, y + 64, w - 36);
  } else if (overlay === "settings") {
    drawSettings(ctx, state, x + 18, y + 64);
  } else if (overlay === "help") {
    drawHelp(ctx, x + 18, y + 64, state.isTouch);
  } else {
    menuList(ctx, entries.items, state.ui.index, x + 60, y + 76, w - 120, { row: 24, size: 12 });
  }
}

function overlayEntries(state) {
  const { overlay } = state.ui;
  if (overlay === "pause") {
    return {
      title: "PAUSA",
      items: [
        { label: "Continuar", action: "close" },
        { label: "Cuaderno de comandos", action: "journal" },
        { label: "Inventario", action: "inventory" },
        { label: "Registro de descubrimientos", action: "discovery" },
        { label: "Guardado y carga", action: "system" },
        { label: "Configuración", action: "settings" },
        { label: "Controles", action: "help" },
        { label: "Volver al menú principal", action: "title" },
      ],
    };
  }
  if (overlay === "system") {
    return {
      title: "GUARDADO Y CARGA",
      items: [
        { label: "Guardar partida", action: "save" },
        { label: "Cargar partida", action: "load" },
        { label: "Cerrar", action: "close" },
      ],
    };
  }
  if (overlay === "journal") return { title: "CUADERNO DE COMANDOS", items: [] };
  if (overlay === "inventory") return { title: "INVENTARIO", items: [] };
  if (overlay === "discovery") {
    const count = COLLECTIBLES.filter((id) => state.run.discovered.has(id)).length;
    return { title: `REGISTRO · hallazgos ${count}/${COLLECTIBLES.length}`, items: [] };
  }
  if (overlay === "settings") return { title: "CONFIGURACIÓN", items: [] };
  return { title: "CONTROLES", items: [] };
}

function drawJournal(ctx, state, x, y, w) {
  text(ctx, "AHORA", x, y, { size: 9, color: COLORS.cyan });
  wrapped(ctx, state.objective, x, y + 14, w, { size: 11, color: COLORS.text, gap: 15 });
  const commands = state.content.commandList(state.run);
  if (!commands.length) {
    text(ctx, "Todavía no recordaste ningún comando.", x, y + 52, { size: 11, color: COLORS.dim });
    return;
  }
  state.ui.index = Math.min(state.ui.index, commands.length - 1);
  menuList(ctx, commands.map((id) => ({ label: LESSONS[id].name })), state.ui.index, x, y + 52, 130, { row: 18, size: 11 });
  const lesson = LESSONS[commands[state.ui.index]];
  const dx = x + 150;
  wrapped(ctx, lesson.what, dx, y + 52, w - 156, { size: 11, color: COLORS.text, gap: 16 });
  lesson.parts.forEach(([part, meaning], index) => {
    text(ctx, part, dx, y + 112 + index * 15, { size: 10, color: COLORS.accent, weight: "bold" });
    text(ctx, meaning, dx + 100, y + 112 + index * 15, { size: 10, color: COLORS.dim });
  });
  wrapped(ctx, `Ejemplo: ${lesson.example}`, dx, y + 164, w - 156, { size: 10, color: COLORS.cyan, gap: 14 });
}

function drawInventory(ctx, state, x, y, w, h) {
  const { inventoryList } = state.content;
  const items = inventoryList(state.run);
  if (!items.length) {
    text(ctx, "El inventario está vacío. Mirá dos veces los objetos de la Cota Vieja.", x, y, { size: 11, color: COLORS.dim });
    return;
  }
  state.ui.index = Math.min(state.ui.index, items.length - 1);
  menuList(ctx, items.map((item) => ({ label: `${item.name} ×${item.amount}` })), state.ui.index, x, y, Math.min(280, w / 2), { row: 20, size: 10 });
  const selected = items[state.ui.index];
  const dx = x + Math.min(290, w / 2 + 10);
  text(ctx, selected.name, dx, y, { size: 12, color: COLORS.accent, weight: "bold" });
  text(ctx, selected.type.toUpperCase(), dx, y + 20, { size: 9, color: COLORS.cyan });
  wrapped(ctx, selected.description, dx, y + 40, w - (dx - x) - 6, { size: 10, color: COLORS.text, gap: 15 });
  if (selected.use) {
    text(ctx, state.isTouch ? "✓ · Usar" : "E · Usar", dx, y + h - 20, { size: 10, color: COLORS.accent });
  }
}

function drawDiscovery(ctx, state, x, y, w) {
  const entries = discoveryEntries(state.scene.secrets ?? [], state.run.discovered);
  if (!entries.length) {
    text(ctx, "Todavía no registraste nada.", x, y, { size: 11, color: COLORS.dim });
    return;
  }
  state.ui.index = Math.min(state.ui.index, entries.length - 1);
  const rows = 11;
  const first = clamp(state.ui.index - 5, 0, Math.max(0, entries.length - rows));
  const shown = entries.slice(first, first + rows).map((entry) => ({ label: entry.found ? `● ${entry.name}` : `○ ${entry.name}` }));
  menuList(ctx, shown, state.ui.index - first, x, y, Math.min(300, w / 2), { row: 20, size: 10 });
  const selected = entries[state.ui.index];
  const dx = x + Math.min(310, w / 2 + 10);
  text(ctx, selected.found ? selected.name : "Sin registrar", dx, y, { size: 12, color: COLORS.accent, weight: "bold" });
  wrapped(ctx, selected.found ? selected.description : "Seguí explorando: hay detalles que el sistema prefiere no mostrar.", dx, y + 24, w - (dx - x) - 6, { size: 10, color: COLORS.text, gap: 15 });
}

function drawSettings(ctx, state, x, y) {
  const rows = SETTING_ROWS.map((row) => [row.label, settingLabel(state.settings, row)]);
  state.ui.index = Math.min(state.ui.index, rows.length);
  rows.forEach(([label, value], index) => {
    text(ctx, label, x + 10, y + index * 22, { size: 11, color: state.ui.index === index ? COLORS.accent : COLORS.text });
    text(ctx, value, x + 320, y + index * 22, { size: 11, color: state.ui.index === index ? COLORS.cyan : COLORS.dim });
    if (state.ui.index === index) text(ctx, state.isTouch ? "‹ ✓ ›" : "‹ E ›", x + 420, y + index * 22, { size: 10, color: COLORS.cyan });
  });
  text(ctx, "Volver", x + 10, y + rows.length * 22, { size: 11, color: state.ui.index === rows.length ? COLORS.accent : COLORS.text });
}

function drawHelp(ctx, x, y, isTouch) {
  const rows = isTouch ? [
    ["Joystick", "Moverse por el mapa"],
    ["Botón de acción", "Interactuar y avanzar diálogos"],
    ["☰", "Pausa, diario, inventario y guardado"],
    ["↑ ↓ ← → ✓ ✕", "Navegar menús y elegir opciones"],
    ["Terminal", "Escribí o tocá comandos; el joystick esquiva"],
  ] : [
    ["WASD / Flechas", "Caminar por el mapa"],
    ["E / Enter / Espacio", "Interactuar y avanzar diálogos"],
    ["J", "Cuaderno de comandos"],
    ["I", "Inventario y objetos"],
    ["K", "Registro de descubrimientos"],
    ["P", "Guardar y cargar"],
    ["ESC", "Pausa y config"],
    ["Terminal", "Enter envía · Tab completa · ESC sale"],
    ["Peleas", "WASD y Espacio esquivan · J K L tocan"],
  ];
  rows.forEach(([key, description], index) => {
    text(ctx, key, x, y + index * 22, { size: 10, color: COLORS.accent });
    text(ctx, description, x + 170, y + index * 22, { size: 10, color: COLORS.text });
  });
}

function drawTransition(ctx, state) {
  const transition = state.ui.transition;
  if (!transition) return;
  rect(ctx, 0, 0, VIEW.w, VIEW.h, "rgba(8,5,6,0.94)");
  panel(ctx, 70, 36, VIEW.w - 140, VIEW.h - 72, { alpha: 0.98 });
  text(ctx, transition.kicker ?? `CAPÍTULO ${transition.chapter}`, 100, 56, { size: 12, color: COLORS.accent, weight: "bold" });
  text(ctx, transition.title, 100, 78, { size: 24, color: COLORS.text, weight: "bold" });
  text(ctx, transition.subtitle, 100, 114, { size: 11, color: COLORS.cyan });
  divider(ctx, 100, 136, VIEW.w - 200);
  transition.lines.forEach((line, index) => {
    wrapped(ctx, line, 100, 154 + index * 44, VIEW.w - 200, { size: 12, color: COLORS.dim, gap: 18 });
  });
  if (transition.hint && state.settings?.hints) {
    wrapped(ctx, transition.hint, 100, 250, VIEW.w - 200, { size: 10, color: COLORS.cyan, gap: 14 });
  }
  if (transition.reward) text(ctx, transition.reward, 100, 262, { size: 13, color: COLORS.accent, weight: "bold" });
  text(ctx, state.isTouch ? "Tocá para continuar" : "E / Enter · continuar", 100, 296, { size: 10, color: COLORS.accent });
}

export function renderWorld(ctx, state) {
  const mood = MOODS[state.scene.visual.mood] ?? MOODS.warm;
  const outdoor = state.scene.visual.outdoor;
  const night = isNight(state.run);
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  rect(ctx, 0, 0, VIEW.w, VIEW.h, COLORS.ink);

  ctx.save();
  ctx.scale(WORLD_ZOOM, WORLD_ZOOM);
  ctx.translate(-Math.round(state.camera.x), -Math.round(state.camera.y));
  for (const zoneRect of state.scene.zones) {
    drawTiled(ctx, tileName(state, zoneRect.tile), zoneRect.x, zoneRect.y, zoneRect.w, zoneRect.h);
  }
  // Las paredes van antes que su decorado: ventanas y carteles quedan encima.
  for (const entity of state.scene.entities) {
    if (entity.type === "wall") drawEntity(ctx, state, entity);
  }
  for (const item of state.scene.decor) {
    drawFrame(ctx, tileName(state, item.tile), item.x, item.y, item.w, item.h);
  }
  const drawables = [
    ...state.scene.entities.filter((entity) => entity.type !== "wall"),
    ...state.npcs.filter((npc) => isNpcVisible(npc, state.gameCtx)),
    state.player,
  ].sort((a, b) => (a.y + a.h) - (b.y + b.h));
  for (const entity of drawables) drawEntity(ctx, state, entity);
  drawAir(ctx, state);
  drawInteractionHints(ctx, state);
  ctx.restore();

  if (outdoor && !night) {
    drawSunset(ctx, state);
  } else {
    drawDarkness(ctx, state, outdoor ? "rgba(7,4,14,0.56)" : undefined);
    ctx.fillStyle = mood.tint;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  if (outdoor && night) drawNight(ctx, state);
  vignette(ctx, VIEW.w, VIEW.h, mood.vignette);
  scanlines(ctx, VIEW.w, VIEW.h, 0.05);
  drawTargetMarker(ctx, state);
  drawHud(ctx, state);
  drawDialogue(ctx, state);
  drawMenu(ctx, state);
  drawOverlay(ctx, state);
  drawTransition(ctx, state);
}
