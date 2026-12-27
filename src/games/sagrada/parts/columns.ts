// 上へ行くほど溝が増える、ねじれた柱。
import { Matrix4, Vector3 } from 'three';
import { MATERIALS } from '../materials';
import { add, cross, lerp, normalize, smoothstep, subtract, TAU, UP } from '../math';
import { createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import { evenSteps } from '../outline';
import { COLUMN_HEIGHTS, COLUMNS, PRESBYTERY } from '../plan';
import type { ShaftPlan } from '../shapes';
import type { Vec2, Vec3 } from '../types';
import { abs, COLUMN_GROUPS, cos, max, min, mirroredAt, OUTER_TREE, PI, signOf, sin } from './treePlan';

const twistedRib = (angle: number, height: number, ribs: number, deep: number) => {
  const point = [0, 1, 2].map(
    (order) =>
      ((PI / (2 * ribs)) * min(1, max(0, (height - ribs * (2 - 2 ** (1 - order))) / (ribs / 2 ** order)))) / 2 ** order
  );
  const depthAt = (angle2: number) => 1 - deep * (1 - ((1 + cos(angle2 * ribs)) / 2) ** 1.2);
  let least = 1;
  for (let i = 0; i < 8; i++) {
    let turned = angle;
    point.forEach((turn, index) => {
      turned += i & (1 << index) ? turn : -turn;
    });
    least = min(least, depthAt(turned));
    if (!point[2] && i === 3) break;
  }
  return least;
};

export const twistedShaft = (sandstoneMesh: Mesh, point: Vec3, point2: Vec3, shaft: ShaftPlan) => {
  const point3 = normalize(subtract(point2, point));
  const point4 = normalize(add([1, 0, 0], point3, -point3[0]));
  const point5 = cross(point3, point4);
  const corners2 = shaft.ribs * shaft.step;
  const start = shaft.turn ?? 0;
  const widest = (scale: number, deep: number) =>
    max(
      ...Array.from({ length: 65 }, (_, index) =>
        twistedRib(((index / 64) * TAU) / shaft.ribs, scale * (shaft.pace ?? 1), shaft.ribs, deep)
      )
    );
  const fades = new Map<number, number>();
  const fadeAt = (scale: number) => {
    if (!shaft.fade) return 1;
    const known = fades.get(scale);
    const fade = known ?? widest(scale, shaft.deep) / widest(scale, shaft.deep * shaft.fade(scale));
    if (known === undefined) {
      fades.set(scale, fade);
    }
    return fade;
  };
  const surfaceAt = (angle: number, scale: number): Vec3 => {
    const radius =
      shaft.r(scale) *
      fadeAt(scale) *
      twistedRib(angle - start, max(0, scale) * (shaft.pace ?? 1), shaft.ribs, shaft.deep * (shaft.fade?.(scale) ?? 1));
    return add(add(add(point, point3, scale), point4, cos(angle) * radius), point5, sin(angle) * radius);
  };
  const tiny = 0.002;
  const groupSize = max(1, shaft.step / 8);
  const edges: { a: number; side: number }[] = [];
  for (let i = 0; i <= corners2; i++) {
    const angle = start + (i / corners2) * TAU;
    if (i && i % groupSize === 0) {
      edges.push({ a: angle, side: -1 });
    }
    if (i < corners2) {
      edges.push({ a: angle, side: i % groupSize === 0 ? 1 : 0 });
    }
  }
  const corners = sandstoneMesh.corners;
  const count = edges.length;
  for (const row of shaft.rows) {
    for (const { a, side } of edges) {
      const point = surfaceAt(a, row);
      const point2 = side
        ? subtract(surfaceAt(a + side * tiny, row), point)
        : subtract(surfaceAt(a + tiny, row), surfaceAt(a - tiny, row));
      const point3 = subtract(
        surfaceAt(a + side * tiny, row + 0.02),
        surfaceAt(a + side * tiny, max(shaft.rows[0], row - 0.02))
      );
      const point4 = cross(side < 0 ? [-point2[0], -point2[1], -point2[2]] : point2, point3);
      sandstoneMesh.corner(point, normalize(point4), a * shaft.r(shaft.rows[0]), row + (shaft.base ?? 0));
    }
  }
  for (let i = 0; i < shaft.rows.length - 1; i++) {
    for (let j = 0; j < count - 1; j++) {
      if (edges[j].side < 0) continue;
      const first = corners + i * count + j;
      const above = corners + (i + 1) * count + j;
      sandstoneMesh.tri(first, first + 1, above + 1);
      sandstoneMesh.tri(first, above + 1, above);
    }
  }
  return sandstoneMesh;
};

const TOP_FADE = 0.55;

type Shaft = { neck: number; deep: number; turn: number[]; foot?: number };

export const SHAFTS: Record<string, Shaft> = {
  porphyry: { foot: 1.165, neck: 1.09, deep: 0.1, turn: [15] },
  basalt: { foot: 0.955, neck: 0.865, deep: 0.13, turn: [9] },
  granite: { foot: 0.825, neck: 0.713, deep: 0.155, turn: [0] },
  sandstone: { foot: 0.65, neck: 0.53, deep: 0.24, turn: [0] },
  ring: { foot: 0.775, neck: 0.725, deep: 0.155, turn: [0, 0, 18, 6, 9] },
  outer: { neck: 0.56, deep: 0.275, turn: [4, 0, 36, 4, 39] }
};

const GRANITE_LEAN = { foot: -0.03, each: -0.012 };

const GRANITE_SHEAR = new Matrix4().set(1, GRANITE_LEAN.each, 0, GRANITE_LEAN.foot, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

const SHAFT_TOPS: Record<string, number> = {
  porphyry: COLUMN_HEIGHTS.porphyry.neck + 0.9,
  basalt: COLUMN_HEIGHTS.basalt.neck + 0.12,
  granite: COLUMN_HEIGHTS.granite.neck + 1,
  sandstone: COLUMN_HEIGHTS.sandstone.joint + 0.7,
  ring: COLUMN_HEIGHTS.ring.neck + 0.85,
  outer: OUTER_TREE.foot + 0.1
};

const POLISH_LINES: Record<string, number | undefined> = {
  ...COLUMN_HEIGHTS.polish,
  sandstone: COLUMN_HEIGHTS.sandstone.joint
};

const EXTRA_ROWS: Record<string, number[] | undefined> = {
  basalt: [4, 5],
  granite: [5],
  sandstone: [4],
  ring: [6]
};

const CONSECRATION_CROSSES = [
  { at: [7.5, -7.5], look: -45, y: 3.13, r: 1.09 },
  { at: [7.5, 7.5], look: 225, y: 3.12, r: 1.09 },
  { at: [7.5, 15], look: 225, y: 2.98, r: 0.9 },
  { at: [7.5, -15], look: -25, y: 3.68, r: 0.9 }
];

const CROWNS = {
  y: 15,
  r: 0.9,
  lamps: [-105, -75, -44, -6, 68, 100, 140, 165, 190, 218],
  letters: [0, 63],
  sign: 33
};

const buildColumnLamps = (model: Model) => {
  const { high } = model;
  const goldMesh = createMesh();
  const branchMesh = createMesh();
  const ironMesh = createMesh();
  const bulbMesh = createMesh();
  const lampMesh = createMesh();
  const clampAt = ([x, z]: Vec2, degrees: number, y: number, out: number) => {
    const turn = (degrees * PI) / 180;
    return placed(x + sin(turn) * out, y, z + cos(turn) * out, turn);
  };
  const addBar = (
    mesh: Mesh,
    matrix: Matrix4,
    left: number,
    right: number,
    low: number,
    high2: number,
    z: number,
    thick: number
  ) =>
    mesh.board(
      [
        [left, low],
        [right, low],
        [right, high2],
        [left, high2]
      ],
      [],
      thick,
      matrix.clone().multiply(placed(0, 0, z))
    );
  for (const { at, look, y, r } of CONSECRATION_CROSSES) {
    for (const side of [1, -1]) {
      const matrix = clampAt([at[0] * side, at[1]], look * side, y, r);
      addBar(goldMesh, matrix, -0.01, 0.01, -0.13, 0.078, 0.07, 0.016);
      addBar(goldMesh, matrix, -0.095, 0.095, -0.01, 0.01, 0.072, 0.016);
      addBar(branchMesh, matrix, -0.028, 0.028, -0.195, -0.128, 0.09, 0.14);
    }
  }
  for (const side of [1, -1]) {
    const spot: Vec2 = [-7.5 * side, -15];
    const { y, r } = CROWNS;
    const steps = high ? 32 : 20;
    const circleAt = (y: number, radius: number): Vec3[] =>
      Array.from({ length: steps + 1 }, (_, index): Vec3 => {
        const angle = (index / steps) * TAU;
        return [spot[0] + sin(angle) * radius, y, spot[1] + cos(angle) * radius];
      });
    ironMesh.tube(circleAt(y, r), 0.03, high ? 6 : 4);
    if (high) {
      ironMesh.tube(circleAt(y + 0.05, r - 0.05), 0.014, 4);
    }
    for (const lamp of CROWNS.lamps) {
      const matrix = clampAt(spot, lamp * side, y, r);
      const at = (x: number, y: number, z: number): Vec3 => {
        const vector = new Vector3(x, y, z).applyMatrix4(matrix);
        return [vector.x, vector.y, vector.z];
      };
      ironMesh.tube(
        (high
          ? [
              [0, 0.26, -0.02],
              [0, 0.06, 0.02],
              [0, -0.09, 0.04],
              [0, -0.1, 0.08],
              [0, -0.02, 0.09]
            ]
          : [
              [0, 0, 0],
              [0, -0.08, 0.1],
              [0, 0, 0.15]
            ]
        ).map(([x, y, z]) => at(x, y, z)),
        0.011,
        4
      );
      bulbMesh.ball(at(0, 0.02, 0.09), 0.032, 0.032, 0.032, high ? 7 : 5);
    }
    const [from, to] = CROWNS.letters;
    const count = high ? 26 : 9;
    for (let i = 0; i < count; i++) {
      const matrix = clampAt(spot, lerp(from, to, (i + 0.5) / count) * side, y, r + 0.02);
      const size = i > count * 0.3 && i < count * 0.72 ? 1 : 0.72;
      const half = ((r * (to - from) * PI) / 180 / count) * 0.34;
      addBar(lampMesh, matrix, -half, half, 0.05, 0.05 + 0.14 * size * (i % 3 === 1 ? 0.62 : 1), 0, 0.01);
    }
    const matrix = clampAt(spot, CROWNS.sign * side, y + 0.33, r + 0.02).multiply(
      new Matrix4().makeScale(0.82, 0.82, 1)
    );
    if (side > 0) {
      for (const side of [1, -1]) {
        const matrix2 = matrix.clone().multiply(new Matrix4().makeRotationZ((side * 48 * PI) / 180));
        addBar(goldMesh, matrix2, -0.2, 0.2, -0.016, 0.016, side * 0.012, 0.02);
        addBar(goldMesh, matrix2, -0.2, -0.12, -0.05, 0.05, side * 0.012 + 0.002, 0.02);
        addBar(goldMesh, matrix2, 0.13, 0.16, 0, 0.075, side * 0.012 + 0.002, 0.02);
        addBar(goldMesh, matrix2, 0.175, 0.2, 0, 0.075, side * 0.012 + 0.002, 0.02);
      }
    } else {
      addBar(goldMesh, matrix, -0.17, 0.17, -0.17, 0.1, 0, 0.05);
      for (const low of [-0.1, -0.04, 0.02]) {
        addBar(ironMesh, matrix, -0.13, 0.13, low, low + 0.012, 0.004, 0.002);
      }
      addBar(goldMesh, matrix, -0.012, 0.012, 0.1, 0.32, -0.03, 0.02);
      addBar(goldMesh, matrix, -0.05, 0.05, 0.18, 0.2, -0.028, 0.02);
    }
  }
  model.add(MATERIALS.gold, goldMesh);
  model.add(MATERIALS.branch, branchMesh);
  model.add(MATERIALS.iron, ironMesh);
  model.add(MATERIALS.bulb, bulbMesh);
  model.add(MATERIALS.lamp, lampMesh);
};

const CORNER_SHAFT = { ribs: 8, foot: 0.75, neck: 0.71, deep: 0.17, top: 13.3 };

export const buildColumns = (model: Model) => {
  buildColumnLamps(model);
  {
    const sandstoneMesh = createMesh();
    const { ribs, foot, neck, deep, top } = CORNER_SHAFT;
    for (const [x, z] of COLUMN_GROUPS.corner.filter(([, z]) => z < 0)) {
      twistedShaft(sandstoneMesh, [x, 0, z], [x, 1, z], {
        ribs,
        deep,
        r: (value: number) =>
          lerp(foot, neck / (1 - 0.95 * deep), min(1, value / top)) + 0.05 * (1 - smoothstep(0, 0.8, value)) ** 2,
        rows: model.high ? [0, 0.2, 0.5, ...evenSteps(1.3, top, 8)] : [0, ...evenSteps(1, top, 4)],
        step: model.high ? 8 : 4,
        fade: (height: number) => lerp(1, TOP_FADE, smoothstep(0.15, 0.9, height / top))
      });
    }
    model.add(MATERIALS.sandstone, sandstoneMesh);
  }
  for (const [kind, { at, ribs, r }] of Object.entries(COLUMNS)) {
    const { deep, turn, neck, foot = r } = SHAFTS[kind];
    const y = kind === 'ring' ? PRESBYTERY.floor : 0;
    const height = SHAFT_TOPS[kind] - y;
    const slender = kind === 'sandstone' || kind === 'outer' || kind === 'ring';
    const neckRadius = neck / (1 - 0.95 * deep);
    const y2 = POLISH_LINES[kind];
    const radiusAt = (value: number) =>
      lerp(foot, neckRadius, min(1, value / height)) +
      0.05 * (1 - smoothstep(0, 0.8, value)) ** 2 -
      (value === y2 ? 0.004 : 0);
    const values = model.high
      ? [0, 0.2, 0.5, 1.3, ...evenSteps(1.3, height, slender ? 9 : 10).slice(1)]
      : [0, 1, ...evenSteps(1, height, 5).slice(1)];
    const fixed = [
      ...(y2 ? (model.high ? [y2 - 0.02, y2, y2 + 0.02] : [y2]) : []),
      ...(EXTRA_ROWS[kind] ?? []).map((y3) => y3 - y)
    ];
    const footRow = kind === 'ring' ? [0.1 - y] : [];
    const rows = [
      ...footRow,
      ...values.filter((y) => fixed.every((fixedRow) => abs(y - fixedRow) > 0.45)),
      ...fixed
    ].sort((a, b) => a - b);
    const shaft = (degrees: number) =>
      twistedShaft(createMesh(), [0, 0, 0], UP, {
        ribs,
        deep,
        r: radiusAt,
        rows,
        step: model.high ? (slender ? 8 : 16) : 4,
        turn: (degrees * PI) / 180,
        fade: (height2: number) => lerp(1, TOP_FADE, smoothstep(0.15, 0.9, height2 / height)),
        base: y
      });
    const polishLine = MATERIALS[kind === 'outer' ? 'ring' : kind];
    turn.forEach((degrees, index) => {
      const outline = turn.length > 1 ? at.slice(index * 2, index * 2 + 2) : at;
      model.many(
        polishLine,
        shaft(degrees),
        outline.map(([x, z]) =>
          kind === 'granite'
            ? mirroredAt([x, z]).multiply(GRANITE_SHEAR)
            : placed(x, y, z, 0, [signOf(x), 1, signOf(z)])
        )
      );
    });
  }
};
