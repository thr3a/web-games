// 柱の上の枝。

import { type Look, MATERIALS } from '../materials';
import { add, cross, dot, lerp, mix3, normalize, subtract, TAU, UP } from '../math';
import { createMesh, type Mesh } from '../mesh';
import type { Model } from '../model';
import { evenSteps } from '../outline';
import { COLUMNS } from '../plan';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { twistedShaft } from './columns';
import {
  AISLE_TREE,
  BALCONY_TREES,
  BASALT_TREE,
  COLUMN_GROUPS,
  CORNER_TREE,
  cos,
  GRANITE_TREE,
  hypot,
  LIMB_OVERRUN,
  max,
  min,
  mirroredAt,
  mirrorZ,
  OUTER_TREE,
  outerTree,
  PI,
  PORPHYRY_TREE,
  RING_TREES,
  round,
  signOf,
  sin,
  swapAxes
} from './treePlan';

export const loft = (mesh: Mesh, rings: Vec3[][]) => {
  let along = 0;
  const middleOf = (points: Vec3[]): Vec3 =>
    points.reduce((point, point2) => add(point, point2, 1 / points.length), [0, 0, 0]);
  for (let i = 1; i < rings.length; i++) {
    const points = rings[i - 1];
    const points2 = rings[i];
    const point = mix3(middleOf(points), middleOf(points2), 0.5);
    const distance = hypot(...subtract(middleOf(points2), middleOf(points)));
    const count = points.length;
    const ring = (TAU * hypot(...subtract(points[0], middleOf(points)))) / count;
    for (let j = 0; j < count; j++) {
      const next = (j + 1) % count;
      const point2 = points[j];
      const point3 = points[next];
      const point4 = points2[next];
      const point5 = points2[j];
      const point6 = cross(subtract(point3, point2), subtract(point5, point2));
      const point7 = normalize(cross(subtract(point4, point2), subtract(point5, point2)));
      const convex =
        dot(subtract(point3, point2), point7) * signOf(dot(point7, subtract(mix3(point2, point4, 0.5), point))) <= 1e-9;
      if (!point6.some(Boolean) && point2 === point5) continue;
      const addFace = (points: Vec3[], outline: Vec2[]) => {
        const point2 = normalize(cross(subtract(points[1], points[0]), subtract(points[2], points[0])));
        if (point2.some(Boolean)) {
          mesh.flat(
            points,
            dot(point2, subtract(mix3(points[0], points[2], 0.5), point)) < 0
              ? [-point2[0], -point2[1], -point2[2]]
              : point2,
            outline
          );
        }
      };
      const left = j * ring;
      const right = (j + 1) * ring;
      const low = along;
      const high = along + distance;
      if (convex) {
        addFace(
          [point2, point3, point4],
          [
            [left, low],
            [right, low],
            [right, high]
          ]
        );
        addFace(
          [point2, point4, point5],
          [
            [left, low],
            [right, high],
            [left, high]
          ]
        );
      } else {
        addFace(
          [point2, point3, point5],
          [
            [left, low],
            [right, low],
            [left, high]
          ]
        );
        addFace(
          [point3, point4, point5],
          [
            [right, low],
            [right, high],
            [left, high]
          ]
        );
      }
    }
    along += distance;
  }
  return mesh;
};

const frameOf = (point: Vec3): Vec3[] => {
  const point2 = normalize(add([1, 0, 0], point, -point[0]));
  return [point2, cross(point, point2)];
};

export const ringAround = (
  point: Vec3,
  point2: Vec3,
  length: number,
  radiusAt: (angle: number, index: number) => number,
  turn = 0
): Vec3[] => {
  const [point3, point4] = frameOf(point2);
  return Array.from({ length }, (_, index): Vec3 => {
    const angle = (index / length) * TAU + turn;
    return add(add(point, point3, cos(angle) * radiusAt(angle, index)), point4, sin(angle) * radiusAt(angle, index));
  });
};

const pointOf = (section: Vec4): Vec3 => [section[0], section[1], section[2]];

const withRadius = (section: Vec4, radius: number): Vec4 => [section[0], section[1], section[2], radius];

