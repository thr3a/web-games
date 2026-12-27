// 身廊の上部の壁と窓。

import type { Matrix4 } from 'three';
import { type Look, MATERIALS } from '../materials';
import { add, cross, DOWN, dot, lerp, mix3, normalize, subtract, TAU } from '../math';
import { archOutline, basis, createMesh, type Mesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import { BAY, VAULT_HEIGHTS } from '../plan';
import type { Meshes, VaultEye } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { buildAisleVault, clerestoryEdge, SEAM_GAP } from './aisleVaults';
import { clipMesh, heightBelow } from './clip';
import {
  abs,
  addEyeShaft,
  addFacets,
  addLampHood,
  cos,
  HALF_BAY,
  HIGH_EYES,
  heightUnder,
  hypot,
  max,
  min,
  NAVE_POINTS,
  onVault,
  PI,
  sin,
  sqrt,
  vaultSkin
} from './vaultSkin';
import { baysAt, buildNaveVault, OPEN_EDGE, VAULT_PLACES } from './vaults';

const WINDOW_WALL_X = 7.25;

const GLASS_LAP = 0.08;

const WINDOW_POINTS = {
  e1: [7.19, 43.44, 3.18],
  e2: [7.02, 42.26, 2.59],
  m1: [6.49, 40.86, 2.24],
  w1: [6.31, 40.03, 1.88],
  w2: [6.77, 39.64, 0.99],
  f1: [6.85, 39.45, 2.98],
  f1b: [6.6, 38.88, 3.05],
  f2: [7.15, 39.4, 2.27],
  f3: [7.15, 39.33, 1.53],
  f4: [6.81, 39.04, 0.9],
  g1: [6.82, 39.05, 3.31],
  g2: [6.89, 38.71, 3.54],
  h0: [6.5, 38.24, HALF_BAY],
  h1: [7, 37.55, 3.49],
  z1: [6.69, 38.43, 2.78],
  j2: [7.2, 37.72, 2.52],
  j3: [6.95, 38, 2.74],
  j4: [7.2, 37.71, 1.25],
  j5: [6.98, 38.03, 1],
  ob: [6.95, 37.72, 1.88],
  d0: [7.15, 37.6, 1.88],
  d1: [7.12, 36.36, 2.18],
  d2: [6.76, 36.3, 1.88],
  d3: [7.12, 36.2, 1.58],
  c0: [6.8, 37.2, HALF_BAY],
  c1: [7.12, 36.34, 3.45],
  c2: [6.76, 36.3, HALF_BAY]
} satisfies Literal;

const HIGH_WALL = {
  tall: { at: [HALF_BAY, 41.77], a: 0.97, b: 1.93 },
  small: { at: [1.9, 38.73], r: 0.5 },
  lancet: { at: [0.94, 2.82], half: 0.48, sill: 35.1, spring: 37.17, mid: 36.4 },
  ledge: { y: 34.21, pillar: 6.58, bay: 6.64, wall: 6.68, foot: 29.85 },
  arch: { at: [0.97, 2.78], half: 0.39, top: 33.88 }
} satisfies Literal;

const WINDOW_FOOT = {
  top: [4.79, 31.44, HALF_BAY],
  wing: [5.5, 32.11, 2.24],
  mid: [5.18, 30.69, HALF_BAY],
  knee: [5.43, 30.72, 3.01],
  side: [5.89, 30.48, 2.71],
  bow: [6.02, 29.85, 3.27],
  vee: [6.07, 29.23, HALF_BAY],
  notch: [6.13, 29.01, HALF_BAY],
  teeth: [
    [6.31, 28.91, 3.39],
    [6.49, 28.88, 2.91],
    [6.69, 28.8, 2.41],
    [6.72, 28.47, 1.9],
    [6.67, 28.93, 1.31],
    [6.53, 29.13, 0.79]
  ],
  gaps: [
    [6.08, 29.27, 3.33],
    [6.25, 29.29, 2.91],
    [6.46, 29.34, 2.48],
    [6.7, 29.3, 2.09],
    [6.68, 29.41, 1.47],
    [6.49, 29.54, 1.04],
    [6.55, 29.7, 0.5]
  ],
  cut: [
    [5.6, 31.82, 2.24],
    [5.97, 31.53, 2.07],
    [6.24, 31.36, 1.68],
    [6.1, 31.2, 1.14],
    [6.18, 31.6, 0.62]
  ],
  edge: [6.45, 30.8, 0.5],
  root: [
    [5.76, 31.3, 0.6],
    [5.78, 30.5, 0.1],
    [6, 29.7, 0]
  ]
} satisfies Literal;

const INTO_NAVE: Vec3 = [-1, -0.25, 0];

const buildHighWall = (high: boolean) => {
  const plain = createMesh();
  const glass = createMesh();
  const iron = createMesh();
  const dark = createMesh();
  const brick = createMesh();
  const grid = high ? { step: 0.45, rings: 5 } : { step: 1.2, rings: 2 };
  const point: Vec3 = [2, 1, 0];
  const { tall, small, lancet, ledge, arch } = HIGH_WALL;
  const rim = (angle: number) => (tall.a * tall.b) / hypot(tall.b * cos(angle), tall.a * sin(angle));
  const sillPoint = (z: number, x = 34.62): Vec3 => [6.98, x, z];
  const point2: Vec3 = [6.95, 39.3, 0];
  const point3: Vec3 = [6.95, 38, 0];
  const point4: Vec3 = [7.19, 43.73, HALF_BAY];
  vaultSkin(
    plain,
    { at: tall.at, r: 1, top: WINDOW_WALL_X, rim },
    [
      point4,
      WINDOW_POINTS.e1,
      NAVE_POINTS.ca,
      WINDOW_POINTS.e2,
      NAVE_POINTS.cc,
      WINDOW_POINTS.m1,
      WINDOW_POINTS.w1,
      WINDOW_POINTS.f1,
      WINDOW_POINTS.g1,
      WINDOW_POINTS.g2,
      WINDOW_POINTS.h0
    ].map((point) => point),
    INTO_NAVE,
    grid,
    [2, 2],
    point
  );
  vaultSkin(
    plain,
    { at: small.at, r: small.r, top: WINDOW_WALL_X },
    [
      WINDOW_POINTS.w1,
      WINDOW_POINTS.f3,
      WINDOW_POINTS.f4,
      WINDOW_POINTS.j5,
      WINDOW_POINTS.ob,
      WINDOW_POINTS.j3,
      WINDOW_POINTS.z1,
      WINDOW_POINTS.f1b,
      WINDOW_POINTS.f2,
      WINDOW_POINTS.w1
    ],
    INTO_NAVE,
    grid,
    [],
    point
  );
  lancet.at.forEach((middleZ, index) => {
    const rim = (angle: number) => {
      const cosine = abs(cos(angle));
      const sine = sin(angle);
      const reach = min(cosine > 1e-6 ? lancet.half / cosine : 99, sine < 0 ? (lancet.mid - lancet.sill) / -sine : 99);
      const rise = lancet.spring - lancet.mid;
      return sine <= 0 || reach * sine <= rise
        ? reach
        : sine * rise + sqrt(max(0, lancet.half ** 2 - (rise * cosine) ** 2));
    };
    vaultSkin(
      plain,
      { at: [middleZ, lancet.mid], r: 0.5, top: WINDOW_WALL_X, rim },
      index
        ? [
            WINDOW_POINTS.d0,
            WINDOW_POINTS.ob,
            WINDOW_POINTS.j2,
            WINDOW_POINTS.j3,
            WINDOW_POINTS.z1,
            WINDOW_POINTS.g2,
            WINDOW_POINTS.h0,
            WINDOW_POINTS.h1,
            WINDOW_POINTS.c0,
            WINDOW_POINTS.c1,
            sillPoint(HALF_BAY),
            sillPoint(1.88),
            WINDOW_POINTS.d1,
            WINDOW_POINTS.d0
          ]
        : [
            WINDOW_POINTS.d0,
            WINDOW_POINTS.d3,
            sillPoint(1.88),
            sillPoint(0),
            point3,
            WINDOW_POINTS.j5,
            WINDOW_POINTS.j4,
            WINDOW_POINTS.ob,
            WINDOW_POINTS.d0
          ],
      INTO_NAVE,
      { ...grid, step: grid.step * 0.8 },
      [],
      point
    );
    glass.board(lancetGlass(middleZ, high ? 10 : 6), [], 0, wallFacing(WINDOW_WALL_X + 0.012));
    if (high) {
      const lancetInset2 = (inset: number): Vec2[] =>
        lancetInset(middleZ, HIGH_WALL.lancet.sill + inset, HIGH_WALL.lancet.half - inset, 10);
      addFrame(iron, lancetInset2(0), lancetInset2(FRAME_WIDTH));
    }
    for (const barY of [37.02, 35.55]) {
      iron.board(barOutline(middleZ, barY, lancet.half, 0.03), [], 0, wallFacing(WINDOW_WALL_X + 0.005));
    }
  });
  addFacets(
    plain,
    INTO_NAVE,
    [NAVE_POINTS.o, NAVE_POINTS.ca, WINDOW_POINTS.e1],
    [NAVE_POINTS.o, WINDOW_POINTS.e1, point4],
    [NAVE_POINTS.ca, NAVE_POINTS.cc, WINDOW_POINTS.e2],
    [NAVE_POINTS.cc, WINDOW_POINTS.m1, NAVE_POINTS.be],
    [WINDOW_POINTS.m1, WINDOW_POINTS.w1, WINDOW_POINTS.w2],
    [WINDOW_POINTS.m1, WINDOW_POINTS.w2, NAVE_POINTS.be],
    [NAVE_POINTS.be, WINDOW_POINTS.w2, NAVE_POINTS.t2],
    [NAVE_POINTS.t2, WINDOW_POINTS.w2, point2],
    [NAVE_POINTS.t1, NAVE_POINTS.t2, point2],
    [WINDOW_POINTS.w1, WINDOW_POINTS.f3, WINDOW_POINTS.f4],
    [WINDOW_POINTS.w1, WINDOW_POINTS.f4, WINDOW_POINTS.w2],
    [WINDOW_POINTS.w2, WINDOW_POINTS.f4, point2],
    [point2, WINDOW_POINTS.f4, WINDOW_POINTS.j5],
    [point2, WINDOW_POINTS.j5, point3],
    [WINDOW_POINTS.w1, WINDOW_POINTS.f2, WINDOW_POINTS.f1b],
    [WINDOW_POINTS.w1, WINDOW_POINTS.f1b, WINDOW_POINTS.f1],
    [WINDOW_POINTS.f1, WINDOW_POINTS.f1b, WINDOW_POINTS.g1],
    [WINDOW_POINTS.f1b, WINDOW_POINTS.g2, WINDOW_POINTS.g1],
    [WINDOW_POINTS.f1b, WINDOW_POINTS.z1, WINDOW_POINTS.g2],
    [WINDOW_POINTS.ob, WINDOW_POINTS.j2, WINDOW_POINTS.j3],
    [WINDOW_POINTS.ob, WINDOW_POINTS.j5, WINDOW_POINTS.j4],
    [WINDOW_POINTS.h0, WINDOW_POINTS.h1, WINDOW_POINTS.c0],
    [WINDOW_POINTS.d0, WINDOW_POINTS.d1, WINDOW_POINTS.d2],
    [WINDOW_POINTS.d0, WINDOW_POINTS.d2, WINDOW_POINTS.d3],
    [WINDOW_POINTS.d1, sillPoint(1.88), WINDOW_POINTS.d2],
    [WINDOW_POINTS.d3, WINDOW_POINTS.d2, sillPoint(1.88)],
    [WINDOW_POINTS.c0, WINDOW_POINTS.c1, WINDOW_POINTS.c2],
    [WINDOW_POINTS.c1, sillPoint(HALF_BAY), WINDOW_POINTS.c2]
  );
  const steps = high ? 14 : 8;
  glass.board(
    [
      ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
        const angle = PI / 2 + (index / steps) * PI;
        return [tall.at[0] + cos(angle) * (tall.a + GLASS_LAP), tall.at[1] + sin(angle) * (tall.b + GLASS_LAP)];
      })
    ],
    [],
    0,
    wallFacing(WINDOW_WALL_X + 0.012)
  );
  glass.board(
    ring(small.at[0], small.at[1], small.r + GLASS_LAP, small.r + GLASS_LAP, high ? 20 : 10),
    [],
    0,
    wallFacing(WINDOW_WALL_X + 0.012)
  );
  if (high) {
    const ovalInset = (inset: number): Vec2[] =>
      Array.from({ length: steps + 1 }, (_, index): Vec2 => {
        const angle = PI / 2 + (index / steps) * PI;
        return [tall.at[0] + cos(angle) * (tall.a - inset), tall.at[1] + sin(angle) * (tall.b - inset)];
      });
    addFrame(iron, ovalInset(0), ovalInset(FRAME_WIDTH), false);
    const [x, y] = small.at;
    addFrame(iron, ring(x, y, small.r, small.r, 20), ring(x, y, small.r - FRAME_WIDTH, small.r - FRAME_WIDTH, 20));
  }
  for (const [left, right, low, high2] of [
    [HALF_BAY - 0.88, HALF_BAY, 42.5, 42.54],
    [HALF_BAY - 0.84, HALF_BAY, 40.88, 40.92],
    [HALF_BAY - 0.5, HALF_BAY - 0.46, 40.9, 42.52],
    [HALF_BAY - 0.02, HALF_BAY, 42.52, 43.7],
    [HALF_BAY - 0.02, HALF_BAY, 39.84, 40.9]
  ] satisfies Literal) {
    iron.board(
      [
        [left, low],
        [right, low],
        [right, high2],
        [left, high2]
      ],
      [],
      0,
      wallFacing(WINDOW_WALL_X + 0.005)
    );
  }
  const ledgeSteps = high ? 12 : 4;
  const ledgeAt = (index: number): Vec2 => {
    const z3 = (index / ledgeSteps) * HALF_BAY;
    return [lerp(ledge.pillar, ledge.bay, (1 - cos((z3 / 1.875) * TAU)) / 2), z3];
  };
  for (let i = 0; i < ledgeSteps; i++) {
    const [x, z] = ledgeAt(i);
    const [x2, z2] = ledgeAt(i + 1);
    plain.flat([[x, ledge.y, z], [x2, ledge.y, z2], sillPoint(z2), sillPoint(z)], INTO_NAVE);
    dark.flat(
      [
        [x, ledge.y, z],
        [x2, ledge.y, z2],
        [x2 + 0.03, ledge.y - 0.05, z2],
        [x + 0.03, ledge.y - 0.05, z]
      ],
      INTO_NAVE
    );
    plain.flat(
      [
        [x + 0.03, ledge.y - 0.05, z],
        [x2 + 0.03, ledge.y - 0.05, z2],
        [ledge.wall, ledge.y - 0.08, z2],
        [ledge.wall, ledge.y - 0.08, z]
      ],
      DOWN
    );
  }
  const outlines = arch.at.map((middleZ): Vec2[] => [
    [middleZ - arch.half, 31],
    [middleZ + arch.half, 31],
    ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
      const angle = (index / steps) * PI;
      return [middleZ + cos(angle) * arch.half, arch.top - 1.1 + sin(angle) * 1.1];
    })
  ]);
  plain.board(
    [
      [0, ledge.foot],
      [HALF_BAY, ledge.foot],
      [HALF_BAY, ledge.y - 0.08],
      [0, ledge.y - 0.08]
    ],
    outlines,
    0,
    wallFacing(ledge.wall)
  );
  for (const outline of outlines) {
    brick.join(createMesh().board(outline, [], 0, wallFacing(ledge.wall + 0.9)));
    outline.forEach(([z, y], index) => {
      const [z2, y2] = outline[(index + 1) % outline.length];
      if (index) {
        brick.flat(
          [
            [ledge.wall, y, z],
            [ledge.wall, y2, z2],
            [ledge.wall + 0.9, y2, z2],
            [ledge.wall + 0.9, y, z]
          ],
          [0, arch.top - 1.1 - (y + y2) / 2, arch.at[outlines.indexOf(outline)] - (z + z2) / 2]
        );
      }
    });
  }
  for (let i = 0; i < brick.map.size; i++) {
    brick.map.data[i] = i % 2 ? 0.2 : 3.15;
  }
  return { plain, glass, iron, dark, brick };
};

