// 側廊の壁の折れた面と、ステンドグラスのはめ込み。

import { type FoldedWall, FRAME_DEPTH } from '../foldedWall';
import { lerp, TAU } from '../math';
import { type Mesh, ring } from '../mesh';
import { matchPanes } from '../panes';
import type { PictureName } from '../pictures';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import {
  abs,
  atan2,
  atDepth,
  BAY_PICTURES,
  bayMiddle,
  CIRCLE_RADIUS,
  CLOVER,
  cos,
  eyeOutline,
  fixHeight,
  HIGH_WINDOW_COLORS,
  HIGH_WINDOWS,
  LANCET_STEP,
  LANCET_WIDTH,
  lancet,
  PAIR_X,
  PI,
  PICTURE_ROWS,
  petal,
  ROSE,
  round,
  SIDE_LIGHTS,
  sin,
  WALL_FACE,
  WALL_X,
  WINDOW_ROWS
} from './aislePlan';

export const PIER_POINTS = {
  b3: [2.9, 4.2, 0.42],
  l3: [2.62, 5.1, 0.36],
  t3: [3.1, 5.85, 0.36],
  n3: [2.92, 6.2, 0.12],
  b2: [2.93, 6.66, 0.44],
  l2: [2.62, 7.67, 0.3],
  t2: [2.92, 8.32, 0.38],
  n2: [2.93, 9.02, 0.1],
  b1: [2.93, 9.5, 0.44],
  l1: [2.64, 10.6, 0.3],
  t1: [2.92, 11.34, 0.38],
  n1: [2.93, 12.03, 0.1],
  b0: [2.82, 12.56, 0.42],
  w0: [3.22, 13.9, 0.3],
  w1: [3.25, 15, 0.34],
  w2: [3.25, 15.75, 0.32]
} satisfies Literal;

const MULLIONS: Vec2 = [PAIR_X - LANCET_STEP / 2, PAIR_X + LANCET_STEP / 2];

const starPoints = (
  x: number,
  y: number,
  radius: number,
  points: number,
  innerDepth: number,
  outerDepth: number
): Vec3[] =>
  Array.from({ length: points * 2 }, (_, index): Vec3 => {
    const angle = (index / (points * 2)) * TAU + TAU / 4;
    const out = radius + (index % 2 ? 0.05 : radius > 0.3 ? 0.1 : 0.075);
    return [x + cos(angle) * out, y + sin(angle) * out, index % 2 ? innerDepth : outerDepth];
  });

const roundOpening = (
  wall: FoldedWall,
  x: number,
  y: number,
  radius: number,
  around: Vec3[],
  high: boolean,
  sides = 20,
  starred = true
) => {
  const steps = high ? sides : round(sides * 0.5);
  const rim = ring(x, y, radius, radius, steps);
  wall.band(rim, ring(x, y, radius - 0.02, radius - 0.02, steps));
  if (high && starred) {
    const star = starPoints(x, y, radius, radius > 0.3 ? 8 : 6, 0.05, 0.2);
    wall.ring(star, atDepth(rim, FRAME_DEPTH), [x, y]);
    wall.ring(around, star, [x, y]);
  } else {
    wall.ring(around, atDepth(rim, FRAME_DEPTH), [x, y]);
  }
};

const lancetOpening = (
  wall: FoldedWall,
  x: number,
  foot: number,
  top: number,
  around: Vec3[],
  high: boolean,
  width = LANCET_WIDTH,
  depth = 0.13
) => {
  const steps = high ? 10 : 4;
  const rim = lancet(x, foot, top, width, 0, steps);
  const middle: Vec2 = [x, (foot + top) / 2];
  wall.band(rim, lancet(x, foot, top, width, 0.02, steps));
  if (high) {
    const splay = atDepth(lancet(x, foot + 0.025, top, width, -0.045, steps), depth);
    wall.ring(splay, atDepth(rim, FRAME_DEPTH), middle);
    wall.ring(around, splay, middle);
  } else {
    wall.ring(around, atDepth(rim, FRAME_DEPTH), middle);
  }
};