const CORNER_CUT = 0.27;

const octagonAround = (point: Vec3, point2: Vec3, radius: number, turn = 0): Vec3[] => {
  const [point3, point4] = frameOf(point2);
  return Array.from({ length: 8 }, (_, index): Vec3 => {
    const angle = ((index >> 1) + 0.5) * (PI / 2) + (index % 2 ? CORNER_CUT : -CORNER_CUT) + turn;
    return add(add(point, point3, cos(angle) * radius * 1.18), point4, sin(angle) * radius * 1.18);
  });
};

const LIMB_FLARE: Vec2[] = [
  [-0.7, 0.98],
  [-0.15, 1.08],
  [0.15, 1.3],
  [LIMB_OVERRUN, 1.75]
];

const addLimb = (branchMesh: Mesh, [from, to]: Vec4[], high: boolean, flared: boolean, turn = 0) => {
  const point = pointOf(from);
  const point2 = pointOf(to);
  const point3 = normalize(subtract(point2, point));
  const distance = hypot(...subtract(point2, point));
  const ringAt = (scale: number, radius: number): Vec3[] =>
    octagonAround(add(point, point3, scale), point3, radius, turn);
  const rows: Vec3[][] = [ringAt(0, from[3])];
  if (flared) {
    for (const [past, grow] of high ? LIMB_FLARE : LIMB_FLARE.filter((_, index) => index % 2)) {
      rows.push(ringAt(distance + past, to[3] * grow));
    }
  } else {
    rows.push(ringAt(distance + LIMB_OVERRUN, to[3]));
  }
  return loft(branchMesh, rows);
};

const addFork = (mesh: Mesh, points: Vec3[], limbs: Vec4[][], high: boolean, flared: boolean, split = 1.6) => {
  const count = points.length;
  const point = points.reduce((point, point2) => add(point, point2, 1 / count), [0, 0, 0]);
  const angleOf = (point2: Vec3) => (Math.atan2(point[2] - point2[2], point2[0] - point[0]) + TAU) % TAU;
  const directionOf = (limb: Vec4[]) => angleOf(mix3(pointOf(limb[0]), pointOf(limb[1]), 0.3));
  const ordered = [...limbs].sort((a, b) => directionOf(a) - directionOf(b));
  const values = points.map(angleOf);
  const nearest = (angle: number) =>
    values.reduce((best, value, index) => (cos(value - angle) > cos(values[best] - angle) ? index : best), 0);
  const borders = ordered.map((limb, index) => {
    const from = directionOf(limb);
    const to = directionOf(ordered[(index + 1) % ordered.length]);
    return nearest(from + ((to - from + TAU) % TAU || TAU) / 2);
  });
  ordered.forEach((limb, index) => {
    const start = borders[(index + ordered.length - 1) % ordered.length];
    const span = (borders[index] - start + count) % count || count;
    const points2: Vec3[] = [point, ...Array.from({ length: span + 1 }, (_, index) => points[(start + index) % count])];
    for (; points2.length < 8; ) {
      const lengths = points2.map((point, index) => hypot(...subtract(points2[(index + 1) % points2.length], point)));
      const longest = lengths.indexOf(max(...lengths));
      points2.splice(longest + 1, 0, mix3(points2[longest], points2[(longest + 1) % points2.length], 0.5));
    }
    const point2 = pointOf(limb[0]);
    const point3 = pointOf(limb[1]);
    const point4 = normalize(subtract(point3, point2));
    const point5 = points2.reduce((point, point2) => add(point, point2, 1 / 8), [0, 0, 0]);
    const turn = Math.atan2(point5[2] - point[2], point[0] - point5[0]);
    const distance = hypot(...subtract(point3, point2));
    const splitAt = (point[1] + split - point2[1]) / point4[1];
    const shift = (round((turn / (PI / 2) - 0.5) * 2) + 8) % 8;
    const ringAt = (_: number, grow = 1): Vec3[] => {
      const points = octagonAround(
        add(point2, point4, _),
        point4,
        grow * lerp(limb[0][3], limb[1][3], min(1, _ / distance))
      );
      return points.map((_, index) => points[(index + shift) % 8]);
    };
    const rows: Vec3[][] = [points2, ringAt(splitAt)];
    if (flared) {
      for (const [past, grow] of high ? LIMB_FLARE : LIMB_FLARE.filter((_, index) => index % 2)) {
        rows.push(ringAt(distance + past, grow));
      }
    } else {
      rows.push(ringAt(distance + LIMB_OVERRUN));
    }
    loft(mesh, rows);
  });
  return mesh;
};

