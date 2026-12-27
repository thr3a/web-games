// 側廊の壁・回廊・説教壇。
import { Matrix4, Vector3 } from 'three';
import { createFoldedWall, type FoldedWall, INWARD } from '../foldedWall';
import { MATERIALS } from '../materials';
import { lerp, TAU, UP } from '../math';
import { createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import type { PictureName } from '../pictures';
import { BAY } from '../plan';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import {
  abs,
  bayMiddle,
  cos,
  DOOR_RECESS,
  eyeOutline,
  fixHeight,
  fixHeights,
  GALLERY,
  HIGH_WINDOWS,
  LOW_DOOR,
  PAIR_X,
  PI,
  ROSE_HOOD,
  round,
  sin,
  WALL_FACE,
  WALL_X
} from './aislePlan';
import {
  foldHighWindows,
  foldLoneWindow,
  foldRose,
  foldSideLights,
  foldWindowPair,
  glazeBay,
  PIER_POINTS
} from './aisleWindows';

export const tableAt = (table: number[][], s: number, column: number) => {
  const reach = abs(s);
  const next = Math.max(
    1,
    table.findIndex((values) => values[0] >= reach - 1e-9)
  );
  const share = (reach - table[next - 1][0]) / (table[next][0] - table[next - 1][0]);
  return lerp(table[next - 1][column], table[next][column], share);
};

export const smoothAt = (outline: (Vec2 | Vec3)[], s: number, column: number) => {
  const reach = Math.min(abs(s), outline[outline.length - 1][0]);
  const next = Math.max(
    1,
    outline.findIndex((row) => row[0] >= reach - 1e-9)
  );
  const rowAt = (i: number) => {
    if (i < 0) {
      return outline[1];
    }
    return i >= outline.length ? outline[outline.length - 2] : outline[i];
  };
  const spot = rowAt(next - 1);
  const spot2 = rowAt(next);
  const step = spot2[0] - spot[0];
  const share = (reach - spot[0]) / step;
  const slopeAt = (i: number) => {
    const before = rowAt(i - 1);
    const after = rowAt(i + 1);
    const span = (i + 1 >= outline.length ? 7.5 - after[0] : after[0]) - (i < 1 ? -before[0] : before[0]);
    return (after[column] - before[column]) / span;
  };
  const square = share * share;
  const cube = square * share;
  return (
    (2 * cube - 3 * square + 1) * spot[column] +
    (cube - 2 * square + share) * step * slopeAt(next - 1) +
    (3 * square - 2 * cube) * spot2[column] +
    (cube - square) * step * slopeAt(next)
  );
};

const twistedBar = (iron: Mesh, path: (share: number) => Vec3, turns: number, radius: number, steps: number) => {
  iron.sheet(4, steps, (around, along) => {
    const point = path(along);
    const point2 = path(Math.min(1, along + 0.01));
    const point3 = path(Math.max(0, along - 0.01));
    const vector = new Vector3(point2[0] - point3[0], point2[1] - point3[1], point2[2] - point3[2]).normalize();
    const vector2 = new Vector3(1, 0, 0).addScaledVector(vector, -vector.x).normalize();
    const vector3 = new Vector3().crossVectors(vector, vector2);
    const corner = round(around * 4) % 4;
    const angle = turns * PI * along + [0.22, PI - 0.22, PI + 0.22, -0.22][corner];
    const spot: Vec2 = [cos(angle) * radius, sin(angle) * radius];
    return [
      point[0] + vector2.x * spot[0] + vector3.x * spot[1],
      point[1] + vector2.y * spot[0] + vector3.y * spot[1],
      point[2] + vector2.z * spot[0] + vector3.z * spot[1]
    ];
  });
};

const buildDoorRecess = (
  recess: { from: number; to: number; x: number; far: number; sill?: number },
  _?: undefined
) => {
  const block = createMesh();
  const wall = createFoldedWall(WALL_X);
  const { from, to } = recess;
  const depthAt = (share: number) => WALL_X - lerp(recess.x, recess.far, share);
  const x = lerp(from, to, 0.52);
  const points = Object.values(PIER_POINTS);
  const middleX = WALL_X - 21.1;
  const y = 16.97;
  block.upright(
    [
      [WALL_X - 0.1, from],
      [recess.x, from],
      [recess.far, to],
      [WALL_X - 0.1, to]
    ],
    0,
    17.6
  );
  for (let i = 1; i < points.length; i++) {
    const point = points[i - 1];
    const point2 = points[i];
    const [point3, point4] = [point, point2].map(([, y]): Vec3 => [from + 0.02, y, 0.3]);
    wall.tri(point, point2, point3);
    wall.tri(point2, point4, point3);
  }
  const points2: Vec3[] = [
    [from - 0.75, 17.62, 0.3],
    [from - 0.3, 17.1, 0.3],
    [from - 0.16, 16.85, 0.62],
    [from - 0.02, 16.5, 0.36],
    [from - 0.02, 16.42, 0.8],
    [from - 0.02, 16.28, depthAt(0) + 0.02],
    [lerp(from, x, 0.5), 16.64, depthAt(0.26) + 0.01],
    [x - 0.16, 16.9, depthAt(0.43) + 0.02],
    [x, 16.8, depthAt(0.52) + 0.05],
    [x + 0.16, 16.9, depthAt(0.6) + 0.02],
    [lerp(x, to, 0.55), 16.62, depthAt(0.8) + 0.01],
    [to + 0.02, 16.34, depthAt(1) + 0.02],
    [to + 0.02, 16.55, 0.55],
    [to + 0.02, 16.6, 0.36],
    [to + 0.3, 16.95, 0.62],
    [to + 0.42, 17.1, 0.3],
    [to + 0.9, 17.62, 0.3]
  ];
  const last = points2.length - 1;
  const doorHead = (i: number, radius: number): Vec3 => {
    const angle = PI * (1 - i / last);
    return [x + cos(angle) * radius, y, middleX + sin(angle) * radius];
  };
  for (let i = 1; i <= last; i++) {
    wall.dim(
      i % 2 ? 0.82 : 0.55,
      [points2[i - 1], points2[i], doorHead(i - 1, 0.25)],
      [points2[i], doorHead(i, 0.25), doorHead(i - 1, 0.25)]
    );
  }
  return { block, folds: wall.skin };
};

const buildSideGallery = (high: boolean) => {
  const slab = createMesh();
  const iron = createMesh();
  const oak = createMesh();
  const low = createMesh();
  const dark = createMesh();
  const steps = high ? 28 : 12;
  const edgeAt = (z: number) => smoothAt(ROSE_HOOD, z, 1);
  const along = (share: number) => (share - 0.5) * BAY;
  const outline: Vec2[] = [
    [0.12, GALLERY.y],
    [0.12, GALLERY.low + 0.08],
    [0.06, GALLERY.low]
  ];
  slab.sheet(steps, 1, (share, lower) => {
    const [back, y] = outline[lower ? 0 : 1];
    return [edgeAt(along(share)) - back, y, along(share)];
  });
  slab.sheet(steps, 3, (share, share2) => {
    const edge = edgeAt(along(share)) - 0.12;
    return [lerp(WALL_X - 0.3, edge, share2), lerp(GALLERY.wall, GALLERY.low + 0.08, share2 * share2), along(share)];
  });
  slab.sheet(steps, 1, (share, share2) => [
    lerp(edgeAt(along(share)) - 0.12, WALL_X - 0.2, share2),
    GALLERY.y,
    along(share)
  ]);
  if (high) {
    twistedBar(iron, (share) => [edgeAt(along(share)), GALLERY.rail, along(share)], 13, 0.03, 78);
  } else {
    iron.sheet(
      4,
      12,
      (around, share) => {
        const angle = -around * TAU;
        return [edgeAt(along(share)) + cos(angle) * 0.022, GALLERY.rail + sin(angle) * 0.022, along(share)];
      },
      { uClosed: true }
    );
  }
  for (const [order, s] of [0.885, 3.04, 0, 1.573, 2.138, 2.62, 3.75].entries()) {
    for (const side of s && s < 3.7 ? [1, -1] : [1]) {
      const x = edgeAt(s);
      if (order < 2 && high) {
        twistedBar(iron, (share) => [x, lerp(GALLERY.y, GALLERY.rail, share), side * s], 3, 0.026, 12);
      } else if (s === 2.138 || s === 3.75) {
        iron.box(x - 0.022, x + 0.022, GALLERY.y, GALLERY.rail, side * s - 0.02, side * s + 0.02, 0, ['top', 'bottom']);
      } else {
        iron.rod([x, GALLERY.y, side * s], [x, GALLERY.rail, side * s], 0.011, 0.011, high ? 5 : 3);
      }
    }
  }
  for (const bar of GALLERY.bars) {
    iron.tube(
      Array.from(
        { length: (steps >> 1) + 1 },
        (_, index): Vec3 => [edgeAt(along(index / (steps >> 1))), bar, along(index / (steps >> 1))]
      ),
      0.008,
      3
    );
  }
  const benchDepth = (z: number) => 0.75 - 0.42 * sin((Math.min(2.9, abs(z)) / 2.9) * PI);
  const benchAlong = (share: number) => (share - 0.5) * 5.8;
  const benchHeight = (z: number) => 4.03 - 0.1 * sin((Math.min(2.9, abs(z)) / 2.9) * PI);
  const benchProfile = (z: number): Vec2[] => {
    const back = 0.27 + 0.12 * Math.max(0, (abs(z) - 2.42) / 0.48);
    return [
      [benchDepth(z) - 0.03, benchHeight(z) - 0.02],
      [benchDepth(z), benchHeight(z)],
      [benchDepth(z), 4.14],
      [benchDepth(z) - 0.02, 4.18],
      [benchDepth(z) - 0.07, 4.205],
      [back, fixHeight(lerp(4.13, 4.21, Math.min(1, abs(z) / 0.42)))]
    ];
  };
  slab.sheet(steps, 5, (share, around) => {
    const z = benchAlong(share);
    const [depth, y] = benchProfile(z)[round(around * 5)];
    return [WALL_X - depth, y, z];
  });
  low.sheet(steps, 2, (share, row) => {
    const z = benchAlong(share);
    return [WALL_X - benchDepth(z) + (row === 1 ? 0.03 : 0.1), row ? benchHeight(z) - 0.02 : GALLERY.y, z];
  });
  for (const side of [1, -1]) {
    const from = 0.16;
    const to = 2.74;
    const end = (which: number) => [side * from, side * to].sort((a, b) => a - b)[which];
    oak.box(WALL_X - 1.12, WALL_X - 0.76, GALLERY.seat - 0.045, GALLERY.seat, end(0), end(1));
    for (const share of [0.09, 0.91]) {
      const z = side * lerp(from, to, share);
      iron.box(WALL_X - 1.08, WALL_X - 0.8, GALLERY.y, GALLERY.seat - 0.045, z - 0.012, z + 0.012, 0, [
        'top',
        'bottom'
      ]);
    }
    iron.rod(
      [WALL_X - 1, GALLERY.seat - 0.08, side * lerp(from, to, 0.09)],
      [WALL_X - 1, GALLERY.seat - 0.17, (side * (from + to)) / 2],
      0.012,
      0.012,
      3
    );
    iron.rod(
      [WALL_X - 1, GALLERY.seat - 0.17, (side * (from + to)) / 2],
      [WALL_X - 1, GALLERY.seat - 0.08, side * lerp(from, to, 0.91)],
      0.012,
      0.012,
      3
    );
  }
  const near = -2.9;
  const far = 2.9;
  low.upright(
    [
      [WALL_X - 0.3, near],
      [WALL_X - 0.3, far]
    ],
    1.33,
    GALLERY.wall + 0.02
  );
  dark.upright(
    [
      [WALL_X - 0.36, near],
      [WALL_X - 0.36, far]
    ],
    0.42,
    1.33
  );
  for (const [x, y] of [
    [WALL_X - 0.306, 1.9],
    [WALL_X - 0.366, 0.88]
  ] satisfies Literal) {
    dark.upright(
      [
        [x, near],
        [x, far]
      ],
      y,
      y + 0.01
    );
  }
  dark.box(WALL_X - 0.38, WALL_X - 0.3, 1.3, 1.345, near, far, 0, ['bottom', '+x', '+z', '-z']);
  dark.box(WALL_X - 0.86, WALL_X - 0.36, 0.34, 0.42, near, far, 0, ['+x', '+z', '-z']);
  dark.box(WALL_X - 0.8, WALL_X - 0.36, 0, 0.34, near, far, 0, ['bottom', '+x', '+z', '-z']);
  return { slab, iron, oak, low, dark };
};

const buildPierPulpit = (high: boolean) => {
  const cast = createMesh();
  const low = createMesh();
  const door = createMesh();
  const iron = createMesh();
  const lamp = createMesh();
  const light = createMesh();
  const point: Vec3 = [-1, 0.2, 0];
  const point2: Vec3 = [20.72, 6.39, 0];
  const point3: Vec3 = [3.45, 4.06, 4.68];
  for (const side of [1, -1]) {
    const at = (x: number, y: number, x2: number): Vec3 => [x, y, side * x2];
    const point4 = at(22.05, 5.85, 0.79);
    const point5 = at(21.14, 5.63, 0.377);
    const point6 = at(21.1, 5.24, 0.18);
    const point7 = at(21.8, 5.24, 0.92);
    const point8 = at(21.8, 5.24, 0.66);
    const point9: Vec3 = [-1, 0, side * 0.6];
    cast.flat([point2, point4, [22.2, 5.77, 0]], UP);
    cast.flat([point2, point5, point6, [21.1, 5.24, 0]], point);
    cast.flat([point2, point4, point5], point9);
    cast.flat([point5, point4, point7], point9);
    cast.flat([point5, point7, point8], [-1, -0.4, side * 0.3]);
    cast.color([0.7, 0.7, 0.7]);
    cast.flat([point5, point8, point6], [-1, -0.6, 0]);
    cast.color([0.5, 0.5, 0.5]);
    cast.flat([point6, point8, [22.4, 5.24, side * 0.6], [22.4, 5.24, 0], [21.1, 5.24, 0]], [0, -1, 0]);
    cast.color([1, 1, 1]);
    cast.flat([point4, point7, [22.3, 5.24, side * 0.92]], [0, 0, side]);
    for (const [point3, point4, shift] of [
      [point2, point5, 0.012],
      [point5, point6, 0.018]
    ] satisfies Literal) {
      const shifted = (point: Vec3, shift: number): Vec3 => [point[0] - 0.012, point[1], point[2] + side * shift];
      cast.color([0.35, 0.35, 0.35]).flat([shifted(point3, 0), shifted(point4, -shift), shifted(point4, shift)], point);
    }
    cast.color([1, 1, 1]);
    const shaft = (grow: number): Vec2[] =>
      [
        [22.4, 0.6 - grow],
        [21.95 - grow * 0.4, 0.6 - grow],
        [21.8 - grow, 0.67 - grow * 0.4],
        [21.8 - grow, 0.81 + grow * 0.4],
        [21.95 - grow * 0.4, 0.92 + grow],
        [22.3, 0.92 + grow]
      ].map(([x, z]): Vec2 => [x, side * z]);
    cast.upright(shaft(0).slice(2), GALLERY.y, 5.24, { flip: side < 0 });
    cast.color([0.5, 0.5, 0.5]);
    cast.upright(shaft(0).slice(0, 3), GALLERY.y, 5.24, { flip: side < 0 });
    cast.color([0.4, 0.4, 0.4]);
    for (const joint of point3) {
      cast.upright(shaft(0.002), joint, joint + 0.012, { flip: side < 0 });
    }
    cast.color([1, 1, 1]);
    cast.color([0.55, 0.55, 0.55]);
    cast.flat(
      [
        [22.4, GALLERY.y, side * 0.6],
        [23.2, GALLERY.y, side * 0.6],
        [23.2, 5.24, side * 0.6],
        [22.4, 5.24, side * 0.6]
      ],
      [0, 0, -side]
    );
    cast.color([1, 1, 1]);
    low.upright(
      [
        [20.95, 0],
        [20.95, side * 0.18],
        [21.8, side * 0.85],
        [WALL_X - 0.3, side * 0.85]
      ],
      0,
      2.72,
      { flip: side < 0 }
    );
  }
  low.flat(
    [
      [WALL_X - 0.3, 0, -0.95],
      [WALL_X - 0.3, 0, 0.95],
      [WALL_X - 0.3, 2.9, 0.95],
      [WALL_X - 0.3, 2.9, -0.95]
    ],
    INWARD
  );
  const column = (scale: number): Vec2[] =>
    [
      [21.1, -0.1],
      [21.1, 0.1],
      [21.2, 0.18],
      [21.38, 0.18],
      [21.48, 0.1],
      [21.48, -0.1],
      [21.38, -0.18],
      [21.2, -0.18]
    ].map(([x, z]): Vec2 => [21.29 + (x - 21.29) * scale, z * scale]);
  cast.upright(column(1), GALLERY.y, 5.24, { closed: true });
  cast.color([0.4, 0.4, 0.4]);
  for (const joint of [...point3, 5.22]) {
    cast.upright(column(1.01), joint, joint + 0.012, { closed: true });
  }
  cast.color([1, 1, 1]);
  {
    const doorPoint = (share: number, y: number): Vec3 => {
      const x = lerp(21.8, 20.95, share);
      const z = lerp(0.85, 0.18, share);
      return [x - 0.00744, y, z + 0.00936];
    };
    door.flat([doorPoint(0.14, 0), doorPoint(0.88, 0), doorPoint(0.88, 2.05), doorPoint(0.14, 2.05)], [-0.62, 0, 0.78]);
    const railPoint = (share: number, y: number): Vec3 => {
      const [x, , z] = doorPoint(share, y);
      return [x - 0.62 * 0.02, y, z + 0.78 * 0.02];
    };
    const bars: Vec4[] = [
      ...[0.03, 0.55, 1.05, 1.55, 2.02].map((y): Vec4 => [0.14, y, 0.88, y]),
      ...[0.15, 0.51, 0.87].map((share): Vec4 => [share, 0.03, share, 2.02])
    ];
    for (const [share, y, share2, y2] of bars) {
      iron.rod(railPoint(share, y), railPoint(share2, y2), 0.014, 0.014, 4);
    }
    if (high) {
      for (const y of [0.29, 0.8, 1.3, 1.79]) {
        for (const share of [0.33, 0.69]) {
          for (const side of [1, -1]) {
            iron.tube(
              Array.from({ length: 9 }, (_, index): Vec3 => {
                const angle = (index / 8) * PI * 1.5;
                const curl = 0.17 - index * 0.013;
                return railPoint(
                  share + side * (0.085 - cos(angle) * curl * 0.55),
                  y + side * (sin(angle) * curl * 0.9 - 0.03)
                );
              }),
              0.008,
              3
            );
          }
        }
      }
    }
  }
  const x = 23.2;
  cast.flat(
    [
      [x, 4.64, -0.6],
      [x, 4.64, 0.6],
      [x, 5.24, 0.6],
      [x, 5.24, -0.6]
    ],
    INWARD
  );
  cast.flat(
    [
      [22.4, 5.24, -0.6],
      [22.4, 5.24, 0.6],
      [x, 5.24, 0.6],
      [x, 5.24, -0.6]
    ],
    [0, -1, 0]
  );
  cast.flat(
    [
      [WALL_X - 0.2, GALLERY.y, -0.6],
      [WALL_X - 0.2, GALLERY.y, 0.6],
      [x, GALLERY.y, 0.6],
      [x, GALLERY.y, -0.6]
    ],
    [0, 1, 0]
  );
  door.flat(
    [
      [x, GALLERY.y, -0.6],
      [x, GALLERY.y, 0.6],
      [x, 4.64, 0.6],
      [x, 4.64, -0.6]
    ],
    INWARD
  );
  light.flat(
    [
      [x - 0.02, 3.2, 0.06],
      [x - 0.02, 3.2, 0.31],
      [x - 0.02, 4.4, 0.31],
      [x - 0.02, 4.4, 0.06]
    ],
    INWARD
  );
  lamp.box(21.72, 21.92, 6, 6.07, -0.14, 0.14, 0, ['bottom']);
  return { cast, low, door, iron, lamp, light };
};

const buildWallLamp = (high: boolean) => {
  const post = createMesh();
  const light = createMesh();
  const x = WALL_FACE - 1.2;
  const y = 26.58;
  post.lathe(
    x,
    0,
    0,
    [
      [0.11, 23.95],
      [0.11, 24.4],
      [0.25, 24.36],
      [0.2, 24.75],
      [0.18, 25.1],
      [0.21, 25.5],
      [0.26, 25.95],
      [0.09, 25.85],
      [0.09, 26.6]
    ],
    high ? 10 : 6,
    true
  );
  const starOutline = (points: number, inner: number, outer: number): Vec2[] =>
    Array.from({ length: points * 2 }, (_, index): Vec2 => {
      const angle = (index / (points * 2)) * TAU + TAU / 4;
      return [cos(angle) * (index % 2 ? inner : outer), sin(angle) * (index % 2 ? inner : outer)];
    });
  const cosine = cos(0.7);
  const sine = sin(0.7);
  const facing = (out: number) =>
    new Matrix4()
      .makeBasis(new Vector3(0, 0, 1), new Vector3(-sine, cosine, 0), new Vector3(-cosine, -sine, 0))
      .setPosition(WALL_FACE - 1.32 + out * cosine, y + out * sine, 0);
  post.board(starOutline(6, 0.38, 0.52), [], 0.2, facing(0.2));
  post.board(starOutline(8, 0.2, 0.31), [], 0.04, facing(0.06));
  light.ball([WALL_FACE - 1.32, y, 0], 0.12, 0.16, 0.16, high ? 10 : 6);
  return { post, light };
};

export const buildAisles = (model: Model) => {
  const { high } = model;
  const spot: Vec2 = [1, -1];
  const places = (positions: number[], mirrored = false) =>
    spot.flatMap((x) => positions.map((z) => placed(0, 0, z, 0, [x, 1, mirrored ? -1 : 1])));
  const mirroredWall = (build: (wall: FoldedWall) => void, x = WALL_X) => {
    const half = createFoldedWall(x);
    const wall = createFoldedWall(x);
    build(half);
    for (const place of [undefined, placed(0, 0, 0, 0, [1, 1, -1])]) {
      wall.skin.join(half.skin, place);
      wall.iron.join(half.iron, place);
    }
    return wall;
  };
  const addWall = (wall: FoldedWall, places: Matrix4[]) => {
    model.many(MATERIALS.fold, fixHeights(wall.skin), places);
    fixHeights(wall.iron);
    for (const matrix of places) {
      model.add(MATERIALS.iron, wall.iron, matrix);
    }
  };
  const lowBays = [2, 3, 4, 5].map(bayMiddle);
  const positions = [...lowBays, bayMiddle(6)];
  const positions2: Vec3 = [22.5, 30, 37.5];
  const wall = mirroredWall((wall) => foldWindowPair(wall, 0, high));
  foldRose(wall, high);
  for (const side of [1, -1]) {
    wall.bar(side * PAIR_X - 0.21, side * PAIR_X + 0.21, 10.643, 10.677);
  }
  addWall(wall, places(positions));
  addWall(
    mirroredWall((wall) => foldWindowPair(wall, 1, high)),
    places(lowBays)
  );
  const sideLights = createFoldedWall(WALL_X);
  foldSideLights(sideLights, high);
  addWall(sideLights, places(positions2));
  const highWindows = mirroredWall((wall) => {
    foldHighWindows(wall, high);
    for (const s of HIGH_WINDOWS.at) {
      wall.bar(s - 0.23, s + 0.23, HIGH_WINDOWS.bar - 0.017, HIGH_WINDOWS.bar + 0.017);
    }
    wall.bar(0.375, 0.41, 25.55, 27.96);
  }, WALL_FACE);
  {
    const steps = high ? 32 : 16;
    highWindows.band(eyeOutline(0, steps), eyeOutline(0.02, steps));
    for (const bar of HIGH_WINDOWS.eye.bars) {
      highWindows.bar(-0.66, 0.66, bar - 0.018, bar + 0.018);
    }
  }
  addWall(highWindows, places(positions));
  const loneWindow = createFoldedWall(WALL_FACE);
  foldLoneWindow(loneWindow, high);
  addWall(loneWindow, places([22.5, 30, 37.5, 45, 52.5]));
  const endStrip = createFoldedWall(WALL_FACE);
  const points: Vec3[] = [
    [2.65, 20.7, 0.4],
    [2.65, 23.55, 0.46],
    [2.65, 24.5, 0.5],
    [2.65, 25.9, 0.12],
    [2.65, 27.4, 0.38],
    [2.65, 30.4, 0.36]
  ];
  points.slice(1).forEach((point, index) => {
    const point2 = points[index];
    const [point3, point4] = [point2, point].map(([, y]): Vec3 => [3.95, y, 0.36]);
    endStrip.tri(point2, point, point3);
    endStrip.tri(point, point4, point3);
  });
  model.many(MATERIALS.fold, endStrip.skin, places([bayMiddle(2)], true));
  const { post, light } = buildWallLamp(high);
  model.many(MATERIALS.bronze, post, places([22.5, 30, 37.5, 45]));
  model.many(MATERIALS.lamp, light, places([22.5, 30, 37.5, 45]));
  for (const [recess, places2] of [
    [DOOR_RECESS, places([bayMiddle(5)])],
    [LOW_DOOR, places([bayMiddle(2)], true)]
  ] satisfies Literal) {
    const door = buildDoorRecess(recess);
    model.many(MATERIALS.ashlar, door.block, places2);
    model.many(MATERIALS.fold, fixHeights(door.folds), places2);
  }
  const darkMesh = createMesh();
  darkMesh.upright(
    [
      [WALL_X + 0.75, 15.05],
      [WALL_X + 0.75, 52.9]
    ],
    0,
    31
  );
  for (const matrix of places([0])) {
    model.add(MATERIALS.dark, darkMesh, matrix);
  }
  const concreteMesh = createMesh();
  concreteMesh.upright(
    [
      [WALL_X - 0.31, 2.84],
      [WALL_X - 0.31, 3.3]
    ],
    0,
    4.5
  );
  const x = ROSE_HOOD[ROSE_HOOD.length - 1][1] - 0.12;
  concreteMesh.flat(
    [
      [x, GALLERY.y, 3.75],
      [x, GALLERY.low + 0.08, 3.75],
      ...Array.from({ length: 6 }, (_, index): Vec3 => {
        const share = 1 - index / 5;
        return [lerp(WALL_X - 0.3, x + 0.06, share), lerp(GALLERY.wall, GALLERY.low, share * share), 3.75];
      }),
      [WALL_X - 0.3, GALLERY.y, 3.75]
    ],
    [0, 0, 1]
  );
  model.many(MATERIALS.concrete, concreteMesh, [...places([bayMiddle(5)]), ...places([bayMiddle(2)], true)]);
  const ashlarMesh = createMesh();
  const spot2: Vec2 = [bayMiddle(5) + DOOR_RECESS.to, 52.4];
  ashlarMesh.upright(
    [
      [DOOR_RECESS.far, spot2[0]],
      [DOOR_RECESS.far, spot2[1]]
    ],
    0,
    DOOR_RECESS.sill - 0.03
  );
  ashlarMesh.sheet(1, 3, (share, share2) => {
    const [x, y] = [
      [DOOR_RECESS.far, DOOR_RECESS.sill - 0.03],
      [DOOR_RECESS.far + 0.03, DOOR_RECESS.sill],
      [WALL_X - 0.42, 9.5],
      [WALL_X - 0.2, 9.56]
    ][round(share2 * 3)];
    return [x, y, lerp(spot2[0], spot2[1], share)];
  });
  model.many(MATERIALS.ashlar, ashlarMesh, places([0]));
  const endWall = createFoldedWall(WALL_X);
  const points2 = Object.values(PIER_POINTS);
  for (const side of [1, -1]) {
    for (let i = 8; i < points2.length; i++) {
      const [point, point2] = [points2[i - 1], points2[i]].map(([x, y, z]): Vec3 => [side * x, y, z]);
      const [point3, point4] = [point, point2].map(([, y, z]): Vec3 => [side * 3.7, y, z]);
      if (i !== 8) {
        endWall.tri(point, point2, point3);
        endWall.tri(point2, point4, point3);
      }
    }
  }
  model.many(MATERIALS.fold, fixHeights(endWall.skin), places([bayMiddle(6)]));
  const gallery = buildSideGallery(high);
  const pulpit = buildPierPulpit(high);
  for (const matrix of places(lowBays)) {
    model.add(MATERIALS.iron, gallery.iron, matrix);
  }
  for (const matrix of places(positions2)) {
    model.add(MATERIALS.iron, pulpit.iron, matrix);
  }
  model.many(MATERIALS.concrete, gallery.slab, places(lowBays));
  model.many(MATERIALS.oak, gallery.oak, places(lowBays));
  model.many(MATERIALS.dressed, gallery.low, places(lowBays));
  model.many(MATERIALS.granite, gallery.dark, places(lowBays));
  model.many(MATERIALS.fold, pulpit.cast, places(positions2));
  model.many(MATERIALS.dressed, pulpit.low, places(positions2));
  model.many(MATERIALS.dark, pulpit.door, places(positions2));
  model.many(MATERIALS.lamp, pulpit.lamp, places(positions2));
  model.many(MATERIALS.clear, pulpit.light, places(positions2));
  const panes = new Map<string, Mesh>();
  const paneMesh = (picture: PictureName) => {
    const mesh = panes.get(picture) ?? createMesh();
    panes.set(picture, mesh);
    return mesh;
  };
  for (const side of spot) {
    for (const bay of [2, 3, 4, 5, 6]) {
      glazeBay(paneMesh, bay, side, high);
    }
  }
  for (const [picture, qMesh] of panes) {
    model.add(MATERIALS[picture], qMesh);
  }
};
