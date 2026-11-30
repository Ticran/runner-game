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
    if cols > COLS or rows > ROWS:
        raise RuntimeError("Objeto más grande que el atlas")
    # Los objetos multi-celda no pueden empezar cerca del borde derecho: la
    # fila se rellena para que el rectángulo no se corte ni pise al vecino.
    col = cursor % COLS
    if col + cols > COLS:
        cursor += COLS - col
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
tile("floor.sidewalk", SIDEWALK, [SIDEWALK_2, SIDEWALK_3], 21, 0.45, SIDEWALK_3)
tile("floor.sidewalk2", SIDEWALK_2, [SIDEWALK, SIDEWALK_3], 22, 0.4, SIDEWALK_3)
tile("floor.wood", WOOD, [WOOD_LIGHT, WOOD_DARK], 31, 0.28, WOOD_DARK)
tile("floor.wood2", WOOD_DARK, [WOOD, WOOD_LIGHT], 32, 0.24, INK_SOFT)
tile("floor.tile", rgb("#6c6c66"), [rgb("#7b7b73"), rgb("#5b5b56")], 41, 0.35, rgb("#4c4c48"))
tile("floor.road", rgb("#242c32"), [rgb("#2d353b"), rgb("#1d2429")], 61, 0.25)
tile("floor.tech", rgb("#172630"), [rgb("#1f3440"), rgb("#12202a")], 71, 0.32)
tile("floor.tech2", rgb("#1d3440"), [rgb("#274a55"), rgb("#162832")], 72, 0.34)
tile("floor.metal", STEEL_DARK, [STEEL, STEEL_LIGHT], 81, 0.28, INK)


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
def panel(d, x, y, w, h, fill, top=None, bottom=None, edge=INK):
    r(d, x, y, w, h, edge)
    r(d, x + 1, y + 1, w - 2, h - 2, fill)
    if top:
        r(d, x + 1, y + 1, w - 2, 1, top)
    if bottom:
        r(d, x + 1, y + h - 2, w - 2, 1, bottom)


def scanlines(d, x, y, w, h, color, step=3):
    for yy in range(y, y + h, step):
        d.line((x, yy, x + w - 1, yy), fill=color)


# ---------------------------------------------------------------------------
# Objetos
# ---------------------------------------------------------------------------

img = alloc("prop.barrel")
d = ImageDraw.Draw(img)
r(d, 2, 2, 12, 13, INK)
r(d, 3, 3, 10, 12, WOOD)
r(d, 3, 3, 10, 2, WOOD_LIGHT)
for x in (5, 8, 11):
    d.line((x, 5, x, 14), fill=WOOD_DARK)
r(d, 3, 5, 10, 2, STEEL_DARK)
r(d, 3, 11, 10, 2, STEEL_DARK)
r(d, 4, 6, 2, 4, WOOD_LIGHT)
r(d, 9, 7, 2, 3, WOOD_LIGHT)
commit("prop.barrel", img)


img = alloc("prop.chair")
d = ImageDraw.Draw(img)
r(d, 4, 1, 8, 8, INK)
r(d, 5, 2, 6, 5, WOOD)
r(d, 6, 3, 4, 1, WOOD_LIGHT)
r(d, 3, 9, 10, 3, INK)
r(d, 4, 9, 8, 2, WOOD_LIGHT)
r(d, 4, 12, 2, 3, WOOD_DARK)
r(d, 10, 12, 2, 3, WOOD_DARK)
commit("prop.chair", img)


img = alloc("prop.bench", 3, 1)
d = ImageDraw.Draw(img)
r(d, 1, 4, 46, 4, INK)
r(d, 2, 4, 44, 2, WOOD_LIGHT)
r(d, 2, 7, 44, 1, WOOD)
r(d, 4, 8, 2, 6, STEEL_DARK)
r(d, 42, 8, 2, 6, STEEL_DARK)
d.line((10, 10, 26, 10), fill=WOOD)
d.line((12, 11, 22, 11), fill=WOOD_LIGHT)
commit("prop.bench", img)


