// 聖水盤と、その上の翼のある像。

import { createClay } from '../clay';
import { add, lerp, TAU } from '../math';
import type { Mesh } from '../mesh';
import { evenSteps } from '../outline';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { addClayFigure, cos, hypot, max, min, sin, valueAlong } from './sculpt';

export const buildWingedFigure = (mesh: Mesh, _: Mesh, high: boolean, eagle = true) => {
  const clay = createClay();
  clay.limb([0, 1.16, -0.06], [0, 0.66, -0.02], 0.2, 0.14, 0.02, [[0, 0, 1], 0.74]);
  clay.limb([-0.12, 1.2, -0.08], [-0.06, 0.62, -0.04], 0.14, 0.1, 0.05);
  clay.limb([0.12, 1.2, -0.08], [0.06, 0.62, -0.04], 0.14, 0.1, 0.05);
  clay.limb([0, 1.12, 0.08], [0, 0.62, 0.02], 0.07, 0.12, 0.08);
  if (eagle) {
    clay.rope(
      [
        [0, 1.2, -0.02, 0.13],
        [0, 1.27, 0.12, 0.092],
        [0, 1.2, 0.24, 0.075],
        [0, 1.09, 0.27, 0.062]
      ],
      0.05
    );
    clay.limb([0, 1.08, 0.27], [0, 0.95, 0.19], 0.045, 0.014, 0.02);
    clay.limb([0, 1.02, 0.12], [0, 0.72, 0.13], 0.045, 0.1, 0.06);
  } else {
    clay.limb([0.02, 1.2, -0.01], [0.035, 1.36, 0.05], 0.105, 0.078, 0.05);
    clay.egg([0.035, 1.395, 0.07], [0.084, 0.088, 0.1], 0.03);
    clay.limb([0.035, 1.385, 0.15], [0.03, 1.335, 0.245], 0.04, 0.012, 0.02);
    for (const side of [-1, 1]) {
      clay.egg([0.035 + side * 0.066, 1.41, 0.125], [0.02, 0.016, 0.02], 0.008, undefined, undefined, true);
    }
  }
  const table: Vec3[] = [
    [0, 0.19, 0.98],
    [0.2, 0.12, 1.3],
    [0.34, 0.19, 1.43],
    [0.5, 0.262, 1.58],
    [0.68, 0.315, 1.8],
    [0.85, 0.345, 2.05],
    [1, 0.365, 2.29]
  ];
  const table2: Vec3[] = [
    [0, 0.36, 0.89],
    [0.14, 0.465, 1.06],
    [0.28, 0.53, 1.24],
    [0.42, 0.57, 1.42],
    [0.56, 0.59, 1.6],
    [0.7, 0.578, 1.78],
    [0.84, 0.535, 1.98],
    [0.94, 0.455, 2.16],
    [1, 0.385, 2.285]
  ];
  const feathers = high ? 13 : 7;
  const rowsEach = high ? 3 : 2;
  const columns = high ? 5 : 3;
  for (const side of [-1, 1]) {
    const wingSurface =
      (thick: number): ((across: number, down: number) => Vec3) =>
      (across, down) => {
        const row = Math.round(down * feathers * rowsEach);
        const within = (row % rowsEach) / (rowsEach - 1);
        const share = side > 0 ? across : 1 - across;
        const x = lerp(valueAlong(table, down, 1), valueAlong(table2, down, 1) + (0.5 - within) * 0.045, share);
        const z =
          -0.02 -
          (x - valueAlong(table, down, 1)) * 0.95 +
          within * 0.014 * min(1, share * 3) -
          0.03 * max(0, down - 0.3);
        return [
          x * side,
          lerp(valueAlong(table, down, 2), valueAlong(table2, down, 2) - (1 - within) * 0.02, share),
          z + 0.02 - thick * (1 - share * 0.75)
        ];
      };
    mesh.sheet(columns, feathers * rowsEach, wingSurface(0));
    mesh.sheet(1, feathers * rowsEach, wingSurface(0.07), { flip: true });
    mesh.tube(
      evenSteps(0.12, 1, high ? 10 : 6).map(
        (share): Vec3 => [
          valueAlong(table, share, 1) * side,
          valueAlong(table, share, 2),
          -0.035 - 0.03 * max(0, share - 0.3)
        ]
      ),
      evenSteps(0.05, 0.02, high ? 10 : 6),
      high ? 6 : 4
    );
  }
  addClayFigure(
    mesh,
    clay,
    [-0.34, 0.5, -0.3],
    [0.34, 1.54, 0.38],
    high ? 0.045 : 0.08,
    high ? [{ lo: [-0.13, 0.9, 0.1], hi: [0.15, 1.5, 0.32], cell: 0.0235 }] : []
  );
  const plinth: Vec4[] = [
    [0, 0.235, 0.19, 0.06],
    [0.09, 0.29, 0.235, 0.07],
    [0.42, 0.29, 0.235, 0.09],
    [0.52, 0.19, 0.15, 0.06],
    [0.64, 0.19, 0.15, 0.06]
  ];
  const octagon = ([y, x, z, cut]: Vec4): Vec3[] => [
    [x - cut, y, z],
    [x, y, z - cut],
    [x, y, cut - z],
    [x - cut, y, -z],
    [cut - x, y, -z],
    [-x, y, cut - z],
    [-x, y, z - cut],
    [cut - x, y, z]
  ];
  for (let i = 1; i < plinth.length; i++) {
    const points = octagon(plinth[i - 1]);
    const points2 = octagon(plinth[i]);
    points.forEach((point, index) => {
      const point2 = points[(index + 1) % 8];
      const point3 = add(point, point2);
      mesh.flat([point, point2, points2[(index + 1) % 8], points2[index]], [point3[0], 0, point3[2]]);
    });
  }
  mesh.flat(octagon(plinth[4]), [0, 1, 0]);
  const sides = high ? 16 : 8;
  mesh.sheet(
    sides,
    3,
    (around, out) => {
      const angle = around * TAU;
      const radius = [0.115, 0.085, 0.03, 0.004][Math.round(out * 3)];
      const lift = [0, 0.045, 0.05, 0.01][Math.round(out * 3)];
      return [cos(angle) * radius, 0.26 + sin(angle) * radius, 0.233 + lift];
    },
    { uClosed: true }
  );
};

