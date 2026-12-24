"""Publish current hardware frames and keep the owner's reference comparison private."""

import argparse
from pathlib import Path
import runpy
import shutil

HERE = Path(__file__).resolve().parent
PREVIOUS = HERE.parent / 'code-first-phase-05-8a/review'
FRAMES = HERE / 'private-review/frames'
REVIEW = HERE / 'review'
SHEET = runpy.run_path(str(HERE.parent / 'code-first-phase-05-7a/make-review.py'))['sheet']

VIEWS = {
    'reference-comparable-hero': ('hero', 'Elevated Maota approach'),
    'elevated-frontal': ('elevated-frontal', 'Lake-side frontal view'),
    'full-palace-overview': ('overview', 'Four-court overview'),
    'lake-facing-facade': ('palace-facade', 'Lake-facing façade'),
    'architectural-massing': ('massing', 'Terraces and retaining walls'),
    'wall-connectivity-diagnostics': ('connectivity', 'Shared wall and bastion sockets'),
    'defensive-wall-overview': ('defensive-walls', 'Ridge defenses'),
    'suraj-pol': ('suraj-pol', 'Suraj Pol · eastern outer gate'),
    'chand-pol': ('chand-pol', 'Chand Pol · western outer gate'),
    'ganesh-pol': ('ganesh-pol', 'Ganesh Pol · inner threshold'),
    'jaleb-chowk': ('jaleb-chowk', 'Jaleb Chowk'),
    'private-court': ('courtyard', 'Private court'),
    'chhatri-detail': ('chhatri-detail', 'Chhatri detail'),
    'jharokha-detail': ('jharokha-detail', 'Jharokha detail'),
    'masonry': ('masonry', 'Masonry and portal depth'),
    'geological-detail': ('geology', 'Ridge beds and slope planting'),
    'hillside-lake': ('hillside-lake', 'Hillside and Maota Lake'),
    'rear-overview': ('rear-overview', 'Southern and western ranges'),
    'mobile': ('mobile', 'Pixel 7 emulation'),
}

def picture(directory, key, label):
    return directory / (key + '.jpg'), label


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path)
    args = parser.parse_args()
    REVIEW.mkdir(exist_ok=True)
    for public, (key, _) in VIEWS.items():
        shutil.copyfile(FRAMES / (key + '.jpg'), REVIEW / (public + '.jpg'))
    shutil.copyfile(FRAMES / 'measurements.json', REVIEW / 'measurements.json')

    def archived(key, label):
        return picture(PREVIOUS, key, label)

    def current(key, label):
        return picture(FRAMES, key, label)

    SHEET('architectural-diagnosis', 'Archived 05.8A · visual findings', [
        [archived('elevated-frontal', 'Shallow repeated ranges and little retaining height'),
         archived('defensive-walls', 'Independent defenses and abrupt perimeter ends')],
        [archived('ganesh-pol', 'Generic gate composition and shallow ornament'),
         archived('hillside-lake', 'Smooth slopes and dispersed surface boulders')],
    ], width=1700, height=440, directory=REVIEW)
    SHEET('hero-before-after', 'Amber · fixed 05.8A hero camera', [[
        archived('hero', '05.8A · rejected standalone exterior'),
        current('matched-058a', '05.8B · reconstructed standalone exterior'),
    ]], width=1920, height=500, directory=REVIEW)
    SHEET('wall-junction-before-after', 'Amber · fixed ridge camera and corrected close view', [
        [archived('defensive-walls', '05.8A · independent wall ends'),
         current('defensive-walls', '05.8B · shared wall, bastion and palace sockets')],
        [current('junction', '05.8B · southwest palace return'),
         current('connectivity', '05.8B · endpoint diagnostics')],
    ], width=1920, height=450, directory=REVIEW)
    rows=[current(key,label) for key,label in VIEWS.values() if key not in ('connectivity','mobile')]
    rows.append(current('approach','Ascending Maota approach'))
    SHEET('contact-sheet', 'Amber · native exterior and site review',
          [rows[i:i+3] for i in range(0,len(rows),3)], width=1870,height=344,directory=REVIEW)
    if args.reference:
        SHEET('owner-three-way', 'Private · Amber massing and approach', [[
            (args.reference.resolve(), 'Owner cinematic target'),
            archived('elevated-frontal', '05.8A · rejected hardware view'),
            current('hero', '05.8B · reconstructed hardware view'),
        ]], width=2300,height=470,directory=HERE/'private-review')


if __name__=='__main__':
    main()
