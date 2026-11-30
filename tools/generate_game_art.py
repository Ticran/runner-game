#!/usr/bin/env python3
"""Genera el atlas original del juego.

No usa el pack anterior ni recursos externos: dibuja, de forma determinista,
un atlas pixel art propio con suelos, paredes, objetos, personajes, retratos,
agentes, effects e iconos de interfaz. El resultado es un unico PNG y un
archivo JS de metadata que el motor consume en tiempo de ejecucion.

Uso: python3 tools/generate_game_art.py
"""

from __future__ import annotations

import json
import random
from collections import OrderedDict
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend/src/assets/tiles/sin-sugerencias.png"
META_JS = ROOT / "frontend/src/game/art/gameArt.js"
META_JSON = ROOT / "frontend/src/game/art/gameArt.json"

TILE = 16
COLS = 32
ROWS = 32
W = COLS * TILE
H = ROWS * TILE

sheet = Image.new("RGBA", (W, H), (0, 0, 0, 0))
meta: "OrderedDict[str, dict]" = OrderedDict()
cursor = 0


def rgb(value: str):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


INK = rgb("#11161b")
INK_SOFT = rgb("#202a31")
ASPHALT = rgb("#333b42")
ASPHALT_2 = rgb("#3b444b")
ASPHALT_3 = rgb("#2b3238")
SIDEWALK = rgb("#8d8575")
SIDEWALK_2 = rgb("#9e9582")
SIDEWALK_3 = rgb("#746d61")
BRICK = rgb("#8b5148")
BRICK_DARK = rgb("#5e3733")
BRICK_LIGHT = rgb("#a46659")
WOOD = rgb("#7a553a")
WOOD_LIGHT = rgb("#a27a52")
WOOD_DARK = rgb("#4d3727")
PAPER = rgb("#d7cbb0")
PAPER_DARK = rgb("#a99c84")
LAMP = rgb("#f2c879")
LAMP_LIGHT = rgb("#ffe3a6")
TEAL = rgb("#3e6f73")
TEAL_DARK = rgb("#285055")
TEAL_LIGHT = rgb("#74a9a5")
SCARF = rgb("#c06a55")
SKIN = rgb("#d8ac87")
SKIN_DARK = rgb("#a87b5e")
HAIR = rgb("#252027")
STEEL = rgb("#5b6972")
STEEL_LIGHT = rgb("#91a0a5")
STEEL_DARK = rgb("#35434c")
CYAN = rgb("#6fd3c4")
CYAN_LIGHT = rgb("#c9f4e5")
CYAN_DARK = rgb("#2a6b6b")
MAGENTA = rgb("#b86fa2")
MAGENTA_DARK = rgb("#6c4368")
ALERT = rgb("#e06b6b")
ALERT_DARK = rgb("#8d3b45")
CREAM = rgb("#ece5d6")
DIM = rgb("#94a3a6")
SHADOW = (10, 14, 18, 90)


def alloc(name: str, cols: int = 1, rows: int = 1) -> Image.Image:
    global cursor
    if cursor + cols * rows > COLS * ROWS:
        raise RuntimeError("Atlas lleno")
    start = cursor
    cursor += cols * rows
    meta[name] = {
        "col": start % COLS,
        "row": start // COLS,
        "cols": cols,
        "rows": rows,
        "w": cols * TILE,
        "h": rows * TILE,
    }
    return Image.new("RGBA", (cols * TILE, rows * TILE), (0, 0, 0, 0))


def commit(name: str, image: Image.Image) -> None:
    info = meta[name]
    sheet.paste(
        image,
        (info["col"] * TILE, info["row"] * TILE),
    )


def r(d, x, y, w, h, color):
    d.rectangle((x, y, x + w - 1, y + h - 1), fill=color)


def p(d, x, y, color):
    d.point((x, y), fill=color)


def outline(d, box, color=INK):
    x1, y1, x2, y2 = box
    d.rectangle((x1, y1, x2, y2), outline=color)


def noise(d, w, h, colors, seed, density=0.35):
    rng = random.Random(seed)
    for y in range(h):
        for x in range(w):
            if rng.random() < density:
                p(d, x, y, rng.choice(colors))


def tile(name, base, flecks, seed, density=0.3, grout=None):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    r(d, 0, 0, TILE, TILE, base)
    noise(d, TILE, TILE, flecks, seed, density)
    if grout:
        d.line((0, TILE - 1, TILE, TILE - 1), fill=grout)
        d.line((TILE - 1, 0, TILE - 1, TILE), fill=grout)
    commit(name, img)


