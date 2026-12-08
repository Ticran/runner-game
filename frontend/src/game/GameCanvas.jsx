// Bucle principal del juego. React solo monta el canvas y recibe tres avisos
// (final, título y ajustes); todo el estado de la partida vive en `run` y en
// este closure, así que guardar y cargar no depende de re-renders de React.

import { useEffect, useRef, useState } from "react";
import { VIEW, WORLD_VIEW } from "./engine/config.js";
import { clamp, createPlayer, findInteractable, initialCamera, moveEntity, updateCamera } from "./engine/movement.js";
import { createMessages, openMessages, updateMessages, advanceMessages, closeMessages } from "./engine/messages.js";
import { createMenu, moveMenu, confirmInteraction, closeMenu, availableActions, startInteraction } from "./engine/interactions.js";
import { openDecision, confirmDecision } from "./engine/decisions.js";
import { createNpcRuntimes, updateNpcs } from "./engine/npcs.js";
import { applyEffects } from "./engine/effects.js";
import { ensureQuestState, updateQuests, currentObjective } from "./content/quests.js";
import { getItem, inventoryList, useItem } from "./content/items.js";
import { discoveryEntries } from "./content/discoveries.js";
import { getChapter } from "./content/story.js";
import { COMMAND_ORDER, LESSONS, MEMORIES, PRACTICE_MACHINE } from "./content/lessons.js";
import { getMachine } from "./content/terminals/index.js";
import { openSession, submitLine, completeInput, recallCommand, currentGoal, offerFor, startAttack, resolveAttack, canEase } from "./engine/session.js";
import { updateFight, pressLane } from "./engine/fight.js";
import { SONGS } from "./content/songs.js";
import * as audio from "./engine/audio.js";
import { SETTING_ROWS, stepSetting } from "./engine/settings.js";
import { listNames } from "./engine/shell.js";
import { saveGame, loadGame } from "./engine/save.js";
import { getScene } from "./scenes/index.js";
import { renderWorld, menuLayout, promptLayout } from "./render/world.js";
import { renderTerminal } from "./render/terminal.js";
import { isNight } from "./render/ambience.js";
import { ensureArt } from "./art/gameAtlas.js";
import TouchControls from "./TouchControls.jsx";
import "./content/decisions.js";

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const CONFIRM = new Set(["KeyE", "Enter", "Space"]);
const LANE_KEYS = { KeyJ: 0, KeyK: 1, KeyL: 2 };
const SCENE_SONGS = { barrio: "barrio", cafeteria: "barrio", depto: "vigilia" };
const PREVENT = new Set([...Object.keys(MOVE_KEYS), "KeyE", "Enter", "Space", "Tab", "Escape", "Backspace", "PageUp", "PageDown"]);
const MAX_INPUT = 80;
const commandList = (run) => COMMAND_ORDER.filter((id) => run.commands.has(id));

// La escena de un recuerdo usa el mismo cartel que el capítulo.
function memoryCard(id) {
  const memory = MEMORIES[id];
  return {
    kicker: "UN RECUERDO",
    title: memory.title,
    subtitle: memory.subtitle,
    lines: memory.lines,
    reward: `Recordaste: ${memory.commands.map((command) => LESSONS[command].name).join(" · ")}`,
    timer: 0,
  };
}

