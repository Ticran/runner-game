"""Calle, fachadas, interiores y objetos."""

import random

from PIL import Image, ImageDraw

from art_base import (K, K2, K3, GREY, BONE, BONE2, RED, RED2, OCHRE, OCHRE2, WOOD, WOOD_LIGHT, WOOD_DARK,
                      GREEN, GREEN_DARK, BLUE, GLOW, GLOW_DIM, rgb, r, blank, outlined)

# Letras de 3×5 para carteles.
FONT = {
    "A": "010101111101101", "B": "110101110101110", "C": "011100100100011", "D": "110101101101110",
    "E": "111100110100111", "F": "111100110100100", "G": "011100101101011", "H": "101101111101101",
    "I": "111010010010111", "J": "001001001101010", "K": "101101110101101", "L": "100100100100111",
    "M": "101111111101101", "N": "101111111111101", "O": "010101101101010", "P": "110101110100100",
    "R": "110101110110101", "S": "011100010001110", "T": "111010010010010", "U": "101101101101111",
    "V": "101101101101010", "Y": "101101010010010", "Z": "111001010100111", "É": "111100110100111",
    "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "3": "110001010001110",
    " ": "000000000000000",
}


def width_of(text, k=1):
    return len(text) * 4 * k - k


def write(d, x, y, text, color, k=1):
    for ch in text:
        for i, bit in enumerate(FONT.get(ch, FONT[" "])):
            if bit == "1":
                r(d, x + (i % 3) * k, y + (i // 3) * k, k, k, color)
        if ch == "É":
            d.line([(x + k, y - 2), (x + 2 * k, y - 3)], fill=color)
        x += 4 * k


def center(d, x, w, y, text, color, k=1):
    write(d, x + (w - width_of(text, k)) // 2, y, text, color, k)


def speckle(d, w, h, colors, seed, amount):
    rng = random.Random(seed)
    for _ in range(amount):
        r(d, rng.randrange(w), rng.randrange(h), 1, 1, rng.choice(colors))


# --- suelos (32×32) ---------------------------------------------------------
def ground(kind):
    img, d = blank(32, 32)
    if kind == "walk":
        r(d, 0, 0, 32, 32, rgb("#a88066"))
        speckle(d, 32, 32, [rgb("#b28a6e"), rgb("#9c765e")], 1, 90)
        for y in (0, 16):
            d.line([(0, y), (31, y)], fill=rgb("#8e6856"))
        d.line([(8, 0), (8, 15)], fill=rgb("#8e6856"))
        d.line([(24, 16), (24, 31)], fill=rgb("#8e6856"))
    elif kind in ("road", "road_line"):
        r(d, 0, 0, 32, 32, rgb("#54424c"))
        speckle(d, 32, 32, [rgb("#5e4a54"), rgb("#4a3a44")], 2, 130)
        if kind == "road_line":
            r(d, 4, 14, 22, 3, rgb("#c8b490"))
    elif kind == "curb":
        r(d, 0, 0, 32, 8, rgb("#c8ae94"))
        r(d, 0, 5, 32, 3, rgb("#6a5058"))
        d.line([(15, 0), (15, 4)], fill=rgb("#8e6856"))
        img = img.crop((0, 0, 32, 16))
    elif kind == "plaza":
        r(d, 0, 0, 32, 32, rgb("#9a6450"))
        for y in range(0, 32, 8):
            for x in range((y // 8 % 2) * 8 - 8, 32, 16):
                d.rectangle((x, y, x + 15, y + 7), outline=rgb("#825040"))
        speckle(d, 32, 32, [rgb("#a87058")], 3, 40)
    elif kind == "grass":
        r(d, 0, 0, 32, 32, GREEN)
        speckle(d, 32, 32, [GREEN_DARK, rgb("#86864c")], 4, 160)
    elif kind == "planks":
        r(d, 0, 0, 32, 32, WOOD)
        for y in range(0, 32, 8):
            d.line([(0, y), (31, y)], fill=WOOD_DARK)
            x = (y * 5 + 9) % 32
            d.line([(x, y), (x, y + 7)], fill=WOOD_DARK)
        speckle(d, 32, 32, [WOOD_LIGHT, WOOD_DARK], 5, 50)
    elif kind == "boards":
        r(d, 0, 0, 32, 32, rgb("#4c4650"))
        for x in range(0, 32, 8):
            d.line([(x, 0), (x, 31)], fill=rgb("#3c3640"))
        speckle(d, 32, 32, [rgb("#56505a"), rgb("#423c46")], 6, 60)
    elif kind == "checker":
        for y in range(0, 32, 16):
            for x in range(0, 32, 16):
                r(d, x, y, 16, 16, rgb("#d2c4a6") if (x + y) % 32 == 0 else rgb("#7a2a26"))
    elif kind == "rug":
        r(d, 0, 0, 32, 32, rgb("#6e1c22"))
        for y in range(0, 32, 8):
            for x in range(0, 32, 8):
                d.polygon([(x + 4, y + 1), (x + 7, y + 4), (x + 4, y + 7), (x + 1, y + 4)], fill=rgb("#8e2c2c"))
                r(d, x + 4, y + 4, 1, 1, OCHRE2)
    return img


def bricks(d, x, y, w, h, base, joint):
    r(d, x, y, w, h, base)
    for row, top in enumerate(range(y, y + h, 5)):
        d.line([(x, top), (x + w - 1, top)], fill=joint)
        for left in range(x + (row % 2) * 6, x + w, 12):
            d.line([(left, top), (left, min(y + h - 1, top + 4))], fill=joint)


def window(d, x, y, w, h, lit=True):
    r(d, x - 2, y - 2, w + 4, h + 4, K)
    r(d, x, y, w, h, GLOW if lit else rgb("#3a3444"))
    r(d, x + w // 2 - 1, y, 2, h, K)
    r(d, x, y + h // 2 - 1, w, 2, K)
    r(d, x - 3, y + h + 2, w + 6, 2, BONE2)


def awning(d, x, y, w, first, second):
    for index, left in enumerate(range(x, x + w - 9, 10)):
        color = first if index % 2 == 0 else second
        d.polygon([(left + 1, y), (left + 10, y), (left + 11, y + 9), (left, y + 9)], fill=color)
        d.pieslice((left, y + 5, left + 11, y + 14), 0, 180, fill=color)


def door(d, x, y, w, h, color, glass=True):
    r(d, x - 2, y - 2, w + 4, h + 2, K)
    r(d, x, y, w, h, color)
    if glass:
        r(d, x + 4, y + 4, w - 8, h // 3, GLOW)
        r(d, x + w // 2 - 1, y + 4, 2, h // 3, K)
    r(d, x + w - 5, y + h // 2 + 3, 2, 3, BONE)


def roof(d, w, color, lines):
    r(d, 0, 0, w, 20, color)
    for y in range(4, 20, 4):
        d.line([(1, y), (w - 2, y)], fill=lines)
    r(d, 0, 18, w, 4, BONE2)
    r(d, 0, 22, w, 1, K)


def facade(w, base, joint, top, top_line):
    img, d = blank(w, 96)
    bricks(d, 0, 20, w, 76, base, joint)
    roof(d, w, top, top_line)
    r(d, 0, 92, w, 4, K3)
    d.rectangle((0, 0, w - 1, 95), outline=K)
    return img, d


def poster(d, x, y, tilt=0):
    r(d, x, y, 34, 42, BONE)
    center(d, x, 34, y + 3, "LOBO", K)
    center(d, x, 34, y + 9, "DE CHAPA", K)
    cx = x + 17
    d.polygon([(cx - 9, y + 17), (cx - 4, y + 21), (cx, y + 18), (cx + 4, y + 21), (cx + 9, y + 17),
               (cx + 7, y + 26), (cx, y + 32), (cx - 7, y + 26)], fill=K)
    r(d, cx - 4, y + 23, 2, 1, RED)
    r(d, cx + 3, y + 23, 2, 1, RED)
    r(d, x + 1, y + 34, 32, 7, RED)
    center(d, x, 34, y + 35, "HOY 23", BONE)


def facades():
    out = {}

    img, d = facade(112, rgb("#b0583c"), rgb("#803c2e"), rgb("#964832"), rgb("#6e3226"))
    r(d, 26, 26, 60, 13, K)
    center(d, 26, 60, 28, "CAFÉ", BONE, 2)
    awning(d, 4, 42, 104, RED, BONE)
    window(d, 12, 62, 46, 22)
    for x in (18, 27, 40, 49):
        r(d, x, 77, 4, 7, OCHRE2)
        r(d, x + 1, 73, 2, 4, OCHRE2)
    door(d, 74, 58, 24, 38, WOOD)
    out["f.cafe"] = img

    img, d = facade(96, rgb("#c89c6c"), rgb("#a47c56"), rgb("#70545c"), rgb("#543c46"))
    poster(d, 10, 32)
    poster(d, 50, 36)
    r(d, 6, 76, 26, 14, BONE2)
    write(d, 9, 80, "NORA", rgb("#5a4a52"))
    d.line([(40, 86), (52, 78), (58, 88), (70, 76), (84, 84)], fill=RED2, width=2)
    out["f.posters"] = img

    img, d = blank(96, 96)
    r(d, 4, 18, 88, 78, K)
    r(d, 6, 20, 84, 74, K3)
    r(d, 0, 12, 96, 14, RED)
    d.rectangle((0, 12, 95, 25), outline=K)
    center(d, 0, 96, 16, "KIOSCO", BONE)
    r(d, 12, 32, 72, 34, K)
    r(d, 14, 34, 68, 30, GLOW)
    for i in range(11):
        for row in range(2):
            r(d, 16 + i * 6, 37 + row * 11, 4, 8, [RED, BONE, K2, OCHRE2, BLUE][(i + row * 2) % 5])
    r(d, 8, 66, 80, 7, BONE2)
    for i in range(4):
        r(d, 12 + i * 19, 76, 15, 16, BONE)
        r(d, 14 + i * 19, 79, 11, 6, [K, RED, BLUE, K3][i])
    out["f.kiosk"] = img

    img, d = facade(112, rgb("#7a5a6c"), rgb("#5a404e"), rgb("#4c4450"), rgb("#38303c"))
    r(d, 8, 25, 96, 15, K)
    center(d, 8, 96, 29, "DISCOS EL SURCO", GLOW)
    window(d, 12, 50, 52, 34)
    for i, x in enumerate((17, 34, 49)):
        r(d, x, 58, 13, 13, [RED, K2, BLUE][i])
        d.ellipse((x + 3, 61, x + 9, 67), fill=K)
        r(d, x + 6, 64, 1, 1, BONE)
    d.line([(20, 82), (27, 74), (34, 82)], fill=K, width=2)
    door(d, 78, 56, 24, 40, rgb("#3c2c34"))
    r(d, 68, 46, 40, 6, RED2)
    out["f.records"] = img

    img, d = facade(96, rgb("#8c7c72"), rgb("#6e5e58"), rgb("#964832"), rgb("#6e3226"))
    for x in (12, 66):
        window(d, x, 30, 18, 20, lit=x == 66)
    window(d, 12, 66, 18, 18, lit=False)
    window(d, 66, 66, 18, 18, lit=False)
    door(d, 38, 56, 20, 40, rgb("#38505a"), glass=False)
    r(d, 41, 62, 14, 8, rgb("#58707a"))
    r(d, 61, 68, 3, 9, BONE2)
    r(d, 62, 70, 1, 1, K)
    r(d, 36, 46, 24, 8, K)
    center(d, 36, 24, 48, "212", BONE)
    out["f.depto"] = img

    img, d = facade(80, rgb("#a86c4c"), rgb("#82503a"), rgb("#70545c"), rgb("#543c46"))
    for x in (12, 50):
        window(d, x, 32, 18, 18, lit=x == 12)
        r(d, x - 2, 66, 22, 24, K)
        for y in range(68, 90, 3):
            r(d, x, y, 18, 2, GREY)
    out["f.house"] = img
    return out


def wall_tile(kind):
    img, d = blank(32, 64)
    if kind == "cafe":
        bricks(d, 0, 0, 32, 40, rgb("#8a3c30"), rgb("#5e2822"))
        r(d, 0, 40, 32, 20, WOOD_DARK)
        for x in range(0, 32, 8):
            d.line([(x, 42), (x, 59)], fill=rgb("#341e14"))
        r(d, 0, 40, 32, 2, WOOD_LIGHT)
    else:
        r(d, 0, 0, 32, 60, rgb("#6a7474"))
        for x in range(4, 32, 8):
            d.line([(x, 0), (x, 59)], fill=rgb("#606a6c"))
        speckle(d, 32, 60, [rgb("#727c7c")], 9, 40)
    r(d, 0, 60, 32, 4, K2)
    return img


def wall_window(night_time):
    img, d = blank(48, 40)
    r(d, 0, 0, 48, 40, K)
    sky = [rgb("#2a1620"), rgb("#341a22")] if night_time else [rgb("#e8884a"), rgb("#f4b060")]
    r(d, 3, 3, 42, 17, sky[0])
    r(d, 3, 20, 42, 17, sky[1])
    for x, h in ((4, 14), (14, 20), (26, 11), (35, 17)):
        r(d, x, 37 - h, 9, h, K2 if night_time else rgb("#7a3c3c"))
        if night_time:
            r(d, x + 3, 40 - h, 2, 3, GLOW)
    if night_time:
        d.ellipse((33, 6, 40, 13), fill=BONE)
    else:
        d.ellipse((8, 9, 18, 19), fill=GLOW)
    r(d, 23, 0, 2, 40, K)
    r(d, 0, 19, 48, 2, K)
    return img


# --- objetos ----------------------------------------------------------------
def objects():
    out = {}

    def add(name, w, h, painter, border=True):
        img, d = blank(w, h)
        painter(d)
        out[name] = outlined(img) if border else img

    def bench(d):
        for y in (4, 12):
            r(d, 2, y, 60, 6, WOOD_LIGHT)
            r(d, 2, y + 4, 60, 2, WOOD)
        for x in (6, 55):
            r(d, x, 10, 3, 13, K3)
        d.line([(14, 7), (30, 5)], fill=BONE)
    add("o.bench", 64, 24, bench)

    def tree(d):
        r(d, 21, 36, 7, 27, WOOD_DARK)
        r(d, 23, 38, 2, 24, WOOD)
        for box, color in (((2, 12, 30, 38), GREEN_DARK), ((18, 8, 46, 36), GREEN_DARK), ((9, 1, 38, 27), GREEN),
                           ((6, 18, 26, 34), GREEN), ((24, 20, 42, 34), GREEN)):
            d.ellipse(box, fill=color)
        speckle_box = random.Random(4)
        for _ in range(40):
            r(d, speckle_box.randrange(10, 38), speckle_box.randrange(5, 32), 2, 1, rgb("#8e8c50"))
    add("o.tree", 48, 64, tree)

    def lamp(d):
        r(d, 7, 10, 3, 52, K2)
        r(d, 4, 60, 9, 3, K)
        r(d, 3, 4, 11, 3, K)
        r(d, 4, 7, 9, 6, GLOW)
    add("o.lamp", 16, 64, lamp)

    def car(d):
        d.polygon([(6, 20), (18, 18), (28, 8), (54, 8), (66, 18), (76, 21), (76, 36), (4, 36), (4, 24)], fill=RED)
        d.polygon([(30, 10), (41, 10), (41, 19), (22, 19)], fill=rgb("#3c4a5c"))
        d.polygon([(44, 10), (52, 10), (62, 19), (44, 19)], fill=rgb("#3c4a5c"))
        r(d, 4, 28, 72, 3, RED2)
        r(d, 73, 23, 3, 4, GLOW)
        r(d, 4, 25, 3, 4, rgb("#e05040"))
        for x in (12, 54):
            d.ellipse((x, 28, x + 14, 42), fill=K)
            d.ellipse((x + 4, 32, x + 10, 38), fill=GREY)
    add("o.car", 80, 44, car)

    def stop(d):
        r(d, 2, 6, 44, 5, RED)
        for x in (4, 42):
            r(d, x, 11, 3, 50, K3)
        r(d, 9, 14, 30, 26, rgb("#6a7a80"))
        r(d, 12, 17, 24, 8, BONE)
        write(d, 15, 19, "212", K)
        for y in (29, 33, 37):
            r(d, 12, y, 24, 1, BONE2)
        r(d, 7, 46, 34, 4, WOOD)
    add("o.stop", 48, 64, stop)

    def nora_post(d):
        r(d, 14, 26, 4, 21, K2)
        r(d, 2, 4, 28, 23, rgb("#703096"))
        center(d, 2, 28, 9, "NORA", rgb("#f0d6ff"))
        r(d, 8, 17, 16, 2, rgb("#ce96ec"))
        r(d, 10, 21, 12, 1, rgb("#ce96ec"))
    add("o.nora_post", 32, 48, nora_post)

    def trash(d):
        r(d, 3, 6, 11, 17, rgb("#6a6a70"))
        r(d, 2, 3, 13, 4, rgb("#8a8a90"))
        for x in (6, 10):
            d.line([(x, 9), (x, 20)], fill=K3)
    add("o.trash", 16, 24, trash)

    def barrel(d):
        r(d, 3, 4, 18, 26, RED2)
        for y in (8, 18, 26):
            r(d, 3, y, 18, 2, K3)
        r(d, 5, 2, 14, 3, GREY)
    add("o.barrel", 24, 32, barrel)

    def plant(d):
        r(d, 4, 18, 12, 11, rgb("#a05434"))
        r(d, 3, 17, 14, 3, rgb("#b86840"))
        for box in ((1, 7, 10, 18), (8, 4, 18, 17), (5, 1, 13, 14)):
            d.ellipse(box, fill=GREEN)
        r(d, 9, 6, 2, 11, GREEN_DARK)
    add("o.plant", 20, 30, plant)

    def dry_plant(d):
        r(d, 4, 18, 12, 11, rgb("#a05434"))
        r(d, 3, 17, 14, 3, rgb("#b86840"))
        for x1, y1 in ((3, 6), (9, 2), (16, 8), (6, 11)):
            d.line([(10, 17), (x1, y1)], fill=rgb("#8a6a40"))
            r(d, x1 - 1, y1, 3, 2, rgb("#a88a50"))
    add("o.dry_plant", 20, 30, dry_plant)

    def fountain(d):
        d.ellipse((2, 12, 61, 37), fill=BONE2)
        d.ellipse((7, 15, 56, 32), fill=rgb("#6a8a96"))
        r(d, 28, 4, 8, 20, GREY)
        d.ellipse((22, 2, 42, 9), fill=BONE2)
        for x in (24, 40):
            d.line([(32, 5), (x, 18)], fill=rgb("#b4d4dc"))
    add("o.fountain", 64, 40, fountain)

    def counter(d):
        r(d, 0, 4, 128, 28, WOOD)
        r(d, 0, 0, 128, 7, WOOD_LIGHT)
        for x in range(8, 124, 24):
            r(d, x, 11, 18, 17, WOOD_DARK)
            r(d, x + 2, 13, 14, 13, WOOD)
        r(d, 12, 0, 8, 4, BONE)
        r(d, 96, -1, 16, 6, GREY)
    add("o.counter", 128, 32, counter)

    def bottles(d):
        r(d, 0, 0, 128, 32, K2)
        for row in (13, 29):
            r(d, 2, row, 124, 2, WOOD_LIGHT)
            for i in range(19):
                x = 5 + i * 6 + (row % 3)
                color = [RED2, GREEN_DARK, OCHRE2, BONE2, BLUE][(i * 3 + row) % 5]
                r(d, x, row - 8, 4, 8, color)
                r(d, x + 1, row - 11, 2, 3, color)
    add("o.bottles", 128, 32, bottles)

    def table(d):
        d.ellipse((2, 4, 30, 20), fill=WOOD_LIGHT)
        d.ellipse((5, 6, 27, 17), fill=WOOD)
        r(d, 14, 19, 4, 10, WOOD_DARK)
        r(d, 9, 28, 14, 3, WOOD_DARK)
        r(d, 10, 7, 5, 4, BONE)
        r(d, 11, 8, 3, 2, WOOD_DARK)
    add("o.table", 32, 32, table)

    def chair(d):
        r(d, 4, 2, 12, 10, WOOD)
        r(d, 6, 4, 8, 5, WOOD_DARK)
        r(d, 3, 12, 14, 4, WOOD_LIGHT)
        for x in (4, 14):
            r(d, x, 16, 2, 7, WOOD_DARK)
    add("o.chair", 20, 24, chair)

    def jukebox(d):
        d.pieslice((1, 0, 31, 30), 180, 360, fill=RED)
        r(d, 1, 15, 31, 32, RED)
        d.pieslice((6, 5, 26, 25), 180, 360, fill=GLOW)
        r(d, 6, 15, 21, 8, GLOW)
        r(d, 6, 26, 21, 17, K2)
        for y in range(29, 42, 3):
            r(d, 8, y, 17, 1, BONE2)
    add("o.jukebox", 34, 48, jukebox)

    def shelf(d):
        r(d, 0, 0, 48, 48, WOOD_DARK)
        for row in range(3):
            y = 3 + row * 15
            r(d, 3, y, 42, 12, K2)
            x = 4
            rng = random.Random(row + 2)
            while x < 42:
                w = rng.choice((3, 4, 5))
                h = rng.choice((9, 10, 11))
                r(d, x, y + 12 - h, w, h, rng.choice((RED2, BLUE, OCHRE2, BONE2, GREEN_DARK)))
                x += w + 1
    add("o.shelf", 48, 48, shelf)

    def desk(d):
        r(d, 0, 24, 48, 7, WOOD_LIGHT)
        for x in (2, 42):
            r(d, x, 31, 4, 12, WOOD_DARK)
        r(d, 8, 2, 30, 21, K2)
        r(d, 10, 4, 26, 16, rgb("#7a40a0"))
        r(d, 13, 8, 18, 1, rgb("#e0c0f4"))
        r(d, 13, 12, 12, 1, rgb("#e0c0f4"))
        r(d, 20, 22, 6, 3, K)
        r(d, 10, 26, 22, 3, GREY)
        r(d, 36, 25, 6, 4, BONE)
    add("o.desk", 48, 44, desk)

    def sofa(d):
        r(d, 2, 2, 60, 20, rgb("#5a3c50"))
        r(d, 0, 10, 8, 20, rgb("#6c4860"))
        r(d, 56, 10, 8, 20, rgb("#6c4860"))
        r(d, 8, 16, 48, 12, rgb("#7c5870"))
        d.line([(32, 16), (32, 27)], fill=rgb("#5a3c50"))
        r(d, 36, 5, 17, 12, BONE2)
    add("o.sofa", 64, 32, sofa)

    def bed(d):
        r(d, 0, 0, 48, 64, WOOD_DARK)
        r(d, 3, 6, 42, 55, BONE)
        r(d, 8, 9, 32, 12, rgb("#f0e8d8"))
        r(d, 3, 28, 42, 33, rgb("#3c5a6c"))
        r(d, 3, 28, 42, 4, rgb("#5a7a8c"))
    add("o.bed", 48, 64, bed)

    def newspapers(d):
        for i, y in enumerate((14, 9, 4)):
            r(d, 2 + i, y, 26 - i * 2, 8, BONE if i % 2 == 0 else BONE2)
            r(d, 5 + i, y + 2, 14, 1, K3)
            r(d, 5 + i, y + 4, 18, 1, GREY)
    add("o.newspapers", 32, 24, newspapers)

    def note(d):
        r(d, 2, 1, 12, 14, BONE)
        for y in (4, 7, 10):
            r(d, 4, y, 8, 1, K3)
        r(d, 7, 0, 2, 3, RED)
    add("o.note", 16, 16, note)

    def mat(d):
        r(d, 0, 2, 40, 14, RED2)
        d.rectangle((2, 4, 37, 13), outline=BONE2)
        r(d, 14, 8, 12, 2, BONE2)
        r(d, 22, 5, 2, 8, BONE2)
    add("o.mat", 40, 18, mat, border=False)

    def amp(d):
        r(d, 1, 1, 30, 28, K2)
        r(d, 3, 3, 26, 6, BONE2)
        for x in (6, 11, 16, 21):
            r(d, x, 5, 2, 2, K)
        for y in range(12, 27, 3):
            r(d, 4, y, 24, 2, K3)
    add("o.amp", 32, 30, amp)

    def drawing(d):
        r(d, 0, 0, 24, 30, BONE)
        d.polygon([(4, 10), (8, 14), (12, 11), (16, 14), (20, 10), (18, 19), (12, 25), (6, 19)], fill=K)
        r(d, 8, 17, 2, 1, RED)
        r(d, 14, 17, 2, 1, RED)
        r(d, 4, 4, 16, 2, K3)
    add("o.drawing", 24, 30, drawing)

    # Hallazgos: chicos y con un destello para que se noten.
    def sparkle(d):
        r(d, 13, 1, 1, 5, GLOW)
        r(d, 11, 3, 5, 1, GLOW)

    def cassette(d):
        r(d, 1, 6, 13, 9, K2)
        r(d, 2, 7, 11, 3, BONE)
        for x in (4, 9):
            r(d, x, 11, 2, 2, BONE2)
        sparkle(d)

    def book(d):
        r(d, 2, 5, 11, 10, RED2)
        r(d, 4, 6, 9, 8, BONE)
        r(d, 4, 6, 9, 2, RED)
        sparkle(d)

    def flyer(d):
        r(d, 3, 4, 10, 12, BONE)
        d.polygon([(5, 8), (8, 10), (11, 8), (8, 13)], fill=K)
        sparkle(d)

    def pick(d):
        d.polygon([(2, 6), (12, 6), (7, 15)], fill=BONE)
        r(d, 6, 8, 2, 3, RED)
        sparkle(d)

    def record(d):
        d.ellipse((1, 3, 14, 15), fill=K2)
        d.ellipse((5, 7, 10, 11), fill=RED)
        sparkle(d)

    def string(d):
        d.arc((2, 5, 13, 15), 0, 360, fill=BONE)
        d.arc((4, 7, 11, 13), 0, 360, fill=BONE2)
        sparkle(d)

    for name, painter in (("o.cassette", cassette), ("o.book", book), ("o.flyer", flyer), ("o.pick", pick),
                          ("o.record", record), ("o.string", string)):
        add(name, 16, 16, painter)
    return out


# --- portada ----------------------------------------------------------------
def title_art(hero):
    """La imagen del título: él, la guitarra y la ciudad que contesta por todos."""
    img = Image.new("RGBA", (320, 180), K)
    d = ImageDraw.Draw(img)
    for y in range(180):
        r(d, 0, y, 320, 1, (int(24 + y * 0.45), int(8 + y * 0.05), int(14 + y * 0.05), 255))
    d.ellipse((196, 14, 306, 124), fill=BONE)
    for x, y, rad in ((226, 44, 9), (268, 70, 13), (240, 92, 6), (282, 38, 5)):
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=BONE2)
    rng = random.Random(21)
    x = 0
    while x < 320:
        w, h = rng.randrange(18, 40), rng.randrange(30, 82)
        r(d, x, 180 - h, w, h, K2)
        for _ in range(h // 12):
            r(d, x + rng.randrange(2, w - 3), 180 - h + rng.randrange(4, h - 4), 2, 3,
              rng.choice((OCHRE2, OCHRE2, rgb("#8a46b4"))))
        x += w + 1
    for off in (0, 7):
        d.line([(0, 30 + off), (110, 52 + off), (220, 26 + off), (320, 44 + off)], fill=K)
    r(d, 0, 160, 320, 20, K)
    r(d, 0, 160, 320, 2, BONE2)
    big = hero.resize((96, 144), Image.NEAREST)
    rim = outlined(Image.alpha_composite(Image.new("RGBA", (102, 150), (0, 0, 0, 0)),
                                         _padded(big, 102, 150)), BONE)
    img.alpha_composite(rim, (198, 24))
    return img


def _padded(image, w, h):
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    canvas.paste(image, ((w - image.width) // 2, (h - image.height) // 2))
    return canvas
