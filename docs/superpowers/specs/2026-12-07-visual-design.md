# Vaciamiento · Mejora visual del capítulo 1

## Contexto
El capítulo 1 ya está implementado, pero se ve pobre y el mapa parece chico. Elegiste **ambientar** (no rehacer el arte) con una atmósfera **cálida e inquietante**: un atardecer acogedor donde todo está demasiado ordenado y el violeta de NORA se va colando.

Dos errores heredados explican parte del problema:
- `render/world.js` dibuja `decor` y carteles **antes** que las paredes, así que ventanas, afiches y carteles quedan tapados.
- `alloc()` en `tools/generate_game_art.py` no reserva bien los sprites de varias filas: hay 66 superposiciones (se ve en los retratos).

## Enfoques considerados (elegiste A)
- **A. Cámara, arreglos y ambientación:** mejor resultado por el esfuerzo, mismo estilo pixel.
- **B. Solo cámara y arreglos:** rápido, pero los lugares siguen vacíos.
- **C. Arte nuevo en mayor resolución:** lo más vistoso y largo; mejor cuando la historia esté probada.

## Etapa 1 · Cámara y arreglos
- **Cámara 2×** solo para el mundo: `WORLD_ZOOM = 2` en `engine/config.js`. La usan la cámara (`GameCanvas.jsx`, `updateCamera`), el recorte (`drawEntity`) y las luces (`drawDarkness`). Textos, menús, diálogos y terminal no cambian.
- **Flecha en el borde** cuando el destino queda fuera de pantalla (ampliar `drawTargetMarker`).
- **Orden de dibujo:** pisos → paredes → decorado y carteles → objetos y personajes. La barra del café pasa de pared a objeto para que tape bien.
- **Atlas:** `alloc()` con una grilla de celdas ocupadas, regenerar PNG y metadata, y un test que falle si dos sprites se pisan.

Al terminar te muestro capturas antes de seguir.

## Etapa 2 · Ambientación
- **Paleta:** ocres y ámbar de atardecer; violeta solo en lo que toca NORA (pantallas, carteles, la terminal del barrio).
- **Volumen:** cornisas y zócalos en las fachadas, toldo en el café, sombra bajo objetos y personajes, pisos con menos cuadrícula.
- **Lugares llenos:**
  - Café: estantes, máquina de café, lámparas colgantes, alfombra, cuadros.
  - Departamento: cama, biblioteca, cocina chica, fotos, papeles.
  - Calle: árboles, tachos, buzón, cables, pantallas de NORA.
- **Vida:** ventanas y pantallas que titilan, vapor del café, personajes que respiran, fundido al cambiar de lugar. Con "reducir movimiento" activado en el sistema, no titila nada.

## Etapa 3 · Interfaz
- Objetivo en una barra compacta arriba; el nombre del lugar aparece al entrar y se desvanece.
- Atajos de abajo resumidos a una línea corta.
- Retrato más grande en los diálogos.

## Restricciones
- El arte sigue siendo 100% procedural desde `tools/generate_game_art.py`; el PNG no se edita a mano.
- Los objetos nuevos son decorado **sin colisión**: no cambian recorridos, ids ni partidas guardadas.
- Se conservan los `data-*` del canvas y los textos de `AGENTS.md`.
- Sin dependencias nuevas y sin commits.

## Fuera de esta tanda
Sonido, rediseño de la terminal, personajes en mayor resolución, capítulo 2.

## Queda a mi criterio
Colores exactos, cantidad y ubicación de objetos, velocidad de las animaciones.

## Verificación
1. `npm test` (incluye el test del atlas), `npm run lint`, `npm run build`.
2. Recorrido completo del capítulo en Chrome, escritorio y tamaño celular, con el script que ya usé.
3. Capturas antes y después de cada lugar para que juzgues el resultado.