function buildState(run, settings, isTouch) {
  ensureQuestState(run);
  const scene = getScene(run.sceneId);
  const player = createPlayer({ ...scene.spawn, ...run.player });
  player.x = clamp(player.x, 0, scene.world.w - player.w);
  player.y = clamp(player.y, 0, scene.world.h - player.h);
  const camera = initialCamera(player, WORLD_VIEW, scene.world);
  const messages = createMessages(settings.textSpeed);
  const menu = createMenu();
  const npcs = createNpcRuntimes(scene, run);
  const pending = { messages: [], dialogue: null, decision: null, terminal: null, travel: null, ending: null, memory: null };
  const ctx = {
    run,
    scene,
    npcs,
    menu,
    messages,
    pending,
    settings,
  };
  const state = {
    run,
    settings,
    scene,
    player,
    camera,
    npcs,
    messages,
    menu,
    pending,
    gameCtx: ctx,
    terminal: null,
    ui: { overlay: null, index: 0, transition: null, toast: null },
    content: { commandList, inventoryList, getItem, useItem },
    prompt: null,
    objective: currentObjective(run),
    currentPortrait: null,
    time: 0,
    endingSent: false,
    darkCanvas: null,
    isTouch: Boolean(isTouch),
  };

  if (!run.flags[`entry:${scene.id}`]) {
    run.flags[`entry:${scene.id}`] = true;
    applyEffects(scene.entry.effects, ctx);
  }
  if (!run.flags.intro_seen) {
    const chapter = getChapter(run.chapter);
    state.ui.transition = { ...chapter, timer: 0 };
  }
  return state;
}

// Los teclados de celular cambian las comillas rectas por tipográficas.
function sanitizeCommand(value) {
  return String(value ?? "")
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\r\n\t]/g, "")
    .slice(0, MAX_INPUT);
}

function deriveUiMode(state, active) {
  if (!active) return "idle";
  if (state.ui.transition) return "transition";
  if (state.terminal) {
    const { fight } = state.terminal;
    if (!fight) return "terminal";
    if (fight.result === "defeat") return "retry";
    return fight.phase === "riff" ? "riff" : "dodge";
  }
  if (state.messages.open) return "dialogue";
  if (state.menu.open) return "menu";
  if (state.ui.overlay) return "overlay";
  return "explore";
}

// Botones táctiles: comandos conocidos, nombres de la carpeta y respuestas.
function terminalChips(state) {
  if (!state.terminal) return [];
  const { machine, session } = state.terminal;
  if (session.outcome || session.card) return [];
  if (session.attack) return session.attack.goal === machine.finalGoal ? ["dejar"] : [];
  if (session.practice) {
    if (session.practice.shell.confirm) return ["s", "n"];
    const { id, shell } = session.practice;
    return ["saltar", "pista", LESSONS[id].name, ...listNames(PRACTICE_MACHINE, shell, shell.cwd, id === "ls-a")];
  }
  if (session.shell.confirm) return ["s", "n"];
  const goal = currentGoal(machine, session);
  const names = listNames(machine, session.shell, session.shell.cwd, session.met.includes("oculto") || goal?.id === "borrador");
  return [...new Set([
    ...(offerFor(machine, session, state.gameCtx) ? ["si"] : []),
    ...(goal?.id === machine.finalGoal ? ["dejar"] : []),
    "pista",
    ...commandList(state.run).map((id) => LESSONS[id].name),
    "..",
    ...names,
  ])];
}

function openTerminal(state, id) {
  const machine = getMachine(id);
  if (!machine) return;
  closeMessages(state.messages);
  closeMenu(state.menu);
  state.prompt = null;
  state.terminal = { machine, session: openSession(machine, state.gameCtx), fight: null };
}

function beginFight(state) {
  const { machine, session } = state.terminal;
  session.buffer = "";
  state.terminal.fight = startAttack(machine, session, { level: state.settings.level, latency: state.settings.latency });
}

function sendLine(state) {
  const { machine, session, fight } = state.terminal;
  if (fight) {
    if (fight.result === "defeat") beginFight(state);
    return;
  }
  // Un ataque pendiente se enfrenta con Enter, cuando el jugador está listo.
  if (session.attack && session.buffer.trim().toLowerCase() !== "dejar") {
    beginFight(state);
    return;
  }
  if (submitLine(machine, session, state.gameCtx, session.buffer).close) state.terminal = null;
}

function lowerLevel(state) {
  if (!canEase(state.terminal.session, state.settings.level)) return;
  state.settings = { ...state.settings, level: "acustico" };
  state.gameCtx.settings = state.settings;
  state.handlers?.onSettingsChange(state.settings);
  beginFight(state);
}