export const foldWindowPair = (wall: FoldedWall, lower: number, high: boolean) => {
  const [mullionLeft, mullionRight] = MULLIONS;
  const pier = PIER_POINTS;
  const pierRows = [
    { b: pier.b1, l: pier.l1, t: pier.t1, n: pier.n1 },
    { b: pier.b2, l: pier.l2, t: pier.t2, n: pier.n2 },
    { b: pier.b3, l: pier.l3, t: pier.t3, n: pier.n3 }
  ];
  const lintel: Vec3[] = [
    [0, 12.55, 0.34],
    [0.42, 12.6, 0.3],
    [PAIR_X - CLOVER.half, 12.58, 0.16],
    [mullionLeft, 12.63, 0.24],
    [PAIR_X, 12.68, 0.26],
    [mullionRight, 12.63, 0.24],
    [PAIR_X + CLOVER.half, 12.58, 0.16],
    [2.33, 12.6, 0.3],
    pier.b0
  ];
  for (const row of lower ? [1, 2] : [0]) {
    const { foot, top, mid, circle, midCircle, lip } = WINDOW_ROWS[row];
    const { b, l, t, n } = pierRows[row];
    const headY = (top + circle - CIRCLE_RADIUS) / 2 + 0.02;
    const midHeadY = (mid + midCircle - CIRCLE_RADIUS) / 2 + 0.02;
    const mullionTop = (headY + midHeadY) / 2 + 0.06;
    const lipDepth = row === 2 ? 0.3 : 0.42;
    const lipMiddle: Vec3 = [0, lip - (row === 2 ? 0.08 : 0), lipDepth];
    const headMiddle: Vec3 = [0, top - 0.12, 0.32];
    const noseMiddle: Vec3 = [0.25, foot + (top - foot) * 0.47, 0.36];
    wall.tri(lipMiddle, noseMiddle, headMiddle);
    wall.crease(lipMiddle, noseMiddle, 0.022);
    wall.crease(headMiddle, noseMiddle, 0.018, 0.4);
    const ceiling = (row ? WINDOW_ROWS[row - 1].lip : 12.6) - 0.06;
    for (const [y, halfWidth, rise] of [
      [top - 0.2, 0.22, 0.42],
      [circle + (row ? 0.02 : -0.03), row ? 0.17 : 0.28, ceiling - circle]
    ]) {
      const nose: Vec3 = [0, y, 0.47];
      const wing: Vec3 = [halfWidth, y - 0.01, 0.42];
      wall.tri([0, y + rise, 0.33], wing, nose);
      if (high) {
        wall.crease(wing, [0.015, y + rise, 0.33], 0.026);
      }
      wall.dim(0.35, [wing, nose, [0, y - 0.05, 0.28]], [wing, [0, y - 0.05, 0.28], [halfWidth * 0.8, y + 0.06, 0.2]]);
    }
    const mullionFoot = (s: number): Vec3 => [s, foot + 0.02, 0.2];
    const lipEnd: Vec3 = [2.42, lip, lipDepth];
    const jambFoot: Vec3 = [2.44, foot + 0.12, 0.13];
    const jambTop: Vec3 = [2.46, top - 0.25, 0.13];
    const headEnd: Vec3 = [2.42, headY + 0.02, 0.2];
    lancetOpening(
      wall,
      PAIR_X - LANCET_STEP,
      foot,
      top,
      [
        lipMiddle,
        [0.42, lip, lipDepth],
        [PAIR_X - LANCET_STEP, lip, lipDepth],
        [mullionLeft, lip, lipDepth],
        mullionFoot(mullionLeft),
        [mullionLeft, mullionTop, 0.24],
        [PAIR_X - LANCET_STEP, headY, 0.14],
        [0.3, headY, 0.26],
        headMiddle,
        noseMiddle
      ],
      high
    );
    lancetOpening(
      wall,
      PAIR_X,
      foot,
      mid,
      [
        [mullionLeft, lip, lipDepth],
        [PAIR_X, lip, lipDepth],
        [mullionRight, lip, lipDepth],
        mullionFoot(mullionRight),
        [mullionRight, mullionTop, 0.24],
        [PAIR_X, midHeadY, 0.14],
        [mullionLeft, mullionTop, 0.24],
        mullionFoot(mullionLeft)
      ],
      high
    );
    lancetOpening(
      wall,
      PAIR_X + LANCET_STEP,
      foot,
      top,
      [
        [mullionRight, lip, lipDepth],
        [PAIR_X + LANCET_STEP, lip, lipDepth],
        lipEnd,
        jambFoot,
        jambTop,
        headEnd,
        [PAIR_X + LANCET_STEP, headY, 0.14],
        [mullionRight, mullionTop, 0.24],
        mullionFoot(mullionRight)
      ],
      high
    );
    wall.tri(lipEnd, b, jambFoot);
    wall.dim(0.72, [jambFoot, b, l], [jambFoot, l, jambTop], [jambTop, l, t], [jambTop, t, headEnd]);
    if (high) {
      for (const s of MULLIONS) {
        wall.dart(
          [s - 0.09, mullionTop + 0.05, 0.22],
          [s + 0.09, mullionTop + 0.05, 0.22],
          [s, mullionTop - 0.24, 0.36]
        );
      }
      wall.dart([2.32, headY + 0.02, 0.18], [2.42, headY + 0.18, 0.2], [2.2, headY - 0.24, 0.32]);
      wall.dart([0.38, headY + 0.16, 0.2], [0.48, headY + 0.02, 0.18], [0.56, headY - 0.2, 0.3]);
    }
    const nextLip = row ? WINDOW_ROWS[row - 1].lip : 0;
    const nextLipPoint = (s: number): Vec3 => [s, nextLip, 0.42];
    const circleSide: Vec3 = [0.2, circle, 0.16];
    const nextLipEnd: Vec3 = [2.42, nextLip, 0.42];
    const crown = row ? nextLipPoint(0) : lintel[0];
    const pierNext = row ? [pier.b2, pier.b1][2 - row] : pier.b0;
    wall.tri(headMiddle, circleSide, crown);
    wall.tri(headMiddle, [0.3, headY, 0.26], circleSide);
    const overLeft: Vec3[] = row
      ? [nextLipPoint(mullionLeft), nextLipPoint(PAIR_X - LANCET_STEP), nextLipPoint(0.42), crown]
      : [lintel[3], lintel[2], lintel[1], lintel[0]];
    const overMiddle: Vec3[] = row
      ? [nextLipPoint(mullionRight), nextLipPoint(PAIR_X), nextLipPoint(mullionLeft)]
      : [lintel[5], lintel[4], lintel[3]];
    const overRight: Vec3[] = row
      ? [pierNext, nextLipEnd, nextLipPoint(PAIR_X + LANCET_STEP), nextLipPoint(mullionRight)]
      : [pier.b0, lintel[7], lintel[6], lintel[5]];
    if (high) {
      for (const place of [-1, 0, 1]) {
        const s = PAIR_X + place * LANCET_STEP;
        const y = row ? nextLip : place ? 12.56 : 12.66;
        const depth = row ? 0.4 : 0.2;
        const drop = row ? 0.26 : 0.16;
        for (const shift of [-0.2, 0, 0.2]) {
          wall.dart(
            [s + shift - 0.07, y, depth],
            [s + shift + 0.07, y, depth],
            [s + shift * 1.35, y - drop - abs(shift) * 0.5, 0.28]
          );
        }
      }
    }
    roundOpening(
      wall,
      PAIR_X - LANCET_STEP,
      circle,
      CIRCLE_RADIUS,
      [
        [0.3, headY, 0.26],
        [PAIR_X - LANCET_STEP, headY, 0.14],
        [mullionLeft, mullionTop, 0.24],
        ...overLeft,
        circleSide
      ],
      high
    );
    roundOpening(
      wall,
      PAIR_X,
      midCircle,
      CIRCLE_RADIUS,
      [[mullionLeft, mullionTop, 0.24], [PAIR_X, midHeadY, 0.14], [mullionRight, mullionTop, 0.24], ...overMiddle],
      high
    );
    wall.skin.color(row ? [0.7, 0.7, 0.7] : [1, 1, 1]);
    roundOpening(
      wall,
      PAIR_X + LANCET_STEP,
      circle,
      CIRCLE_RADIUS,
      [[mullionRight, mullionTop, 0.24], [PAIR_X + LANCET_STEP, headY, 0.14], headEnd, t, n, ...overRight],
      high
    );
    wall.skin.color([1, 1, 1]);
  }
  if (lower) return;
  const cloverMiddle: Vec3 = [PAIR_X, 13.42, 0.2];
  const point = (s: number, y: number, depth: number): Vec3 => [s, y, depth];
  const cloverLeft = point(0.93, 13.72, 0.17);
  const cloverRight = point(1.82, 13.72, 0.17);
  const sideLow = point(0.34, 13.1, 0.36);
  const sideHigh = point(0.35, 13.7, 0.3);
  const sideTop = point(0.7, 14.3, 0.34);
  const pierLow = point(2.42, 13.1, 0.3);
  const pierHigh = point(2.4, 13.7, 0.36);
  const pierTop = point(2.05, 14.3, 0.4);
  const cloverCrown = point(PAIR_X, 14.6, 0.26);
  roundOpening(
    wall,
    PAIR_X - CLOVER.half,
    CLOVER.low,
    CLOVER.r,
    [lintel[1], lintel[2], lintel[3], lintel[4], cloverMiddle, cloverLeft, sideHigh, sideLow],
    high,
    32
  );
  roundOpening(
    wall,
    PAIR_X + CLOVER.half,
    CLOVER.low,
    CLOVER.r,
    [lintel[4], lintel[5], lintel[6], lintel[7], pierLow, pierHigh, cloverRight, cloverMiddle],
    high,
    32
  );
  roundOpening(
    wall,
    PAIR_X,
    CLOVER.high,
    CLOVER.r,
    [cloverMiddle, cloverRight, pierHigh, pierTop, cloverCrown, sideTop, sideHigh, cloverLeft],
    high,
    32
  );
  const roseRim = (step: number): Vec3 => {
    const angle = (step * 15 * PI) / 180;
    const out = step % 2 ? 1.95 : 2.12;
    return [abs(step) === 6 ? 0 : cos(angle) * out, ROSE.y + sin(angle) * out, step % 2 ? 0.14 : 0.3];
  };
  wall.fan([0, 13.4, 0.42], [lintel[0], lintel[1], sideLow, sideHigh, sideTop, roseRim(-5), roseRim(-6)], true);
  if (high) {
    for (const [from, to] of [
      [
        [0.1, 14.17, 0.32],
        [0.355, 13.7, 0.33]
      ],
      [
        [0.355, 13.7, 0.33],
        [0, 13.94, 0.4]
      ]
    ] satisfies Literal) {
      wall.crease(from, to, 0.028);
    }
  }
  wall.tri([0, 13.72, 0.36], [0.28, 13.16, 0.43], [0, 13.18, 0.5]);
  wall.dim(0.35, [
    [0.28, 13.16, 0.43],
    [0, 13.18, 0.5],
    [0, 13.08, 0.4]
  ]);
  wall.tri(sideTop, roseRim(-4), roseRim(-5));
  wall.tri(sideTop, cloverCrown, roseRim(-4));
  wall.tri(roseRim(-4), cloverCrown, roseRim(-3));
  wall.fan(
    [2.73, 14.55, 0.48],
    [
      cloverCrown,
      pierTop,
      pierHigh,
      pierLow,
      lintel[7],
      pier.b0,
      pier.w0,
      pier.w1,
      pier.w2,
      roseRim(0),
      roseRim(-1),
      roseRim(-2),
      roseRim(-3)
    ]
  );
  const hood: Vec3[] = [
    [3.75, 17.2, 0.34],
    [3, 17.9, 0.34],
    [2, 18.5, 0.34],
    [0, 18.9, 0.34]
  ];
  wall.fan(
    [2.75, 17.1, 0.46],
    [roseRim(0), pier.w2, [3.75, 15.95, 0.36], hood[0], hood[1], hood[2], roseRim(2), roseRim(1)]
  );
  if (high) {
    for (const [left, right, tip] of [
      [point(0.42, 14.86, 0.24), point(0.18, 14.2, 0.3), point(0.36, 13.86, 0.5)],
      [point(2.1, 14.45, 0.36), point(2.35, 14.2, 0.38), point(1.72, 13.86, 0.34)],
      [point(2.62, 14.62, 0.46), point(2.82, 14.52, 0.46), point(2.32, 13.95, 0.52)],
      [point(2.75, 14.3, 0.42), point(2.92, 14.36, 0.4), point(3.1, 13.66, 0.52)],
      [point(2.55, 13.5, 0.36), point(2.7, 13.62, 0.38), point(2.66, 12.98, 0.52)],
      [point(2.3, 14.95, 0.36), point(2.5, 15.1, 0.38), point(2.02, 14.72, 0.5)],
      [point(2.62, 15.75, 0.36), point(2.72, 15.55, 0.38), point(2.98, 15.98, 0.52)],
      [point(2.5, 16.6, 0.38), point(2.55, 16.4, 0.36), point(2.95, 16.5, 0.54)],
      [point(2.05, 17.5, 0.36), point(2.25, 17.4, 0.4), point(2.42, 17.95, 0.52)],
      [point(3.05, 16.9, 0.42), point(3.2, 16.75, 0.4), point(3.35, 17.3, 0.52)]
    ]) {
      wall.dart(left, right, tip);
    }
  }
  if (high) {
    for (const [to, width] of [
      [roseRim(0), 0.03],
      [hood[1], 0.026]
    ] satisfies Literal) {
      wall.crease([2.75, 17.1, 0.46], to, width);
    }
  }
  wall.fan([1.3, 18.32, 0.38], [roseRim(2), hood[2], hood[3], roseRim(6), roseRim(5), roseRim(4), roseRim(3)]);
};

