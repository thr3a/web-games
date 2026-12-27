// 受難のファサード側の聖母マリア像。

import { createBodyFrame } from '../bodyFrame';
import { createClay } from '../clay';
import { add, lerp, normalize, TAU } from '../math';
import type { Mesh } from '../mesh';
import { evenSteps } from '../outline';
import type { Vec2, Vec3, Vec4 } from '../types';
import {
  abs,
  addClayFigure,
  cos,
  drape,
  exp,
  foldsOf,
  insideBody,
  max,
  min,
  modelFace,
  modelStatueHand,
  PI,
  sin,
  valueAlong
} from './sculpt';

const MARY_CLOAK_LEFT: Vec2[] = [
  [0.54, -0.6],
  [0.94, -0.57],
  [1.02, -0.44],
  [1.16, -0.4],
  [1.36, -0.44],
  [1.48, -0.42],
  [1.57, -0.57],
  [1.72, -0.52],
  [1.84, -0.56],
  [1.95, -0.53],
  [2.02, -0.42],
  [2.13, -0.4],
  [2.24, -0.3]
];

const MARY_CLOAK_RIGHT: Vec2[] = [
  [0.5, 0.55],
  [0.7, 0.58],
  [1.02, 0.5],
  [1.16, 0.41],
  [1.3, 0.42],
  [1.52, 0.56],
  [1.68, 0.5],
  [1.77, 0.43],
  [1.94, 0.52],
  [2.07, 0.52],
  [2.22, 0.42],
  [2.32, 0.3]
];

const maryCloakDepth = (x: number, y: number) => {
  const out = max(0, abs(x) - 0.2);
  const side = x < 0 ? -1 : 1;
  return (
    -0.2 +
    1.5 * out * out +
    out * 0.42 * sin(y * 11.5 + (side < 0 ? 0.4 : 2.2)) +
    0.02 * sin(y * 17 + x * 9) +
    0.32 * max(0, 0.95 - y) ** 2
  );
};

const maryHem = (turn: number) =>
  0.85 +
  0.05 * sin(turn * 5.2 + 0.6) +
  0.03 * sin(turn * 9 - 0.4) +
  0.07 * exp(-(((turn - 0.12) / 0.16) ** 2)) +
  0.05 * exp(-(((turn + 0.75) / 0.2) ** 2));

const MARY_ROBE = [
  [0.76, -0.06, 0.06, 0.41, 0.3],
  [1.05, -0.05, 0.05, 0.32, 0.25],
  [1.45, -0.02, 0.03, 0.225, 0.19],
  [1.72, 0, 0.01, 0.17, 0.15],
  [1.93, 0.01, 0, 0.13, 0.115],
  [2.1, 0.01, 0, 0.16, 0.125],
  [2.25, 0.01, -0.01, 0.13, 0.095],
  [2.33, 0.01, -0.01, 0.065, 0.065]
];

const MARY_VEIL = [
  [1.78, 0.01, 0.05, 0.17, 0.135],
  [1.95, 0.01, 0.045, 0.195, 0.135],
  [2.12, 0.01, 0.03, 0.235, 0.135],
  [2.24, 0.01, 0.015, 0.2, 0.125],
  [2.36, 0.005, 0.01, 0.125, 0.105],
  [2.46, 0.005, 0.01, 0.11, 0.09]
];

const MARY_VEIL_EDGE: Vec3[] = [
  [1.78, 0.5, 0.95],
  [1.95, 0.42, 1.2],
  [2.12, 0.36, 1.5],
  [2.3, 0.62, 1.9],
  [2.46, 0.95, 2]
];

const MARY_ROBE_FOLDS: Vec4[][] = [
  ...[-1.15, -0.85, -0.58].map((turn, index): Vec4[] => [
    [1.85, turn * 0.8, 0.12, 0.006],
    [1.4, turn, 0.14, 0.03 + index * 0.004],
    [0.76, turn * 1.06, 0.16, 0.055]
  ]),
  [
    [1.6, 0.5, 0.2, 0.008],
    [1.3, 0.3, 0.2, 0.034],
    [1.05, -0.06, 0.18, 0.05],
    [0.76, -0.42, 0.2, 0.05]
  ],
  [
    [1.7, 0.72, 0.16, 0.01],
    [1.3, 0.56, 0.15, 0.036],
    [1, 0.24, 0.14, 0.055],
    [0.76, -0.02, 0.14, 0.055]
  ],
  ...[0.5, 0.78, 1.08].map((turn, index): Vec4[] => [
    [1.8, turn * 1.05, 0.1, 0.008],
    [1.35, turn * 1.08, 0.13, 0.034],
    [0.76, turn - 0.08, 0.15, 0.06 - index * 0.006]
  ])
];

