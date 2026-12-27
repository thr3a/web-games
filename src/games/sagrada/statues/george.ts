// 栄光のファサード側の聖ゲオルギウス像。
import { ConeGeometry, Matrix4 } from 'three';
import { add, lerp, normalize, subtract } from '../math';
import { createMesh, type Mesh } from '../mesh';
import type { Literal, Vec2, Vec3 } from '../types';
import { abs, distanceToOutline, floor, max, min, PI, sin, sqrt, valueAlong } from './sculpt';

export const buildGeorge = (mesh: Mesh, _: Mesh, high: boolean) => {
  const mesh2 = createMesh();
  const softness = high ? 1 : 2.2;
  const addFacet = (points: Vec3[], point: Vec3) => mesh2.flat(points, point);
  const bump = (x2: number, y2: number, middleX: number, middleY: number, halfWide: number, halfHigh: number) =>
    max(0, 1 - ((x2 - middleX) / halfWide) ** 2 - ((y2 - middleY) / halfHigh) ** 2);
  const roundBump = (...values: Parameters<typeof bump>) => bump(...values) ** 0.42;
  const head = { x0: -0.215, x1: 0.1, y0: 2.4, y1: 2.94, back: -0.3 };
  const outline: Vec2[] = [
    [-0.165, 2.8],
    [0.05, 2.8],
    [0.052, 2.66],
    [0.03, 2.56],
    [-0.02, 2.485],
    [-0.07, 2.465],
    [-0.125, 2.5],
    [-0.158, 2.6]
  ];
  const noseX = -0.045;
  mesh2.sheet(
    high ? 32 : 12,
    high ? 42 : 17,
    (share, share2) => {
      const x = lerp(head.x0, head.x1, share);
      const y = lerp(head.y0, head.y1, share2);
      const edgeDistance = distanceToOutline(outline, x, y);
      const rise = max(0, min(1, -edgeDistance / (0.018 * softness)));
      const nose =
        abs(x - noseX) < 0.026 * softness && y < 2.725 && y > 2.6
          ? (1 - abs(x - noseX) / (0.026 * softness)) * lerp(0.075, 0.035, (y - 2.6) / 0.125)
          : 0;
      const brow =
        0.045 * max(0, 1 - ((y - 2.735 + abs(x - noseX) * 0.12) / 0.022) ** 2) * (abs(x - noseX) < 0.09 ? 1 : 0);
      const eyes =
        0.05 * sqrt(bump(x, y, noseX - 0.052, 2.625, 0.055, 0.07)) +
        0.05 * sqrt(bump(x, y, noseX + 0.055, 2.625, 0.05, 0.07));
      const lips = 0.028 * bump(x, y, noseX, 2.562, 0.04, 0.012) + 0.03 * bump(x, y, noseX, 2.538, 0.034, 0.012);
      const chin = 0.05 * sqrt(bump(x, y, noseX, 2.505, 0.05, 0.03));
      const lids =
        0.022 * (bump(x, y, noseX - 0.05, 2.695, 0.028, 0.013) + bump(x, y, noseX + 0.05, 2.695, 0.028, 0.013));
      return [x, y, rise * (-0.1 + max(nose, brow, eyes, lips, chin, lids))];
    },
    { uv: (_: number, _2: number, point: Vec3): Vec2 => [point[0], point[1]] }
  );
  const { x0, x1, y0, y1, back } = head;
  addFacet(
    [
      [x0, y0, 0],
      [x0, y1, 0],
      [x0, y1, back],
      [x0, y0, back]
    ],
    [-1, 0, 0]
  );
  addFacet(
    [
      [x1, y0, 0],
      [x1, y1, 0],
      [x1, y1, back],
      [x1, y0, back]
    ],
    [1, 0, 0]
  );
  addFacet(
    [
      [x0, y1, 0],
      [x1, y1, 0],
      [x1, y1, back],
      [x0, y1, back]
    ],
    [0, 1, 0]
  );
  addFacet(
    [
      [x0, y0, back],
      [x1, y0, back],
      [x1, y1, back],
      [x0, y1, back]
    ],
    [0, 0, -1]
  );
  mesh2.ball([-0.058, 2.872, 0.006], 0.017, 0.017, 0.017, high ? 8 : 4);
  const table: Vec2[] = [
    [1.5, 0.42],
    [1.64, 0.46],
    [2, 0.4],
    [2.31, 0.33],
    [2.36, 0.24],
    [2.42, 0.12]
  ];
  const outline2: Vec2[] = [
    [-0.285, 2.2],
    [-0.25, 2.3],
    [-0.14, 2.345],
    [0, 2.33],
    [0.12, 2.27],
    [0.165, 2.16],
    [0.15, 1.9],
    [0.1, 1.68],
    [0, 1.62],
    [-0.12, 1.62],
    [-0.24, 1.68],
    [-0.3, 1.78],
    [-0.27, 1.9]
  ];
  const outline3: Vec2[] = [
    [0.285, 2.12],
    [0.23, 2],
    [0.185, 1.8],
    [0.19, 1.68],
    [0.31, 1.7],
    [0.365, 1.78],
    [0.35, 1.95]
  ];
  const shoulderSlope = (x: number, y3: number) =>
    0.24 * max(0, (x - 0.12) / 0.34) * max(0, min(1, (2.2 - y3) / 0.5)) -
    0.05 * max(0, (x - 0.2) / 0.13) * max(0, y3 - 2.2) * 5;
  mesh2.sheet(
    high ? 29 : 12,
    high ? 29 : 12,
    (share, share2) => {
      const y = lerp(1.5, 2.42, share2);
      const x = lerp(-0.4, valueAlong(table, y), share);
      const armorIn = max(0, min(1, -distanceToOutline(outline2, x, y) / (0.04 * softness)));
      const neckIn = max(0, min(1, -distanceToOutline(outline3, x, y) / (0.045 * softness)));
      const chain = (x - 0.02) * 0.55 + y;
      const muscles = max(
        0.078 * roundBump(x, y, -0.19, 2.13, 0.145, 0.24),
        0.078 * roundBump(x, y, 0.045, 2.13, 0.135, 0.24),
        0.075 * roundBump(x, y, -0.13, 1.85, 0.12, 0.075),
        0.075 * roundBump(x, y, 0.015, 1.85, 0.12, 0.075),
        0.09 * roundBump(x, y, -0.135, 1.71, 0.08, 0.095),
        0.095 * roundBump(x, y, 0.01, 1.71, 0.085, 0.1),
        x > 0.06 && high ? 0.045 + 0.018 * sin(chain * 110) : 0.03
      );
      return [x, y, shoulderSlope(x, y) - armorIn * (0.13 - muscles) - neckIn * 0.17];
    },
    { uv: (_: number, _2: number, point: Vec3): Vec2 => [point[0], point[1]] }
  );
  addFacet(
    [
      [-0.4, 1.5, 0],
      [-0.4, 2.42, 0],
      [-0.4, 2.4, -0.13],
      [-0.4, 1.98, -0.32],
      [-0.4, 1.5, -0.05]
    ],
    [-1, 0, 0]
  );
  const addTop = (spot: Vec2, spot2: Vec2, depthFrom = 0, depthTo = 0) =>
    addFacet(
      [
        [spot[0], spot[1], depthFrom],
        [spot2[0], spot2[1], depthTo],
        [spot2[0], spot2[1], -0.3],
        [spot[0], spot[1], -0.3]
      ],
      [spot2[1] < spot[1] ? 0.4 : 0, 1, 0]
    );
  addTop([-0.4, 2.42], [-0.215, 2.42]);
  addTop([0.1, 2.42], [0.12, 2.42]);
  const points = [2.42, 2.36, 2.31, 2.15, 2, 1.82, 1.64, 1.5].map((y): Vec3 => {
    const x = valueAlong(table, y);
    return [x, y, shoulderSlope(x, y)];
  });
  for (let i = 1; i < points.length; i++) {
    const point = points[i - 1];
    const point2 = points[i];
    addFacet([point, point2, [point2[0], point2[1], -0.3], [point[0], point[1], -0.3]], [1, i < 3 ? 1 : 0.1, 0]);
  }
  const points2: Vec3[] = [
    [0.46, 1.64, 0.24],
    [0.42, 1.5, 0.22],
    [0.43, 1.5, 0.04],
    [0.46, 1.64, 0.04]
  ];
  const points3: Vec3[] = [
    [0.12, 1.69, 0.38],
    [0.12, 1.58, 0.37],
    [0.12, 1.55, 0.2],
    [0.12, 1.67, 0.2]
  ];
  (
    [
      [0.3, 0, 1],
      [0, -1, 0],
      [0, 0, -1],
      [0, 1, 0]
    ] satisfies Literal
  ).forEach((point, index) => {
    addFacet([points2[index], points2[(index + 1) % 4], points3[(index + 1) % 4], points3[index]], point);
  });
  addFacet(points2, [1, 0, 0]);
  for (let i = 0; i < 4; i++) {
    mesh2.box(0 + i * 0.034, 0.03 + i * 0.034, 1.6, 1.7 - i * 0.006, 0.3, 0.455);
  }
  const table2: Vec2[] = [
    [-0.4, 0],
    [0.02, 0],
    [0.1, 0.03],
    [0.17, 0.2],
    [0.24, 0.06],
    [0.33, 0.12],
    [0.4, 0.05]
  ];
  mesh2.sheet(
    high ? 26 : 10,
    high ? 16 : 7,
    (share, share2) => {
      const y = share2 * 1.52;
      const x = lerp(lerp(-0.34, -0.38, share2), lerp(0.36, 0.41, share2), share);
      const fold = 0.62 + 2.6 * abs(x - lerp(0.29, 0.16, y / 1.5));
      const foldShare = max(0, min(1, (y - fold) / 0.12));
      const legGap = max(
        0,
        min(
          1,
          -distanceToOutline(
            [
              [0.08, 0],
              [0.08, 0.62],
              [0.14, 0.74],
              [0.21, 0.6],
              [0.23, 0]
            ],
            x,
            y
          ) / 0.04
        )
      );
      return [x, y, valueAlong(table2, x) * foldShare * lerp(0.7, 1.1, share2) + 0.03 - legGap * 0.16];
    },
    { uv: (_: number, _2: number, point: Vec3): Vec2 => [point[0], point[1]] }
  );
  for (const side of [-1, 1]) {
    addFacet(
      [
        [side < 0 ? -0.34 : 0.36, 0, 0.03],
        [side < 0 ? -0.38 : 0.41, 1.52, 0.03],
        [side < 0 ? -0.38 : 0.41, 1.52, -0.28],
        [side < 0 ? -0.34 : 0.36, 0, -0.28]
      ],
      [side, 0, 0]
    );
  }
  addFacet(
    [
      [-0.36, 0, -0.3],
      [0.38, 0, -0.3],
      [0.42, 1.6, -0.3],
      [0.33, 2.31, -0.3],
      [0.12, 2.42, -0.3],
      [-0.39, 2.42, -0.3]
    ],
    [0, 0, -1]
  );
  const shield = {
    top: [
      [-0.43, 1.5, 0.05],
      [-0.15, 1.47, 0.38],
      [0.045, 1.52, 0.41],
      [0.16, 1.6, 0.43]
    ],
    foot: [
      [-0.23, 0.02, 0.28],
      [-0.16, 0.02, 0.38],
      [-0.12, 0.02, 0.385],
      [-0.075, 0.02, 0.39]
    ],
    step: 1.7
  } satisfies Literal;
  const shieldPoint = (around: number, index: number): Vec3 => {
    const at = max(0, min(2.999, around));
    const whole = floor(at);
    const [point, point2] = [shield.foot, shield.top].map((points) =>
      add(points[whole], subtract(points[whole + 1], points[whole]), at - whole)
    );
    return add(point, subtract(point2, point), index);
  };
  const point = normalize([-0.76, 0.05, 0.65]);
  const point2 = normalize([-0.1, 0.05, 1]);
  addFacet([shieldPoint(0, 0), shieldPoint(1, 0), shieldPoint(1, 1), shieldPoint(0, 1)], point);
  addFacet([shieldPoint(1, 0), shieldPoint(3, 0), shieldPoint(3, 1), shieldPoint(1, 1)], point2);
  const point3 = add(shield.top[2], [0, shield.step - 1.52, 0]);
  const point4 = add(shield.top[3], [0.01, shield.step - 1.63, 0.005]);
  addFacet([shield.top[2], shield.top[3], point4, point3], point2);
  const backOf = (point: Vec3, thick = 0.1): Vec3 => [point[0] - 0.01, point[1], point[2] - thick];
  addFacet([shieldPoint(3, 0), shield.top[3], backOf(shield.top[3]), backOf(shieldPoint(3, 0))], [1, 0, 0]);
  addFacet([shield.top[3], point4, backOf(point4), backOf(shield.top[3])], [1, 0, 0]);
  addFacet([point3, point4, backOf(point4), backOf(point3)], [0, 1, 0]);
  addFacet([shield.top[2], point3, backOf(point3), backOf(shield.top[2])], [-1, 0, 0]);
  addFacet([shieldPoint(1, 1), shield.top[2], backOf(shield.top[2]), backOf(shieldPoint(1, 1))], [0, 1, 0]);
  addFacet(
    [shieldPoint(0, 1), shieldPoint(1, 1), backOf(shieldPoint(1, 1)), add(shieldPoint(0, 1), [0.03, 0, -0.03])],
    [0, 1, 0]
  );
  addFacet(
    [
      shieldPoint(0, 0),
      shieldPoint(0, 1),
      add(shieldPoint(0, 1), [0.03, 0, -0.03]),
      add(shieldPoint(0, 0), [0.03, 0, -0.03])
    ],
    [-1, 0, -0.5]
  );
  if (high) {
    const addRidge = (point: Vec3, point2: Vec3, point3: Vec3, point4: Vec3) => {
      const offset = (point: Vec3, scale: number, scale2: number): Vec3 =>
        add(add(point, point3, scale), point4, scale2);
      const point5 = offset(point, -0.011, 0.002);
      const point6 = offset(point, 0.011, 0.002);
      const point7 = offset(point2, -0.011, 0.002);
      const point8 = offset(point2, 0.011, 0.002);
      const point9 = offset(point, 0, 0.013);
      const point10 = offset(point2, 0, 0.013);
      mesh2
        .flat([point5, point9, point10, point7], add(point4, point3, -1))
        .flat([point9, point6, point8, point10], add(point4, point3, 1));
    };
    for (let i = 0; i < 7; i++) {
      addRidge(shieldPoint(1.25 + i * 0.25, 0.03), shieldPoint(1.25 + i * 0.25, 0.985), [1, 0, 0], point2);
    }
    const point3 = normalize(subtract(shield.top[1], shield.top[0]));
    addRidge(shieldPoint(0.84, 0.03), shieldPoint(0.84, 0.985), point3, point);
    for (const height of [0.6, 0.67]) {
      addRidge(shieldPoint(0.03, height), shieldPoint(0.82, height), [0, 1, 0], point);
    }
  }
  for (const [x, z] of [
    [-0.27, 0.24],
    [0.27, 0.2]
  ]) {
    mesh2.shape(
      new ConeGeometry(0.075, 0.28, high ? 5 : 4),
      new Matrix4().makeRotationX(PI / 2 - 0.25).setPosition(x, 0.05, z)
    );
  }
  mesh2.box(-0.47, 0.47, -0.08, 0, -0.32, 0.42, 0, ['bottom']);
  mesh.join(mesh2, new Matrix4().makeTranslation(0, 0, -0.12));
};
