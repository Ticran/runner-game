// Una investigación en la terminal: qué falta, qué ofrece NORA y cuánto se
// delegó. No hay derrota: los objetivos se cumplen por cualquier camino válido
// y el estado queda en la partida, así que se puede salir y volver.

import { createShellState, execute, complete } from "./shell.js";
import { applyEffects } from "./effects.js";
import { createFight } from "./fight.js";
import { LESSONS, LOCKED, PRACTICE_MACHINE } from "../content/lessons.js";

export const MAX_DEPENDENCY = 5;
const MAX_LOG = 200;

function write(session, text, tone = "out") {
  session.log.push({ text, tone });
  if (session.log.length > MAX_LOG) session.log.splice(0, session.log.length - MAX_LOG);
}

export function openSession(machine, ctx) {
  const { run } = ctx;
  if (!run.terminals[machine.id]) {
    const session = {
      shell: createShellState(machine),
      met: [],
      log: [],
      buffer: "",
      recall: 0,
      scroll: 0,
      nora: machine.hello,
      outcome: null,
      attack: null,
      losses: {},
    };
    for (const line of machine.intro) write(session, line, "note");
    run.terminals[machine.id] = session;
  }
  const session = run.terminals[machine.id];
  session.buffer = "";
  session.scroll = 0;
  // Partidas guardadas antes de que volvieran las peleas.
  session.attack ??= null;
  session.losses ??= {};
  session.queue ??= [];
  session.card ??= null;
  session.practice ??= null;
  session.taught ??= [];
  session.hints ??= {};
  session.folders ??= [];
  const quiet = !session.attack;
  takeMemory(session, ctx);
  prepare(machine, session, ctx);
  // Al sentarse no hay nada que tapar: la primera tarjeta se muestra sola.
  if (quiet && !session.card && session.queue.length) session.card = session.queue.shift();
  return session;
}

export function currentGoal(machine, session) {
  return machine.goals.find((goal) => !session.met.includes(goal.id)) ?? null;
}

export function isLocked(goal, ctx) {
  if (!goal) return false;
  return Boolean(goal.requires && !ctx.run.discovered.has(goal.requires)) || !ctx.run.commands.has(goal.teaches);
}

const lockedText = (machine, goal, ctx) =>
  (goal.requires && !ctx.run.discovered.has(goal.requires) ? machine.lockedObjective : goal.locked)
  ?? `Todavía no recordás cómo seguir. ${LOCKED[goal.teaches]}`;

function takeMemory(session, ctx) {
  const id = ctx.pending?.memory;
  if (!id) return;
  session.queue.push({ type: "memory", id });
  ctx.pending.memory = null;
}

// Anuncia el objetivo cuando cambia y deja en espera la lección que haga falta.
function prepare(machine, session, ctx) {
  session.queue = session.queue.filter((card) => card.type !== "lesson" || card.id === currentGoal(machine, session)?.teaches);
  const goal = currentGoal(machine, session);
  if (!goal || session.outcome) return;
  const locked = isLocked(goal, ctx);
  const key = `${goal.id}:${locked}`;
  if (session.announced !== key) {
    session.announced = key;
    write(session, `NUEVO OBJETIVO: ${locked ? lockedText(machine, goal, ctx) : goal.objective}`, "goal");
  }
  if (!locked && !session.taught.includes(goal.teaches)) {
    session.taught.push(goal.teaches);
    session.queue.push({ type: "lesson", id: goal.teaches });
  }
}

export function objectiveText(machine, session, ctx) {
  const goal = currentGoal(machine, session);
  if (session.outcome || !goal) return "La decisión está tomada. Apretá Enter.";
  return isLocked(goal, ctx) ? lockedText(machine, goal, ctx) : goal.objective;
}

export function offerFor(machine, session, ctx) {
  const goal = currentGoal(machine, session);
  if (session.outcome || session.attack || !goal?.solve || isLocked(goal, ctx)) return null;
  return goal;
}

function matches(done, event) {
  if (done.type !== event.type) return false;
  if (done.command && done.command !== event.command) return false;
  if (done.path && done.path !== event.path) return false;
  if (done.all && !event.all) return false;
  return !done.text || event.line.includes(done.text);
}

function finish(session, ctx, outcome) {
  session.queue = [];
  session.card = null;
  session.outcome = outcome;
  ctx.run.flags.nora_destino = outcome;
  ctx.run.flags.ending = outcome;
  ctx.pending.ending = outcome;
  session.nora = outcome === "cortar" ? "…" : "Gracias. Mañana a las 19 te escribo.";
  write(session, outcome === "cortar" ? "El permiso ya no existe. NORA deja de contestar por Mora." : "NORA sigue activa. Nada cambia.", "note");
  write(session, "(Enter para continuar)", "note");
}

