# Vaciamiento

RPG narrativo 2D sobre la dependencia de la IA, ambientado en Velara. Hablás con
tu hermana Mora todos los días: contesta siempre, enseguida y con buen humor.
Hace tres meses que no es ella. Para encontrarla tenés que usar su computadora
con comandos reales de terminal, mientras NORA, el asistente, se ofrece a
hacerlo por vos y te ataca cuando averiguás lo que no quería.

Esta versión es el **capítulo 1** (unos 15 minutos), con dos cierres posibles.

La app es 100% frontend: React + Vite + JavaScript + Canvas 2D. No hay backend,
persistencia remota, TypeScript ni arte externo.

## Cómo jugar

```bash
cd frontend
npm install
npm run dev
```

`dev` abre en `http://localhost:5173`; `npm run build && npm run preview` en
`http://localhost:4173`.

| Tecla | Acción |
| --- | --- |
| `WASD` / Flechas | Caminar; esquivar en las peleas |
| `Espacio` (peleando) | Dash |
| `J` `K` `L` (peleando) | Tocar el riff |
| `E` / `Enter` / `Espacio` | Interactuar, avanzar diálogos y confirmar |
| `J` | Cuaderno de comandos |
| `I` | Inventario |
| `K` | Registro de descubrimientos |
| `P` | Guardar y cargar |
| `ESC` | Pausa; dentro de la terminal, salir |

En la terminal: `Enter` envía, `Tab` completa, `↑`/`↓` repiten comandos,
`RePág`/`AvPág` o la rueda desplazan la salida. En celular hay botones para
comandos y archivos.

## La terminal

Lee sabía programar y lo olvidó: los comandos no se aprenden, se **recuerdan**.

| Qué despierta el recuerdo | Comandos |
| --- | --- |
| Hablar con Iris en el café | `pwd`, `ls`, `cd`, `cat` |
| La frase rayada en el banco | `grep` |
| La nota de Mora | `ls -a`, `history` |
| Contarle a Iris lo que encontraste | `rm` |

Cada comando tiene una tarjeta que lo explica; `grep`, `ls -a`, `history` y `rm`
suman una práctica en archivos de mentira (`saltar` la omite). Un comando no
recordado no funciona y dice dónde buscar.

Es una simulación: interpreta `pwd`, `ls`, `cd`, `cat`, `grep`, `history`, `rm`
y `man` sobre archivos declarados en datos. Nunca ejecuta nada en la máquina del
jugador (sin `eval`, red ni shell).

- `pista` ayuda de a poco (dónde mirar, qué forma tiene, la línea exacta); `man <comando>` y `ayuda` explican. Todo gratis.
- Arriba se ve el objetivo y, sobre la salida, el mapa de carpetas: dónde estás y dónde ir (★).
- Escribir `si` deja que NORA resuelva el objetivo y sube la **Dependencia** (0 a 5), que cambia el cierre.
- Los objetivos se cumplen por cualquier camino válido y se puede salir y volver.

### Las peleas

Escribir no tiene reloj. Cada hallazgo importante deja un contraataque de NORA,
que se enfrenta con `Enter`. Se alternan dos momentos hasta vaciar su barra:

1. **Esquivar:** franjas y columnas, lluvia de notas, cuadrados que te siguen,
   amagues y ondas. El dash atraviesa golpes y tarda en recargar.
2. **Riff:** notas en tres carriles al ritmo de la música. Tocar bien le saca
   vida a NORA y te devuelve integridad; apretar a lo loco no sirve.

- Tres niveles en Opciones: Acústico, Eléctrico (por defecto) y Distorsión.
- Al perder se reintenta al instante. Tras tres derrotas se ofrece Acústico.
- Un paso delegado con `si` no trae pelea.
- Si las notas suenan corridas, ajustá «Retardo del audio».

### El barrio

Se juega al atardecer; después de la primera pista cae la noche, con lluvia y
faroles. Hay una calle con café, kiosco, disquería, el edificio de Mora, parada
y plaza, y **10 hallazgos** (casetes, libros, volantes de su banda, Lobo de
Chapa) que se juntan y quedan en el Registro (`K`).

### El sonido

Música y efectos originales sintetizados con Web Audio (`engine/audio.js`); los
temas son datos en `content/songs.js`. Sin archivos de audio.

## Arquitectura

```text
frontend/src/
  main.jsx, App.jsx        entrada, título, final y ajustes
  game/GameCanvas.jsx      bucle: input, estado, transiciones y render
  game/engine/shell.js     intérprete puro de la terminal simulada
  game/engine/session.js   objetivos, lecciones, práctica, pistas y NORA
  game/engine/fight.js     pelea: esquive, dash, riff y vida
  game/engine/audio.js     música y efectos sintetizados
  game/engine/             estado, condiciones, efectos, diálogos, NPCs,
                           interacciones, decisiones y guardado
  game/content/terminals/  archivos y objetivos de cada computadora
  game/content/lessons.js  recuerdos, lecciones y prácticas
  game/content/            comandos, historia, misión, objetos, decisiones
  game/scenes/             barrio, cafeteria, depto
  game/render/             mundo, terminal y piezas de interfaz
  game/art/                atlas y primitivas de dibujo
tools/generate_game_art.py genera el atlas y la portada desde cero
tools/art_*.py             paleta, personajes, escenarios y NORA
```

El contenido es data-driven. `checkCondition` y `applyEffects` son los puntos que
mutan la partida a partir de datos. El arte es procedural: para cambiarlo, editá
el generador y volvé a ejecutarlo; nunca el PNG a mano.

El guardado usa una ranura en `localStorage` (`sin-sugerencias/save/v2`, formato
versión 6; las partidas anteriores se descartan). La historia completa, con el
final, está en `docs/historia.md`.

## Verificación

Desde `frontend/`: `npm test`, `npm run lint`, `npm run build`.
