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

// Botones que responden al apoyar el dedo, no al soltarlo: en un riff se nota.
function Pad({ touchRef, code, label, className }) {
  return (
    <button
      type="button"
      className={`touch-button ${className}`}
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        touchRef.current.press(code);
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {label}
    </button>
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
    // Después de una carpeta se sigue escribiendo la ruta, sin espacio.
    const base = String(ui.command ?? "");
    const glue = !base || base.endsWith(" ") || base.endsWith("/") ? "" : " ";
    touchRef.current.setCommand(`${base}${glue}${id}${id.endsWith("/") ? "" : " "}`);
    inputRef.current?.focus();
  };

  const onSubmit = (event) => {
    event.preventDefault();
    touchRef.current.submit();
  };

  return (
    <form
      className="combat-input"
      style={{ "--keyboard-inset": `${keyboardInset}px` }}
      aria-label="Terminal"
      onSubmit={onSubmit}
    >
      <div className="combat-entry">
        <span className="combat-prompt" aria-hidden="true">$</span>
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
          maxLength={80}
        />
        <button type="submit" className="combat-send">Enviar</button>
      </div>
      <div className="combat-chips" aria-label="Comandos y archivos">
        <button type="button" className="combat-chip" onClick={() => touchRef.current.press("Escape")}>✕ Salir</button>
        <button type="button" className="combat-chip" aria-label="Subir" onClick={() => touchRef.current.scroll(6)}>▲</button>
        <button type="button" className="combat-chip" aria-label="Bajar" onClick={() => touchRef.current.scroll(-6)}>▼</button>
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
  if (mode === "idle" || mode === "transition" || mode === "dialogue") return null;

  const showStick = mode === "explore" || mode === "dodge";
  const showPause = mode === "explore";
  const showAction = mode === "explore";
  const showNav = mode === "menu" || mode === "overlay";
  const showInput = mode === "terminal";

  return (
    <div className={`touch-layer mode-${mode}`} data-touch-controls="true">
      {showStick && <Joystick touchRef={touchRef} />}
      {showNav && <NavCluster touchRef={touchRef} overlay={ui.overlay} />}
      {showInput && <CommandBar ui={ui} touchRef={touchRef} />}
      {mode === "dodge" && <Pad touchRef={touchRef} code="Space" label="DASH" className="touch-dash" />}
      {mode === "riff" && (
        <div className="touch-frets">
          {["KeyJ", "KeyK", "KeyL"].map((code, lane) => (
            <Pad key={code} touchRef={touchRef} code={code} label={["◀", "●", "▶"][lane]} className={`touch-fret fret-${lane}`} />
          ))}
        </div>
      )}
      {mode === "retry" && (
        <div className="touch-retry">
          <Pad touchRef={touchRef} code="Enter" label="Otra vez" className="touch-choice" />
          {ui.commands.includes("bajar") && <Pad touchRef={touchRef} code="KeyB" label="Bajar a Acústico" className="touch-choice" />}
          <Pad touchRef={touchRef} code="Escape" label="Salir" className="touch-choice" />
        </div>
      )}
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
    </div>
  );
}