# ---------------------------------------------------------------------------
# Suelos y paredes
# ---------------------------------------------------------------------------
tile("floor.asphalt", ASPHALT, [ASPHALT_2, ASPHALT_3], 11)
tile("floor.asphalt2", ASPHALT_3, [ASPHALT, ASPHALT_2], 12)
tile("floor.sidewalk", SIDEWALK, [SIDEWALK_2, SIDEWALK_3], 21, 0.45, SIDEWALK_3)
tile("floor.sidewalk2", SIDEWALK_2, [SIDEWALK, SIDEWALK_3], 22, 0.4, SIDEWALK_3)
tile("floor.wood", WOOD, [WOOD_LIGHT, WOOD_DARK], 31, 0.28, WOOD_DARK)
tile("floor.wood2", WOOD_DARK, [WOOD, WOOD_LIGHT], 32, 0.24, INK_SOFT)
tile("floor.tile", rgb("#6c6c66"), [rgb("#7b7b73"), rgb("#5b5b56")], 41, 0.35, rgb("#4c4c48"))
tile("floor.rug", rgb("#6b3f47"), [rgb("#8a5357"), rgb("#4c2e37")], 51, 0.5)
tile("floor.road", rgb("#242c32"), [rgb("#2d353b"), rgb("#1d2429")], 61, 0.25)
tile("floor.tech", rgb("#172630"), [rgb("#1f3440"), rgb("#12202a")], 71, 0.32)
tile("floor.tech2", rgb("#1d3440"), [rgb("#274a55"), rgb("#162832")], 72, 0.34)
tile("floor.metal", STEEL_DARK, [STEEL, STEEL_LIGHT], 81, 0.28, INK)
tile("floor.paper", PAPER_DARK, [PAPER, rgb("#8e836e")], 91, 0.3)


def brick(name, dark=False):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    base = BRICK_DARK if dark else BRICK
    r(d, 0, 0, 16, 16, base)
    for row in range(4):
        y = row * 4
        offset = 0 if row % 2 == 0 else 5
        for x in range(-5, 16, 10):
            r(d, x + offset, y, 9, 3, BRICK if not dark else rgb("#6d423c"))
            r(d, x + offset, y + 3, 9, 1, BRICK_LIGHT if not dark else rgb("#803f3a"))
    d.line((0, 15, 16, 15), fill=INK_SOFT)
    commit(name, img)


brick("wall.brick")
brick("wall.brick_dark", True)


def plaster(name, base, line):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 16, 16, base)
    noise(d, 16, 16, [line, rgb("#a79d8b")], 123, 0.12)
    d.line((0, 0, 0, 16), fill=line)
    d.line((0, 15, 16, 15), fill=line)
    d.line((3, 4, 7, 4), fill=line)
    d.line((10, 10, 14, 10), fill=line)
    commit(name, img)


plaster("wall.plaster", rgb("#8e887a"), rgb("#6c665b"))
plaster("wall.plaster_cold", rgb("#5e6c72"), rgb("#435159"))


def tech_wall(name, glow=False):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 16, 16, STEEL_DARK)
    r(d, 1, 1, 14, 14, rgb("#263b47"))
    for y in (2, 6, 10, 14):
        d.line((1, y, 15, y), fill=STEEL)
    for x in (3, 8, 13):
        d.line((x, 1, x, 15), fill=STEEL)
    r(d, 6, 6, 4, 4, CYAN if glow else STEEL)
    r(d, 11, 11, 2, 2, CYAN_LIGHT if glow else STEEL_LIGHT)
    commit(name, img)


tech_wall("wall.tech")
tech_wall("wall.tech_lit", True)


def window_tile(name, warm=True):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 16, 16, BRICK_DARK if warm else STEEL_DARK)
    r(d, 2, 2, 12, 12, INK)
    glow = LAMP_LIGHT if warm else CYAN_LIGHT
    dim = LAMP if warm else CYAN
    r(d, 3, 3, 10, 10, glow if warm else dim)
    r(d, 3, 3, 4, 4, dim if warm else CYAN_DARK)
    r(d, 9, 8, 4, 5, dim if warm else CYAN_DARK)
    d.line((8, 2, 8, 14), fill=INK)
    d.line((2, 8, 14, 8), fill=INK)
    d.line((1, 1, 15, 1), fill=BRICK_LIGHT if warm else STEEL)
    commit(name, img)


window_tile("wall.window_warm", True)
window_tile("wall.window_cold", False)


def door_tile(name, tech=False):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 16, 16, INK)
    base = STEEL_DARK if tech else WOOD_DARK
    r(d, 2, 1, 12, 15, base)
    r(d, 3, 2, 10, 13, STEEL if tech else WOOD)
    r(d, 4, 3, 8, 11, rgb("#2b3c43") if tech else rgb("#5c3f2c"))
    r(d, 11, 8, 2, 2, CYAN if tech else LAMP)
    if tech:
        d.line((5, 5, 10, 5), fill=CYAN_DARK)
        d.line((5, 8, 9, 8), fill=CYAN_DARK)
    else:
        d.line((5, 5, 10, 5), fill=WOOD_LIGHT)
    commit(name, img)


door_tile("prop.door_wood")
door_tile("prop.door_tech", True)