export const foldRose = (wall: FoldedWall, high: boolean) => {
  const sides = high ? 24 : 12;
  const center: Vec2 = [0, ROSE.y];
  const polar = (degrees: number, out: number, depth: number): Vec3 => {
    const angle = (degrees * PI) / 180;
    return [cos(angle) * out, ROSE.y + sin(angle) * out, depth];
  };
  const hub = ring(...center, ROSE.hub, ROSE.hub, sides);
  wall.band(hub, ring(...center, 0.44, 0.44, sides));
  wall.ring(
    Array.from({ length: 24 }, (_, index) => polar(index * 15, index % 2 ? 0.6 : 0.582, index % 2 ? 0.05 : 0.13)),
    atDepth(hub, FRAME_DEPTH),
    center
  );
  for (let i = 0; i < 12; i++) {
    const degrees = i * 30;
    const angle = (degrees * PI) / 180;
    const steps = high ? 8 : 4;
    const outline = petal(angle, -0.022, steps);
    wall.band(outline, petal(angle, 0, steps));
    wall.ring(
      [
        polar(degrees - 15, 0.6, 0.05),
        polar(degrees - 15, 1.2, 0.1),
        polar(degrees - 15, 1.95, 0.14),
        polar(degrees, 2.12, 0.3),
        polar(degrees + 15, 1.95, 0.14),
        polar(degrees + 15, 1.2, 0.1),
        polar(degrees + 15, 0.6, 0.05),
        polar(degrees, 0.582, 0.13)
      ],
      atDepth(outline, FRAME_DEPTH),
      [cos(angle) * 1.35, ROSE.y + sin(angle) * 1.35]
    );
  }
};