function fightKey(event, state) {
  const { fight } = state.terminal;
  const { code } = event;
  if (event.key?.length === 1 || code === "Space") event.preventDefault();
  if (code === "Escape") {
    state.terminal = null;
  } else if (fight.result === "defeat") {
    if (code === "Enter" || code === "NumpadEnter") beginFight(state);
    else if (code === "KeyB") lowerLevel(state);
  } else if (code === "Space") {
    state.terminal.dash = true;
  } else if (code in LANE_KEYS && !event.repeat) {
    pressLane(fight, LANE_KEYS[code]);
  }
}

function handleTerminalKey(event, state) {
  const { machine, session } = state.terminal;
  if (event.ctrlKey || event.metaKey) {
    if (event.code === "KeyL") {
      event.preventDefault();
      session.log = [];
    }
    return;
  }
  const { code, key } = event;
  // Durante la pelea las teclas son del cuerpo y de la guitarra.
  if (state.terminal.fight) {
    fightKey(event, state);
    return;
  }
  if (code === "Escape") state.terminal = null;
  else if (code === "Enter" || code === "NumpadEnter") sendLine(state);
  else if (code === "Backspace") session.buffer = session.buffer.slice(0, -1);
  else if (code === "Tab") completeInput(machine, session);
  else if (code === "ArrowUp") recallCommand(session, 1);
  else if (code === "ArrowDown") recallCommand(session, -1);
  else if (code === "PageUp") session.scroll += 8;
  else if (code === "PageDown") session.scroll = Math.max(0, session.scroll - 8);
  else if (session.card) return; // con una tarjeta abierta solo se sigue con Enter
  else if (key?.length === 1) {
    event.preventDefault();
    session.buffer = sanitizeCommand(session.buffer + key);
  }
}

// Toques directos sobre el canvas: avanzar texto, tocar el cartel de acción o
// elegir una opción de menú. Los overlays grandes se navegan con la botonera.
function handleCanvasTap(point, state) {
  if (state.ui.transition) {
    state.ui.transition = null;
    state.run.flags.intro_seen = true;
    return;
  }
  if (state.messages.open) {
    advanceMessages(state.messages);
    return;
  }
  if (state.terminal) {
    if (state.terminal.session.card) sendLine(state);
    return;
  }
  if (state.menu.open) {
    const layout = menuLayout(state);
    const count = state.menu.options.length;
    const insideX = point.x >= layout.x - 8 && point.x <= layout.x + layout.width + 8;
    const insideY = point.y >= layout.listY - 6 && point.y <= layout.listY + count * layout.row + 6;
    if (!insideX || !insideY) return;
    const row = Math.floor((point.y - layout.listY) / layout.row);
    state.menu.index = Math.max(0, Math.min(count - 1, row));
    if (state.menu.kind === "decision") confirmDecision(state.gameCtx);
    else confirmInteraction(state.gameCtx);
    return;
  }
  if (state.ui.overlay) return;
  if (state.prompt) {
    const layout = promptLayout(state);
    if (
      point.x >= layout.x && point.x <= layout.x + layout.width &&
      point.y >= layout.y && point.y <= layout.y + layout.height
    ) {
      startInteraction(state.prompt.target, state.gameCtx);
    }
  }
}

function toast(state, text) {
  state.ui.toast = { text, timer: 2.6 };
}

