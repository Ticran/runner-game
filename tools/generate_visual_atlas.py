#!/usr/bin/env python3
"""Genera el atlas derivado usado por el juego.

Parte del atlas Kenney RPG Urban ya remapeado (`rpg-urban-warm.png`, 27x18
celdas de 16 px) y agrega filas nuevas con:

- protagonista: 4 direcciones x 3 frames, recolorizado y con guitarra;
- 5 NPCs: 4 direcciones x 2 frames con paletas diferenciadas;
- 2 enemigos tecnologicos: composites de 3x3 celdas, 2 frames cada uno.

El PNG original del pack nunca se modifica. La salida conserva el mismo numero
de columnas (27) para que `drawAtlasTile` siga funcionando sin cambios.
"""

from __future__ import annotations

import json
from collections import OrderedDict
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend/src/assets/tiles/rpg-urban-warm.png"
META_JS = ROOT / "frontend/src/game/art/spriteFrames.js"
META_JSON = ROOT / "frontend/src/game/art/spriteFrames.json"

TILE = 16
COLS = 27
BASE_ROWS = 18
BASE_IDS = BASE_ROWS * COLS  # 486

base = Image.open(OUT).convert("RGBA")
# Recortar a las 18 filas originales hace que el generador sea idempotente:
# puede ejecutarse varias veces sin duplicar los frames derivados.
base = base.crop((0, 0, COLS * TILE, BASE_ROWS * TILE))


def cell(tile_id: int) -> Image.Image:
    col, row = tile_id % COLS, tile_id // COLS
    return base.crop((col * TILE, row * TILE, (col + 1) * TILE, (row + 1) * TILE))


def recolored(tile_id: int, swaps: dict[tuple[int, int, int], tuple[int, int, int]]) -> Image.Image:
    img = cell(tile_id).copy()
    pix = img.load()
    for y in range(TILE):
        for x in range(TILE):
            r, g, b, a = pix[x, y]
            if a and (r, g, b) in swaps:
                nr, ng, nb = swaps[(r, g, b)]
                pix[x, y] = (nr, ng, nb, a)
    return img


def add_guitar(img: Image.Image, facing: str) -> Image.Image:
    img = img.copy()
    d = ImageDraw.Draw(img)
    outline = (36, 43, 49, 255)
    wood = (141, 103, 70, 255)
    light = (184, 174, 157, 255)
    if facing == "up":
        d.line([(5, 12), (11, 6)], fill=wood, width=2)
        d.point((5, 12), fill=outline)
        d.point((11, 6), fill=outline)
        return img
    shift = -1 if facing == "left" else 1 if facing == "right" else 0
    body = [(4 + shift, 11), (9 + shift, 10), (10 + shift, 12), (9 + shift, 14), (5 + shift, 14), (4 + shift, 13)]
    d.polygon([(x, y + 1) for x, y in body], fill=outline)
    d.polygon(body, fill=wood)
    d.line([(7 + shift, 10), (12 + shift, 5)], fill=wood, width=2)
    d.line([(6 + shift, 12), (9 + shift, 12)], fill=light, width=1)
    return img


# Paletas de los personajes del juego, aproximadas al atlas ya remapeado.
CHAR_SWAPS = {
    "player": {
        (141, 103, 70): (47, 58, 64),    # camisa naranja -> ropa oscura
        (192, 138, 82): (138, 79, 70),   # brillo -> bufanda metalera
        (99, 59, 54): (36, 43, 49),      # detalle -> negro
    },
    "nestor": {
        (141, 103, 70): (107, 123, 112),
        (192, 138, 82): (211, 188, 121),
        (93, 68, 50): (141, 135, 122),
    },
    "ramiro": {
        (75, 100, 83): (119, 121, 135),
        (51, 71, 59): (93, 95, 106),
        (179, 155, 125): (192, 138, 82),
    },
    "mora": {
        (59, 66, 71): (110, 154, 151),
        (93, 95, 106): (138, 106, 84),
        (75, 100, 83): (110, 154, 151),
        (51, 71, 59): (91, 91, 84),
    },
    "vigilante": {
        (138, 79, 70): (92, 110, 131),
        (125, 120, 109): (192, 138, 82),
        (141, 135, 122): (236, 229, 214),
    },
    "paseante": {
        (125, 120, 109): (141, 82, 115),
        (141, 135, 122): (154, 150, 160),
        (59, 66, 71): (93, 95, 106),
        (75, 100, 83): (110, 154, 151),
    },
}

# Base de cada set: col23=izquierda, col24=frente, col25=espalda, col26=derecha.
CHAR_BASES = {
    "player": {"left": 428, "down": 429, "up": 430, "right": 431},
    "nestor": {"left": 266, "down": 267, "up": 268, "right": 269},
    "ramiro": {"left": 23, "down": 24, "up": 25, "right": 26},
    "mora": {"left": 185, "down": 186, "up": 187, "right": 188},
    "vigilante": {"left": 104, "down": 105, "up": 106, "right": 107},
    "paseante": {"left": 347, "down": 348, "up": 349, "right": 350},
}
DIRECTION_ORDER = ["left", "down", "up", "right"]


