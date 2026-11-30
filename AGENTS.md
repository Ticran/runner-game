# AGENTS.md

## Layout y stack

- Una sola app en `frontend/` (React + Vite + JavaScript + Canvas 2D); sin backend, TypeScript, persistencia ni arte externo. El `README.md` raíz está vacío y `frontend/README.md` es la plantilla Vite sin tocar: ninguno documenta esta app.
- Entrada: `frontend/src/main.jsx` → `frontend/src/App.jsx`. `App.jsx` posee el estado por partida (`discovery`, `npcState`, `decisionState`) y monta `GameCanvas.jsx` + `CombatCanvas.jsx` como canvases superpuestos: la exploración sigue montada debajo del combate.
- `frontend/src/game/` es el motor. El comportamiento es data-driven: `map.js` y `scenes/*.js` se compilan en `scene.js` → `scenes/index.js`; acciones, secretos, decisiones, NPCs y encuentros son definiciones, no código del motor. El arte es procedural: sprites con `registerSprite` en `render.js`, ataques con `registerAttack` en `combat.js`.

## Comandos (desde `frontend/`)

- `npm run dev`, `npm run build`, `npm run lint`, `npm run preview` (sirve en 4173; los harnesses CDP lo exigen, no el dev server).
- No existe `npm test`. La única suite de regresión es externa: `/tmp/opencode/verify-*.mjs` (Node puro, con imports absolutos hardcodeados a `src/game/` de este repo — no mover el repo) y `/tmp/opencode/cdp-*.mjs` (requieren preview en 4173 + Chromium/Brave con `--remote-debugging-port=9222`; cada script recarga la página por su cuenta).
- Ejecutar build + lint + todos los `verify-*.mjs` antes de dar un cambio por seguro.

## Contratos que consumen los harnesses

- CDP maneja `KeyboardEvent`s sintéticos en `window` y lee `canvas.dataset.*` y `[data-start-screen]` / `[data-end-screen]`. Mantener esos atributos y hooks del DOM.
- Geometría: `prototypeScene.world` 1440×960, `spawn {x:836,y:590}`, `SCENES.length === 2`, 25 sólidos / 8 interactuables / 3 NPCs / 15 paredes. La navegación CDP asume las coordenadas actuales de `barril-nw`, `lampara-nw`, `panel-se`, `banco-se`, `banco-so` y Mora.
- Los strings exactos se verifican (p. ej. objetivos `Algo se pagó por vos esta noche`, `La factura no explica la pegatina`; etiquetas `Factura`, `Pegatina`). Cambiar textos solo junto a los harnesses.
- `App.jsx` debe conservar `endingParagraphs(decisionState.flags, discovery, npcState)`, el texto `FIN · Has completado el juego.` y el botón `Volver a jugar`; los tests Node leen el archivo. También se verifican los ids de encuentro `sombra-prueba` / `nucleo-ia` y el orden `['filtrado', 'sincronizacion', 'apagon']`.

## Particularidades del motor

- `?scene=patio` y `?combat=...` omiten la pantalla inicial; las teclas 1/2 cambian de escenario después de empezar. Son atajos de QA, no UX del jugador.
- Los diálogos usan `game/messages.js` (paginación + typewriter). Los mensajes de consecuencia se encolan; las decisiones y los encuentros se abren recién cuando la cola se vacía. La pantalla inicial y el combate activo pausan la exploración.

## Flujo de trabajo

- No hacer commits ni push; el dueño los realiza manualmente.
