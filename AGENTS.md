# AGENTS.md

## Layout y stack

- Una sola app en `frontend/` (React + Vite + JavaScript + Canvas 2D); sin backend, TypeScript ni arte externo. El `README.md` de la raíz documenta el juego, los controles, la arquitectura y el pipeline de arte.
- Entrada: `frontend/src/main.jsx` → `frontend/src/App.jsx`. `App.jsx` posee la pantalla (título, juego, final), los ajustes y el estado de la partida. Monta un único `GameCanvas.jsx`, que dibuja exploración, combate y overlays en el mismo canvas.
- `frontend/src/game/` es el motor data-driven:
  - `engine/`: `state`, `save`, `scene`, `conditions`, `effects`, `interactions`, `decisions`, `messages`, `movement`, `npcs`, `terminal`, `combat`, `config`.
  - `content/`: `commands`, `discoveries`, `items`, `quests`, `decisions`, `encounters`, `story`, `sceneBits`.
  - `scenes/`: `barrio`, `cafeteria`, `patio`, `oficina`, `avenida`, `nucleo`; `scenes/index.js` define `CAMPAIGN_SCENES`.
  - `render/`: `world` (HUD, menús y exploración), `combat` (terminal), `ui`.
  - `art/`: `gameArt.js`/`gameArt.json` (metadata del atlas), `gameAtlas.js` (primitivas de dibujo), `ATTRIBUTION.md`.
- El arte es 100% procedural. La fuente única es `tools/generate_game_art.py`, que reescribe `frontend/src/assets/tiles/sin-sugerencias.png` y su metadata. No editar el PNG a mano.
- Modos de dibujo por entidad: `tile` (por defecto, repite 16×16), `frame` (estira un frame al rect), `wide` + `slice: [izq, der]` (bordes fijos y centro repetido). Los suelos y paredes usan `tile`; los objetos únicos usan `frame`; mostradores, bancos y consolas largas usan `wide`.

## Comandos (desde `frontend/`)

- `npm run dev`, `npm run build`, `npm run lint`, `npm run preview` (sirve en 4173; los harnesses CDP lo exigen, no el dev server).
- No existe `npm test`. La regresión de navegador vive fuera del repo: `/tmp/opencode/cdp-*.mjs`, con preview en 4173 y Chromium/Brave en `--remote-debugging-port=9222`. Cada script recarga la página por su cuenta.
- Antes de dar un cambio por seguro: `npm run lint` + `npm run build` + los `cdp-*.mjs` relevantes.

## Contratos que consumen los harnesses

- CDP maneja `KeyboardEvent`s sintéticos en `window` y lee `canvas.dataset.*`, `[data-start-screen]` y `[data-end-screen]`. Mantener esos atributos y hooks del DOM.
- Se verifican strings exactos (por ejemplo objetivos `Algo se pagó por vos esta noche`, `La factura no explica la pegatina`; etiquetas `Factura`, `Pegatina`). Cambiar textos solo junto a los harnesses.
- `App.jsx` debe conservar `endingParagraphs(run)`, `endingDetail(run, endingId)`, el texto `FIN · Has completado el juego.` y el botón `Volver a jugar`.
- Se verifican los ids de encuentro `nucleo-ia` (y los demás de `content/encounters.js`) y el orden `['filtrado', 'sincronizacion', 'apagon']`.
- Los ids de props interactuables son claves de guardado (`run.objects[sceneId][entity.id]`): no renombrar ni mover la geometría sin actualizar navegación y saves.

## Particularidades del motor

- `?scene=patio` y `?combat=...` omiten la pantalla inicial; las teclas 1/2 cambian de escenario después de empezar. Son atajos de QA, no UX del jugador.
- Los diálogos usan `engine/messages.js` (paginación + typewriter). Los mensajes de consecuencia se encolan; las decisiones y los encuentros se abren recién cuando la cola se vacía. La pantalla inicial y el combate activo pausan la exploración.
- El Registro usa `content/discoveries.js`: toda entrada mostrada tiene nombre y descripción; no exponer ids internos.
- La partida arranca con la `factura` en el inventario. El objetivo del HUD se lee del estado de la misión (`run.quests[id].step`), no de la definición.

## Flujo de trabajo

- No hacer commits ni push; el dueño los realiza manualmente.
