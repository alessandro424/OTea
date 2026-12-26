"""Saca de marca/logo-web.svg los iconos en los formatos que admite Google (SVG no está entre ellos).

Uso, después de cambiar el logo: python marca/iconos.py
Necesita Chrome o Edge y Pillow. No se ejecuta al publicar: los archivos que crea se guardan en el repositorio.
"""
import os, pathlib, re, shutil, subprocess, tempfile
from PIL import Image

AQUI = pathlib.Path(__file__).parent
SITIOS = ["chrome", "google-chrome", "chromium", "msedge", r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]


def dibuja(lado=1024):
    nav = next(p for p in (shutil.which(s) or (s if os.path.exists(s) else None) for s in SITIOS) if p)
    svg = re.sub(r"<svg ", f'<svg width="{lado}" height="{lado}" style="display:block" ', (AQUI / "logo-web.svg").read_text("utf8"), count=1)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        t = pathlib.Path(t)
        (t / "logo.html").write_text(f'<body style="margin:0">{svg}', "utf8")
        subprocess.run([nav, "--headless=new", "--disable-gpu", f"--user-data-dir={t / 'perfil'}", "--default-background-color=00000000", f"--window-size={lado},{lado}", "--hide-scrollbars", f"--screenshot={t / 'logo.png'}", (t / "logo.html").as_uri()], check=True, capture_output=True)
        return Image.open(t / "logo.png").convert("RGBA").copy()


def cuadra(im, lado, aire, fondo=(0, 0, 0, 0)):
    """El dibujo, sin el aire que traiga, centrado en un cuadrado."""
    d = im.crop(im.getbbox())
    k = lado * (1 - 2 * aire) / max(d.size)
    d = d.resize([max(1, round(x * k)) for x in d.size], Image.LANCZOS)
    s = Image.new("RGBA", (lado, lado), fondo)
    s.alpha_composite(d, ((lado - d.width) // 2, (lado - d.height) // 2))
    return s


if __name__ == "__main__":
    im = dibuja()
    cuadra(im, 192, 0).save(AQUI / "icono-192.png", optimize=True)
    # El del iPhone va sobre blanco: iOS pinta de negro lo transparente.
    cuadra(im, 180, .14, (255, 255, 255, 255)).convert("RGB").save(AQUI / "icono-180.png", optimize=True)
    t = [cuadra(im, n, 0) for n in (48, 32, 16)]
    t[0].save(AQUI / "favicon.ico", sizes=[(n, n) for n in (48, 32, 16)], append_images=t[1:], bitmap_format="bmp")
    # En la imagen de compartir solo cambia el dibujo: el fondo ahí es liso; el texto y el mapa se quedan.
    c = Image.open(AQUI / "compartir.png").convert("RGB")
    c.paste(c.getpixel((0, 0)), (60, 50, 145, 130))
    m = cuadra(im, 60, 0)
    c.paste(m, (73, 66), m)
    c.quantize(256, dither=Image.Dither.NONE).save(AQUI / "compartir.png", optimize=True)
