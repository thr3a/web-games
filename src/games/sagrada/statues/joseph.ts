// 生誕のファサード側の聖ヨセフ像。

import { createBodyFrame } from '../bodyFrame';
import { createClay } from '../clay';
import { add, normalize, subtract, TAU } from '../math';
import type { Mesh } from '../mesh';
import { evenSteps } from '../outline';
import type { Vec2, Vec3, Vec4 } from '../types';
import {
  abs,
  addClayFigure,
  addRock,
  cos,
  drape,
  foldsOf,
  insideBody,
  max,
  min,
  modelFace,
  modelStatueHand,
  sin,
  valueAlong
} from './sculpt';

const JOSEPH_ROBE = [
  [0.3, -0.03, 0.03, 0.36, 0.27],
  [0.8, -0.02, 0.02, 0.31, 0.24],
  [1.4, 0, 0, 0.26, 0.205],
  [1.8, 0, 0, 0.23, 0.18],
  [2.1, 0, -0.01, 0.27, 0.2],
  [2.35, 0, -0.03, 0.2, 0.15],
  [2.5, 0, -0.04, 0.1, 0.1]
];

const JOSEPH_ROBE_FOLDS: Vec4[][] = [
  ...[-0.86, -0.56, -0.3, 0.02, 0.3, 0.62].map((turn, index): Vec4[] => [
    [1.8, turn * 0.62, 0.09, 0.004],
    [1.45, turn * 0.8, 0.13, 0.022 + (index % 2) * 0.012],
    [0.85, turn * 0.95, 0.16, 0.036 + (index % 3) * 0.01],
    [0.29, turn * 1.05, 0.17, 0.048]
  ]),
  [
    [2.42, -0.1, 0.16, 0.012],
    [2.1, 0.2, 0.2, 0.022],
    [1.84, 0.42, 0.16, 0.012]
  ],
  [
    [2.42, 0.4, 0.2, 0.014],
    [2.1, 0.62, 0.2, 0.02],
    [1.84, 0.7, 0.16, 0.012]
  ]
];

const JOSEPH_CLOAK_RIGHT: Vec2[] = [
  [2.5, -0.07],
  [2.3, -0.1],
  [1.8, -0.125],
  [1.35, -0.16],
  [0.85, -0.2],
  [0.6, -0.27]
];

const JOSEPH_CLOAK_LEFT: Vec2[] = [
  [2.5, 0.12],
  [2.3, 0.165],
  [1.8, 0.175],
  [1.4, 0.19],
  [1.1, 0.27],
  [0.8, 0.33],
  [0.3, 0.35]
];

const JOSEPH_CLOAK = [
  [0.28, -0.02, -0.03, 0.44, 0.3],
  [0.7, -0.025, -0.01, 0.435, 0.34],
  [1.3, -0.035, -0.01, 0.38, 0.305],
  [1.9, 0, -0.02, 0.335, 0.27],
  [2.2, 0.005, -0.03, 0.325, 0.25],
  [2.36, 0.01, -0.04, 0.27, 0.19],
  [2.46, 0.01, -0.05, 0.17, 0.15],
  [2.5, 0.01, -0.05, 0.12, 0.12]
];

const JOSEPH_CLOAK_FOLDS: Vec4[][] = [
  [
    [2.4, -0.62, 0.22, 0.012],
    [1.8, -0.8, 0.2, 0.03],
    [0.62, -0.85, 0.2, 0.035]
  ],
  [
    [2.3, -1.05, 0.22, 0.012],
    [1.6, -1.2, 0.22, 0.034],
    [0.3, -1.25, 0.24, 0.045]
  ],
  [
    [2.35, 0.8, 0.2, 0.014],
    [1.8, 0.92, 0.18, 0.026],
    [1.1, 1.05, 0.2, 0.04],
    [0.6, 1.2, 0.2, 0.02]
  ],
  [
    [2.2, 1.3, 0.2, 0.01],
    [1.5, 1.4, 0.22, 0.036],
    [0.3, 1.5, 0.24, 0.04]
  ]
];