export const buildMary = (mesh: Mesh, mesh2: Mesh, high: boolean) => {
  const clay = createClay();
  const [columns, rows] = high ? [16, 26] : [8, 13];
  const cloakPoint = (share: number, share2: number): Vec3 => {
    const leftY = lerp(0.54, 2.24, share2);
    const rightY = lerp(0.5, 2.32, share2);
    const x = lerp(valueAlong(MARY_CLOAK_LEFT, leftY), valueAlong(MARY_CLOAK_RIGHT, rightY), share);
    const y = lerp(leftY, rightY, share) + 0.05 * share2 * sin(share * PI);
    return [x, y, maryCloakDepth(x, y)];
  };
  mesh.sheet(columns + 2, rows, (across, up) => {
    const column = Math.round(across * (columns + 2)) - 1;
    const inside = max(0, min(columns, column));
    return column === inside
      ? cloakPoint(inside / columns, up)
      : add(cloakPoint(inside / columns, up), [column < 0 ? 0.012 : -0.012, 0, -0.05]);
  });
  mesh.sheet(
    3,
    rows,
    (across, up) => {
      const point = add(cloakPoint(across, up), [(0.5 - across) * 0.024, 0, -0.05]);
      return [point[0], point[1], min(point[2], -0.22)];
    },
    { flip: true }
  );
  mesh.sheet(
    high ? 14 : 8,
    high ? 3 : 1,
    (around, up) => {
      const angle = -around * TAU;
      const size = 0.9 + 0.2 * up + 0.05 * sin(angle * 3 + up * 2) + 0.03 * sin(angle * 5 - up * 3);
      return [0.01 + sin(-angle) * 0.32 * size, -0.06 + up * 0.66, -0.04 + cos(angle) * 0.26 * size];
    },
    { uClosed: true }
  );
  const outline: Vec2[] = [
    [0.5, -0.05],
    [0.86, -0.06],
    [1, -0.03],
    [1.03, 0.015],
    [0.94, 0.05],
    [0.5, 0.045],
    [0.02, 0.03]
  ];
  mesh.sheet(
    high ? 34 : 14,
    outline.length - 1,
    (around, out) => {
      const [size, lift] = outline[Math.round(out * (outline.length - 1))];
      const angle = around * TAU;
      const x = 0.57 * size * sin(angle);
      const z = 0.02 + 0.42 * size * cos(angle);
      return [
        x,
        0.62 - x * 0.08 - z * 0.24 + size * size * (0.045 * sin(angle * 3 - 1.7) + 0.022 * sin(angle * 7 - 1)) + lift,
        z
      ];
    },
    { uClosed: true }
  );
  const robeFolds = foldsOf(MARY_ROBE_FOLDS);
  const bellyBulge = (turn: number, y: number) => 0.05 * exp(-(((turn + 0.12) / 0.42) ** 2) - ((y - 1.34) / 0.2) ** 2);
  drape(mesh, MARY_ROBE, (turn, y) => robeFolds(turn, y) + bellyBulge(turn, y), {
    turns: () => [...evenSteps(-1.75, 1.75, high ? 46 : 17), ...evenSteps(1.75, TAU - 1.75, high ? 5 : 3).slice(1)],
    low: maryHem,
    top: 2.33,
    rows: high ? 18 : 8,
    lip: [
      [0.04, 0.004],
      [0.075, 0.1],
      [0.27, 0.16]
    ]
  });
  for (const [x, y, z] of [
    [-0.19, 0.69, 0.28],
    [0.09, 0.645, 0.31]
  ]) {
    mesh.tube(
      [
        [x, y + 0.24, z - 0.12],
        [x, y + 0.07, z - 0.075],
        [x + 0.002, y + 0.022, z - 0.01],
        [x + 0.006, y - 0.005, z + 0.09],
        [x + 0.01, y - 0.012, z + 0.155]
      ],
      [0.042, 0.04, 0.046, 0.045, 0.022],
      high ? 8 : 5,
      { ends: true }
    );
  }
  for (const side of [-1, 1]) {
    drape(mesh, MARY_VEIL, (turn, y) => 0.017 * abs(sin(turn * 7.5 + 0.9 * sin(y * 17 + side))) - 0.004, {
      turns: (y: number) => {
        const values = evenSteps(valueAlong(MARY_VEIL_EDGE, y, 1), valueAlong(MARY_VEIL_EDGE, y, 2), high ? 20 : 6);
        return side > 0 ? values : values.map((value) => -value).reverse();
      },
      low: (turn: number) => 1.81 + 0.14 * max(0, abs(turn) - 0.45) + 0.02 * sin(turn * 15),
      top: 2.46,
      rows: high ? 14 : 6,
      lip: [[0.05, 0.02]],
      side: 0.045
    });
  }
  drape(mesh, MARY_ROBE, () => 0.018, {
    turns: () => evenSteps(-1.1, 1.1, high ? 10 : 5),
    low: (turn: number) => 1.895 - turn * 0.006,
    top: 1.955,
    rows: 1,
    lip: [[0.04, 0]]
  });
  drape(mesh, MARY_ROBE, (turn, y) => robeFolds(turn, y) + 0.03, {
    turns: (y: number) => evenSteps(0.3, 0.3 + lerp(0.3, 0.5, (1.9 - y) / 0.5), 2),
    low: () => 1.42,
    top: 1.93,
    rows: high ? 6 : 3,
    lip: [[0.04, 0]],
    side: 0.04
  });
  for (const side of [-1, 1]) {
    const point: Vec3 = side < 0 ? [-0.27, 1.88, 0.04] : [0.26, 1.88, 0.04];
    const point2: Vec3 = side < 0 ? [-0.36, 1.82, 0.27] : [0.3, 1.84, 0.28];
    clay.limb([side * 0.15 + 0.01, 2.17, -0.01], point, 0.075, 0.072, 0.05);
    clay.limb(point, point2, 0.072, 0.058, 0.04);
    const point3: Vec3 = [point2[0] + side * 0.005, point2[1] - 0.24, point2[2] - 0.08];
    const point4 = normalize([1, 0, side * 0.35]);
    clay.limb(add(point2, [0, -0.03, -0.03]), point3, 0.075, 0.052, 0.04, [point4, 0.62]);
    clay.limb(add(point, [0, -0.03, 0]), point3, 0.075, 0.05, 0.05, [point4, 0.55]);
    clay.limb(add(point2, [0, -0.045, 0.045]), add(point3, [0, 0.05, 0.07]), 0.042, 0.03, 0.02, undefined, true);
    modelStatueHand(
      clay,
      add(point2, [0, 0.005, -0.01]),
      side < 0 ? [-0.55, 0.18, 0.8] : [0.4, 0.62, 0.68],
      side < 0 ? [0.1, 0.95, -0.15] : [-0.55, 0.6, -0.4],
      0.0102,
      side < 0 ? 1 : -1,
      high,
      0.2
    );
  }
  const head = createBodyFrame([0.005, 2.475, 0.035], [0, 1, 0.06], [-0.04, -0.13, 1], 0.0117);
  modelFace(clay, head, { brow: 0.45, lean: 0.94, young: true });
  head.egg(clay, [0, 3.4, -2.6], [9, 9, 9.6], 1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < (high ? 5 : 2); i++) {
      const strand = i * (high ? 1 : 2);
      head.rope(
        clay,
        [
          [side * (0.4 + strand * 0.3), 11.2 - strand * 0.3, 2.6 - strand * 1.9, 1.3],
          [side * (6 + strand * 0.5), 6.6, 5 - strand * 2, 1.7],
          [side * (7.7 + strand * 0.5), -1.5, 3.4 - strand * 1.8, 1.8],
          [side * (8 + strand * 0.9), -10, 2.6 - strand * 1.2, 1.9]
        ],
        0.8
      );
    }
  }
  addClayFigure(
    mesh,
    clay,
    [-0.62, 1.5, -0.24],
    [0.62, 2.68, 0.54],
    high ? 0.036 : 0.09,
    high
      ? [
          { lo: [-0.15, 2.3, -0.14], hi: [0.16, 2.66, 0.2], cell: 0.016 },
          { lo: [-0.52, 1.78, 0.29], hi: [-0.33, 1.97, 0.5], cell: 0.0215 },
          { lo: [0.28, 1.78, 0.29], hi: [0.46, 2.04, 0.5], cell: 0.0215 }
        ]
      : [{ lo: [-0.15, 2.33, -0.14], hi: [0.16, 2.66, 0.2], cell: 0.0285 }],
    insideBody(MARY_ROBE, 0.84)
  );
  const haloSides = high ? 24 : 16;
  const haloRadius = 0.235;
  const point: Vec3 = [0.005, 2.5, -0.13];
  const haloPoint = (angle: number, radius: number, lift = 0): Vec3 => [
    point[0] + sin(angle) * radius,
    point[1] + cos(angle) * radius,
    point[2] + lift
  ];
  mesh2.tube(
    Array.from({ length: haloSides + 1 }, (_, index) => haloPoint((index / haloSides) * TAU, haloRadius)),
    0.009,
    high ? 4 : 3
  );
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = haloPoint(((i + 0.5) / 12) * TAU, haloRadius);
    const starPoints = high ? 8 : 4;
    const outline = Array.from({ length: starPoints * 2 }, (_, index): Vec2 => {
      const angle = (index / starPoints) * PI;
      const radius = index % 2 ? 0.012 : 0.033;
      return [x + sin(angle) * radius, y + cos(angle) * radius];
    });
    for (let j = 0; j < outline.length; j++) {
      const spot = outline[j];
      const spot2 = outline[(j + 1) % outline.length];
      mesh2.flat(
        [
          [spot[0], spot[1], z + 0.004],
          [spot2[0], spot2[1], z + 0.004],
          [x, y, z + 0.018]
        ],
        [0, 0, 1]
      );
    }
  }
};