img = alloc("prop.terminal")
d = ImageDraw.Draw(img)
r(d, 2, 1, 12, 14, INK)
r(d, 3, 2, 10, 8, STEEL_DARK)
r(d, 4, 3, 8, 6, rgb("#17313b"))
r(d, 5, 4, 6, 1, CYAN)
r(d, 5, 6, 4, 1, CYAN_DARK)
r(d, 5, 8, 6, 1, CYAN_DARK)
r(d, 3, 10, 10, 1, STEEL)
r(d, 4, 11, 8, 2, STEEL_LIGHT)
d.line((5, 12, 8, 12), fill=STEEL_DARK)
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
r(d, 6, 1, 4, 6, STEEL_DARK)
r(d, 2, 7, 12, 6, INK)
r(d, 3, 8, 10, 4, STEEL)
r(d, 5, 9, 5, 3, rgb("#17313b"))
p(d, 6, 9, ALERT)
p(d, 9, 10, ALERT_DARK)
d.line((8, 1, 13, 0), fill=STEEL)
r(d, 12, 4, 2, 2, ALERT)
commit("prop.camera", img)

img = alloc("prop.plant")
d = ImageDraw.Draw(img)
r(d, 4, 10, 8, 5, INK)
r(d, 5, 10, 6, 4, BRICK)
r(d, 5, 10, 6, 1, BRICK_LIGHT)
for x, y in ((3, 8), (6, 5), (9, 8), (11, 4), (7, 2), (4, 4)):
    r(d, x, y, 3, 4, TEAL_DARK)
    p(d, x + 1, y + 1, TEAL_LIGHT)
commit("prop.plant", img)

img = alloc("prop.box")
d = ImageDraw.Draw(img)
r(d, 2, 4, 12, 10, INK)
r(d, 3, 5, 10, 8, WOOD)
r(d, 3, 5, 10, 1, WOOD_LIGHT)
r(d, 7, 5, 2, 8, WOOD_DARK)
r(d, 3, 8, 10, 1, WOOD_DARK)
r(d, 5, 7, 2, 2, PAPER)
commit("prop.box", img)

img = alloc("prop.poster")
d = ImageDraw.Draw(img)
r(d, 1, 1, 14, 14, INK)
r(d, 2, 2, 12, 12, PAPER)
r(d, 3, 3, 10, 4, SCARF)
r(d, 4, 4, 4, 1, CREAM)
r(d, 3, 8, 10, 1, INK_SOFT)
r(d, 3, 10, 8, 1, INK_SOFT)
r(d, 3, 12, 6, 1, INK_SOFT)
commit("prop.poster", img)

img = alloc("prop.pipe")
d = ImageDraw.Draw(img)
r(d, 0, 6, 16, 4, INK)
r(d, 0, 7, 16, 2, STEEL)
r(d, 4, 5, 2, 6, STEEL_DARK)
r(d, 11, 5, 2, 6, STEEL_DARK)
r(d, 7, 6, 3, 1, STEEL_LIGHT)
commit("prop.pipe", img)





img = alloc("prop.barrier")
d = ImageDraw.Draw(img)
for x in range(0, 16, 4):
    r(d, x, 3, 3, 9, ALERT if x % 8 == 0 else CREAM)
r(d, 0, 6, 16, 2, STEEL_DARK)
r(d, 0, 11, 16, 1, INK)
commit("prop.barrier", img)

img = alloc("prop.hologram")
d = ImageDraw.Draw(img)
r(d, 5, 2, 6, 12, CYAN_DARK)
r(d, 6, 3, 4, 10, rgb("#2f6d73"))
d.line((7, 5, 9, 5), fill=CYAN_LIGHT)
d.line((7, 8, 9, 8), fill=CYAN)
d.line((7, 11, 9, 11), fill=CYAN)
r(d, 3, 14, 10, 1, CYAN_DARK)
p(d, 7, 1, CYAN_LIGHT)
commit("prop.hologram", img)

