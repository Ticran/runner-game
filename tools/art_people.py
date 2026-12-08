"""Personajes (32×48), retratos (48×48) y el perro."""

from PIL import Image

from art_base import (K, K2, K3, GREY, BONE, BONE2, RED, RED2, OCHRE, OCHRE2, SKIN, SKIN2, HAIR, HAIR_LIGHT,
                      JEAN, JEAN_LIGHT, WOOD, WOOD_LIGHT, BLUE, GREEN, GREEN_DARK, rgb, r, blank, outlined)

PEOPLE = {
    # El protagonista: pelo largo, remera negra, chupín, botitas y la guitarra.
    "lee": dict(hair=HAIR, shine=HAIR_LIGHT, long=True, top=K2, arms="short", print=True, legs=JEAN,
                legs2=JEAN_LIGHT, shoes=K3, sole=BONE, guitar=True),
    "iris": dict(hair=rgb("#8a3c30"), shine=rgb("#ac5440"), long=False, bun=True, top=rgb("#6e3c46"), legs=K3,
                 legs2=K3, shoes=K2, sole=K, apron=BONE2),
    "nestor": dict(hair=rgb("#9a948a"), shine=rgb("#bab4a8"), long=False, top=rgb("#5c6450"), legs=K3, legs2=K3,
                   shoes=WOOD, sole=K, vest=rgb("#3c4234"), mustache=True),
    "pato": dict(hair=OCHRE2, shine=OCHRE, long=True, top=RED2, arms="short", print=True, legs=K3, legs2=K2,
                 shoes=K, sole=GREY, beard=True),
    "vecina": dict(hair=rgb("#2c1e1e"), shine=rgb("#503434"), long=True, top=OCHRE2, legs=rgb("#3c3040"),
                   legs2=rgb("#3c3040"), shoes=K2, sole=BONE2, bag=RED),
    "vecino": dict(hair=rgb("#32261e"), shine=rgb("#584434"), long=False, top=BLUE, legs=K3, legs2=K3,
                   shoes=K, sole=GREY, hood=True),
}

DIRECTIONS = ("down", "left", "right", "up")


def guitar_neck(d, x1, y1, x2, y2):
    d.line([(x1, y1), (x2, y2)], fill=WOOD, width=3)
    head = [(x2 - 1, y2 - 5), (x2 + 4, y2 - 4), (x2 + 2, y2 + 1), (x2 - 2, y2)]
    d.polygon(head, fill=K2)
    r(d, x2 + 4, y2 - 3, 1, 1, BONE)
    r(d, x2 - 3, y2 - 2, 1, 1, BONE)


def legs(d, c, frame, side):
    lift = {0: (0, 0), 1: (3, 0), 2: (0, 3)}[frame]
    if side:
        spread = {0: 1, 1: 4, 2: -3}[frame]
        d.polygon([(13, 32), (18, 32), (15 - spread, 43), (11 - spread, 43)], fill=c["legs"])
        d.polygon([(15, 32), (20, 32), (21 + spread, 43), (17 + spread, 43)], fill=c["legs2"])
        for x in (9 - spread, 17 + spread):
            r(d, x, 42, 6, 3, c["shoes"])
            r(d, x, 45, 7, 2, c["sole"])
    else:
        for x, up, color in ((11, lift[0], c["legs"]), (17, lift[1], c["legs2"])):
            r(d, x, 32, 4, 11 - up, color)
            r(d, x - 1, 42 - up, 6, 3, c["shoes"])
            r(d, x - 1, 45 - up, 6, 2, c["sole"])


