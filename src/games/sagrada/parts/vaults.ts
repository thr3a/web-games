// 身廊と翼廊の天井。

import { MATERIALS } from '../materials';
import { DOWN } from '../math';
import { createMesh, type Mesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import type { Seam, VaultEye } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import {
  addEyeShaft,
  addFacets,
  addLampHood,
  foldedSeam,
  HALF_BAY,
  HIGH_EYES,
  lastOf,
  NAVE_POINTS,
  onVault,
  PI,
  reversed,
  vaultSkin
} from './vaultSkin';
import { addStars, EMBLEMS, fanFrom } from './vaultStars';

const naveSeam = (plain: Mesh, high: boolean): Seam =>
  foldedSeam(
    plain,
    {
      at: (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, along, across),
      long: 0.77,
      sides: [HIGH_EYES.m, HIGH_EYES.c],
      over: [2.2, 1.74, 1.96, 1.43],
      hang: [0.32, 0.08]
    },
    high
  );

export const buildNaveVault = (high: boolean) => {
  const brick = createMesh();
  const plain = createMesh();
  const glow = createMesh();
  const warm = createMesh();
  const rest = createMesh();
  const grid = high ? { step: 0.4, rings: 7 } : { step: 1.1, rings: 3 };
  const seamMC = naveSeam(plain, high);
  const seamMS = foldedSeam(
    plain,
    {
      at: (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, across, HALF_BAY - along),
      long: HALF_BAY - 3,
      sides: [HIGH_EYES.m, HIGH_EYES.s],
      over: [1.78, 2.33, 2.13, 2.62]
    },
    high
  );
  const seamST = foldedSeam(
    plain,
    {
      at: (along: number, across: number, eye: VaultEye): Vec3 => onVault(eye, across, HALF_BAY - along),
      long: HALF_BAY - 3.11,
      sides: [HIGH_EYES.s, HIGH_EYES.t],
      over: [4.71, 5.07, 4.88, 5.3]
    },
    high
  );
  addLampHood(plain, glow, NAVE_POINTS.a1, lastOf(seamMC), NAVE_POINTS.a2, NAVE_POINTS.a3, high, 0.95, [warm, rest]);
  addLampHood(plain, glow, NAVE_POINTS.b4, lastOf(seamMS), NAVE_POINTS.b2, NAVE_POINTS.a3, high, 0.95, [warm, rest]);
  addLampHood(plain, glow, NAVE_POINTS.d2, lastOf(seamST), NAVE_POINTS.d3, NAVE_POINTS.d1, high, 0.75, [warm, rest]);
  vaultSkin(
    brick,
    HIGH_EYES.c,
    [
      ...seamMC.away,
      NAVE_POINTS.a1,
      NAVE_POINTS.a3,
      NAVE_POINTS.e1,
      NAVE_POINTS.e2,
      NAVE_POINTS.n1,
      NAVE_POINTS.n2,
      NAVE_POINTS.n3,
      NAVE_POINTS.n4,
      NAVE_POINTS.n5
    ],
    DOWN,
    grid,
    [0, 2]
  );
  vaultSkin(
    brick,
    HIGH_EYES.m,
    [...seamMC.near, NAVE_POINTS.a2, NAVE_POINTS.a3, NAVE_POINTS.b4, ...reversed(seamMS.near)],
    DOWN,
    grid,
    [0, 2]
  );
  vaultSkin(
    brick,
    HIGH_EYES.s,
    [
      ...seamMS.away,
      NAVE_POINTS.b2,
      NAVE_POINTS.a3,
      NAVE_POINTS.f,
      NAVE_POINTS.g,
      NAVE_POINTS.d1,
      NAVE_POINTS.d2,
      ...reversed(seamST.near)
    ],
    DOWN,
    grid,
    [2, 2]
  );
  vaultSkin(
    brick,
    HIGH_EYES.t,
    [
      ...seamST.away,
      NAVE_POINTS.d3,
      NAVE_POINTS.d1,
      NAVE_POINTS.i,
      NAVE_POINTS.q,
      NAVE_POINTS.k,
      NAVE_POINTS.t1,
      NAVE_POINTS.k2,
      NAVE_POINTS.t2,
      NAVE_POINTS.be,
      NAVE_POINTS.cc,
      NAVE_POINTS.ca,
      NAVE_POINTS.o
    ],
    DOWN,
    grid,
    [2, 2]
  );
  const point: Vec3 = [5, 42, 0.95];
  addFacets(
    plain,
    DOWN,
    [NAVE_POINTS.a3, NAVE_POINTS.e1, NAVE_POINTS.e2],
    [NAVE_POINTS.a3, NAVE_POINTS.e2, NAVE_POINTS.f],
    [NAVE_POINTS.f, NAVE_POINTS.e2, NAVE_POINTS.d1],
    [NAVE_POINTS.f, NAVE_POINTS.d1, NAVE_POINTS.g],
    [NAVE_POINTS.e2, NAVE_POINTS.n1, NAVE_POINTS.n2],
    [NAVE_POINTS.n2, NAVE_POINTS.n3, NAVE_POINTS.n4],
    [NAVE_POINTS.d1, NAVE_POINTS.i, NAVE_POINTS.j],
    [NAVE_POINTS.j, NAVE_POINTS.i, NAVE_POINTS.q],
    [NAVE_POINTS.d1, NAVE_POINTS.j, point],
    [NAVE_POINTS.j, NAVE_POINTS.q, point],
    [NAVE_POINTS.q, NAVE_POINTS.k, NAVE_POINTS.t1],
    [NAVE_POINTS.t1, NAVE_POINTS.k2, NAVE_POINTS.t2],
    [point, NAVE_POINTS.e2, NAVE_POINTS.d1],
    [point, NAVE_POINTS.n2, NAVE_POINTS.e2],
    [point, NAVE_POINTS.n4, NAVE_POINTS.n2],
    [point, NAVE_POINTS.n5, NAVE_POINTS.n4],
    [point, NAVE_POINTS.t1, NAVE_POINTS.n5],
    [point, NAVE_POINTS.q, NAVE_POINTS.t1]
  );
  return { brick, plain, glow, warm, rest };
};

export const OPEN_EDGE = { near: [2.9, 42.1, 1.75], side: [5.78, 41.8, 1.78] } satisfies Literal;

const buildOpenVault = (high: boolean, closed: boolean) => {
  const brick = createMesh();
  const plain = createMesh();
  const warm = createMesh();
  const rest = createMesh();
  const grid = high ? { step: 0.4, rings: 7 } : { step: 1.1, rings: 3 };
  const point: Vec3 = [5, 42, 0.95];
  const { near, side } = OPEN_EDGE;
  const point2 = onVault(HIGH_EYES.c, 0, 2);
  const point3 = onVault(HIGH_EYES.c, 0.77, 2);
  const seam = closed && naveSeam(plain, high);
  if (seam) {
    addLampHood(plain, createMesh(), NAVE_POINTS.a1, lastOf(seam), NAVE_POINTS.a2, NAVE_POINTS.a3, high, 0.95, [
      warm,
      rest
    ]);
  } else {
    addFacets(plain, DOWN, [point3, NAVE_POINTS.a1, NAVE_POINTS.a3], [point3, NAVE_POINTS.a3, near]);
  }
  vaultSkin(
    brick,
    HIGH_EYES.c,
    [
      ...(seam ? seam.away : [point2, point3]),
      NAVE_POINTS.a1,
      NAVE_POINTS.a3,
      NAVE_POINTS.e1,
      NAVE_POINTS.e2,
      NAVE_POINTS.n1,
      NAVE_POINTS.n2,
      NAVE_POINTS.n3,
      NAVE_POINTS.n4,
      NAVE_POINTS.n5
    ],
    DOWN,
    grid,
    [0, 2]
  );
  addFacets(
    plain,
    DOWN,
    [NAVE_POINTS.a3, NAVE_POINTS.e1, NAVE_POINTS.e2],
    [near, NAVE_POINTS.a3, side],
    [NAVE_POINTS.a3, NAVE_POINTS.e2, point],
    [NAVE_POINTS.a3, point, side],
    [NAVE_POINTS.e2, NAVE_POINTS.n1, NAVE_POINTS.n2],
    [NAVE_POINTS.n2, NAVE_POINTS.n3, NAVE_POINTS.n4],
    [point, NAVE_POINTS.e2, NAVE_POINTS.n2],
    [point, NAVE_POINTS.n2, NAVE_POINTS.n4],
    [point, NAVE_POINTS.n4, NAVE_POINTS.n5],
    [point, NAVE_POINTS.n5, NAVE_POINTS.t1],
    [side, point, NAVE_POINTS.t1]
  );
  return { brick, plain, warm, rest };
};

export const baysAt = (distance: number, z: number, sideways: boolean) =>
  [1, -1].map((side) =>
    sideways ? placed(distance, 0, 0, PI / 2, [side, 1, z]) : placed(0, 0, distance, 0, [side, 1, z])
  );

export const VAULT_BAYS = {
  nave: [
    [15, 1],
    ...[22.5, 30, 37.5, 45].flatMap((z): Vec2[] => [
      [z, -1],
      [z, 1]
    ]),
    [52.5, -1]
  ],
  arms: [1, -1].flatMap((distance): Vec2[] => [
    [15 * distance, distance],
    [22.5 * distance, -distance],
    [22.5 * distance, distance],
    [30 * distance, -distance]
  ])
} satisfies Literal;

export const VAULT_PLACES = [
  ...VAULT_BAYS.nave.flatMap(([distance, facing]) => baysAt(distance, facing, false)),
  ...VAULT_BAYS.arms.flatMap(([distance, facing]) => baysAt(distance, facing, true))
] satisfies Literal;

export const EYE_ROWS = {
  c: { nave: [15, 22.5, 30, 37.5, 45, 52.5], arms: [-30, -22.5, -15, 15, 22.5, 30] },
  m: { nave: [18.75, 26.25, 33.75, 41.25, 48.75], arms: [-26.25, -18.75, 18.75, 26.25] }
} satisfies Literal;

const GLORY_BAY = { from: 45, lid: 1.08, nativity: 29 };

const STAR_SIZES = { c: [0.5, 0.61], m: [0.55, 0.68], s: [0.5, 0.64], t: [0.3, 0.65] } satisfies Literal;

const buildVaultStars = (model: Model) => {
  const addEyeStars = (look: Vec2, which: 'c' | 'm' | 's' | 't', outline: Vec2[], i = 0) => {
    const eye = HIGH_EYES[which];
    const [drop, glass] = STAR_SIZES[which];
    addStars(
      model,
      { points: eye.rays, r: eye.r * 0.88, glass, look, turn: i },
      outline.map(([x, z]) => placed(x, eye.top - drop, z))
    );
  };
  const sideX = HIGH_EYES.s.at[0];
  const outerX = HIGH_EYES.t.at[0];
  const naveRows = EYE_ROWS.m.nave.filter((z) => z < GLORY_BAY.from);
  const spot = EYE_ROWS.m.arms.filter((arm) => arm > 0);
  const armSpots = (away: number, side: number): Vec2[] =>
    spot.flatMap((along): Vec2[] => [
      [along, away * side],
      [-along, away * side]
    ]);
  addEyeStars(EMBLEMS.dotted, 'c', [
    [0, 15],
    [0, 30],
    [15, 0],
    [-15, 0],
    [-30, 0]
  ]);
  addEyeStars(
    EMBLEMS.loops,
    'c',
    [
      [0, 22.5],
      [0, 37.5]
    ],
    PI / 2
  );
  addEyeStars(EMBLEMS.loops, 'c', [
    [22.5, 0],
    [-22.5, 0]
  ]);
  addEyeStars(
    EMBLEMS.monogram,
    'm',
    naveRows.map((z): Vec2 => [0, z])
  );
  for (const side of [1, -1]) {
    const turn = (-PI / 2) * side;
    addEyeStars(
      EMBLEMS.monogram,
      'm',
      spot.map((along): Vec2 => [along * side, 0]),
      turn
    );
    addEyeStars(
      EMBLEMS.nail,
      's',
      naveRows.map((z): Vec2 => [sideX * side, z]),
      turn
    );
    addEyeStars(EMBLEMS.nail, 's', armSpots(sideX, side), side > 0 ? 0 : PI);
  }
  addEyeStars(
    EMBLEMS.cross,
    't',
    [1, -1].flatMap((side): Vec2[] => [...naveRows.map((z): Vec2 => [outerX * side, z]), ...armSpots(outerX, side)]),
    0.2
  );
};

export const buildVaults = (model: Model) => {
  const { high } = model;
  const whole = buildNaveVault(high);
  const open = buildOpenVault(high, false);
  const openClosed = buildOpenVault(high, true);
  const places = [
    ...baysAt(15, -1, false),
    ...[1, -1].flatMap((side) => [...baysAt(15 * side, -side, true), ...baysAt(30 * side, side, true)])
  ] satisfies Literal;
  model.many(MATERIALS.star, whole.brick, VAULT_PLACES);
  model.many(MATERIALS.concrete, whole.plain, VAULT_PLACES);
  const places2 = [...baysAt(GLORY_BAY.from, 1, false), ...baysAt(52.5, -1, false)] satisfies Literal;
  const places3 = VAULT_PLACES.filter((matrix) => !places2.some((matrix2) => matrix2.equals(matrix)));
  model.many(MATERIALS.bulb, whole.glow, places3);
  model.many(MATERIALS.emblem, whole.warm, places3);
  model.many(MATERIALS.concrete, whole.rest, places3);
  model.many(MATERIALS.altar, whole.warm, places2);
  model.many(MATERIALS.knot, whole.rest, places2);
  model.many(MATERIALS.star, open.brick, places);
  model.many(MATERIALS.concrete, open.plain, places);
  model.many(MATERIALS.star, openClosed.brick, baysAt(52.5, 1, false));
  model.many(MATERIALS.concrete, openClosed.plain, baysAt(52.5, 1, false));
  model.many(MATERIALS.altar, openClosed.warm, baysAt(52.5, 1, false));
  model.many(MATERIALS.knot, openClosed.rest, baysAt(52.5, 1, false));
  for (const [name, eye] of Object.entries(HIGH_EYES)) {
    const mirrors = eye.at[0] ? [1, -1] : [1];
    const { nave, arms } = EYE_ROWS[name === 'c' ? 'c' : 'm'];
    const glowing = name === 'c' || name === 'm';
    for (const nearPart of [true, false]) {
      const shaft = { wall: createMesh(), dark: createMesh(), lit: nearPart && glowing ? createMesh() : undefined };
      addEyeShaft(shaft, { ...eye, at: [0, 0] }, high);
      const places = [
        ...nave
          .filter((z4) => z4 < GLORY_BAY.from === nearPart)
          .flatMap((z) => mirrors.map((mirror) => placed(eye.at[0] * mirror, 0, z))),
        ...arms
          .filter((arm) => arm < GLORY_BAY.nativity === nearPart)
          .flatMap((x) => mirrors.map((mirror) => placed(x, 0, eye.at[0] * mirror, PI / 2)))
      ] satisfies Literal;
      model.many(nearPart || name !== 'c' ? MATERIALS.star : MATERIALS.dark, shaft.wall, places);
      model.many(MATERIALS.dark, shaft.dark, places);
      if (shaft.lit) {
        model.many(MATERIALS.emblem, shaft.lit, places);
      }
    }
  }
  buildVaultStars(model);
  const darkMesh = createMesh();
  const basaltMesh = createMesh();
  const sides = high ? 28 : 14;
  const addLid = (mesh: Mesh, y: number, radius: number, y2: number) =>
    fanFrom(
      mesh,
      [0, y2, y],
      ring(0, y, radius, radius, sides).map(([x, z]): Vec3 => [x, y2, z]),
      () => [0.6, 0.6]
    );
  addLid(darkMesh, GLORY_BAY.from, GLORY_BAY.lid, 44.42);
  addLid(darkMesh, GLORY_BAY.from + HALF_BAY, GLORY_BAY.lid, 44.55);
  addLid(basaltMesh, GLORY_BAY.from + HALF_BAY, GLORY_BAY.lid - 0.07, 44.54);
  model.add(MATERIALS.dark, darkMesh);
  model.add(MATERIALS.basalt, basaltMesh);
};