# ---------------------------------------------------------------------------
# Objetos
# ---------------------------------------------------------------------------
img = alloc("prop.lamp")
d = ImageDraw.Draw(img)
r(d, 7, 4, 2, 11, STEEL)
r(d, 5, 2, 6, 3, INK)
r(d, 6, 2, 4, 2, LAMP)
r(d, 7, 0, 2, 2, LAMP_LIGHT)
p(d, 4, 3, LAMP_LIGHT)
p(d, 12, 3, LAMP_LIGHT)
commit("prop.lamp", img)

img = alloc("prop.lamp_off")
d = ImageDraw.Draw(img)
r(d, 7, 4, 2, 11, STEEL)
r(d, 5, 2, 6, 3, STEEL_DARK)
r(d, 6, 3, 4, 1, DIM)
commit("prop.lamp_off", img)

img = alloc("prop.crate")
d = ImageDraw.Draw(img)
r(d, 1, 3, 14, 12, INK)
r(d, 2, 4, 12, 10, WOOD)
r(d, 2, 4, 12, 2, WOOD_LIGHT)
d.line((3, 5, 13, 5), fill=WOOD_DARK)
d.line((8, 4, 8, 14), fill=WOOD_DARK)
d.line((2, 9, 14, 9), fill=WOOD_DARK)
p(d, 4, 7, WOOD_LIGHT)
p(d, 11, 12, PAPER_DARK)
commit("prop.crate", img)

img = alloc("prop.barrel")
d = ImageDraw.Draw(img)
r(d, 2, 2, 12, 13, INK)
r(d, 3, 2, 10, 13, STEEL_DARK)
r(d, 3, 4, 10, 2, STEEL)
r(d, 3, 11, 10, 2, STEEL)
r(d, 4, 6, 8, 5, rgb("#6b7b6f"))
d.line((5, 7, 10, 7), fill=rgb("#93a497"))
commit("prop.barrel", img)

img = alloc("prop.table")
d = ImageDraw.Draw(img)
r(d, 1, 5, 14, 7, INK)
r(d, 2, 5, 12, 4, WOOD_LIGHT)
r(d, 2, 9, 12, 2, WOOD)
r(d, 3, 11, 2, 4, WOOD_DARK)
r(d, 11, 11, 2, 4, WOOD_DARK)
r(d, 5, 6, 4, 2, PAPER)
p(d, 10, 7, SCARF)
commit("prop.table", img)

img = alloc("prop.chair")
d = ImageDraw.Draw(img)
r(d, 3, 2, 10, 7, INK)
r(d, 4, 3, 8, 5, WOOD)
r(d, 3, 9, 10, 3, WOOD_LIGHT)
r(d, 4, 12, 2, 3, WOOD_DARK)
r(d, 10, 12, 2, 3, WOOD_DARK)
commit("prop.chair", img)

img = alloc("prop.shelf")
d = ImageDraw.Draw(img)
r(d, 1, 1, 14, 14, INK)
r(d, 2, 2, 12, 12, WOOD_DARK)
for y in (4, 9):
    r(d, 2, y, 12, 1, WOOD_LIGHT)
    for x, c in ((3, SCARF), (5, TEAL_LIGHT), (7, PAPER), (10, BRICK_LIGHT)):
        r(d, x, y - 2, 2, 2, c)
commit("prop.shelf", img)

img = alloc("prop.bench")
d = ImageDraw.Draw(img)
r(d, 1, 7, 14, 4, INK)
r(d, 2, 7, 12, 2, WOOD_LIGHT)
r(d, 2, 9, 12, 2, WOOD)
r(d, 3, 11, 2, 4, STEEL_DARK)
r(d, 11, 11, 2, 4, STEEL_DARK)
commit("prop.bench", img)

img = alloc("prop.sign")
d = ImageDraw.Draw(img)
r(d, 7, 8, 2, 8, STEEL_DARK)
r(d, 1, 1, 14, 9, INK)
r(d, 2, 2, 12, 7, TEAL_DARK)
r(d, 3, 3, 10, 1, CYAN)
r(d, 3, 5, 7, 1, DIM)
r(d, 3, 7, 9, 1, LAMP)
commit("prop.sign", img)

img = alloc("prop.terminal")
d = ImageDraw.Draw(img)
r(d, 2, 1, 12, 14, INK)
r(d, 3, 2, 10, 8, STEEL_DARK)
r(d, 4, 3, 8, 6, rgb("#17313b"))
r(d, 5, 4, 6, 1, CYAN)
r(d, 5, 6, 4, 1, CYAN_DARK)
r(d, 4, 11, 8, 2, STEEL)
r(d, 5, 11, 6, 1, STEEL_LIGHT)
commit("prop.terminal", img)

img = alloc("prop.vent")
d = ImageDraw.Draw(img)
r(d, 1, 1, 14, 14, INK)
r(d, 2, 2, 12, 12, STEEL_DARK)
for y in (3, 6, 9, 12):
    r(d, 3, y, 10, 2, STEEL)
    d.line((4, y + 1, 12, y + 1), fill=STEEL_LIGHT)
