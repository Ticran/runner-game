// Render de exploración. Dibuja el atlas con cámara, iluminación ambiental y
// toda la interfaz en canvas para mantener una sola identidad visual.

import { VIEW, MOODS } from "../engine/config.js";
import { drawFrame, drawTiled, drawWide } from "../art/gameAtlas.js";
import { visibleText, hasNextPage, isTyping } from "../engine/messages.js";
import { isNpcVisible } from "../engine/npcs.js";
import { getObjectState } from "../engine/interactions.js";
import { discoveryEntries } from "../content/discoveries.js";
import { COLORS, panel, rect, text, textLines, wrapped, menuList, divider, scanlines, vignette } from "./ui.js";

function spriteFor(entity) {
  if (entity.type === "player" || entity.isNpc) {
    const variant = entity.variant ?? entity.id;
    const frame = entity.moving ? Math.floor((entity.step ?? 0) * 3) % 3 : 0;
    return `char.${variant}.${entity.facing ?? "down"}.${frame}`;
  }
  return entity.tile ?? "prop.box";
}

function drawEntity(ctx, entity, camera, ctxGame) {
  // El contexto ya viene trasladado por la cámara en renderWorld(): acá se
  // dibuja en coordenadas de mundo y la cámara solo sirve para recortar.
  const x = Math.round(entity.x);
  const y = Math.round(entity.y);
  const viewLeft = camera?.x ?? 0;
  const viewTop = camera?.y ?? 0;
  if (
    x + entity.w < viewLeft - 16 ||
    y + entity.h < viewTop - 16 ||
    x > viewLeft + VIEW.w + 16 ||
    y > viewTop + VIEW.h + 16
  ) return;
  if (entity.type === "player" || entity.isNpc) {
    if (entity.isNpc && !isNpcVisible(entity, ctxGame)) return;
    const name = spriteFor(entity);
    drawFrame(ctx, name, x - 1, y - 5);
    return;
  }
  const state = getObjectState(ctxGame, entity);
  if (state.hidden) return;
  const tile = entity.tile ?? "prop.box";
  if (entity.draw === "frame") {
    drawFrame(ctx, tile, x, y, entity.w, entity.h);
  } else if (entity.draw === "wide") {
    drawWide(ctx, tile, x, y, entity.w, entity.h, entity.slice);
  } else {
    drawTiled(ctx, tile, x, y, entity.w, entity.h);
  }
  if (entity.state?.lit && state.abierto === false) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    rect(ctx, x, y, entity.w, entity.h, "#000000");
    ctx.restore();
  }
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
    const radius = (entity.interaction?.radius ?? 54) + 22;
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