const addFrame = (iron: Mesh, outline: Vec2[], outline2: Vec2[], closed = true) => {
  const onWall = (spot: Vec2): Vec3 => [WINDOW_WALL_X + 0.004, spot[1], spot[0]];
  outline.forEach((spot, index) => {
    const next = (index + 1) % outline.length;
    if (next || closed) {
      iron.flat([onWall(spot), onWall(outline[next]), onWall(outline2[next]), onWall(outline2[index])], [-1, 0, 0]);
    }
  });
};

const wallFacing = (x: number) => basis([x, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0]);

const barOutline = (middle: number, y: number, half: number, thick: number): Vec2[] => [
  [middle - half, y],
  [middle + half, y],
  [middle + half, y + thick],
  [middle - half, y + thick]
];

const FRAME_WIDTH = 0.045;

const lancetInset = (x: number, foot: number, grow: number, steps: number): Vec2[] =>
  archOutline(x, foot, HIGH_WALL.lancet.spring + grow, grow * 2, steps);

const lancetGlass = (x: number, steps: number): Vec2[] =>
  archOutline(
    x,
    HIGH_WALL.lancet.sill - GLASS_LAP,
    HIGH_WALL.lancet.spring + HIGH_WALL.lancet.half + GLASS_LAP,
    (HIGH_WALL.lancet.half + GLASS_LAP) * 2,
    steps
  );

