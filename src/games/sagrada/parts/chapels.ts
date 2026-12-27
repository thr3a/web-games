// 後陣を囲む 7 つの礼拝堂。

import type { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { lerp, TAU } from '../math';
import { basis, createMesh, placed, ring } from '../mesh';
import { addMeshes, meshIn } from '../meshes';
import type { Model } from '../model';
import { rectangle } from '../outline';
import { matchPanes, PICTURE_PANES } from '../panes';
import type { PictureName } from '../pictures';
import type { Meshes } from '../shapes';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { CHAPEL_PANES } from './chapelPanes';

const { cos, sin, PI, acos, min, max, tan, atan2: atan, sqrt } = Math;

export const CHAPELS = { z: -23.7, turn: PI / 7, count: 7 };

const CHAPEL = {
  mid: -16.6,
  wall: 3.1,
  front: [
    [2.65, -15.71],
    [3.54, -15.51]
  ],
  step: [2.75, -14.08],
  floor: 0.3,
  top: 18.3,
  lap: 0.35
} satisfies Literal;

const HALF_FACE = CHAPEL.wall * tan(PI / 8);

const CHAPEL_WINDOWS = {
  gap: 0.65,
  wide: 0.475,
  deep: 0.16,
  tiers: [
    { foot: 4.19, top: [5.58, 5.58], ring: [6.02, 6.02], r: 0.26 },
    { foot: 6.61, top: [8.09, 8.09], ring: [8.52, 8.52], r: 0.25 },
    { foot: 9.16, top: [10.74, 10.62], ring: [11.19, 11.04], r: 0.268 }
  ],
  sills: [6.33, 8.8],
  pair: { x: 0.43, y: 11.8, r: 0.4 },
  crown: { y: 12.64, r: 0.39 }
};

const CHAPEL_ARCH = {
  spring: 11.9,
  off: 0.7,
  radius: [1.65, 1.84, 2.05, 2.3],
  proud: [0.1, 0.3, 0.49, 0.68],
  flat: [0.1, 0.2, 0.31, 0.42]
};

const CHAPEL_GABLE = {
  inner: [0.47, 14.23, 0.24, 13.93],
  outer: [0.51, 13.72, 0.73, 13.97],
  top: 14.53,
  back: 0.42
} satisfies Literal;

const CHAPEL_PIERS = {
  block: { y: [4.76, 5.08], thick: 0.165, long: 0.27 },
  low: { y: 7.95, thick: 0.14, long: 0.24 },
  high: { half: 0.24, out: 0.435 },
  top: { half: 0.24, out: 0.92 },
  caps: [
    [
      [7.86, 0.21, 0.19],
      [8.15, 0.26, 0.42],
      [8.5, 0.28, 0.66],
      [8.94, 0.28, 0.7]
    ],
    [
      [11.72, 0.25, 0.445],
      [12.05, 0.28, 0.68],
      [12.4, 0.31, 0.92],
      [12.92, 0.31, 1]
    ]
  ]
};

const CHAPEL_LEDGES = { side: [3.25, 3.93], middle: [4.78, 6.35] };

const CHAPEL_TRIM = { frieze: [2.38, 2.74], string: [2.76, 2.93], step: 0.455 };

const DOOR_FACE = PI / 4;

const DOOR_TOP = 2.36;

const DOOR_DEPTH = 0.95;

const CHAPEL_DOORS = [
  { k: 2, from: -0.32, to: 1.17 },
  { k: 3, from: -0.73, to: 0.78 }
];

const ORGAN_CHAPEL = { k: -3, out: 0.33, foot: 2.34 };

const CONFESSIONAL_CHAPELS: Vec2 = [-3, -2];

const chapelPlace = (chapel: number) => placed(0, 0, CHAPELS.z, -chapel * CHAPELS.turn);

const roundedLancet = (x: number, foot: number, top: number, width: number, steps: number): Vec2[] => {
  const half = width / 2;
  const rise = width * 0.62;
  const radius = (half * half + rise * rise) / width;
  const angle = atan(rise, radius - half);
  const outline = Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle2 = (index / steps) * angle;
    return [x + half - radius + radius * cos(angle2), top - rise + radius * sin(angle2)];
  });
  return (
    [
      [x - half, foot],
      [x + half, foot],
      ...outline,
      ...outline
        .slice(0, -1)
        .reverse()
        .map(([x2, y]): Vec2 => [2 * x - x2, y])
    ] satisfies Literal
  ).slice(0, -1);
};

const chapelOpenings = (tall: boolean, high: boolean): { line: Vec2[]; n: number }[] => {
  const openings: { line: Vec2[]; n: number }[] = [];
  const steps = high ? 4 : 2;
  const sides = high ? 16 : 8;
  CHAPEL_WINDOWS.tiers.forEach((tier, index) => {
    if (!(!index && !tall)) {
      for (const shift of [-1, 0, 1]) {
        const x = shift * CHAPEL_WINDOWS.gap;
        const outer = shift ? 1 : 0;
        openings.push({
          line: roundedLancet(x, tier.foot, tier.top[outer], CHAPEL_WINDOWS.wide, steps),
          n: index * 8 + shift * 2 + 2
        });
        openings.push({ line: ring(x, tier.ring[outer], tier.r, tier.r, sides), n: index * 8 + shift * 2 + 3 });
      }
      if (index < 2 && high) {
        for (const order of [0, 1]) {
          openings.push({
            line: ring(order * 0.66 - 0.33, tier.top[0] + 0.1, 0.07, 0.07, 8),
            n: index * 8 + 6 + order
          });
        }
      }
    }
  });
  const { pair, crown } = CHAPEL_WINDOWS;
  for (const side of [-1, 1]) {
    openings.push({ line: ring(side * pair.x, pair.y, pair.r, pair.r, sides + 4), n: 23 + side });
    openings.push({
      line: [
        [side * 0.56, 12.3],
        [side * 0.74, 12.24],
        [side * 0.57, 12.58]
      ],
      n: 24 + side
    });
  }
  openings.push({ line: ring(0, crown.y, crown.r, crown.r, sides + 4), n: 26 });
  return openings;
};

