// 頂点の色で陰影を描いた面。外の景色や扉の奥に使う。
import { Color } from 'three';
import { lerp } from './math';
import type { Mesh } from './mesh';
import type { Vec2, Vec3 } from './types';

const { min, max, floor } = Math;

export const colorOf = (tint: string): Vec3 => {
  const { r, g, b } = new Color(tint);
  return [r, g, b];
};

export const mixColors = (point: Vec3, point2: Vec3, share: number): Vec3 => [
  lerp(point[0], point2[0], share),
  lerp(point[1], point2[1], share),
  lerp(point[2], point2[2], share)
];

const materialUv = (kind: number, u: number, v: number): Vec2 => [kind * 100 + u, v];

export const palette = (...tints: string[]): Vec3[] => tints.map(colorOf);

export const colorAlong = (points: Vec3[], share: number): Vec3 => {
  const at = min(0.9999, max(0, share)) * (points.length - 1);
  const whole = floor(at);
  return mixColors(points[whole], points[whole + 1], at - whole);
};

export const heightColors = (...stops: [number, string][]): ((y: number) => Vec3) => {
  const colors = stops.map(([y, tint]): [number, Vec3] => [y, colorOf(tint)]);
  return (y) => {
    const next = colors.findIndex(([stop]) => stop < y);
    if (next < 0) return colors[colors.length - 1][1];
    if (!next) return colors[0][1];
    const [above, point] = colors[next - 1];
    const [below, point2] = colors[next];
    return mixColors(point, point2, (above - y) / (above - below));
  };
};

export const paintedSheet = (
  out: Mesh,
  [columns, rows]: Vec2,
  surface: (share: number, up: number) => Vec3,
  point: Vec3,
  colorAt: (across: number, up: number, point: Vec3) => Vec3,
  kind = 0,
  spot: Vec2 = [1, 1]
) => {
  const corners = out.corners;
  const at = (column: number, row: number): Vec3 => surface(column / columns, row / rows);
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      const point2 = at(j, i);
      out
        .color(colorAt(j / columns, i / rows, point2))
        .corner(
          point2,
          point,
          ...materialUv(kind, (j / columns) * spot[0], kind && point[1] < 1 ? point2[1] : (i / rows) * spot[1])
        );
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < columns; j++) {
      const stride = columns + 1;
      const x = i * stride + j;
      const y = i * stride + j + 1;
      const c2 = (i + 1) * stride + j + 1;
      const z = (i + 1) * stride + j;
      const point2 = at(j, i);
      const point3 = at(j + 1, i);
      const point4 = at(j + 1, i + 1);
      const point5 = point3.map((x, index) => x - point2[index]);
      const point6 = point4.map((x_2, index) => x_2 - point2[index]);
      const z2 =
        point[0] * (point5[1] * point6[2] - point5[2] * point6[1]) +
          point[1] * (point5[2] * point6[0] - point5[0] * point6[2]) +
          point[2] * (point5[0] * point6[1] - point5[1] * point6[0]) >
        0;
      for (const [a2, b2, j] of [
        [x, y, c2],
        [x, c2, z]
      ]) {
        if (z2) {
          out.tri(corners + a2, corners + b2, corners + j);
        } else {
          out.tri(corners + a2, corners + j, corners + b2);
        }
      }
    }
  }
};