const addTeeth = (mesh: Mesh, rows: Vec3[][], point: Vec3, high: boolean, normalAt?: (tooth: number) => Vec3) => {
  const length = high ? 3 : 1;
  rows.forEach(([point2, point3, point4], index) => {
    const bulge = 0.07 * hypot(...subtract(point4, point2));
    const point5 = normalize(subtract(point4, point2));
    const edgePoint = (point: Vec3, share: number, way: number): Vec3 =>
      add(mix3(point, point3, share), point5, sin(share * PI) * bulge * way);
    let point6 = normalize(cross(subtract(point4, point2), subtract(point3, point2)));
    if (dot(point6, point) < 0) {
      point6 = subtract([0, 0, 0], point6);
    }
    const points = [normalAt?.(index) ?? point6, normalAt?.(index + 1) ?? point6].map((point) =>
      normalize(add(point, point6, 0.35))
    );
    const rows = Array.from({ length }, (_, index): Vec3[] => [
      edgePoint(point2, index / length, high ? -1 : 0),
      edgePoint(point4, index / length, high ? 1 : 0)
    ]);
    for (const side of [1, -1]) {
      const [point5, point6, point7] = [points[0], points[1], normalize(add(points[0], points[1]))].map(
        (point): Vec3 => [point[0] * side, point[1] * side, point[2] * side]
      );
      const outline = rows.map(
        ([point, point2]): Vec2 => [
          mesh.corner(point, point5, point[2], point[1]),
          mesh.corner(point2, point6, point2[2], point2[1])
        ]
      );
      const tip = mesh.corner(point3, point7, point3[2], point3[1]);
      const flipped = dot(cross(subtract(point4, point2), subtract(point3, point2)), point) * side < 0;
      const addTri = (a: number, b: number, c: number) => (flipped ? mesh.tri(a, c, b) : mesh.tri(a, b, c));
      outline.forEach(([left, right], index) => {
        const spot = outline[index + 1];
        if (!spot) {
          addTri(left, right, tip);
          return;
        }
        addTri(left, right, spot[1]);
        addTri(left, spot[1], spot[0]);
      });
    }
  });
};