# --- Puertas -------------------------------------------------------------
def door_tile(name, tech=False):
    img = alloc(name, 1, 2)
    d = ImageDraw.Draw(img)
    r(d, 1, 0, 14, 32, INK)
    base = STEEL_DARK if tech else WOOD_DARK
    face = STEEL if tech else WOOD
    r(d, 2, 1, 12, 30, base)
    r(d, 3, 2, 10, 28, face)
    if tech:
        r(d, 4, 4, 8, 7, rgb("#17313b"))
        d.line((5, 5, 10, 5), fill=CYAN)
        d.line((5, 7, 9, 7), fill=CYAN_DARK)
        r(d, 4, 15, 8, 1, STEEL_LIGHT)
        r(d, 4, 18, 8, 1, STEEL_DARK)
        r(d, 10, 22, 2, 3, LAMP)
        r(d, 4, 27, 8, 1, STEEL_LIGHT)
    else:
        r(d, 4, 3, 8, 9, rgb("#5c3f2c"))
        r(d, 5, 4, 6, 7, WOOD_LIGHT)
        r(d, 4, 15, 8, 9, rgb("#5c3f2c"))
        r(d, 5, 16, 6, 7, WOOD)
        r(d, 10, 20, 2, 2, LAMP)
        d.line((5, 17, 9, 17), fill=WOOD_DARK)
    r(d, 0, 31, 16, 1, INK_SOFT)
    commit(name, img)


door_tile("prop.door_wood")
door_tile("prop.door_tech", True)

# --- Cafetería -----------------------------------------------------------
img = alloc("prop.counter", 3, 2)
d = ImageDraw.Draw(img)
r(d, 0, 0, 48, 32, INK)
r(d, 1, 1, 46, 6, WOOD_LIGHT)
r(d, 1, 1, 46, 1, rgb("#c49a6c"))
r(d, 1, 7, 46, 1, WOOD_DARK)
r(d, 1, 8, 46, 23, WOOD)
r(d, 1, 8, 46, 1, rgb("#8a6242"))
for x in (15, 33):
    d.line((x, 9, x, 29), fill=WOOD_DARK)
r(d, 1, 29, 46, 2, WOOD_DARK)
r(d, 1, 30, 46, 1, INK_SOFT)
# Máquina de café en la tapa izquierda
r(d, 3, 2, 10, 6, INK)
r(d, 4, 2, 8, 4, STEEL)
r(d, 5, 3, 4, 2, STEEL_LIGHT)
r(d, 9, 4, 2, 1, ALERT)
r(d, 5, 6, 2, 1, CREAM)
# Tazas y cucharas en la tapa derecha
r(d, 36, 3, 3, 2, CREAM)
p(d, 39, 4, CREAM)
r(d, 40, 3, 2, 2, CREAM)
d.line((36, 5, 42, 5), fill=STEEL_LIGHT)
# Taburetes del lado del cliente
r(d, 6, 25, 5, 2, WOOD_LIGHT)
r(d, 7, 27, 1, 3, STEEL_DARK)
r(d, 9, 27, 1, 3, STEEL_DARK)
commit("prop.counter", img)

img = alloc("prop.cafe_table", 2, 1)
d = ImageDraw.Draw(img)
r(d, 1, 3, 30, 8, INK)
r(d, 2, 4, 28, 5, WOOD_LIGHT)
r(d, 2, 9, 28, 1, WOOD)
r(d, 5, 11, 2, 4, WOOD_DARK)
r(d, 25, 11, 2, 4, WOOD_DARK)
r(d, 6, 5, 4, 2, CREAM)
p(d, 10, 6, CREAM)
r(d, 16, 4, 8, 5, PAPER)
d.line((17, 5, 22, 5), fill=PAPER_DARK)
d.line((17, 7, 21, 7), fill=PAPER_DARK)
p(d, 24, 6, SCARF)
commit("prop.cafe_table", img)