commit("prop.vent", img)

img = alloc("prop.camera")
d = ImageDraw.Draw(img)
r(d, 6, 2, 4, 6, STEEL_DARK)
r(d, 3, 7, 10, 6, INK)
r(d, 4, 8, 8, 4, STEEL)
r(d, 6, 9, 4, 2, ALERT)
p(d, 7, 9, CREAM)
d.line((8, 2, 12, 0), fill=STEEL)
commit("prop.camera", img)

img = alloc("prop.plant")
d = ImageDraw.Draw(img)
r(d, 5, 10, 6, 5, INK)
r(d, 6, 10, 4, 4, BRICK)
for x, y in ((4, 8), (6, 6), (8, 8), (10, 5), (7, 3)):
    r(d, x, y, 3, 4, TEAL_DARK)
    p(d, x + 1, y + 1, TEAL_LIGHT)
commit("prop.plant", img)

img = alloc("prop.box")
d = ImageDraw.Draw(img)
r(d, 3, 5, 10, 9, INK)
r(d, 4, 6, 8, 7, PAPER_DARK)
r(d, 5, 7, 6, 4, PAPER)
d.line((8, 6, 8, 13), fill=PAPER_DARK)
r(d, 6, 9, 4, 1, SCARF)
commit("prop.box", img)

img = alloc("prop.poster")
d = ImageDraw.Draw(img)
r(d, 1, 1, 14, 14, INK)
r(d, 2, 2, 12, 12, PAPER)
r(d, 3, 3, 10, 4, SCARF)
r(d, 3, 8, 10, 1, INK_SOFT)
r(d, 3, 10, 8, 1, INK_SOFT)
r(d, 3, 12, 6, 1, INK_SOFT)
commit("prop.poster", img)

img = alloc("prop.record")
d = ImageDraw.Draw(img)
r(d, 1, 3, 14, 10, INK)
r(d, 2, 4, 12, 8, BRICK_DARK)
r(d, 4, 5, 8, 6, PAPER)
r(d, 6, 7, 4, 2, INK)
p(d, 3, 6, LAMP)
commit("prop.record", img)

img = alloc("prop.pipe")
d = ImageDraw.Draw(img)
r(d, 0, 6, 16, 4, INK)
r(d, 0, 7, 16, 2, STEEL)
r(d, 4, 5, 2, 6, STEEL_DARK)
r(d, 11, 5, 2, 6, STEEL_DARK)
commit("prop.pipe", img)

img = alloc("prop.locker")
d = ImageDraw.Draw(img)
r(d, 2, 1, 12, 14, INK)
r(d, 3, 2, 10, 12, STEEL_DARK)
d.line((8, 2, 8, 14), fill=STEEL)
r(d, 6, 7, 1, 2, STEEL_LIGHT)
r(d, 10, 7, 1, 2, STEEL_LIGHT)
commit("prop.locker", img)

img = alloc("prop.mirror")
d = ImageDraw.Draw(img)
r(d, 3, 1, 10, 14, INK)
r(d, 4, 2, 8, 12, CYAN_DARK)
r(d, 5, 3, 6, 9, rgb("#477d86"))
d.line((6, 4, 8, 4), fill=CYAN_LIGHT)
d.line((5, 12, 10, 12), fill=rgb("#2e5b63"))
commit("prop.mirror", img)

img = alloc("prop.console")
d = ImageDraw.Draw(img)
r(d, 1, 2, 14, 12, INK)
r(d, 2, 3, 12, 10, STEEL_DARK)
r(d, 3, 4, 10, 5, rgb("#17313b"))
for x, y, c in ((4, 5, CYAN), (7, 5, LAMP), (10, 5, ALERT)):
    r(d, x, y, 2, 2, c)
for x in (4, 7, 10):
    r(d, x, 10, 2, 1, STEEL_LIGHT)
commit("prop.console", img)

img = alloc("prop.pedestal")
d = ImageDraw.Draw(img)
r(d, 4, 6, 8, 9, INK)
r(d, 5, 7, 6, 7, STEEL_DARK)
r(d, 3, 5, 10, 2, STEEL)
r(d, 7, 3, 2, 2, CYAN_LIGHT)
commit("prop.pedestal", img)

img = alloc("prop.barrier")
d = ImageDraw.Draw(img)
for x in range(0, 16, 4):
    r(d, x, 3, 3, 10, ALERT if x % 8 == 0 else CREAM)
r(d, 0, 6, 16, 2, STEEL_DARK)
commit("prop.barrier", img)

img = alloc("prop.hologram")
d = ImageDraw.Draw(img)
r(d, 4, 2, 8, 12, CYAN_DARK)
r(d, 5, 3, 6, 10, rgb("#2f6d73"))
d.line((6, 5, 10, 5), fill=CYAN_LIGHT)
d.line((6, 8, 9, 8), fill=CYAN)
d.line((6, 11, 10, 11), fill=CYAN)
r(d, 3, 14, 10, 1, CYAN_DARK)
commit("prop.hologram", img)