function enterScene(state, destination) {
  const scene = getScene(destination.scene);
  const oldChapter = state.run.chapter;
  const chapter = destination.chapter ?? Math.max(state.run.chapter, scene.chapter);
  const x = clamp(destination.x ?? scene.spawn.x, 0, scene.world.w - 14);
  const y = clamp(destination.y ?? scene.spawn.y, 0, scene.world.h - 20);
  state.run.sceneId = scene.id;
  state.run.chapter = chapter;
  state.run.player = { x, y, facing: "down" };
  state.scene = scene;
  state.gameCtx.scene = scene;
  state.player = createPlayer({ x, y, facing: "down" });
  state.camera = initialCamera({ x, y }, WORLD_VIEW, scene.world);
  state.npcs = createNpcRuntimes(scene, state.run);
  state.gameCtx.npcs = state.npcs;
  state.menu = createMenu();
  state.gameCtx.menu = state.menu;
  state.messages = createMessages(state.settings.textSpeed);
  state.gameCtx.messages = state.messages;
  state.prompt = null;
  state.currentPortrait = null;
  state.objective = currentObjective(state.run);

  if (!state.run.flags[`entry:${scene.id}`]) {
    state.run.flags[`entry:${scene.id}`] = true;
    applyEffects(scene.entry.effects, state.gameCtx);
  }
  if (scene.visual.outdoor && isNight(state.run) && !state.run.flags.noche_vista) {
    state.run.flags.noche_vista = true;
    state.pending.messages.push("Cuando salís ya es de noche. Empieza a llover despacio y la Cota enciende sus faroles uno por uno.");
  }
  if (chapter !== oldChapter) {
    state.ui.transition = { ...getChapter(chapter), timer: 0 };
  }
}

function processPending(state, handlers) {
  const { pending, gameCtx } = state;
  if (state.messages.open) return;
  if (pending.dialogue) {
    const dialogue = pending.dialogue;
    pending.dialogue = null;
    state.currentPortrait = dialogue.portrait ?? null;
    openMessages(state.messages, dialogue.lines, { speaker: dialogue.speaker, speed: state.settings.textSpeed });
    return;
  }
  if (pending.messages.length) {
    const line = pending.messages.shift();
    state.currentPortrait = null;
    openMessages(state.messages, line, { speed: state.settings.textSpeed });
    return;
  }
  if (pending.memory) {
    state.ui.transition = memoryCard(pending.memory);
    pending.memory = null;
    return;
  }
  if (pending.decision) {
    const id = pending.decision;
    pending.decision = null;
    if (openDecision(id, gameCtx)) return;
  }
  if (pending.terminal) {
    const id = pending.terminal;
    pending.terminal = null;
    openTerminal(state, id);
    return;
  }
  if (pending.travel) {
    const destination = pending.travel;
    pending.travel = null;
    enterScene(state, destination);
    return;
  }
  if (pending.ending && !state.endingSent) {
    const id = pending.ending;
    pending.ending = null;
    state.endingSent = true;
    handlers.onEnding(id);
  }
}

function overlayEntries(state) {
  const overlay = state.ui.overlay;
  if (overlay === "pause") {
    return [
      { label: "Continuar", action: "close" },
      { label: "Cuaderno de comandos", action: "journal" },
      { label: "Inventario", action: "inventory" },
      { label: "Registro de descubrimientos", action: "discovery" },
      { label: "Guardado y carga", action: "system" },
      { label: "Configuración", action: "settings" },
      { label: "Controles", action: "help" },
      { label: "Volver al menú principal", action: "title" },
    ];
  }
  if (overlay === "system") {
    return [
      { label: "Guardar partida", action: "save" },
      { label: "Cargar partida", action: "load" },
      { label: "Cerrar", action: "close" },
    ];
  }
  return [];
}

function applyOverlayAction(state, action, handlers) {
  if (action === "close") {
    state.ui.overlay = null;
    state.ui.index = 0;
    return;
  }
  if (action === "title") {
    state.ui.overlay = null;
    handlers.onTitle();
    return;
  }
  if (action === "save") {
    const ok = saveGame(state.run);
    toast(state, ok ? "Partida guardada." : "No se pudo guardar en este navegador.");
    state.ui.overlay = null;
    return;
  }
  if (action === "load") {
    const loaded = loadGame();
    if (!loaded) {
      toast(state, "No hay una partida guardada.");
      return;
    }
    Object.assign(state.run, loaded);
    state.ui.overlay = null;
    state.ui.transition = null;
    state.endingSent = false;
    state.terminal = null;
    enterScene(state, { scene: state.run.sceneId, x: state.run.player.x, y: state.run.player.y });
    toast(state, "Partida cargada.");
    return;
  }
  state.ui.overlay = action;
  state.ui.index = 0;
}