const addCollar = (mesh: Mesh, point: Vec3, radius: number, points: Vec3[], turn = 0) => {
  const point2 = points.reduce((point, point2) => add(point, point2, 1 / points.length), [0, 0, 0]);
  const point3 = normalize(subtract(point2, point));
  return loft(mesh, [ringAround(point, point3, points.length, () => radius, turn), points]);
};

const diamondRing = ([x, y, z]: Vec3, halfX: number, halfZ: number): Vec3[] =>
  Array.from({ length: 8 }, (_, index): Vec3 => {
    const angle = (index / 8) * TAU;
    return [x + round(cos(angle) * 1.01) * halfX, y, z - round(sin(angle) * 1.01) * halfZ];
  });

const addElbow = (branchMesh: Mesh, point: Vec3, point2: Vec3, point3: Vec3, point4: Vec3, spot: Vec2, stretch = 1) => {
  const point5 = normalize(subtract(point, point2));
  const point6 = normalize(subtract(point3, point));
  return loft(branchMesh, [
    ringAround(add(point, point5, -spot[0]), point5, 8, () => point4[0] * 0.6, PI / 8),
    ringAround(add(point, point5, -spot[0]), point5, 8, () => point4[0], PI / 8),
    ringAround(
      point,
      normalize(add(point5, point6)),
      8,
      (angle) => point4[1] * hypot(cos(angle), sin(angle) * stretch),
      PI / 8
    ),
    ringAround(add(point, point6, spot[1]), point6, 8, () => point4[2], PI / 8)
  ]);
};

const addShaft = (mesh: Mesh, from: Vec4, to: Vec4, high: boolean, ribs = 8, deep = 0.27) => {
  const distance = hypot(...subtract(pointOf(to), pointOf(from)));
  return twistedShaft(mesh, pointOf(from), pointOf(to), {
    ribs,
    deep,
    r: (along: number) => lerp(from[3], to[3], along / distance),
    rows: evenSteps(0, distance, high ? 7 : 3),
    step: high ? 8 : 4,
    pace: 0.3
  });
};

const addNeck = (mesh: Mesh, foot: Vec4, waist: Vec4, point: Vec3, spot: Vec2): Vec3[] => {
  const ringOf = (section: Vec4, grow: (index: number) => number): Vec3[] =>
    ringAround(pointOf(section), UP, 8, (_, index) => section[3] * grow(index));
  const points = diamondRing(point, spot[0], spot[1]);
  loft(mesh, [
    ringOf(foot, (index) => (index % 2 ? 1.06 : 0.94)),
    ringOf(waist, (index) => (index % 2 ? 0.78 : 1.08)),
    points
  ]);
  return points;
};