export const foldSideLights = (wall: FoldedWall, high: boolean) => {
  const pier = PIER_POINTS;
  const sillHeights: Vec3 = [12.68, 9.62, 6.84];
  const bothWays = (build: (at: (s: number, y: number, z: number) => Vec3) => void) => {
    for (const side of [1, -1]) {
      build((s, y, z) => [side * s, y, z]);
    }
  };
  const withMirror = (points: Vec3[]): Vec3[] => [...points, ...points.map(([s, y, z]): Vec3 => [-s, y, z])];
  const fromPier = ([s, y, z]: Vec3): Vec3 => [3.75 - s, y, z];
  SIDE_LIGHTS.lancets.forEach(([foot, top], index) => {
    const sill: Vec3 = [0, sillHeights[index], 0.48];
    if (!index) {
      const point: Vec3 = [0.42, (foot + top) / 2 + 0.12, 0.24];
      const [point2, point3, point4] = [pier.b0, pier.w0, pier.w1].map(fromPier);
      bothWays((at) => {
        wall.tri(at(...point3), at(...point4), at(...point));
        wall.tri(at(...point3), at(...point), at(...point2));
      });
      lancetOpening(
        wall,
        0,
        foot,
        top,
        [...withMirror([point2, point, point4]), [0, (top + SIDE_LIGHTS.circles[0] - CIRCLE_RADIUS) / 2, 0.16], sill],
        high
      );
      wall.bar(-0.21, 0.21, 13.793, 13.827);
      return;
    }
    const [corner, point, point2] = (index > 1 ? [pier.b2, pier.l2, pier.t2] : [pier.b1, pier.l1, pier.t1]).map(
      fromPier
    );
    const point3: Vec3 = [0.535, point[1] + 0.01, 0.31];
    const point4: Vec3 = [0.565, top - 0.27, 0.3];
    const point5: Vec3 = [0.63, top - 0.05, 0.34];
    const point6: Vec3 = [0.45, top + 0.085, 0.4];
    const point7: Vec3 = [0, top + 0.07, 0.32];
    lancetOpening(
      wall,
      0,
      foot,
      top,
      [...withMirror([corner, point3, point2, point4, point5, point6]), point7, sill],
      high
    );
    bothWays((at) => {
      const place = (point: Vec3): Vec3 => at(...point);
      const point7 = at(0.87, top + 0.16, 0.48);
      const point8 = at(0.89, top - 0.04, 0.46);
      wall.tri(place(point2), place(point3), place(point));
      wall.tri(place(point3), place(corner), place(point));
      wall.crease(place(corner), place(point3), 0.034, 0.22);
      wall.crease(place(point2), place(point3), 0.014, 0.55);
      wall.tri(place(point5), point7, place(point6));
      wall.tri(place(point4), point8, place(point5));
      wall.tri(point8, at(1.07, top - 0.29, 0.34), at(0.85, top - 0.13, 0.36));
      wall.dim(
        0.3,
        [place(point4), point8, at(0.85, top - 0.2, 0.14)],
        [place(point5), point7, at(0.84, top + 0.02, 0.14)]
      );
      if (high) {
        wall.crease(at(0.12, top + 0.055, 0.26), at(0.72, top + 0.13, 0.46), 0.022);
        wall.crease(at(0.12, top + 0.055, 0.26), at(0.02, top + 0.07, 0.32), 0.022);
      }
    });
  });
  SIDE_LIGHTS.circles.forEach((y, index) => {
    if (!index) {
      const y2 = (SIDE_LIGHTS.lancets[0][1] + y - CIRCLE_RADIUS) / 2;
      roundOpening(
        wall,
        0,
        y,
        CIRCLE_RADIUS - 0.005,
        [...withMirror([pier.w1, pier.w2].map(fromPier)), [0, 15.95, 0.36], [0, y2, 0.16]],
        high,
        20,
        false
      );
      return;
    }
    const lowest = index === 3;
    const lancetTop = lowest ? 0 : SIDE_LIGHTS.lancets[index][1];
    const point: Vec3 = [0, sillHeights[index - 1], 0.48];
    const point2 = fromPier([pier.b0, pier.b1, pier.b2][index - 1]);
    const point3: Vec3 = [point2[0] + 0.01, point2[1] - 0.07, 0.46];
    const point4 = fromPier([pier.n1, pier.n2, pier.n3][index - 1]);
    const point5: Vec3 = [0, y + 0.31, 0.27];
    const point6: Vec3 = [0.32, y + 0.2, 0.25];
    const point7: Vec3 = [0.37, y - 0.1, lowest ? 0.27 : 0.16];
    const point8: Vec3 = lowest ? [0.45, y - 0.32, 0.28] : [0.45, y - 0.26, 0.12];
    const point9: Vec3 = lowest ? [0, 5.95, 0.3] : [0, y - 0.33, 0.16];
    roundOpening(
      wall,
      0,
      y,
      CIRCLE_RADIUS - 0.005,
      [...withMirror([point6, point7, point8]), point5, point9],
      high,
      20,
      false
    );
    bothWays((at) => {
      const place = (point: Vec3): Vec3 => at(...point);
      const point10 = at(0.55, y - 0.03, 0.3);
      const point11 = at(0.95, y + 0.14, 0.46);
      const point12 = at(0.88, y - 0.12, 0.44);
      wall.tri(point, place(point3), point5);
      wall.tri(place(point3), place(point6), point5);
      wall.tri(place(point3), point10, place(point6));
      wall.tri(place(point3), point11, point10);
      wall.tri(point10, place(point7), place(point6));
      wall.tri(point10, point12, place(point7));
      wall.dim(0.3, [point10, point11, at(0.84, y + 0.02, 0.12)], [point12, place(point7), at(0.8, y - 0.2, 0.1)]);
      wall.dim(0.6, [place(point4), place(point2), place(point7)]);
      wall.crease(at(0.13, y + 0.3, 0.29), at(0.74, point3[1] + 0.01, 0.47), 0.03);
      wall.crease(at(0.13, y + 0.3, 0.29), at(0.03, point[1] - 0.02, 0.48), 0.026);
      if (lowest) {
        const [point, point2, point3, point5] = (
          [fromPier(pier.t3), fromPier(pier.l3), fromPier(pier.b3), [0.85, 5.2, 0.34]] satisfies Literal
        ).map(place);
        const point6 = at(1.12, 6, 0.42);
        const point11 = at(0.84, 5.68, 0.38);
        wall.tri(point10, place(point7), place(point8));
        wall.tri(point10, point6, point11);
        wall.tri(point10, point11, place(point8));
        wall.tri(place(point8), point11, [0, 5.5, 0.3]);
        wall.tri(place(point8), [0, 5.5, 0.3], point9);
        wall.dim(0.3, [point10, point12, point6]);
        wall.dim(0.6, [place(point4), point, place(point8)]);
        wall.tri(point, point2, point5);
        wall.tri(point2, point3, point5);
        wall.tri(point, point5, [0, 5.5, 0.3]);
        if (high) {
          wall.crease(point, point2, 0.018, 0.5);
          wall.crease(point2, point3, 0.018, 0.5);
        }
        return;
      }
      const point13 = at(0.45, lancetTop + 0.085, 0.4);
      const point14: Vec3 = [0, lancetTop + 0.07, 0.32];
      const point15 = at(0.87, lancetTop + 0.16, 0.48);
      const point16 = place(fromPier([pier.t1, pier.t2][index - 1]));
      wall.dim(
        0.5,
        [place(point7), place(point4), place(point8)],
        [point14, point13, point9],
        [point13, place(point8), point9],
        [point13, point15, place(point8)],
        [point15, place(point4), place(point8)],
        [place(point8), place(point4), point16],
        [place(point8), point16, at(0.5, lancetTop - 0.2, 0.14)]
      );
    });
  });
  const point: Vec3 = [0, 17.5, 0.5];
  const point2: Vec3 = [0, 15.67, 0.2];
  bothWays((at) => {
    const point3 = at(1.07, 16.08, 0.56);
    const point4 = at(1.2, 16.95, 0.4);
    wall.tri(point, point3, point2);
    wall.tri(point, point4, point3);
    wall.dim(0.6, [point3, point2, at(0.62, 15.6, 0.2)], [point3, point4, at(1.3, 16.2, 0.34)]);
    wall.crease(at(0.05, 15.74, 0.22), at(0.2, 17.1, 0.48), 0.03, 0.5);
  });
};