const ruledSurface = (
  mesh: Mesh,
  turnFoot: Vec3[],
  turnHead: Vec3[],
  point: Vec3,
  columns: number,
  rows: number,
  bulge = 0
) => {
  const alongRow = (points: Vec3[], at: number): Vec3 => {
    const whole = min(points.length - 2, Math.floor(at * (points.length - 1)));
    return mix3(points[whole], points[whole + 1], at * (points.length - 1) - whole);
  };
  const surface = (across: number, share: number): Vec3 =>
    add(mix3(alongRow(turnFoot, across), alongRow(turnHead, across), share), point, sin(share * PI) * bulge);
  const point2 = surface(0.5, 0.5);
  const point3 = surface(0.6, 0.5);
  const point4 = surface(0.5, 0.6);
  mesh.sheet(columns, rows, surface, {
    flip: dot(cross(subtract(point3, point2), subtract(point4, point2)), point) < 0,
    uv: (_: number, _2: number, point: Vec3): Vec2 => [point[2], point[1]]
  });
};

const addWindowCrown = (mesh: Mesh) => {
  const { top, wing, mid, knee, side, bow, vee, notch, gaps } = WINDOW_FOOT;
  const smoothFacets = (level: boolean, ...rows: Vec3[][]) => {
    const points = rows.map(([point, point2, point3]): Vec3 => {
      const point4 = cross(subtract(point2, point), subtract(point3, point));
      return dot(point4, INTO_NAVE) < 0 ? subtract([0, 0, 0], point4) : point4;
    });
    const [x, y, g] = points.reduce((point, point2) => add(point, point2));
    const point = normalize([x, y, level ? 0 : g]);
    for (const [point2, point3, point4] of rows) {
      const point5 = [point2, point3, point4].map((point2) => mesh.corner(point2, point, 0, 0));
      if (dot(cross(subtract(point3, point2), subtract(point4, point2)), INTO_NAVE) < 0) {
        mesh.tri(point5[0], point5[2], point5[1]);
      } else {
        mesh.tri(point5[0], point5[1], point5[2]);
      }
    }
  };
  smoothFacets(false, [top, mid, knee], [top, knee, wing]);
  smoothFacets(true, [knee, mid, vee]);
  smoothFacets(false, [knee, bow, side], [knee, vee, bow]);
  addFacets(mesh, INTO_NAVE, [wing, knee, side], [bow, gaps[0], vee], [vee, gaps[0], notch]);
};

