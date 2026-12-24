"""Genera las imágenes para compartir (1200 x 630) de cada página.

Lee scripts/pages.json (lo escribe build.mjs) y guarda src/assets/og/<slug>.png.
La portada también se copia a src/assets/og.png, que es la imagen por defecto.

Uso, desde la carpeta del proyecto:
    node build.mjs && python scripts/og.py && node build.mjs
"""
import json
import os
import shutil

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "assets", "og")
FONTS = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts")

W, H = 1200, 630
PAD = 76
INK = (18, 18, 18)
PAPER = (246, 244, 240)
RED = (227, 18, 11)
MUTED = (150, 160, 166)
RULE = (52, 60, 66)
SOFT = (210, 216, 220)


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def wrap(draw, text, fnt, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=fnt) <= width:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def fit_title(draw, text, width, max_lines=3):
    for size in (84, 78, 72, 66, 60, 54):
        fnt = font("georgiab.ttf", size)
        lines = wrap(draw, text, fnt, width)
        if len(lines) <= max_lines:
            return fnt, lines, size
    return fnt, lines[:max_lines], size


def results_motif(draw, x, y):
    """Tres resultados de búsqueda esquemáticos: el primero, el tuyo, en rojo."""
    widths = (300, 250, 270)
    for i, wdt in enumerate(widths):
        top = y + i * 58
        color = RED if i == 0 else RULE
        draw.rounded_rectangle((x, top, x + 34, top + 34), radius=8, fill=color)
        draw.text((x + 17, top + 17), str(i + 1), font=font("segoeuib.ttf", 20), fill=(255, 255, 255) if i == 0 else SOFT, anchor="mm")
        draw.rounded_rectangle((x + 50, top + 3, x + 50 + wdt, top + 15), radius=6, fill=color if i == 0 else RULE)
        draw.rounded_rectangle((x + 50, top + 22, x + 50 + int(wdt * 0.72), top + 31), radius=5, fill=(70, 78, 84) if i == 0 else (40, 47, 52))


def video_motif(draw, x, y):
    """Una miniatura de video esquemática: botón circular de reproducir, barra de progreso y título."""
    w, h = 224, 126
    draw.rounded_rectangle((x, y, x + w, y + h), radius=14, fill=RULE)
    cx, cy = x + w // 2, y + h // 2 - 4
    draw.ellipse((cx - 26, cy - 26, cx + 26, cy + 26), fill=RED)
    draw.polygon([(cx - 8, cy - 12), (cx - 8, cy + 12), (cx + 13, cy)], fill=(255, 255, 255))
    draw.rounded_rectangle((x + 14, y + h - 16, x + w - 14, y + h - 11), radius=2, fill=(70, 78, 84))
    draw.rounded_rectangle((x + 14, y + h - 16, x + 14 + int((w - 28) * 0.62), y + h - 11), radius=2, fill=RED)
    draw.rounded_rectangle((x, y + h + 12, x + int(w * 0.92), y + h + 24), radius=6, fill=RULE)
    draw.rounded_rectangle((x, y + h + 32, x + int(w * 0.6), y + h + 41), radius=5, fill=(40, 47, 52))


def card(page, total_tools):
    img = Image.new("RGB", (W, H), INK)
    d = ImageDraw.Draw(img)

    # Marca: el mismo bloque rojo de la cabecera del sitio
    brand = "SEO para todos"
    bf = font("segoeuib.ttf", 30)
    bw = d.textlength(brand, font=bf)
    d.rectangle((PAD, PAD - 6, PAD + bw + 36, PAD + 50), fill=RED)
    d.text((PAD + 18, PAD + 22), brand, font=bf, fill=(255, 255, 255), anchor="lm")

    slug = page["slug"]
    if slug == "inicio":
        kicker = "Guía gratuita en español"
        title = "Aprende SEO y YouTube desde cero, con ejemplos y herramientas"
    elif page.get("lesson"):
        kicker = f"Lección {page['lesson']} de {page['total']} · {page['group']}"
        title = page["title"]
    elif slug == "laboratorio":
        kicker = f"{total_tools} herramientas interactivas"
        title = "Laboratorio SEO: practica con herramientas gratis"
    else:
        kicker = page["group"] if page["group"] not in ("Empezar", "Herramientas") else "Guía gratuita de SEO"
        title = page["title"]

    if page.get("group") == "YouTube":
        video_motif(d, W - PAD - 224, PAD - 8)
    else:
        results_motif(d, W - PAD - 350, PAD - 4)

    kf = font("segoeuib.ttf", 30)
    d.text((PAD, 196), kicker, font=kf, fill=MUTED)

    tf, lines, size = fit_title(d, title, W - PAD * 2 - 10)
    y = 246
    for ln in lines:
        d.text((PAD, y), ln, font=tf, fill=PAPER)
        y += int(size * 1.17)

    # Pie: regla fina, lema y motivo de resultados
    d.line((PAD, H - 104, W - PAD, H - 104), fill=RULE, width=2)
    ff = font("segoeui.ttf", 26)
    d.text((PAD, H - 62), "Explicado fácil, con ejemplos y casos reales", font=ff, fill=SOFT, anchor="lm")
    d.text((W - PAD, H - 62), f"{page['total']} lecciones · {total_tools} herramientas", font=font("segoeuib.ttf", 26), fill=(255, 255, 255), anchor="rm")
    return img


def main():
    with open(os.path.join(ROOT, "scripts", "pages.json"), encoding="utf-8") as fh:
        pages = json.load(fh)
    with open(os.path.join(ROOT, "build.mjs"), encoding="utf-8") as fh:
        total_tools = fh.read().count("{ id: '")
    os.makedirs(OUT, exist_ok=True)
    made = 0
    for page in pages:
        if page["slug"] in ("404",):
            continue
        img = card(page, total_tools)
        path = os.path.join(OUT, f"{page['slug']}.png")
        img.save(path, optimize=True)
        made += 1
    shutil.copyfile(os.path.join(OUT, "inicio.png"), os.path.join(ROOT, "src", "assets", "og.png"))
    print(f"{made} imágenes en {OUT}")


if __name__ == "__main__":
    main()
