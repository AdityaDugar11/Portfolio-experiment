"""Lay out matched hardware captures and the optional private owner reference."""

import argparse
from pathlib import Path
import runpy


HERE = Path(__file__).resolve().parent
REVIEW = HERE / 'review'
sheet = runpy.run_path(str(HERE.parent / 'code-first-phase-05-7a' / 'make-review.py'))['sheet']


def frame(name, label):
    return REVIEW / f'{name}.jpg', label


def pair(key):
    return [frame('before-'+key, '05.7B'), frame('after-'+key, '05.7C')]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path)
    parser.add_argument('--owner-approach', type=Path)
    parser.add_argument('--owner-regional', type=Path)
    args = parser.parse_args()

    def make(name, title, rows, **options):
        sheet(name, title, rows, directory=REVIEW, **options)

    make('material-diagnostic-comparison', 'Kumbhalgarh · controlled regional materials', [
        [frame('diagnostic-a', 'A · 05.7B'), frame('diagnostic-b', 'B · Deposit disabled'),
         frame('diagnostic-c', 'C · Normal and roughness')],
        [frame('diagnostic-d', 'D · Adapted 05.6C PBR'), frame('after-regional-contact', 'E · 05.7C calibrated')],
    ], width=2130, height=470)
    make('material-channel-controls', 'Controlled regional comparisons · matched camera and light', [
        [frame('diagnostic-b', 'Albedo only'), frame('diagnostic-c-normal', 'Normal only'),
         frame('diagnostic-c-arm', 'Roughness only')],
        [frame('diagnostic-c', 'Normal and roughness'), frame('diagnostic-c-ao', 'With AO'),
         frame('diagnostic-c-2k', 'Colour at source resolution')],
        [frame('diagnostic-d-flat', '05.6C without weathering'), frame('diagnostic-d', '05.6C with weathering')],
    ], width=1660, height=320)
    for file, title, key in [
        ('full-map-before-after', 'Rajasthan · identical map camera and exposure', 'wide'),
        ('regional-kumbhalgarh-before-after', 'Kumbhalgarh · identical regional approach', 'regional'),
        ('approach-before-after', 'Kumbhalgarh · owner’s approach preset', 'approach'),
        ('elevated-before-after', 'Kumbhalgarh · matched elevated frontal inspection', 'elevated'),
        ('rubble-masonry-comparison', 'Defensive rubble · courses, joints and surface relief', 'rubble'),
        ('gateway-sandstone-comparison', 'Monumental entrance · dressed stone, trim and plaster', 'cinematic'),
        ('summit-palace-comparison', 'Summit palace · lime plaster and sandstone trim', 'summit'),
        ('staircase-material-comparison', 'Staircase · stone paving and joints', 'stairs'),
        ('timber-material-comparison', 'Static door · dark timber grain', 'timber'),
    ]:
        make(file, title, [pair(key)], width=2060 if key in ['wide','approach','elevated'] else 1700, height=675 if key=='wide' else 545)
    make('entrance-comparison', 'Kumbhalgarh · both Chapter 03 entrance options', [
        [frame('before-cinematic', '05.7B · Cinematic entrance'), frame('after-cinematic', '05.7C · Cinematic entrance')],
        [frame('before-ram-pol', '05.7B · Documented Ram Pol'), frame('after-ram-pol', '05.7C · Documented Ram Pol')],
    ])
    make('mobile-comparison', 'Rajasthan and Kumbhalgarh · Chrome Pixel 7 emulation', [[
        frame('before-mobile-wide', '05.7B · Full map'),frame('after-mobile-wide', '05.7C · Full map'),
        frame('before-mobile-regional', '05.7B · Regional'),frame('after-mobile-regional', '05.7C · Regional'),
    ]], width=1480,height=760)
    if args.reference:
        private=HERE/'private-review'
        private.mkdir(exist_ok=True)
        rows=[[(args.reference,'Owner cinematic reference'),frame('before-elevated','05.7B'),
               frame('after-elevated','05.7C')]]
        if args.owner_approach:
            rows.append([(args.owner_approach,'Owner screenshot · approach'),frame('before-approach','05.7B · approach preset'),
                         frame('after-approach','05.7C · approach preset')])
        if args.owner_regional:
            rows.append([(args.owner_regional,'Owner screenshot · regional orbit'),frame('before-regional','05.7B · regional preset'),
                         frame('after-regional','05.7C · regional preset')])
        sheet('owner-context', 'Private · Kumbhalgarh material review', rows, width=2560,height=550,directory=private)


if __name__ == '__main__':
    main()