def sprite(key, direction, frame):
    c = PEOPLE[key]
    if direction == "left":
        return sprite(key, "right", frame).transpose(Image.FLIP_LEFT_RIGHT)
    img, d = blank(32, 48)
    side = direction == "right"
    back = direction == "up"
    bob = 1 if frame else 0

    if c.get("guitar") and not back:
        if side:
            guitar_neck(d, 12, 28, 5, 8)
        else:
            guitar_neck(d, 20, 24, 26, 7)
    legs(d, c, frame, side)

    if c.get("guitar") and not back and not side:
        d.polygon([(9, 25), (10, 35), (7, 39), (6, 33), (1, 37), (3, 29), (0, 25), (6, 27)], fill=RED)
        r(d, 5, 30, 2, 2, BONE)

    # torso y brazos
    body = [(12, 17), (20, 17), (21, 32), (12, 32)] if side else [(10, 17), (22, 17), (21, 32), (11, 32)]
    d.polygon([(x, y + bob) for x, y in body], fill=c["top"])
    if side:
        swing = {0: 0, 1: 3, 2: -3}[frame]
        d.polygon([(14, 18), (19, 19), (19 + swing, 26), (15 + swing, 26)], fill=c["top"] if c.get("arms") != "short" else K)
        r(d, 16 + swing, 25, 3, 9, SKIN if c.get("arms") == "short" else c["top"])
        r(d, 16 + swing, 33, 3, 3, SKIN2)
    else:
        swing = {0: (0, 0), 1: (-2, 1), 2: (1, -2)}[frame]
        for x, off in ((7, swing[0]), (22, swing[1])):
            r(d, x, 18 + bob + off, 3, 7, c["top"])
            r(d, x, 25 + bob + off, 3, 8, SKIN if c.get("arms") == "short" else c["top"])
            r(d, x, 32 + bob + off, 3, 2, SKIN2)
        r(d, 11, 31 + bob, 10, 2, K3)
    if c.get("print") and not back:
        x = 15 if side else 13
        d.polygon([(x, 21), (x + 2, 23), (x + 3, 21), (x + 4, 23), (x + 6, 21), (x + 5, 26), (x + 3, 29), (x + 1, 26)], fill=BONE2)
        r(d, x + 2, 24, 1, 1, K)
        r(d, x + 4, 24, 1, 1, K)
    if c.get("apron") and not back:
        r(d, 12 + (2 if side else 0), 23, 8 if not side else 6, 14, c["apron"])
    if c.get("vest"):
        r(d, 11 if not side else 12, 18, 3, 13, c["vest"])
        if not side:
            r(d, 18, 18, 3, 13, c["vest"])
    if c.get("bag"):
        r(d, 20, 27, 7, 8, c["bag"])
        d.line([(23, 27), (18, 18)], fill=c["bag"])

    if c.get("guitar"):
        if back:
            d.line([(18, 28), (25, 7)], fill=WOOD, width=3)
            d.polygon([(23, 1), (29, 3), (27, 9), (23, 8)], fill=K2)
            for i in range(4):
                r(d, 20 + i, 22 - i * 4, 1, 1, BONE)
            d.polygon([(15, 23), (21, 27), (20, 32), (24, 41), (17, 36), (9, 42), (11, 33), (6, 29), (13, 29)], fill=RED)
            r(d, 15, 29, 4, 5, BONE)
            r(d, 15, 31, 4, 1, K)
        elif side:
            d.polygon([(10, 23), (14, 28), (13, 33), (16, 40), (11, 36), (6, 43), (6, 33), (1, 31), (8, 29)], fill=RED)
            r(d, 9, 31, 2, 3, BONE)
        d.line([(20 if not back else 12, 18), (12 if not back else 20, 31)], fill=K3, width=2)

    # cabeza
    top = 3 + bob
    if side:
        r(d, 13, top + 2, 9, 11, SKIN)
        r(d, 22, top + 6, 1, 3, SKIN)
        r(d, 19, top + 6, 2, 2, K)
        r(d, 18, top + 11, 4, 1, SKIN2)
    else:
        r(d, 11, top + 2, 10, 11, SKIN)
        if not back:
            r(d, 13, top + 7, 2, 2, K)
            r(d, 17, top + 7, 2, 2, K)
            r(d, 14, top + 11, 4, 1, SKIN2)
    if c.get("mustache") and not back:
        r(d, 18 if side else 13, top + 10, 4 if side else 6, 2, c["hair"])
    if c.get("beard") and not back:
        r(d, 16 if side else 12, top + 10, 6 if side else 8, 4, c["hair"])

    hair, shine = c["hair"], c["shine"]
    if side:
        if c["long"]:
            d.polygon([(12, top), (19, top - 1), (23, top + 3), (23, top + 5), (18, top + 4), (16, top + 8),
                       (16, top + 14), (14, top + 20), (10, top + 22), (8, top + 15), (9, top + 5)], fill=hair)
            d.line([(12, top + 3), (10, top + 19)], fill=shine)
            d.line([(15, top + 3), (13, top + 15)], fill=shine)
        else:
            d.polygon([(12, top + 1), (19, top), (23, top + 3), (22, top + 4), (16, top + 4), (15, top + 9), (12, top + 8)], fill=hair)
            r(d, 13, top + 2, 5, 1, shine)
    elif back:
        length = 22 if c["long"] else 10
        d.polygon([(12, top - 1), (20, top - 1), (23, top + 3), (24, top + length), (19, top + length + 2),
                   (13, top + length + 2), (8, top + length), (9, top + 3)], fill=hair)
        d.line([(12, top + 3), (11, top + length - 1)], fill=shine)
        d.line([(19, top + 3), (21, top + length - 1)], fill=shine)
    else:
        r(d, 11, top - 1, 10, 4, hair)
        if c["long"]:
            d.polygon([(11, top - 1), (13, top + 4), (11, top + 8), (12, top + 20), (8, top + 19), (8, top + 3)], fill=hair)
            d.polygon([(21, top - 1), (19, top + 4), (21, top + 8), (20, top + 20), (24, top + 19), (24, top + 3)], fill=hair)
            d.line([(9, top + 4), (10, top + 17)], fill=shine)
            d.line([(22, top + 4), (22, top + 17)], fill=shine)
        else:
            r(d, 10, top, 2, 7, hair)
            r(d, 20, top, 2, 7, hair)
        r(d, 13, top, 5, 1, shine)
    if c.get("bun"):
        d.ellipse((12 if not side else 9, top - 3, 20 if not side else 17, top + 3), fill=hair)
    if c.get("hood"):
        r(d, 10, top + 13, 12, 3, c["top"])
    return outlined(img)