const buildWindowFoot = (high: boolean, points: Vec3[] = clerestoryEdge) => {
  const mesh = createMesh();
  const { side, bow, teeth, gaps, cut, edge } = WINDOW_FOOT;
  addWindowCrown(mesh);
  const points2: Vec3[] = [
    ...gaps.slice(0, 3),
    mix3(gaps[2], gaps[3], 0.5),
    ...gaps.slice(3, 6),
    mix3(gaps[5], gaps[6], 0.5),
    gaps[6]
  ];
  const points3: Vec3[] = [bow, side, WINDOW_FOOT.wing, ...cut, edge];
  ruledSurface(mesh, points2, points3, INTO_NAVE, high ? 16 : 8, high ? 4 : 2, 0.07);
  const toothNormal = (tooth: number): Vec3 => {
    const at = [0, 1, 2, 4, 5, 6, 8][tooth];
    const point = subtract(points2[min(8, at + 1)], points2[max(0, at - 1)]);
    const point2 = normalize(cross(point, subtract(points3[at], points2[at])));
    return dot(point2, INTO_NAVE) < 0 ? subtract([0, 0, 0], point2) : point2;
  };
  addTeeth(
    mesh,
    teeth.map((point, index): Vec3[] => [gaps[index], point, gaps[index + 1]]),
    INTO_NAVE,
    high,
    toothNormal
  );
  const [point, point2, point3] = WINDOW_FOOT.root;
  addFacets(mesh, INTO_NAVE, [cut[4], point, point2, edge], [edge, point2, point3, gaps[6]]);
  const atDepth = (points: Vec3[], z: number): Vec3 => {
    const next = max(
      1,
      points.findIndex((point) => point[2] <= z + 1e-9)
    );
    const point = points[next - 1];
    const point2 = points[next];
    return mix3(point, point2, min(1, max(0, (point[2] - z) / (point[2] - point2[2] || 1))));
  };
  const points4: Vec3[] = [WINDOW_FOOT.notch, ...gaps, [gaps[6][0], gaps[6][1], 0]];
  const rows = [...new Set(([...points4, ...points] satisfies Literal).map((point) => point[2]))]
    .sort((a, b) => b - a)
    .map((z2): Vec3[] => [atDepth(points4, z2), atDepth(points, z2)]);
  ruledSurface(
    mesh,
    rows.map(([point]) => point),
    rows.map(([, point]) => point),
    [0.6, -1, 0],
    rows.length - 1,
    1
  );
  return mesh;
};

const CORNER_BAYS = {
  places: (mitered: boolean, turned: boolean, ends: number[] = [1, -1]) =>
    [1, -1].flatMap((side) =>
      ends.map((end) => {
        const [distance, way] = mitered ? [2 * BAY, -1] : [BAY, 1];
        return turned
          ? basis([side * BAY, 0, end * distance], [side, 0, 0], [0, 1, 0], [0, 0, end * way])
          : basis([side * distance, 0, end * BAY], [0, 0, end], [0, 1, 0], [side * way, 0, 0]);
      })
    ),
  miter: (point: Vec3) => point[0] + point[2] - BAY
} satisfies Literal;

const vaultEdge = (high: boolean, mitered: boolean): Vec3[] => {
  const mesh = buildAisleVault(high, false).all;
  const edge: Vec3[] = [];
  const steps = high ? 24 : 8;
  for (let i = 0; i <= steps; i++) {
    const z = HALF_BAY * (1 - i / steps);
    const height = heightBelow(mesh, mitered ? 2 * BAY - z : BAY + z, SEAM_GAP);
    edge.push([BAY - SEAM_GAP, Number.isFinite(height) ? height - 0.03 : (edge[i - 1]?.[1] ?? 29.6), z]);
  }
  return edge;
};

