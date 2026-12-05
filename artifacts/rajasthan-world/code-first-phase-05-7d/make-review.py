"""Build the Kumbhalgarh evidence sheets and sample matched photo patches."""

import argparse
import json
from pathlib import Path
import runpy

from PIL import Image, ImageStat

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
SHEET = runpy.run_path(str(HERE.parent / 'code-first-phase-05-7a/make-review.py'))['sheet']


def make_review(frames):
    REVIEW.mkdir(exist_ok=True)

    def sheet(name, title, rows, **options):
        SHEET(name, title, [[(frames / (key + '.jpg'), label) for key, label in row]
                           for row in rows], directory=REVIEW, **options)

    def pair(name, title, key):
        sheet(name, title, [[('before-' + key, '05.7C baseline'), ('after-' + key, '05.7D corrected')]])

    pair('owner-angle-before-after', 'Kumbhalgarh · reconstructed owner orbit', 'owner')
    pair('gateway-connection-before-after', 'Kumbhalgarh · oblique view behind the gatehouse', 'rear')
    pair('wall-endpoint-diagnostics', 'Kumbhalgarh · wireframe and endpoint markers', 'wireframe')
    sheet('wall-continuity-overview', 'Kumbhalgarh · corrected defensive junctions and wall circuit', [
        [('after-medium', 'Elevated regional approach'), ('after-walls', 'Outer wall overview')],
        [('after-owner', 'Gatehouse from the west'), ('after-rear', 'Gatehouse from inside the circuit')],
    ])
    sheet('colour-profile-diagnostics', 'Kumbhalgarh · matched geometry and lighting experiment', [
        [('before-regional-colour', 'A · atlas geometry and atlas light'), ('diagnostic-b', 'B · atlas geometry and old native light')],
        [('diagnostic-c', 'C · native geometry and atlas light'), ('before-native-colour', 'D · native geometry and old native light')],
        [('after-native-colour', 'E · corrected native'), ('after-regional-colour', 'E · corrected atlas')],
    ])
    sheet('regional-native-colour-comparison', 'Kumbhalgarh · matched scale on the two corrected profiles', [[
        ('after-regional-colour', '208× regional representation'), ('after-native-colour', 'Native inspection representation')
    ]])
    pair('approach-before-after', 'Kumbhalgarh · unchanged approach camera', 'approach')
    pair('full-map-before-after', 'Rajasthan · unchanged 208× overview camera', 'wide')
    sheet('entrance-comparison', 'Kumbhalgarh · Chapter 03 entrance candidates', [[
        ('after-entrance', 'Interpreted gatehouse'), ('after-ram-pol', 'Documented Ram Pol')
    ]])
    sheet('mobile-comparison', 'Kumbhalgarh · Chrome Pixel 7 emulation', [[
        ('before-mobile', '05.7C baseline'), ('after-mobile', '05.7D corrected')
    ]], width=920, height=810)

    patches = {
        'defensive rubble': (.417, .844, 8),
        'gateway sandstone': (.463, .727, 6),
        'summit palace plaster': (.516, .155, 4),
        'crenellation': (.432, .757, 4),
        'paving': (.489, .866, 5),
        'timber': (.489, .765, 5),
    }
    files = dict(A='before-regional-colour', B='diagnostic-b', C='diagnostic-c',
                 D='before-native-colour', E='after-native-colour', F='after-regional-colour')
    files.update({factor: 'only-' + factor for factor in ('direction', 'sun', 'hemi', 'fill', 'exposure')})
    samples = {}
    for tag, file in files.items():
        with Image.open(frames / (file + '.jpg')) as image:
            height, width = image.height, image.width
            samples[tag] = {}
            for label, (u, v, r) in patches.items():
                x, y = int(u * width), int(v * height)
                rgb = ImageStat.Stat(image.crop((x-r, y-r, x+r+1, y+r+1))).mean[:3]
                linear = [(c / 255 / 12.92 if c / 255 <= .04045
                           else ((c / 255 + .055) / 1.055) ** 2.4) for c in rgb]
                samples[tag][label] = dict(rgb=[round(c, 2) for c in rgb],
                                           luminance=round(sum(c*w for c, w in zip(linear, [.2126, .7152, .0722])), 4))
    evidence = json.loads((frames / 'measurements.json').read_text())
    evidence['colourPatches'] = dict(centers=patches, profiles=files, measurements=samples,
        method='Mean display-referred RGB converted to relative luminance. Fixed camera and patch positions. The residual includes terrain, texture LOD and shadows.')
    (REVIEW / 'measurements.json').write_text(json.dumps(evidence, indent=2)+'\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--frames', type=Path, default=HERE / 'private-review/frames')
    make_review(parser.parse_args().frames)