def portrait(key):
    c = PEOPLE[key]
    img, d = blank(48, 48)
    r(d, 0, 0, 48, 48, RED2)
    for y in range(0, 48, 3):
        r(d, 0, y, 48, 1, rgb("#5c1014"))
    d.polygon([(6, 48), (10, 34), (18, 30), (30, 30), (38, 34), (42, 48)], fill=c["top"])
    if c.get("print"):
        d.polygon([(19, 39), (22, 42), (24, 39), (26, 42), (29, 39), (28, 46), (24, 48), (20, 46)], fill=BONE2)
    if c.get("apron"):
        r(d, 16, 38, 16, 10, c["apron"])
    if c.get("guitar"):
        d.line([(38, 46), (44, 8)], fill=WOOD, width=4)
        d.polygon([(41, 2), (47, 3), (46, 11), (42, 10)], fill=K2)
    r(d, 20, 27, 8, 6, SKIN2)
    d.polygon([(15, 10), (33, 10), (33, 24), (28, 31), (20, 31), (15, 24)], fill=SKIN)
    # cejas, ojos con ojeras, nariz y boca
    r(d, 17, 16, 5, 2, c["hair"])
    r(d, 26, 16, 5, 2, c["hair"])
    for x in (18, 27):
        r(d, x, 19, 3, 2, BONE)
        r(d, x + 1, 19, 2, 2, K)
        r(d, x, 22, 3, 1, SKIN2)
    r(d, 23, 21, 2, 5, SKIN2)
    r(d, 21, 28, 6, 1, K3)
    if c.get("mustache"):
        r(d, 19, 26, 10, 3, c["hair"])
    if c.get("beard"):
        d.polygon([(15, 23), (19, 27), (29, 27), (33, 23), (31, 33), (24, 37), (17, 33)], fill=c["hair"])
        r(d, 21, 28, 6, 1, SKIN2)
    if c["long"]:
        d.polygon([(24, 5), (13, 8), (10, 18), (9, 44), (16, 42), (15, 24), (17, 13), (24, 9)], fill=c["hair"])
        d.polygon([(24, 5), (35, 8), (38, 18), (39, 44), (32, 42), (33, 24), (31, 13), (24, 9)], fill=c["hair"])
        d.line([(13, 14), (12, 38)], fill=c["shine"])
        d.line([(35, 14), (36, 38)], fill=c["shine"])
    else:
        d.polygon([(14, 16), (13, 9), (19, 5), (30, 5), (35, 9), (34, 16), (31, 11), (18, 11)], fill=c["hair"])
        r(d, 19, 7, 9, 1, c["shine"])
    if c.get("bun"):
        d.ellipse((17, 0, 31, 9), fill=c["hair"])
    r(d, 0, 0, 48, 1, BONE2)
    r(d, 0, 47, 48, 1, K)
    return img


def dog(frame):
    img, d = blank(32, 24)
    fur, dark = OCHRE2, rgb("#5e3c1a")
    r(d, 6, 10, 17, 8, fur)
    r(d, 20, 5, 8, 8, fur)
    r(d, 27, 9, 4, 3, fur)
    r(d, 20, 3, 3, 5, dark)
    r(d, 25, 7, 1, 2, K)
    r(d, 30, 9, 1, 1, K)
    d.line([(7, 11), (3, 5 + frame * 2)], fill=fur, width=2)
    r(d, 20, 12, 3, 2, RED)
    for x, step, color in ((7, frame, fur), (11, 1 - frame, dark), (18, 1 - frame, fur), (21, frame, dark)):
        r(d, x, 18, 2, 5 - step, color)
    return outlined(img)
