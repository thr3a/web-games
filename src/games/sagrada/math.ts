import type { Vec3 } from './types';

export const { hypot, abs, cos, sin, PI, max } = Math;
export const TAU = PI * 2;
export const UP: Vec3 = [0, 1, 0];
export const DOWN: Vec3 = [0, -1, 0];

// a + b * scale
export const add = (a: Vec3, b: Vec3, scale = 1): Vec3 => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale
];

export const scale3 = (a: Vec3, scale: number): Vec3 => [a[0] * scale, a[1] * scale, a[2] * scale];

export const subtract = (a: Vec3, b: Vec3): Vec3 => add(a, b, -1);

export const mix3 = (a: Vec3, b: Vec3, share: number): Vec3 => add(a, subtract(b, a), share);

export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];

export const normalize = (a: Vec3): Vec3 => {
  const size = hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};

export const lerp = (a: number, b: number, share: number): number => a + (b - a) * share;

export const smoothstep = (from: number, to: number, value: number): number => {
  const share = Math.min(1, max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

// 同じ引数なら必ず同じ値になる乱数(0〜1)
export const hash = (...values: number[]): number => {
  let state = 2166136261;
  for (const value of values) state = Math.imul(state ^ Math.round(value * 1e3), 16777619) ^ (state >>> 13);
  state = Math.imul(state ^ (state >>> 15), 2246822507);
  return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
};
