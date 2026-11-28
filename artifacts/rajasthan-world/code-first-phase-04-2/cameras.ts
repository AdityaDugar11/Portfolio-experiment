import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

type Vec = [number, number, number];

export const exteriorEye: Vec = [27.2523, 2.15, 54];
const yaw = .51;
const focal = 680;
const horizon = 438;

export function exteriorPoint(u: number, v: number, z = 0): [number, number] {
  const [eyeX, eyeY, eyeZ] = exteriorEye;
  const q = (u - 500) / focal;
  const a = Math.sin(yaw), b = Math.cos(yaw);
  const x = eyeX + (z - eyeZ) * (-a + b * q) / (-b - a * q);
  const depth = -a * (x - eyeX) - b * (z - eyeZ);
  return [x, eyeY + (horizon - v) * depth / focal];
}

function aim(eye: Vec, azimuth: number, pitch: number): Vec {
  return [eye[0] - Math.sin(azimuth) * Math.cos(pitch) * 10,
    eye[1] + Math.sin(pitch) * 10, eye[2] - Math.cos(azimuth) * Math.cos(pitch) * 10];
}

const gateEye: Vec = [10.469, 1.208, 12.47];

export const views = {
  exterior: { eye: exteriorEye, target: aim(exteriorEye, yaw, 0), frame: [1000, 474], focal, shift: (237 - horizon) / 474, focus: [0, 6, 0], interior: false },
  approach: { eye: [-.75, 1.65, 15.95], target: [0, 5.15, 0], frame: [1600, 1200], focal: 970, shift: -.072, focus: [0, 6, 0], interior: false },
  gateway: { eye: gateEye, target: aim(gateEye, .627, .3301), frame: [600, 800], focal: 787.16, shift: 0, focus: [0, 6, 0], interior: true },
  detail: { eye: [3.3, 4.9, 6.85], target: [1.66, 7.1, -.12], frame: [1000, 800], focal: 1130, shift: 0, focus: [1.66, 7.1, 0], interior: true },
} satisfies Record<string, { eye: Vec; target: Vec; frame: number[]; focal: number; shift: number; focus: Vec; interior: boolean }>;

export type View = keyof typeof views;

export function setLens(camera: PerspectiveCamera, key: View, width: number, height: number) {
  const view = views[key];
  const aspect = width / height;
  const portrait = aspect < .72;
  const fit = portrait ? Math.max(.63, aspect / (view.frame[0] / view.frame[1]))
    : Math.min(1, aspect / (view.frame[0] / view.frame[1]));
  const half = view.frame[1] / (2 * view.focal * fit);
  camera.aspect = aspect;
  camera.fov = MathUtils.radToDeg(2 * Math.atan(half));
  camera.filmOffset = 0;
  const offsetX = key === 'approach' ? .05 * width * fit : portrait && key === 'exterior' ? .18 * width : 0;
  const offsetY = (portrait && key === 'exterior' ? -.16 : view.shift * fit) * height;
  camera.setViewOffset(width, height, offsetX, offsetY, width, height);
  camera.updateProjectionMatrix();
}

export function cameraDirection(key: View) {
  return new Vector3(...views[key].target).sub(new Vector3(...views[key].eye)).normalize();
}