# Objetos grandes (2x2 celdas)
img = alloc("prop.fountain_big", 2, 2)
d = ImageDraw.Draw(img)
r(d, 4, 8, 24, 20, INK)
r(d, 5, 9, 22, 18, STEEL_DARK)
r(d, 7, 11, 18, 14, rgb("#386068"))
r(d, 10, 13, 12, 10, rgb("#5b8d8c"))
r(d, 13, 6, 6, 14, STEEL)
r(d, 14, 4, 4, 3, STEEL_LIGHT)
for x in (10, 16, 21):
    d.line((x, 14, x, 21), fill=CYAN_LIGHT)
commit("prop.fountain_big", img)

img = alloc("prop.server_rack", 2, 2)
d = ImageDraw.Draw(img)
r(d, 2, 0, 28, 32, INK)
r(d, 3, 1, 26, 30, STEEL_DARK)
for i in range(7):
    y = 3 + i * 4
    r(d, 5, y, 22, 3, STEEL)
    r(d, 6, y + 1, 2, 1, CYAN if i % 2 else ALERT)
    r(d, 10, y + 1, 12, 1, STEEL_LIGHT)
commit("prop.server_rack", img)

img = alloc("prop.nucleus", 3, 3)
d = ImageDraw.Draw(img)
cx, cy = 24, 24
for radius, color in ((21, INK), (18, CYAN_DARK), (14, INK), (11, STEEL_DARK)):
    d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=color, width=2)
for i in range(8):
    import math
    a = i * math.pi / 4
    x = cx + int(math.cos(a) * 17)
    y = cy + int(math.sin(a) * 17)
    r(d, x - 2, y - 2, 4, 4, CYAN if i % 2 else MAGENTA)
r(d, 20, 20, 8, 8, INK)
r(d, 22, 22, 4, 4, CYAN_LIGHT)
commit("prop.nucleus", img)

img = alloc("prop.bed", 2, 1)
d = ImageDraw.Draw(img)
r(d, 1, 5, 30, 10, INK)
r(d, 2, 6, 28, 7, WOOD_DARK)
r(d, 4, 6, 24, 5, rgb("#7f8c8a"))
r(d, 4, 6, 7, 5, PAPER_DARK)
r(d, 13, 7, 15, 2, TEAL_DARK)
commit("prop.bed", img)

# ---------------------------------------------------------------------------
# Personajes
# ---------------------------------------------------------------------------
PEOPLE = {
    "lee": {
        "skin": SKIN, "skin_dark": SKIN_DARK, "hair": HAIR,
        "shirt": rgb("#394b52"), "shirt_dark": rgb("#26363d"),
        "accent": SCARF, "legs": rgb("#343d43"), "mark": "scarf",
    },
    "nestor": {
        "skin": rgb("#c99b76"), "skin_dark": rgb("#9d7255"),
        "hair": rgb("#8b8478"), "shirt": rgb("#748b7c"),
        "shirt_dark": rgb("#4f665b"), "accent": LAMP,
        "legs": rgb("#4a4e49"), "mark": "cap",
    },
    "ramiro": {
        "skin": rgb("#c98f68"), "skin_dark": rgb("#98664a"),
        "hair": rgb("#2f2826"), "shirt": rgb("#6c718a"),
        "shirt_dark": rgb("#484d67"), "accent": rgb("#e0a06f"),
        "legs": rgb("#363b4a"), "mark": "bag",
    },
    "mora": {
        "skin": rgb("#d9b08f"), "skin_dark": rgb("#a87e62"),
        "hair": rgb("#6e4b3b"), "shirt": rgb("#8d6a54"),
        "shirt_dark": rgb("#614a3b"), "accent": CYAN,
        "legs": rgb("#3d4247"), "mark": "headset",
    },
    "iris": {
        "skin": rgb("#d2a17e"), "skin_dark": rgb("#a37356"),
        "hair": rgb("#4a2f36"), "shirt": rgb("#8a4f57"),
        "shirt_dark": rgb("#5e353d"), "accent": LAMP,
        "legs": rgb("#3b353b"), "mark": "apron",
    },
    "sofia": {
        "skin": rgb("#c98f76"), "skin_dark": rgb("#98674f"),
        "hair": rgb("#24242b"), "shirt": rgb("#4d5e7d"),
        "shirt_dark": rgb("#343f5a"), "accent": MAGENTA,
        "legs": rgb("#2e3442"), "mark": "coat",
    },
}

DIRECTIONS = ("down", "left", "right", "up")


