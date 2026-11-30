# Vaciamiento

Vaciamiento es un RPG narrativo 2D ambientado en Velara, una ciudad-estado
ficticia de terrazas alrededor de un lago salado llamado el Espejo. Lee vive en
la Cota Vieja, donde todo funciona demasiado bien: las facturas se cancelan
solas, las rutas se optimizan y los asistentes responden antes de que nadie
pregunte. Seguí una factura duplicada desde la Cota Vieja hasta el Núcleo de
Velara para decidir si la última palabra la tienen las personas, el sistema o
algo que ya no se puede separar.

La app es 100% frontend: React + Vite + JavaScript + Canvas 2D. No hay
backend, persistencia remota, TypeScript ni arte externo.

## Cómo jugar

```bash
cd frontend
npm install
npm run dev
```

Para una versión de producción:

```bash
npm run build
npm run preview
```

El juego se abre en `http://localhost:5173` con `dev`, o en `http://localhost:4173` con `preview`.

### Controles

| Tecla | Acción |
| --- | --- |
| `WASD` / Flechas | Caminar por el mapa |
| `E` / `Enter` / `Espacio` | Interactuar, avanzar diálogos y confirmar |
| `J` | Diario de misiones |
| `I` | Inventario y objetos |
| `K` | Registro de descubrimientos |
| `P` | Guardar y cargar |
| `ESC` | Pausa, configuración y menús |
| En combate | Escribir comandos; `Enter` envía; `WASD` esquiva durante el patrón |

La configuración permite cambiar la velocidad del texto, las pistas en pantalla
y la sacudida. Se guarda en `localStorage` bajo `sin-sugerencias/settings/v2`.

## Campaña

Cuatro capítulos y seis mapas conectados, con regreso libre a los anteriores:

1. **La normalidad** — Cota Vieja y el Café de la Cota. Una factura duplicada, una pegatina violeta y un panel que dice que todo está resuelto.
2. **La dependencia** — El Mostrador y la Sala de Resoluciones. NORA ofrece cuidado, Sofía pide un acta y Mora ya no distingue lo que escribió de lo que le sugirieron.
3. **La ruptura** — Vía de Acuerdo. VIGIL predice movimientos y ECHO devuelve una voz que no debería conocer.
4. **El núcleo** — Sala Cero. La interfaz espera una respuesta escrita.

Hay ocho personajes con diálogos variables y consecuencias: Néstor, Ramiro,
Iris, Sofía, Mora y los agentes NORA, VIGIL y ECHO. Cada agente tiene módulos
vulnerables, patrones propios y una salida narrativa distinta. Cuatro combates
y tres finales:

| Final | Cómo se obtiene |
| --- | --- |
| **Autonomía** — *La respuesta es tuya* | `liberar` en el Núcleo, con `versiones-comparadas` descubierto y el Núcleo debilitado. |
| **Estabilidad** — *El precio de que funcione* | `aceptar` en el Núcleo. |
| **Ambigüedad** — *Otra forma de red* | `fusionar` (requiere haber descubierto el origen de ECHO), `salir` o perder la conexión. |

Los párrafos finales se arman con descubrimientos, relaciones y decisiones
reales de la partida, no con texto fijo.

## Sistemas

- **Misiones:** principales y secundarias con pasos declarativos, recompensas y seguimiento en el diario (`J`).
- **Inventario:** pistas, credenciales y herramientas. Algunos objetos son reutilizables (`factura`, `cuaderno`, `mapa`); la batería es consumible en combate.
- **Registro:** secretos y rarezas descubiertas al examinar objetos, hablar y resolver encuentros. Cada hallazgo tiene nombre y descripción propios (`game/content/discoveries.js`); nunca se muestran ids internos.
- **Guardado:** una ranura en `localStorage` (`sin-sugerencias/save/v2`). `P` abre guardado/carga; desde la pantalla inicial se puede continuar.
- **Diálogos:** paginación y typewriter; las consecuencias se encolan y se muestran antes de abrir decisiones o combates.
- **Terminal de combate:** híbrido de turnos y presión temporal. Cada comando válido produce una respuesta, abre un patrón telegrafiado y obliga a cambiar de fila con `WASD`.

### Comandos de la terminal

La terminal es un lenguaje interno ficticio. El parser solo acepta una lista
blanca de comandos y argumentos declarados en `src/game/content/commands.js`;
nunca interpreta código, rutas, red, shell ni `eval`.

Iniciales: `ayuda`, `estado`, `analizar`, `hablar`, `esperar`, `proteger`, `usar`.

Progresivos: `rastrear` y `contradecir` (capítulo 1); `patron`, `comparar`,
`interrumpir`, `camuflar` y `negociar` (capítulo 2); `recuperar` (misión de
Ramiro); `salir`, además de reforzar los comandos de intervención (capítulo 3);
`liberar`, `aceptar` y `fusionar` (capítulo 4).

Alias comunes: `?`, `help`, `scan`, `talk`, `trace`, `pattern`, `cut`, `hide`,
`compare`, `free`, `exit`.

## Arquitectura

```text
frontend/src/
  main.jsx                 entrada React
  App.jsx                  sesión, título, final y ajustes
  game/GameCanvas.jsx      bucle: input, estado, transiciones y render
  game/engine/             estado, condiciones, efectos, diálogos, NPCs,
                           interacciones, decisiones, combate, parser y guardado
  game/content/            commands, discoveries, items, quests, decisions,
                           encounters, story y piezas de escena
  game/scenes/             barrio, cafeteria, patio, oficina, avenida, núcleo
  game/render/             HUD, mundo, terminal de combate, overlays
  game/art/                atlas original y primitivas de dibujo
  assets/tiles/            sin-sugerencias.png
tools/generate_game_art.py genera el atlas desde cero
```

El contenido es data-driven: escenarios, acciones, secretos, decisiones,
misiones y encuentros son definiciones. `checkCondition` y `applyEffects` son
los únicos puntos que mutan la partida a partir de esos datos. El render usa un
solo canvas para exploración, combate y overlays; React solo administra la
sesión y las pantallas de título/final.

El atlas es arte procedural original generado por `tools/generate_game_art.py`
(512×512, 158 frames, 394 celdas usadas). Cada entidad elige cómo se dibuja:

- `tile` (por defecto): repite el frame de 16×16; se usa en suelos, paredes y texturas.
- `frame`: estira un frame al rectángulo de la entidad; se usa en objetos únicos (puertas, cabinas, muebles).
- `wide`: mantiene fijos los bordes y repite el centro en horizontal (`slice: [izq, der]`); se usa en mostradores, bancos y consolas largas.

Si la imagen no carga, el juego cae a bloques de color para no quedar en blanco.
Para cambiar el arte, editá el generador y volvé a ejecutarlo: nunca edites el PNG
a mano. El generador reescribe el atlas y su metadata (`gameArt.js` / `gameArt.json`).

## Verificación

Desde `frontend/`:

```bash
npm run lint
npm run build
```

La suite de regresión de navegador vive fuera del repo, en `/tmp/opencode/`
(scripts `cdp-*.mjs`). Requieren `npm run preview` en `4173` y un
Chromium/Brave con `--remote-debugging-port=9222`. Cada script recarga la
página por su cuenta y verifica arranque, movimiento, menús, decisiones,
combate y layout táctil.

Atajos de QA (no forman parte de la experiencia del jugador):

- `?scene=patio` abre directamente un escenario.
- `?combat=<id>` abre directamente un encuentro.
- `1` / `2` cambian de escenario durante la partida.

No hay commits automáticos: el dueño realiza commits y pushes manualmente.
