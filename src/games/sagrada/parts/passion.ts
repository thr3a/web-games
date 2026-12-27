// 受難のファサード側の壁。
import { Matrix4 } from 'three';
import { MATERIALS } from '../materials';
import { lerp, TAU } from '../math';
import { archOutline, createMesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import {
  archedOpening,
  between,
  bowed,
  facet,
  facingWest,
  floorVent,
  glazeOpenings,
  mirrored,
  mirroredPair,
  moldingAlong,
  offsetOutline,
  pairs,
  railing,
  rectangle,
  ribbedHood,
  splay,
  splineThrough,
  stainedPanel,
  towards
} from '../outline';
import { heightColors, paintedSheet } from '../paintedSheet';
import type { Meshes } from '../shapes';
import { placeMary } from '../statues/places';
import type { Literal, Vec2, Vec3 } from '../types';
import { buildEndWindows } from './endWindows';
import { buildPassionDoors } from './passionDoors';
import { buildDoorCanopy, buildSideDoor, buildTicketDoor, DOOR_CANOPY, ticketDoorOpenings } from './sideDoors';

const { PI, cos, sin, min, max } = Math;

const PASSION = {
  mid: 0.07,
  jamb: [29.65, 3.65],
  heart: [30.2, 7.6],
  wall: pairs([29.65, 3.65, 29.75, 4.1, 30.4, 5.5, 30.3, 6.1]),
  front: 28.97,
  z: [6.95, 7.95],
  round: [
    pairs([30.3, 6.1, 29.65, 6.25, 29.2, 6.6, 28.97, 6.95]),
    pairs([28.97, 7.95, 29.1, 8.35, 29.6, 8.85, 30.5, 9.4])
  ],
  niches: [
    [0, 5.02, 0.5],
    [7.12, 9.58, 0.33],
    [14.5, 16.8, 0.33]
  ],
  slit: { z: [7.2, 7.75], high: [0, 2, 1.95] },
  bay: 30.5,
  gallery: { x: 29.55, y: 20.15, wall: 32.2 },
  balcony: 8.55,
  glass: 32.45,
  frame: 31.85,
  bays: [-3.93, -1.96, 0, 1.96, 3.93],
  folds: [
    [20.35, pairs([23.95, 14.4, 23.84, 12.39, 22.54, 12.05, 21.46, 12.45, 21.35, 14.4])],
    [19.9, pairs([24.05, 14.4, 23.95, 12.78, 22.7, 12.2, 21.6, 12.6, 21.4, 14.4])],
    [19.45, pairs([24.2, 14.4, 24.15, 12.95, 23.04, 12.2, 21.8, 12.6, 21.5, 14.4])],
    [19.05, pairs([24, 14.4, 23.87, 13, 23, 12.83, 22, 12.9, 21.6, 14.4])],
    [18.8, pairs([24.05, 14.4, 24, 13.75, 23.1, 13.6, 22, 13.6, 21.7, 14.4])]
  ]
} satisfies Literal;

const PASSION_CURVES = {
  tower: pairs([30.35, 5.15, 29.75, 5.2, 29.3, 6.05, 28.4, 7.1, 28.35, 8.4, 28.9, 9.7, 30.5, 10.9]),
  lobes: pairs([
    29.45, 5.05, 28.2, 5.8, 27.5, 6.75, 27.45, 7.9, 28.2, 8.9, 29.4, 9.75, 29.65, 10.93, 29.3, 12.1, 28.6, 13.4, 28.2,
    15
  ]),
  low: pairs([
    29.5, 5.35, 28.65, 5.95, 28.05, 6.8, 28, 7.85, 28.65, 8.8, 29.7, 9.6, 29.95, 10.9, 29.6, 12.1, 29, 13.3, 28.7, 15
  ]),
  strip: pairs([28.7, 13.25, 27.6, 13.5, 26.3, 13.6, 25, 13.5, 23.7, 13.5, 22.38, 13.6, 21.3, 13.6, 21.3, 14.6]),
  balcony: pairs([29, 0, 29.15, 1.35, 29.3, 2.65, 29.5, 4.27])
};

export const buildPassion = (model: Model) => {
  const meshes: Meshes = {};
  const matrix = new Matrix4().makeScale(-1, 1, 1);
  const places = mirroredPair(PASSION.mid).map((matrix2) => matrix.clone().multiply(matrix2));
  for (const key of [
    'wall',
    'cut',
    'half',
    'carved',
    'picture',
    'timber',
    'iron',
    'dark',
    'steel',
    'clear',
    'door',
    'day',
    'out',
    'halo'
  ]) {
    meshes[key] = createMesh();
  }
  buildPassionBalcony(meshes, model.high);
  buildPassionDoors(meshes, model.high);
  buildPassionVault(meshes, model.high);
  buildMaryStand(meshes, model.high);
  buildPassionGallery(meshes, model.high);
  buildPassionWindow(meshes, model.high);
  buildPassionTower(meshes, model.high);
  buildPassionBay(meshes, model.high);
  buildPassionStair(model, matrix, model.high);
  model.add(MATERIALS.ashlar, meshes.wall, places[0]);
  model.add(MATERIALS.dressed, meshes.cut, places[0]);
  model.add(MATERIALS.passion, meshes.picture, places[0]);
  model.add(MATERIALS.timber, meshes.timber, places[0]);
  model.add(MATERIALS.sheer, meshes.door, places[0]);
  model.add(MATERIALS.etched, meshes.day, places[0]);
  model.add(MATERIALS.outside, meshes.out, places[0]);
  model.add(MATERIALS.iron, meshes.halo, places[0]);
  for (const matrix of places) {
    model.add(MATERIALS.ashlar, meshes.half, matrix);
    model.add(MATERIALS.dressed, meshes.carved, matrix);
    model.add(MATERIALS.iron, meshes.iron, matrix);
    model.add(MATERIALS.dark, meshes.dark, matrix);
    model.add(MATERIALS.steel, meshes.steel, matrix);
    model.add(MATERIALS.sheer, meshes.clear, matrix);
  }
  buildEndWindows(model, -1);
};

const bothHalves = (outline: Vec2[]): Vec2[] => [
  ...outline
    .slice(1)
    .reverse()
    .map(([x, z]): Vec2 => [x, -z]),
  ...outline
];

const buildPassionBalcony = ({ cut, iron }: Meshes, high: boolean) => {
  const outline = bothHalves(PASSION_CURVES.balcony);
  const balcony = PASSION.balcony;
  ribbedHood(
    cut,
    outline,
    1,
    pairs([
      0.06,
      balcony,
      0,
      balcony - 0.08,
      0.03,
      balcony - 0.55,
      0.16,
      balcony - 0.92,
      0.4,
      balcony - 1.18,
      0.85,
      balcony - 1.4,
      1.35,
      balcony - 1.56,
      1.62,
      balcony - 1.74
    ])
  );
  cut.level([...offsetOutline(outline, 0.06), [37, 4.25], [37, -4.25]], balcony, 1);
  for (const side of [1, -1]) {
    const z = 4.27 * side;
    facet(
      cut,
      [0, 0, side],
      [29.5, balcony, z, 30.4, balcony, z, 30.4, balcony - 1.1, z, 29.9, balcony - 1.18, z, 29.5, balcony - 0.6, z]
    );
  }
  railing(iron, offsetOutline(PASSION_CURVES.balcony, 0.1), balcony, 1.14, {
    bars: 3,
    gap: 1.37,
    first: 0,
    thick: 0.03,
    sides: high ? 5 : 3
  });
  floorVent(iron, 29.98, 5.05, high);
};

const PASSION_VAULT = {
  hood: pairs([3.65, 17.5, 2.55, 18.05, 1.28, 18.9, 0, 19.62]),
  arch: pairs([3.68, 17.7, 2.7, 18.2, 1.7, 18.48, 0.85, 18.6, 0, 18.63]),
  back: [
    [29.9, 17.7, 3.65],
    [31.5, 17.4, 3.42],
    [33, 17.1, 3.2],
    [34.3, 16.6, 2.95],
    [35.4, 16.15, 2.5],
    [36.25, 15.85, 1.85],
    [36.8, 15.68, 1.05],
    [37, 15.6, 0]
  ]
} satisfies Literal;

const buildPassionVault = ({ half, cut, carved, dark, day }: Meshes, high: boolean) => {
  const { hood, back } = PASSION_VAULT;
  const hoodX = (y2: number) => lerp(PASSION.jamb[0], 28.85, max(0, (y2 - 17.5) / 2.12));
  const outline = splineThrough(PASSION_VAULT.arch, high ? 14 : 5);
  const last = outline.length - 1;
  const points = outline.map((_, index): Vec3 => {
    const at = (index / last) * (hood.length - 1);
    const index2 = Math.min(hood.length - 2, Math.floor(at));
    const z = lerp(hood[index2][0], hood[index2 + 1][0], at - index2);
    const y = lerp(hood[index2][1], hood[index2 + 1][1], at - index2);
    return [hoodX(y), y, z];
  });
  for (let i = 0; i < last; i++) {
    const point = points[i];
    const point2 = points[i + 1];
    const spot = outline[i];
    const spot2 = outline[i + 1];
    carved.flat([point, point2, [30, spot2[1], spot2[0]], [30, spot[1], spot[0]]], [-1, -1, 0]);
    if (point[1] < 19.8) {
      half.flat([point, point2, [29.62, max(19.8, point2[1]), point2[2]], [29.62, 19.8, point[2]]], [-1, 0, 0]);
    }
  }
  half.upright(PASSION.wall, 8.6, 20.1);
  facet(dark, [0, 0, -1], [30.7, 8, 3.95, 37.5, 8, 3.95, 37.5, 21, 3.95, 30.7, 21, 3.95]);
  facet(dark, [-1, 0, 0], [37.5, 8, 0, 37.5, 8, 3.95, 37.5, 21, 3.95, 37.5, 21, 0]);
  dark.level(pairs([30.7, 0, 30.7, 3.95, 37.5, 3.95, 37.5, 0]), 20.9, -1);
  half.level(pairs([29.68, 3.4, 29.68, 4.1, 30.7, 4.1, 30.7, 3.4]), 18, -1);
  facet(half, [-1, 0, 0], [30.65, 17.4, 3.52, 30.65, 17.4, 4.1, 30.65, 18.6, 4.1, 30.65, 18.6, 3.52]);
  for (let i = 1; i < back.length; i++) {
    const point = back[i - 1];
    const point2 = back[i];
    const mesh = i < 2 ? half : carved;
    const raised = ([x, y, z]: Vec3): Vec3 => [x, y + 0.1, z];
    mesh.flat(
      [[point[0], 8.5, point[2]], raised(point), raised(point2), [point2[0], 8.5, point2[2]]],
      [point2[2] - point[2], 0, point[0] - point2[0]]
    );
  }
  half.flat(
    [
      [PASSION.jamb[0], 8.5, PASSION.jamb[1]],
      [PASSION.jamb[0], 17.6, PASSION.jamb[1]],
      back[0],
      [back[0][0], 8.5, back[0][2]]
    ],
    [0, 0, -1]
  );
  const point: Vec3 = [32.73, 19.83, 0];
  const points2: Vec3[] = [...outline.map(([z, y]): Vec3 => [30, y, z]).reverse(), ...back.slice(1)];
  const points3: Vec3[] = [
    ...points2,
    ...points2
      .slice(1, -1)
      .reverse()
      .map(([x, y, z]): Vec3 => [x, y, -z])
  ];
  const values = points3.map((point, index) => {
    const point2 = points3[(index + 1) % points3.length];
    return Math.hypot(point2[0] - point[0], point2[1] - point[1], point2[2] - point[2]);
  });
  const perimeter = values.reduce((sum, value) => sum + value, 0);
  const rimAt = (share2: number): Vec3 => {
    let left = (((share2 % 1) + 1) % 1) * perimeter;
    let index = 0;
    for (; left > values[index] && index < points3.length - 1; ) {
      left -= values[index++];
    }
    const point = points3[index];
    const point2 = points3[(index + 1) % points3.length];
    const share = left / values[index];
    return [lerp(point[0], point2[0], share), lerp(point[1], point2[1], share), lerp(point[2], point2[2], share)];
  };
  const pleats = high ? 17 : 15;
  const stepsEach = high ? 4 : 2;
  const rows = Array.from({ length: pleats * 2 }, (_, index): Vec3[] => {
    const point2 = rimAt(index / (pleats * 2));
    const share = point2[0] > 30.05 ? 1.05 : 1;
    const point3: Vec3 = [
      lerp(point[0], point2[0], share),
      lerp(point[1], point2[1], share),
      lerp(point[2], point2[2], share)
    ];
    const angle = Math.atan2(point3[2] - point[2], point3[0] - point[0]);
    const point4: Vec3 = [point[0] + cos(angle) * 0.86, point[1], sin(angle) * 0.86];
    return Array.from({ length: stepsEach + 1 }, (_, index2): Vec3 => {
      const share = index2 / stepsEach;
      const bulge = sin(share * PI) * 0.35 + (index % 2 ? sin(share * PI) * 0.22 : 0);
      return [
        lerp(point4[0], point3[0], share),
        lerp(point4[1], point3[1], share) + bulge,
        lerp(point4[2], point3[2], share)
      ];
    });
  });
  rows.forEach((points, index) => {
    const points2 = rows[(index + 1) % rows.length];
    for (let i = 0; i < stepsEach; i++) {
      cut.flat([points[i], points2[i], points2[i + 1], points[i + 1]], [0, -1, 0]);
    }
  });
  cut.sheet(
    high ? 28 : 14,
    1,
    (around, up) => [point[0] + cos(around * TAU) * 0.86, 19.83 + up * 0.45, sin(around * TAU) * 0.86],
    { uClosed: true }
  );
  dark.level(ring(point[0], 0, 0.86, 0.86, 20), 20.28, -1);
  const lens = (x: number, y: number, radius: number): [Vec2[], string] => [
    ring(x, y, radius, radius, high ? 16 : 8),
    x > 1 ? '#3c66f4' : '#24458f'
  ];
  for (const [x, y] of pairs([1.42, 16.3, 0, 16.45, -1.42, 16.3])) {
    stainedPanel(day, facingWest(35.3), [lens(x, y, 0.3)]);
    cut.tube(
      [
        [35.25, y, x],
        [36.95, y, x]
      ],
      0.34,
      high ? 16 : 8
    );
    moldingAlong(
      cut,
      ring(x, y, 0.29, 0.29, high ? 16 : 8),
      pairs([0, 0, 0, 0.05, 0.08, 0.05]),
      facingWest(35.3),
      true
    );
  }
  const outline2 = pairs([0.08, 11.3, 0.8, 11.3, 0.8, 12.2, 0.5, 12.6, 0.08, 12.6]);
  const matrix = between([36.8, 1.05], [36.25, 1.85], -0.03);
  for (const matrix2 of mirroredPair(0)) {
    stainedPanel(day, matrix2.multiply(matrix), [[outline2, '#5a80f6']]);
  }
};

const buildMaryStand = ({ cut, halo }: Meshes, high: boolean) => {
  const outline = pairs([
    1.62, 8.5, 1.65, 9.9, 1.68, 11.17, 1.84, 11.79, 2.28, 12.15, 2.75, 12.13, 3.13, 11.85, 3.37, 11.2, 3.6, 11.2, 3.62,
    12.05, 2.75, 12.42, 2.06, 12.92, 1.86, 12.55, 1.5, 12.2, 1.22, 12.18, 0.87, 12.42, 0.5, 13.02, 0.4, 13.45
  ]);
  const outline2 = pairs([1.28, 8.5, 1.1, 10.23, 0.87, 11.48, 0.5, 12.36, 0, 12.6]);
  const outline3: Vec2[] = [
    ...outline,
    ...mirrored(outline).reverse(),
    ...mirrored(outline2),
    ...outline2.slice(0, -1).reverse()
  ];
  const wallX = 30.25;
  if (high) {
    const outline = offsetOutline(outline3, -0.07, true);
    const matrix = facingWest(wallX);
    cut.board(outline3, [], 0.42, facingWest(wallX + 0.12), { back: true, smooth: true });
    cut.board(outline, [], 0, matrix);
    outline3.forEach((spot, index) => {
      const next = (index + 1) % outline3.length;
      const mesh = createMesh().flat(
        [
          [spot[0], spot[1], -0.12],
          [outline3[next][0], outline3[next][1], -0.12],
          [outline[next][0], outline[next][1], 0],
          [outline[index][0], outline[index][1], 0]
        ],
        [0, 0, 1]
      );
      cut.join(mesh, matrix);
    });
  } else {
    cut.board(outline3, [], 0.5, facingWest(wallX), { back: true });
  }
  cut.tube(
    [
      [31.6, 8.5, 0.5],
      [31.5, 11, 0.5],
      [31.1, 12.3, 0.35],
      [30.6, 13, 0.1]
    ],
    [0.16, 0.13, 0.16, 0.22],
    high ? 10 : 6
  );
  const mesh = createMesh();
  const mesh2 = createMesh();
  const matrix = placed(0, 0, -0.07);
  placeMary(mesh, mesh2, high);
  cut.join(mesh, matrix);
  halo.join(mesh2, matrix);
};

const buildPassionGallery = ({ half, carved, cut, steel, clear, dark }: Meshes, high: boolean) => {
  const { x, y, wall } = PASSION.gallery;
  const steps = high ? 6 : 3;
  const outline = pairs([0.3, y, 0.07, y - 0.06, 0, y - 0.2, 0.07, y - 0.34, 0.3, y - 0.4]);
  const outline2: Vec2[] = [
    [x, 0],
    [x, 5.05]
  ];
  ribbedHood(carved, outline2, 1, outline);
  const outline3 = bowed(PASSION_CURVES.lobes, 0.09, steps);
  const outline4 = bowed(PASSION_CURVES.low, 0.07, steps);
  ribbedHood(
    carved,
    outline3,
    steps,
    pairs([0.3, y, 0.08, y - 0.08, 0, y - 0.35, 0.06, y - 0.6, 0.3, y - 0.84, 0.9, y - 0.92]),
    PASSION.heart
  );
  ribbedHood(
    carved,
    outline4,
    steps,
    pairs([0, y - 0.84, 0, y - 0.95, 0.1, y - 1.1, 0.35, y - 1.24, 1.4, y - 1.3]),
    PASSION.heart,
    0,
    splineThrough(PASSION_CURVES.low, outline4.length - 1)
  );
  const outline5 = bowed(PASSION_CURVES.strip, 0.09, steps);
  ribbedHood(
    carved,
    outline5,
    steps,
    pairs([
      0.3,
      y,
      0.08,
      y - 0.08,
      0,
      y - 0.35,
      0.06,
      y - 0.6,
      0.3,
      y - 0.84,
      0.45,
      y - 0.95,
      0.6,
      y - 1.24,
      1.5,
      y - 1.3
    ])
  );
  carved.level(pairs([29.85, 3.6, 29.5, 5.05, 29.1, 5.6, 29.1, 6.45, 31, 6.45, 31, 3.6]), y - 0.4, -1);
  carved.level([...outline2, ...towards(outline3, PASSION.heart, 0.3), [32.5, 15], [33.4, 0]], y, 1);
  half.upright(
    [
      [29.62, 0],
      [29.62, 3.6]
    ],
    19.72,
    19.8
  );
  const outline6: Vec2[] = [
    [29.4, 0],
    [29.4, 1.26],
    [29.4, 2.52],
    [29.4, 3.78],
    [29.42, 5.05],
    ...PASSION_CURVES.lobes.slice(1, -2),
    ...PASSION_CURVES.strip.slice(0, 4)
  ];
  const outline7 = offsetOutline(bowed(outline6, -0.13, high ? 6 : 2), 0.16);
  steel.tube(
    outline7.map(([x, z]): Vec3 => [x, y + 0.88, z]),
    0.03,
    high ? 6 : 4
  );
  for (const [x, z] of offsetOutline(outline6, 0.16)) {
    steel.rod([x, y - 0.05, z], [x, y + 0.88, z], 0.022, 0.022, 4);
  }
  clear.upright(outline7, y + 0.006, y + 0.84);
  const innerX = PASSION.frame + 0.03;
  const outerX = wall + 0.7;
  const outline8 = pairs([2.4, y, 2.06, 21.95, 1.72, 22.7, 1.35, 23.25, 0.75, 23.85, 0, 24.3]);
  const outline9 = pairs([1.85, y, 1.66, 21.95, 1.4, 22.6, 1.05, 23.05, 0.55, 23.32, 0, 23.4]);
  const outline10 = pairs([
    4.92,
    y,
    4.92,
    21.6,
    4.85,
    22.8,
    4.6,
    23.9,
    4.2,
    24.6,
    3.6,
    24.66,
    2.95,
    24.62,
    2.5,
    24.4,
    2.85,
    22.7,
    3.4,
    y
  ]);
  const outline11 = pairs([
    4.1,
    y,
    4.05,
    21.9,
    3.96,
    22.7,
    3.8,
    23.4,
    3.6,
    23.8,
    3.4,
    23.92,
    3.22,
    23.8,
    3.1,
    23.4,
    3.14,
    22.5,
    3.42,
    y
  ]);
  const outline12: Vec2[] = [...outline8, ...mirrored(outline8.slice(0, -1).reverse())];
  const outline13: Vec2[] = [...outline9, ...mirrored(outline9.slice(0, -1).reverse())];
  const steps2 = high ? 5 : 2;
  cut.board(rectangle(-5, 5, y, 24.9), [outline12, outline10, mirrored(outline10)], 0, facingWest(innerX), {
    edge: false
  });
  splay(cut, outline12, outline13, innerX, outerX, steps2);
  for (const side of [1, -1]) {
    const mesh = createMesh();
    splay(mesh, outline10, outline11, innerX, outerX, steps2);
    cut.join(mesh, new Matrix4().makeScale(1, 1, side));
  }
  half.upright(pairs([32.35, 5.06, 30.4, 5.6]), y - 0.4, 26);
  for (const [left, right, deep] of [
    [-1.95, 1.95, 1.2],
    [3.1, 4.05, 1.2]
  ]) {
    facet(
      dark,
      [-1, 0, 0],
      [wall + deep, y, left, wall + deep, y, right, wall + deep, 24.9, right, wall + deep, 24.9, left]
    );
  }
};

const buildPassionWindow = ({ cut, picture, half, carved, dark }: Meshes, high: boolean) => {
  const matrix = facingWest(PASSION.glass - 0.06);
  const steps = high ? 10 : 5;
  const { frame, bays } = PASSION;
  const x = PASSION.glass - 0.06;
  const outlines = bays.slice(1).flatMap((bay, index): Vec2[][] => {
    const x = (bay + bays[index]) / 2;
    return [
      archOutline(x, 26.16, 29.72, 1.04, steps),
      ring(x, 30.52, 0.37, 0.37, high ? 16 : 8),
      archOutline(x, 31.72, 34.87, 1.04, steps)
    ];
  });
  for (const x of [1.96, -1.96]) {
    outlines.push(ring(x, 36.34, 0.74, 0.7, high ? 18 : 8));
  }
  outlines.push(ring(0, 39.85, 1.5, 3.1, high ? 32 : 14));
  cut.board(rectangle(-4.95, 4.95, 24.9, 45.4), outlines, 0.12, matrix, { edge: false, smooth: true });
  glazeOpenings(picture, 'passion', matrix, outlines, 0.08, { flip: true });
  bays.forEach((bay, index) => {
    const before = index ? 0.46 : 0;
    const after = index < 4 ? 0.46 : 0;
    for (const [z, wallX] of [
      [-before, index > 0],
      [after, index < 4]
    ] satisfies Literal) {
      if (wallX) {
        cut.flat(
          [
            [frame, 25.35, bay],
            [x, 26.05, bay + z],
            [x, 35.7, bay + z],
            [frame, 35.2, bay]
          ],
          [-1, 0, z]
        );
      }
    }
  });
  bays.slice(1).forEach((next, index) => {
    const before = bays[index];
    const x2 = (before + next) / 2;
    const points = Array.from({ length: steps + 1 }, (_, index): Vec3 => {
      const share = index / steps;
      return [frame, 24.98 - sin(share * PI) * 0.13, lerp(before, next, share)];
    });
    points.slice(1).forEach((point, index) => {
      const point2 = points[index];
      const sillPoint = (z2: number): Vec3 => [x, 26.12, lerp(x2 - 0.54, x2 + 0.54, (z2 - before) / (next - before))];
      cut.flat([point2, point, sillPoint(point[2]), sillPoint(point2[2])], [-1, 1, 0]);
    });
    for (const [y, y2, outline, y3] of [
      [31.48, 31.3, ring(x2, 30.52, 0.4, 0.4, 12).slice(0, 7), 31.7],
      [30.06, 29.73, archOutline(x2, 26.16, 29.76, 1.1, 6).slice(2), 30.06]
    ] satisfies Literal) {
      const point: Vec3 = [frame + 0.12, y2, x2];
      const outline2: Vec2[] = [[x2 + 0.56, outline[0][1] - 0.2], ...outline, [x2 - 0.56, outline[0][1] - 0.2]];
      for (let i = 1; i < outline2.length; i++) {
        const spot = outline2[i - 1];
        const spot2 = outline2[i];
        cut.flat([point, [x, spot[1], spot[0]], [x, spot2[1], spot2[0]]], [-1, -1, 0]);
      }
      for (const [z, spot] of [
        [next, outline2[0]],
        [before, outline2[outline2.length - 1]]
      ] satisfies Literal) {
        const point2: Vec3 = [frame, y, z];
        const reach = z > x2 ? 0.54 : -0.54;
        cut.flat([point, point2, [x, spot[1], spot[0]]], [-1, -1, 0]);
        cut.flat([point2, [frame, y - 0.95, z], [x, spot[1], spot[0]]], [-1, -0.5, -reach]);
        cut.flat([point2, point, [x, y3, x2], [x, y3, x2 + reach]], [-1, 1, 0]);
      }
    }
  });
  const sides = high ? 28 : 14;
  const splayRound = (outline: Vec2[], pointAt: (angle: number) => Vec2): Vec2[] => {
    const outline2 = outline.map((_, index) => pointAt((index / outline.length) * TAU));
    outline.forEach((spot, index) => {
      const next = (index + 1) % outline.length;
      const at = ([z, y]: Vec2, x: number): Vec3 => [x, y, z];
      cut.flat(
        [at(spot, x), at(outline[next], x), at(outline2[next], frame + 0.05), at(outline2[index], frame + 0.05)],
        [-1, 0, 0]
      );
    });
    return outline2;
  };
  const outline = splayRound(ring(0, 39.85, 1.53, 3.13, sides), (angle) => [
    cos(angle) * 2.05,
    39.85 +
      sin(angle) * 3.35 +
      (sin(angle) > 0.25 ? ((sin(angle) - 0.25) / 0.75) ** 2 * 1.7 : min(0, sin(angle)) * 0.45)
  ]);
  const outlines2 = [1.96, -1.96].map((x) =>
    splayRound(ring(x, 36.34, 0.76, 0.72, sides / 2), (angle) => [
      x + cos(angle) * 1.02,
      36.34 + sin(angle) * (sin(angle) < 0 ? 1.2 : 0.88)
    ])
  );
  const outline2 = bays.flatMap((bay, index): Vec2[] =>
    index < 4
      ? [
          [bay, 35.05],
          [bay + 0.98, 35.42]
        ]
      : [[bay, 35.05]]
  );
  cut.board(
    [[-4.95, 35.05], ...outline2, [4.95, 35.05], [4.95, 45.4], [-4.95, 45.4]],
    [outline, ...outlines2],
    0,
    facingWest(frame + 0.05)
  );
  outline2.slice(1).forEach(([z, y], index) => {
    const [z2, y2] = outline2[index];
    cut.flat(
      [
        [frame + 0.05, y2, z2],
        [frame + 0.05, y, z],
        [x, 34.95, z],
        [x, 34.95, z2]
      ],
      [-1, -1, 0]
    );
  });
  cut.board(rectangle(-4.95, 4.95, 24.44, 24.99), [], 0.4, facingWest(frame - 0.01), { edge: false });
  facet(
    cut,
    [0, -1, 0],
    [frame - 0.01, 24.44, -4.95, frame - 0.01, 24.44, 4.95, 32.3, 24.44, 4.95, 32.3, 24.44, -4.95]
  );
  carved.upright(
    [
      [frame, 3.93],
      [frame, 4.95]
    ],
    24.44,
    45.4
  );
  const outline3 = splineThrough(
    pairs([32.2, 4.95, 31.35, 5, 30.85, 5.35, 30.64, 5.95, 30.6, 6.8, 30.6, 7.7, 30.8, 8.2, 31.6, 8.55]),
    high ? 14 : 7
  );
  half.upright(outline3, PASSION.gallery.y, 30.6).level([...outline3, [32.2, 8.55]], 30.6, 1);
  half.upright(pairs([frame, 4.95, 31.4, 5, 31.4, 8.55]), 30.6, 45.4);
  dark.upright(pairs([31.6, 8.5, 31.6, 9.4]), PASSION.gallery.y, 45.4);
  half.upright(pairs([31.6, 9.4, 30.9, 9.4]), PASSION.gallery.y, 33);
};

const buildPassionTower = ({ half, carved, dark, iron }: Meshes, high: boolean) => {
  const [left, right] = PASSION.z;
  const front = PASSION.front;
  const wallTop = 19;
  for (const outline of PASSION.round) {
    half.upright(outline, 0, wallTop + 0.7);
  }
  PASSION.niches.forEach(([low, high, inset], index) => {
    const nicheX = front + inset;
    const nextLow = PASSION.niches[index + 1]?.[0] ?? wallTop;
    facet(half, [-1, 0, 0], [front, high, left, front, high, right, front, nextLow, right, front, nextLow, left]);
    facet(half, [0, 0, 1], [front, low, left, nicheX, low, left, nicheX, high, left, front, high, left]);
    facet(half, [0, 0, -1], [front, low, right, nicheX, low, right, nicheX, high, right, front, high, right]);
    facet(carved, [0, -1, 0], [front, high, left, nicheX, high, left, nicheX, high, right, front, high, right]);
    if (!index) {
      facet(half, [-1, 0, 0], [nicheX, low, left, nicheX, low, right, nicheX, high, right, nicheX, high, left]);
      return;
    }
    const [slitLeft, slitRight] = PASSION.slit.z;
    const slitTop = low + PASSION.slit.high[index];
    const outline = pairs([
      slitLeft,
      low,
      slitRight,
      low,
      slitRight,
      slitTop - 0.1,
      (slitLeft + slitRight) / 2,
      slitTop,
      slitLeft,
      slitTop - 0.1
    ]);
    half.board(rectangle(left, right, low, high), [outline], 0.5, facingWest(nicheX), { edge: false });
    facet(
      dark,
      [-1, 0, 0],
      [
        nicheX + 0.5,
        low,
        slitLeft,
        nicheX + 0.5,
        low,
        slitRight,
        nicheX + 0.5,
        slitTop,
        slitRight,
        nicheX + 0.5,
        slitTop,
        slitLeft
      ]
    );
  });
  const steps = high ? 5 : 2;
  const outline = bowed(PASSION_CURVES.tower, 0.12, steps);
  const outline2 = splineThrough(PASSION_CURVES.tower, outline.length - 1);
  for (const y of [7.07, 14.42]) {
    ribbedHood(
      carved,
      outline,
      steps,
      pairs([0.05, y, 0, y - 0.07, 0.02, y - 0.5, 0.25, y - 0.95, 0.7, y - 1.3, 1.6, y - 1.62]),
      PASSION.heart,
      0.4,
      outline2
    );
    carved.level([...towards(outline, PASSION.heart, 0.05), [30.6, 10.9], [30.6, 5.4]], y, 1);
    const outline3 = towards(outline, PASSION.heart, 0.08);
    const lineAt = (lift: number): Vec3[] => outline3.map(([x, z]): Vec3 => [x, y + lift, z]);
    iron.tube(lineAt(1.12), 0.032, high ? 6 : 4);
    for (const lift of [0.22, 0.45, 0.67, 0.9]) {
      iron.tube(lineAt(lift), high && (lift === 0.45 || lift === 0.9) ? 0.02 : 0.012, 4);
    }
    PASSION_CURVES.tower.slice(0, -1).forEach((_, index) => {
      const [x, z] = outline3[index * steps];
      iron.rod([x, y - 0.25, z], [x, y + 1.12, z], 0.035, 0.035, 5);
    });
  }
};

const buildPassionBay = (meshes: Meshes, high: boolean) => {
  const { half, carved, dark, iron } = meshes;
  const wallX = PASSION.bay;
  const steps = high ? 5 : 3;
  const galleryY = PASSION.gallery.y;
  const outlines: Vec2[][] = [
    archedOpening(12.46, 7.8, 11, 11.4, 0.29, steps),
    archedOpening(11.41, 7.85, 12, 12.5, 0.43, steps),
    archedOpening(10.56, 7.9, 10.95, 11.4, 0.31, steps)
  ];
  const outline = archedOpening(11.5, 15.1, 18.2, 19.2, 0.6, steps);
  buildSideDoor(meshes, wallX, [9.4, 13], 7, high);
  half.board(rectangle(9.4, 13, 7, 19.6), [...outlines, outline], 0.45, facingWest(wallX), { edge: false });
  facet(
    dark,
    [-1, 0, 0],
    [wallX + 0.45, 7.6, 10, wallX + 0.45, 7.6, 13, wallX + 0.45, 12.7, 13, wallX + 0.45, 12.7, 10]
  );
  facet(
    dark,
    [-1, 0, 0],
    [wallX + 0.45, 15, 10.8, wallX + 0.45, 15, 12.2, wallX + 0.45, 19.3, 12.2, wallX + 0.45, 19.3, 10.8]
  );
  const glowAt = heightColors(
    [11, '#3c3c3a'],
    [9.6, '#424650'],
    [9.2, '#434f64'],
    [8.8, '#40597c'],
    [8.4, '#4a74ac'],
    [7.8, '#3e689f']
  );
  for (const side of [1, -1]) {
    paintedSheet(
      meshes.out,
      [1, 8],
      (across, up) => [wallX + 0.44, 7.8 + 3.6 * up, side * (10.2 + 0.72 * across)],
      [-1, 0, 0],
      (_, _2, [, y]) => glowAt(y)
    );
  }
  iron.box(wallX + 0.38, wallX + 0.42, 9.36, 9.44, 10.2, 10.92, 0, ['+x']);
  carved.box(wallX - 0.16, wallX, 7.55, 7.8, 10.1, 12.9, 0, ['+x']);
  const outlines2: Vec2[][] = [
    archedOpening(12.3, galleryY, 22.3, 22.95, 0.42, steps),
    archedOpening(10.9, galleryY, 22.5, 23.3, 0.45, steps)
  ];
  outlines2.push(archedOpening(12.3, 24.4, 26.9, 27.7, 0.42, steps), archedOpening(10.9, 24.6, 28, 28.9, 0.5, steps));
  half.board(rectangle(9.4, 15.1, galleryY, 33), outlines2, 0.45, facingWest(wallX + 0.37), { edge: false });
  facet(
    dark,
    [-1, 0, 0],
    [wallX + 0.85, galleryY, 10.2, wallX + 0.85, galleryY, 13, wallX + 0.85, 29.2, 13, wallX + 0.85, 29.2, 10.2]
  );
  carved.box(wallX + 0.1, wallX + 0.4, 23.7, 24.1, 9.5, 15, 0, ['+x']);
};

const buildPassionStair = (model: Model, matrix: Matrix4, high: boolean) => {
  const meshes: Meshes = {};
  for (const key of ['half', 'carved', 'dark', 'iron', 'cast', 'steel', 'clear', 'out']) {
    meshes[key] = createMesh();
  }
  const bay = PASSION.bay;
  const z = 13.97;
  const outline = pairs([16.45, 18.1, 13.86, 15.4, 11.36, 12.85, 8.68, 10.12, 6.05, 7.5]);
  const outlines: Vec2[][] = [
    ...outline.map(([foot, top]) => archedOpening(z, foot, top - 0.25, top, 0.335, 1)),
    ...ticketDoorOpenings(z)
  ];
  meshes.half.board(rectangle(12.72, 15.24, 0, 19.6), outlines, 0.3, facingWest(bay - 0.03), { edge: false });
  meshes.dark.board(rectangle(z - 0.45, z + 0.45, 0, 18.3), [], 0, facingWest(bay + 0.3));
  buildTicketDoor(meshes, bay - 0.03, z, high);
  for (const [foot, top] of outline) {
    stainedPanel(meshes.clear, facingWest(bay + 0.13), [[archedOpening(z, foot, top - 0.25, top, 0.335, 1), '#fff']]);
    for (const share of [0.36, 0.68]) {
      meshes.iron.box(
        bay + 0.1,
        bay + 0.125,
        lerp(foot, top, share),
        lerp(foot, top, share) + 0.025,
        z - 0.335,
        z + 0.335,
        0,
        ['+x']
      );
    }
  }
  buildDoorCanopy(meshes.carved);
  railing(meshes.iron, offsetOutline(DOOR_CANOPY, 0.07), 2.97, 0.95, { bars: 3, gap: 0.8, first: 0.05 });
  PASSION.folds.slice(1).forEach(([y, outline], index) => {
    const [y2, outline2] = PASSION.folds[index];
    outline.slice(1).forEach(([x, z], index) => {
      const point: Vec3 = [outline2[index][0], y2, outline2[index][1]];
      const point2: Vec3 = [outline2[index + 1][0], y2, outline2[index + 1][1]];
      const point3: Vec3 = [x, y, z];
      const point4: Vec3 = [outline[index][0], y, outline[index][1]];
      const point5: Vec3 = [(point[0] + point2[0]) / 2 - 22.7, 0, (point[2] + point2[2]) / 2 - 14.6];
      meshes.cast.flat([point, point2, point3], point5).flat([point, point3, point4], point5);
    });
  });
  const [lowY, outline2] = PASSION.folds[PASSION.folds.length - 1];
  meshes.cast.level(outline2, lowY, -1);
  const [highY, outline3] = PASSION.folds[0];
  const outline4 = offsetOutline(outline3, 0.08);
  meshes.steel.tube(
    outline4.map(([x, z]): Vec3 => [x, highY + 0.9, z]),
    0.03,
    high ? 6 : 4
  );
  for (const [x, z] of outline4) {
    meshes.steel.rod([x, highY - 0.05, z], [x, highY + 0.9, z], 0.022, 0.022, 4);
  }
  meshes.clear.upright(outline4, highY + 0.05, highY + 0.86);
  for (const matrix2 of mirroredPair(0.27)) {
    const matrix3 = matrix.clone().multiply(matrix2);
    model.add(MATERIALS.ashlar, meshes.half, matrix3);
    model.add(MATERIALS.dressed, meshes.carved, matrix3);
    model.add(MATERIALS.dark, meshes.dark, matrix3);
    model.add(MATERIALS.iron, meshes.iron, matrix3);
    model.add(MATERIALS.concrete, meshes.cast, matrix3);
    model.add(MATERIALS.steel, meshes.steel, matrix3);
    model.add(MATERIALS.sheer, meshes.clear, matrix3);
    model.add(MATERIALS.outside, meshes.out, matrix3);
  }
};