const closeCorner = (mesh: Mesh, mesh2: Mesh) => {
  const { data } = mesh2.at;
  const pointAt = (index: number): Vec3 => [data[index * 3], data[index * 3 + 1], data[index * 3 + 2]];
  const keyOf = (point: Vec3) => point.map((value) => value.toFixed(3)).join();
  const edges = new Map<string, [Vec3, Vec3]>();
  for (let start = 0; start < mesh2.order.size; start += 3) {
    for (let j = 0; j < 3; j++) {
      const point = pointAt(mesh2.order.data[start + j]);
      const point2 = pointAt(mesh2.order.data[start + ((j + 1) % 3)]);
      if (abs(point[2]) > 0.01 || abs(point2[2]) > 0.01) continue;
      const from = keyOf(point);
      const to = keyOf(point2);
      if (!edges.delete(to + from)) {
        edges.set(from + to, [point, point2]);
      }
    }
  }
  for (const [point, point2] of edges.values()) {
    addFacets(
      mesh,
      [-1, -0.2, -1],
      [
        [point[0], point[1], 0],
        [point2[0], point2[1], 0],
        [BAY, point2[1], point2[0] - BAY],
        [BAY, point[1], point[0] - BAY]
      ]
    );
  }
};

const CORNER_CUTS = {
  near: [
    [5.72, 41.8, 0],
    [5.72, 41.8, 1.8],
    [2.2, 42.9, 2.2]
  ],
  beside: [
    [5.72, 41.8, 0],
    [5.72, 41.8, 1.8],
    [2.45, 42.7, 2.7]
  ],
  altar: [
    [6.8, 42.7, 2.45],
    [2.7, 42.7, 2.45]
  ]
} satisfies Literal;

const buildCornerVault = (high: boolean) => {
  const whole = buildNaveVault(high);
  const shift = HIGH_EYES.s.at[0] - HALF_BAY;
  const stretched = (mesh: Mesh) => {
    const mesh2 = createMesh().join(mesh);
    const { data } = mesh2.at;
    for (let index = 0; index < mesh2.at.size; index += 3) {
      data[index] -= shift * min(1, max(0, (5.6 - data[index]) / 0.8));
    }
    return mesh2;
  };
  const mesh = stretched(whole.plain.join(whole.warm).join(whole.rest));
  const mesh2 = stretched(whole.brick);
  const mesh3 = stretched(whole.glow);
  const cutBy = (points: Vec3[], mesh: Mesh) => {
    const [point, point2] = points.slice(-2);
    const mesh2 = clipMesh(
      clipMesh(
        mesh,
        (point3) => point3[2] - lerp(point[2], point2[2], (point3[0] - point[0]) / (point2[0] - point[0]))
      ),
      (point2) => point[0] - point2[0]
    );
    const mesh3 = clipMesh(mesh, (point2) => point2[0] - point[0]);
    return mesh2.join(points.length > 2 ? mesh3 : clipMesh(mesh3, (point2) => point2[2] - point[2]));
  };
  const cutPiece = (points: Vec3[]): Meshes => {
    const cut = (mesh: Mesh) => clipMesh(cutBy(points, mesh), (point) => point[0] - point[2]);
    const [plain, brick, dark] = [mesh, mesh2, mesh3].map(cut);
    const mesh4 = createMesh().join(plain).join(brick);
    for (let i = 1; i < points.length; i++) {
      const steps = high ? 10 : 4;
      const border = Array.from({ length: steps + 1 }, (_, index): [Vec3, number] => {
        const point = mix3(points[i - 1], points[i], index / steps);
        const point2 = add(point, i === points.length - 1 ? [0, 0, 0.02] : [0.02, 0, 0.02]);
        return [point, heightBelow(mesh4, point2[0], point2[2])];
      });
      border.forEach(([point, y], index) => {
        const [point2, y2] = border[index - 1] ?? [];
        if (
          !(!point2 || y2 === undefined || !Number.isFinite(y + y2) || point[0] < point[2] || point2[0] < point2[2])
        ) {
          for (const side of [1, -1]) {
            addFacets(
              plain,
              [side, 0, side * 0.5],
              [[point[0], y, point[2]], [point2[0], y2, point2[2]], point2, point]
            );
          }
        }
      });
    }
    return { plain, brick, dark };
  };
  const parts = {
    near: cutPiece(CORNER_CUTS.near),
    beside: cutPiece(CORNER_CUTS.beside),
    altar: cutPiece(CORNER_CUTS.altar)
  };
  const point = NAVE_POINTS.t1;
  const point2: Vec3 = [7.5, 41.8, 0];
  for (const piece of [parts.near, parts.beside]) {
    addFacets(
      piece.plain,
      DOWN,
      [
        [5.72, 41.8, 0],
        [5.72, 41.8, OPEN_EDGE.side[0] - BAY],
        [point[0], point[1], 0]
      ],
      [
        [point[0], point[1], 0],
        [5.72, 41.8, OPEN_EDGE.side[0] - BAY],
        [point2[0], point[1], point[0] - BAY]
      ]
    );
  }
  addFacets(
    parts.altar.plain,
    [-1, -0.2, 0],
    [[6.8, 42.7, 2.45], NAVE_POINTS.ca, NAVE_POINTS.cc],
    [[6.8, 42.7, 2.45], NAVE_POINTS.cc, NAVE_POINTS.be, [7.2, 42.8, 0.9]],
    [[7.2, 42.8, 0.9], NAVE_POINTS.be, NAVE_POINTS.t2, [7.6, 43, 0]]
  );
  const meshes = [mesh, mesh2, mesh3].map((mesh) => clipMesh(mesh, CORNER_BAYS.miter));
  return { ...parts, inner: { plain: meshes[0], brick: meshes[1], dark: meshes[2] } };
};

