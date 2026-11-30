// Bucle principal del juego. React solo monta el canvas y recibe tres avisos
// (final, título y ajustes); todo el estado de la partida vive en `run` y en
// este closure, así que guardar y cargar no depende de re-renders de React.

import { useEffect, useRef, useState } from "react";
import { VIEW } from "./engine/config.js";
import { clamp, createPlayer, findInteractable, moveEntity, updateCamera } from "./engine/movement.js";
import { createMessages, openMessages, updateMessages, advanceMessages, closeMessages } from "./engine/messages.js";
import { createMenu, moveMenu, confirmInteraction, closeMenu, availableActions, startInteraction } from "./engine/interactions.js";
import { openDecision, confirmDecision } from "./engine/decisions.js";
import { createNpcRuntimes, updateNpcs } from "./engine/npcs.js";
import { applyEffects } from "./engine/effects.js";
import { ensureQuestState, updateQuests, currentObjective, questLog, questRewards } from "./content/quests.js";
import { getItem, inventoryList, useItem } from "./content/items.js";
import { getChapter, resolveEnding } from "./content/story.js";
import { getEncounter } from "./content/encounters.js";
import { createCombatRuntime, updateCombat, submitCommand, appendTerminalKey } from "./engine/combat.js";
import { saveGame, loadGame } from "./engine/save.js";
import { getScene } from "./scenes/index.js";
import { renderWorld } from "./render/world.js";
import { renderCombat } from "./render/combat.js";
import { ensureArt } from "./art/gameAtlas.js";
import "./content/decisions.js";

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};
const CONFIRM = new Set(["KeyE", "Enter", "Space"]);
const PREVENT = new Set([...Object.keys(MOVE_KEYS), "KeyE", "Enter", "Space", "Tab", "Escape", "Backspace"]);

