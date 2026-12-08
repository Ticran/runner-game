// Pantalla de la terminal: arriba qué hay que hacer, a la izquierda la máquina
// y a la derecha NORA ofreciendo hacerlo por vos.

import { VIEW } from "../engine/config.js";
import { drawFrame } from "../art/gameAtlas.js";
import { MAX_INTEGRITY } from "../engine/fight.js";
import { drawFight, levelName } from "./fight.js";
import { currentGoal, isLocked, objectiveText, offerFor, canEase, MAX_DEPENDENCY } from "../engine/session.js";
import { LESSONS, MEMORIES } from "../content/lessons.js";
import { listNames } from "../engine/shell.js";
import { wrapSegment } from "../engine/messages.js";
import { COLORS, panel, rect, border, text, bar, scanlines } from "./ui.js";

const FONT = 10;
const ROW = 13;
const COLUMNS = 68;
const TONES = {
  input: COLORS.accent,
  out: COLORS.text,
  note: COLORS.dim,
  error: COLORS.alert,
  nora: COLORS.magenta,
  goal: COLORS.cyan,
};

// Corta por ancho sin colapsar espacios: la salida de ls y del chat va en columnas.
function hardWrap(line) {
  const rows = [];
  let rest = line;
  while (rest.length > COLUMNS) {
    const space = rest.lastIndexOf(" ", COLUMNS);
    const cut = space > COLUMNS / 2 ? space : COLUMNS;
    rows.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  rows.push(rest);
  return rows;
}

function paragraph(ctx, value, x, y, columns, options) {
  const rows = wrapSegment(value, columns);
  rows.forEach((row, index) => text(ctx, row, x, y + index * 12, options));
  return y + rows.length * 12;
}

function headline(state, machine, session) {
  const { fight } = state.terminal;
  if (fight) return `PELEA · ${levelName(fight)}. Esquivá sus ataques y devolvele un riff hasta vaciar su barra.`;
  if (session.practice) return `PRÁCTICA: ${LESSONS[session.practice.id].practice.task}`;
  return `OBJETIVO: ${objectiveText(machine, session, state.gameCtx)}`;
}

function drawHeader(ctx, state, machine, session) {
  panel(ctx, 8, 6, VIEW.w - 16, 60, { alpha: 0.96 });
  text(ctx, "COMPUTADORA DE MORA", 18, 12, { size: 9, color: COLORS.cyan, weight: "bold" });
  text(ctx, state.isTouch ? "Salir: botón de abajo" : "ESC salir · Tab completa · ↑ repite · RePág sube", VIEW.w - 18, 12, {
    size: 9,
    align: "right",
    color: COLORS.dim,
  });
  paragraph(ctx, headline(state, machine, session), 18, 25, 96, { size: 10, color: COLORS.text });
  if (state.terminal.fight || session.card || session.attack || session.outcome) return;

  if (session.queue.length) {
    const blink = Math.floor(state.time * 2) % 2 === 0;
    const what = session.queue[0].type === "memory" ? "te acordaste de algo" : "hay un comando nuevo para ver";
    text(ctx, `▸ ${state.isTouch ? "Tocá Enviar" : "Enter"} (sin escribir nada): ${what}`, 18, 51, {
      size: 10,
      color: blink ? COLORS.accent : COLORS.text,
      weight: "bold",
    });
    return;
  }
  const goal = currentGoal(machine, session);
  if (session.practice) {
    text(ctx, "Nada de esto es real. «saltar» la omite.", 18, 51, { size: 9, color: COLORS.accent });
  } else if (state.settings.hints && goal && !isLocked(goal, state.gameCtx)) {
    const { name } = LESSONS[goal.teaches];
    text(ctx, `Comando: ${name}   ·   ¿Trabado? Escribí «pista»   ·   «man ${name.split(" ")[0]}» lo explica`, 18, 51, { size: 9, color: COLORS.accent });
  }
}

// Dónde estás parado y dónde está lo que buscás.
function drawFolders(ctx, state, machine, session, x, y) {
  const goal = currentGoal(machine, session);
  const place = goal && !isLocked(goal, state.gameCtx) ? goal.place : null;
  const explored = session.folders.includes(machine.home) || session.met.includes("ls");
  const folders = [machine.home, ...listNames(machine, session.shell, machine.home, false)
    .filter((name) => name.endsWith("/"))
    .map((name) => `${machine.home}/${name.slice(0, -1)}`)
    .filter((path) => explored || path === place || session.folders.includes(path) || session.shell.cwd === path)];
  rect(ctx, x + 1, y + 1, 448, 18, "#0d1d25");
  text(ctx, "CARPETAS", x + 10, y + 6, { size: 9, color: COLORS.dim });
  let left = x + 68;
  for (const path of folders) {
    const here = path === session.shell.cwd;
    const label = `${path === machine.home ? "mora" : `▸ ${path.split("/").at(-1)}`}${path === place ? " ★" : ""}`;
    const width = label.length * 6 + 10;
    if (here) rect(ctx, left - 4, y + 3, width, 14, COLORS.cyan);
    text(ctx, label, left + 1, y + 5, { size: 10, color: here ? "#06131a" : COLORS.text, shadow: false });
    left += width + 6;
  }
  text(ctx, place ? "■ estás acá  ★ ir" : "■ estás acá", x + 442, y + 6, { size: 9, align: "right", color: COLORS.dim });
}

function drawScreen(ctx, state, machine, session) {
  const height = state.isTouch ? 188 : 282;
  const x = 8;
  const y = 72;
  panel(ctx, x, y, 450, height, { alpha: 0.98, edge: session.practice ? COLORS.accent : "#3f6f74" });
  const top = session.practice ? 0 : 18;
  if (top) drawFolders(ctx, state, machine, session, x, y);
  const inputHeight = state.isTouch ? 0 : 24;
  const visible = Math.floor((height - 14 - inputHeight - top) / ROW);
  const rows = session.log.flatMap((entry) => hardWrap(entry.text).map((row) => ({ row, tone: entry.tone })));
  session.scroll = Math.max(0, Math.min(session.scroll, rows.length - visible));
  const end = rows.length - session.scroll;
  rows.slice(Math.max(0, end - visible), end).forEach((entry, index) => {
    text(ctx, entry.row, x + 10, y + top + 8 + index * ROW, { size: FONT, color: TONES[entry.tone] ?? COLORS.text, shadow: false });
  });
  if (session.scroll) text(ctx, "▼ hay más abajo", x + 440, y + top + 8, { size: 9, align: "right", color: COLORS.cyan });

  if (state.isTouch) return;
  const inputY = y + height - 24;
  rect(ctx, x + 6, inputY, 438, 18, "#0a161c");
  border(ctx, x + 6, inputY, 438, 18, COLORS.cyan);
  const shell = session.practice?.shell ?? session.shell;
  const folder = session.practice ? "práctica" : shell.cwd.replace(machine.home, "~");
  const prompt = shell.confirm ? "(s/n) " : `${folder}$ `;
  const cursor = Math.floor(state.time * 2) % 2 === 0 ? "▌" : " ";
  const room = COLUMNS - prompt.length;
  text(ctx, prompt, x + 12, inputY + 4, { size: FONT, color: COLORS.accent });
  text(ctx, `${session.buffer.slice(-room)}${cursor}`, x + 12 + prompt.length * 6, inputY + 4, { size: FONT, color: COLORS.text });
}

// Lección de un comando o recuerdo que apareció dentro de la computadora.
function drawCard(ctx, state, card) {
  const height = state.isTouch ? 188 : 282;
  const gap = state.isTouch ? 0 : 14;
  panel(ctx, 8, 72, VIEW.w - 16, height, { alpha: 0.99, edge: COLORS.accent });
  const x = 28;
  let y = 82 + gap;
  const title = (kicker, name) => {
    text(ctx, kicker, x, y, { size: 9, color: COLORS.cyan, weight: "bold" });
    text(ctx, name, x, y + 12, { size: 18, color: COLORS.accent, weight: "bold" });
    y += 38 + gap;
  };
  let action;
  if (card.type === "memory") {
    const memory = MEMORIES[card.id];
    title("UN RECUERDO", memory.title);
    for (const line of memory.lines) y = paragraph(ctx, line, x, y, 94, { size: 10, color: COLORS.text }) + 6 + gap;
    text(ctx, `Recordaste: ${memory.commands.map((id) => LESSONS[id].name).join(" · ")}`, x, y, { size: 11, color: COLORS.accent, weight: "bold" });
    action = "seguir";
  } else {
    const lesson = LESSONS[card.id];
    title("TE ACORDÁS DE UN COMANDO", lesson.name);
    y = paragraph(ctx, lesson.what, x, y, 94, { size: 10, color: COLORS.text }) + 6 + gap;
    for (const [part, meaning] of lesson.parts) {
      rect(ctx, x, y - 2, part.length * 7 + 10, 13, "#24323a");
      text(ctx, part, x + 5, y, { size: 11, color: COLORS.accent, weight: "bold" });
      text(ctx, `← ${meaning}`, x + 140, y, { size: 10, color: COLORS.text });
      y += 15;
    }
    text(ctx, `Ejemplo:  ${lesson.example}`, x, y + 4 + gap, { size: 10, color: COLORS.cyan });
    action = lesson.practice ? "practicar sin riesgo" : "probarlo vos";
  }
  text(ctx, `${state.isTouch ? "Tocá la tarjeta" : "Enter"} para ${action}`, VIEW.w - 28, 72 + height - 18, {
    size: 10,
    align: "right",
    color: COLORS.accent,
    weight: "bold",
  });
}

function drawAttackWarning(ctx, state) {
  const y = state.isTouch ? 234 : 330;
  const pulse = Math.floor(state.time * 3) % 2 === 0;
  rect(ctx, 14, y, 438, 18, "#2a1218");
  border(ctx, 14, y, 438, 18, pulse ? COLORS.alert : COLORS.magenta);
  const label = state.isTouch ? "NORA VA A ATACAR · tocá Enviar" : "NORA VA A ATACAR · Enter para enfrentarla con la guitarra";
  text(ctx, label, 233, y + 4, { size: 10, align: "center", color: COLORS.text, weight: "bold" });
}

function drawNora(ctx, state, machine, session) {
  const height = state.isTouch ? 188 : 282;
  const x = 464;
  const y = 72;
  panel(ctx, x, y, 168, height, { alpha: 0.96, edge: "#6a4a7a" });
  drawFrame(ctx, "portrait.nora", x + 8, y + 8, 28, 28);
  text(ctx, "NORA", x + 44, y + 16, { size: 11, color: COLORS.magenta, weight: "bold" });
  const { fight } = state.terminal;
  const speech = fight ? fight.waves[fight.round % fight.waves.length].message : `«${session.nora}»`;
  const line = paragraph(ctx, speech, x + 10, y + 42, 25, { size: 9, color: fight ? COLORS.alert : COLORS.text });
  if (offerFor(machine, session, state.gameCtx)) {
    paragraph(ctx, "¿Lo hago por vos? Escribí «si».", x + 10, line + 6, 25, { size: 9, color: COLORS.magenta, weight: "bold" });
  }

  const barY = y + height - (state.isTouch ? 30 : 58);
  if (fight) {
    text(ctx, `NORA ${fight.nora}/${fight.maxNora}`, x + 10, barY - 58, { size: 9, color: COLORS.magenta });
    bar(ctx, x + 10, barY - 46, 146, 8, fight.nora, fight.maxNora, { fill: COLORS.magenta });
    text(ctx, `INTEGRIDAD ${fight.integrity}/${MAX_INTEGRITY}`, x + 10, barY - 28, { size: 9, color: COLORS.dim });
    bar(ctx, x + 10, barY - 14, 146, 8, fight.integrity, MAX_INTEGRITY, { fill: fight.integrity < 8 ? COLORS.alert : COLORS.cyan });
  }
  text(ctx, "DEPENDENCIA", x + 10, barY, { size: 9, color: COLORS.dim });
  for (let step = 0; step < MAX_DEPENDENCY; step += 1) {
    rect(ctx, x + 10 + step * 30, barY + 14, 26, 8, step < state.run.dependency ? COLORS.magenta : "#24323a");
  }
  if (!state.isTouch) text(ctx, "pista · man ls · ayuda", x + 10, barY + 34, { size: 9, color: COLORS.cyan });
}

export function renderTerminal(ctx, state) {
  const { machine, session, fight } = state.terminal;
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  rect(ctx, 0, 0, VIEW.w, VIEW.h, "#070e14");
  ctx.save();
  if (fight?.shake > 0 && !fight.result && state.settings.screenShake) {
    ctx.translate(Math.sin(fight.clock * 60) * fight.shake * 8, Math.cos(fight.clock * 48) * fight.shake * 6);
  }
  drawHeader(ctx, state, machine, session);
  if (session.card) {
    drawCard(ctx, state, session.card);
  } else {
    if (fight) {
      panel(ctx, 8, 72, 450, state.isTouch ? 188 : 282, { alpha: 0.98, edge: COLORS.alert });
      drawFight(ctx, state, fight, canEase(session, state.settings.level));
    } else drawScreen(ctx, state, machine, session);
    drawNora(ctx, state, machine, session);
  }
  if (session.attack && !fight) drawAttackWarning(ctx, state);
  ctx.restore();
  scanlines(ctx, VIEW.w, VIEW.h, 0.08);
}