img = alloc("prop.newspapers")
d = ImageDraw.Draw(img)
r(d, 1, 6, 14, 9, INK)
r(d, 2, 7, 12, 6, PAPER)
r(d, 3, 8, 5, 1, INK_SOFT)
r(d, 3, 10, 8, 1, INK_SOFT)
r(d, 3, 12, 6, 1, INK_SOFT)
r(d, 3, 3, 10, 4, PAPER_DARK)
r(d, 4, 4, 7, 1, INK_SOFT)
r(d, 9, 6, 4, 1, SCARF)
commit("prop.newspapers", img)

img = alloc("prop.handwritten_note")
d = ImageDraw.Draw(img)
r(d, 3, 2, 10, 12, INK)
r(d, 4, 3, 8, 10, PAPER)
d.line((5, 5, 10, 5), fill=INK_SOFT)
d.line((5, 7, 11, 7), fill=INK_SOFT)
d.line((5, 9, 9, 9), fill=SCARF)
d.line((5, 11, 10, 11), fill=INK_SOFT)
r(d, 7, 1, 2, 2, SCARF)
commit("prop.handwritten_note", img)

# --- Barrio --------------------------------------------------------------
img = alloc("prop.kiosk", 4, 3)
d = ImageDraw.Draw(img)
r(d, 0, 0, 64, 48, INK)
r(d, 1, 1, 62, 44, WOOD_DARK)
# Toldo a rayas
for i in range(0, 60, 6):
    r(d, 2 + i, 2, 5, 7, SCARF if (i // 6) % 2 == 0 else CREAM)
r(d, 2, 8, 60, 1, INK)
# Vitrina y estantes
r(d, 3, 10, 40, 24, rgb("#20383c"))
for y in (14, 20, 26):
    r(d, 4, y, 38, 1, WOOD_LIGHT)
for x, y, c in ((5, 11, PAPER), (8, 11, SCARF), (11, 11, TEAL_LIGHT),
                (5, 17, BRICK_LIGHT), (8, 17, PAPER), (11, 17, TEAL_LIGHT),
                (5, 23, PAPER), (9, 23, SCARF), (13, 23, PAPER)):
    r(d, x, y, 2, 3, c)
# Mostrador y balanza
r(d, 3, 34, 58, 4, WOOD_LIGHT)
r(d, 3, 38, 58, 7, WOOD)
r(d, 46, 28, 10, 6, INK)
r(d, 47, 29, 8, 4, STEEL)
r(d, 49, 30, 4, 1, STEEL_LIGHT)
r(d, 50, 33, 2, 1, LAMP)
r(d, 16, 36, 4, 2, PAPER)
r(d, 25, 36, 3, 2, CREAM)
# Patas
r(d, 4, 44, 2, 3, INK)
r(d, 58, 44, 2, 3, INK)
commit("prop.kiosk", img)

img = alloc("prop.notice_pole", 1, 4)
d = ImageDraw.Draw(img)
r(d, 7, 4, 2, 60, INK)
r(d, 7, 4, 1, 60, STEEL_LIGHT)
r(d, 5, 62, 6, 2, STEEL_DARK)
r(d, 3, 18, 10, 14, INK)
r(d, 4, 19, 8, 12, MAGENTA)
r(d, 5, 21, 6, 1, MAGENTA_DARK)
r(d, 5, 23, 4, 1, CREAM)
r(d, 5, 25, 6, 1, MAGENTA_DARK)
r(d, 5, 27, 3, 1, CREAM)
r(d, 4, 36, 8, 10, INK)
r(d, 5, 37, 6, 8, PAPER)
r(d, 6, 39, 4, 1, INK_SOFT)
r(d, 6, 41, 3, 1, INK_SOFT)
commit("prop.notice_pole", img)

img = alloc("prop.streetlamp", 1, 4)
d = ImageDraw.Draw(img)
r(d, 7, 14, 2, 50, INK)
r(d, 7, 14, 1, 50, STEEL_LIGHT)
r(d, 5, 62, 6, 2, STEEL_DARK)
r(d, 4, 12, 8, 2, INK)
r(d, 2, 4, 12, 8, INK)
r(d, 3, 5, 10, 5, LAMP)
r(d, 4, 5, 8, 2, LAMP_LIGHT)
p(d, 2, 6, LAMP_LIGHT)
p(d, 13, 6, LAMP_LIGHT)
r(d, 4, 10, 8, 1, STEEL_DARK)
commit("prop.streetlamp", img)

img = alloc("prop.street_sign", 1, 4)
d = ImageDraw.Draw(img)
r(d, 7, 20, 2, 44, INK)
r(d, 7, 20, 1, 44, STEEL_LIGHT)
r(d, 5, 62, 6, 2, STEEL_DARK)
r(d, 1, 2, 14, 18, INK)
r(d, 2, 3, 12, 16, TEAL_DARK)
r(d, 3, 5, 10, 1, CYAN)
r(d, 3, 8, 7, 1, CREAM)
r(d, 3, 11, 9, 1, DIM)
r(d, 3, 14, 5, 1, ALERT)
commit("prop.street_sign", img)

img = alloc("prop.public_panel", 2, 3)
d = ImageDraw.Draw(img)
r(d, 2, 1, 28, 46, INK)
r(d, 3, 2, 26, 44, STEEL_DARK)
r(d, 3, 2, 26, 2, STEEL_LIGHT)
# Pantalla con "0 gestiones"
r(d, 5, 6, 22, 18, rgb("#101c22"))
r(d, 6, 7, 20, 16, rgb("#17313b"))
r(d, 8, 9, 4, 4, CYAN)
r(d, 15, 10, 9, 1, CYAN_DARK)
r(d, 15, 13, 7, 1, CYAN_DARK)
r(d, 8, 16, 16, 1, STEEL_LIGHT)
# Ranura para la pegatina
r(d, 6, 28, 20, 6, STEEL)
r(d, 7, 29, 18, 4, rgb("#101c22"))
r(d, 16, 31, 8, 1, MAGENTA)
# Botonera y base
for x in (6, 11, 16, 21):
    r(d, x, 37, 3, 3, CYAN_DARK if x % 2 else LAMP)
r(d, 4, 43, 24, 2, STEEL)
r(d, 6, 45, 20, 1, INK_SOFT)
commit("prop.public_panel", img)

# --- Mostrador / Patio ---------------------------------------------------
img = alloc("prop.nora_booth", 3, 3)
d = ImageDraw.Draw(img)
r(d, 2, 1, 44, 46, INK)
r(d, 3, 2, 42, 44, STEEL_DARK)
r(d, 3, 2, 42, 2, STEEL_LIGHT)
r(d, 8, 6, 32, 24, rgb("#1b2f3a"))
r(d, 10, 8, 28, 20, MAGENTA_DARK)
r(d, 12, 10, 24, 16, rgb("#2f6d73"))
r(d, 17, 15, 4, 4, CYAN_LIGHT)
r(d, 23, 15, 4, 4, CYAN_LIGHT)
d.line((19, 22, 27, 22), fill=CYAN)
d.line((21, 24, 25, 24), fill=CYAN)
r(d, 5, 33, 38, 11, STEEL)
r(d, 6, 34, 36, 9, rgb("#17313b"))
for x in (10, 18, 26, 34):
    r(d, x, 36, 4, 2, CYAN_DARK)
r(d, 20, 40, 8, 1, MAGENTA)
r(d, 21, 42, 6, 1, DIM)
r(d, 4, 45, 40, 2, INK_SOFT)
commit("prop.nora_booth", img)

img = alloc("prop.archive_cabinet", 2, 3)
d = ImageDraw.Draw(img)
r(d, 2, 1, 28, 46, INK)
r(d, 3, 2, 26, 44, STEEL_DARK)
for y in (5, 17, 29):
    r(d, 4, y, 24, 10, STEEL)
    r(d, 5, y + 1, 22, 8, rgb("#3d4d56"))
    r(d, 12, y + 4, 8, 1, STEEL_LIGHT)
    r(d, 9, y + 2, 2, 2, LAMP)
    r(d, 9, y + 6, 2, 2, LAMP)
# Cajón abierto con papeles
r(d, 4, 40, 24, 6, INK)
r(d, 5, 41, 22, 4, STEEL_LIGHT)
for x in (7, 12, 17, 21):
    r(d, x, 40, 3, 2, PAPER)
commit("prop.archive_cabinet", img)

img = alloc("prop.charging_panel", 2, 3)
d = ImageDraw.Draw(img)
r(d, 2, 1, 28, 46, INK)
r(d, 3, 2, 26, 44, STEEL_DARK)
r(d, 5, 4, 22, 16, rgb("#17313b"))
r(d, 7, 7, 18, 2, CYAN)
r(d, 7, 11, 12, 2, CYAN_DARK)
r(d, 7, 15, 16, 2, CYAN_DARK)
r(d, 6, 24, 20, 2, STEEL_LIGHT)
r(d, 9, 26, 14, 5, INK)
r(d, 11, 27, 10, 3, LAMP)
r(d, 12, 27, 2, 3, CREAM)
r(d, 6, 36, 20, 2, STEEL_LIGHT)
r(d, 8, 39, 4, 4, ALERT)
r(d, 14, 39, 4, 4, CYAN)
r(d, 20, 39, 4, 4, LAMP)
commit("prop.charging_panel", img)

# --- Oficina -------------------------------------------------------------
img = alloc("prop.mora_desk", 3, 2)
d = ImageDraw.Draw(img)
r(d, 1, 12, 46, 4, INK)
r(d, 2, 13, 44, 2, WOOD_LIGHT)
r(d, 2, 16, 44, 10, WOOD)
r(d, 4, 26, 2, 5, WOOD_DARK)
r(d, 42, 26, 2, 5, WOOD_DARK)
# Monitor
r(d, 6, 2, 18, 12, INK)
r(d, 7, 3, 16, 9, STEEL_DARK)
r(d, 8, 4, 14, 7, rgb("#17313b"))
r(d, 9, 5, 10, 1, CYAN)
r(d, 9, 7, 7, 1, CYAN_DARK)
r(d, 13, 14, 4, 2, STEEL)
r(d, 26, 8, 10, 6, PAPER)
d.line((27, 9, 34, 9), fill=PAPER_DARK)
d.line((27, 11, 32, 11), fill=PAPER_DARK)
r(d, 38, 6, 3, 6, LAMP)
r(d, 37, 12, 5, 1, STEEL_DARK)
commit("prop.mora_desk", img)

img = alloc("prop.drawer", 2, 1)
d = ImageDraw.Draw(img)
r(d, 1, 3, 30, 12, INK)
r(d, 2, 4, 28, 4, STEEL_DARK)
r(d, 2, 8, 28, 6, STEEL)
r(d, 3, 9, 26, 4, rgb("#3d4d56"))
r(d, 12, 10, 8, 1, PAPER)
r(d, 5, 10, 6, 1, LAMP)
p(d, 15, 12, PAPER_DARK)
commit("prop.drawer", img)

# --- Avenida -------------------------------------------------------------
img = alloc("prop.vigil_booth", 3, 4)
d = ImageDraw.Draw(img)
r(d, 2, 2, 44, 62, INK)
r(d, 3, 3, 42, 60, STEEL_DARK)
r(d, 3, 3, 42, 3, STEEL_LIGHT)
r(d, 7, 9, 34, 24, rgb("#101c22"))
r(d, 8, 10, 32, 22, rgb("#17313b"))
r(d, 10, 12, 28, 1, CYAN_DARK)
r(d, 10, 15, 20, 1, CYAN_DARK)
r(d, 10, 18, 24, 1, CYAN_DARK)
# Ojo de cámara
r(d, 16, 24, 16, 6, INK)
r(d, 17, 25, 14, 4, STEEL)
r(d, 21, 25, 6, 4, ALERT_DARK)
r(d, 23, 26, 2, 2, ALERT)
# Consola inferior
r(d, 5, 38, 38, 16, STEEL)
r(d, 6, 39, 36, 14, rgb("#17313b"))
for x, c in ((8, CYAN), (16, LAMP), (24, ALERT), (32, CYAN)):
    r(d, x, 42, 4, 3, c)
    r(d, x, 47, 4, 1, STEEL_LIGHT)
r(d, 24, 52, 4, 8, STEEL_DARK)
r(d, 25, 60, 2, 3, INK)
r(d, 20, 5, 8, 2, INK)
r(d, 23, 3, 2, 2, ALERT)
commit("prop.vigil_booth", img)

img = alloc("prop.eco_booth", 3, 4)
d = ImageDraw.Draw(img)
r(d, 3, 1, 42, 62, INK)
r(d, 4, 2, 40, 60, STEEL_DARK)
r(d, 4, 2, 40, 2, CYAN_DARK)
r(d, 8, 6, 32, 38, rgb("#2a6b6b"))
r(d, 9, 7, 30, 36, rgb("#17313b"))
# Silueta-espejo
r(d, 18, 14, 12, 16, CYAN_DARK)
r(d, 16, 18, 4, 8, CYAN)
r(d, 28, 18, 4, 8, CYAN)
r(d, 21, 18, 6, 6, rgb("#477d86"))
r(d, 22, 19, 2, 2, CYAN_LIGHT)
r(d, 23, 30, 2, 8, CYAN_DARK)
r(d, 14, 46, 20, 2, CYAN)
r(d, 17, 49, 14, 2, CYAN_DARK)
r(d, 12, 54, 24, 4, STEEL)
r(d, 5, 58, 38, 3, INK_SOFT)
commit("prop.eco_booth", img)

img = alloc("prop.core_gate", 3, 5)
d = ImageDraw.Draw(img)
r(d, 2, 1, 44, 78, INK)
r(d, 3, 2, 42, 76, STEEL_DARK)
r(d, 3, 2, 42, 2, STEEL_LIGHT)
r(d, 5, 5, 38, 68, rgb("#172630"))
r(d, 6, 6, 36, 66, rgb("#101c22"))
d.line((24, 6, 24, 71), fill=CYAN_DARK)
d.line((23, 6, 23, 71), fill=rgb("#12202a"))
for y in (14, 26, 38, 50):
    r(d, 9, y, 12, 1, CYAN_DARK)
    r(d, 27, y, 12, 1, CYAN_DARK)
r(d, 17, 30, 14, 6, INK)
r(d, 18, 31, 12, 4, CYAN)
r(d, 21, 32, 2, 2, CYAN_LIGHT)
r(d, 27, 32, 2, 2, CYAN_LIGHT)
r(d, 6, 74, 36, 2, INK_SOFT)
commit("prop.core_gate", img)

img = alloc("prop.vending_empty", 3, 2)
d = ImageDraw.Draw(img)
r(d, 1, 1, 46, 30, INK)
r(d, 2, 2, 44, 28, STEEL_DARK)
r(d, 4, 4, 30, 20, rgb("#17313b"))
for y in (8, 13, 18):
    r(d, 5, y, 28, 1, STEEL)
r(d, 36, 5, 8, 6, rgb("#101c22"))
r(d, 37, 6, 6, 2, ALERT)
r(d, 37, 9, 4, 1, DIM)
r(d, 6, 25, 12, 3, INK)
r(d, 7, 26, 10, 1, STEEL_LIGHT)
r(d, 34, 22, 8, 6, INK)
r(d, 35, 23, 6, 2, LAMP)
commit("prop.vending_empty", img)

img = alloc("prop.dry_fountain", 3, 2)
d = ImageDraw.Draw(img)
r(d, 1, 14, 46, 14, INK)
r(d, 2, 15, 44, 12, STEEL_DARK)
r(d, 3, 16, 42, 8, rgb("#386068"))
r(d, 4, 17, 40, 6, rgb("#2b4a52"))
d.line((8, 20, 14, 20), fill=rgb("#5b8d8c"))
d.line((30, 18, 38, 18), fill=rgb("#5b8d8c"))
r(d, 18, 6, 12, 12, INK)
r(d, 19, 7, 10, 10, BRICK)
r(d, 19, 7, 10, 1, BRICK_LIGHT)
r(d, 21, 4, 6, 5, TEAL_DARK)
p(d, 22, 3, TEAL_LIGHT)
p(d, 25, 2, TEAL_LIGHT)
r(d, 2, 27, 44, 2, INK_SOFT)
commit("prop.dry_fountain", img)

# --- Núcleo --------------------------------------------------------------
img = alloc("prop.core_console", 3, 2)
d = ImageDraw.Draw(img)
r(d, 0, 0, 48, 32, INK)
r(d, 1, 1, 46, 29, STEEL_DARK)
r(d, 1, 1, 46, 1, STEEL_LIGHT)
r(d, 3, 4, 10, 12, rgb("#17313b"))
r(d, 4, 5, 8, 9, CYAN_DARK)
r(d, 5, 6, 6, 1, CYAN)
r(d, 5, 8, 4, 1, CYAN_DARK)
r(d, 5, 10, 6, 1, CYAN_DARK)
r(d, 35, 4, 10, 12, rgb("#17313b"))
r(d, 36, 5, 8, 9, MAGENTA_DARK)
r(d, 37, 7, 6, 1, MAGENTA)
r(d, 37, 10, 4, 1, MAGENTA)
r(d, 4, 20, 40, 1, STEEL_LIGHT)
for x in (6, 13, 20, 27, 34):
    r(d, x, 23, 4, 2, CYAN_DARK if x % 2 else STEEL_LIGHT)
r(d, 14, 27, 20, 2, CYAN)
commit("prop.core_console", img)

img = alloc("prop.pedestal_big", 2, 3)
d = ImageDraw.Draw(img)
r(d, 6, 12, 20, 34, INK)
r(d, 7, 13, 18, 32, STEEL_DARK)
r(d, 5, 10, 22, 4, STEEL)
r(d, 8, 5, 16, 6, INK)
r(d, 9, 6, 14, 4, rgb("#2a6b6b"))
r(d, 12, 2, 8, 4, CYAN_DARK)
r(d, 14, 1, 4, 2, CYAN_LIGHT)
r(d, 9, 18, 14, 1, STEEL_LIGHT)
r(d, 9, 40, 14, 1, INK_SOFT)
commit("prop.pedestal_big", img)

img = alloc("prop.wall_panel", 2, 3)
d = ImageDraw.Draw(img)
r(d, 2, 1, 28, 46, INK)
r(d, 3, 2, 26, 44, STEEL_DARK)
r(d, 3, 2, 26, 2, STEEL_LIGHT)
r(d, 5, 6, 22, 18, rgb("#101c22"))
r(d, 6, 7, 20, 16, rgb("#17313b"))
r(d, 8, 9, 14, 1, CYAN)
r(d, 8, 12, 10, 1, CYAN_DARK)
r(d, 8, 15, 16, 1, CYAN_DARK)
r(d, 8, 18, 12, 1, CYAN_DARK)
r(d, 5, 27, 22, 1, STEEL_LIGHT)
for x in (6, 11, 16, 21):
    r(d, x, 30, 4, 3, LAMP if x % 2 else CYAN_DARK)
r(d, 5, 38, 22, 4, INK)
r(d, 7, 39, 18, 2, STEEL)
commit("prop.wall_panel", img)

# --- Objetos grandes -----------------------------------------------------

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

img = alloc("prop.nucleus", 4, 4)
d = ImageDraw.Draw(img)
cx, cy = 32, 32
for radius, color in ((28, INK), (25, CYAN_DARK), (20, INK), (16, STEEL_DARK)):
    d.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), outline=color, width=2)
for i in range(12):
    import math
    a = i * math.pi / 6
    x = cx + int(math.cos(a) * 24)
    y = cy + int(math.sin(a) * 24)
    r(d, x - 2, y - 2, 4, 4, CYAN if i % 2 else MAGENTA)
r(d, 26, 26, 12, 12, INK)
r(d, 28, 28, 8, 8, CYAN_DARK)
r(d, 30, 30, 4, 4, CYAN_LIGHT)
p(d, 29, 29, CREAM)
commit("prop.nucleus", img)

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
