import { useEffect, useRef } from "react";
import {
  confirmCombatAction, createCombatRuntime, moveCombatMenu, updateCombat,
} from "./combat.js";
import { VIEW } from "./config.js";
import { drawCombat } from "./combatRender.js";
import { combatHint } from "./hud.js";
import { advanceMessages, createMessages, updateMessages } from "./messages.js";

const MOVE_KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight",
]);
const CONFIRM_KEYS = new Set(["KeyE", "Enter", "Space"]);

export default function CombatCanvas({ encounter, ctx, onFinish }) {
  const canvasRef = useRef(null);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;

    const runtime = createCombatRuntime(encounter);
    const messages = createMessages();
    const pressed = new Set();
    let last = performance.now();
    let time = 0;
    let raf;
    let finished = false;

    const onKeyDown = (event) => {
      if (CONFIRM_KEYS.has(event.code)) {
        event.preventDefault();
        if (event.repeat) return;
        if (messages.open) {
          advanceMessages(messages);
          return;
        }
        if (runtime.phase === "player" && runtime.menu.open) {
          confirmCombatAction(runtime, ctx);
        }
        return;
      }
      if (messages.open) {
        if (MOVE_KEYS.has(event.code) || event.code === "Escape") event.preventDefault();
        return;
      }
      // En el turno del jugador W/S y las flechas navegan el menu; durante la
      // esquiva esos mismos controles mueven el protagonista de combate.
      if (runtime.phase === "player" && runtime.menu.open) {
        if (event.code === "ArrowUp" || event.code === "KeyW") {
          event.preventDefault();
          moveCombatMenu(runtime, -1);
          return;
        }
        if (event.code === "ArrowDown" || event.code === "KeyS") {
          event.preventDefault();
          moveCombatMenu(runtime, 1);
          return;
        }
        if (MOVE_KEYS.has(event.code)) event.preventDefault();
        return;
      }
      if (MOVE_KEYS.has(event.code)) {
        event.preventDefault();
        pressed.add(event.code);
      }
    };
    const onKeyUp = (event) => pressed.delete(event.code);
    const onBlur = () => pressed.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      updateMessages(messages, dt);

      let dx = Number(pressed.has("KeyD") || pressed.has("ArrowRight"))
        - Number(pressed.has("KeyA") || pressed.has("ArrowLeft"));
      let dy = Number(pressed.has("KeyS") || pressed.has("ArrowDown"))
        - Number(pressed.has("KeyW") || pressed.has("ArrowUp"));
      if (dx && dy) {
        const length = Math.hypot(dx, dy);
        dx /= length;
        dy /= length;
      }

      updateCombat(runtime, dt, ctx, messages, { dx, dy });
      const hint = combatHint(encounter, runtime, ctx);
      drawCombat(g, runtime, messages, time, hint);

      canvas.dataset.combatHint = hint;
      canvas.dataset.combatPhase = runtime.phase;
      canvas.dataset.combatMenu = String(runtime.menu.open);
      canvas.dataset.combatActions = runtime.menu.open
        ? runtime.menu.options.map((action) => action.id).join(",")
        : "";
      canvas.dataset.combatIndex = runtime.menu.open ? String(runtime.menu.index) : "";
      canvas.dataset.combatEnemyHp = String(runtime.enemyHp);
      canvas.dataset.combatPlayerHp = String(runtime.player.hp);
      canvas.dataset.combatPlayerX = String(Math.round(runtime.player.x));
      canvas.dataset.combatPlayerY = String(Math.round(runtime.player.y));
      canvas.dataset.combatProjectiles = String(runtime.dodge?.projectiles.length ?? 0);
      canvas.dataset.combatPattern = runtime.dodge?.patternId ?? "";
      canvas.dataset.combatConversation = String(messages.open);
      canvas.dataset.combatResult = runtime.result?.outcome ?? "";

      if (runtime.readyToFinish && !finished) {
        finished = true;
        onFinishRef.current?.(runtime.result);
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [encounter, ctx]);

  return (
    <canvas
      ref={canvasRef}
      width={VIEW.w}
      height={VIEW.h}
      className="game-canvas combat-canvas"
      data-combat="true"
      aria-label={`Combate: ${encounter.name}`}
    />
  );
}