function queueAttack(session, goal, waves) {
  if (!session.attack) session.attack = { goal, waves: [] };
  session.attack.waves.push(...waves);
}

const EASE_AFTER = 3;

export function startAttack(machine, session, { level, latency, seed } = {}) {
  const { goal, waves } = session.attack;
  return createFight({
    waves: waves.map((id) => ({ id, ...machine.attacks[id] })),
    song: goal === machine.finalGoal ? "final" : "pelea",
    level,
    latency,
    seed,
  });
}

// Después de varias derrotas se ofrece bajar el nivel; decide el jugador.
export function canEase(session, level) {
  return Boolean(session.attack) && (session.losses[session.attack.goal] ?? 0) >= EASE_AFTER && level !== "acustico";
}

export function resolveAttack(machine, session, ctx, fight) {
  const { goal } = session.attack;
  if (fight.result !== "victory") {
    // El ataque queda pendiente: se reintenta al instante o más tarde.
    session.losses[goal] = (session.losses[goal] ?? 0) + 1;
    write(session, "NORA te desconectó. Lo que averiguaste sigue siendo tuyo.", "error");
    return;
  }
  session.attack = null;
  if (goal === machine.finalGoal) {
    session.met.push(goal);
    finish(session, ctx, "cortar");
  } else {
    write(session, "La hiciste callar.", "goal");
  }
}

// En medio de la pelea final todavía se puede soltar la guitarra.
function surrender(machine, session, ctx) {
  const permits = machine.removable ?? [];
  session.shell.removed = session.shell.removed.filter((path) => !permits.includes(path));
  session.attack = null;
  finish(session, ctx, "dejar");
}

function advance(machine, session, ctx, events, delegated) {
  for (const goal of machine.goals) {
    if (session.met.includes(goal.id)) continue;
    if (![goal.done].flat().some((done) => events.some((event) => matches(done, event)))) continue;
    if (goal.id === machine.finalGoal) {
      // Borrar el permiso no alcanza: NORA lo va a defender.
      session.nora = "No, Lee. Eso no.";
      queueAttack(session, goal.id, machine.finalAttack);
      continue;
    }
    session.met.push(goal.id);
    // El camino fácil no duele: si NORA lo hizo por vos, no ataca.
    if (goal.attack && !delegated) queueAttack(session, goal.id, goal.attack);
    applyEffects(goal.reward ?? [], ctx);
    takeMemory(session, ctx);
    session.nora = goal.nora;
    write(session, "✓ Objetivo cumplido", "goal");
    // Lo importante no puede perderse entre las líneas que pasan.
    if (goal.highlight) write(session, goal.highlight, "error");
  }
  const pending = machine.goals.filter((goal) => goal.id !== machine.finalGoal && !session.met.includes(goal.id));
  if (!pending.length) {
    ctx.run.flags.investigacion_completa = true;
    if (!session.outcome && currentGoal(machine, session)?.id === machine.finalGoal) {
      session.nora = machine.goals.at(-1).nora;
    }
  }
}

function runLine(machine, session, ctx, line, delegated = false) {
  const known = (command) => delegated || ctx.run.commands.has(command);
  const result = execute(machine, session.shell, line, {
    known,
    locked: (command) => (known(command)
      ? null
      : `Todavía no recordás cómo usar ${LESSONS[command]?.name ?? command}. ${LOCKED[command]}`),
    blockRemove: () => (ctx.run.flags.investigacion_completa
      ? null
      : "rm: todavía no. Antes de decidir, terminá de averiguar qué pasó."),
  });
  if (result.clear) session.log = [];
  for (const entry of result.lines) write(session, entry.text, entry.tone);
  for (const event of result.events) {
    const folder = event.type === "cd" || event.type === "list" ? event.path : null;
    if (folder && !session.folders.includes(folder)) session.folders.push(folder);
  }
  advance(machine, session, ctx, result.events, delegated);
  return result;
}

const prompt = (machine, session) => `${machine.title}:${session.shell.cwd.replace(machine.home, "~")}$`;

function startPractice(session, id) {
  session.practice = { id, shell: createShellState(PRACTICE_MACHINE), fails: 0 };
  write(session, `— PRÁCTICA (nada de esto es real): ${LESSONS[id].practice.task}`, "goal");
  write(session, "Escribí «saltar» si ya lo sabés.", "note");
}