export const glazeBay = (meshFor: (picture: PictureName) => Mesh, bay: number, side: number, high: boolean) => {
  const middle = bayMiddle(bay);
  const point: Vec3 = [-side, 0, 0];
  const { name, changes = {} } = BAY_PICTURES[side][bay - 2];
  const steps = high ? 10 : 4;
  const circle = (x: number, y: number, radius: number, sides = 20): Vec2[] =>
    ring(x, y, radius, radius, high ? sides : sides / 2);
  const closedFan = (outline: Vec2[], spot: Vec2): Vec2[] => [spot, ...outline, outline[0]];
  const splitFoot = (outline: Vec2[]): Vec2[] => [
    outline[0],
    [(outline[0][0] + outline[1][0]) / 2, outline[0][1]],
    ...outline.slice(1)
  ];
  const addPanes = (outlines: Vec2[][], part: string, row: string, half: string) => {
    const change = { ...changes.all, ...changes[part] };
    const side2 = change.half ?? half;
    const turned = !!change.turned;
    const [left, right] =
      row === 'strip'
        ? side2 === 'L'
          ? [0, 0.2]
          : [0.8, 1]
        : side2
          ? side2 === 'L'
            ? [0.2, 0.5]
            : [0.5, 0.8]
          : [0.2, 0.8];
    const [low, high2] = row === 'strip' ? [0, 1] : PICTURE_ROWS[change.row ?? row];
    const picture = change.from ?? name;
    const openings = outlines.map((outline) => outline.map(([s, y]): Vec2 => [s, fixHeight(y)]));
    const matched = matchPanes(picture, openings, { part: [left, low, right, high2], flip: side < 0 !== turned });
    const mesh = meshFor(picture);
    mesh.color(change.tint ?? [1, 1, 1]);
    openings.forEach((opening, index) => {
      mesh.flat(
        opening.map(([s, y]): Vec3 => [side * WALL_X, y, middle + s]),
        point,
        opening.map(matched[index].uv)
      );
    });
  };
  addPanes(
    [
      closedFan(circle(0, ROSE.y, 0.44, 24), [0, ROSE.y]),
      ...Array.from({ length: 12 }, (_, index) => petal((index * TAU) / 12, 0, high ? 8 : 4))
    ],
    'rose',
    'rose',
    ''
  );
  for (const side2 of [1, -1]) {
    const letter = side2 * side < 0 ? 'L' : 'R';
    addPanes(
      [
        closedFan(circle(side2 * PAIR_X, CLOVER.high, CLOVER.r - 0.02, 32), [side2 * PAIR_X, CLOVER.high]),
        ...[1, -1].map((side) =>
          closedFan(circle(side2 * PAIR_X + side * CLOVER.half, CLOVER.low, CLOVER.r - 0.02, 32), [
            side2 * PAIR_X + side * CLOVER.half,
            CLOVER.low
          ])
        )
      ],
      `${letter}big`,
      'big',
      letter
    );
    (bay < 6 ? WINDOW_ROWS : WINDOW_ROWS.slice(0, 1)).forEach(
      ({ foot, top, mid, circle: circle2, midCircle }, index) => {
        const [upperRow, lowerRow] = [
          ['top', 'high'],
          ['mid', 'long'],
          ['low', 'foot']
        ][index];
        addPanes(
          [-1, 0, 1].map((step) =>
            circle(side2 * PAIR_X + step * LANCET_STEP, step ? circle2 : midCircle, CIRCLE_RADIUS - 0.02)
          ),
          letter + upperRow,
          upperRow,
          letter
        );
        addPanes(
          [-1, 0, 1].map((step): Vec2[] => {
            const outline = lancet(
              side2 * PAIR_X + step * LANCET_STEP,
              foot,
              step ? top : mid,
              LANCET_WIDTH,
              0.02,
              steps
            );
            return step ? outline : splitFoot(outline);
          }),
          letter + lowerRow,
          lowerRow,
          letter
        );
      }
    );
    if (bay === 4 || (bay === 3 && side2 < 0)) {
      addPanes(
        [
          ...SIDE_LIGHTS.lancets.map(([foot, top]) => lancet(side2 * 3.75, foot, top, LANCET_WIDTH, 0.02, steps)),
          ...SIDE_LIGHTS.circles.map((circle2) => circle(side2 * 3.75, circle2, CIRCLE_RADIUS - 0.025))
        ],
        `${letter}strip`,
        'strip',
        letter
      );
    }
  }
  const mesh = meshFor('glass');
  const [lancetColors, eyeColors, bigColors, smallColors, sideColors] = HIGH_WINDOW_COLORS[side][bay - 2]
    .split('|')
    .map((colors) => colors.split(' '));
  const clip = (outline: Vec2[], low: number, high: number): Vec2[] =>
    [
      [low, 1],
      [high, -1]
    ].reduce(
      (outline, [limit, way]) =>
        outline.flatMap((spot, index): Vec2[] => {
          const spot2 = outline[(index + 1) % outline.length];
          const before = (spot[1] - limit) * way;
          const after = (spot2[1] - limit) * way;
          const kept: Vec2[] = before >= 0 ? [spot] : [];
          if (before * after < 0) kept.push([lerp(spot[0], spot2[0], before / (before - after)), limit]);
          return kept;
        }),
      [...outline]
    );
  const addPane = (outline: Vec2[], color: string) => {
    if (!(outline.length < 3)) {
      mesh.color(`#${color}`).flat(
        outline.map(([s, y]): Vec3 => [side * WALL_FACE, y, middle + s]),
        point
      );
    }
  };
  const addLancet = (x: number, [upper, lower]: string[]) => {
    const outline = lancet(x, HIGH_WINDOWS.foot, HIGH_WINDOWS.top, HIGH_WINDOWS.wide, 0.02, steps);
    addPane(clip(outline, HIGH_WINDOWS.bar, 99), upper);
    addPane(clip(outline, 0, HIGH_WINDOWS.bar), lower);
  };
  const cuts: Vec4 = [99, HIGH_WINDOWS.eye.bars[1], HIGH_WINDOWS.eye.bars[0], 0];
  [-HIGH_WINDOWS.at[1], -HIGH_WINDOWS.at[0], ...HIGH_WINDOWS.at].forEach((s, index) => {
    addLancet(side * s, lancetColors.slice(index * 2, index * 2 + 2));
  });
  addLancet(3.75, sideColors);
  eyeColors.forEach((color, index) => {
    const outline = clip(eyeOutline(0.02, high ? 32 : 16), cuts[index + 1], cuts[index]);
    addPane(index === 1 ? closedFan(outline, [0, HIGH_WINDOWS.eye.y]) : outline, color);
  });
  for (const which of [0, 1]) {
    const way = side * (which ? 1 : -1);
    addPane(circle(way * HIGH_WINDOWS.big.s, HIGH_WINDOWS.big.y, HIGH_WINDOWS.big.r - 0.02, 24), bigColors[which]);
    addPane(circle(way * HIGH_WINDOWS.small.s, HIGH_WINDOWS.small.y, HIGH_WINDOWS.small.r - 0.02), smallColors[which]);
  }
};

