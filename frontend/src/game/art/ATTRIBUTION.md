# Arte del juego

Todo el arte de *Vaciamiento* es original y procedural. No hay packs externos ni
imágenes de terceros.

- El atlas `frontend/src/assets/tiles/sin-sugerencias.png` se genera con
  `python3 tools/generate_game_art.py` desde cero (formas, colores y ruido).
- La metadata de cada frame (`col`, `row`, `cols`, `rows`, `w`, `h`) vive en
  `gameArt.js` / `gameArt.json` y se regenera junto con el atlas.
- Si cambiás un dibujo, editá el generador y volvé a ejecutarlo: nunca edites el
  PNG a mano.