const GLORY_WINDOW = {
  top: [0, 30.81, 49.84],
  wing: [1.35, 31.42, 50.44],
  mid: [0, 30.01, 50.17],
  knee: [0.68, 30, 50.35],
  side: [0.97, 29.83, 50.9],
  vee: [0, 28.37, 51],
  head: [
    [0.97, 29.83, 50.9],
    [1.35, 31.42, 50.44],
    [1.61, 31.1, 51],
    [2.11, 30.72, 51.2],
    [2.7, 30.62, 51.1],
    [3.3, 30.55, 50.95]
  ],
  gaps: [
    [0.05, 28.37, 51],
    [0.62, 28.38, 50.98],
    [1.15, 28.3, 51.02],
    [1.55, 28.2, 51.05],
    [2.05, 28.25, 51.12],
    [2.65, 28.5, 51.15],
    [3.3, 28.65, 51.1]
  ],
  tips: [
    [0.45, 28.12, 51.05],
    [0.94, 27.95, 51.1],
    [1.34, 27.74, 51.06],
    [1.78, 27.47, 50.9],
    [2.36, 27.95, 51.2],
    [3.05, 28.3, 51.2]
  ],
  wedge: [
    [3.3, 30.55, 50.95],
    [3.95, 30.4, 50.45],
    [4.41, 30.52, 50.5],
    [4, 28.4, 50.86],
    [3.3, 28.65, 51.1]
  ],
  turnFoot: [
    [4, 28.4, 50.86],
    [4.7, 28.5, 51.15],
    [5.3, 28.6, 51.15],
    [5.85, 28.75, 50.85],
    [6.2, 28.95, 50.35],
    [6.3, 29.1, 49.75],
    [6.08, 29.27, 49.17]
  ],
  turnHead: [
    [4.41, 30.52, 50.5],
    [4.75, 30.75, 50.62],
    [5.05, 31.1, 50.65],
    [5.35, 31.6, 50.55],
    [5.5, 32.11, 50.26],
    [5.7, 31.2, 50],
    [5.89, 30.48, 49.79]
  ]
} satisfies Literal;

const buildGloryWindow = (high: boolean) => {
  const mesh = createMesh();
  const { top, wing, mid, knee, side, vee, head, gaps, tips, wedge, turnFoot, turnHead } = GLORY_WINDOW;
  const point: Vec3 = [0, -0.25, -1];
  const point2: Vec3 = [-0.7, -0.25, -0.7];
  addFacets(
    mesh,
    point,
    [top, mid, knee],
    [top, knee, wing],
    [wing, knee, side],
    [knee, vee, side],
    [knee, mid, vee],
    [wedge[0], wedge[1], wedge[3], wedge[4]],
    [wedge[1], wedge[2], wedge[3]]
  );
  ruledSurface(mesh, [vee, ...gaps.slice(1)], [side, ...head.slice(1)], point, high ? 12 : 6, high ? 4 : 2);
  addTeeth(
    mesh,
    tips.map((tip, index): Vec3[] => [gaps[index], tip, gaps[index + 1]]),
    point,
    high
  );
  ruledSurface(mesh, turnFoot, turnHead, point2, high ? 18 : 6, high ? 5 : 2, 0.1);
  const rows = turnFoot.slice(1).map((point, index): Vec3[] => {
    const point2 = turnFoot[index];
    const point3 = normalize([point[2] - point2[2], 0, point2[0] - point[0]]);
    return [point2, add(add(mix3(point2, point, 0.5), [0, -0.5, 0]), point3, 0.08), point];
  });
  addTeeth(mesh, rows, point2, high);
  const points: Vec3[] = [...gaps.slice(0, 6), ...turnFoot.slice(0, 5)];
  ruledSurface(
    mesh,
    points.map((point) => add(point, [0, 0, 0.03])),
    points.map((point): Vec3 => [point[0], 29.35, GLORY_VAULT.z0]),
    [0, -1, 0.6],
    points.length - 1,
    1
  );
  return mesh;
};

const GLORY_VAULT = { z0: 51.35, z1: 53.6, x: 6.9, part: 1.9, z: 52, r: 0.32 };

const buildGloryVault = (high: boolean): { plain: Mesh; dark: Mesh; eyes: VaultEye[] } => {
  const plain = createMesh();
  const dark = createMesh();
  const { z0, z1, x, part, z, r } = GLORY_VAULT;
  const grid = high ? { step: 0.5, rings: 5 } : { step: 1.2, rings: 2 };
  const eyeAt = (x2: number): VaultEye => ({ at: [x2, z], r, top: VAULT_HEIGHTS.aisle - 0.2, fall: 0.3, rays: 0 });
  const eyeInner = eyeAt(0);
  const eyeOuter = eyeAt(HALF_BAY);
  const point = onVault(eyeInner, part - 0.42, 53);
  const point2 = onVault(eyeOuter, part + 0.42, 53);
  const point3: Vec3 = [2.12, 27.64, 54.2];
  const ridge = (z: number): Vec3 => [part, min(heightUnder(eyeInner, part, z), heightUnder(eyeOuter, part, z)), z];
  vaultSkin(
    plain,
    eyeInner,
    [[0, 29.35, z0], [part, 29.35, z0], ridge(52.5), point, [1.5, 28, z1 + 0.2], [0.9, 28.6, z1], [0, 28.3, z1]],
    DOWN,
    grid,
    [0, 0]
  );
  vaultSkin(
    plain,
    eyeOuter,
    [
      [x, 29.35, z0],
      [part, 29.35, z0],
      ridge(52.5),
      point2,
      [2.9, 28, z1 + 0.2],
      [4.6, 28.6, z1],
      [x, 28.5, z1],
      [x, 29.35, z0]
    ],
    DOWN,
    grid
  );
  addLampHood(plain, dark, point, ridge(52.5), point2, point3, high, 0.6);
  addFacets(plain, DOWN, [point, point3, [1.5, 28, z1 + 0.2]], [point2, point3, [2.9, 28, z1 + 0.2]]);
  return { plain, dark, eyes: [eyeInner, eyeOuter] };
};

