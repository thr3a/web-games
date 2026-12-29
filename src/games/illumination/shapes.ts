import type { Vector3 } from 'three';
import type { Rgb } from './boxes';
import type { Blink } from './bulbs';
import { cellAt } from './grid';
import type { Act } from './show';
import { bulb, type World } from './world';

export const TAU = Math.PI * 2;
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const mix = (from: Rgb, to: Rgb, t: number): Rgb => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t
];

export const dim = (color: Rgb, strength: number): Rgb => [
  color[0] * strength,
  color[1] * strength,
  color[2] * strength
];

/** 節目の値の間をなめらかにつなぐ。stops は [位置, 値] の並び */
export const curve = (stops: readonly (readonly [number, number])[], at: number) => {
  const next = stops.findIndex(([position]) => position >= at);
  if (next < 0) return stops[stops.length - 1][1];
  if (next === 0) return stops[0][1];
  const [x0, y0] = stops[next - 1];
  const [x1, y1] = stops[next];
  const t = (at - x0) / (x1 - x0);
  return y0 + (y1 - y0) * t * t * (3 - 2 * t);
};

/** 球の表面に、すき間が均等になるよう点を並べる */
export const onSphere = (count: number, visit: (nx: number, ny: number, nz: number, index: number) => void) => {
  for (let i = 0; i < count; i++) {
    const ny = 1 - ((i + 0.5) / count) * 2;
    const flat = Math.sqrt(1 - ny * ny);
    const angle = i * GOLDEN_ANGLE;
    visit(Math.cos(angle) * flat, ny, Math.sin(angle) * flat, i);
  }
};

/** 床に埋めた電球。歩ける平らな所にだけ置く */
export const floorBulb = (
  world: World,
  x: number,
  z: number,
  size: number,
  color: Rgb,
  strength: number,
  power: number,
  act?: Act,
  blink?: Blink
) => {
  const { grid } = world;
  const cell = cellAt(grid, x, z);
  if (cell < 0 || grid.kind[cell] === null || grid.blocked[cell] || grid.height[cell] !== 0) return;
  bulb(world, x, 0.04, z, size, color, strength, power, blink, act);
};

/** 2点の間に、まっすぐ電球を並べる */
export const row = (
  world: World,
  from: Vector3,
  to: Vector3,
  gap: number,
  size: number,
  color: Rgb,
  strength: number,
  power: number
) => {
  const count = Math.max(1, Math.round(from.distanceTo(to) / gap));
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const z = from.z + (to.z - from.z) * t;
    bulb(world, x, y, z, size, color, strength, power);
  }
};