const PALE_FOLD: Vec3 = [1.35, 1.16, 0.86];

export const foldHighWindows = (wall: FoldedWall, high: boolean) => {
  const at = (x: number, y: number, z: number): Vec3 => [x, y, z];
  const { eye } = HIGH_WINDOWS;
  const [x, x2] = HIGH_WINDOWS.at;
  const foot = 20.7;
  const points: Vec3[] = [
    at(0, 24.9, 0.32),
    at(0.56, 25.08, 0.5),
    at(1.42, 24.55, 0.5),
    at(2.05, 24.54, 0.5),
    at(2.65, 24.5, 0.5)
  ];
  const points2: Vec3[] = [at(0.58, 24.12, 0.18), at(0.9, 24, 0.15), at(1.87, 23.99, 0.15), at(2.17, 23.98, 0.15)];
  const piers = [
    { s: 0, w: 0.4, y: 23.62 },
    { s: 1.37, w: 0.21, y: 23.55 },
    { s: 2.65, w: 0.25, y: 23.55 }
  ].map(({ s, w, y }): { left: Vec3; mid: Vec3; right: Vec3; under: Vec3; waist: Vec3; foot: Vec3 } => ({
    left: at(s - w, y + 0.02, 0.39),
    mid: at(s, y, 0.46),
    right: at(s + w, y + 0.02, 0.39),
    under: at(s, y - 0.06, 0.24),
    waist: at(s, 22.4, 0.3),
    foot: at(s, foot, 0.42)
  }));
  const [pierInner, pierMiddle, pierOuter] = piers;
  wall.skin.color(PALE_FOLD);
  for (const [point, point2, point3] of [
    [points[0], pierInner.mid, pierInner.right],
    [points[0], pierInner.right, points2[0]],
    [points[0], points2[0], points[1]],
    [points[1], points2[0], points2[1]],
    [points[1], points2[1], points[2]],
    [points[2], points2[1], pierMiddle.left],
    [points[2], pierMiddle.left, pierMiddle.mid],
    [points[2], pierMiddle.mid, pierMiddle.right],
    [points[2], pierMiddle.right, points2[2]],
    [points[2], points2[2], points[3]],
    [points[3], points2[2], points2[3]],
    [points[3], points2[3], points[4]],
    [points[4], points2[3], pierOuter.left],
    [points[4], pierOuter.left, pierOuter.mid]
  ]) {
    wall.tri(point, point2, point3);
  }
  wall.skin.color([1, 1, 1]);
  wall.dim(
    0.4,
    [pierInner.mid, pierInner.right, pierInner.under],
    [pierMiddle.left, pierMiddle.mid, pierMiddle.under],
    [pierMiddle.mid, pierMiddle.right, pierMiddle.under],
    [pierOuter.left, pierOuter.mid, pierOuter.under]
  );
  if (high) {
    for (const [over, under] of [
      [0, 0],
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 2],
      [3, 3],
      [4, 3]
    ]) {
      wall.crease(points2[under], points[over], 0.028, 0.45);
    }
    for (const [pier, half] of [
      [pierInner, 0.3],
      [pierMiddle, 0.22]
    ] satisfies Literal) {
      for (const way of pier === pierInner ? [1] : [1, -1]) {
        wall.crease(
          [pier.foot[0] + way * half, 22.3, 0.28],
          [pier.under[0] + way * 0.03, pier.under[1], 0.26],
          0.014,
          0.7
        );
      }
    }
  }
  lancetOpening(
    wall,
    x,
    HIGH_WINDOWS.foot,
    HIGH_WINDOWS.top,
    [
      pierInner.foot,
      pierMiddle.foot,
      pierMiddle.waist,
      pierMiddle.under,
      pierMiddle.left,
      points2[1],
      points2[0],
      pierInner.right,
      pierInner.under,
      pierInner.waist
    ],
    high,
    HIGH_WINDOWS.wide
  );
  lancetOpening(
    wall,
    x2,
    HIGH_WINDOWS.foot,
    HIGH_WINDOWS.top,
    [
      pierMiddle.foot,
      pierOuter.foot,
      pierOuter.waist,
      pierOuter.under,
      pierOuter.left,
      points2[3],
      points2[2],
      pierMiddle.right,
      pierMiddle.under,
      pierMiddle.waist
    ],
    high,
    HIGH_WINDOWS.wide
  );
  const points3 = points.map(([s, y], index) => at(s, y + 0.06, [0.06, 0.04, 0.05, 0.05, 0.05][index]));
  for (let i = 0; i < 4; i++) {
    wall.tri(points[i], points[i + 1], points3[i]);
    wall.tri(points[i + 1], points3[i + 1], points3[i]);
  }
  const point = at(1, 27.06, 0.4);
  const point2 = at(2.65, 27.4, 0.38);
  const point3 = at(2.65, 25.9, 0.12);
  const point4 = at(0, 29.16, 0.42);
  const point5 = at(0.47, 28.42, 0.4);
  const point6 = at(0.86, 26.15, 0.3);
  const point7 = at(0.62, 25.3, 0.12);
  const point8 = at(2.65, 26.72, 0.3);
  const point9 = at(1.85, 26.42, 0.26);
  const point10 = at(1.02, 26.55, 0.33);
  for (const [point2, point3] of [
    [point8, point9],
    [point9, point10]
  ]) {
    wall.tri(point, point3, point2);
  }
  wall.tri(point2, point, point8);
  wall.skin.color([0.62, 0.62, 0.62]);
  roundOpening(
    wall,
    HIGH_WINDOWS.big.s,
    HIGH_WINDOWS.big.y,
    HIGH_WINDOWS.big.r,
    [points3[2], points3[3], points3[4], point3, point8, point9, point10, point6, point7],
    high,
    24
  );
  wall.tri(points3[1], points3[2], point7);
  const point11 = at(1.47, 29.35, 0.42);
  const point12 = at(0, 29.8, 0.36);
  wall.skin.color([0.55, 0.55, 0.55]);
  roundOpening(
    wall,
    HIGH_WINDOWS.small.s,
    HIGH_WINDOWS.small.y,
    HIGH_WINDOWS.small.r,
    [point, point2, point11, point5],
    high
  );
  wall.skin.color([0.78, 0.78, 0.78]);
  wall.tri(point5, point11, point4);
  wall.tri(point4, point11, point12);
  wall.skin.color([1, 1, 1]);
  wall.tri(point11, point2, at(2.65, 30.4, 0.36));
  wall.tri(point11, at(2.65, 30.4, 0.36), at(0, 30.4, 0.36));
  wall.tri(point11, at(0, 30.4, 0.36), point12);
  for (const [point, point4, point5] of [
    [points[4], points3[4], point3],
    [points[4], point3, point2]
  ]) {
    wall.skin.flat([point, point4, point5].map(wall.at), [-0.2, 0, -1]);
  }
  wall.skin.color([1, 1, 1]);
  const steps = high ? 32 : 16;
  const outline = eyeOutline(0, steps).filter(([s]) => s > -1e-6);
  const points4 = atDepth(
    [...outline].sort((spot, spot2) => spot[1] - spot2[1]).map(([s, y]): Vec2 => [Math.max(0, s), y]),
    FRAME_DEPTH
  );
  const points5: Vec3[] = [points3[0], points3[1], point7, point6, point, point5, point4];
  wall.skin.color(PALE_FOLD);
  for (let i = 0, j = 0; i < points5.length - 1 || j < points4.length - 1; ) {
    const turnOf = (point: Vec3) => atan2(point[1] - eye.y, point[0] + 1e-9);
    if (i < points5.length - 1 && (j >= points4.length - 1 || turnOf(points5[i + 1]) <= turnOf(points4[j + 1]))) {
      wall.tri(points5[i], points5[i + 1], points4[j]);
      i++;
    } else {
      wall.tri(points5[i], points4[j + 1], points4[j]);
      j++;
    }
  }
  if (high) {
    wall.crease(at(0.36, 28.32, 0.33), at(0.12, 28.92, 0.4), 0.05, 0.4);
    wall.crease(at(0.84, 27.2, 0.32), at(0.5, 28.26, 0.38), 0.05, 0.4);
  }
  wall.skin.color([1, 1, 1]);
};