function practiceLine(session, raw) {
  const { id, shell } = session.practice;
  const { practice } = LESSONS[id];
  const end = (text) => {
    session.practice = null;
    write(session, text, "goal");
  };
  if (raw === "saltar") return end("Práctica salteada.");
  if (raw === "pista") return write(session, `Probá: ${practice.solution}`, "note");
  const confirming = Boolean(shell.confirm);
  write(session, confirming ? `? ${raw}` : `práctica$ ${raw}`, "input");
  const result = execute(PRACTICE_MACHINE, shell, raw);
  for (const entry of result.lines) write(session, entry.text, entry.tone);
  const used = confirming || raw.split(" ")[0] === practice.command;
  if (used && result.events.some((event) => matches(practice.done, event))) {
    return end("¡Eso es! Ahora en la computadora de Mora.");
  }
  if (!raw || shell.confirm) return;
  session.practice.fails += 1;
  if (session.practice.fails >= 2) write(session, `Probá exactamente: ${practice.solution}`, "note");
}

function giveHint(machine, session, ctx) {
  const goal = currentGoal(machine, session);
  if (isLocked(goal, ctx)) return write(session, lockedText(machine, goal, ctx), "note");
  const level = Math.min(goal.hints.length, (session.hints[goal.id] ?? 0) + 1);
  session.hints[goal.id] = level;
  write(session, `PISTA ${level}/${goal.hints.length}: ${goal.hints[level - 1]}`, "goal");
}

export function submitLine(machine, session, ctx, input) {
  if (session.outcome) return { close: true };
  const raw = String(input ?? "").trim();
  if (session.attack) {
    if (session.attack.goal === machine.finalGoal && raw.toLowerCase() === "dejar") surrender(machine, session, ctx);
    return { close: false };
  }
  session.buffer = "";
  session.recall = 0;
  session.scroll = 0;

  if (session.card) {
    const { type, id } = session.card;
    session.card = null;
    if (type === "lesson" && LESSONS[id].practice) startPractice(session, id);
    // Quien escribe en vez de apretar Enter no pierde lo escrito.
    if (!raw) return { close: false };
  }
  if (!raw && session.queue.length) {
    session.card = session.queue.shift();
    return { close: false };
  }
  // Pedirle a NORA (o dejarla) corta la práctica: también es una elección.
  if (session.practice && !session.practice.shell.confirm && /^(si|sí|dejar)$/i.test(raw)) session.practice = null;
  if (session.practice) {
    if (raw === "exit" || raw === "salir") return { close: true };
    practiceLine(session, raw);
    return { close: false };
  }
  if (!raw) return { close: false };

  const close = command(machine, session, ctx, raw);
  prepare(machine, session, ctx);
  return { close };
}

function command(machine, session, ctx, raw) {
  const confirming = Boolean(session.shell.confirm);
  write(session, confirming ? `? ${raw}` : `${prompt(machine, session)} ${raw}`, "input");
  const word = raw.toLowerCase();
  const goal = currentGoal(machine, session);

  if (!confirming && word === "pista") {
    giveHint(machine, session, ctx);
    return false;
  }

  if (!confirming && (word === "si" || word === "sí")) {
    const offer = offerFor(machine, session, ctx);
    if (!offer) {
      write(session, "NORA no tiene nada que hacer por vos ahora.", "note");
      return false;
    }
    ctx.run.dependency = Math.min(MAX_DEPENDENCY, ctx.run.dependency + 1);
    for (const line of offer.solve) {
      write(session, `nora$ ${line}`, "nora");
      runLine(machine, session, ctx, line, true);
    }
    if (ctx.run.dependency >= 3 && currentGoal(machine, session)?.id !== machine.finalGoal) {
      session.nora = "Ya casi no tenés que escribir nada. Qué bien nos llevamos.";
    }
    return false;
  }

  if (!confirming && word === "dejar" && goal?.id === machine.finalGoal && !isLocked(goal, ctx)) {
    finish(session, ctx, "dejar");
    return false;
  }

  return runLine(machine, session, ctx, raw).exit;
}

export function completeInput(machine, session) {
  const target = session.practice ? [PRACTICE_MACHINE, session.practice.shell] : [machine, session.shell];
  const { value, options } = complete(...target, session.buffer);
  session.buffer = value;
  if (options.length) write(session, options.join("  "), "note");
}

// Flechas arriba/abajo: repetir comandos anteriores, como en una terminal real.
export function recallCommand(session, delta) {
  const history = session.shell.history.filter((line) => !line.startsWith("#"));
  session.recall = Math.max(0, Math.min(history.length, session.recall + delta));
  session.buffer = session.recall ? history[history.length - session.recall] : "";
}