def enemy_echo(frame: int) -> Image.Image:
    out = Image.new("RGBA", (48, 48))
    face = recolored(186, {
        (160, 106, 76): (75, 61, 85),
        (99, 59, 54): (185, 143, 168),
        (59, 66, 71): (43, 49, 53),
    })
    side = recolored(185, {
        (160, 106, 76): (75, 61, 85),
        (99, 59, 54): (185, 143, 168),
    })
    layout = [408, 411, 408, 270, None, 411, 408, 411, 408]
    for k, tile_id in enumerate(layout):
        if tile_id is not None:
            out.paste(cell(tile_id), ((k % 3) * TILE, (k // 3) * TILE))
    dx = frame % 2
    out.paste(side, (16, 16))
    out.paste(face, (16 + dx, 16))
    d = ImageDraw.Draw(out)
    eye = (242, 217, 155, 255)
    d.rectangle((20 + dx, 27, 25 + dx, 30), fill=eye)
    d.rectangle((28 + dx, 27, 33 + dx, 30), fill=eye)
    d.rectangle((22 + dx, 18, 30 + dx, 19), fill=(185, 143, 168, 255))
    return out


def enemy_core(frame: int) -> Image.Image:
    out = Image.new("RGBA", (48, 48))
    layout = [378, 379, 378, 387, 412, 388, 406, 414, 407]
    for k, tile_id in enumerate(layout):
        out.paste(cell(tile_id), ((k % 3) * TILE, (k // 3) * TILE))
    d = ImageDraw.Draw(out)
    glow = (201, 244, 229, 255) if frame == 0 else (111, 211, 196, 255)
    d.rectangle((20, 20, 27, 27), fill=(59, 66, 71, 255))
    d.rectangle((21, 21, 26, 26), fill=glow)
    d.rectangle((23, 23, 24, 24), fill=(236, 229, 214, 255))
    for x, y in [(14, 14), (32, 14), (14, 32), (32, 32)]:
        d.rectangle((x, y, x + 1, y + 1), fill=glow)
    return out


pending: list[tuple[str, Image.Image, int, int]] = []


def queue(name: str, img: Image.Image, foot: int) -> None:
    pending.append((name, img, img.width // TILE, img.height // TILE))
    # foot se guarda aparte abajo para no ensuciar la tupla; ver FOOT_OVERRIDE.
    FOOT[name] = foot


FOOT: dict[str, int] = {}

# 12 frames del protagonista: idle + dos pasos por direccion.
for direction in DIRECTION_ORDER:
    for frame, row_offset in enumerate((0, 27, 54)):
        img = recolored(CHAR_BASES["player"][direction] + row_offset, CHAR_SWAPS["player"])
        if frame == 0:
            img = add_guitar(img, direction)
        queue(f"player.{direction}.{frame}", img, TILE)

# NPCs: idle + un paso por direccion ( suficiente para caminar alternando ).
NPC_KEYS = {
    "nestor": "npc-guarda",
    "ramiro": "npc-mensajero",
    "mora": "npc-tecnico",
    "vigilante": "npc-vigilante",
    "paseante": "npc-paseante",
}
for key in NPC_KEYS:
    for direction in DIRECTION_ORDER:
        for frame, row_offset in enumerate((0, 27)):
            img = recolored(CHAR_BASES[key][direction] + row_offset, CHAR_SWAPS[key])
            queue(f"{key}.{direction}.{frame}", img, TILE)

for frame in range(2):
    queue(f"enemy.echo.{frame}", enemy_echo(frame), 48)
    queue(f"enemy.core.{frame}", enemy_core(frame), 48)

total_cells = sum(cols * rows for _, _, cols, rows in pending)
rows_needed = (BASE_IDS + total_cells + COLS - 1) // COLS
out = Image.new("RGBA", (COLS * TILE, rows_needed * TILE))
out.paste(base, (0, 0))

meta: "OrderedDict[str, dict]" = OrderedDict()
next_id = BASE_IDS
for name, img, cols, rows in pending:
    ids = []
    for ty in range(rows):
        for tx in range(cols):
            tile = img.crop((tx * TILE, ty * TILE, (tx + 1) * TILE, (ty + 1) * TILE))
            col, row = next_id % COLS, next_id // COLS
            out.paste(tile, (col * TILE, row * TILE))
            ids.append(next_id)
            next_id += 1
    meta[name] = {"ids": ids, "cols": cols, "rows": rows, "foot": FOOT[name]}

out.save(OUT, optimize=True)

meta.update({
    "__atlas": {"cols": COLS, "tile": TILE, "rows": rows_needed, "firstId": BASE_IDS, "lastId": next_id - 1},
    "__npcIds": NPC_KEYS,
})

payload = json.dumps(meta, indent=2, ensure_ascii=False)
META_JS.write_text(
    "// Generado por tools/generate_visual_atlas.py. No editar a mano.\n"
    "export const SPRITE_FRAMES = " + payload + ";\n",
    encoding="utf-8",
)
META_JSON.write_text(payload + "\n", encoding="utf-8")

print("OUT", OUT, out.size)
print("FRAMES", len([k for k in meta if not k.startswith("__")]))
print("CELLS", total_cells, "IDS", BASE_IDS, next_id - 1)