export const STOUP = { x: 7.25, z: 42.9, top: 2.91 };

export const buildStoup = (mesh: Mesh, mesh2: Mesh, mesh3: Mesh, high: boolean) => {
  const top = STOUP.top;
  const halfWidth = (y3: number) => lerp(0.38, 0.282, y3 / top);
  const halfDepth = (y3: number) => lerp(0.25, 0.21, y3 / top);
  const backEdge = (y3: number) => lerp(-0.585, -0.47, y3 / top);
  const point = (x: number, y: number, z: number): Vec3 => [x, y, z];
  const addBlock = (
    mesh: Mesh,
    leftAt: (y3: number) => number,
    rightAt: (y3: number) => number,
    inset: number,
    open: number
  ) => {
    const ringAt = (y2: number): Vec3[] => [
      point(leftAt(y2), y2, halfDepth(y2) - inset),
      point(rightAt(y2), y2, halfDepth(y2) - inset),
      point(rightAt(y2), y2, inset - halfDepth(y2)),
      point(leftAt(y2), y2, inset - halfDepth(y2))
    ];
    const points = ringAt(0);
    const points2 = ringAt(top);
    (
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 0, -1],
        [-1, 0, 0]
      ] satisfies Literal
    ).forEach((point, index) => {
      index !== open &&
        mesh.flat([points[index], points[(index + 1) % 4], points2[(index + 1) % 4], points2[index]], point);
    });
    mesh.flat(points2, [0, 1, 0]);
  };
  addBlock(mesh, (y3) => -halfWidth(y3), halfWidth, 0, 3);
  addBlock(mesh2, backEdge, (y3) => -halfWidth(y3), 0.02, 1);
  const lineWidth = high ? 0.008 : 0.014;
  const addLine = (outline: Vec2[]) => {
    for (let i = 1; i < outline.length; i++) {
      const spot = outline[i - 1];
      const spot2 = outline[i];
      const length = hypot(spot2[0] - spot[0], spot2[1] - spot[1]) || 1;
      const normalX = ((spot2[1] - spot[1]) / length) * lineWidth * 0.5;
      const normalY = ((spot[0] - spot2[0]) / length) * lineWidth * 0.5;
      const linePoint = (x2: number, y2: number): Vec3 => point(x2, y2, halfDepth(y2) + 0.006);
      mesh3.flat(
        [
          linePoint(spot[0] - normalX, spot[1] - normalY),
          linePoint(spot[0] + normalX, spot[1] + normalY),
          linePoint(spot2[0] + normalX, spot2[1] + normalY),
          linePoint(spot2[0] - normalX, spot2[1] - normalY)
        ],
        [0, 0, 1]
      );
    }
  };
  addLine([
    [-0.02, 2.88],
    [-0.06, 1.75],
    [-0.16, 0.95]
  ]);
  addLine([
    [0.25, 2.88],
    [0.29, 1]
  ]);
  addLine([
    [0.03, 2.88],
    [-0.01, 1.75],
    [-0.03, 1.02]
  ]);
  if (high) {
    for (const x2 of [0.07, 0.115, 0.16]) {
      addLine([
        [x2, 2.88],
        [lerp(x2, 0.115, 0.4), 2.4],
        [lerp(x2, 0.115, -0.7), 1.95],
        [lerp(x2, 0.115, 0.2), 1.5],
        [lerp(x2, 0.115, -0.9), 1.05]
      ]);
    }
    for (let i = 0; i < 7; i++) {
      const y2 = 2.1 - i * 0.16;
      const x2 = -0.1 - i * 0.016;
      addLine([
        [x2, y2 + 0.07],
        [x2 + 0.03, y2],
        [x2, y2 - 0.07],
        [x2 - 0.03, y2],
        [x2, y2 + 0.07]
      ]);
    }
    for (let i = 0; i < 6; i++) {
      const x2 = -0.32 + i * 0.112;
      addLine([
        [x2, 0.55],
        [x2, 0.86],
        [x2 + 0.045, 0.98],
        [x2 + 0.09, 0.86],
        [x2 + 0.09, 0.55]
      ]);
    }
    addLine([
      [-0.35, 0.5],
      [0.35, 0.5]
    ]);
  }
};