function cycleSetting(state, delta) {
  const row = SETTING_ROWS[state.ui.index];
  if (!row) return;
  state.settings = stepSetting(state.settings, row, delta);
  state.gameCtx.settings = state.settings;
  state.messages.speed = state.settings.textSpeed;
  audio.setVolume(state.settings.volume);
  state.handlers?.onSettingsChange(state.settings);
}

function moveOverlayIndex(state, delta) {
  const { overlay } = state.ui;
  if (overlay === "pause" || overlay === "system") {
    const items = overlayEntries(state);
    state.ui.index = (state.ui.index + delta + items.length) % items.length;
    return;
  }
  if (overlay === "journal") {
    const count = Math.max(1, state.content.commandList(state.run).length);
    state.ui.index = (state.ui.index + delta + count) % count;
    return;
  }
  if (overlay === "inventory") {
    const items = state.content.inventoryList(state.run);
    state.ui.index = (state.ui.index + delta + items.length) % Math.max(1, items.length);
    return;
  }
  if (overlay === "discovery") {
    const entries = discoveryEntries(state.scene.secrets ?? [], state.run.discovered);
    state.ui.index = (state.ui.index + delta + entries.length) % Math.max(1, entries.length);
    return;
  }
  if (overlay === "settings") {
    state.ui.index = clamp(state.ui.index + delta, 0, SETTING_ROWS.length);
  }
}

function confirmOverlay(state, handlers) {
  const { overlay, index } = state.ui;
  if (overlay === "pause" || overlay === "system") {
    const items = overlayEntries(state);
    applyOverlayAction(state, items[index]?.action ?? "close", handlers);
    return;
  }
  if (overlay === "inventory") {
    const items = state.content.inventoryList(state.run);
    const item = items[index];
    if (!item) return;
    state.ui.overlay = null;
    state.content.useItem(state.run, item.id, state.gameCtx);
    return;
  }
  if (overlay === "settings") {
    if (index === SETTING_ROWS.length) applyOverlayAction(state, "close", handlers);
    else cycleSetting(state, 1);
  }
}

