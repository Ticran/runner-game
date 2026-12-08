"""Colores y atajos de dibujo compartidos por los generadores de arte."""

from PIL import Image, ImageDraw, ImageFilter


def rgb(value: str):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


K = rgb("#0c0a0c")
K2 = rgb("#1a1619")
K3 = rgb("#2a2427")
GREY = rgb("#6a5e60")
BONE = rgb("#e4dac4")
BONE2 = rgb("#b0a48e")
RED = rgb("#be2422")
RED2 = rgb("#78161a")
OCHRE = rgb("#e2a03c")
OCHRE2 = rgb("#8a5c28")
SKIN = rgb("#d6a480")
SKIN2 = rgb("#aa765c")
HAIR = rgb("#18121a")
HAIR_LIGHT = rgb("#3e303c")
JEAN = rgb("#2c344a")
JEAN_LIGHT = rgb("#424c66")
WOOD = rgb("#70462c")
WOOD_LIGHT = rgb("#9a6a42")
WOOD_DARK = rgb("#4a2c1e")
GREEN = rgb("#6e7040")
GREEN_DARK = rgb("#484c2c")
BLUE = rgb("#3e5a72")
# Luces: no se apagan al hacerse de noche.
GLOW = rgb("#fabe5a")
GLOW_DIM = rgb("#e2963c")
# Nombres que usa NORA.
INK = K
MAGENTA = rgb("#b86fa2")
MAGENTA_DARK = rgb("#6c4368")
LAMP_LIGHT = rgb("#ffe3a6")
SHADOW = (10, 8, 12, 90)


def r(d, x, y, w, h, color):
    d.rectangle((x, y, x + w - 1, y + h - 1), fill=color)


def blank(w, h):
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def outlined(img, color=K):
    """Borde de un píxel alrededor de todo lo dibujado."""
    mask = img.split()[3].point(lambda v: 255 if v > 200 else 0)
    grown = mask.filter(ImageFilter.MaxFilter(3))
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(Image.new("RGBA", img.size, color), (0, 0), grown)
    out.alpha_composite(img)
    return out


def night(img):
    """La misma pieza de noche: casi blanco y negro, rojo vivo y luces encendidas."""
    out = img.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            red, green, blue, alpha = px[x, y]
            if not alpha or (red, green, blue, 255) in (GLOW, GLOW_DIM):
                continue
            light = 0.3 * red + 0.59 * green + 0.11 * blue
            if red > 1.7 * green and red > 1.5 * blue:
                px[x, y] = (int(red * 0.7), int(green * 0.4), int(blue * 0.45), alpha)
            else:
                value = max(6, min(255, (light - 80) * 0.75 + 46))
                if light > 195:
                    value = light * 0.62
                    px[x, y] = (int(value), int(value * 0.95), int(value * 0.86), alpha)
                else:
                    px[x, y] = (int(value * 0.96), int(value * 0.86), int(value * 0.92), alpha)
    return out
