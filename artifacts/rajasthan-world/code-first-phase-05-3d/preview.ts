import { start } from '../code-first-phase-05-3a/preview';
import { makeDistrict } from '../code-first-phase-05-3c/district';

import { refineFort } from './architecture';

void start({
  revision: '05.3d',
  restoreMasonry: (query) => query.get('model') !== 'baseline' && query.get('masonry') !== 'r1',
  refineFort,
  makeDistrict,
  cameras: {
    placement: { position: [54, 69, 49], target: [0, .5, 0], fov: 36 },
    panorama: { position: [41.5, 26.5, 33], target: [0, .8, 0], fov: 34 },
    approach: { position: [34.2, .19, -7.35], target: [14.7, .68, -4.95], fov: 35 },
    entrance: { position: [27.3, .36, -5], target: [13.6, .82, -5], fov: 36 },
    foundation: { position: [-18.8, 1.12, 20.6], target: [-13.55, .29, 18.46], fov: 42 },
    rear: { position: [-42, 8.9, -41], target: [-4, 1, -7], fov: 36 },
    joint: { position: [-15.5, 1.65, 22.3], target: [-13.2, .63, 19.15], fov: 38 },
    courtyard: { position: [5, 8, 6.5], target: [4, 0, -2], fov: 48 },
    side: { position: [3, 5, -52], target: [0, .75, -16], fov: 40 },
    threshold: { position: [19.67, .177, -5.0], target: [15.27, .64, -5], fov: 41 },
    street: { position: [24.8, .28, -15.1], target: [13.5, 1.01, -.9], fov: 41 },
    roofline: { position: [31, 6.1, 11], target: [8.4, 1.65, -1.2], fov: 34 },
    south: { position: [14, 6.0, 31.8], target: [0, 1.4, 14], fov: 42 },
  },
});