function buildState(run, settings) {
  ensureQuestState(run);
  const scene = getScene(run.sceneId);
  const player = createPlayer({ ...scene.spawn, ...run.player });
  player.x = clamp(player.x, 0, scene.world.w - player.w);
  player.y = clamp(player.y, 0, scene.world.h - player.h);
  const camera = {
    x: clamp(player.x - VIEW.w / 2, 0, Math.max(0, scene.world.w - VIEW.w)),
    y: clamp(player.y - VIEW.h / 2, 0, Math.max(0, scene.world.h - VIEW.h)),
  };
  const messages = createMessages(settings.textSpeed);
  const menu = createMenu();
  const npcs = createNpcRuntimes(scene, run);
  const pending = { messages: [], dialogue: null, decision: null, combat: null, travel: null, ending: null };
  const ctx = {
    run,
    scene,
    npcs,
    menu,
    messages,
    pending,
    combat: null,
    encounter: null,
    settings,
    questRewards: questRewards(),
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
    combat: null,
    ui: { overlay: null, index: 0, transition: null, toast: null },
    content: { questLog, inventoryList, getItem, useItem },
    prompt: null,
    objective: currentObjective(run),
    currentPortrait: null,
    time: 0,
    endingSent: false,
    darkCanvas: null,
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

function toast(state, text) {
  state.ui.toast = { text, timer: 2.6 };
}

function startCombat(state, id) {
  const encounter = getEncounter(id);
  if (!encounter) return;
  closeMessages(state.messages);
  closeMenu(state.menu);
  state.combat = createCombatRuntime(encounter);
  state.gameCtx.combat = state.combat;
  state.gameCtx.encounter = encounter;
  state.messages = createMessages(state.settings.textSpeed);
  state.gameCtx.messages = state.messages;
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
  state.camera = {
    x: clamp(x - VIEW.w / 2, 0, Math.max(0, scene.world.w - VIEW.w)),
    y: clamp(y - VIEW.h / 2, 0, Math.max(0, scene.world.h - VIEW.h)),
  };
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
  if (chapter !== oldChapter) {
    state.ui.transition = { ...getChapter(chapter), timer: 0 };
  }
}

function finishCombat(state, result) {
  state.combat = null;
  state.gameCtx.combat = null;
  state.gameCtx.encounter = null;
  state.messages = createMessages(state.settings.textSpeed);
  state.gameCtx.messages = state.messages;
  if (!result) return;

  const { encounterId, outcome } = result;
  if (outcome === "defeat") {
    if (encounterId === "nucleo-ia") {
      const endingId = resolveEnding(state.run, "defeat");
      state.run.flags.ending = endingId;
      state.pending.ending = endingId;
      return;
    }
    toast(state, "Te desconectaron. Probá otra estrategia.");
    return;
  }
  state.run.flags[`${encounterId}_resuelta`] = true;
  const encounter = getEncounter(encounterId);
  const followUp = encounter?.outcome?.[outcome];
  if (followUp?.startsWith("decision:")) {
    state.pending.decision = followUp.slice(9);
  }
  if (["libertad", "control", "union", "escape"].includes(outcome)) {
    const endingId = resolveEnding(state.run, outcome);
    state.run.flags.ending = endingId;
    state.pending.ending = endingId;
  } else {
    toast(state, outcome === "resuelto" ? "Conflicto resuelto sin desconectar." : "Agente desconectado.");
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
  if (pending.decision) {
    const id = pending.decision;
    pending.decision = null;
    if (openDecision(id, gameCtx)) return;
  }
  if (pending.combat) {
    const id = pending.combat;
    pending.combat = null;
    startCombat(state, id);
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
      { label: "Diario de misiones", action: "journal" },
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
    enterScene(state, { scene: state.run.sceneId, x: state.run.player.x, y: state.run.player.y });
    toast(state, "Partida cargada.");
    return;
  }
  state.ui.overlay = action;
  state.ui.index = 0;
}

function cycleSetting(state, delta) {
  const settings = state.settings;
  if (state.ui.index === 0) {
    const speeds = [24, 48, 80];
    const at = speeds.indexOf(settings.textSpeed);
    const next = speeds[(Math.max(0, at) + delta + speeds.length) % speeds.length];
    state.settings = { ...settings, textSpeed: next };
  } else if (state.ui.index === 1) {
    state.settings = { ...settings, hints: !settings.hints };
  } else if (state.ui.index === 2) {
    state.settings = { ...settings, screenShake: !settings.screenShake };
  } else {
    return;
  }
  state.gameCtx.settings = state.settings;
  state.messages.speed = state.settings.textSpeed;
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
    const quests = state.content.questLog(state.run);
    state.ui.index = (state.ui.index + delta + quests.length) % Math.max(1, quests.length);
    return;
  }
  if (overlay === "inventory") {
    const items = state.content.inventoryList(state.run);
    state.ui.index = (state.ui.index + delta + items.length) % Math.max(1, items.length);
    return;
  }
  if (overlay === "discovery") {
    const secrets = state.scene.secrets ?? [];
    state.ui.index = (state.ui.index + delta + secrets.length) % Math.max(1, secrets.length);
    return;
  }
  if (overlay === "settings") {
    state.ui.index = clamp(state.ui.index + delta, 0, 3);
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
  if (overlay === "settings" && index === 3) {
    applyOverlayAction(state, "close", handlers);
  }
}

function handleKeyDown(event, state, keys, handlers) {
  if (PREVENT.has(event.code)) event.preventDefault();

  if (state.ui.transition) {
    if (CONFIRM.has(event.code)) {
      state.ui.transition = null;
      state.run.flags.intro_seen = true;
    }
    return;
  }

  if (state.combat) {
    if (state.messages.open) {
      if (CONFIRM.has(event.code)) advanceMessages(state.messages);
      return;
    }
    if (event.code === "Enter") {
      submitCommand(state.combat, state.combat.buffer, state.gameCtx);
      return;
    }
    appendTerminalKey(state.combat, event);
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
      applyOverlayAction(state, "close", handlers);
      return;
    }
    if (MOVE_KEYS[event.code]) moveOverlayIndex(state, MOVE_KEYS[event.code][1] || MOVE_KEYS[event.code][0]);
    if (CONFIRM.has(event.code)) confirmOverlay(state, handlers);
    if (state.ui.overlay === "settings" && ["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(event.code)) {
      cycleSetting(state, event.code === "KeyA" || event.code === "ArrowLeft" ? -1 : 1);
    }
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

function update(state, dt, keys, handlers) {
  state.time += dt;
  if (state.ui.toast) {
    state.ui.toast.timer -= dt;
    if (state.ui.toast.timer <= 0) state.ui.toast = null;
  }
  if (state.ui.transition) return;

  if (state.combat) {
    let dx = 0;
    let dy = 0;
    if (state.combat.phase === "dodge") {
      dx = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
      dy = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);
    }
    updateCombat(state.combat, dt, state.gameCtx, state.messages, { dx, dy });
    if (state.combat?.readyToFinish) finishCombat(state, state.combat.result);
    return;
  }

  const blocked = state.messages.open || state.menu.open || Boolean(state.ui.overlay);
  if (!blocked) {
    let dx = 0;
    let dy = 0;
    for (const code of keys) {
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
    updateCamera(state.camera, state.player, VIEW, state.scene.world, dt);
    updateNpcs(state.npcs, dt, state.gameCtx);
    const target = findInteractable(state.player, [...state.scene.interactables, ...state.npcs], 54);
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

export default function GameCanvas({ run, settings, active, onSettingsChange, onEnding, onTitle }) {
  const canvasRef = useRef(null);
  const handlersRef = useRef({ onSettingsChange, onEnding, onTitle });
  const activeRef = useRef(active);
  const [initialState] = useState(() => buildState(run, settings));
  const stateRef = useRef(initialState);

  useEffect(() => {
    handlersRef.current = { onSettingsChange, onEnding, onTitle };
  }, [onSettingsChange, onEnding, onTitle]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const state = stateRef.current;
    ensureArt();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const keys = new Set();
    const handlers = {
      onSettingsChange: (next) => handlersRef.current.onSettingsChange(next),
      onEnding: (id) => handlersRef.current.onEnding(id),
      onTitle: () => handlersRef.current.onTitle(),
    };
    state.handlers = handlers;

    const onKeyDown = (event) => {
      if (!activeRef.current) return;
      handleKeyDown(event, state, keys, handlers);
      if (MOVE_KEYS[event.code]) keys.add(event.code);
    };
    const onKeyUp = (event) => keys.delete(event.code);
    const onBlur = () => keys.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (activeRef.current) update(state, dt, keys, handlers);
      if (state.combat) renderCombat(ctx, state);
      else renderWorld(ctx, state);
      canvas.dataset.scene = state.scene.id;
      canvas.dataset.chapter = String(state.run.chapter);
      canvas.dataset.playerX = String(Math.round(state.player.x));
      canvas.dataset.playerY = String(Math.round(state.player.y));
      canvas.dataset.cameraX = String(Math.round(state.camera.x));
      canvas.dataset.cameraY = String(Math.round(state.camera.y));
      canvas.dataset.mode = state.combat ? "combat" : state.ui.overlay ? "menu" : "explore";
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [stateRef]);

  return <canvas ref={canvasRef} className="game-canvas" width={VIEW.w} height={VIEW.h} data-game-canvas="true" />;
}
