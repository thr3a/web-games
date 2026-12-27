// 朗読台。

import { MATERIALS } from '../materials';
import { UP } from '../math';
import { createMesh } from '../mesh';
import type { Model } from '../model';
import { PRESBYTERY } from '../plan';
import type { Literal, Vec2, Vec3 } from '../types';
import { addBlock } from './presbytery';

const AMBO = { x: -3.76, z: -10 };

export const buildAmbo = (model: Model) => {
  const { x, z } = AMBO;
  const bronzeMesh = createMesh();
  const outline: Vec2[] = [
    [0.995, 0.008],
    [1.12, 0.045],
    [1.45, 0.131],
    [1.72, 0.198],
    [1.82, 0.215],
    [1.93, 0.206],
    [2.12, 0.174],
    [2.4, 0.143],
    [2.6, 0.128],
    [2.72, 0.13],
    [2.81, 0.154],
    [2.88, 0.2],
    [2.925, 0.228],
    [2.955, 0.224],
    [3.003, 0.15]
  ];
  const sides = model.high ? 24 : 10;
  bronzeMesh.sheet(
    sides,
    outline.length - 1,
    (around, up) => {
      const [y2, radius] = outline[Math.round(up * (outline.length - 1))];
      const angle = -around * Math.PI * 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const squareness = 1 / (Math.abs(cosine) ** 3 + Math.abs(sine) ** 3) ** (1 / 3);
      const z2 = z - 0.05 + sine * radius * squareness * 0.8;
      const x2 = 0.48 * Math.min(1, Math.max(0, (y2 - 2.6) / 0.3));
      return [x + cosine * radius * squareness, y2 + x2 * (z2 + 9.72), z2];
    },
    { uClosed: true }
  );
  model.add(MATERIALS.bronze, bronzeMesh);
  const whiteMesh = createMesh();
  const x2 = -3.99;
  const x3 = -3.375;
  const z2 = -9.72;
  const z3 = -10.27;
  const deskAt = (lift: number): Vec3[] => [
    [x2, 3.05 + lift, z2],
    [x3, 3.05 + lift, z2],
    [x3, 2.785 + lift, z3],
    [x2, 2.785 + lift, z3]
  ];
  const points = deskAt(0);
  const points2 = deskAt(-0.035);
  whiteMesh.flat(points, UP);
  whiteMesh.flat(points2, [0, -1, 0]);
  for (const [edge, point] of [
    [0, [0, 0, 1]],
    [1, [1, 0, 0]],
    [2, [0, 0, -1]],
    [3, [-1, 0, 0]]
  ] satisfies Literal) {
    const next = (edge + 1) % 4;
    whiteMesh.flat([points2[edge], points2[next], points[next], points[edge]], point);
  }
  addBlock(
    whiteMesh,
    [
      [-2.95, -11.1],
      [-4.35, -11.1],
      [-4.85, -10.62],
      [-4.4, -10.16],
      [-3.17, -10.16],
      [-2.72, -10.6]
    ],
    PRESBYTERY.front,
    PRESBYTERY.front + 0.125
  );
  model.add(MATERIALS.white, whiteMesh);
  model.add(
    MATERIALS.red,
    createMesh().level(
      [
        [-3.75, -10.86],
        [-3.42, -10.64],
        [-3.75, -10.42],
        [-4.08, -10.64]
      ],
      PRESBYTERY.front + 0.131
    )
  );
};