export const buildBranches = (model: Model) => {
  const { high } = model;
  const addEach = (material: Look, mesh: Mesh, outline: Vec2[]) => model.many(material, mesh, outline.map(mirroredAt));
  const addTrunk = (mesh: Mesh, trunk: Vec4[], joint: { at: Vec3; half: Vec2 }, limbs: Vec4[][]) => {
    const [foot, top] = trunk;
    const points = diamondRing(joint.at, joint.half[0], joint.half[1]);
    const radius = top[3] * 0.84;
    const point = normalize(subtract(joint.at, pointOf(foot)));
    addShaft(mesh, [...joint.at, radius], foot, high);
    addCollar(mesh, add(joint.at, point, -7.5), radius * 0.74, points);
    addFork(mesh, points, limbs, high, false, 1.4);
  };
  {
    const { side, pair, trunk } = GRANITE_TREE;
    const graniteTree = (pair: Vec4[][], split: number, foot?: number) => {
      const mesh = createMesh();
      const cutTrunk = ([from, to]: Vec4[]): Vec4 => {
        const share = ((foot ?? from[1]) - from[1]) / (to[1] - from[1]);
        const at = (part: number) => lerp(from[part], to[part], share);
        return [at(0), at(1), at(2), at(3)];
      };
      addTrunk(mesh, [cutTrunk(trunk), trunk[1]], GRANITE_TREE.joint, [GRANITE_TREE.high, mirrorZ(GRANITE_TREE.high)]);
      addFork(
        mesh,
        addNeck(mesh, cutTrunk([side.foot, side.waist]), side.waist, side.at, GRANITE_TREE.half),
        pair,
        high,
        true,
        split
      );
      return mesh;
    };
    addEach(
      MATERIALS.branch,
      graniteTree(
        [GRANITE_TREE.inner, GRANITE_TREE.outer].flatMap((limb): Vec4[][] => [limb, mirrorZ(limb)]),
        1.1
      ),
      COLUMN_GROUPS.nave
    );
    addEach(MATERIALS.branch, graniteTree(pair, 2.6), COLUMN_GROUPS.transept);
    addEach(MATERIALS.branch, graniteTree(pair, 2.6, BALCONY_TREES.tree.foot), COLUMN_GROUPS.balcony);
    const branchMesh = createMesh();
    for (const side of [1, -1]) {
      for (const stem of [BALCONY_TREES.slim, ...BALCONY_TREES.stubs] satisfies Literal) {
        const rings: Vec3[][] = [];
        stem.forEach(([x, y, z, radius], index) => {
          const circleAt = (point: Vec3, radius: number): Vec3[] =>
            ringAround(point, UP, high ? 12 : 6, () => radius, PI / 12);
          if (index === stem.length - 1) {
            const [x2, y_2, z2, radius2] = stem[index - 1];
            for (const share of high ? [0.35, 0.65, 0.85] : [0.6]) {
              rings.push(
                circleAt(
                  [lerp(x2, x, share), lerp(y_2, y, share), side * lerp(z2, z, share)],
                  lerp(radius2, radius, share ** 2.6)
                )
              );
            }
          }
          rings.push(circleAt([x, y, side * z], radius));
        });
        loft(branchMesh, rings);
      }
    }
    model.add(MATERIALS.branch, branchMesh);
  }
  {
    const mesh = createMesh();
    addTrunk(mesh, BASALT_TREE.trunk, BASALT_TREE.joint, [BASALT_TREE.away, BASALT_TREE.near]);
    addTrunk(mesh, swapAxes(BASALT_TREE.trunk), BASALT_TREE.second, [
      swapAxes(BASALT_TREE.away),
      swapAxes(BASALT_TREE.near)
    ]);
    for (const limb of [BASALT_TREE.side, swapAxes(BASALT_TREE.side)]) {
      addLimb(mesh, limb, high, true);
    }
    addEach(MATERIALS.branch, mesh, COLUMNS.basalt.at);
  }
  {
    const mesh = createMesh();
    const mesh2 = createMesh();
    const { trunk, joint, back, fork } = PORPHYRY_TREE;
    const joinRing = (point: Vec3, radius: number, turn = PI / 4): Vec3[] =>
      ringAround(point, UP, 8, (_, index) => radius * (index % 2 ? 0.94 : 1), turn);
    addShaft(mesh, [...joint.at, trunk[1][3] * 0.97], trunk[0], high, 12, 0.12);
    const points = joinRing(joint.at, joint.r);
    addCollar(mesh, mix3(pointOf(trunk[1]), pointOf(trunk[0]), 0.3), trunk[1][3] * 0.82, points, PI / 4);
    addFork(mesh, points, [PORPHYRY_TREE.middle, PORPHYRY_TREE.flank, swapAxes(PORPHYRY_TREE.flank)], high, false, 2);
    addEach(MATERIALS.porphyry, mesh, COLUMNS.porphyry.at);
    const points2 = joinRing(fork.at, fork.r);
    loft(mesh2, [ringAround(pointOf(back[0]), UP, 8, () => back[0][3], PI / 4), points2]);
    addFork(mesh2, points2, [PORPHYRY_TREE.high, swapAxes(PORPHYRY_TREE.high)], high, true, 2);
    addEach(MATERIALS.branch, mesh2, COLUMNS.porphyry.at);
  }
  {
    const mesh = createMesh();
    const mesh2 = createMesh();
    for (const limb of [AISLE_TREE.inner, AISLE_TREE.outer].flatMap((limb): Vec4[][] => [limb, mirrorZ(limb)])) {
      addLimb(mesh, limb, high, true);
    }
    addEach(MATERIALS.branch, mesh, COLUMN_GROUPS.aisle);
    addFork(
      mesh2,
      addNeck(
        mesh2,
        [0, 13.2, 0, 0.8],
        [0, 18.6, 0, 0.8],
        [0, CORNER_TREE.joint, 0],
        [CORNER_TREE.half, CORNER_TREE.half]
      ),
      [CORNER_TREE.inner, CORNER_TREE.outer].flatMap((limb): Vec4[][] => [limb, swapAxes(limb)]),
      high,
      true,
      0.6
    );
    addEach(MATERIALS.branch, mesh2, COLUMN_GROUPS.corner);
  }
  RING_TREES.forEach((tree, index) => {
    const outline = COLUMNS.ring.at.slice(index * 2, index * 2 + 2);
    const mesh = createMesh();
    const mesh2 = createMesh();
    const [foot, bend, upper, tip] = tree.trunk;
    addShaft(mesh, bend, foot, high, 6, 0.2);
    loft(mesh, [
      ringAround([foot[0] * 0.45, foot[1] - 0.5, foot[2] * 0.45], UP, 8, () => 0.3),
      ringAround(pointOf(foot), normalize(subtract(pointOf(bend), pointOf(foot))), 8, () => foot[3] * 0.88)
    ]);
    addShaft(mesh, [bend[0], bend[1], bend[2], bend[3] * 0.92], upper, high, 6, 0.2);
    addElbow(
      mesh,
      pointOf(bend),
      pointOf(foot),
      pointOf(upper),
      [bend[3] * 0.99, bend[3] * 1.3, bend[3] * 0.93],
      [1.5, 1.7]
    );
    addEach(MATERIALS.ring, mesh, outline);
    addElbow(mesh2, pointOf(upper), pointOf(bend), pointOf(tip), [upper[3] * 0.99, upper[3] * 1.18, 0.39], [1, 1.4]);
    const share = (50.5 - upper[1]) / (tip[1] - upper[1]);
    addLimb(
      mesh2,
      [
        withRadius(upper, 0.38),
        [lerp(upper[0], tip[0], share), 50.5, lerp(upper[2], tip[2], share), lerp(0.38, tip[3], share)]
      ],
      high,
      false
    );
    for (const limb of [tree.near, tree.far]) {
      const share = (21 - limb[0][1]) / (limb[1][1] - limb[0][1]);
      const joint: Vec4 = [lerp(limb[0][0], limb[1][0], share), 21, lerp(limb[0][2], limb[1][2], share), 0.36];
      loft(mesh2, [
        ringAround(pointOf(limb[0]), UP, 8, () => 0.34, PI / 8),
        ringAround(pointOf(joint), UP, 8, (_, index) => (index % 2 ? 0.34 : 0.4), PI / 8),
        ringAround([joint[0], joint[1] + 0.9, joint[2]], UP, 8, () => 0.22, PI / 8)
      ]);
      addLimb(mesh2, [withRadius(joint, 0.3), limb[1]], high, true);
    }
    addEach(MATERIALS.branch, mesh2, outline);
  });
  {
    const branchMesh = createMesh();
    for (const spot of COLUMNS.outer.at) {
      const { trunk, limbs } = outerTree(spot);
      addElbow(
        branchMesh,
        pointOf(trunk[1]),
        pointOf(trunk[0]),
        add(pointOf(trunk[1]), UP),
        [0.5, 0.62, 0.3],
        [OUTER_TREE.split - OUTER_TREE.foot, 1]
      );
      for (const limb of limbs) {
        addLimb(branchMesh, limb, high, true);
      }
    }
    model.add(MATERIALS.branch, branchMesh);
  }
};
