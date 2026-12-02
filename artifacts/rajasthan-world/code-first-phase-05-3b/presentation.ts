export const LANDMARK_SCALES = [1, 2.5, 3, 3.5, 4] as const;
export const DEFAULT_LANDMARK_SCALE = 3.5;
export function landmarkScale(query: URLSearchParams) {
  if (query.get('revision') === '05.3a') return 1;
  return LANDMARK_SCALES.find((scale) => scale === Number(query.get('scale'))) ?? DEFAULT_LANDMARK_SCALE;
}
