"""Repack the documented local CC0 source images with Pillow."""
import argparse
from pathlib import Path

from PIL import Image, ImageEnhance, ImageChops

HERE = Path(__file__).resolve().parent
LIBRARY = HERE.parent / 'research/junagarh/materials'


def repack(src, name, channel, size):
    with Image.open(src) as original:
        image = original.convert('RGB').resize((size, size), Image.Resampling.LANCZOS)
        if name == 'ashlar' and channel == 'color':
            image = ImageEnhance.Color(image).enhance(.61)
            image = ImageChops.screen(image, Image.new('RGB', image.size, (43, 43, 46)))
        image.save(HERE / 'textures' / f'{name}-{channel}.webp', 'WEBP',
                   quality=88 if channel == 'color' else 92, method=4)
        return (src.stat().st_size, (HERE / 'textures' / f'{name}-{channel}.webp').stat().st_size)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Folder with independently downloaded maps')
    args = parser.parse_args()
    sets = {
        'wall': [(args.source / 'rabdentse-diff.jpg', 'color', 2048),
                 (args.source / 'rabdentse-nor_gl.jpg', 'normal', 1024),
                 (args.source / 'rabdentse-arm.jpg', 'arm', 1024)],
        'ashlar': [(LIBRARY / 'old_sandstone_02_2k/Diffuse.jpg', 'color', 2048),
                   (LIBRARY / 'old_sandstone_02_2k/nor_gl.jpg', 'normal', 1024),
                   (LIBRARY / 'old_sandstone_02_2k/arm.jpg', 'arm', 1024)],
        'plaster': [(LIBRARY / 'white_stucco_02/Diffuse.jpg', 'color', 1024),
                    (LIBRARY / 'white_stucco_02/nor_gl.jpg', 'normal', 512),
                    (LIBRARY / 'white_stucco_02/arm.jpg', 'arm', 512)],
        'paving': [(LIBRARY / 'stone_pavers/Diffuse.jpg', 'color', 1024),
                   (LIBRARY / 'stone_pavers/nor_gl.jpg', 'normal', 1024),
                   (LIBRARY / 'stone_pavers/arm.jpg', 'arm', 512)],
        'wood': [(LIBRARY / 'fine_grained_wood/Diffuse.jpg', 'color', 1024),
                 (LIBRARY / 'fine_grained_wood/nor_gl.jpg', 'normal', 512),
                 (LIBRARY / 'fine_grained_wood/Rough.jpg', 'arm', 512)],
        'rock': [(args.source / 'rock-diff.jpg', 'color', 1024),
                 (args.source / 'rock-nor_gl.jpg', 'normal', 1024),
                 (args.source / 'rock-arm.jpg', 'arm', 512)],
        'soil': [(args.source / 'soil-diff.jpg', 'color', 1024),
                 (args.source / 'soil-nor_gl.jpg', 'normal', 512),
                 (args.source / 'soil-rough.jpg', 'arm', 512)],
    }
    for name, channels in sets.items():
        print(name, [repack(source, name, channel, size) for source, channel, size in channels])


if __name__ == '__main__':
    main()