function handleKeyDown(event, state, keys, handlers) {
  if (PREVENT.has(event.code) && !event.ctrlKey && !event.metaKey) event.preventDefault();

  if (state.ui.transition) {
    if (CONFIRM.has(event.code)) {
      state.ui.transition = null;
      state.run.flags.intro_seen = true;
    }
    return;
  }

  if (state.terminal) {
    handleTerminalKey(event, state);
    return;
  }

  if (state.messages.open) {
    if (CONFIRM.has(event.code)) advanceMessages(state.messages);
    return;
  }
  if (state.menu.open) {
    if (MOVE_KEYS[event.code]) moveMenu(state.menu, MOVE_KEYS[event.code][1] || MOVE_KEYS[event.code][0]);
    if (CONFIRM.has(event.code)) {
      if (state.menu.kind === "decision") confirmDecision(state.gameCtx);
      else confirmInteraction(state.gameCtx);
    }
    if (event.code === "Escape") closeMenu(state.menu);
    return;
  }
  if (state.ui.overlay) {
    if (event.code === "Escape") {
      // En teclado, un submenú vuelve a la pausa; en táctil, ✕ cierra el
      // submenú y devuelve al juego (los controles táctiles no tienen pausa).
      if (["journal", "inventory", "discovery", "system", "settings", "help"].includes(state.ui.overlay)) {
        if (state.isTouch) applyOverlayAction(state, "close", handlers);
        else {
          state.ui.overlay = "pause";
          state.ui.index = 0;
        }
      } else {
        applyOverlayAction(state, "close", handlers);
      }
      return;
    }
    if (state.ui.overlay === "settings" && ["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      cycleSetting(state, event.code === "KeyA" || event.code === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (MOVE_KEYS[event.code]) moveOverlayIndex(state, MOVE_KEYS[event.code][1] || MOVE_KEYS[event.code][0]);
    if (CONFIRM.has(event.code)) confirmOverlay(state, handlers);
    return;
  }

  if (event.code === "Escape") {
    state.ui.overlay = "pause";
    state.ui.index = 0;
    return;
  }
  if (event.code === "KeyJ") { state.ui.overlay = "journal"; state.ui.index = 0; return; }
  if (event.code === "KeyI") { state.ui.overlay = "inventory"; state.ui.index = 0; return; }
  if (event.code === "KeyK") { state.ui.overlay = "discovery"; state.ui.index = 0; return; }
  if (event.code === "KeyP") { state.ui.overlay = "system"; state.ui.index = 0; return; }
  if (CONFIRM.has(event.code) && state.prompt) {
    startInteraction(state.prompt.target, state.gameCtx);
  }
}

function playFightEvents(fight) {
  for (const event of fight.events.splice(0)) {
    if (event.type === "note") audio.pluck(event.midi);
    else if (event.type === "riff") {
      const song = SONGS[fight.song];
      // La base vuelve al primer compás justo cuando llega la primera nota.
      audio.playSong(fight.song, { restart: true, delay: event.lead - 0.05 });
      audio.countIn(event.lead, song.bpm);
    } else audio.sound(event.type);
  }
}

function updateTerminalFight(state, dt, keys, touchKeys) {
  const { machine, session, fight } = state.terminal;
  const dash = Boolean(state.terminal.dash);
  state.terminal.dash = false;
  if (!fight || fight.result) return;
  const pressed = (...codes) => (codes.some((code) => keys.has(code) || touchKeys.has(code)) ? 1 : 0);
  updateFight(fight, dt, {
    dx: pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft"),
    dy: pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp"),
    dash,
  });
  playFightEvents(fight);
  if (!fight.result) return;
  resolveAttack(machine, session, state.gameCtx, fight);
  // La derrota se queda en pantalla para reintentar al instante.
  if (fight.result === "victory") state.terminal.fight = null;
}

function updateMusic(state) {
  const { fight, session } = state.terminal ?? {};
  if (fight && !fight.result) audio.playSong(fight.song);
  else if (session?.attack) audio.playSong("vigilia");
  else audio.playSong(SCENE_SONGS[state.scene.id] ?? "barrio");
}

function update(state, dt, keys, touchKeys, handlers) {
  state.time += dt;
  if (state.ui.toast) {
    state.ui.toast.timer -= dt;
    if (state.ui.toast.timer <= 0) state.ui.toast = null;
  }
  if (state.ui.transition) return;

  // La terminal pausa la exploración; las consecuencias corren al cerrarla.
  if (state.terminal) {
    updateTerminalFight(state, dt, keys, touchKeys);
    return;
  }

  const blocked = state.messages.open || state.menu.open || Boolean(state.ui.overlay);
  if (!blocked) {
    let dx = 0;
    let dy = 0;
    const moveCodes = touchKeys.size ? new Set([...keys, ...touchKeys]) : keys;
    for (const code of moveCodes) {
      const vector = MOVE_KEYS[code];
      if (!vector) continue;
      dx += vector[0];
      dy += vector[1];
    }
    const length = Math.hypot(dx, dy);
    if (length > 0) {
      dx /= length;
      dy /= length;
      const speed = 132;
      moveEntity(state.player, dx * speed * dt, dy * speed * dt, state.scene.solids, state.scene.world);
      state.player.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
      state.player.moving = true;
      state.player.step += dt * 6;
    } else {
      state.player.moving = false;
    }
    updateCamera(state.camera, state.player, WORLD_VIEW, state.scene.world, dt);
    updateNpcs(state.npcs, dt, state.gameCtx);
    // Lo que ya no ofrece nada (un hallazgo juntado) no tapa lo de al lado.
    const nearby = [...state.scene.interactables, ...state.npcs].filter((item) => availableActions(item, state.gameCtx).length);
    const target = findInteractable(state.player, nearby, 40);
    state.prompt = target ? { target, actions: availableActions(target, state.gameCtx), index: 0 } : null;
  } else {
    state.player.moving = false;
    state.prompt = null;
  }

  updateMessages(state.messages, dt);
  state.run.player = { x: state.player.x, y: state.player.y, facing: state.player.facing };
  updateQuests(state.gameCtx);
  processPending(state, handlers);
  state.objective = currentObjective(state.run);
}

export default function GameCanvas({ run, settings, active, isTouch, onSettingsChange, onEnding, onTitle }) {
  const canvasRef = useRef(null);
  const handlersRef = useRef({ onSettingsChange, onEnding, onTitle });
  const activeRef = useRef(active);
  const [initialState] = useState(() => buildState(run, settings, isTouch));
  const stateRef = useRef(initialState);
  const [ui, setUi] = useState({ mode: "idle", command: "", commands: [], overlay: "", prompt: "" });
  const touchRef = useRef({
    setDirection() {},
    releaseAll() {},
    press() {},
    setCommand() {},
    submit() {},
    scroll() {},
    getCommand() { return ""; },
  });

  useEffect(() => {
    handlersRef.current = { onSettingsChange, onEnding, onTitle };
  }, [onSettingsChange, onEnding, onTitle]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    stateRef.current.isTouch = Boolean(isTouch);
  }, [isTouch]);

  useEffect(() => {
    const state = stateRef.current;
    ensureArt();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const keys = new Set();
    const touchKeys = new Set();
    const handlers = {
      onSettingsChange: (next) => handlersRef.current.onSettingsChange(next),
      onEnding: (id) => handlersRef.current.onEnding(id),
      onTitle: () => handlersRef.current.onTitle(),
    };
    state.handlers = handlers;
    canvas.readFight = () => state.terminal?.fight ?? null;
    audio.setVolume(state.settings.volume);

    const published = { mode: "", command: "", commandsKey: "", overlay: "", prompt: "" };

    const publishCommand = (value) => {
      if (value === published.command) return;
      published.command = value;
      setUi((prev) => ({ ...prev, command: value }));
    };

    const publishState = (next) => {
      const commandsKey = next.commands.join("|");
      const changed =
        next.mode !== published.mode ||
        next.command !== published.command ||
        next.prompt !== published.prompt ||
        next.overlay !== published.overlay ||
        commandsKey !== published.commandsKey;
      if (!changed) return;
      published.mode = next.mode;
      published.command = next.command;
      published.commandsKey = commandsKey;
      published.overlay = next.overlay;
      published.prompt = next.prompt;
      setUi({
        mode: next.mode,
        command: next.command,
        commands: next.commands,
        overlay: next.overlay,
        prompt: next.prompt,
      });
    };

    const api = touchRef.current;
    Object.assign(api, {
      setDirection(dx, dy) {
        const threshold = 0.24;
        const map = [
          ["KeyW", dy < -threshold],
          ["KeyS", dy > threshold],
          ["KeyA", dx < -threshold],
          ["KeyD", dx > threshold],
        ];
        for (const [code, on] of map) {
          if (on) touchKeys.add(code);
          else touchKeys.delete(code);
        }
      },
      releaseAll() {
        touchKeys.clear();
      },
      press(code) {
        if (!activeRef.current) return;
        audio.unlock();
        handleKeyDown({ code, key: code, preventDefault() {} }, state, keys, handlers);
      },
      setCommand(value) {
        if (!state.terminal) return;
        const next = sanitizeCommand(value);
        state.terminal.session.buffer = next;
        publishCommand(next);
      },
      submit() {
        if (!state.terminal) return;
        sendLine(state);
        publishCommand("");
      },
      scroll(delta) {
        const session = state.terminal?.session;
        if (session) session.scroll = Math.max(0, session.scroll + delta);
      },
      getCommand() {
        return state.terminal?.session.buffer ?? "";
      },
    });

    const onKeyDown = (event) => {
      if (!activeRef.current) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      audio.unlock();
      handleKeyDown(event, state, keys, handlers);
      if (MOVE_KEYS[event.code]) keys.add(event.code);
    };
    const onKeyUp = (event) => keys.delete(event.code);
    const onBlur = () => {
      keys.clear();
      touchKeys.clear();
    };

    const onPointerDown = (event) => {
      audio.unlock();
      if (!activeRef.current || !event.isPrimary) return;
      // Los toques sobre el canvas son un atajo táctil; el mouse conserva el
      // comportamiento de escritorio basado en teclado.
      if (event.pointerType === "mouse") return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const point = {
        x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
        y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
      };
      handleCanvasTap(point, state);
    };

    const onWheel = (event) => {
      const session = state.terminal?.session;
      if (!session) return;
      event.preventDefault();
      session.scroll = Math.max(0, session.scroll + (event.deltaY < 0 ? 3 : -3));
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (activeRef.current) {
        update(state, dt, keys, touchKeys, handlers);
        updateMusic(state);
      }
      const mode = deriveUiMode(state, activeRef.current);
      if (mode !== "explore" && mode !== "dodge") touchKeys.clear();
      const canLower = mode === "retry" && canEase(state.terminal.session, state.settings.level);
      publishState({
        mode,
        command: state.terminal?.session.buffer ?? "",
        commands: canLower ? ["bajar"] : terminalChips(state),
        overlay: state.ui.overlay ?? "",
        prompt: state.prompt?.actions?.[state.prompt.index]?.label ?? "",
      });
      if (state.terminal) renderTerminal(ctx, state);
      else renderWorld(ctx, state);
      canvas.dataset.scene = state.scene.id;
      canvas.dataset.ui = mode;
      canvas.dataset.chapter = String(state.run.chapter);
      canvas.dataset.playerX = String(Math.round(state.player.x));
      canvas.dataset.playerY = String(Math.round(state.player.y));
      canvas.dataset.cameraX = String(Math.round(state.camera.x));
      canvas.dataset.cameraY = String(Math.round(state.camera.y));
      canvas.dataset.mode = state.terminal ? "terminal" : state.ui.overlay ? "menu" : "explore";
      canvas.dataset.goal = state.terminal ? (currentGoal(state.terminal.machine, state.terminal.session)?.id ?? "") : "";
      canvas.dataset.dependency = String(state.run.dependency);
      canvas.dataset.attack = state.terminal?.session.attack ? "pendiente" : "";
      const card = state.terminal?.session.card;
      canvas.dataset.card = card ? `${card.type}:${card.id}` : "";
      canvas.dataset.queue = String(state.terminal?.session.queue.length ?? 0);
      canvas.dataset.practice = state.terminal?.session.practice?.id ?? "";
      const fight = state.terminal?.fight;
      canvas.dataset.phase = fight ? (fight.result ?? fight.phase) : "";
      canvas.dataset.integrity = fight ? String(fight.integrity) : "";
      canvas.dataset.nora = fight ? String(fight.nora) : "";
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      touchKeys.clear();
      Object.assign(api, {
        setDirection() {},
        releaseAll() {},
        press() {},
        setCommand() {},
        submit() {},
        scroll() {},
        getCommand() { return ""; },
      });
    };
  }, [stateRef]);

  return (
    <>
      <canvas ref={canvasRef} className="game-canvas" width={VIEW.w} height={VIEW.h} data-game-canvas="true" />
      {isTouch && <TouchControls active={active} ui={ui} touchRef={touchRef} />}
    </>
  );
}