export const foldLoneWindow = (wall: FoldedWall, high: boolean) => {
  const at = (x: number, y: number, z: number): Vec3 => [x, y, z];
  lancetOpening(
    wall,
    0,
    HIGH_WINDOWS.foot,
    HIGH_WINDOWS.top,
    [
      at(-1.1, 20.7, 0.4),
      at(0, 20.7, 0.42),
      at(1.1, 20.7, 0.4),
      at(0.55, 22.4, 0.22),
      at(1.1, 23.55, 0.44),
      at(0.55, 24.45, 0.2),
      at(0, 23.94, 0.12),
      at(-0.55, 24.45, 0.2),
      at(-1.1, 23.55, 0.44),
      at(-0.55, 22.4, 0.22)
    ],
    high,
    HIGH_WINDOWS.wide
  );
  wall.bar(-0.23, 0.23, HIGH_WINDOWS.bar - 0.017, HIGH_WINDOWS.bar + 0.017);
  const point = at(0, 23.45, 1.5);
  const point2 = at(0, 24.25, 1.38);
  const point3 = at(0, 23.94, 0.12);
  const point4 = at(0, 24.9, 0.3);
  const flat = (point: Vec3, ...points: Vec3[]) => wall.skin.flat(points.map(wall.at), point);
  for (const side of [1, -1]) {
    const point5 = at(side * 0.55, 24.45, 0.2);
    const point6 = at(side * 0.6, 25.9, 0.15);
    const point7 = at(side * 0.52, 23.45, 1.1);
    wall.tri(at(side * 1.1, 20.7, 0.4), at(side * 1.1, 23.55, 0.44), at(side * 0.55, 22.4, 0.22));
    wall.tri(point7, point, point2);
    flat([0, -1, 0], point, point7, point3);
    flat([0, -1, 0], point7, point5, point3);
    flat([0, 1, 0], point7, point2, point4);
    flat([0, 1, side], point7, point4, point5);
    wall.tri(point5, point6, point4);
    wall.tri(at(side * 1.1, 23.55, 0.44), at(side * 1.1, 24.5, 0.5), point5);
    wall.tri(point5, at(side * 1.1, 24.5, 0.5), point6);
    wall.tri(at(side * 1.1, 24.5, 0.5), at(side * 1.1, 27.4, 0.38), point6);
    wall.tri(point6, at(side * 1.1, 27.4, 0.38), at(0, 28.2, 0.1));
    wall.tri(point6, at(0, 28.2, 0.1), point4);
    wall.tri(at(side * 1.1, 27.4, 0.38), at(side * 1.1, 30.4, 0.36), at(0, 28.2, 0.1));
  }
  wall.tri(at(-1.1, 30.4, 0.36), at(1.1, 30.4, 0.36), at(0, 28.2, 0.1));
};