export const buildJoseph = (mesh: Mesh, mesh2: Mesh, high: boolean) => {
  const clay = createClay();
  addRock(mesh, [-0.02, 0.02], [0.52, 0.4], 0, 0.21, high ? 18 : 9);
  addRock(mesh, [-0.42, -0.14], [0.14, 0.15], 0.1, 0.5, high ? 9 : 5);
  addRock(mesh, [0.43, -0.12], [0.14, 0.17], 0.1, 0.78, high ? 9 : 5);
  const robeFolds = foldsOf(JOSEPH_ROBE_FOLDS);
  const edgeTurn = (table: Vec2[], y: number) =>
    Math.asin(
      max(-0.98, min(0.98, (valueAlong(table, y) - valueAlong(JOSEPH_CLOAK, y, 1)) / valueAlong(JOSEPH_CLOAK, y, 3)))
    );
  drape(mesh, JOSEPH_ROBE, robeFolds, {
    turns: () => evenSteps(-1.75, 1.75, high ? 44 : 17),
    low: (turn: number) => 0.3 + 0.012 * sin(turn * 9),
    top: 2.5,
    rows: high ? 16 : 8,
    lip: [
      [0.05, 0.01],
      [0.28, 0.02]
    ]
  });
  drape(mesh, JOSEPH_ROBE, () => 0.026, {
    turns: () => evenSteps(-1, 1, high ? 12 : 5),
    low: (turn: number) => 1.765 + turn * 0.012,
    top: 1.845,
    rows: 1,
    lip: [[0.05, 0]]
  });
  mesh.ball([0.075, 1.8, 0.215], 0.05, 0.04, 0.03, high ? 8 : 5);
  for (const [x, y, radius] of [
    [0.03, 1.36, 0.024],
    [0.105, 1.12, 0.026]
  ]) {
    mesh.tube(
      [
        [0.07, 1.79, 0.225],
        [x, 1.6, 0.236],
        [x, y + 0.12, 0.29],
        [x + 0.005, y, 0.3]
      ],
      [0.014, 0.016, 0.02, radius],
      high ? 5 : 3
    );
  }
  const [edgeRows, backRows] = high ? [15, 4] : [7, 3];
  drape(mesh, JOSEPH_CLOAK, foldsOf(JOSEPH_CLOAK_FOLDS), {
    turns: (y: number) => [
      ...evenSteps(edgeTurn(JOSEPH_CLOAK_LEFT, y), 1.8, edgeRows).slice(0, -1),
      ...evenSteps(1.8, TAU - 1.72, backRows).slice(0, -1),
      ...evenSteps(TAU - 1.72, TAU + edgeTurn(JOSEPH_CLOAK_RIGHT, y), edgeRows)
    ],
    low: (turn: number) => (turn < 0 && turn > -1.73 ? 0.7 + 0.05 * sin(turn * 4) : 0.3),
    top: 2.5,
    rows: high ? 18 : 9,
    lip: [
      [0.03, 0.004],
      [0.11, 0.03]
    ],
    side: 0.07
  });
  mesh.tube(
    [
      [-0.2, 1.12, 0.275],
      [-0.25, 0.92, 0.29],
      [-0.31, 0.74, 0.27]
    ],
    [0.008, 0.032, 0.05],
    high ? 6 : 4
  );
  const addSleeve = (point: Vec3, point2: Vec3, radiusFrom: number, radiusTo: number, point3: Vec3, point4: Vec3) => {
    const sleeve = createClay();
    sleeve.limb(point, point2, radiusFrom, radiusTo, 0);
    const far = sleeve.lumps[0].far;
    const point5 = normalize(point4);
    clay.lumps.push({
      far: (x: number, y: number, z2: number) =>
        max(far(x, y, z2), (x - point3[0]) * point5[0] + (y - point3[1]) * point5[1] + (z2 - point3[2]) * point5[2]),
      k: 0.05,
      cut: false
    });
  };
  addSleeve([-0.17, 2.25, -0.05], [-0.35, 1.88, 0.02], 0.1, 0.14, [-0.37, 1.98, 0], [-0.25, -1, 0.1]);
  addSleeve([0.19, 2.25, -0.05], [0.42, 1.86, 0.04], 0.1, 0.135, [0.44, 1.93, 0], [0.35, -1, 0.1]);
  clay.limb([-0.33, 1.95, 0], [-0.43, 1.7, 0.16], 0.085, 0.09, 0.03);
  clay.limb([-0.38, 1.78, 0.1], [-0.43, 1.6, 0.17], 0.07, 0.065, 0.03, [[0.6, 0, -0.8], 0.8]);
  clay.limb([-0.43, 1.7, 0.2], [-0.53, 1.62, 0.3], 0.045, 0.036, 0.02);
  modelStatueHand(clay, [-0.53, 1.62, 0.3], [-0.7, -0.42, 0.55], [-0.1, 0.75, 0.65], 0.0135, 1, high);
  clay.limb([0.4, 1.95, 0], [0.5, 1.72, 0.12], 0.08, 0.08, 0.03);
  clay.limb([0.47, 1.76, 0.1], [0.53, 1.76, 0.22], 0.06, 0.045, 0.02);
  clay.limb([0.52, 1.72, 0.12], [0.55, 1.52, 0.12], 0.06, 0.05, 0.03, [[1, 0, -0.4], 0.6]);
  clay.egg([0.535, 1.77, 0.285], [0.045, 0.062, 0.05], 0.015);
  if (high) {
    for (let i = 0; i < 4; i++) {
      clay.limb([0.485, 1.728 + i * 0.03, 0.315], [0.555, 1.722 + i * 0.03, 0.335], 0.0165, 0.0165, 0.006);
    }
  }
  for (const [x, z, angle] of [
    [-0.3, 0.27, -0.5],
    [0.2, 0.29, 0.35]
  ]) {
    const point: Vec3 = [sin(angle), -0.12, cos(angle)];
    clay.limb([x, 0.29, z], add([x, 0.29, z], point, 0.15), 0.052, 0.045, 0.03, [[0, 1, 0], 0.7]);
    clay.limb(add([x, 0.25, z], point, -0.04), add([x, 0.248, z], [point[0], 0, point[2]], 0.18), 0.056, 0.056, 0.01, [
      [0, 1, 0],
      0.45
    ]);
  }
  const head = createBodyFrame([0.005, 2.665, 0.01], [0.04, 1, 0.05], [0.36, -0.08, 0.93], 0.0158);
  modelFace(clay, head, { brow: 0.85 });
  head.egg(clay, [0, -8.8, 5], [4.6, 3.1, 4.1], 1.4);
  for (const side of [-1, 1]) {
    head.limb(clay, [side * 6, 0, 1.5], [side * 4.6, -8, 4.4], 1.5, 2, 1.4);
    head.limb(clay, [side * 0.3, -5.4, 8.1], [side * 2.9, -7.4, 6.4], 0.75, 0.7, 0.9);
    head.egg(clay, [side * 7.1, -1.6, -0.6], [0.9, 2.3, 1.4], 0.5);
    head.limb(clay, [side * 6.4, 4, -1], [side * 6.6, -5.5, -3.5], 2, 1.8, 1.6);
  }
  head.egg(clay, [0, 4.2, -2], [8, 7.6, 9], 0.8);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 7 - 0.5) * 3.4;
    const lift = i % 2 ? 0.5 : -0.3;
    head.rope(
      clay,
      [
        [sin(angle) * 3, 11, -3 + cos(angle) * 1.6, 1.1],
        [sin(angle) * 6.6, 9 + lift * 0.5, cos(angle) * 5.6 - 1.6, 1.4],
        [sin(angle + 0.08) * 8.1, 6 - abs(sin(angle)) * 3 + lift, cos(angle) * 7.6 - 0.9, 1.1]
      ],
      0.9
    );
  }
  addClayFigure(
    mesh,
    clay,
    [-0.78, 0.2, -0.24],
    [0.68, 2.9, 0.52],
    high ? 0.042 : 0.088,
    high
      ? [
          { lo: [-0.17, 2.5, -0.2], hi: [0.18, 2.9, 0.24], cell: 0.0175 },
          { lo: [-0.76, 1.46, 0.26], hi: [-0.52, 1.72, 0.52], cell: 0.0225 }
        ]
      : [{ lo: [-0.17, 2.52, -0.2], hi: [0.18, 2.9, 0.24], cell: 0.036 }],
    insideBody(JOSEPH_CLOAK, 0.84)
  );
  const point: Vec3 = [0.31, 0.25, 0.42];
  const point2: Vec3 = [0.69, 2.86, 0.24];
  const point3 = normalize(subtract(point2, point));
  mesh2.rod(point, point2, 0.0165, 0.0165, high ? 8 : 4);
  mesh2.tube(
    [
      add(point2, point3, -0.12),
      add(add(point2, point3, -0.03), [-0.05, 0.02, 0.02]),
      add(add(point2, point3, -0.03), [-0.12, 0, 0.03]),
      add(add(point2, point3, -0.12), [-0.15, 0, 0.04])
    ],
    [0.03, 0.035, 0.022, 0.006],
    high ? 6 : 4
  );
  const petals = high ? 5 : 3;
  for (let i = 0; i < (high ? 9 : 5); i++) {
    const angle = i * 2.4;
    const out = 0.05 + (i % 3) * 0.045;
    const point = add(point2, [cos(angle) * out + 0.02, 0.1 + ((i * 5) % 9) * 0.02, sin(angle) * out * 0.8]);
    const point4 = normalize([cos(angle) * 0.8, 0.55, sin(angle) * 0.8]);
    const flower = createBodyFrame(point, point4, [0.3, 0.2, 1], 1);
    if (high) {
      mesh2.rod(add(point2, point3, -0.05), point, 0.008, 0.008, 3);
    }
    for (let j = 0; j < petals; j++) {
      const turn = (j / petals) * TAU;
      const petalPoint = (shift: number, up: number, out2: number): Vec3 =>
        flower.at(cos(turn + shift) * out2, up, sin(turn + shift) * out2);
      const points: Vec3[] = [
        petalPoint(0, 0, 0.004),
        petalPoint(0.45, 0.05, 0.036),
        petalPoint(0, 0.075, 0.075),
        petalPoint(-0.45, 0.05, 0.036)
      ];
      mesh2.flat(points, flower.up);
      mesh2.flat(
        points.map((point) => add(point, flower.up, -0.004)),
        subtract([0, 0, 0], flower.up)
      );
    }
  }
};
