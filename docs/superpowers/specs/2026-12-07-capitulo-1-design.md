# Vaciamiento · Diseño del nuevo capítulo 1

## Contexto y objetivo
Vaciamiento es el prototipo de un juego más grande. Lo que tiene que quedar es **la historia y las decisiones**, con el tema de la **dependencia de la IA**. El combate nace de tu idea: aprender a usar la terminal. Hoy no se entiende qué hacer, el combate es flojo, la historia no engancha y se ve pobre. Además, ganar atacando a NORA, VIGIL o ECHO traba la partida.

**Meta:** unos 15 minutos jugables donde alguien que nunca usó una terminal quiera saber qué pasó con Mora y termine sabiendo usar comandos reales.

## Alcance
**Entra:** historia nueva del capítulo 1, terminal simulada, objetivos claros, fin de capítulo con gancho.
**No entra (siguientes tandas):** capítulos 2 a 4, rediseño del arte, música y sonido, pipes, `ps`, `kill`, `chmod`, `diff`.
**Sería un fracaso si:** se siente como un tutorial con historia pegada, se puede trabar, o se avanza copiando sin entender.

## Enfoques considerados (elegiste A)
- **A. Terminal de verdad:** investigar con comandos reales; la IA te tienta a delegar. Enseña más y une combate con historia. Es el cambio más grande.
- **B. Comandos reales + esquive:** más tensión, enseña menos.
- **C. Renombrar comandos:** barato, mejora poco.

Historia elegida: la hermana, con el giro "fuiste vos" más adelante.

## Historia (propuesta mía: corregí lo que quieras)
Personajes: **Lee**, **Mora** (su hermana, ausente), **NORA** (el asistente) e **Iris** (la del café, que no delega). Néstor y Ramiro quedan como vecinos con pocas líneas o salen.

| Momento | Qué pasa | Qué aprendés |
|---|---|---|
| 1. El mensaje | Mora contesta al instante y "recuerda" algo que nunca pasó | Moverte, hablar |
| 2. El café | Iris: hace tres meses que Mora no viene. Te da un cuaderno | El cuaderno como ayuda |
| 3. El depto de Mora | Su computadora sigue prendida | `pwd`, `ls`, `cd`, `cat` |
| 4. La pista en papel | En el barrio encontrás una frase que solo Mora usaba | Explorar sirve para la terminal |
| 5. Contra NORA | Buscás cuándo dejó de escribir ella; NORA te frena y te ofrece resumirlo | `grep`, `ls -a`, `history` |
| 6. La decisión | Cortar a NORA, o dejarla contestando porque duele menos | `rm` |
| Gancho | El registro muestra que NORA se activó desde el dispositivo de Lee | |

## La terminal
- **Pantalla completa** con el objetivo actual siempre visible y los comentarios de NORA aparte.
- **Archivos virtuales** definidos como datos. No ejecuta nada real: sin `eval`, red ni sistema.
- **Errores que enseñan**, por ejemplo: `cat: chats es una carpeta. Probá "cd chats" y después "ls".`
- **Dos tipos de ayuda:**
  - `man <comando>` y el cuaderno de Iris explican, y son gratis.
  - NORA lo hace por vos y sube **Dependencia**.
- **Dependencia (0 a 5):** cambia lo que dice NORA, el texto del final y, en capítulos futuros, el desenlace.
- **NORA se acepta escribiendo `si`.** Cambio respecto del boceto: `Tab` queda para autocompletar, como en una terminal real.
- **Sin derrota ni bloqueos:** podés salir y volver, el estado se guarda, y los objetivos se cumplen por cualquier camino válido.
- **`rm`** pide confirmación y solo puede borrar lo que el capítulo permite.
- **Celular:** botones para comandos y nombres de archivo.

## Claridad fuera de la terminal
- El objetivo del HUD dice **qué** hacer y **dónde**.
- Marca visible sobre la persona u objeto que sigue.
- El diario (`J`) lista los comandos aprendidos con un ejemplo.
- Un solo recorrido principal, sin teletransportes al completar misiones.

## Cómo se construye (decisiones mías)
- **Nuevo `engine/shell.js`:** funciones puras (estado + texto → salida + eventos), testeables sin navegador.
- **Nuevo `content/terminals/`:** archivos, objetivos, pistas y líneas de NORA.
- **Se reutiliza:** `checkCondition` y `applyEffects` (`engine/conditions.js`, `engine/effects.js`), diálogos (`engine/messages.js`), decisiones (`engine/decisions.js`), `defineScene` y `content/sceneBits.js`, `render/ui.js`.
- **Se adapta:**
  - `GameCanvas.jsx`: `sanitizeCommand` y las teclas deben aceptar `. / - _` y comillas.
  - `render/combat.js`: pasa a ser la pantalla de terminal.
  - `TouchControls.jsx`, `content/quests.js`, `content/story.js`.
  - `engine/state.js`: `SAVE_VERSION` 3, así que las partidas viejas se descartan.
- **Escenas:** `barrio` y `cafeteria` se reescriben; el depto de Mora es nuevo y usa el arte actual.
- **Se quita:** el combate viejo y las escenas `patio`, `oficina`, `avenida` y `nucleo`. Siguen en el historial de git (commit `1da570b`).
- **Se conserva:** los `data-*`, `endingParagraphs`, `endingDetail`, "FIN · Has completado el juego." y "Volver a jugar".
- **Se actualiza:** `README.md` y `AGENTS.md`. Los scripts `cdp-*.mjs` que menciona no están en `/tmp/opencode`, así que no puedo correrlos.
- **Sin commits:** los hacés vos.

## Queda a criterio de la implementación
Textos exactos, nombres de archivos de Mora, pistas escalonadas, disposición del depto.

## Verificación
1. Tests de `shell.js` con `node --test` (sin dependencias nuevas): cada comando, cada error y que no se pueda escapar del sistema virtual.
2. `npm run lint` y `npm run build`.
3. Recorrer el capítulo en el navegador, en escritorio y tamaño celular: sin usar NORA, usándola siempre, saliendo a mitad de la terminal, y guardando y cargando.
4. Que vos o alguien que no use terminal lo juegue sin que le expliquen nada.

## Después de tu aprobación
Escribo el plan de implementación paso a paso (superpowers:writing-plans) antes de tocar el código.