def person_sprite(key, direction, frame):
    c = PEOPLE[key]
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # sombra
    d.ellipse((4, 14, 12, 16), fill=SHADOW)
    step = (0, 1, -1)[frame]
    # piernas
    r(d, 5, 10 + max(0, step), 2, 4, INK)
    r(d, 9, 10 + max(0, -step), 2, 4, INK)
    r(d, 5, 10 + max(0, step), 2, 3, c["legs"])
    r(d, 9, 10 + max(0, -step), 2, 3, c["legs"])
    # torso
    r(d, 4, 5, 8, 6, INK)
    r(d, 5, 5, 6, 6, c["shirt"])
    r(d, 5, 5, 6, 1, c["shirt_dark"])
    # brazos
    r(d, 3, 6 + step, 2, 4, INK)
    r(d, 11, 6 - step, 2, 4, INK)
    r(d, 3, 6 + step, 1, 3, c["skin"])
    r(d, 12, 6 - step, 1, 3, c["skin"])
    # cabeza
    r(d, 5, 1, 6, 5, INK)
    r(d, 5, 2, 6, 4, c["skin"])
    # cabello / direccion
    if direction == "up":
        r(d, 5, 1, 6, 4, c["hair"])
        r(d, 6, 3, 4, 1, c["skin_dark"])
    else:
        r(d, 5, 1, 6, 2, c["hair"])
        r(d, 4, 2, 1, 2, c["hair"])
        r(d, 11, 2, 1, 2, c["hair"])
        if direction == "left":
            r(d, 5, 2, 2, 3, c["hair"])
            r(d, 6, 4, 1, 1, INK)
        elif direction == "right":
            r(d, 9, 2, 2, 3, c["hair"])
            r(d, 9, 4, 1, 1, INK)
        else:
            p(d, 6, 4, INK)
            p(d, 9, 4, INK)
            r(d, 7, 5, 2, 1, c["skin_dark"])
    # marca personal
    mark = c["mark"]
    if key == "lee" and direction != "up":
        r(d, 5, 5, 6, 1, c["accent"])
        p(d, 10, 7, c["accent"])
    elif mark == "cap" and direction != "up":
        r(d, 4, 0, 8, 2, c["shirt_dark"])
        r(d, 5, 0, 6, 1, c["accent"])
    elif mark == "bag":
        r(d, 10, 6, 3, 4, c["shirt_dark"])
        r(d, 11, 7, 1, 2, c["accent"])
    elif mark == "headset":
        r(d, 4, 2, 1, 3, c["accent"])
        r(d, 11, 2, 1, 3, c["accent"])
        p(d, 11, 4, CYAN_LIGHT)
    elif mark == "apron":
        r(d, 6, 6, 4, 5, c["accent"])
        r(d, 7, 8, 2, 1, PAPER)
    elif mark == "coat":
        r(d, 4, 5, 1, 6, c["accent"])
        r(d, 11, 5, 1, 6, c["accent"])
    return img


for key in PEOPLE:
    for direction in DIRECTIONS:
        for frame in range(3):
            name = f"char.{key}.{direction}.{frame}"
            alloc(name)
            commit(name, person_sprite(key, direction, frame))

# ---------------------------------------------------------------------------
# Agentes (48x48)
# ---------------------------------------------------------------------------
AGENTS = {
    "nora": {"dark": MAGENTA_DARK, "body": rgb("#6e5576"), "glow": MAGENTA, "eye": LAMP_LIGHT},
    "vigil": {"dark": INK, "body": STEEL_DARK, "glow": ALERT, "eye": CREAM},
    "echo": {"dark": rgb("#24313c"), "body": rgb("#3d5664"), "glow": CYAN, "eye": CYAN_LIGHT},
    "nucleo": {"dark": INK, "body": STEEL_DARK, "glow": CYAN, "eye": CYAN_LIGHT},
}


