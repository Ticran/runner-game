#!/usr/bin/env python3
"""Genera todo el arte del juego, sin recursos externos y de forma determinista.

Escribe el atlas (PNG + metadata JS) y la imagen del título. Las piezas del
exterior salen dos veces: de atardecer (`nombre`) y de noche (`nombre@night`).

Uso: python3 tools/generate_game_art.py
"""

from __future__ import annotations

import json
from collections import OrderedDict
from pathlib import Path

from PIL import Image

import art_nora
import art_people
import art_world
from art_base import night

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "frontend/src/assets/tiles/sin-sugerencias.png"
TITLE = ROOT / "frontend/src/assets/title.png"
META_JS = ROOT / "frontend/src/game/art/gameArt.js"
META_JSON = ROOT / "frontend/src/game/art/gameArt.json"

TILE = 16
COLS = 32

meta: "OrderedDict[str, dict]" = OrderedDict()
occupied: "set[tuple[int, int]]" = set()
pieces: "list[tuple[str, Image.Image]]" = []


def add(name: str, image: Image.Image) -> None:
    """Reserva el primer rectángulo libre de celdas para la pieza."""
    cols = -(-image.width // TILE)
    rows = -(-image.height // TILE)
    row = 0
    while True:
        for col in range(COLS - cols + 1):
            cells = {(col + dx, row + dy) for dx in range(cols) for dy in range(rows)}
            if not cells & occupied:
                occupied.update(cells)
                meta[name] = {"col": col, "row": row, "cols": cols, "rows": rows, "w": image.width, "h": image.height}
                pieces.append((name, image))
                return
        row += 1


def outdoor(name: str, image: Image.Image) -> None:
    add(name, image)
    add(f"{name}@night", night(image))


for kind in ("walk", "road", "road_line", "curb", "plaza", "grass"):
    outdoor(f"g.{kind}", art_world.ground(kind))
for kind in ("planks", "boards", "checker", "rug"):
    add(f"g.{kind}", art_world.ground(kind))
for name, image in art_world.facades().items():
    outdoor(name, image)
for kind in ("cafe", "depto"):
    add(f"w.{kind}", art_world.wall_tile(kind))
add("w.window", art_world.wall_window(False))
add("w.window@night", art_world.wall_window(True))
for name, image in art_world.objects().items():
    outdoor(name, image)

for key in art_people.PEOPLE:
    for direction in art_people.DIRECTIONS:
        for frame in range(3):
            add(f"hero.{key}.{direction}.{frame}", art_people.sprite(key, direction, frame))
    add(f"portrait.{key}", art_people.portrait(key))
for frame in range(2):
    add(f"dog.{frame}", art_people.dog(frame))
    add(f"enemy.nora.{frame}", art_nora.agent_sprite("nora", frame))
add("portrait.nora", art_nora.portrait_agent("nora"))

rows = max(row for _, row in occupied) + 1
sheet = Image.new("RGBA", (COLS * TILE, rows * TILE), (0, 0, 0, 0))
for name, image in pieces:
    sheet.paste(image, (meta[name]["col"] * TILE, meta[name]["row"] * TILE))

meta["__atlas"] = {"tile": TILE, "cols": COLS, "rows": rows, "width": sheet.width, "height": sheet.height,
                   "cells": len(occupied)}

sheet.save(OUT, optimize=True)
art_world.title_art(art_people.sprite("lee", "right", 0)).save(TITLE, optimize=True)
payload = json.dumps(meta, indent=2, ensure_ascii=False)
META_JS.write_text("// Generado por tools/generate_game_art.py. No editar a mano.\n"
                   "export const GAME_ART = " + payload + ";\n", encoding="utf-8")
META_JSON.write_text(payload + "\n", encoding="utf-8")
print("ATLAS", sheet.size, "piezas", len(pieces))
