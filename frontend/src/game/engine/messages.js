// Caja de texto: paginado, typewriter y avance. No dibuja; el render solo lee.

export function wrapSegment(text, maxChars) {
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
      for (let i = 0; i < word.length; i += maxChars) lines.push(word.slice(i, i + maxChars));
      line = "";
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function paginateText(text, charsPerLine = 60, linesPerPage = 3) {
  const sources = Array.isArray(text) ? text : [text];
  const pages = [];
  for (const source of sources) {
    const lines = String(source ?? "")
      .split("\n")
      .flatMap((segment) => wrapSegment(segment, charsPerLine));
    for (let i = 0; i < lines.length; i += linesPerPage) {
      pages.push(lines.slice(i, i + linesPerPage).join("\n"));
    }
  }
  return pages.length ? pages : [""];
}

export function createMessages(speed = 48) {
  return { open: false, pages: [], page: 0, chars: 0, speed, blink: 0, speaker: "" };
}

export function openMessages(state, text, options = {}) {
  state.pages = paginateText(
    text,
    options.charsPerLine ?? 60,
    options.linesPerPage ?? 3,
  );
  state.page = 0;
  state.chars = 0;
  state.speed = options.speed ?? state.speed ?? 48;
  state.blink = 0;
  state.speaker = options.speaker ?? "";
  state.open = state.pages.length > 0;
}

export function updateMessages(state, dt) {
  if (!state.open) return;
  state.blink += dt;
  const current = state.pages[state.page] ?? "";
  if (state.chars < current.length) {
    state.chars = Math.min(current.length, state.chars + state.speed * dt);
  }
}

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
  state.speaker = "";
}

export function visibleText(state) {
  if (!state.open) return "";
  return (state.pages[state.page] ?? "").slice(0, Math.floor(state.chars));
}

export function isTyping(state) {
  if (!state.open) return false;
  return state.chars < (state.pages[state.page] ?? "").length;
}

export function hasNextPage(state) {
  return Boolean(state.open && state.page < state.pages.length - 1);
}
