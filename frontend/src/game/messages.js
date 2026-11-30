import { DIALOGUE } from "./config.js";

// Maquina de estados de la caja de texto: paginado, escritura y avance.
// No dibuja nada; la interfaz solo lee este estado.

function wrapSegment(text, maxChars) {
  const words = String(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    if (word.length <= maxChars) {
      line = word;
    } else {
      for (let i = 0; i < word.length; i += maxChars)
        lines.push(word.slice(i, i + maxChars));
      line = "";
    }
  }
  if (line) lines.push(line);
  return lines;
}

function wrapLine(text, maxChars) {
  return String(text ?? "")
    .split("\n")
    .flatMap((segment) => wrapSegment(segment, maxChars));
}

export function paginateText(text, charsPerLine = DIALOGUE.charsPerLine, linesPerPage = DIALOGUE.linesPerPage) {
  const sources = Array.isArray(text) ? text : [text];
  const pages = [];
  for (const source of sources) {
    const lines = wrapLine(source, charsPerLine);
    for (let i = 0; i < lines.length; i += linesPerPage)
      pages.push(lines.slice(i, i + linesPerPage).join("\n"));
  }
  return pages.length ? pages : [""];
}

export function createMessages() {
  return { open: false, pages: [], page: 0, chars: 0, speed: DIALOGUE.speed, blink: 0 };
}

export function openMessages(state, text, options = {}) {
  state.pages = paginateText(
    text,
    options.charsPerLine ?? DIALOGUE.charsPerLine,
    options.linesPerPage ?? DIALOGUE.linesPerPage,
  );
  state.page = 0;
  state.chars = 0;
  state.speed = options.speed ?? DIALOGUE.speed;
  state.blink = 0;
  state.open = state.pages.length > 0;
}

export function updateMessages(state, dt) {
  if (!state.open) return;
  state.blink += dt;
  const current = state.pages[state.page] ?? "";
  if (state.chars < current.length)
    state.chars = Math.min(current.length, state.chars + state.speed * dt);
}

// Primera pulsacion: completar la pagina. Siguiente: avanzar o cerrar.
export function advanceMessages(state) {
  if (!state.open) return false;
  const current = state.pages[state.page] ?? "";
  if (state.chars < current.length) {
    state.chars = current.length;
    return true;
  }
  if (state.page < state.pages.length - 1) {
    state.page += 1;
    state.chars = 0;
    return true;
  }
  closeMessages(state);
  return true;
}

export function closeMessages(state) {
  state.open = false;
  state.pages = [];
  state.page = 0;
  state.chars = 0;
  state.blink = 0;
}

export function isTyping(state) {
  if (!state.open) return false;
  const current = state.pages[state.page] ?? "";
  return state.chars < current.length;
}

export function visibleText(state) {
  if (!state.open) return "";
  const current = state.pages[state.page] ?? "";
  return current.slice(0, Math.floor(state.chars));
}

export function hasNextPage(state) {
  return state.open && state.page < state.pages.length - 1;
}