function drawSigns(ctx, signs) {
  for (const item of signs ?? []) {
    const width = item.text.length * (item.size ?? 10) * 0.62 + 12;
    ctx.save();
    ctx.globalAlpha = 0.72;
    rect(ctx, item.x - 4, item.y - 3, width, 17, "#0a1418");
    ctx.restore();
    rect(ctx, item.x - 4, item.y - 3, width, 1, item.color ?? COLORS.accent);
    text(ctx, item.text, item.x + 2, item.y, {
      size: item.size ?? 10,
      color: item.color ?? COLORS.accent,
      weight: "bold",
    });
  }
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

function drawDarkness(ctx, state) {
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
  dark.fillStyle = mood.vignette;
  dark.fillRect(0, 0, VIEW.w, VIEW.h);
  dark.globalCompositeOperation = "destination-out";

  const lights = [...(state.scene.visual.lamps ?? [])];
  for (const light of lights) {
    const lx = light.x - state.camera.x;
    const ly = light.y - state.camera.y;
    if (lx < -200 || ly < -200 || lx > VIEW.w + 200 || ly > VIEW.h + 200) continue;
    const tint = light.color ?? mood.lamp;
    const gradient = dark.createRadialGradient(lx, ly, 6, lx, ly, light.radius ?? mood.lampRadius);
    gradient.addColorStop(0, hexToRgba(tint, 0.94));
    gradient.addColorStop(0.55, hexToRgba(tint, 0.6));
    gradient.addColorStop(1, hexToRgba(tint, 0));
    dark.fillStyle = gradient;
    dark.fillRect(lx - (light.radius ?? 140), ly - (light.radius ?? 140), (light.radius ?? 140) * 2, (light.radius ?? 140) * 2);
  }
  const px = state.player.x + state.player.w / 2 - state.camera.x;
  const py = state.player.y + state.player.h / 2 - state.camera.y;
  const playerLight = dark.createRadialGradient(px, py, 4, px, py, mood.playerRadius);
  playerLight.addColorStop(0, "rgba(255,255,255,0.9)");
  playerLight.addColorStop(0.65, "rgba(255,255,255,0.45)");
  playerLight.addColorStop(1, "rgba(255,255,255,0)");
  dark.fillStyle = playerLight;
  dark.fillRect(px - mood.playerRadius, py - mood.playerRadius, mood.playerRadius * 2, mood.playerRadius * 2);
  dark.globalCompositeOperation = "source-over";
  ctx.drawImage(layer, 0, 0);
}

function drawHud(ctx, state) {
  const mood = MOODS[state.scene.visual.mood] ?? MOODS.warm;
  const chapter = state.run.chapter;

  panel(ctx, 10, 8, 176, 38, { alpha: 0.88 });
  text(ctx, `CAPÍTULO ${chapter}`, 20, 14, { size: 9, color: mood.accent, weight: "bold" });
  text(ctx, state.scene.name, 20, 27, { size: 11, color: COLORS.text });

  const facturaHint =
    state.settings?.hints &&
    state.run.chapter === 1 &&
    !state.run.discovered.has("factura-revisada") &&
    !state.ui.overlay;
  panel(ctx, VIEW.w - 286, 8, 276, facturaHint ? 66 : 52, { alpha: 0.88 });
  text(ctx, "OBJETIVO", VIEW.w - 276, 14, { size: 9, color: mood.accent, weight: "bold" });
  wrapped(ctx, state.objective, VIEW.w - 276, 27, 256, { size: 10, color: COLORS.text, gap: 13 });
  if (facturaHint) {
    text(ctx, state.isTouch ? "☰ · Inventario: revisá la factura" : "I · Inventario: revisá la factura", VIEW.w - 276, 59, {
      size: 9,
      color: mood.accent,
    });
  }

  const keys = [
    ["J", "Diario"], ["I", "Inventario"], ["K", "Registro"], ["P", "Guardar"], ["ESC", "Pausa"],
  ];
  if (!state.isTouch) {
    let kx = 12;
    for (const [key, label] of keys) {
      text(ctx, `[${key}]`, kx, VIEW.h - 16, { size: 9, color: mood.accent });
      text(ctx, label, kx + 22, VIEW.h - 16, { size: 9, color: COLORS.dim });
      kx += 22 + label.length * 6 + 12;
    }
  }

  if (state.prompt && !state.menu.open && !state.messages.open && !state.ui.overlay && !state.ui.transition) {
    const layout = promptLayout(state);
    panel(ctx, layout.x, layout.y, layout.width, layout.height, { alpha: 0.92 });
    text(ctx, `${state.isTouch ? "" : "E · "}${layout.hint}`, layout.x + 10, layout.y + 6, { size: 10, color: COLORS.text });
  }

  if (state.ui.toast?.timer > 0) {
    const width = Math.min(360, 30 + state.ui.toast.text.length * 6);
    panel(ctx, VIEW.w / 2 - width / 2, 66, width, 22, { alpha: 0.94, edge: mood.accent });
    text(ctx, state.ui.toast.text, VIEW.w / 2 - width / 2 + 10, 72, { size: 10, color: mood.accent });
  }
}

function drawDialogue(ctx, state) {
  if (!state.messages.open) return;
  const x = 18;
  const y = VIEW.h - 118;
  const w = VIEW.w - 36;
  const h = 106;
  panel(ctx, x, y, w, h, { alpha: 0.98 });
  const speaker = state.messages.speaker;
  if (speaker && state.currentPortrait) {
    drawFrame(ctx, `portrait.${state.currentPortrait}`, x + 8, y + 8, 32, 32);
    text(ctx, speaker, x + 48, y + 10, { size: 11, color: COLORS.accent, weight: "bold" });
  } else if (speaker) {
    text(ctx, speaker, x + 12, y + 10, { size: 11, color: COLORS.accent, weight: "bold" });
  }
  const lines = visibleText(state.messages).split("\n");
  textLines(ctx, lines, x + 12, y + (speaker ? 34 : 14), {
    size: 12,
    gap: 18,
    color: COLORS.text,
    shadow: false,
  });
  if (!isTyping(state.messages)) {
    const hint = state.isTouch
      ? (hasNextPage(state.messages) ? "Tocá para seguir" : "Tocá para cerrar")
      : (hasNextPage(state.messages) ? "E / Enter · seguir" : "E / Enter · cerrar");
    text(ctx, hint, x + w - (state.isTouch ? 112 : 128), y + h - 16, {
      size: 9,
      color: COLORS.cyan,
    });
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
  rect(ctx, 0, 0, VIEW.w, VIEW.h, "rgba(4,8,12,0.78)");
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
        { label: "Diario de misiones", action: "journal" },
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
  if (overlay === "journal") return { title: "DIARIO DE MISIONES", items: [] };
  if (overlay === "inventory") return { title: "INVENTARIO", items: [] };
  if (overlay === "discovery") return { title: "REGISTRO DE DESCUBRIMIENTOS", items: [] };
  if (overlay === "settings") return { title: "CONFIGURACIÓN", items: [] };
  return { title: "CONTROLES", items: [] };
}

function drawJournal(ctx, state, x, y, w) {
  const { questLog } = state.content;
  const quests = questLog(state.run);
  if (!quests.length) return;
  state.ui.index = Math.min(state.ui.index, quests.length - 1);
  const selected = quests[state.ui.index];
  text(ctx, "Principales y secundarias", x, y, { size: 10, color: COLORS.dim });
  menuList(ctx, quests.map((quest) => ({
    label: `${quest.type === "main" ? "◆" : "◇"} ${quest.title}${quest.status === "done" ? " ✓" : ""}`,
  })), state.ui.index, x, y + 18, Math.min(300, w / 2), { row: 20, size: 10 });
  const dx = x + Math.min(310, w / 2 + 10);
  text(ctx, selected.title, dx, y + 18, { size: 12, color: COLORS.accent, weight: "bold" });
  wrapped(ctx, selected.summary, dx, y + 40, w - (dx - x) - 6, { size: 10, color: COLORS.dim, gap: 15 });
  text(ctx, `ESTADO: ${selected.status === "done" ? "completada" : `paso ${selected.step + 1}/${selected.steps.length}`}`, dx, y + 104, { size: 9, color: COLORS.cyan });
  text(ctx, "→ " + selected.objective, dx, y + 124, { size: 10, color: COLORS.text });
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
  if (selected.combatOnly) {
    text(ctx, "Sólo en combate · no se gasta acá", dx, y + h - 20, { size: 10, color: COLORS.dim });
  } else if (selected.use) {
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
  menuList(ctx, entries.map((entry) => ({ label: entry.found ? `● ${entry.name}` : `○ ${entry.name}` })), state.ui.index, x, y, Math.min(300, w / 2), { row: 20, size: 10 });
  const selected = entries[state.ui.index];
  const dx = x + Math.min(310, w / 2 + 10);
  text(ctx, selected.found ? selected.name : "Sin registrar", dx, y, { size: 12, color: COLORS.accent, weight: "bold" });
  wrapped(ctx, selected.found ? selected.description : "Seguí explorando: hay detalles que el sistema prefiere no mostrar.", dx, y + 24, w - (dx - x) - 6, { size: 10, color: COLORS.text, gap: 15 });
}

function drawSettings(ctx, state, x, y) {
  const settings = state.settings;
  const rows = [
    ["Velocidad del texto", ["Lenta", "Normal", "Rápida"][settings.textSpeed === 24 ? 0 : settings.textSpeed === 48 ? 1 : 2]],
    ["Pistas en pantalla", settings.hints ? "Sí" : "No"],
    ["Sacudida de pantalla", settings.screenShake ? "Sí" : "No"],
  ];
  state.ui.index = Math.min(state.ui.index, rows.length);
  rows.forEach(([label, value], index) => {
    text(ctx, label, x + 10, y + index * 28, { size: 11, color: state.ui.index === index ? COLORS.accent : COLORS.text });
    text(ctx, value, x + 320, y + index * 28, { size: 11, color: state.ui.index === index ? COLORS.cyan : COLORS.dim });
    if (state.ui.index === index) text(ctx, state.isTouch ? "‹ ✓ ›" : "‹ E ›", x + 420, y + index * 28, { size: 10, color: COLORS.cyan });
  });
  text(ctx, "Volver", x + 10, y + rows.length * 28, { size: 11, color: state.ui.index === rows.length ? COLORS.accent : COLORS.text });
}

function drawHelp(ctx, x, y, isTouch) {
  const rows = isTouch ? [
    ["Joystick", "Moverse por el mapa"],
    ["Botón de acción", "Interactuar y avanzar diálogos"],
    ["☰", "Pausa, diario, inventario y guardado"],
    ["↑ ↓ ← → ✓ ✕", "Navegar menús y elegir opciones"],
    ["Combate", "Escribí comandos abajo; el joystick esquiva patrones"],
  ] : [
    ["WASD / Flechas", "Caminar por el mapa"],
    ["E / Enter / Espacio", "Interactuar y avanzar diálogos"],
    ["J", "Diario de misiones"],
    ["I", "Inventario y objetos"],
    ["K", "Registro de descubrimientos"],
    ["P", "Guardar y cargar"],
    ["ESC", "Pausa y config"],
    ["Combate", "Escribí comandos, Enter para enviar; en el patrón, WASD para esquivar"],
  ];
  rows.forEach(([key, description], index) => {
    text(ctx, key, x, y + index * 22, { size: 10, color: COLORS.accent });
    text(ctx, description, x + 170, y + index * 22, { size: 10, color: COLORS.text });
  });
}

function drawTransition(ctx, state) {
  const transition = state.ui.transition;
  if (!transition) return;
  rect(ctx, 0, 0, VIEW.w, VIEW.h, "rgba(3,7,11,0.92)");
  panel(ctx, 70, 70, VIEW.w - 140, VIEW.h - 140, { alpha: 0.98 });
  text(ctx, `CAPÍTULO ${transition.chapter}`, 100, 100, { size: 12, color: COLORS.accent, weight: "bold" });
  text(ctx, transition.title, 100, 132, { size: 24, color: COLORS.text, weight: "bold" });
  text(ctx, transition.subtitle, 100, 172, { size: 11, color: COLORS.cyan });
  divider(ctx, 100, 200, VIEW.w - 200);
  transition.lines.forEach((line, index) => {
    wrapped(ctx, line, 100, 220 + index * 44, VIEW.w - 200, { size: 12, color: COLORS.dim, gap: 18 });
  });
  if (transition.hint && state.settings?.hints) {
    wrapped(ctx, transition.hint, 100, VIEW.h - 150, VIEW.w - 200, { size: 10, color: COLORS.cyan, gap: 14 });
  }
  text(ctx, state.isTouch ? "Tocá para continuar" : "E / Enter · continuar", 100, VIEW.h - 118, { size: 10, color: COLORS.accent });
}

export function renderWorld(ctx, state) {
  const mood = MOODS[state.scene.visual.mood] ?? MOODS.warm;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  rect(ctx, 0, 0, VIEW.w, VIEW.h, mood.ambient < 0.5 ? "#0b1119" : "#141a1d");

  ctx.save();
  ctx.translate(-Math.round(state.camera.x), -Math.round(state.camera.y));
  for (const zoneRect of state.scene.zones) {
    drawTiled(ctx, zoneRect.tile, zoneRect.x, zoneRect.y, zoneRect.w, zoneRect.h);
  }
  for (const item of state.scene.decor) {
    drawFrame(ctx, item.tile, item.x, item.y, item.w, item.h);
  }
  drawSigns(ctx, state.scene.visual.signs);
  const drawables = [
    ...state.scene.entities.filter((entity) => !entity.isNpc),
    ...state.npcs.filter((npc) => isNpcVisible(npc, state.gameCtx)),
    state.player,
  ].sort((a, b) => (a.y + a.h) - (b.y + b.h));
  for (const entity of drawables) drawEntity(ctx, entity, state.camera, state.gameCtx);
  drawInteractionHints(ctx, state);
  ctx.restore();

  drawDarkness(ctx, state);
  ctx.fillStyle = mood.tint;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  vignette(ctx, VIEW.w, VIEW.h, mood.vignette);
  scanlines(ctx, VIEW.w, VIEW.h, 0.07);
  drawHud(ctx, state);
  drawDialogue(ctx, state);
  drawMenu(ctx, state);
  drawOverlay(ctx, state);
  drawTransition(ctx, state);
}
