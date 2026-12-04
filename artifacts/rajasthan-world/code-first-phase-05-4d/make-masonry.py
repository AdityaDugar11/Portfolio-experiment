"""Bake tileable native-scale sandstone using CC0 scan grain and original joints."""

from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
W, H = 2048, 1024
METRES_X, METRES_Y = 10.4, 5.6
rng = np.random.default_rng(548)
x = np.arange(W, dtype=np.float32)[None, :] / W * METRES_X
y = np.arange(H, dtype=np.float32)[:, None] / H * METRES_Y


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def field(width, height):
    # Repeat a padded noise tile before interpolation so opposite images share their derivatives.
    pattern = rng.random((height, width), dtype=np.float32)
    img = Image.fromarray(np.tile(pattern, (3, 3)))
    return np.asarray(img.resize((W * 3, H * 3), Image.Resampling.BICUBIC))[H:H*2, W:W*2] - .5


grain = field(174, 103)
edge = field(110, 57)
cloud = field(34, 19)
wash = field(10, 7)
rock = Image.open(HERE.parent / "code-first-phase-04-1/stone/Diffuse.jpg").convert("L")
photo = np.asarray(rock.resize((512, 512), Image.Resampling.LANCZOS), dtype=np.float32) / 255
photo = np.tile(photo, (2, 4))
smoothed = np.asarray(Image.fromarray(np.uint8(photo * 255)).filter(ImageFilter.GaussianBlur(10)),
                      dtype=np.float32) / 255
crushed = photo - smoothed  # The scan contributes fine grain, not its original lighting gradient.

course_heights = rng.uniform(.31, .57, 13)
course_limits = np.r_[0, np.cumsum(course_heights / course_heights.sum() * METRES_Y)]
warped_y = np.mod(y + .025 * cloud + .015 * edge, METRES_Y)
courses = np.searchsorted(course_limits, warped_y, side="right") - 1
horizontal = np.minimum(warped_y - course_limits[courses], course_limits[courses + 1] - warped_y)
joint = horizontal.astype(np.float32).copy()
variation = np.zeros_like(joint)
height_face = np.zeros_like(joint)
scrapes = np.zeros_like(joint)

for row in range(len(course_heights)):
    block_count = int(rng.integers(10, 16))
    widths = rng.uniform(.43, 1.30, block_count)
    bounds = np.r_[0, np.cumsum(widths / widths.sum() * METRES_X)]
    where = courses == row
    local = np.broadcast_to(x, joint.shape)[where]
    shifted = np.mod(local + float(rng.uniform(0, METRES_X)) + .059 * cloud[where] + .033 * edge[where], METRES_X)
    col = np.searchsorted(bounds, shifted, side="right") - 1
    vertical = np.minimum(shifted-bounds[col], bounds[col+1]-shifted)
    joint[where] = np.minimum(joint[where], vertical)
    variation[where] = rng.uniform(-.13, .115, block_count)[col]
    height_face[where] = rng.uniform(.006, .026, block_count)[col]
    scrapes[where] = rng.random(block_count)[col]

margin = joint + edge * .017 + grain * .012 - smooth(.15, .43, cloud) * .022
stone = smooth(.012, .033, margin)
bevel = smooth(.018, .069, margin)
grain_rgb = crushed * .48 + edge * .06 + grain * .032
pits = smooth(.17, .42, -edge + .28 * grain)
stain = smooth(.09, .42, wash + .42 * cloud) * (.15 + .19 * scrapes)
lum = 1.0 + variation + grain_rgb + cloud * .13 - stain - (1-bevel) * .10 - pits * .045
rock_rgb = np.array([.627, .413, .324], dtype=np.float32)[None, None, :] * lum[:, :, None]
rock_rgb += variation[:, :, None] * np.array([.06, .095, .12], dtype=np.float32)
joint_rgb = np.array([.578,.447,.355], dtype=np.float32) * (
    .87 + .25 * cloud + .36 * grain_rgb - stain*.48)[:, :, None]
albedo = joint_rgb * (1-stone[:, :, None]) + rock_rgb * stone[:, :, None]
relief = bevel * (.019 + height_face + cloud*.022 + grain*.004 + crushed*.010) - pits*.005
relief += (1-stone) * (cloud*.004 + grain*.002)
dx = (np.roll(relief,-1,axis=1) - np.roll(relief,1,axis=1)) * (W/METRES_X) * .5
dy = (np.roll(relief,-1,axis=0) - np.roll(relief,1,axis=0)) * (H/METRES_Y) * .5
normal = np.stack((-dx, dy, np.ones_like(dx)), axis=2)
normal /= np.linalg.norm(normal, axis=2, keepdims=True)
roughness = np.clip(.86 - .19*stone + .13*cloud + .08*pits - .12*scrapes, .52, .96)

for name, data, quality in [
    ("sandstone-color.jpg", albedo, 93),
    ("sandstone-normal.jpg", normal * .5 + .5, 94),
    ("sandstone-roughness.jpg", roughness, 92),
]:
    image = Image.fromarray(np.uint8(np.clip(data, 0, 1) * 255 + .5))
    image.save(HERE / "maps" / name, quality=quality, subsampling=0)
