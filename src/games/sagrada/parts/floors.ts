// 身廊と側廊の床。

import { MATERIALS } from '../materials';
import { createMesh, type Mesh, ring } from '../mesh';
import type { Model } from '../model';
import { BAY } from '../plan';
import type { Vec2, Vec3, Vec4 } from '../types';

const FLOOR = {
  level: { red: 0.012, tile: 0.018, disc: 0.024 },
  wide: 1.22,
  narrow: 0.6,
  foot: -6.79,
  wideEnd: 6.75,
  diamond: 11.2,
  diamonds: 5,
  half: 0.6,
  field: { x0: 6.7, x1: 14.9, z0: -7.5, z1: 6.7, frame: 1.3 },
  emblem: {
    z: 0.07,
    arm: 0.62,
    wide: 1.22,
    z0: -1.15,
    z1: 1.27,
    mid0: -0.55,
    mid1: 0.69,
    r: 0.85
  }
};

export const buildFloors = (model: Model) => {
  const { level, wide, narrow, half, diamond, wideEnd, field, emblem } = FLOOR;
  const floorMesh = createMesh();
  const inset = half * 0.99;
  const acrossLines: Vec4 = [-33, BAY / 2 - inset, BAY / 2, 33];
  const alongLines: Vec4 = [-45, diamond + 3.5 * BAY, diamond + 3.5 * BAY + inset, 53];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      floorMesh.level(
        [
          [acrossLines[i], alongLines[j]],
          [acrossLines[i + 1], alongLines[j]],
          [acrossLines[i + 1], alongLines[j + 1]],
          [acrossLines[i], alongLines[j + 1]]
        ],
        0
      );
    }
  }
  floorMesh.level(
    [
      [-4.4, 53],
      [4.4, 53],
      [4.4, 53.5],
      [-4.4, 53.5]
    ],
    0
  );
  model.add(MATERIALS.floor, floorMesh);
  const stripMesh = createMesh();
  const grayMesh = createMesh();
  const basaltMesh = createMesh();
  stripMesh.level(
    [
      [-wide, FLOOR.foot],
      [wide, FLOOR.foot],
      [wide, wideEnd],
      [-wide, wideEnd]
    ],
    level.red
  );
  // ひし形の模様の間をつなぐ帯。入口側の端だけは square で四角い
  const diamondStrip = (start: number, end: number, square = false) => {
    const head: Vec2[] = square
      ? [
          [-narrow, start],
          [narrow, start]
        ]
      : [
          [0, start],
          [narrow, start + half]
        ];
    const tail: Vec2[] = square ? [] : [[-narrow, start + half]];
    stripMesh.level([...head, [narrow, end - half], [0, end], [-narrow, end - half], ...tail], level.red);
  };
  diamondStrip(wideEnd, diamond - half, true);
  for (let i = 0; i < FLOOR.diamonds; i++) {
    const middle = diamond + i * BAY;
    stripMesh.level(
      [
        [0, middle - half],
        [half, middle],
        [0, middle + half],
        [-half, middle]
      ],
      level.red
    );
    if (middle + 1 < 45) {
      diamondStrip(middle + half, middle + BAY - half);
    }
  }
  const rectangle = (mesh: Mesh, wide: number, right: number, near: number, far: number, y = level.red) =>
    mesh.level(
      [
        [wide, near],
        [right, near],
        [right, far],
        [wide, far]
      ],
      y
    );
  const { x0, x1, frame } = field;
  const crossNear = emblem.z0;
  const crossFar = emblem.z1;
  rectangle(stripMesh, -x0, -wide, crossNear, crossFar);
  rectangle(stripMesh, wide, x1, crossNear, crossFar);
  const basaltDot = (x: number, z: number) => rectangle(basaltMesh, x - 0.14, x + 0.14, z - 0.14, z + 0.14);
  for (let i = 1; i <= 5; i++) {
    for (let z = diamond + (i % 2) * BAY * 0.5; z < 48; z += BAY) {
      for (const side of [-1, 1]) {
        basaltDot(side * i * BAY * 0.5, z);
      }
    }
  }
  const fieldMesh = createMesh();
  for (const [near, far] of [
    [field.z0, crossNear],
    [crossFar, field.z1]
  ]) {
    rectangle(stripMesh, x0, x0 + frame, near, far);
    rectangle(stripMesh, x1 - frame * 0.45, x1, near, far);
    rectangle(fieldMesh, x0 + frame, x1 - frame * 0.45, near, far);
  }
  for (const x of [18.9, 26.4]) {
    grayMesh.level(
      [
        [x, 0.1],
        [x + 3.3, 3],
        [x - 3.3, 3]
      ],
      level.red
    );
  }
  const reach = BAY / 2 - half;
  const strip = (line: Vec2[]) => stripMesh.level(line, level.red);
  strip([
    [-x0, -half],
    [-x0, half],
    [-11.25 + 2 * half, half],
    [-11.25 + half, 0],
    [-11.25 + 2 * half, -half]
  ]);
  for (const x of [-15, -22.5]) {
    strip([
      [x - reach, 0],
      [x - reach + half, -half],
      [x + reach - half, -half],
      [x + reach, 0],
      [x + reach - half, half],
      [x - reach + half, half]
    ]);
    for (const z of [-3.75, 3.75]) {
      basaltDot(x, z);
    }
  }
  for (const x of [-11.25, -18.75, -26.25]) {
    strip([
      [x, -half],
      [x + half, 0],
      [x, half],
      [x - half, 0]
    ]);
  }
  const brokenMesh = createMesh().level(
    [
      [-0.62, emblem.z0],
      [emblem.arm, emblem.z0],
      [emblem.arm, emblem.mid0],
      [emblem.wide, emblem.mid0],
      [emblem.wide, emblem.mid1],
      [emblem.arm, emblem.mid1],
      [emblem.arm, emblem.z1],
      [-0.62, emblem.z1],
      [-0.62, emblem.mid1],
      [-1.22, emblem.mid1],
      [-1.22, emblem.mid0],
      [-0.62, emblem.mid0]
    ],
    level.tile
  );
  const disc = ring(0, emblem.z, emblem.r, emblem.r, model.high ? 48 : 24);
  const jmjMesh = createMesh().flat(
    disc.map(([x, z]): Vec3 => [x, level.disc, z]),
    [0, 1, 0],
    disc.map(([x, z]): Vec2 => [0.5 + (x / emblem.r) * 0.482, 0.5 - ((z - emblem.z) / emblem.r) * 0.482])
  );
  model.add(MATERIALS.gray, grayMesh);
  model.add(MATERIALS.basalt, basaltMesh);
  model.add(MATERIALS.strip, stripMesh);
  model.add(MATERIALS.field, fieldMesh);
  model.add(MATERIALS.broken, brokenMesh);
  model.add(MATERIALS.jmj, jmjMesh);
};
