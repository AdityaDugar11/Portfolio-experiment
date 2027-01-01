"""Read the inherited map files in place. Never change or repack the baseline."""
from pathlib import Path
import hashlib
import json
from PIL import Image, ImageStat

base = Path(__file__).resolve().parent
source = base.parent / 'code-first-phase-05-9a/dist/assets'
files = json.loads((base.parent / 'code-first-phase-05-8f-9/prefetch.json').read_text())[2]
report = {}
for name in files:
    family, kind, _ = name.split('-', 2)
    if family not in {'ashlar', 'wall', 'paving', 'rock', 'soil'} or name.startswith('soil-arm'):
        continue
    path = source / name
    with Image.open(path) as image:
        image.load()
        assert image.mode == 'RGB' and min(image.size) >= 512, name
        data = ImageStat.Stat(image)
        assert min(data.stddev[:2]) > 1, name
        if kind == 'normal':
            assert 105 < data.mean[0] < 147 and 105 < data.mean[1] < 147 and data.mean[2] > 190, name
        if kind == 'arm':
            assert 0 < data.mean[0] < 255 and 0 < data.mean[1] < 255, name
        report[name] = dict(size=image.size, bytes=path.stat().st_size,
            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            meanRGB=[round(x,2) for x in data.mean], stdRGB=[round(x,2) for x in data.stddev],
            usage={'color':'sRGB base colour','normal':'linear tangent XYZ','arm':'linear R occlusion, G roughness'}[kind])
assert len(report) == 14
evidence = base / 'evidence'
evidence.mkdir(exist_ok=True)
(evidence / 'material-maps.json').write_text(json.dumps(report, indent=2)+'\n')
print('Verified', len(report), 'read-only Chittorgarh scan maps,', sum(x['bytes'] for x in report.values()), 'bytes')
