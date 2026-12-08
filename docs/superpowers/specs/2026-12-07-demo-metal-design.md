# Vaciamiento · Demo completa metalera

## Contexto
La demo actual se entiende, pero las peleas son muy fáciles, no entretiene lo suficiente, no tiene sonido y el protagonista no tiene identidad. Objetivo: **una demo de 20 a 30 minutos, completa, difícil, con música y atractiva**, en compu y celular por igual.

## Decisiones tuyas
Capítulo 1 + recital · esquivar y contraatacar con riffs · NORA le componía los temas · música original sintetizada · metalero clásico · introvertido, obsesivo, desconfiado, lector · el jugador elige el nombre (vacío = Lee) · NORA la escribió él, olvidó de a poco y se dejó migas.

## Historia
- **Él:** guitarrista de **Lobo de Chapa**. Escucha Hermética y Black Sabbath; lee *El lobo estepario*, *La metamorfosis*, *Werther*. Nada le salía como quería, así que escribió a NORA para que lo corrigiera. Solo confiaba en lo que había hecho él.
- **El olvido:** primero NORA corregía, después componía, después contestaba. Cuando notó que se olvidaba, se dejó **migas**: notas en márgenes de sus libros, claves escondidas en sus riffs.
- **Personajes (pocos):** Mora (hermana, dibujaba los volantes; fue la primera en decir «ese tema no es tuyo»), el Tano (baterista, lo que está por perder), Iris, NORA.
- **Revelación:** la demo termina con la sospecha fuerte, sin confirmar que él la creó.

| Acto | Dónde | Qué pasa |
|---|---|---|
| 1 | Su pieza (nuevo) | Guitarra con polvo, libros, esta noche hay recital y «NORA ya tiene la lista». Mensaje raro de Mora. |
| 2 | Barrio y café | Iris: recuerda los comandos básicos. |
| 3 | Sala de ensayo (nuevo) | El Tano lo encara. Primer riff propio (enseña a tocar). |
| 4 | Depto de Mora | La investigación, con un archivo con clave cuya respuesta está en una miga. |
| 5 | Su pieza e Iris | El margen de su libro y el recuerdo de `rm`. |
| 6 | El recital (nuevo) | NORA toma el sonido. Pelea final en tres fases. Cortarla: tocás tu tema, imperfecto. Dejarla: suena perfecto y no es tuyo. |

## Peleas (lo que más cambia)
Cada pelea alterna dos momentos hasta vaciar la barra de NORA:
1. **Esquivar:** movimiento libre con **dash** (Espacio / botón). Filas y columnas, notas que cruzan, ataques que te siguen, amagues y ondas; avisos mucho más cortos que los de hoy.
2. **Riff:** notas que caen en tres carriles (`J K L` / tres botones), al ritmo de la música. Cuanto mejor tocás, más daño; si fallás, NORA aguanta y vuelve a atacar.
- Tres niveles: **Acústico**, **Eléctrico** (por defecto, claramente más difícil que hoy) y **Distorsión**.
- Perder permite reintentar al instante. Tras varias derrotas se *ofrece* bajar el nivel, no se baja solo.
- `si` sigue evitando la pelea y sube la Dependencia; con mucha, en el recital sabés menos notas.
- La terminal sigue sin reloj y con sus lecciones y pistas.

## Música (original, Web Audio)
Guitarra distorsionada, bajo y batería sintetizados: tema de título, barrio, ensayo, pelea y recital. Los temas son datos y las notas del riff salen de ellos. Volumen, silencio y ajuste de retardo en Opciones. Sin temas, letras, logos ni tapas de bandas reales; solo se las nombra.

## Arte (procedural)
- Protagonista nuevo: pelo largo negro, remera negra, jean chupín, zapatillas de bota, guitarra a la espalda; más grande, con más cuadros de animación y retratos con gestos.
- Paleta negra y ocre con rojo; violeta solo para NORA. Sombras, luces, humo, afiches, amplificadores.
- Pantalla de título propia, barra de objetivo compacta y retratos grandes en diálogos (absorbe las etapas visuales pendientes).

## Qué se pierde o cambia
El esquive de tres filas, el aspecto actual de Lee, la bajada automática de dificultad, que perder te saque de la computadora y **las partidas guardadas** (`SAVE_VERSION` 5).

## Etapas (cada una queda jugable y verificada)
1. **Pelea y sonido:** `engine/fight.js` (rehecho), nuevo `engine/audio.js`, `content/songs.js`, `render/terminal.js`, `GameCanvas.jsx`, `TouchControls.jsx`, `engine/save.js`. **Parás, jugás y me decís si la dificultad está bien.**
2. **Personaje y arte:** `tools/generate_game_art.py`, `art/`, `render/`, escenas actuales.
3. **Nombre e historia:** ingreso del nombre en `App.jsx` (2 a 12 letras), `{nombre}` en textos y en la máquina de Mora (`content/terminals/mora.js` pasa a armarse con el nombre), pieza, ensayo, migas y archivo con clave; `quests.js`, `lessons.js`, `story.js`.
4. **Recital y finales**, pantalla de título.
5. **Pulido:** `README.md`, `AGENTS.md`, `docs/historia.md`, recorrido completo.

Se reutiliza: `checkCondition`/`applyEffects`, recuerdos y lecciones, `engine/messages.js`, `defineScene` y `sceneBits`. Sin commits ni dependencias nuevas.

## Verificación
- `npm test` (esquive, dash, juicio del ritmo, temas y notas coherentes, nombres raros, ningún orden traba la partida), `npm run lint`, `npm run build`.
- Recorrido en Chrome, compu y celular emulado, con capturas.
- **No puedo oír ni sentir el ritmo:** la música, el retardo y la dificultad los tenés que probar vos, idealmente en un celular real.

## Necesito de vos
Un commit de lo actual antes de empezar y probar la etapa 1.