def agent_sprite(key, frame):
    c = AGENTS[key]
    img = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    sway = 1 if frame else 0
    d.ellipse((8, 38, 40, 47), fill=SHADOW)
    if key == "nora":
        d.ellipse((9, 5 + sway, 39, 39 + sway), outline=c["dark"], width=3)
        d.ellipse((12, 8 + sway, 36, 36 + sway), fill=c["body"])
        for i in range(5):
            x = 14 + i * 5
            d.line((x, 12 + sway, x, 33 + sway), fill=c["dark"])
        d.ellipse((16, 15 + sway, 22, 21 + sway), fill=c["eye"])
        d.ellipse((26, 15 + sway, 32, 21 + sway), fill=c["eye"])
        d.line((19, 28 + sway, 29, 28 + sway), fill=c["glow"])
        r(d, 6, 20, 3, 8, c["glow"])
        r(d, 39, 20, 3, 8, c["glow"])
    elif key == "vigil":
        r(d, 18, 2, 12, 8, c["dark"])
        d.line((24, 2, 36, 0), fill=STEEL)
        r(d, 8, 9 + sway, 32, 31 + sway, c["dark"])
        r(d, 10, 11 + sway, 30, 29 + sway, c["body"])
        d.ellipse((13, 13 + sway, 27, 27 + sway), fill=c["glow"])
        d.ellipse((17, 15 + sway, 23, 21 + sway), fill=c["eye"])
        for x in (30, 34, 38):
            r(d, x, 14 + sway, 2, 12, c["dark"])
            r(d, x, 16 + sway, 1, 8, c["glow"])
        r(d, 12, 31 + sway, 24, 3, c["dark"])
    elif key == "echo":
        d.polygon([(24, 3), (42, 14 + sway), (38, 38), (24, 45 - sway),
                   (10, 38), (6, 14 + sway)], fill=c["dark"])
        d.polygon([(24, 7), (37, 16 + sway), (34, 34), (24, 40),
                   (14, 34), (11, 16 + sway)], fill=c["body"])
        r(d, 14, 16 + sway, 8, 4, c["glow"])
        r(d, 26, 16 + sway, 8, 4, c["glow"])
        r(d, 16, 18 + sway, 4, 2, c["eye"])
        r(d, 28, 18 + sway, 4, 2, c["eye"])
        d.line((18, 28, 30, 28), fill=c["glow"])
        d.line((20, 32, 28, 32), fill=c["dark"])
        for x in (7, 39):
            r(d, x, 20 + sway, 2, 9, c["glow"])
    else:
        for radius, color in ((22, c["dark"]), (18, c["glow"]), (14, c["body"])):
            d.ellipse((24 - radius, 24 - radius + sway,
                       24 + radius, 24 + radius + sway), outline=color, width=3)
        d.ellipse((14, 14 + sway, 34, 34 + sway), fill=c["dark"])
        d.ellipse((18, 18 + sway, 30, 30 + sway), fill=c["glow"])
        r(d, 21, 21 + sway, 6, 6, c["eye"])
        for i in range(8):
            import math
            a = i * math.pi / 4 + (0.2 if frame else 0)
            x = 24 + int(math.cos(a) * 20)
            y = 24 + int(math.sin(a) * 20) + sway
            r(d, x - 2, y - 2, 4, 4, c["glow"] if i % 2 else MAGENTA)
    return img


for key in AGENTS:
    for frame in range(2):
        name = f"enemy.{key}.{frame}"
        alloc(name, 3, 3)
        commit(name, agent_sprite(key, frame))

# ---------------------------------------------------------------------------
# Retratos (32x32)
# ---------------------------------------------------------------------------
def portrait_person(key):
    c = PEOPLE[key]
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 32, 32, rgb("#142029"))
    noise(d, 32, 32, [rgb("#1b2b34"), rgb("#101a21")], 7, 0.3)
    r(d, 6, 8, 20, 20, INK)
    r(d, 7, 10, 18, 17, c["shirt"])
    r(d, 11, 3, 10, 12, INK)
    r(d, 11, 4, 10, 10, c["skin"])
    r(d, 10, 2, 12, 4, c["hair"])
    r(d, 9, 4, 2, 6, c["hair"])
    r(d, 21, 4, 2, 6, c["hair"])
    p(d, 14, 9, INK)
    p(d, 18, 9, INK)
    r(d, 15, 12, 3, 1, c["skin_dark"])
    if c["mark"] == "scarf":
        r(d, 8, 20, 16, 3, c["accent"])
    elif c["mark"] == "headset":
        r(d, 9, 4, 2, 7, c["accent"])
        r(d, 21, 4, 2, 7, c["accent"])
    elif c["mark"] == "apron":
        r(d, 12, 20, 8, 7, c["accent"])
    elif c["mark"] == "coat":
        r(d, 7, 19, 3, 10, c["accent"])
        r(d, 22, 19, 3, 10, c["accent"])
    elif c["mark"] == "bag":
        r(d, 20, 19, 6, 8, c["shirt_dark"])
    elif c["mark"] == "cap":
        r(d, 9, 1, 14, 3, c["shirt_dark"])
    r(d, 0, 29, 32, 3, INK)
    r(d, 2, 30, 28, 1, c["accent"])
    return img


def portrait_agent(key):
    c = AGENTS[key]
    img = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r(d, 0, 0, 32, 32, rgb("#0d1b23"))
    for y in range(0, 32, 4):
        d.line((0, y, 32, y), fill=rgb("#162b35"))
    r(d, 5, 5, 22, 22, c["dark"])
    r(d, 8, 8, 16, 16, c["body"])
    if key == "vigil":
        d.ellipse((11, 11, 21, 21), fill=c["glow"])
        d.ellipse((14, 13, 18, 17), fill=c["eye"])
    elif key == "nora":
        r(d, 11, 13, 4, 3, c["eye"])
        r(d, 17, 13, 4, 3, c["eye"])
        d.line((12, 20, 20, 20), fill=c["glow"])
    elif key == "echo":
        r(d, 10, 13, 6, 3, c["glow"])
        r(d, 16, 13, 6, 3, c["glow"])
        d.line((12, 22, 20, 22), fill=c["eye"])
    else:
        r(d, 12, 12, 8, 8, c["glow"])
        r(d, 14, 14, 4, 4, c["eye"])
    d.line((1, 1, 8, 1), fill=c["glow"])
    d.line((1, 1, 1, 8), fill=c["glow"])
    d.line((31, 31, 24, 31), fill=c["glow"])
    return img


