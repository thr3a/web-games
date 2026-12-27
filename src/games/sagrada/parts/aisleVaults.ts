// 側廊の天井。

import type { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { DOWN, lerp } from '../math';
import { createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import type { Seam, VaultEye, ZigzagSeamPlan } from '../shapes';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { clipMesh, heightBelow } from './clip';
import {
  AISLE_EYES,
  abs,
  addEyeShaft,
  addFacets,
  addLampHood,
  HALF_BAY,
  lastOf,
  min,
  onVault,
  PI,
  reversed,
  vaultSkin,
  zigzagSeam
} from './vaultSkin';
import { addStars, EMBLEMS } from './vaultStars';
import { baysAt, EYE_ROWS, VAULT_BAYS, VAULT_PLACES } from './vaults';

export const clerestoryEdge: Vec3[] = [];

const bridgeGap = (corner: Mesh, mesh: Mesh, mesh2: Mesh, spot: Vec2, spot2: Vec2, spot3: Vec2, steps: number) => {
  const posts = Array.from({ length: steps + 1 }, (_, index): Vec4 => {
    const x = lerp(spot[0], spot2[0], index / steps);
    const z = lerp(spot[1], spot2[1], index / steps);
    return [x, z, heightBelow(mesh, x + spot3[0], z + spot3[1]), heightBelow(mesh2, x - spot3[0], z - spot3[1])];
  });
  for (let i = 0; i < steps; i++) {
    const before = posts[i];
    const after = posts[i + 1];
    if (([...before, ...after] satisfies Literal).every(Number.isFinite)) {
      for (const side of [1, -1]) {
        corner.flat(
          [
            [before[0], before[2], before[1]],
            [after[0], after[2], after[1]],
            [after[0], after[3], after[1]],
            [before[0], before[3], before[1]]
          ],
          [spot3[0] * side * 99, 0, spot3[1] * side * 99]
        );
      }
    }
  }
};

export const buildAisleVault = (high: boolean, againstWall: boolean) => {
  const plain = createMesh();
  const lamp = createMesh();
  const shade = createMesh();
  const slope = createMesh();
  const grid = high ? { step: 0.7, rings: 4 } : { step: 1.5, rings: 2 };
  const { ab, ac, bb, bc, cb, cc, wall } = AISLE_EYES;
  const innerEye = againstWall ? wall : ab;
  const x = againstWall ? 7.53 : 7;
  const points: Vec3[] = againstWall
    ? [onVault(innerEye, 9.3, 3.28), onVault(bb, 10.2, 3.28)]
    : [onVault(innerEye, 8.35, 3.3), onVault(bb, 10.04, 3.28)];
  const points2: Vec3[] = [onVault(bc, 10.85, 0.84), onVault(bb, 10.85, 2.5)];
  const points3: Vec3[] = [onVault(bc, 11.73, 0.84), onVault(bb, 11.73, 2.5)];
  const points4: Vec3[] = [onVault(bb, 12.6, 3.27), onVault(cb, 14.2, 3.25)];
  const points5: Vec3[] = [onVault(ac, 8.4, 0.42), onVault(bc, 9.85, 0.45)];
  const points6: Vec3[] = [onVault(cc, 14.68, 0.78), onVault(cb, 14.68, 2.5)];
  const points7: Vec3[] = [onVault(bc, 12.72, 0.32), onVault(cc, 14.35, 0.32)];
  const x2 = {
    e0: onVault(innerEye, x, HALF_BAY),
    e1: onVault(innerEye, x, 2.85),
    p1a: [7.05, 29.25, 1.88],
    p1t: [7.56, 29.52, 2.79],
    p1b: [7.79, 28.77, 2.16],
    p1c: [7.53, 28.6, 1.72],
    x1: [7.75, 28.05, 1.63],
    p2t: [7.94, 29.58, 2.91],
    r: onVault(ab, 8.55, 2.14),
    x2: [8.5, 28.6, 1.8],
    h: [8.93, 28.36, 2.26],
    p3t: [10.12, 29.33, 2.61],
    x3: [9.5, 28.8, 1.85],
    bt: [9.64, 28.7, 1.76],
    h2: [12.78, 28.81, 1.62],
    p4t: onVault(bb, 12.5, 2.6),
    x4: [13.3, 28.95, 1.95],
    p8b: [13.45, 28.91, 2.2],
    p8t: onVault(cb, 14.45, 2.8),
    x8: [14, 29, 1.85],
    ft: [14.26, 29.02, 1.64],
    p7t: onVault(cc, 14.44, 0.58),
    x7: [13.95, 28.95, 1.3],
    p5b: [13.64, 28.78, 1.05],
    p5t: onVault(bc, 12.04, 0.56),
    x5: [13.25, 28.95, 1.28],
    te: [9.2, 28.5, 1.25],
    p9t: [10, 29.2, 1],
    x9: [9.45, 28.85, 1.42],
    e3: [7.05, 29.25, 0.9],
    e4: onVault(ac, x, 0),
    q1t: [7.5, 29.55, 0.8],
    xq: [7.65, 28.8, 1.1],
    q2: [8.1, 28.6, 1],
    ...(againstWall && {
      p1t: [8.5, 29.56, 2.78],
      p1a: [x, 29.25, 2.3],
      p1b: [x, 28.25, 1.85],
      p1c: [x, 27.3, 1.35],
      r: [8.87, 28.6, 1.57],
      p2t: [9.15, 29.33, 2.74],
      x2: [9.06, 28.8, 1.77],
      h: [9.75, 28.9, 2.16],
      p3t: onVault(bb, 10.36, 2.53),
      x3: [9.72, 28.95, 1.81],
      bt: [10.3, 29.02, 1.73],
      x9: [9.75, 28.95, 1.45],
      p9t: onVault(bc, 10.55, 0.95),
      te: [9.9, 28.7, 1.2],
      q2: [8.7, 28.6, 0.95],
      xq: [8.1, 28.7, 0.98],
      q1t: [7.75, 29.4, 0.72],
      e3: [x, 28.2, 0.9]
    })
  } satisfies Literal;
  const alongWay =
    (from: number, way: number): ((along: number, across: number, eye: VaultEye) => Vec3) =>
    (along, across, eye) =>
      onVault(eye, from + way * along, across);
  const alongBay = (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, across, HALF_BAY - along);
  const seamOf = (seam: ZigzagSeamPlan): Seam => zigzagSeam(plain, shade, seam, high);
  const seamAB = seamOf({
    at: alongBay,
    long: 0.46,
    sides: [innerEye, bb],
    every: againstWall ? 0.28 : 0.26,
    seam: againstWall ? [9.6, 9.75] : [9.48, 9.28],
    pits: againstWall ? [9.83] : [9.58, 9.11]
  });
  const seamBC = seamOf({
    at: alongBay,
    long: 0.47,
    sides: [bb, cb],
    every: againstWall ? 0.27 : 0.29,
    seam: againstWall ? [13, 13.2] : [13.4, 13.5],
    pits: againstWall ? [undefined, 13.48] : [13.22, 13.62]
  });
  const seamAC = seamOf({
    at: (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, across, along),
    long: 0.42,
    sides: [bc, ac],
    every: 0.26,
    seam: [9.44, 9.23],
    pits: [9.56, 9.04]
  });
  const seamNear = seamOf({
    at: alongWay(11.29, -1),
    long: 0.46,
    sides: [bb, bc],
    every: 0.28,
    seam: [1.83, 1.72],
    pits: [2, 1.54]
  });
  const seamFar = seamOf({
    at: alongWay(11.29, 1),
    long: 0.46,
    sides: [bb, bc],
    every: 0.28,
    seam: [1.83, 1.72],
    pits: [2, 1.54]
  });
  const seamCC = seamOf({
    at: (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, across, along),
    long: 0.29,
    sides: [bc, cc],
    every: 0.26,
    seam: [13.72, 13.54],
    pits: [13.84, 13.25]
  });
  const seamOuter = seamOf({
    at: alongWay(15.05, -1),
    long: 0.4,
    sides: [cb, cc],
    every: 0.27,
    seam: [1.64, 1.76],
    pits: [1.38, 1.97]
  });
  for (const [point, seam, point2, point3] of [
    [points[0], seamAB, points[1], x2.h],
    [points2[1], seamNear, points2[0], x2.bt],
    [points3[1], seamFar, points3[0], x2.h2],
    [points4[0], seamBC, points4[1], x2.p8b],
    [points5[1], seamAC, points5[0], x2.te],
    [points6[1], seamOuter, points6[0], x2.ft],
    [points7[0], seamCC, points7[1], x2.p5b]
  ] satisfies Literal) {
    addLampHood(plain, lamp, point, lastOf(seam), point2, point3, high, 0.6, undefined, [shade, slope]);
  }
  const skin = (eye: VaultEye, points: Vec3[], spot: Vec2) => vaultSkin(plain, eye, points, DOWN, grid, spot);
  skin(
    innerEye,
    [
      x2.e0,
      x2.e1,
      ...(againstWall ? [x2.p1t, x2.r, x2.p2t] : [x2.p1a, x2.p1t, x2.p1b, x2.p2t, x2.r]),
      x2.h,
      points[0],
      ...reversed(seamAB.near)
    ],
    [2, 2]
  );
  skin(
    bb,
    [
      ...seamAB.away,
      points[1],
      x2.h,
      x2.p3t,
      x2.bt,
      points2[1],
      ...reversed(seamNear.near),
      ...seamFar.near.slice(1),
      points3[1],
      x2.h2,
      x2.p4t,
      x2.p8b,
      points4[0],
      ...reversed(seamBC.near)
    ],
    [2, 2]
  );
  skin(
    bc,
    [
      ...seamAC.near,
      points5[1],
      x2.te,
      x2.p9t,
      x2.bt,
      points2[0],
      ...reversed(seamNear.away),
      ...seamFar.away.slice(1),
      points3[0],
      x2.h2,
      x2.p5t,
      x2.p5b,
      points7[0],
      ...reversed(seamCC.near)
    ],
    [2, 2]
  );
  const points8: Vec3[] = [x2.e3, x2.q1t, x2.q2, x2.te, points5[0], ...reversed(seamAC.away)];
  if (againstWall) {
    const point: Vec3 = [x, 29.55, 0];
    points8.forEach((point2, index) => {
      index && addFacets(plain, DOWN, [point, points8[index - 1], point2]);
    });
  } else {
    skin(ac, [x2.e4, ...points8], [2, 2]);
  }
  skin(cb, [...seamBC.away, points4[1], x2.p8b, x2.p8t, x2.ft, points6[1], ...reversed(seamOuter.near)], [2, 0]);
  skin(cc, [...seamOuter.away, points6[0], x2.ft, x2.p7t, x2.p5b, points7[1], ...reversed(seamCC.away)], [0, 2]);
  const point: Vec3 = againstWall ? [9.45, 28.35, 1.3] : [8.2, 28.5, 1.4];
  const point2: Vec3 = [13.6, 28.3, 1.45];
  const rows: Vec3[][] = [
    ...(againstWall
      ? [
          [x2.p1t, x2.e1, x2.p1a],
          [x2.p1t, x2.r, x2.p1a],
          [x2.r, x2.p1b, x2.p1a],
          [x2.r, x2.p2t, x2.x2],
          [x2.p2t, x2.h, x2.x2]
        ]
      : [
          [x2.p1t, x2.p1b, x2.p1c],
          [x2.p1a, x2.p1t, x2.p1c],
          [x2.p1b, x2.p1c, x2.x1],
          [x2.p1b, x2.x1, x2.p2t],
          [x2.p2t, x2.x1, x2.x2],
          [x2.r, x2.x2, x2.h],
          [x2.p2t, x2.x2, x2.r]
        ])
  ];
  rows.push(
    [x2.h, x2.p3t, x2.x3],
    [x2.p3t, x2.bt, x2.x3],
    [x2.h2, x2.p4t, x2.x4],
    [x2.p4t, x2.p8b, x2.x4],
    [x2.p8b, x2.p8t, x2.x8],
    [x2.p8t, x2.ft, x2.x8],
    [x2.ft, x2.p7t, x2.x7],
    [x2.p7t, x2.p5b, x2.x7],
    [x2.p5b, x2.p5t, x2.x5],
    [x2.p5t, x2.h2, x2.x5],
    [x2.te, x2.p9t, x2.x9],
    [x2.p9t, x2.bt, x2.x9],
    [x2.e3, x2.q1t, x2.xq],
    [x2.q1t, x2.q2, x2.xq]
  );
  const plainRows = againstWall ? [0, 2, 3] : [0, 2, 3, 5];
  const plainCount = againstWall ? 5 : 7;
  rows.forEach((points, index) => {
    addFacets(
      (index < plainCount ? plainRows.includes(index) : (index - plainCount) % 2 === 0) ? plain : slope,
      DOWN,
      points
    );
  });
  const fans: [Vec3, Vec3[]][] = [
    [
      point,
      [
        ...(againstWall ? [x2.p1c, x2.p1b, x2.r] : [x2.p1a, x2.p1c, x2.x1]),
        x2.x2,
        x2.h,
        x2.x3,
        x2.bt,
        x2.x9,
        x2.te,
        x2.q2,
        x2.xq,
        x2.e3,
        againstWall ? x2.p1c : x2.p1a
      ]
    ],
    [point2, [x2.h2, x2.x4, x2.p8b, x2.x8, x2.ft, x2.x7, x2.p5b, x2.x5, x2.h2]]
  ];
  for (const [point, points] of fans) {
    points.forEach((point2, index) => {
      index && addFacets(plain, DOWN, [point, points[index - 1], point2]);
    });
  }
  if (!againstWall) {
    clerestoryEdge.splice(0, 9, x2.e0, x2.e1, x2.p1a, x2.e3, x2.e4);
  }
  return { plain, lamp, shade, slope, all: createMesh().join(plain).join(shade).join(slope) };
};

export const SEAM_GAP = 0.45;

const GLORY_GAP = 1.65;

export const buildAisleVaults = (model: Model) => {
  const { high } = model;
  const turnX = AISLE_EYES.cb.at[0];
  const matrix = placed(turnX * 2, 0, 0, 0, [-1, 1, 1]);
  const inner = buildAisleVault(high, false);
  const outer = buildAisleVault(high, true);
  const places = VAULT_BAYS.nave
    .flatMap(([z, facing]) => baysAt(z, facing, false))
    .map((matrix2) => matrix2.clone().multiply(matrix));
  const mesh = clipMesh(inner.all, (point) => SEAM_GAP + 0.04 - point[2]);
  const mesh2 = clipMesh(mesh, (point) => turnX - SEAM_GAP - 0.04 - point[0]);
  const mesh3 = clipMesh(inner.all, (point) => GLORY_GAP - point[2]);
  const mesh4 = clipMesh(outer.all, (point) => point[0] - turnX + 0.4);
  model.many(MATERIALS.concrete, inner.plain, VAULT_PLACES);
  model.many(MATERIALS.dark, inner.lamp, VAULT_PLACES);
  model.many(MATERIALS.concrete, outer.plain, places);
  model.many(MATERIALS.dark, outer.lamp, places);
  model.many(MATERIALS.altar, inner.shade, VAULT_PLACES);
  model.many(MATERIALS.altar, outer.shade, places);
  model.many(MATERIALS.knot, inner.slope, VAULT_PLACES);
  model.many(MATERIALS.knot, outer.slope, places);
  const clipped = [
    { f: mesh, at: baysAt(15, -1, false) },
    { f: mesh2, at: [1, -1].flatMap((side) => baysAt(15 * side, -side, true)) },
    {
      f: clipMesh(
        clipMesh(mesh3, (point) => point[0] - 10.8),
        (point) => turnX - point[0]
      ),
      at: baysAt(52.5, 1, false)
    },
    {
      f: clipMesh(
        clipMesh(outer.all, (point) => point[0] - 14),
        (point) => GLORY_GAP - point[2]
      ),
      at: baysAt(52.5, 1, false).map((matrix2) => matrix2.clone().multiply(matrix))
    },
    ...(
      [
        {
          f: mesh4,
          at: [1, -1].flatMap((side) => [...baysAt(15 * side, side, true), ...baysAt(22.5 * side, -side, true)])
        },
        {
          f: clipMesh(
            clipMesh(outer.all, (point) => point[0] - turnX + 0.4),
            (point) => GLORY_GAP - point[2]
          ),
          at: [1, -1].flatMap((side) => baysAt(15 * side, -side, true))
        }
      ] satisfies Literal
    ).map(({ f, at }) => ({
      f,
      at: at.filter((matrix) => matrix.elements[2] < 0).map((matrix2) => matrix2.clone().multiply(matrix))
    })),
    { f: mesh, at: [1, -1].flatMap((side) => baysAt(30 * side, side, true)) }
  ] satisfies Literal;
  for (const { f, at } of clipped) {
    model.many(MATERIALS.concrete, f, at);
  }
  const corner = createMesh();
  const gather = (mesh: Mesh, places: Matrix4[]) =>
    places.reduce((mesh2, matrix) => mesh2.join(mesh, matrix), createMesh());
  const mesh5 = gather(outer.all, [places[0]]);
  const mesh6 = gather(
    inner.all,
    VAULT_PLACES.filter((matrix) => abs(matrix.elements[12]) > 1 && matrix.elements[12] > 0)
  );
  const mesh7 = gather(mesh, [baysAt(15, -1, false)[0]]);
  const mesh8 = gather(mesh2, baysAt(15, -1, true));
  bridgeGap(corner, mesh5, mesh6, [turnX, 15.02], [22.5, 15.02], [0, 0.04], high ? 40 : 12);
  bridgeGap(corner, mesh7, mesh6, [15.02, 15 - SEAM_GAP], [15.02, 15], [-0.04, 0], 6);
  bridgeGap(corner, mesh7, mesh8, [15 - SEAM_GAP, 15 - SEAM_GAP], [15, 15 - SEAM_GAP], [0, 0.04], 6);
  model.many(MATERIALS.concrete, corner, [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])]);
  for (const [name, eye] of Object.entries(AISLE_EYES)) {
    const shaft = { wall: createMesh(), dark: createMesh() };
    addEyeShaft(shaft, { ...eye, at: [0, 0] }, high);
    const onMiddle = eye.at[1] > 0;
    const x = name === 'wall' ? turnX * 2 - eye.at[0] : eye.at[0];
    const isMiddle = name[0] === 'b';
    const { nave, arms } = EYE_ROWS[onMiddle ? 'm' : 'c'];
    const places = nave.flatMap((z) =>
      [1, -1].flatMap((side) =>
        ([x, ...(isMiddle ? [turnX * 2 - x] : [])] satisfies Literal).map((x3) => placed(x3 * side, 0, z))
      )
    );
    if (name !== 'wall') {
      places.push(
        ...arms.flatMap((x2) =>
          [1, -1]
            .filter((side) => !(side > 0 && name[0] === 'c' && abs(x2) < 22))
            .map((side) => placed(x2, 0, x * side, PI / 2))
        )
      );
    }
    model.many(MATERIALS.concrete, shaft.wall, places);
    model.many(MATERIALS.dark, shaft.dark, places);
    if (eye.rays) {
      addStars(
        model,
        { points: eye.rays, r: eye.r * 0.88, glass: 0.58, look: name === 'bb' ? EMBLEMS.cross : EMBLEMS.flower },
        places
          .filter(({ elements }) => onMiddle || min(abs(abs(elements[12]) - 15), abs(abs(elements[14]) - 15)) > 0.1)
          .map((matrix) => placed(matrix.elements[12], eye.top - 0.02, matrix.elements[14]))
      );
    }
  }
};
