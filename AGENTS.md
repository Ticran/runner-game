# AGENTS.md

## Layout y stack

- Una sola app en `frontend/` (React + Vite + JavaScript + Canvas 2D); sin backend, TypeScript ni arte externo. El `README.md` de la raíz documenta el juego, los controles, la arquitectura y el pipeline de arte. El diseño del capítulo 1 está en `docs/superpowers/specs/`.
- Entrada: `frontend/src/main.jsx` → `frontend/src/App.jsx`. `App.jsx` posee la pantalla (título, juego, final), los ajustes y el estado de la partida. Monta un único `GameCanvas.jsx`, que dibuja exploración, combate y overlays en el mismo canvas.
- `frontend/src/game/` es el motor data-driven:
  - `engine/`: `state`, `save`, `scene`, `conditions`, `effects`, `interactions`, `decisions`, `messages`, `movement`, `npcs`, `shell`, `session`, `fight`, `audio`, `settings`, `config`.
  - `content/`: `commandDocs`, `lessons`, `terminals/`, `songs`, `discoveries`, `items`, `quests`, `decisions`, `story`, `sceneBits`.
  - `scenes/`: `barrio`, `cafeteria`, `depto`; `scenes/index.js` define `CAMPAIGN_SCENES`.
  - `render/`: `world` (HUD, menús y exploración), `terminal`, `fight`, `ui`.
  - `art/`: `gameArt.js`/`gameArt.json` (metadata del atlas), `gameAtlas.js` (primitivas de dibujo), `ATTRIBUTION.md`.
- El arte es 100% procedural. `tools/generate_game_art.py` (con `tools/art_{base,people,world,nora}.py`) reescribe `frontend/src/assets/tiles/sin-sugerencias.png`, su metadata y `frontend/src/assets/title.png`. No editar los PNG a mano.
- El rect de una entidad es lo que choca, no lo que se ve. Modos de dibujo: `tile` (por defecto, repite), `frame` (a tamaño natural, centrado y apoyado en la base del rect), `wide` + `slice: [izq, der]`, `none` (ya está dibujado en una fachada o no se ve). Personajes de 32×48 sobre cajas de 14×20.
- La hora sale de `render/ambience.js`: `isNight(run)` = bandera `pista_leida`. En escenas con `visual.outdoor` se usan las variantes `nombre@night` del atlas; adentro solo cambian las ventanas. El violeta es solo de NORA.
- Paleta: negro, hueso, rojo y ocre (`render/ui.js` y `game.css`).
- `tests/scenes.test.js` exige que todo lo usable se alcance caminando, que los destinos no caigan en un obstáculo y que cada nombre dibujado exista en el atlas.
- Los hallazgos son datos en `content/collectibles.js` y se ubican con `find(id, x, y)`.

## Comandos (desde `frontend/`)

- `npm run dev`, `npm run build`, `npm run lint`, `npm run preview` (4173).
- `npm test` corre `node --test` sobre `tests/` (intérprete y sesión de terminal, sin navegador).
- Antes de dar un cambio por seguro: `npm test` + `npm run lint` + `npm run build`.

## Contratos

- El canvas publica `data-scene`, `data-ui`, `data-mode`, `data-goal`, `data-dependency`, `data-attack`, `data-card`, `data-queue`, `data-practice`, `data-phase`, `data-integrity`, `data-nora` y la posición, y expone `canvas.readFight()` (lo usa el bot de `tests/bot.js`); las pantallas usan `[data-start-screen]` y `[data-end-screen]`. Sirven para pruebas de navegador.
- `App.jsx` debe conservar `endingParagraphs(run)`, `endingDetail(run, endingId)`, el texto `FIN · Has completado el juego.` y el botón `Volver a jugar`.
- Los ids de props interactuables son claves de guardado (`run.objects[sceneId][entity.id]`) y destinos de la flecha guía (`quests.js`): no renombrar sin actualizar ambos.
- La terminal nunca ejecuta nada real: sin `eval`, red ni shell.

## Particularidades del motor

- Los diálogos usan `engine/messages.js` (paginación + typewriter). Las decisiones y la terminal se abren recién cuando la cola se vacía. La terminal pausa la exploración.
- Escribir en la terminal nunca tiene reloj: la presión está solo en las peleas (`engine/fight.js`). Cada máquina elige patrones por datos (`attacks`, `goal.attack`, `finalAttack`). Todo patrón nuevo tiene que pasar el test del bot (ganable en los tres niveles, y quedarse quieto pierde).
- La música es original: no copiar temas, letras ni logos de bandas reales (se las puede nombrar).
- Los objetivos de la terminal son datos (`content/terminals/`); se cumplen por eventos del intérprete, en cualquier orden. Ningún cambio debe poder trabar la partida: agregar un test en `tests/session.test.js`.
- Un comando solo funciona si está en `run.commands`, y entra ahí por el efecto `memory` (`content/lessons.js`). Todo objetivo nuevo necesita `teaches`, `place`, tres `hints`, y un recuerdo alcanzable antes que él (`tests/lessons.test.js`).
- La historia completa, con el final, está en `docs/historia.md`: el juego solo siembra sospechas.
- El Registro usa `content/discoveries.js`: no exponer ids internos.
- La partida arranca con el `telefono` en el inventario. El objetivo del HUD se lee del estado de la misión (`run.quests[id].step`), no de la definición.

## Flujo de trabajo

- No hacer commits ni push; el dueño los realiza manualmente.
