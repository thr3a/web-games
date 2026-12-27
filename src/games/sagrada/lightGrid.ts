// 焼き込んだ光の格子。画像 2 枚に、光源ごとの明るさと向きが入っている。
import type { Literal, Vec3 } from './types';

export type LightSource = 'nativity' | 'passion' | 'white' | 'lamps' | 'sunDay' | 'sunGolden';

export const LIGHT_GRID = { from: [-33, 0.4, -46], step: [1.5, 1.6, 1.5], n: [45, 47, 67] } satisfies Literal;

export const LIGHT_SOURCES: LightSource[] = ['nativity', 'passion', 'white', 'lamps', 'sunDay', 'sunGolden'];

const LIGHT_PARTS = 4;

const [CELLS_X, CELLS_Y, CELLS_Z] = LIGHT_GRID.n;

const SLICES_ACROSS = 44;

export const LIGHT_IMAGE_WIDTH = SLICES_ACROSS * CELLS_X;

const BRIGHTNESS_ROWS = Math.ceil((LIGHT_SOURCES.length * CELLS_Z) / SLICES_ACROSS);

export const LIGHT_IMAGE_HEIGHT =
  (BRIGHTNESS_ROWS + Math.ceil((LIGHT_SOURCES.length * (LIGHT_PARTS - 1) * CELLS_Z) / SLICES_ACROSS)) * CELLS_Y;

export const lightPixel = (index: number, part: number, x: number, y: number, z: number) => {
  const slice = part
    ? BRIGHTNESS_ROWS * SLICES_ACROSS + (index * (LIGHT_PARTS - 1) + part - 1) * CELLS_Z + z
    : index * CELLS_Z + z;
  return (Math.floor(slice / SLICES_ACROSS) * CELLS_Y + y) * LIGHT_IMAGE_WIDTH + (slice % SLICES_ACROSS) * CELLS_X + x;
};

const sunDirection = (azimuth: number, altitude: number): Vec3 => {
  const around = (azimuth * Math.PI) / 180;
  const up = (altitude * Math.PI) / 180;
  return [Math.cos(around) * Math.cos(up), Math.sin(up), Math.sin(around) * Math.cos(up)];
};

export const SUN_DIRECTIONS = { sunDay: sunDirection(38, 20), sunGolden: sunDirection(204, 14) };

export const SUN_MAP = {
  wide: 528,
  tall: 256,
  z: [-12, 54],
  y: [0, 32],
  wall: 22,
  far: 60,
  apse: [33, -36.5],
  transept: [33, 15],
  pictures: 8
};

const NATIVITY_RANGE = 0.2623;

const PASSION_RANGE = 0.3121;

const WHITE_RANGE = 0.3692;

const LAMPS_RANGE = 0.1894;

const SUN_DAY_RANGE = 0.01264;

const SUN_GOLDEN_RANGE = 0.03144;

export const LIGHT_RANGES = {
  nativity: NATIVITY_RANGE,
  passion: PASSION_RANGE,
  white: WHITE_RANGE,
  lamps: LAMPS_RANGE,
  sunDay: SUN_DAY_RANGE,
  sunGolden: SUN_GOLDEN_RANGE
};
