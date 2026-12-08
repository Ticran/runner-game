# Vaciamiento · Recordar cómo programar

## Contexto
Hasta vos te trabaste en la terminal, sobre todo con `rm`: no quedaba claro qué borrar ni por qué. Tu idea lo resuelve desde la historia: **Lee va recordando cómo programar, y al final del juego descubre que creó todo**.

## Historia (tus decisiones)
- Lee **delegó tanto que olvidó** lo que sabía. No hubo accidente.
- El capítulo 1 enseña **terminal**; los siguientes suman leer y corregir código, y al final modificar a NORA.
- La revelación llega **al final del juego**. El capítulo 1 solo deja sospechas.

**Sospechas del capítulo 1** (propuesta mía):
- NORA sabe cómo trabajás: «Siempre empezabas por `pwd`».
- La nota de Mora: «escondí algo como me enseñaste».
- Los dedos se acuerdan antes que la cabeza.
- El historial muestra que NORA se activó desde tu teléfono.

## Los recuerdos
Cada uno es una escena corta (con el estilo del cartel de capítulo) y después su lección.

| Qué lo despierta | Recordás | El recuerdo |
|---|---|---|
| Iris te sirve «lo de siempre» | `pwd`, `ls`, `cd`, `cat` | Te sentabas ahí con una laptop |
| La frase en el banco | `grep` | Buscabas cosas en registros enormes |
| La nota de Mora | `ls -a`, `history` | Le enseñaste a esconder archivos |
| Iris, cuando ya sabés la verdad | `rm` | «Decías que ningún programa se queda con una llave que no le puedas sacar. La de NORA es un archivo, en `permisos`.» |

Un comando que todavía no recordaste no funciona, y la terminal te da una idea de dónde buscar el recuerdo. `man`, `pista` y `ayuda` funcionan siempre. NORA (`si`) puede usar cualquiera.

## Cómo se aprende cada comando
1. **Lección:** qué hace en palabras simples, las partes de la línea señaladas y un ejemplo. `J` o `man` la repiten.
2. **Práctica** en archivos de mentira, sin NORA ni ataques, para `grep`, `ls -a`, `history` y `rm`. `saltar` la omite. Para los cuatro básicos, la práctica son los primeros objetivos, que no tienen ataques.
3. **Investigación**, con ayuda a mano.

## Que nunca quede duda de qué hacer
- Cada objetivo nuevo se anuncia en la salida, además de arriba.
- El objetivo dice **qué** y **dónde**. El último: «Cortá a NORA: borrá `mensajes.permiso`, en la carpeta `permisos`. O escribí `dejar`.»
- **`pista`** (gratis, de a una): dónde mirar → forma del comando → línea exacta.
- **Mapa de carpetas** con «estás acá» y ★ en la del objetivo. En celular, la ruta actual arriba.
- Paso nuevo de la misión: «Contale a Iris lo que encontraste», con flecha guía.

## Cómo se construye
- **Nuevo `content/lessons.js`:** recuerdos, lecciones y ejercicios.
- `engine/shell.js`: bloquear comandos no recordados; el mismo intérprete corre la práctica.
- `engine/session.js`: lección → práctica → objetivo; `pista`.
- `content/terminals/mora.js`: objetivos, pistas, carpetas y líneas de NORA.
- `render/terminal.js` (lección, práctica, mapa) y `render/world.js` (escena de recuerdo, cuaderno `J`).
- `GameCanvas.jsx`, `scenes/barrio.js`, `scenes/cafeteria.js`, `content/quests.js`, `content/story.js`.
- `engine/state.js`: `SAVE_VERSION` 4; **las partidas guardadas actuales se descartan**.
- `README.md` y `AGENTS.md` actualizados, y la idea completa de la historia anotada en `docs/`. Sin commits ni dependencias.

## Queda a mi criterio
Textos de recuerdos y lecciones, archivos de práctica y pistas.

## Verificación
1. `npm test` con casos nuevos: comando bloqueado, lección y práctica, `saltar`, `pista` en tres niveles, `rm` bloqueado hasta hablar con Iris, y que ningún orden trabe la partida.
2. `npm run lint` y `npm run build`.
3. Recorrido en Chrome, escritorio y celular, con capturas de cada lección.
4. Que lo juegue alguien que no sepa de terminal, sin explicaciones.
