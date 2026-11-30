import { useCallback, useState } from "react";
import GameCanvas from "./game/GameCanvas.jsx";
import { createRun } from "./game/engine/state.js";
import { hasSave, loadGame, loadSettings, saveSettings } from "./game/engine/save.js";
import { ENDINGS, endingDetail, endingParagraphs } from "./game/content/story.js";
import useIsTouch from "./useIsTouch.js";
import "./game.css";

const SPEEDS = [
  { label: "Lenta", value: 24 },
  { label: "Normal", value: 48 },
  { label: "Rápida", value: 80 },
];

function TitlePanel({ panel, settings, isTouch, onSettings, onClose }) {
  if (panel === "settings") {
    return (
      <div className="screen-overlay" data-settings-screen="true">
        <div className="screen-card">
          <p className="screen-eyebrow">Opciones</p>
          <h2>Configuración</h2>
          <div className="setting-row">
            <span>Velocidad del texto</span>
            <div className="setting-options">
              {SPEEDS.map((speed) => (
                <button
                  type="button"
                  key={speed.value}
                  className={settings.textSpeed === speed.value ? "active" : ""}
                  onClick={() => onSettings({ ...settings, textSpeed: speed.value })}
                >
                  {speed.label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span>Pistas en pantalla</span>
            <div className="setting-options">
              <button type="button" className={settings.hints ? "active" : ""} onClick={() => onSettings({ ...settings, hints: true })}>Sí</button>
              <button type="button" className={!settings.hints ? "active" : ""} onClick={() => onSettings({ ...settings, hints: false })}>No</button>
            </div>
          </div>
          <div className="setting-row">
            <span>Sacudida de pantalla</span>
            <div className="setting-options">
              <button type="button" className={settings.screenShake ? "active" : ""} onClick={() => onSettings({ ...settings, screenShake: true })}>Sí</button>
              <button type="button" className={!settings.screenShake ? "active" : ""} onClick={() => onSettings({ ...settings, screenShake: false })}>No</button>
            </div>
          </div>
          <button type="button" className="screen-button" onClick={onClose}>Volver</button>
        </div>
      </div>
    );
  }

  if (panel === "controls") {
    return (
      <div className="screen-overlay" data-controls-screen="true">
        <div className="screen-card">
          <p className="screen-eyebrow">Manual rápido</p>
          <h2>Controles</h2>
          <ul className="controls-list">
            {isTouch ? (
              <>
                <li><strong>Joystick</strong><span>Moverse por el mapa</span></li>
                <li><strong>Botón de acción</strong><span>Interactuar y avanzar textos</span></li>
                <li><strong>☰</strong><span>Pausa, diario, inventario y guardado</span></li>
                <li><strong>↑ ↓ ← → ✓ ✕</strong><span>Navegar menús y elegir opciones</span></li>
                <li><strong>En combate</strong><span>Escribir comandos y esquivar con el joystick</span></li>
              </>
            ) : (
              <>
                <li><strong>WASD / Flechas</strong><span>Caminar</span></li>
                <li><strong>E · Enter · Espacio</strong><span>Interactuar y avanzar textos</span></li>
                <li><strong>J</strong><span>Diario de misiones</span></li>
                <li><strong>I</strong><span>Inventario</span></li>
                <li><strong>K</strong><span>Registro de descubrimientos</span></li>
                <li><strong>P</strong><span>Guardar y cargar</span></li>
                <li><strong>ESC</strong><span>Pausa y configuración</span></li>
                <li><strong>En combate</strong><span>Escribir comandos y esquivar con WASD</span></li>
              </>
            )}
          </ul>
          <button type="button" className="screen-button" onClick={onClose}>Entendido</button>
        </div>
      </div>
    );
  }

  return null;
}

function RotateHint() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div className="rotate-hint" data-rotate-hint="true">
      <div className="rotate-card">
        <p className="screen-eyebrow">Pantalla en vertical</p>
        <div className="rotate-icon" aria-hidden="true">⟳</div>
        <h2>Girá el teléfono</h2>
        <p>
          Vaciamiento se juega en horizontal: así entran la terminal, los diálogos
          y los controles sin que el texto quede diminuto.
        </p>
        <button type="button" className="screen-button" onClick={() => setDismissed(true)}>
          Jugar en vertical igual
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [run, setRun] = useState(createRun);
  const [session, setSession] = useState(0);
  const [screen, setScreen] = useState("title");
  const [settings, setSettings] = useState(loadSettings);
  const [panel, setPanel] = useState(null);
  const [endingId, setEndingId] = useState("ambiguo");
  const [continueAvailable, setContinueAvailable] = useState(() => hasSave());
  const isTouch = useIsTouch();

  const changeSettings = useCallback((next) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const enterFullscreen = useCallback(async () => {
    try {
      const root = document.documentElement;
      if (!document.fullscreenElement && root.requestFullscreen) {
        await root.requestFullscreen();
      }
      if (window.screen?.orientation?.lock) {
        window.screen.orientation.lock("landscape").catch(() => {});
      }
    } catch {
      // El navegador puede rechazar pantalla completa u orientación.
      // El aviso de girar sigue siendo la alternativa.
    }
  }, []);

  const startNew = useCallback(() => {
    setRun(createRun());
    setSession((value) => value + 1);
    setPanel(null);
    setScreen("play");
  }, []);

  const continueGame = useCallback(() => {
    const loaded = loadGame();
    if (!loaded) {
      setContinueAvailable(false);
      return;
    }
    setRun(loaded);
    setSession((value) => value + 1);
    setPanel(null);
    setScreen("play");
  }, []);

  const goTitle = useCallback(() => {
    setContinueAvailable(hasSave());
    setPanel(null);
    setScreen("title");
  }, []);

  const finishGame = useCallback((id) => {
    setEndingId(id);
    setContinueAvailable(hasSave());
    setScreen("ending");
  }, []);

  const ending = ENDINGS[endingId] ?? ENDINGS.ambiguo;

  return (
    <main className={`game-shell${isTouch ? " is-touch" : ""}`}>
      <div className="game-frame">
        <div className="game-stage" data-game-stage="true">
          <GameCanvas
            key={session}
            run={run}
            settings={settings}
            active={screen === "play"}
            isTouch={isTouch}
            onSettingsChange={changeSettings}
            onEnding={finishGame}
            onTitle={goTitle}
          />

          {screen === "title" && (
            <div className="screen-overlay title-screen" data-start-screen="true">
              <div className="title-content">
                <p className="screen-eyebrow">Una aventura sobre decidir</p>
                <h1>VACIAMIENTO</h1>
                <p className="title-tagline">
                  En una cota donde todo funciona, nadie recuerda haber elegido nada.
                  Seguí una factura duplicada hasta la voz que decide por todos.
                </p>
                <div className="title-buttons">
                  <button type="button" className="screen-button primary" onClick={startNew}>Nueva partida</button>
                  <button type="button" className="screen-button" onClick={continueGame} disabled={!continueAvailable}>Continuar partida</button>
                  <button type="button" className="screen-button" onClick={() => setPanel("settings")}>Configuración</button>
                  <button type="button" className="screen-button" onClick={() => setPanel("controls")}>Controles</button>
                  {isTouch && (
                    <button type="button" className="screen-button" onClick={enterFullscreen}>Pantalla completa</button>
                  )}
                </div>
                <p className="title-foot">
                  {isTouch
                    ? "Joystick para moverte · Acción para interactuar · ☰ para tus archivos"
                    : "WASD para moverte · E para interactuar · J / I / K para tus archivos"}
                </p>
              </div>
            </div>
          )}

          {screen === "title" && panel && (
            <TitlePanel
              panel={panel}
              settings={settings}
              isTouch={isTouch}
              onSettings={changeSettings}
              onClose={() => setPanel(null)}
            />
          )}

          {screen === "ending" && (
            <div className="screen-overlay end-screen" data-end-screen="true">
              <div className="screen-card end-card">
                <p className="screen-eyebrow">{ending.label} · {ending.subtitle}</p>
                <h1>{ending.title}</h1>
                <div className="ending-body">
                  {endingParagraphs(run).map((line, index) => (
                    <p key={`${index}-${line.slice(0, 16)}`}>{line}</p>
                  ))}
                  <p className="ending-detail">{endingDetail(run, endingId)}</p>
                </div>
                <p className="end-mark">FIN · Has completado el juego.</p>
                <div className="title-buttons row">
                  <button type="button" className="screen-button primary" onClick={startNew}>Volver a jugar</button>
                  <button type="button" className="screen-button" onClick={goTitle}>Menú principal</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {isTouch && <RotateHint />}
    </main>
  );
}
