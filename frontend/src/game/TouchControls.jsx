import { useEffect, useRef, useState } from "react";

// Controles táctiles. No conocen el motor: llaman a la misma API que usa el
// teclado en GameCanvas (`press`, `setDirection`, `setCommand`, `submit`).

function Joystick({ touchRef }) {
  const baseRef = useRef(null);
  const pointerRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const moveKnob = (event) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    // El knob (42% del ancho) queda dentro del círculo cuando el centro se
    // desplaza como máximo 28% del ancho.
    const radius = rect.width * 0.28;
    if (!radius) return;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    if (distance > radius) {
      dx = (dx / distance) * radius;
      dy = (dy / distance) * radius;
    }
    setKnob({ x: dx, y: dy, active: true });
    touchRef.current.setDirection(dx / radius, dy / radius);
  };

  const release = () => {
    pointerRef.current = null;
    touchRef.current.releaseAll();
    setKnob({ x: 0, y: 0, active: false });
  };

  const onPointerDown = (event) => {
    if (pointerRef.current !== null) return;
    event.preventDefault();
    pointerRef.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    moveKnob(event);
  };

  const onPointerMove = (event) => {
    if (event.pointerId !== pointerRef.current) return;
    event.preventDefault();
    moveKnob(event);
  };

  const onPointerEnd = (event) => {
    if (event.pointerId !== pointerRef.current) return;
    event.preventDefault();
    release();
  };

  useEffect(() => () => touchRef.current.releaseAll(), [touchRef]);

  return (
    <div
      ref={baseRef}
      className={`touch-joystick${knob.active ? " active" : ""}`}
      role="group"
      aria-label="Joystick de movimiento"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={onPointerEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="touch-joystick-ring" aria-hidden="true" />
      <span
        className="touch-joystick-knob"
        aria-hidden="true"
        style={{ transform: `translate(-50%, -50%) translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}

function NavCluster({ touchRef, overlay }) {
  const press = (event, code) => {
    event.preventDefault();
    touchRef.current.press(code);
  };
  const button = (code, label, className = "") => (
    <button
      type="button"
      className={`touch-button touch-nav-button ${className}`.trim()}
      aria-label={label}
      onClick={(event) => press(event, code)}
    >
      {label}
    </button>
  );
  return (
    <div className="touch-nav" role="group" aria-label="Navegación de menú">
      {button("ArrowUp", "↑", "up")}
      {button("ArrowDown", "↓", "down")}
      {overlay === "settings" && button("ArrowLeft", "←", "left")}
      {overlay === "settings" && button("ArrowRight", "→", "right")}
      {button("KeyE", "✓", "confirm")}
      {button("Escape", "✕", "cancel")}
    </div>
  );
}

function CommandBar({ ui, touchRef }) {
  const inputRef = useRef(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const update = () => {
      const overlap = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardInset(overlap);
    };
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    update();
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, []);

  const addCommand = (id) => {
    const base = String(ui.command ?? "").trim();
    touchRef.current.setCommand(`${base ? `${base} ` : ""}${id} `);
    inputRef.current?.focus();
  };

  const onSubmit = (event) => {
    event.preventDefault();
    touchRef.current.submit();
    inputRef.current?.blur();
  };

  return (
    <form
      className="combat-input"
      style={{ "--keyboard-inset": `${keyboardInset}px` }}
      aria-label="Terminal de combate"
      onSubmit={onSubmit}
    >
      <div className="combat-entry">
        <span className="combat-prompt" aria-hidden="true">lee@</span>
        <input
          ref={inputRef}
          className="combat-field"
          value={ui.command}
          onChange={(event) => touchRef.current.setCommand(event.target.value)}
          aria-label="Comando para la terminal"
          placeholder="Escribí un comando…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="send"
          inputMode="text"
          maxLength={32}
        />
        <button type="submit" className="combat-send">Enviar</button>
      </div>
      <div className="combat-chips" aria-label="Comandos aprendidos">
        {ui.commands.map((id) => (
          <button
            type="button"
            key={id}
            className="combat-chip"
            onClick={() => addCommand(id)}
          >
            {id}
          </button>
        ))}
      </div>
    </form>
  );
}

export default function TouchControls({ active, ui, touchRef }) {
  if (!active) return null;
  const { mode } = ui;
  if (
    mode === "idle" ||
    mode === "transition" ||
    mode === "dialogue" ||
    mode === "combat-dialogue" ||
    mode === "combat"
  ) {
    return null;
  }

  const showStick = mode === "explore" || mode === "dodge";
  const showPause = mode === "explore";
  const showAction = mode === "explore";
  const showNav = mode === "menu" || mode === "overlay";
  const showInput = mode === "combat-command";

  return (
    <div className={`touch-layer mode-${mode}`} data-touch-controls="true">
      {showStick && <Joystick touchRef={touchRef} />}
      {showNav && <NavCluster touchRef={touchRef} overlay={ui.overlay} />}
      {showInput && <CommandBar ui={ui} touchRef={touchRef} />}
      {(showAction || showPause) && (
        <div className="touch-stack">
          {showPause && (
            <button
              type="button"
              className="touch-button touch-pause"
              aria-label="Pausa y menú"
              onClick={(event) => {
                event.preventDefault();
                touchRef.current.press("Escape");
              }}
            >
              ☰
            </button>
          )}
          {showAction && (
            <button
              type="button"
              className="touch-button touch-action"
              aria-label={ui.prompt ? `Interactuar: ${ui.prompt}` : "Sin acción cercana"}
              disabled={!ui.prompt}
              onClick={(event) => {
                event.preventDefault();
                if (ui.prompt) touchRef.current.press("KeyE");
              }}
            >
              Acción
            </button>
          )}
        </div>
      )}
      {mode === "dodge" && <p className="touch-hint">Esquivá con el joystick</p>}
    </div>
  );
}
