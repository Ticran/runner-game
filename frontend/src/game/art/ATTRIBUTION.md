# Atribución del arte

## Origen

- Paquete: **RPG Urban Pack 1.0**, Kenney (www.kenney.nl), 2019.
- Archivo original: `Tilemap/tilemap_packed.png` (432×288, 27×18 tiles de 16×16).
- Licencia: **Creative Commons Zero (CC0)**. Uso personal, educativo y comercial; acreditación opcional.
- La licencia original está en `License.txt` dentro del paquete descargado.

## Adaptación incluida en el juego

- `frontend/src/assets/tiles/rpg-urban-warm.png` es un derivado del atlas original.
- No se modificó el PNG descargado.
- Se conservó la grilla de 27×18 celdas de 16×16 y la transparencia.
- Se remapearon los colores del pack a una paleta cálida y apagada alineada con
  `game/config.js`: asfalto `#3b4247`, vereda `#8d877a`, vegetación `#4b6453`,
  ladrillo `#8a4f46`, madera `#8d6746` y agua `#35555a`.
- El mapeo semántico de IDs y la composición del parche están en `tileRoles.json`.

El parche de prueba dibuja 8×4 celdas nativas (128×64 px) sobre el tile lógico
de 32×32 del juego, sin cambiar geometría, colisiones ni datos de escena.

## Uso global en el juego

- `atlas.js` es el único loader: importa el PNG de forma diferida, lo decodifica
  una sola vez y notifica a los dibujantes pendientes. Si falla, se conserva el
  suelo y las entidades procedurales originales.
- `tiles.js` y `tileRoles.json` documentan los IDs opacos por rol (calles,
  veredas, interiores, ladrillo, agua, vegetación y paneles tecnológicos) y la
  asignación de superficies por sector/path de cada escena.
- `worldArt.js` pinta el suelo completo de `prototipo` y `patio` con celdas de
  16 px (2×2 por tile lógico de 32 px), aplica textura de ladrillo/tecnología a
  los muros y textura de agua a fuentes y charcos. Incluye el parche exacto del
  prototipo dentro del suelo global.
- Los personajes principales, NPCs, hitboxes, colisiones, diálogos y combate no
  se modificaron. Los dibujantes procedurales siguen siendo el fallback.

## Personajes, enemigos y UI

- `tools/generate_visual_atlas.py` extiende el mismo PNG derivado con 56 frames
  nuevos: protagonista (4 direcciones × 3 frames), cinco NPCs (4 direcciones ×
  2 frames) y dos enemigos tecnológicos compuestos (2 frames cada uno).
- La metadata exacta está en `spriteFrames.json` / `spriteFrames.js` (generadas,
  no editar a mano). `sprites.js` dibuja esos frames con `drawAtlasTile`, sin
  cargar ninguna imagen adicional.
- El protagonista usa el set F del pack (único con pelo casi negro) recolorizado
  a ropa oscura y con guitarra compuesta a píxel; los NPCs usan los sets A–E con
  paletas diferenciadas y conservan sus marcadores visuales.
- El pack **no incluye** guitarra, robots/enemigos, iconos de HUD, ni sprites de
  daño/proyectil. Los enemigos se arman con paneles/racks tecnológicos y los
  efectos/proyectiles con celdas del propio atlas; no se agregó arte externo.
- Props, fachadas y ventanas usan celdas 16×16 del pack teseladas dentro de los
  rectángulos originales. Alfombras, cables, sigilos y charcos conservan su
  dibujo procedural porque no tienen equivalente inequívoco en el paquete.

### Pendiente conservado a propósito

No existe en los datos un NPC con ID de "dueño de la disquería"; la identidad de
ese espacio se refuerza en el mostrador (`banco-so`), no se agregó un personaje
nuevo para no modificar la cantidad de NPCs. Los efectos de daño y selección son
compuestos pixelados a partir de celdas del atlas, no iconos nuevos.
