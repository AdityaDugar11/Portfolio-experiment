import { start } from '../code-first-phase-05-3a/preview';
import { makeDistrict } from './district';

void start({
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
    road: { position: [30.8, 3.1, 2.5], target: [27, .11, -7], fov: 38 },
    vegetation: { position: [-24, 1.5, 14.4], target: [-14.4, .82, 18.6], fov: 40 },
  },
});