export const buildClerestory = (model: Model) => {
  const { high } = model;
  const addAll = (material: Look, mesh: Mesh, places: Matrix4[]) => {
    for (const matrix of places) model.add(material, mesh, matrix);
  };
  if (!clerestoryEdge.length) {
    buildAisleVault(false, false);
  }
  const wall2 = buildHighWall(high);
  const places = VAULT_PLACES.filter((matrix) => abs(matrix.elements[14] - 52.5) > 0.1);
  const places2 = baysAt(52.5, -1, false);
  addAll(MATERIALS.concrete, wall2.plain, VAULT_PLACES);
  addAll(MATERIALS.clear, wall2.glass, VAULT_PLACES);
  addAll(MATERIALS.iron, wall2.iron, VAULT_PLACES);
  addAll(MATERIALS.dark, wall2.dark, VAULT_PLACES);
  addAll(MATERIALS.star, wall2.brick, VAULT_PLACES);
  addAll(MATERIALS.concrete, buildWindowFoot(high), places);
  const corner = buildCornerVault(high);
  const mesh = buildWindowFoot(high, vaultEdge(high, false)).join(wall2.plain);
  const mesh2 = clipMesh(buildWindowFoot(high, vaultEdge(high, true)).join(wall2.plain), CORNER_BAYS.miter);
  const places3 = [...CORNER_BAYS.places(false, false), ...CORNER_BAYS.places(false, true)] satisfies Literal;
  const places4 = [...CORNER_BAYS.places(true, false), ...CORNER_BAYS.places(true, true)] satisfies Literal;
  closeCorner(mesh, createMesh().join(wall2.plain).join(wall2.dark));
  addAll(MATERIALS.concrete, mesh, places3);
  addAll(MATERIALS.concrete, mesh2, places4);
  for (const [material, mesh] of [
    [MATERIALS.clear, wall2.glass],
    [MATERIALS.iron, wall2.iron],
    [MATERIALS.dark, wall2.dark],
    [MATERIALS.star, wall2.brick]
  ] satisfies Literal) {
    addAll(material, mesh, places3);
    addAll(material, clipMesh(mesh, CORNER_BAYS.miter), places4);
  }
  for (const [piece, places] of [
    [corner.near, [...CORNER_BAYS.places(false, false, [1]), ...CORNER_BAYS.places(false, true, [1])]],
    [corner.beside, CORNER_BAYS.places(false, true, [-1])],
    [corner.altar, CORNER_BAYS.places(false, false, [-1])],
    [corner.inner, places4]
  ] satisfies Literal) {
    addAll(MATERIALS.concrete, piece.plain, places);
    addAll(MATERIALS.star, piece.brick, places);
    addAll(MATERIALS.dark, piece.dark, places);
  }
  for (const [eye, outline, lid] of [
    [HIGH_EYES.s, [[1.5 * BAY, 1.5 * BAY]], MATERIALS.dark],
    [
      HIGH_EYES.t,
      [
        [1.5 * BAY, BAY + HIGH_EYES.t.at[0]],
        [BAY + HIGH_EYES.t.at[0], 1.5 * BAY]
      ],
      MATERIALS.concrete
    ]
  ] satisfies Literal) {
    const shaft = { wall: createMesh(), dark: createMesh() };
    const places = [1, -1].flatMap((side) =>
      [1, -1].flatMap((side2) => outline.map(([x, z2]) => placed(x * side, 0, z2 * side2)))
    );
    addEyeShaft(shaft, { ...eye, at: [0, 0], top: eye.top }, high);
    addAll(MATERIALS.star, shaft.wall, places);
    addAll(lid, shaft.dark, places);
  }
  const places5 = [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])];
  const mesh3 = createMesh();
  const vault = buildGloryVault(high);
  addWindowCrown(mesh3);
  const { wall, foot } = HIGH_WALL.ledge;
  [...clerestoryEdge]
    .sort((point, point2) => point2[2] - point[2])
    .forEach((point, index, points) => {
      const point2 = points[index - 1];
      if (point2) {
        addFacets(mesh3, [0.6, -1, 0], [[wall, foot, point2[2]], [wall, foot, point[2]], point, point2]);
      }
    });
  addAll(MATERIALS.concrete, mesh3, places2);
  addAll(MATERIALS.concrete, buildGloryWindow(high), places5);
  addAll(MATERIALS.concrete, vault.plain, places5);
  addAll(MATERIALS.dark, vault.dark, places5);
  vault.eyes.forEach((eye, index) => {
    const shaft = { wall: createMesh(), dark: createMesh() };
    addEyeShaft(shaft, eye, high);
    const places = index ? places5 : places5.slice(0, 1);
    addAll(MATERIALS.concrete, shaft.wall, places);
    addAll(MATERIALS.dark, shaft.dark, places);
  });
};
