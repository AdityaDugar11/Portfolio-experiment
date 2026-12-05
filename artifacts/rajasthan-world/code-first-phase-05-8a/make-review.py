"""Copy unretouched hardware evidence and build public and private review sheets."""

import argparse
from pathlib import Path
import runpy
import shutil

HERE = Path(__file__).resolve().parent
SHEET = runpy.run_path(str(HERE.parent / 'code-first-phase-05-7a/make-review.py'))['sheet']
FRAMES = HERE / 'private-review/frames'
REVIEW = HERE / 'review'

VIEWS = [
    ('hero', 'Cinematic hero'), ('elevated-frontal', 'Elevated façade'),
    ('overview', 'Palace and ridge'), ('approach', 'Maota ascent'),
    ('jaleb-chowk', 'Jaleb Chowk'), ('ganesh-pol', 'Ganesh Pol'),
    ('courtyard', 'Private court'), ('palace-facade', 'Lake-facing façade'),
    ('chhatri-detail', 'Chhatri detail'), ('jharokha-detail', 'Jharokha detail'),
    ('masonry', 'Stone joints'), ('hillside-lake', 'Hillside and Maota'),
    ('defensive-walls', 'Ridge defenses'), ('rear-overview', 'Southern ranges'),
]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path)
    args = parser.parse_args()
    REVIEW.mkdir(exist_ok=True)
    for key, _ in [*VIEWS, ('mobile', '')]:
        shutil.copyfile(FRAMES / (key + '.jpg'), REVIEW / (key + '.jpg'))
    def frames(*pairs):
        return [(FRAMES / (key + '.jpg'), label) for key, label in pairs]
    SHEET('contact-sheet', 'Amber Fort · Chapter 04 hardware preview',
          [frames(*VIEWS[i:i+3]) for i in range(0, len(VIEWS), 3)], width=1850, height=346, directory=REVIEW)
    SHEET('entrance-candidates', 'Amber Fort · documented outer gates and inner threshold',
          [frames(('suraj-pol', 'Suraj Pol · eastern entry'), ('chand-pol', 'Chand Pol · western entry')),
           frames(('approach', 'Winding ascent from Maota'), ('ganesh-pol', 'Ganesh Pol · inner threshold'))],
          width=1640, directory=REVIEW)
    if args.reference:
        SHEET('owner-reference-comparison', 'Private · Amber hillside and approach composition', [
            [(args.reference.resolve(), 'Owner cinematic reference'), *frames(('hero', 'Standalone hardware render'))],
        ], width=1850, height=520, directory=HERE / 'private-review')

if __name__ == '__main__':
    main()
