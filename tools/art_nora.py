"""NORA: lo único violeta del juego."""

from PIL import Image, ImageDraw

from art_base import INK, MAGENTA, MAGENTA_DARK, LAMP_LIGHT, SHADOW, rgb, r

AGENTS = {
    "nora": {"dark": MAGENTA_DARK, "body": rgb("#6e5576"), "glow": MAGENTA, "eye": LAMP_LIGHT},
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
    r(d, 11, 13, 4, 3, c["eye"])
    r(d, 17, 13, 4, 3, c["eye"])
    d.line((12, 20, 20, 20), fill=c["glow"])
    d.line((1, 1, 8, 1), fill=c["glow"])
    d.line((1, 1, 1, 8), fill=c["glow"])
    d.line((31, 31, 24, 31), fill=c["glow"])
    return img
