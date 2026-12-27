// 側廊の上の聖歌隊席。

import { createFoldedWall } from '../foldedWall';
import { MATERIALS } from '../materials';
import { DOWN, lerp, mix3, smoothstep, TAU } from '../math';
import { createMesh, type Mesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import { BAY } from '../plan';
import type { Vec2, Vec3, Vec4 } from '../types';
import { abs, bayMiddle, cos, LEDGE_OVER, LEDGE_UNDER, PI, round, sin, WALL_X } from './aislePlan';
import { smoothAt, tableAt } from './aisles';

const LEDGE_DEPTHS = [15.16, 16.3, 18.4, 20.4, 21.3, 22.24];

const LEDGE_HEIGHTS = [
  [0, 13.45, 13.22, 14.95, 16.95, 17.85, 18.9],
  [0.8, 13.12, 13.11, 15.05, 16.85, 17.75, 18.75],
  [1.526, 13.45, 13.26, 14.75, 16.6, 17.5, 18.58],
  [2.4, 13.02, 13.07, 14.85, 16.45, 17.25, 18.25],
  [3.08, 12.72, 12.78, 14.5, 16.2, 16.95, 17.8],
  [3.75, 12.86, 12.85, 14.6, 16.1, 16.9, 17.2]
];

const STANDS = { x: 15.5, y: 15.6, tread: 0.64, rise: 0.575, rows: 11 };

// 柱頭の輪。joint の段には石の継ぎ目が入る
const CAPITAL_RINGS: { y: number[]; at: Vec2[]; joint?: boolean }[] = [
  {
    y: [14],
    at: [
      [-0.62, 0],
      [-0.4, 0.4],
      [0, 0.51],
      [0.4, 0.38],
      [0.52, 0]
    ]
  },
  {
    y: [16.2],
    at: [
      [-0.62, 0],
      [-0.4, 0.4],
      [0, 0.51],
      [0.4, 0.38],
      [0.52, 0]
    ],
    joint: true
  },
  {
    y: [18.05],
    at: [
      [-0.85, 0],
      [-0.52, 0.38],
      [-0.23, 0.72],
      [0.45, 0.68],
      [0.55, 0]
    ],
    joint: true
  },
  {
    y: [19, 18.85, 18.7, 19.45, 19.4],
    at: [
      [-0.82, 0],
      [-0.52, 0.45],
      [-0.24, 0.86],
      [0.5, 0.86],
      [0.58, 0]
    ]
  },
  {
    y: [19.95],
    at: [
      [-0.79, 0],
      [-0.54, 0.36],
      [-0.3, 0.7],
      [0.46, 0.72],
      [0.55, 0]
    ],
    joint: true
  },
  {
    y: [21.8],
    at: [
      [-0.8, 0],
      [-0.8, 0.34],
      [-0.8, 0.66],
      [0.5, 0.76],
      [0.5, 0]
    ]
  }
];

const buildLedgeCapital = (high: boolean) => {
  const mesh = createMesh();
  const corner = (index: number, place: number, lift = 0, inset = 0): Vec3 => {
    const { y, at } = CAPITAL_RINGS[index];
    const [x, z] = at[place];
    return [15 + x * (1 - inset), (y[place] ?? y[0]) + lift, z * (1 - inset)];
  };
  const mirroredSheet = (columns: number, rows: number, surface: (share: number, up: number) => Vec3) => {
    mesh.sheet(columns, rows, surface);
    mesh.sheet(
      columns,
      rows,
      (across, up) => {
        const [x, y, z] = surface(across, up);
        return [x, y, -z];
      },
      { flip: true }
    );
  };
  const jointHalf = 0.0045;
  const facet = (from: number, to: number, rings: number[]) => {
    const last = rings.length - 1;
    mirroredSheet(high ? 4 : 1, last * (high ? 4 : 1), (share, up) => {
      const at = up * last;
      const ring = Math.min(last - 1, Math.floor(at + 1e-9));
      const onEdge = (corner2: number): Vec3 =>
        mix3(
          corner(rings[ring], corner2, ring ? 0 : CAPITAL_RINGS[rings[ring]].joint ? jointHalf : 0),
          corner(rings[ring + 1], corner2, ring === last - 1 && CAPITAL_RINGS[rings[ring + 1]].joint ? -jointHalf : 0),
          at - ring
        );
      return mix3(onEdge(from), onEdge(to), share);
    });
  };
  for (const [from, to] of [0, 1, 2, 3].map((index): Vec2 => [index, index + 1])) {
    facet(from, to, [0, 1]);
    facet(from, to, [1, 2]);
  }
  for (const [from, to] of [
    [0, 2],
    [2, 3],
    [3, 4]
  ]) {
    facet(from, to, [2, 3, 4]);
    facet(from, to, [4, 5]);
  }
  CAPITAL_RINGS.forEach(({ joint, at }, index) => {
    if (joint) {
      for (let i = 1; i < at.length; i++) {
        mirroredSheet(1, 2, (share, up) => {
          const row = round(up * 2);
          return mix3(
            corner(index, i - 1, (row - 1) * jointHalf, row === 1 ? 0.025 : 0),
            corner(index, i, (row - 1) * jointHalf, row === 1 ? 0.025 : 0),
            share
          );
        });
      }
    }
  });
  mesh.level(
    [0, 2, 3, 3, 2].map((place, index): Vec2 => {
      const [x, , z] = corner(5, place);
      return [x, index > 2 ? -z : z];
    }),
    21.8
  );
  return mesh;
};

const buildLedgeBracket = (high: boolean) => {
  const mesh = createMesh();
  const sections: Vec4[] = [
    [20.35, 19.3, 2.74, 0.245],
    [20.35, 22, 2.65, 0.235],
    [20.35, 27, 2.47, 0.225],
    [20.35, 27.35, 2.46, 0.25],
    [20.35, 27.7, 2.45, 0.21],
    [20.4, 29.2, 2.4, 0.27],
    [20.45, 30.3, 2.36, 0.46]
  ];
  const sides = 8;
  for (let i = 1; i < sections.length; i++) {
    if (!high && (i === 3 || i === 4)) continue;
    const lower = sections[!high && i === 5 ? 2 : i - 1];
    const upper = sections[i];
    for (let j = 0; j < sides; j++) {
      const corner = ([x, y, z, radius]: Vec4, side: number): Vec3 => {
        const angle = (Math.floor(side / 2) * TAU) / 4 + (side % 2 ? 0.52 : -0.52);
        return [x + cos(angle) * radius, y, z + sin(angle) * radius];
      };
      const angle = (Math.floor(j / 2) * TAU) / 4 + (j % 2 ? TAU / 8 : 0);
      mesh.flat(
        [corner(lower, j), corner(lower, j + 1), corner(upper, j + 1), corner(upper, j)],
        [cos(angle), 0, sin(angle)]
      );
    }
  }
  return mesh.join(createMesh().join(mesh), placed(0, 0, 0, 0, [1, 1, -1]));
};

export const buildGalleries = (model: Model) => {
  const { high } = model;
  const spot: Vec2 = [1, -1];
  const positions = [2, 3, 4, 5, 6].map(bayMiddle);
  const places = (positions: number[]) => spot.flatMap((x) => positions.map((z) => placed(0, 0, z, 0, [x, 1, 1])));
  const galleryMesh = createMesh();
  const mesh = createMesh();
  const points: Vec3[] = [
    [0, 0.14, 0.5],
    [0.81, 0.1, 0.5],
    [1.5, 0.16, 0.5],
    [3.08, -0.2, 0.48],
    [3.75, -0.34, 0.53]
  ];
  const underEdge = (part: number, share: number): Vec3 => {
    const values = LEDGE_UNDER[part];
    const values2 = LEDGE_UNDER[part + 1];
    const share2 = part === 1 ? sin((share * PI) / 2) : part === 2 ? 1 - cos((share * PI) / 2) ** 1.2 : share;
    const sag = [0.09, 0, 0, 0.04][part] * sin(share * PI);
    return [
      lerp(values[1], values2[1], share2),
      lerp(values[2], values2[2], share2) - sag,
      lerp(values[0], values2[0], share)
    ];
  };
  const overEdge = (part: number, share: number): Vec3 => {
    const values = LEDGE_UNDER[part];
    const values2 = LEDGE_UNDER[part + 1];
    const swell = [0.05, 0.06, 0.1, 0.05][part] * sin(share * PI);
    return [
      lerp(values[3], values2[3], share),
      lerp(values[4], values2[4], share) + swell,
      lerp(values[0], values2[0], share)
    ];
  };
  const lip = 0.16;
  for (let i = 0; i < 4; i++) {
    const columns = high ? [6, 6, 12, 4][i] : [2, 2, 4, 2][i];
    const surface = (share: number, across: number): Vec3 => {
      const bulge = lerp(points[i][1], points[i + 1][1], share);
      const crease = lerp(points[i][2], points[i + 1][2], share);
      const point = mix3(
        overEdge(i, share),
        underEdge(i, share),
        across < 0.5 ? across * 2 * crease : lerp(crease, 1, across * 2 - 1)
      );
      const share2 = i === 3 ? 1 : i === 2 ? smoothstep(0.55, 1, share) : 0;
      return [point[0] + bulge * lerp(sin(across * PI), 1 - abs(across * 2 - 1), share2), point[1], point[2]];
    };
    if (i === 3) {
      mesh.sheet(columns, 1, (along, across) => surface(along, across / 2));
      mesh.sheet(columns, 1, (along, across) => surface(along, 0.5 + across / 2));
    } else {
      mesh.sheet(columns, high ? 8 : 4, surface);
    }
    mesh.sheet(columns, 1, (along, across) => {
      const point = underEdge(i, along);
      return [point[0] + across * lip, point[1], point[2]];
    });
    mesh.sheet(columns, 1, (along, share) => {
      const point = underEdge(i, along);
      return [point[0] + lip, lerp(point[1], 14.02, share), point[2]];
    });
  }
  const underside = (from: number, depth: number): Vec3 => {
    const next = Math.max(
      1,
      LEDGE_DEPTHS.findIndex((depth2) => depth2 >= depth - 1e-6)
    );
    const share = (depth - LEDGE_DEPTHS[next - 1]) / (LEDGE_DEPTHS[next] - LEDGE_DEPTHS[next - 1]);
    return [depth, lerp(tableAt(LEDGE_HEIGHTS, from, next), tableAt(LEDGE_HEIGHTS, from, next + 1), share), from];
  };
  const facet = (...points: Vec3[]) => mesh.flat(points, [0, -1, 0]);
  const values = LEDGE_HEIGHTS.map((values) => values[0]);
  const frontPoint = (z: number): Vec3 => {
    const reach = abs(z);
    const part = Math.min(
      3,
      LEDGE_UNDER.findIndex((_, index) => index < 4 && reach <= LEDGE_UNDER[index + 1][0] + 1e-6)
    );
    const point = overEdge(part, (reach - LEDGE_UNDER[part][0]) / (LEDGE_UNDER[part + 1][0] - LEDGE_UNDER[part][0]));
    return [point[0], point[1], z];
  };
  const lampHollow = (from: number, to: number, x: number) => {
    const wall = createFoldedWall(0, [0, -1, 0]);
    wall.at = ([x, y, z]) => [y, z, x];
    const toWall = ([x, y, z]: Vec3): Vec3 => [z, x, y];
    const edge = (from: number, depth: number): Vec3 => {
      const [x, y] = underside(abs(from), depth);
      return toWall([x, y, from]);
    };
    const steps = high ? 6 : 2;
    const points: Vec3[] = [
      ...Array.from({ length: steps + 1 }, (_, index) => toWall(frontPoint(lerp(from, to, index / steps)))),
      edge(to, 15.16),
      edge(to, 16.3),
      edge(x, 16.3),
      edge(from, 16.3),
      edge(from, 15.16)
    ];
    const length = high ? 24 : 8;
    const points2 = ring(x, 15.16, 0.21, 0.21, length).map(([x, y]): Vec3 => [x, y, 13.45]);
    if (high) {
      const points3 = Array.from({ length }, (_, index): Vec3 => {
        const angle = ((index + 0.5) / length) * TAU;
        const out = index % 2 ? 0.66 : 0.4;
        return [
          x + cos(angle) * out,
          15.16 + sin(angle) * out * (sin(angle) < 0 ? 0.72 : 1),
          13.45 - out * (index % 2 ? 0.3 : -0.06)
        ];
      });
      wall.ring(points3, points2, [x, 15.16]);
      wall.ring(points, points3, [x, 15.16]);
    } else {
      wall.ring(points, points2, [x, 15.16]);
    }
    return wall.skin;
  };
  mesh.join(lampHollow(0.8, 2.4, 1.526));
  galleryMesh.join(lampHollow(-0.8, 0.8, 0));
  for (const [from, to] of values.slice(1).map((to, index): Vec2 => [values[index], to])) {
    if (from >= 2.4) {
      const middle = (from + to) / 2;
      facet(frontPoint(from), frontPoint(middle), underside(from, 15.16));
      facet(frontPoint(middle), frontPoint(to), underside(to, 15.16));
      facet(frontPoint(middle), underside(to, 15.16), underside(from, 15.16));
      facet(underside(from, 15.16), underside(to, 15.16), underside(to, 16.3));
      facet(underside(from, 15.16), underside(to, 16.3), underside(from, 16.3));
    }
    for (let i = 1; i < LEDGE_DEPTHS.length - 1; i++) {
      const point = underside(from, LEDGE_DEPTHS[i]);
      const point2 = underside(to, LEDGE_DEPTHS[i]);
      const point3 = underside(to, LEDGE_DEPTHS[i + 1]);
      const point4 = underside(from, LEDGE_DEPTHS[i + 1]);
      if (high && i < 4) {
        const point5 = mix3(mix3(point, point3, 0.5), mix3(point2, point4, 0.5), 0.5);
        const point6: Vec3 = [point5[0], point5[1] + (values.indexOf(from) % 2 ? 0.14 : -0.12), point5[2]];
        facet(point, point2, point6);
        facet(point2, point3, point6);
        facet(point3, point4, point6);
        facet(point4, point, point6);
      } else {
        if (values.indexOf(from) % 2) {
          facet(point, point2, point3);
          facet(point, point3, point4);
        } else {
          facet(point, point2, point4);
          facet(point2, point3, point4);
        }
      }
    }
  }
  for (const place of [undefined, placed(0, 0, 0, 0, [1, 1, -1])]) {
    galleryMesh.join(mesh, place);
  }
  const { x, y, tread, rise, rows } = STANDS;
  const stepHeight = (row: number) => y - 0.82 + rise * row;
  const concreteMesh = createMesh();
  concreteMesh.level(
    [
      [13.8, -3.75],
      [x - 0.3, -3.75],
      [x - 0.3, 3.75],
      [13.8, 3.75]
    ],
    14.02
  );
  for (let i = 0; i < rows; i++) {
    const front = x - 0.3 + tread * i;
    const back = i === rows - 1 ? WALL_X - 0.2 : x - 0.3 + tread * (i + 1);
    const below = i ? stepHeight(i - 1) : 14.02;
    concreteMesh.upright(
      [
        [front, -3.75],
        [front, 3.75]
      ],
      below,
      stepHeight(i)
    );
    concreteMesh.level(
      [
        [front, -3.75],
        [back, -3.75],
        [back, 3.75],
        [front, 3.75]
      ],
      stepHeight(i)
    );
  }
  model.many(MATERIALS.gallery, galleryMesh, places(positions));
  model.many(MATERIALS.concrete, concreteMesh, places(positions));
  model.many(MATERIALS.knot, buildLedgeCapital(high), places([22.5, 30, 37.5, 45]));
  model.many(MATERIALS.knot, buildLedgeBracket(high), places(positions));
  const oakMesh = createMesh();
  const ironMesh = createMesh();
  for (let i = 0; i < rows; i++) {
    const half = i === rows - 1 ? 2.06 : i > 6 ? 2.3 : 3;
    const y2 = stepHeight(i);
    const x2 = x + tread * i;
    oakMesh.box(
      x2 - 0.022,
      x2 + 0.015,
      y + rise * i - 0.032,
      y + rise * i,
      -half,
      half,
      0,
      high ? [] : ['bottom', '+x']
    );
    ironMesh.box(x2 - 0.02, x2 + 0.01, y + rise * i - 0.1, y + rise * i - 0.036, -half, half, 0, [
      'top',
      '+x',
      '+z',
      '-z'
    ]);
    ironMesh.box(x2 - 0.36, x2 - 0.05, y2 + 0.37, y2 + 0.41, -half + 0.03, half - 0.03, 0, ['top', '+x']);
    for (const [from, to] of high
      ? [
          [0.38, 0.3],
          [0.26, 0.18],
          [0.14, 0.06]
        ]
      : [[0.38, 0.06]]) {
      oakMesh.box(x2 - from, x2 - to, y2 + 0.41, y2 + 0.45, -half, half, 0, high ? [] : ['+x']);
    }
    for (const share of high ? [-0.94, -0.33, 0.33, 0.94] : [-0.94, 0.94]) {
      ironMesh.box(x2 - 0.03, x2 + 0.03, y2, y2 + 0.8, share * half - 0.02, share * half + 0.02, 0, ['top', 'bottom']);
    }
  }
  model.many(MATERIALS.oak, oakMesh, places(positions));
  const steelMesh = createMesh();
  const whiteMesh = createMesh();
  const sheerMesh = createMesh();
  const steps = high ? 40 : 16;
  const railPoint = (z: number): Vec3 => [
    smoothAt(LEDGE_OVER, z, 1),
    smoothAt(LEDGE_OVER, z, 2) + 0.035 * Math.max(0, 1 - abs(z) / 0.4),
    z
  ];
  ironMesh.tube(
    Array.from({ length: steps + 1 }, (_, index) => railPoint((index / steps - 0.5) * BAY)),
    0.026,
    high ? 7 : 4
  );
  steelMesh.sheet(steps, 1, (along, up) => {
    const point = railPoint((along - 0.5) * BAY);
    return [point[0] - 0.012, point[1] - 0.05 + up * 0.03, point[2]];
  });
  const footPoint = (z: number): Vec3 => {
    const reach = abs(z);
    const part = Math.min(
      3,
      LEDGE_UNDER.findIndex((_, index) => index < 4 && reach <= LEDGE_UNDER[index + 1][0] + 1e-6)
    );
    const point = underEdge(part, (reach - LEDGE_UNDER[part][0]) / (LEDGE_UNDER[part + 1][0] - LEDGE_UNDER[part][0]));
    return [point[0], point[1], z];
  };
  const values2 = [-3.75, -2.3, -1.5, -0.77, 0, 0.77, 1.5, 2.3, 3.75];
  for (let i = 1; i < values2.length; i++) {
    const from = values2[i - 1] + 0.008;
    const to = values2[i] - 0.008;
    sheerMesh.sheet(high ? 4 : 1, 1, (share, up) => {
      const z = lerp(from, to, share);
      const point = railPoint(z);
      return [point[0] + 0.01, up ? point[1] - 0.05 : footPoint(z)[1] - 0.03, z];
    });
  }
  for (const z of [1.5, -1.5]) {
    const point = footPoint(z);
    const point2 = railPoint(z);
    steelMesh.box(point2[0] - 0.012, point2[0] + 0.012, point[1] - 0.02, point2[1], z - 0.014, z + 0.014, 0, [
      'top',
      'bottom'
    ]);
    steelMesh.box(point2[0] - 0.022, point2[0] + 0.022, point2[1] - 0.2, point2[1] - 0.165, z - 0.075, z + 0.075);
  }
  for (const z of [-0.03, 0.03]) {
    const point = railPoint(0);
    steelMesh.box(point[0] - 0.012, point[0] + 0.012, footPoint(0)[1] - 0.02, point[1], z - 0.012, z + 0.012, 0, [
      'top',
      'bottom'
    ]);
  }
  if (high) {
    for (const z of [0.68, 0.86, 2.2, 2.4]) {
      for (const side of [1, -1]) {
        const point = railPoint(side * z);
        steelMesh.box(
          point[0] - 0.02,
          point[0] + 0.02,
          point[1] - 0.07,
          point[1] - 0.025,
          side * z - 0.03,
          side * z + 0.03
        );
      }
    }
  }
  {
    const clock = (x: number, radius: number): Vec3[] =>
      ring(0, 15.65, radius, radius, high ? 20 : 10).map(([z, y]): Vec3 => [x, y, z]);
    whiteMesh.box(13.95 - 0.035, 13.95 + 0.035, 15.52, 16.42, -0.037, 0.037, 0, ['bottom']);
    whiteMesh.box(13.95 - 0.035, 13.95 + 0.035, 16.17, 16.3, -0.255, 0.255);
    whiteMesh.box(13.95 - 0.045, 13.95 + 0.045, 16.14, 16.33, -0.13, -0.045);
    whiteMesh.box(13.95 - 0.045, 13.95 + 0.045, 16.14, 16.33, 0.045, 0.13);
    whiteMesh.flat(clock(13.95 - 0.09, 0.14), [-1, 0, 0]);
    clock(13.95 - 0.09, 0.14).forEach((point, index, points) => {
      const point2 = points[(index + 1) % points.length];
      const point3: Vec3 = [0, (point[1] + point2[1]) / 2 - 15.65, (point[2] + point2[2]) / 2];
      whiteMesh.flat([point, point2, [13.95 - 0.04, point2[1], point2[2]], [13.95 - 0.04, point[1], point[2]]], point3);
    });
    ironMesh.box(13.95 - 0.05, 13.95 + 0.05, 15.36, 15.53, -0.055, 0.055, 0, ['bottom']);
    steelMesh.rod([13.95, 16.42, 0], [13.95, 16.86, 0], 0.012, 0.012, 5);
    steelMesh.ball([13.95, 16.88, 0], 0.03, 0.03, 0.03, 6);
  }
  model.many(MATERIALS.iron, ironMesh, places(positions));
  model.many(MATERIALS.white, whiteMesh, places(positions));
  model.many(MATERIALS.sheer, sheerMesh, places(positions));
  const lampMesh = createMesh();
  const lampDisc = (x: number, y2: number, part: number, radius: number, lampMesh: Mesh, drop: number) =>
    lampMesh.level(ring(x, part, radius, radius, high ? 16 : 8), y2 + drop, -1);
  for (const z of [0, 1.526, -1.526]) {
    lampDisc(15.16, 13.45, z, 0.18, lampMesh, -0.06);
    steelMesh.lathe(
      15.16,
      13.45,
      z,
      [
        [0.18, -0.055],
        [0.215, -0.05],
        [0.215, 0.03]
      ],
      high ? 16 : 8,
      true
    );
  }
  model.many(MATERIALS.lamp, lampMesh, places(positions));
  model.many(MATERIALS.steel, steelMesh, places(positions));
  const lampMesh2 = createMesh();
  const steelMesh2 = createMesh();
  lampDisc(21.3, 16.88, 0, 0.17, lampMesh2, -0.05);
  steelMesh2.lathe(
    21.3,
    16.88,
    0,
    [
      [0.17, -0.045],
      [0.205, -0.04],
      [0.205, 0.08]
    ],
    high ? 16 : 8,
    true
  );
  const places2 = [...places([15, 22.5, 30, 37.5]), ...spot.map((x) => placed(x * -0.2, 0.09, 45.3, 0, [x, 1, 1]))];
  model.many(MATERIALS.lamp, lampMesh2, places2);
  model.many(MATERIALS.steel, steelMesh2, places2);
  buildGalleryEnds(model);
};

const buildGalleryEnds = (model: Model) => {
  const galleryMesh = createMesh();
  const fromEdge = (out: number) => 15 - out;
  const steps: Vec4[] = [
    [14.13, 15.24, 12.57, 0],
    [14.6, 15.27, 12.88, -0.06],
    [15.16, 15.26, 12.93, 0.16],
    [15.77, 15.6, 12.6, 0],
    [16.2, 15.95, 13.02, -0.04],
    [16.8, 16.45, 13.72, 0.06],
    [18.6, 17.7, 14.95, 0.14],
    [19.8, 18.6, 15.85, 0],
    [21.3, 18.35, 16.9, 0.1]
  ];
  const z = fromEdge(0.67);
  for (let i = 1; i < steps.length; i++) {
    const before = steps[i - 1];
    const step = steps[i];
    galleryMesh.flat(
      [
        [before[0], before[2], z - before[3]],
        [step[0], step[2], z - step[3]],
        [step[0], step[1], z - step[3]],
        [before[0] - (i === 1 ? 0.25 : 0), before[1], z - before[3]]
      ],
      [0, 0, -1]
    );
  }
  const values = LEDGE_UNDER[4];
  const values2 = LEDGE_UNDER[3];
  const rows = [values, values2].map((values, index): Vec3[] => [
    [values[3], values[4], index ? z : 15],
    [index ? 13.8 : 13.47, index ? 13.85 : 13.97, index ? z : 15],
    [values[1], values[2], index ? z : 15]
  ]);
  for (const part of [0, 1]) {
    galleryMesh.flat([rows[0][part], rows[1][part], rows[1][part + 1], rows[0][part + 1]], [-1, 0, 0]);
  }
  galleryMesh.flat([rows[0][0], rows[1][0], [15.16, 12.9, z], [15.16, 12.86, 15]], DOWN);
  for (let i = 2; i < steps.length; i++) {
    const before = steps[i - 1];
    const step = steps[i];
    const undersideAt = (x: number) => {
      const next = Math.max(
        1,
        LEDGE_DEPTHS.findIndex((depth) => depth >= x - 1e-6)
      );
      return lerp(
        LEDGE_HEIGHTS[5][next],
        LEDGE_HEIGHTS[5][next + 1],
        (x - LEDGE_DEPTHS[next - 1]) / (LEDGE_DEPTHS[next] - LEDGE_DEPTHS[next - 1])
      );
    };
    galleryMesh.flat(
      [
        [before[0], before[2], z - before[3]],
        [step[0], step[2], z - step[3]],
        [step[0], undersideAt(step[0]), 15]
      ],
      DOWN
    );
    galleryMesh.flat(
      [
        [before[0], before[2], z - before[3]],
        [step[0], undersideAt(step[0]), 15],
        [before[0], undersideAt(before[0]), 15]
      ],
      DOWN
    );
  }
  const steelMesh = createMesh();
  steelMesh.tube(
    [
      [13.8, 15.57, 15],
      [13.86, 15.6, z + 0.12],
      ...steps.slice(1).map((step): Vec3 => [step[0], step[1] + 0.95, z + 0.1])
    ],
    0.032,
    6
  );
  for (const step of steps.slice(1)) {
    steelMesh.rod([step[0], step[1] - 0.02, z + 0.1], [step[0], step[1] + 0.95, z + 0.1], 0.018, 0.018, 5);
  }
  const places = [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])];
  model.many(MATERIALS.gallery, galleryMesh, places);
  model.many(MATERIALS.steel, steelMesh, places);
};
