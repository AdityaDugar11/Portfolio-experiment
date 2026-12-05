"""Lay out complete hardware browser captures and optional private references."""

import argparse
import json
from pathlib import Path
import runpy
import shutil

HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
sheet = runpy.run_path(str(HERE.parent / 'code-first-phase-05-7a' / 'make-review.py'))['sheet']


def frame(name, title):
    return REVIEW / f'{name}.jpg', title


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fort-reference', type=Path)
    parser.add_argument('--atlas-reference', type=Path)
    args = parser.parse_args()
    evidence = json.loads((REVIEW / 'measurements.json').read_text())
    selected = str(evidence['recommendation'])
    default = f'wide-{selected}'

    def make(name, title, rows, **options):
        sheet(name, title, rows, directory=REVIEW, **options)

    make('diagnostic-contact-sheet', 'Kumbhalgarh visibility diagnosis · original full-map camera', [
        [frame('a-057a', 'A · 05.7A at 42x'), frame('b-highlight', 'B · Architecture highlight')],
        [frame('c-no-vegetation', 'C · Vegetation hidden'), frame('d-wall-only', 'D · Extended walls alone')],
        [frame(default, 'E · 05.7B regional presentation')],
    ])
    make('full-map-before-after', 'Rajasthan · full map at the same pose and exposure', [[
        frame('a-057a', '05.7A · original 42x integration'), frame(default, f'05.7B · {selected}x architectural core')
    ]], width=2280, height=725)
    make('regional-candidate-comparison', 'Architectural scale study · same two cameras for all candidates', [
        [frame(f'wide-{scale}', f'{scale}x · full map') for scale in (156,208,260)],
        [frame(f'three-{scale}', f'{scale}x · three forts') for scale in (156,208,260)],
    ], width=2200, height=480)

    def dims(data):
        p = data['prominence']['core']
        return f"{p['width']:.0f} x {p['height']:.0f} px projected"

    make('architectural-prominence', 'Gate, courts and palace · same full-map camera', [
        [frame('old-core-highlight', '05.7A · '+dims(evidence['before'])),
         frame('new-core-highlight', '05.7B · '+dims(evidence['scales'][selected]))],
        [frame('old-three', '05.7A · regional view'), frame(f'three-{selected}', '05.7B · regional view')],
    ])
    shutil.copyfile(REVIEW / f'three-{selected}.jpg', REVIEW / 'three-fort-overview.jpg')
    make('entrance-comparison', 'Kumbhalgarh · native Chapter 03 inspection options', [[
        frame('cinematic-entrance', 'Interpreted monumental entrance'), frame('documented-ram-pol', 'Documented Ram Pol')
    ]])
    make('mobile-comparison', 'Rajasthan and Kumbhalgarh · Chrome Pixel 7 emulation', [[
        frame('mobile-overview', 'Full Rajasthan map'), frame('mobile-medium', 'Regional Kumbhalgarh'),
    ]], width=900, height=760)
    rows = []
    if args.atlas_reference:
        rows.append([(args.atlas_reference, 'Owner miniature reference'), frame(default, '05.7B full map')])
    if args.fort_reference:
        rows.append([(args.fort_reference, 'Owner Kumbhalgarh reference'), frame('kumbhalgarh-close-inspection', 'Native close inspection')])
    if rows:
        directory = HERE / 'private-review'
        directory.mkdir(exist_ok=True)
        sheet('owner-context', 'Private · owner references and browser renders', rows, directory=directory)


if __name__ == '__main__':
    main()
