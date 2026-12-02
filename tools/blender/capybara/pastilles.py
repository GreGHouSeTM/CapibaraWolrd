"""Pastilles OKLab (L, C, h) mesurées sur un rendu (bible visuelle §0), sans PIL.

blender -b --factory-startup -P pastilles.py -- image.webp x0,y0,x1,y1[:nom] ...
Coordonnées en fractions de l'image (0..1, origine en haut à gauche).
"""
import json
import sys

import bpy
import numpy as np


def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def oklab(rgb_lin):
    r, g, b = rgb_lin[..., 0], rgb_lin[..., 1], rgb_lin[..., 2]
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    L = 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_
    A = 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_
    B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
    return L, np.hypot(A, B), (np.degrees(np.arctan2(B, A)) + 360) % 360


def load_srgb(path):
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = "Non-Color"  # on veut les valeurs écrites dans le fichier (sRGB affichées)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)[::-1, :, :3]  # origine en haut


def measure(path, zones):
    img = load_srgb(path)
    h, w = img.shape[:2]
    out = {}
    for z in zones:
        rect, _, name = z.partition(":")
        x0, y0, x1, y1 = (float(v) for v in rect.split(","))
        px = img[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)].reshape(-1, 3)
        lin = srgb_to_linear(px).mean(axis=0)
        L, C, hh = oklab(lin)
        out[name or rect] = (round(float(L), 3), round(float(C), 3), round(float(hh), 1))
    return out


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    print("@@PASTILLES", json.dumps(measure(args[0], args[1:]), ensure_ascii=False))
