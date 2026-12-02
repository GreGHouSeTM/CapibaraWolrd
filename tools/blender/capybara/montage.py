"""Assemble des images en planche (numpy + bpy, sans PIL).

blender -b --factory-startup -P montage.py -- --out planche.png --cols 2 img1.png img2.png ...
"""
import argparse
import sys

import bpy
import numpy as np


def load(p):
    im = bpy.data.images.load(p)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    bpy.data.images.remove(im)
    return a.reshape(h, w, 4)


def save(arr, path, fmt="PNG", quality=92):
    h, w = arr.shape[:2]
    im = bpy.data.images.new("out", w, h, alpha=False)
    im.pixels.foreach_set(arr.astype(np.float32).ravel())
    im.filepath_raw = path
    im.file_format = fmt
    sc = bpy.context.scene
    sc.render.image_settings.file_format = fmt
    if fmt == "WEBP":
        sc.render.image_settings.quality = quality
    sc.render.image_settings.color_mode = "RGB"
    im.save_render(path, scene=sc)
    bpy.data.images.remove(im)


def grid(imgs, cols, bg=(0.93, 0.91, 0.88)):
    h = max(i.shape[0] for i in imgs)
    w = max(i.shape[1] for i in imgs)
    rows = (len(imgs) + cols - 1) // cols
    out = np.ones((rows * h, cols * w, 4), np.float32)
    out[..., :3] = bg
    for k, im in enumerate(imgs):
        r, c = divmod(k, cols)
        y0 = (rows - 1 - r) * h  # origine en bas à gauche
        out[y0:y0 + im.shape[0], c * w:c * w + im.shape[1]] = im
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--cols", type=int, default=2)
    ap.add_argument("imgs", nargs="+")
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
    save(grid([load(p) for p in a.imgs], a.cols), a.out)