const gableOpenings = (high: boolean): { line: Vec2[]; n: number }[] => {
  const sides = high ? 12 : 6;
  return [
    { line: roundedLancet(-0.21, 15.4, 16.82, 0.27, high ? 3 : 1), n: 27 },
    { line: roundedLancet(0.21, 15.4, 16.82, 0.27, high ? 3 : 1), n: 28 },
    { line: ring(-0.21, 17.2, 0.135, 0.135, sides), n: 29 },
    { line: ring(0.21, 17.2, 0.135, 0.135, sides), n: 30 },
    { line: ring(0, 17.62, 0.16, 0.16, sides), n: 31 }
  ];
};

const archCurve = (radius: number, reach: number, steps: number): Vec2[] => {
  const endAngle = acos(CHAPEL_ARCH.off / radius);
  const startAngle = acos(min(1, (reach + CHAPEL_ARCH.off) / radius));
  return Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle = lerp(startAngle, endAngle, index / steps);
    return [radius * cos(angle) - CHAPEL_ARCH.off, CHAPEL_ARCH.spring + radius * sin(angle)];
  });
};

const chapelArch = (meshes: Meshes, matrix: Matrix4, spot: Vec2, high: boolean, windowed: boolean) => {
  const mesh = createMesh();
  const mesh2 = createMesh();
  const steps = high ? 8 : 5;
  const { radius } = CHAPEL_ARCH;
  const depths = windowed ? CHAPEL_ARCH.proud : CHAPEL_ARCH.flat;
  const last = radius.length - 1;
  const reachAt = (reachA: number, limit: number) => min(limit, HALF_FACE - depths[reachA] * tan(PI / 8));
  const lengthTo = (outline: Vec2[], share: number) => {
    const corner = Math.round(share * (outline.length - 1));
    return outline
      .slice(1, corner + 1)
      .reduce((sum, [x, y], before) => sum + Math.hypot(x - outline[before][0], y - outline[before][1]), 100);
  };
  for (const [way, reach] of [
    [-1, spot[0]],
    [1, spot[1]]
  ]) {
    radius.forEach((radius2, index) => {
      const outline = archCurve(radius2, reachAt(index, reach), steps);
      const depthBefore = index ? depths[index - 1] : 0;
      mesh.sheet(
        steps,
        1,
        (along, front) => {
          const [x, y] = outline[Math.round(along * steps)];
          return [x * way, y, front ? depths[index] : depthBefore];
        },
        {
          flip: way > 0,
          uv: (along: number, front: number): Vec2 => [lengthTo(outline, along), front ? depths[index] : depthBefore]
        }
      );
      if (high) {
        mesh2.tube(
          outline.map(([x, y]): Vec3 => [x * way, y - 0.01, depths[index] - 0.02]),
          0.04,
          5
        );
      }
      if (index === last) return;
      const outline2 = archCurve(radius[index + 1] + 0.02, reachAt(index, reach), steps);
      if (outline[0][0] < outline2[0][0] - 0.01 && outline[0][1] < outline2[0][1] - 0.01) {
        mesh.flat(
          [
            [outline[0][0] * way, outline[0][1], depths[index]],
            [outline2[0][0] * way, outline[0][1], depths[index]],
            [outline2[0][0] * way, outline2[0][1], depths[index]]
          ],
          [0, 0, 1]
        );
      }
      mesh.sheet(
        steps,
        1,
        (along, outer) => {
          const [x, y] = (outer ? outline2 : outline)[Math.round(along * steps)];
          return [x * way, y, depths[index]];
        },
        { flip: way > 0, uv: (along: number, outer: number): Vec2 => [lengthTo(outline, along), outer] }
      );
    });
  }
  const x = reachAt(last, spot[1]);
  const backX = reachAt(last, spot[0]);
  const topCurve = (reach: number): Vec2[] => archCurve(radius[last], reachAt(last, reach), steps);
  const z = depths[last];
  const z2 = depths[last - 1] + 0.006;
  const { inner, outer, top, back } = CHAPEL_GABLE;
  const frontDepth = (x: number) => CHAPEL_ARCH.spring + sqrt(radius[last] ** 2 - (x + CHAPEL_ARCH.off) ** 2);
  const x2 = ([x0, y0, x1, y1]: Vec4) => (y1 - y0) / (x1 - x0);
  const crossing = (line: Vec4) => {
    let low = 0;
    let high = 0.99;
    for (let i = 0; i < 24; i++) {
      const middle = (low + high) / 2;
      if (line[1] + (middle - line[0]) * x2(line) < frontDepth(middle)) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return low;
  };
  if (windowed && high) {
    const innerX = crossing(inner);
    const outerX = crossing(outer);
    const innerY = inner[1];
    const outerY = outer[1] + (x - outer[0]) * x2(outer);
    const archBetween = (from: number, to: number, steps: number): Vec2[] =>
      Array.from({ length: steps + 1 }, (_, index): Vec2 => {
        const x = lerp(from, to, index / steps);
        return [x, frontDepth(x)];
      });
    const outline: Vec2[] = [[x, outerY], ...archBetween(outerX, innerX, 4), [inner[0], innerY]];
    mesh.board(
      [[x, top], ...outline, ...outline.map(([x, y]): Vec2 => [-x, y]).reverse(), [-x, top]],
      [],
      0,
      basis([0, 0, z], [1, 0, 0], [0, 1, 0], [0, 0, 1])
    );
    const soffit = (spot: Vec2, spot2: Vec2, point: Vec3) =>
      mesh.flat(
        [
          [spot[0], spot[1], z],
          [spot2[0], spot2[1], z],
          [spot2[0], spot2[1], z2],
          [spot[0], spot[1], z2]
        ],
        point
      );
    soffit([-inner[0], innerY], [inner[0], innerY], [0, -1, 0]);
    for (const side of [-1, 1]) {
      soffit([innerX * side, frontDepth(innerX)], [inner[0] * side, innerY], [-side, 0.8, 0]);
      soffit([outerX * side, frontDepth(outerX)], [x * side, outerY], [side, -0.9, 0]);
    }
    const matrix = basis([0, 0, z2], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
    const half = HALF_FACE - z2 * tan(PI / 8);
    const outline2 = archBetween(0, innerX, 4);
    mesh.board(
      [
        ...outline2,
        [inner[0], innerY],
        [-inner[0], innerY],
        ...outline2
          .slice(1)
          .map(([x, y]): Vec2 => [-x, y])
          .reverse()
      ],
      [],
      0,
      matrix
    );
    const outline3: Vec2[] = [[half, outerY + 0.1], ...archBetween(outerX, half, 4)];
    mesh.board(outline3, [], 0, matrix).board(
      outline3.map(([x, y]): Vec2 => [-x, y]),
      [],
      0,
      matrix
    );
  } else {
    mesh.board(
      [
        [x, top],
        [-backX, top],
        ...topCurve(spot[0]).map(([x, y]): Vec2 => [-x, y]),
        ...topCurve(spot[1]).slice(0, -1).reverse()
      ],
      [],
      0,
      basis([0, 0, z], [1, 0, 0], [0, 1, 0], [0, 0, 1])
    );
  }
  const top2 = CHAPEL.top + (windowed ? 0 : CHAPEL.lap);
  const backLeft = min(spot[0], HALF_FACE - back * tan(PI / 8));
  const x3 = min(spot[1], HALF_FACE - back * tan(PI / 8));
  if (z > back) {
    mesh.flat(
      [
        [-backX, top, z],
        [x, top, z],
        [x3, top, back],
        [-backLeft, top, back]
      ],
      [0, 1, 0]
    );
  }
  mesh.board(
    [
      [x3, top2],
      [-backLeft, top2],
      [-backLeft, top],
      [x3, top]
    ],
    windowed ? gableOpenings(high).map((opening) => opening.line) : [],
    0.12,
    basis([0, 0, back], [1, 0, 0], [0, 1, 0], [0, 0, 1]),
    { edge: false, smooth: true }
  );
  meshIn(meshes, 'dressed').join(mesh, matrix).join(mesh2, matrix);
};

const chapelFace = (angle: number) => {
  const cosine = cos(angle);
  const sine = sin(angle);
  return basis(
    [-sine * CHAPEL.wall, 0, CHAPEL.mid - cosine * CHAPEL.wall],
    [cosine, 0, -sine],
    [0, 1, 0],
    [sine, 0, cosine]
  );
};

const buildChapelWall = (meshes: Meshes, angle: number, tall: boolean, high: boolean) => {
  const matrix = chapelFace(angle);
  const openings = chapelOpenings(tall, high);
  const foot = (tall ? CHAPEL_WINDOWS.tiers[0].foot : CHAPEL_WINDOWS.tiers[1].foot) - 0.12;
  const outline = archCurve(CHAPEL_ARCH.radius[0] + 0.05, 9, high ? 9 : 4);
  const mesh = createMesh();
  mesh.board(
    [
      [-HALF_FACE, foot],
      [HALF_FACE, foot],
      [HALF_FACE, CHAPEL_ARCH.spring],
      ...outline,
      ...outline
        .slice(0, -1)
        .reverse()
        .map(([x, y]): Vec2 => [-x, y]),
      [-HALF_FACE, CHAPEL_ARCH.spring]
    ],
    openings.map((opening) => opening.line),
    CHAPEL_WINDOWS.deep,
    undefined,
    { edge: false, smooth: true }
  );
  for (const sill of CHAPEL_WINDOWS.sills.slice(tall ? 0 : 1)) {
    mesh.box(-0.95, 0.95, sill, sill + 0.27, 0, 0.09, 0, ['-z', '+x', '-x']);
  }
  mesh.box(-HALF_FACE - 0.05, HALF_FACE + 0.05, foot - 0.14, foot, 0, 0.05, 0, ['-z', '+x', '-x']);
  CHAPEL_WINDOWS.tiers.forEach((tier, index) => {
    if (!(!index && !tall)) {
      for (const x of high ? [-0.92, -0.325, 0.325, 0.92] : [-0.325, 0.325]) {
        mesh.tube(
          [
            [x, tier.foot - 0.02, 0.03],
            [x, tier.top[1] - 0.2, 0.03]
          ],
          0.05,
          high ? 6 : 3
        );
      }
    }
  });
  meshIn(meshes, 'dressed').join(mesh, matrix);
  if (high) {
    for (const { line } of openings) {
      if (line.length > 12) {
        const mesh = createMesh();
        const count = line.length;
        const middleX = line.reduce((sum, spot) => sum + spot[0], 0) / count;
        const middleY = line.reduce((sum, spot) => sum + spot[1], 0) / count;
        const radius = line[0][0] - middleX;
        mesh.sheet(
          count,
          2,
          (around, across) => {
            const angle = around * TAU;
            const [radius2, z] = [
              [radius, 0.004],
              [radius + 0.022, 0.035],
              [radius + 0.05, 0.004]
            ][Math.round(across * 2)];
            return [middleX + cos(angle) * radius2, middleY + sin(angle) * radius2, z];
          },
          { uClosed: true, flip: true }
        );
        meshIn(meshes, 'dressed').join(mesh, matrix);
      }
    }
  }
  chapelArch(meshes, matrix, [9, 9], high, true);
  if (high) {
    const outline = roundedLancet(0, 15, 18.18, 1.1, 5).slice(1);
    meshIn(meshes, 'dressed').join(
      createMesh().tube(
        [...outline, [-0.55, 15]].map(([x, y]): Vec3 => [x, y, CHAPEL_GABLE.back]),
        0.04,
        5
      ),
      matrix
    );
  }
  if (angle !== DOOR_FACE) {
    meshIn(meshes, 'ashlar').join(chapelWainscot(foot - 0.13), matrix);
  }
  const [y, y2] = tall ? CHAPEL_LEDGES.side : CHAPEL_LEDGES.middle;
  const x = HALF_FACE - 0.006;
  meshIn(meshes, 'dressed').join(
    createMesh().flat(
      [
        [-x, y, 0.024],
        [x, y, 0.024],
        [x, y2, 0.024],
        [-x, y2, 0.024]
      ],
      [0, 0, 1]
    ),
    matrix
  );
  chapelFrieze(meshes, matrix, -HALF_FACE, HALF_FACE, high);
};

const chapelWainscot = (high: number, door?: { k: number; from: number; to: number }) =>
  createMesh().board(
    rectangle(-HALF_FACE, HALF_FACE, CHAPEL.floor, high),
    door ? [rectangle(door.from, door.to, CHAPEL.floor + 0.006, DOOR_TOP)] : [],
    door ? DOOR_DEPTH : 0,
    undefined,
    { edge: false }
  );

const chapelFrieze = (meshes: Meshes, matrix: Matrix4, from: number, to: number, high: boolean) => {
  const mesh = createMesh();
  const [stringLow, stringTop] = CHAPEL_TRIM.string;
  const [friezeLow, friezeTop] = CHAPEL_TRIM.frieze;
  const count = Math.round((to - from - 0.2) / CHAPEL_TRIM.step);
  const middle = (from + to) / 2;
  mesh.box(from, to, stringLow, stringTop, 0, 0.09, 0, ['-z', '+x', '-x']);
  if (high) {
    for (let i = 0; i < count; i++) {
      const left = middle + (i - count / 2 + 0.04) * CHAPEL_TRIM.step;
      const right = middle + (i - count / 2 + 0.96) * CHAPEL_TRIM.step;
      mesh.board(
        [
          [left, friezeLow],
          [right, friezeLow],
          [(left + right) / 2, friezeTop]
        ],
        [],
        0.015,
        basis([0, 0, 0.015], [1, 0, 0], [0, 1, 0], [0, 0, 1])
      );
    }
  }
  meshIn(meshes, 'dressed').join(mesh, matrix);
};

const chapelSideWall = (meshes: Meshes, side: number, high: boolean) => {
  const matrix = chapelFace((-side * PI) / 2);
  const reach = 0.8;
  const spot: Vec2 = side > 0 ? [9, reach] : [reach, 9];
  const onSide = (x: number) => (side > 0 ? x : -x);
  const outline = archCurve(CHAPEL_ARCH.radius[0] + 0.05, 9, high ? 9 : 4);
  meshIn(meshes, 'ashlar').board(
    [
      [-HALF_FACE, CHAPEL.floor],
      [HALF_FACE, CHAPEL.floor],
      [HALF_FACE, CHAPEL_ARCH.spring],
      ...outline,
      ...outline
        .slice(0, -1)
        .reverse()
        .map(([x, y]): Vec2 => [-x, y]),
      [-HALF_FACE, CHAPEL_ARCH.spring]
    ],
    [],
    0,
    matrix
  );
  chapelArch(meshes, matrix, spot, high, false);
  const spot2: Vec2 = side > 0 ? [-HALF_FACE, reach] : [-reach, HALF_FACE];
  chapelFrieze(meshes, matrix, spot2[0], spot2[1], high);
  const mesh = createMesh();
  mesh.flat(
    [
      [onSide(reach), CHAPEL.floor, 0],
      [onSide(reach), CHAPEL.floor, 0.45],
      [onSide(reach), CHAPEL.top, 0.45],
      [onSide(reach), CHAPEL.top, 0]
    ],
    [onSide(-1), 0, 0]
  );
  mesh.flat(
    [
      [onSide(reach), 0, 0.45],
      [onSide(0.89), 0, 0.45],
      [onSide(0.89), CHAPEL.top, 0.45],
      [onSide(reach), CHAPEL.top, 0.45]
    ],
    [0, 0, 1]
  );
  meshIn(meshes, 'ashlar').join(mesh, matrix);
  const [spot3, spot4] = CHAPEL.front;
  meshIn(meshes, 'ashlar').flat(
    [
      [spot3[0] * side, 0, spot3[1]],
      [spot4[0] * side, 0, spot4[1]],
      [spot4[0] * side, CHAPEL.top, spot4[1]],
      [spot3[0] * side, CHAPEL.top, spot3[1]]
    ],
    [0, 0, 1]
  );
};

const buildChapelPier = (high: boolean) => {
  const mesh = createMesh();
  const drums = createMesh();
  const { block, low, caps } = CHAPEL_PIERS;
  const cosine = cos(PI / 8);
  const sine = sin(PI / 8);
  const wedge = (thick: number, long: number): Vec2[] => [
    [-long * cosine, long * sine - 0.02],
    [-(long * cosine - thick * sine), long * sine + thick * cosine],
    [0, thick / cosine],
    [long * cosine - thick * sine, long * sine + thick * cosine],
    [long * cosine, long * sine - 0.02]
  ];
  const shaftOutline = (half: number, out: number): Vec2[] => {
    const chamfer = half * 0.45;
    return [
      [-half, half * 0.4 - 0.02],
      [-half, out - chamfer],
      [chamfer - half, out],
      [half - chamfer, out],
      [half, out - chamfer],
      [half, half * 0.4 - 0.02]
    ];
  };
  const outline = wedge(block.thick, block.long);
  mesh.upright(outline, block.y[0], block.y[1]).level(outline, block.y[0], -1).level(outline, block.y[1], 1);
  drums.upright(wedge(low.thick, low.long), block.y[1], low.y);
  caps.forEach((cap, index) => {
    const point = cap[cap.length - 1];
    const size = index ? CHAPEL_PIERS.top : CHAPEL_PIERS.high;
    drums.upright(shaftOutline(size.half, size.out), point[0], index ? CHAPEL.top : caps[1][0][0]);
    mesh.level(shaftOutline(cap[0][1], cap[0][2]), cap[0][0], -1).level(shaftOutline(point[1], point[2]), point[0], 1);
    for (let i = 1; i < cap.length; i++) {
      if (!high && i === 2) continue;
      const point = high ? cap[i - 1] : cap[i === 3 ? 1 : 0];
      const point2 = cap[i];
      const outline = shaftOutline(point[1], point[2]);
      const outline2 = shaftOutline(point2[1], point2[2]);
      for (let j = 1; j < outline.length; j++) {
        const z = outline[j][0] - outline[j - 1][0];
        const stepX = outline[j][1] - outline[j - 1][1];
        mesh.flat(
          [
            [outline[j - 1][0], point[0], outline[j - 1][1]],
            [outline[j][0], point[0], outline[j][1]],
            [outline2[j][0], point2[0], outline2[j][1]],
            [outline2[j - 1][0], point2[0], outline2[j - 1][1]]
          ],
          [-stepX, 0, z]
        );
      }
    }
    if (!high) return;
    const [, half, out] = cap[2];
    const knobY = cap[2][0] - 0.04;
    mesh.ball([0, knobY + 0.02, out - 0.08], 0.18, 0.19, 0.11, 12);
    mesh.ball([0, knobY - 0.03, out - 0.02], 0.12, 0.155, 0.095, 12);
    for (const side of [-1, 1]) {
      for (const [rise, out2, radius] of [
        [0.3, 0.22, 0.1],
        [0.16, 0.32, 0.095],
        [0, 0.38, 0.085]
      ]) {
        const bend = min(1, out2 / 0.3);
        mesh.tube(
          [
            [side * 0.1, knobY - 0.2, out - 0.15],
            [side * (half - 0.09), knobY - 0.12 + rise * 0.4, out - 0.11],
            [side * (half - 0.05), knobY - 0.04 + rise * 0.7, out - 0.14 - out2 * bend * 0.6],
            [side * (half - 0.04), knobY - 0.02 + rise, out - 0.2 - out2 * bend]
          ],
          [radius * 0.6, radius, radius * 0.85, radius * 0.25],
          6,
          { ends: true }
        );
      }
    }
  });
  return { f: mesh, drums };
};

const chapelCorner = (angle: number) => {
  const cosine = cos(angle);
  const sine = sin(angle);
  const radius = CHAPEL.wall / cos(PI / 8);
  return basis([-sine * radius, 0, CHAPEL.mid - cosine * radius], [cosine, 0, -sine], [0, 1, 0], [sine, 0, cosine]);
};

const CHAPEL_PICTURES: PictureName[] = ['chapels', 'cool', 'cool2', 'warm0', 'warm', 'warm2'];

export const addChapelPane = (meshes: Meshes, matrix: Matrix4, line: Vec2[], depth: number, code: string) => {
  const picture = CHAPEL_PICTURES[+code[0]];
  const [x0, y0, x1, y1] = PICTURE_PANES[picture][+code.slice(1, 3)];
  const [{ uv }] = matchPanes(picture, [line], { part: [x0, y0, x1, y1] });
  meshIn(meshes, picture).join(
    createMesh()
      .color(`#${code.slice(3) || 'fff'}`)
      .flat(
        line.map(([x, y]): Vec3 => [x, y, depth]),
        [0, 0, 1],
        line.map(uv)
      ),
    matrix
  );
};

const glazeChapel = (meshes: Meshes, matrix: Matrix4, tall: boolean, high: boolean, codes: string) => {
  const panes = codes.split(' ');
  for (const [openings, depth] of [
    [chapelOpenings(tall, high), -0.16 * 0.8],
    [gableOpenings(high), CHAPEL_GABLE.back - 0.09]
  ] satisfies Literal) {
    for (const { line, n } of openings) {
      addChapelPane(meshes, matrix, line, depth, panes[n]);
    }
  }
};

const buildChapelAltar = (meshes: Meshes, z: number) => {
  const floor = CHAPEL.floor;
  meshIn(meshes, 'floor').box(-1.15, 1.15, floor, floor + 0.15, z - 0.55, z + 0.85, 0, ['bottom']);
  meshIn(meshes, 'marble')
    .box(-0.68, 0.68, floor + 0.15, floor + 1.03, z - 0.29, z + 0.29, 0, ['bottom', 'top'])
    .box(-0.75, 0.75, floor + 1.03, floor + 1.13, z - 0.35, z + 0.35);
};

const buildOrganCase = (meshes: Meshes, matrix: Matrix4, high: boolean) => {
  const mesh = createMesh();
  const { step } = CHAPEL_TRIM;
  const { out, foot } = ORGAN_CHAPEL;
  const top = CHAPEL_TRIM.frieze[1] + 0.02;
  const count = Math.round((HALF_FACE * 2 - 0.2) / step);
  const x = -HALF_FACE + 0.12;
  const x2 = HALF_FACE - 0.12;
  meshIn(meshes, 'dark').join(
    createMesh().flat(
      [
        [x, ORGAN_CHAPEL.foot - 0.06, 0.034],
        [x2, ORGAN_CHAPEL.foot - 0.06, 0.034],
        [x2, top, 0.034],
        [x, top, 0.034]
      ],
      [0, 0, 1]
    ),
    matrix
  );
  mesh.box(x - 0.04, x2 + 0.04, top, CHAPEL_TRIM.string[1] + 0.01, 0.02, out + 0.03, 0, ['-z']);
  const pipes = (shift: number, foot: number, top: number, thick: number, out: number) => {
    for (let i = 0; i <= count; i++) {
      const middle = (i - count / 2 + shift) * step;
      const left = max(x, middle - step / 2);
      const right = min(x2, middle + step / 2);
      if (!(right - left < 0.1)) {
        mesh.board(
          [
            [max(left, middle - 0.045), foot],
            [min(right, middle + 0.045), foot],
            [right, top],
            [left, top]
          ],
          [],
          out - thick,
          basis([0, 0, out], [1, 0, 0], [0, 1, 0], [0, 0, 1]),
          { edge: true }
        );
      }
    }
  };
  pipes(0, foot, top, 0.05, out);
  if (high) {
    pipes(0.5, foot - 0.12, top - 0.1, 0.04, 0.17);
  }
  meshIn(meshes, 'dressed').join(mesh, matrix);
};

const buildConfessional = (meshes: Meshes, matrix: Matrix4, high: boolean) => {
  const mesh = createMesh();
  const floor = CHAPEL.floor;
  const front = 0.84;
  const mesh2 = createMesh();
  const spot: Vec2 = [1, -1];
  const plank = (spot: Vec2, spot2: Vec2, front: number, width: number, thick: number) => {
    const length = Math.hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
    const wayX = (spot2[0] - spot[0]) / length;
    const y = (spot2[1] - spot[1]) / length;
    const half = width / 2;
    mesh.board(
      [
        [0, -half],
        [length, -half],
        [length, half],
        [0, half]
      ],
      [],
      thick,
      basis([spot[0], floor + spot[1], front], [wayX, y, 0], [-y, wayX, 0], [0, 0, 1]),
      { edge: true }
    );
  };
  mesh.box(-1, 1, floor, floor + 0.1, 0.05, front - 0.04, 0, ['bottom', '-z']);
  mesh.box(-0.42, 0.42, floor, floor + 0.19, front - 0.04, front + 0.22, 0, ['bottom', '-z']);
  for (const side of spot) {
    mesh.box(side * 0.375 - 0.04, side * 0.375 + 0.04, floor + 0.1, floor + 2.22, front - 0.09, front, 0, ['bottom']);
    mesh.box(side * 0.38 - 0.025, side * 0.38 + 0.025, floor + 0.1, floor + 2.2, 0.08, front - 0.09, 0, [
      'bottom',
      'top'
    ]);
    mesh.box(side * 0.49 - 0.12, side * 0.49 + 0.12, floor + 2.22, floor + 2.37, front - 0.07, front + 0.03);
  }
  mesh.box(-0.335, 0.335, floor + 2.04, floor + 2.18, front - 0.08, front - 0.01);
  for (const [z, low, high] of [
    [0.3, 0.75, 2.06],
    [front - 0.14, 2.18, 2.4]
  ]) {
    mesh2.flat(
      [
        [-0.35, floor + low, z],
        [0.35, floor + low, z],
        [0.35, floor + high, z],
        [-0.35, floor + high, z]
      ],
      [0, 0, 1]
    );
  }
  mesh2.flat(
    [
      [-0.45, floor + 2.36, front - 0.14],
      [0.45, floor + 2.36, front - 0.14],
      [0, floor + 3.24, front - 0.14]
    ],
    [0, 0, 1]
  );
  mesh.box(-0.335, 0.335, floor + 0.19, floor + 0.78, front - 0.09, front - 0.03, 0, ['bottom']);
  if (high) {
    for (let i = 0; i < 9; i++) {
      mesh.rod(
        [-0.27, floor + 0.26 + i * 0.055, front - 0.03],
        [0.27, floor + 0.26 + i * 0.055, front - 0.03],
        0.018,
        0.018,
        5
      );
    }
  }
  for (const x of spot) {
    plank([x * 0.47, 2.36], [x * 0.02, 3.3], front, 0.13, 0.09);
    mesh.flat(
      [
        [x * 0.5, floor + 2.36, front - 0.09],
        [x * 0.5, floor + 2.36, 0.08],
        [0, floor + 3.36, 0.08],
        [0, floor + 3.36, front - 0.09]
      ],
      [x, 0.5, 0]
    );
  }
  mesh.box(-0.095, 0.095, floor + 3.3, floor + 3.74, front - 0.07, front + 0.035);
  if (high) {
    const z2 = front - 0.03;
    const lattice = (top: number, foot: number, count: number, half: number) => {
      for (let i = 0; i < count; i++) {
        const left = -half + (i / count) * 2 * half;
        const right = -half + ((i + 1) / count) * 2 * half;
        const middle = (left + right) / 2;
        plank([left, foot], [middle, top], z2, 0.022, 0.03);
        plank([middle, top], [right, foot], z2 - 0.004, 0.022, 0.03);
      }
    };
    for (const [y, half] of [
      [2.52, 0.38],
      [2.7, 0.29]
    ]) {
      plank([-half, y], [half, y], z2, 0.025, 0.035);
    }
    lattice(2.38, 2.51, 6, 0.36);
    lattice(2.54, 2.69, 4, 0.27);
    lattice(2.72, 2.96, 2, 0.17);
    for (let i = 0; i < 6; i++) {
      const x = -0.3 + i * 0.12;
      plank([x, 2.18], [x, 2.38], z2, 0.022, 0.03);
    }
  }
  for (const x of spot) {
    const outline: Vec2[] = [
      [x * 0.415, floor + 0.1],
      [x * 0.735, floor + 0.1],
      [x * 0.735, floor + 1.33],
      ...Array.from({ length: high ? 6 : 3 }, (_, index): Vec2 => {
        const angle = ((index + 1) / (high ? 6 : 3)) * (PI / 2);
        return [x * (0.735 - 0.26 * (1 - cos(angle))), floor + 1.33 + 0.26 * sin(angle)];
      }),
      [x * 0.415, floor + 1.6]
    ];
    mesh.board(
      x > 0 ? outline : [...outline].reverse(),
      [],
      0.05,
      basis([0, 0, front - 0.12], [1, 0, 0], [0, 1, 0], [0, 0, 1]),
      { edge: true, back: true }
    );
    mesh.box(x * 0.87 - 0.12, x * 0.87 + 0.12, floor + 0.1, floor + 1.09, 0.1, 0.17, 0, ['bottom', '-z']);
    mesh.box(x * 0.87 - 0.14, x * 0.87 + 0.14, floor + 0.58, floor + 0.63, 0.17, 0.5, 0, ['-z']);
    for (const [z, z2, low, high, z3] of [
      [0.08, 0.38, 1.55, 2.1, -1],
      [0.68, 0.38, 1.55, 2.1, 1]
    ]) {
      mesh.flat(
        [
          [x * 0.4, floor + low, z],
          [x * 0.78, floor + low, z],
          [x * 0.62, floor + high, z2],
          [x * 0.4, floor + high, z2]
        ],
        [0, 0.5, z3]
      );
    }
    mesh.flat(
      [
        [x * 0.78, floor + 1.55, 0.08],
        [x * 0.78, floor + 1.55, 0.68],
        [x * 0.62, floor + 2.1, 0.38]
      ],
      [x, 0.3, 0]
    );
    if (high) {
      for (let i = 0; i < 9; i++) {
        const y = 0.78 + i * 0.085;
        plank([x * 0.46, y], [x * 0.69, min(1.5, y + 0.17)], front - 0.105, 0.018, 0.014);
        if (i < 5) {
          plank([x * 0.46, 0.2 + i * 0.09], [x * 0.69, 0.2 + i * 0.09], front - 0.105, 0.018, 0.014);
        }
      }
    }
  }
  meshIn(meshes, 'oak').join(mesh, matrix);
  meshIn(meshes, 'dark').join(mesh2, matrix);
};

const buildMainChapel = (meshes: Meshes, high: boolean) => {
  const matrix = chapelPlace(0).multiply(chapelFace(0));
  const floor = CHAPEL.floor;
  const mesh = createMesh();
  const mesh2 = createMesh();
  const mesh3 = createMesh();
  const mesh4 = createMesh();
  const mesh5 = createMesh();
  const z = 4.36;
  mesh.box(-0.62, 0.62, floor, floor + 0.94, z - 0.3, z + 0.3, 0, ['bottom', 'top']);
  mesh3.box(-0.72, 0.72, floor + 0.94, floor + 0.97, z - 0.36, z + 0.36, 0);
  for (const side of [1, -1]) {
    mesh3.box(side * 0.7 - 0.02, side * 0.7 + 0.02, floor + 0.08, floor + 0.94, z - 0.36, z + 0.36, 0, ['top']);
  }
  for (const x of [0.42, 0.57]) {
    mesh.rod([x, floor + 0.97, z], [x, floor + 1.03, z], 0.045, 0.02, high ? 8 : 5);
    mesh3.rod([x, floor + 1.03, z], [x, floor + 1.24, z], 0.026, 0.026, high ? 8 : 5, true);
  }
  mesh5.box(-0.58, 0.58, 1.16, 1.21, 0, 0.26, 0, ['-z']);
  mesh4.box(-0.4, 0.4, 1.42, 2.23, 0.06, 0.12, 0);
  const mesh6 = createMesh();
  mesh6.box(-0.2, 0.2, 1.5, 2.16, 0.12, 0.14, 0, ['-z']);
  for (let i = 0; i < 9; i++) {
    const x = -0.176 + i * 0.044;
    mesh6.rod([x, 1.52, 0.14], [x, 2.14, 0.14], 0.014, 0.014, high ? 6 : 4);
  }
  meshIn(meshes, 'steel').join(mesh6, matrix);
  const outline: Vec2[] = [
    [-0.8, 3.42],
    [-0.42, 3.24],
    [0, 3.12],
    [0.42, 3.24],
    [0.8, 3.42],
    [0.78, 4.1],
    [0.82, 4.72],
    [0.42, 4.86],
    [0, 5.02],
    [-0.42, 4.86],
    [-0.82, 4.72],
    [-0.78, 4.1]
  ];
  const outline2 = outline.map(([x, y]): Vec2 => [x * 0.78, 4.08 + (y - 4.08) * 0.78]);
  const matrix2 = basis([0, 0, 0.16], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const z2 = 0.05;
  mesh2.board(outline, [outline2], 0.12, matrix2, { edge: true });
  mesh2.flat(
    outline2.map(([x, y]): Vec3 => [x, y, z2]),
    [0, 0, 1]
  );
  const points = Array.from({ length: (high ? 4 : 1) * outline.length + 1 }, (_, index): Vec3 => {
    const at = index / (high ? 4 : 1);
    const corner = Math.floor(at) % outline.length;
    const spot = outline[corner];
    const spot2 = outline[(corner + 1) % outline.length];
    const share = at - Math.floor(at);
    return [lerp(spot[0], spot2[0], share) * 0.9, 4.08 + (lerp(spot[1], spot2[1], share) - 4.08) * 0.9, 0.15];
  });
  mesh2.tube(
    points,
    points.map((_, index) => (index % 2 ? 0.075 : 0.058)),
    high ? 7 : 4
  );
  const rows: Vec3[][] = [
    [
      [-0.12, 4.3, 0.09],
      [-0.06, 4.24, 0.12],
      [-0.06, 4.08, 0.1],
      [-0.07, 3.85, 0.12],
      [-0.07, 3.6, 0.13]
    ],
    [
      [0.03, 4.3, 0.05],
      [0.14, 4.2, 0.045],
      [0.13, 4.08, 0.035]
    ],
    [
      [-0.35, 4.05, 0.04],
      [-0.38, 3.98, 0.075],
      [-0.4, 3.82, 0.07],
      [-0.42, 3.64, 0.09]
    ],
    [
      [-0.38, 4, 0.03],
      [-0.29, 3.92, 0.03],
      [-0.27, 4.02, 0.025]
    ],
    [
      [0.3, 4.12, 0.05],
      [0.35, 4.02, 0.1],
      [0.37, 3.86, 0.11],
      [0.34, 3.74, 0.14],
      [0.2, 3.72, 0.12],
      [0.12, 3.6, 0.1],
      [0.1, 3.46, 0.1]
    ]
  ];
  for (const points of rows) {
    mesh2.tube(
      points.map(([x, y]): Vec3 => [x, y, z2 + 0.03]),
      points.map(([, , radius]) => radius),
      high ? 9 : 5,
      { ends: true }
    );
  }
  for (const [x, y, radius] of [
    [-0.2, 4.4, 0.065],
    [-0.31, 4.12, 0.05],
    [0.27, 4.19, 0.06]
  ]) {
    mesh2.ball([x, y, z2 + 0.06], radius, radius * 1.2, radius, high ? 9 : 5);
  }
  meshIn(meshes, 'dressed').join(mesh, matrix).join(mesh5, matrix);
  meshIn(meshes, 'walnut').join(mesh2, matrix);
  meshIn(meshes, 'wax').join(mesh3, matrix);
  meshIn(meshes, 'dark').join(mesh4, matrix);
  for (const angle of [PI / 4, -PI / 4]) {
    const mesh = createMesh();
    const left = -HALF_FACE + 0.08;
    const right = HALF_FACE - 0.08;
    mesh.box(left, right, floor + 0.41, floor + 0.46, 0.05, 0.5, 0, ['-z']);
    mesh.box(left, right, floor + 0.46, floor + 0.86, 0.04, 0.1, 0, ['-z', 'bottom']);
    for (const z_2 of [left + 0.1, 0, right - 0.1]) {
      mesh.box(z_2 - 0.03, z_2 + 0.03, floor, floor + 0.41, 0.36, 0.42, 0, ['bottom', 'top']);
    }
    meshIn(meshes, 'oak').join(mesh, chapelPlace(0).multiply(chapelFace(angle)));
  }
  const mesh7 = createMesh();
  mesh7.box(1.32, 1.72, floor, floor + 0.72, 3.9, 4.2, 0, ['bottom']);
  meshIn(meshes, 'dressed').join(mesh7, matrix);
  meshIn(meshes, 'oak').join(createMesh().box(1.28, 1.76, floor + 0.72, floor + 1.06, 3.86, 4.16, 0), matrix);
};

export const buildChapels = (model: Model) => {
  const { high } = model;
  const values = Array.from({ length: CHAPELS.count }, (_, index) => index - 3);
  const places = values.map(chapelPlace);
  const walls: Meshes = {};
  const point: Vec3 = [PI / 4, 0, -PI / 4];
  for (const angle of point) buildChapelWall(walls, angle, angle !== 0, high);
  chapelSideWall(walls, -1, high);
  chapelSideWall(walls, 1, high);
  const pier = buildChapelPier(high);
  for (const corner of [-3, -1, 1, 3]) {
    meshIn(walls, 'dressed').join(pier.f, chapelCorner((corner * PI) / 8));
    meshIn(walls, 'ashlar').join(pier.drums, chapelCorner((corner * PI) / 8));
  }
  const [stepX, stepZ] = CHAPEL.step;
  const [, spot] = CHAPEL.front;
  const outline: Vec2[] = [[-spot[0], spot[1]], [-stepX, stepZ], [stepX, stepZ], spot];
  meshIn(walls, 'floor')
    .level(
      [
        ...outline,
        [CHAPEL.wall, CHAPEL.mid - HALF_FACE],
        [HALF_FACE, CHAPEL.mid - CHAPEL.wall],
        [-HALF_FACE, CHAPEL.mid - CHAPEL.wall],
        [-3.1, CHAPEL.mid - HALF_FACE]
      ],
      CHAPEL.floor
    )
    .upright(outline, 0.1, CHAPEL.floor);
  addMeshes(model, walls, places);
  const altars: Meshes = {};
  const furniture: Meshes = {};
  buildChapelAltar(altars, -17.84);
  buildMainChapel(furniture, high);
  for (const chapel of CONFESSIONAL_CHAPELS) {
    buildConfessional(furniture, chapelPlace(chapel).multiply(chapelFace(0)), high);
  }
  for (const angle of [PI / 4, -PI / 4]) {
    buildOrganCase(furniture, chapelPlace(ORGAN_CHAPEL.k).multiply(chapelFace(angle)), high);
  }
  addMeshes(
    model,
    altars,
    places.filter((_, index) => values[index] && !CONFESSIONAL_CHAPELS.includes(values[index]))
  );
  addMeshes(model, furniture);
  const glass: Meshes = {};
  const darkMesh = createMesh();
  const dressedMesh = createMesh();
  for (const chapel of values) {
    const codes = CHAPEL_PANES[chapel];
    point.forEach((angle, index) => {
      glazeChapel(glass, chapelPlace(chapel).multiply(chapelFace(angle)), angle !== 0, high, codes[index]);
    });
  }
  const ashlarMesh = createMesh();
  const foot = CHAPEL_WINDOWS.tiers[0].foot - 0.25;
  for (const chapel of values) {
    const matrix = chapelPlace(chapel).multiply(chapelFace(DOOR_FACE));
    const door = CHAPEL_DOORS.find((door2) => door2.k === chapel);
    ashlarMesh.join(chapelWainscot(foot, door), matrix);
    if (!door) continue;
    const { from, to } = door;
    const floor = CHAPEL.floor;
    const y = DOOR_TOP;
    darkMesh.join(
      createMesh().flat(
        [
          [from, floor, -DOOR_DEPTH],
          [to, floor, -DOOR_DEPTH],
          [to, y, -DOOR_DEPTH],
          [from, y, -DOOR_DEPTH]
        ],
        [0, 0, 1]
      ),
      matrix
    );
    dressedMesh.join(
      createMesh()
        .box(from - 0.08, to + 0.08, y, y + 0.06, 0, 0.06, 0, ['-z'])
        .box(from - 0.08, from, floor, y, 0, 0.06, 0, ['-z', 'bottom', 'top'])
        .box(to, to + 0.08, floor, y, 0, 0.06, 0, ['-z', 'bottom', 'top']),
      matrix
    );
  }
  model.add(MATERIALS.ashlar, ashlarMesh);
  addMeshes(model, glass);
  model.add(MATERIALS.dark, darkMesh);
  model.add(MATERIALS.dressed, dressedMesh);
};
