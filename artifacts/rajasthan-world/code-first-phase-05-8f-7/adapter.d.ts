// The isolated Vite transform exposes the original terrain interpolator to the worker client.
import '../code-first-phase-05-6b/environment'
declare module '../code-first-phase-05-6b/environment' {
  export function leafTexture(): import("three").CanvasTexture
  export function sampleGrid(
    xs: number[],
    zs: number[],
    coords: ArrayLike<number>,
  ): (x: number, z: number) => number
}