for key in PEOPLE:
    name = f"portrait.{key}"
    alloc(name, 2, 2)
    commit(name, portrait_person(key))
for key in AGENTS:
    name = f"portrait.{key}"
    alloc(name, 2, 2)
    commit(name, portrait_agent(key))

# ---------------------------------------------------------------------------
# Iconos y efectos
# ---------------------------------------------------------------------------
def icon(name, painter):
    img = alloc(name)
    d = ImageDraw.Draw(img)
    painter(d)
    commit(name, img)


icon("ui.heart", lambda d: (
    r(d, 3, 4, 4, 4, ALERT), r(d, 9, 4, 4, 4, ALERT),
    r(d, 4, 8, 8, 3, ALERT), r(d, 6, 11, 4, 2, ALERT), p(d, 7, 13, ALERT)))
icon("ui.alert", lambda d: (
    r(d, 7, 2, 2, 8, ALERT), r(d, 7, 12, 2, 2, ALERT), r(d, 7, 2, 2, 8, CREAM),
    p(d, 7, 4, ALERT)))
icon("ui.key", lambda d: (
    d.ellipse((2, 4, 9, 11), outline=LAMP, width=2),
    d.line((8, 10, 14, 14), fill=LAMP), r(d, 11, 12, 2, 2, LAMP)))
icon("ui.note", lambda d: (
    r(d, 3, 2, 10, 12, INK), r(d, 4, 3, 8, 10, PAPER),
    d.line((5, 6, 11, 6), fill=INK_SOFT), d.line((5, 9, 10, 9), fill=INK_SOFT)))
icon("ui.command", lambda d: (
    r(d, 2, 4, 12, 8, INK), r(d, 3, 5, 10, 6, rgb("#17313b")),
    r(d, 4, 7, 2, 2, CYAN), r(d, 7, 7, 5, 1, CYAN_LIGHT)))
icon("ui.quest", lambda d: (
    r(d, 4, 2, 8, 12, INK), r(d, 5, 3, 6, 10, PAPER),
    r(d, 6, 5, 4, 1, SCARF), r(d, 6, 8, 4, 1, INK_SOFT)))
icon("ui.item", lambda d: (
    r(d, 3, 5, 10, 8, INK), r(d, 4, 6, 8, 6, WOOD),
    d.line((8, 6, 8, 12), fill=WOOD_DARK), r(d, 6, 3, 4, 2, LAMP)))
icon("ui.save", lambda d: (
    r(d, 3, 2, 10, 12, INK), r(d, 4, 3, 8, 10, PAPER),
    r(d, 6, 3, 4, 4, TEAL), r(d, 6, 9, 5, 1, INK_SOFT)))
icon("ui.lock", lambda d: (
    d.ellipse((4, 2, 11, 9), outline=STEEL, width=2),
    r(d, 3, 8, 10, 6, INK), r(d, 4, 9, 8, 4, STEEL), p(d, 7, 11, CYAN)))

icon("fx.spark", lambda d: (
    p(d, 8, 3, CREAM), p(d, 7, 5, LAMP_LIGHT), p(d, 9, 5, LAMP_LIGHT),
    r(d, 8, 7, 1, 6, LAMP), p(d, 5, 9, LAMP_LIGHT), p(d, 11, 9, LAMP_LIGHT)))
icon("fx.glitch", lambda d: (
    r(d, 1, 5, 9, 2, CYAN), r(d, 6, 9, 9, 2, MAGENTA), r(d, 3, 12, 6, 1, ALERT)))
icon("fx.glow", lambda d: (
    r(d, 6, 6, 4, 4, CREAM), r(d, 4, 4, 8, 8, CYAN), r(d, 2, 2, 12, 12, CYAN_DARK)))
icon("fx.danger", lambda d: (
    r(d, 1, 7, 14, 2, ALERT), r(d, 4, 4, 2, 8, ALERT_DARK), r(d, 10, 4, 2, 8, ALERT_DARK)))

meta["__atlas"] = {
    "tile": TILE,
    "cols": COLS,
    "rows": ROWS,
    "width": W,
    "height": H,
    "cells": cursor,
}

sheet.save(OUT, optimize=True)
payload = json.dumps(meta, indent=2, ensure_ascii=False)
META_JS.write_text(
    "// Generado por tools/generate_game_art.py. No editar a mano.\n"
    "export const GAME_ART = " + payload + ";\n",
    encoding="utf-8",
)
META_JSON.write_text(payload + "\n", encoding="utf-8")
print("OUT", OUT, sheet.size)
print("FRAMES", len([key for key in meta if not key.startswith("__")]))
print("CELLS", cursor)
