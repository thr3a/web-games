// 天井の星形の照明。

import type { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { add, DOWN, mix3, TAU } from '../math';
import { createMesh, type Mesh } from '../mesh';
import type { Model } from '../model';
import type { StarShape } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';

const { cos, sin, PI } = Math;

export const EMBLEMS = {
  dotted: [0, 1],
  monogram: [1, 1],
  loops: [2, 1],
  nail: [3, 1],
  cross: [0, 2],
  flower: [1, 2]
} satisfies Literal;

export const fanFrom = (pane: Mesh, point: Vec3, points: Vec3[], uvAt: (corner: number) => Vec2) => {
  points.forEach((point2, index) => {
    const next = (index + 1) % points.length;
    pane.flat([point, point2, points[next]], DOWN, [uvAt(-1), uvAt(index), uvAt(next)]);
  });
};

const buildStarShape = ({ points, r, glass, look, turn = 0 }: StarShape, high: boolean) => {
  const web = createMesh();
  const pane = createMesh();
  const ring = createMesh();
  const glassRadius = r * glass;
  const polar = (angle: number, radius: number, y: number): Vec3 => [
    cos(angle + turn) * radius,
    y,
    sin(angle + turn) * radius
  ];
  const turnStep = TAU / points;
  const quarterTurn = PI / 2;
  const arcSteps = high ? 3 : 1;
  for (let i = 0; i < points; i++) {
    const angle = quarterTurn + i * turnStep;
    const point = polar(angle, r, 0);
    const point2 = polar(angle + turnStep, r, 0);
    const point3 = polar(angle - turnStep / 2, glassRadius, -0.06 * r);
    const point4 = polar(angle + turnStep / 2, glassRadius, -0.06 * r);
    const point5 = polar(angle + turnStep / 2, r * (0.86 + 0.06 * (points / 12 - 1)), 0.12 * r);
    web.flat([point, point3, point4], DOWN);
    for (const [point3, way] of [
      [point, 1],
      [point2, -1]
    ] satisfies Literal) {
      const point6 = add(mix3(point, point2, 0.5), [0, 0, 0]);
      const arcPoint = (share: number): Vec3 =>
        add(mix3(point3, point6, share), add(point5, point6, -1), share * (2 - share));
      for (let j = 0; j < arcSteps; j++) {
        const point = arcPoint(j / arcSteps);
        const point2 = arcPoint((j + 1) / arcSteps);
        web.flat(way > 0 ? [point4, point, point2] : [point4, point2, point], DOWN);
      }
    }
  }
  const length = high ? 24 : 12;
  const circle = (radius: number, y3: number): Vec3[] =>
    Array.from({ length }, (_, index) => polar((index / length) * TAU, radius, y3));
  const pictureUv = ([x2, , z2]: Vec3): Vec2 => {
    const cosine = cos(turn);
    const sine = sin(turn);
    return [look[0] + 0.5 + x2 * cosine + z2 * sine, look[1] + 0.5 - x2 * sine + z2 * cosine];
  };
  const outline = circle(0.492, 0).map(pictureUv);
  fanFrom(pane, [0, -0.062 * r, 0], circle(glassRadius * 1.01, -0.062 * r), (corner) =>
    corner < 0 ? pictureUv([0, 0, 0]) : outline[corner]
  );
  if (high) {
    const points = circle(glassRadius * 1.02, -0.062 * r - 0.012);
    const points2 = circle(glassRadius * 0.975, -0.062 * r - 0.012);
    points.forEach((point, index) => {
      ring.flat([point, points[(index + 1) % length], points2[(index + 1) % length], points2[index]], DOWN);
    });
  }
  return { web, pane, ring };
};

export const addStars = (model: Model, star: StarShape, places: Matrix4[]) => {
  const { web, pane, ring } = buildStarShape(star, model.high);
  model.many(MATERIALS.concrete, web, places);
  model.many(MATERIALS.emblem, pane, places);
  model.many(MATERIALS.dark, ring, places);
};
