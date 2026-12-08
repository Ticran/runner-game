// Terminal simulada. Interpreta unos pocos comandos reales sobre un sistema de
// archivos declarado en datos: nunca toca la máquina, la red ni `eval`.
// No conoce la historia: devuelve texto para mostrar y eventos para quien llama.

import { COMMAND_DOCS } from "../content/commandDocs.js";

const MAX_HISTORY = 60;
const EXTRA = ["ayuda", "help", "clear", "exit", "salir"];

export function createShellState(machine) {
  return { cwd: machine.home, history: [...(machine.history ?? [])], removed: [], confirm: null };
}

function tokenize(input) {
  const tokens = [];
  const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match;
  while ((match = pattern.exec(input))) tokens.push(match[1] ?? match[2] ?? match[3]);
  return tokens;
}

function resolvePath(machine, cwd, path) {
  if (!path || path === "~") return machine.home;
  const full = path.startsWith("~/") ? `${machine.home}/${path.slice(2)}` : path;
  const parts = full.startsWith("/") ? [] : cwd.split("/").filter(Boolean);
  for (const part of full.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

function nodeAt(machine, state, path) {
  if (state.removed.includes(path)) return undefined;
  let node = machine.files;
  for (const part of path.split("/").filter(Boolean)) {
    if (typeof node !== "object" || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return node;
}

const isDir = (node) => typeof node === "object" && node !== null;

export function listNames(machine, state, path = state.cwd, all = false) {
  const node = nodeAt(machine, state, path);
  if (!isDir(node)) return [];
  const base = path === "/" ? "" : path;
  return Object.keys(node)
    .filter((name) => (all || !name.startsWith(".")) && !state.removed.includes(`${base}/${name}`))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => (isDir(node[name]) ? `${name}/` : name));
}

function helpLines(command, known) {
  const doc = COMMAND_DOCS[command];
  if (doc) return [`${command}: ${doc.summary}`, `Uso: ${doc.syntax}`, `Ejemplo: ${doc.example}`];
  return [
    ...Object.entries(COMMAND_DOCS)
      .filter(([name]) => !known || name === "man" || known(name))
      .map(([name, entry]) => `${name.padEnd(8)} ${entry.summary}`),
    "pista    Una ayuda, de a poco.",
    "exit     Cierra la terminal (también ESC).",
  ];
}

const COMMANDS = {
  pwd: (_, { state, out }) => out(state.cwd),

  ls: (args, { machine, state, out, fail, events }) => {
    const all = args.some((arg) => /^-\w*a/.test(arg));
    const target = args.find((arg) => !arg.startsWith("-"));
    const path = target ? resolvePath(machine, state.cwd, target) : state.cwd;
    const node = nodeAt(machine, state, path);
    if (node === undefined) return fail(`ls: ${target} no existe.`);
    if (!isDir(node)) return out(target);
    const names = listNames(machine, state, path, all);
    out(names.length ? names.join("  ") : "(carpeta vacía)");
    events.push({ type: "list", path, all });
  },

  cd: (args, { machine, state, fail, events }) => {
    const path = resolvePath(machine, state.cwd, args[0]);
    const node = nodeAt(machine, state, path);
    if (node === undefined) return fail(`cd: ${args[0]} no existe. Mirá qué hay con "ls".`);
    if (!isDir(node)) return fail(`cd: ${args[0]} es un archivo, no una carpeta. Para leerlo: cat ${args[0]}`);
    state.cwd = path;
    events.push({ type: "cd", path });
  },

  cat: (args, { machine, state, out, fail, see }) => {
    if (!args.length) return fail("cat: falta el archivo. Uso: cat <archivo>");
    for (const name of args) {
      const path = resolvePath(machine, state.cwd, name);
      const node = nodeAt(machine, state, path);
      if (node === undefined) fail(`cat: ${name} no existe. Mirá qué hay con "ls".`);
      else if (isDir(node)) fail(`cat: ${name} es una carpeta. Probá "cd ${name}" y después "ls".`);
      else {
        const lines = node.split("\n");
        lines.forEach((line) => out(line));
        see(path, lines);
      }
    }
  },

  grep: (args, { machine, state, out, fail, note, see }) => {
    const flags = args.filter((arg) => arg.startsWith("-"));
    const rest = args.filter((arg) => !arg.startsWith("-"));
    if (rest.length < 2) return fail("grep: uso: grep \"frase\" <archivo>");
    const [pattern, ...files] = rest;
    const insensitive = flags.some((flag) => flag.includes("i"));
    const clean = (text) => (insensitive ? text.toLowerCase() : text);
    for (const name of files) {
      const path = resolvePath(machine, state.cwd, name);
      const node = nodeAt(machine, state, path);
      if (node === undefined) {
        fail(`grep: ${name} no existe.${rest.length > 2 ? " Si buscás varias palabras, ponelas entre comillas." : ""}`);
      } else if (isDir(node)) {
        fail(`grep: ${name} es una carpeta. Elegí un archivo de adentro.`);
      } else {
        const found = node.split("\n").filter((line) => clean(line).includes(clean(pattern)));
        if (!found.length) note(`(sin coincidencias en ${name})${insensitive ? "" : " Con -i ignorás mayúsculas."}`);
        found.forEach((line) => out(line));
        see(path, found);
      }
    }
  },

  history: (_, { state, out, events }) => {
    state.history.forEach((line, index) => out(`${String(index + 1).padStart(3)}  ${line}`));
    events.push({ type: "history" });
  },

  rm: (args, { machine, state, note, fail, options }) => {
    const name = args.find((arg) => !arg.startsWith("-"));
    if (!name) return fail("rm: falta el archivo. Uso: rm <archivo>");
    const path = resolvePath(machine, state.cwd, name);
    const node = nodeAt(machine, state, path);
    if (node === undefined) return fail(`rm: ${name} no existe.`);
    if (!(machine.removable ?? []).includes(path)) return fail(`rm: permiso denegado: ${name}`);
    const blocked = options.blockRemove?.(path);
    if (blocked) return fail(blocked);
    state.confirm = path;
    note(`rm: ¿borrar "${name}"? No se puede deshacer. (s/n)`);
  },

  man: (args, { out, fail }) => {
    if (!args.length) return fail("man: ¿de qué comando? Ejemplo: man ls");
    if (!Object.hasOwn(COMMAND_DOCS, args[0])) return fail(`man: no hay manual para ${args[0]}.`);
    helpLines(args[0]).forEach((line) => out(line));
  },
};

export function execute(machine, state, input, options = {}) {
  const result = { lines: [], events: [], clear: false, exit: false };
  const push = (text, tone) => result.lines.push({ text, tone });
  const out = (text) => push(text, "out");
  const note = (text) => push(text, "note");
  const fail = (text) => push(text, "error");
  const see = (path, lines) => {
    // Un archivo largo pasa de largo: solo cuenta lo que queda a la vista.
    for (const line of lines.slice(-(machine.visibleLines ?? 18))) result.events.push({ type: "see", path, line });
  };

  const raw = String(input ?? "").trim();
  if (state.confirm) {
    const path = state.confirm;
    state.confirm = null;
    if (/^(s|si|sí|y)$/i.test(raw)) {
      state.removed.push(path);
      note("Borrado.");
      result.events.push({ type: "remove", path });
    } else {
      note("No se borró nada.");
    }
    return result;
  }
  if (!raw) return result;

  state.history.push(raw);
  if (state.history.length > MAX_HISTORY) state.history.shift();

  const [name, ...args] = tokenize(raw);
  if (name === "clear") result.clear = true;
  else if (name === "exit" || name === "salir") result.exit = true;
  else if (name === "ayuda" || name === "help") helpLines(undefined, options.known).forEach(out);
  else if (Object.hasOwn(COMMANDS, name)) {
    const id = name === "ls" && args.some((arg) => /^-\w*a/.test(arg)) ? "ls-a" : name;
    const locked = id === "man" ? null : options.locked?.(id);
    if (locked) {
      fail(locked);
      return result;
    }
    COMMANDS[name](args, { machine, state, out, note, fail, see, events: result.events, options });
    if (!result.lines.some((line) => line.tone === "error")) result.events.push({ type: "run", command: name });
  } else if (Object.hasOwn(COMMANDS, name?.toLowerCase())) {
    fail(`${name}: no encontrado. La terminal distingue mayúsculas: usá minúsculas.`);
  } else {
    fail(`${name}: comando no encontrado. Escribí "ayuda".`);
  }
  return result;
}

export function complete(machine, state, input) {
  const value = String(input ?? "");
  const start = value.lastIndexOf(" ") + 1;
  const head = value.slice(0, start);
  const word = value.slice(start);
  let options;
  let prefix = "";
  if (!head.trim()) {
    options = [...Object.keys(COMMAND_DOCS), ...EXTRA];
  } else {
    const slash = word.lastIndexOf("/") + 1;
    prefix = word.slice(0, slash);
    const folder = prefix ? resolvePath(machine, state.cwd, prefix) : state.cwd;
    options = listNames(machine, state, folder, word.slice(slash).startsWith("."));
  }
  const partial = word.slice(prefix.length);
  const matches = options.filter((option) => option.startsWith(partial));
  if (!matches.length) return { value, options: [] };
  let common = matches[0];
  for (const match of matches) {
    while (!match.startsWith(common)) common = common.slice(0, -1);
  }
  const done = matches.length === 1 && !common.endsWith("/") ? " " : "";
  return { value: `${head}${prefix}${common}${done}`, options: matches.length > 1 ? matches : [] };
}
