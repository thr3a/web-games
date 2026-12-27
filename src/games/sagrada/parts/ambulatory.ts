// 内陣を回る周歩廊と、らせん階段。
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import { add, lerp, mix3, normalize, subtract, TAU } from '../math';
import { archOutline, basis, createMesh, type Mesh, placed, ring } from '../mesh';
import { addMeshes, meshIn } from '../meshes';
import type { Model } from '../model';
import { COLUMNS } from '../plan';
import type { FlightPlan, Meshes } from '../shapes';
import type { Literal, Vec2, Vec3, Vec4 } from '../types';
import { addChapelPane, CHAPELS } from './chapels';

const { cos, sin, PI, max, min, hypot, atan2: atan } = Math;

const RING_VAULT = {
  crest: [
    [0, [14.88, -13.72], [13.87, -13.98], [13.17, -14.1]],
    [0.37, [14.78, -13.73], [13.86, -13.98], [13.09, -14.06]],
    [0.75, [14.75, -13.74], [13.85, -14.03], [12.97, -14]]
  ],
  trough: [
    [0.75, [14.75, -13.74], [13.85, -14.03], [12.97, -14]],
    [1.6, [14.5, -13.68], [13.83, -13.95], [13.2, -14.05]],
    [2.4, [14.62, -13.4], [13.8, -13.75], [12.95, -13.86]],
    [3.04, [15.05, -13.03], [13.79, -13.34], [12.63, -13.55]]
  ],
  back: [
    [0, 13.2],
    [0.78, 13.08],
    [1.55, 13.17],
    [2.3, 13.08]
  ],
  arc: 0.16,
  rear: -15.87,
  lamp: { x: 1.43, y: 13.4, z: -14.45, r: 0.165 },
  floor: 14
} satisfies Literal;

const RING_BAYS = { mids: [-21.13, -17.63], short: 1.75, long: 2.57, lift: 0.27 };

const CORNER_POINT: Vec3 = [15, 13.07, -15];

const CORNER_CREST: Vec4[] = [
  [15.75, -14.18, 15.6, 12.86],
  [16.1, -14.16, 15.78, 13.27],
  [16.6, -14.14, 16.2, 13.55],
  [17.05, -14.15, 16.45, 13.88],
  [17.65, -14.17, 17.05, 14.2],
  [18.3, -14.2, 17.3, 14.66],
  [18.8, -14.2, 17.8, 15],
  [19.4, -14.22, 18.42, 15.35],
  [20, -14.15, 18.42, 15.76],
  [20.5, -14.08, 18.55, 16.1],
  [21, -14, 18.3, 16.5],
  [21.46, -13.94, 17.8, 16.88]
];

const CORNER_BACK: Vec3[] = [
  [15.86, 13.13, -15.4],
  [16.93, 13.75, -15.4],
  [18.38, 14.64, -15.42],
  [19.49, 15.37, -15.45],
  [20.6, 15.7, -15.45],
  [21.4, 16.3, -15.3]
];

const CORNER_LAMP: Vec3 = [20.85, 16.28, -14.78];

const SPIRAL_STAIR = {
  x: 18.43,
  z: -19.42,
  r: [1.95, 3.65],
  post: 1.47,
  climb: [
    [-59, 0.15],
    [37, 2.4],
    [62, 2.4],
    [129, 4.08],
    [145, 4.08],
    [215, 5.75],
    [262, 6.85],
    [344, 8.6],
    [380, 9.47],
    [402, 9.47],
    [765, 17.4],
    [1080, 24.3]
  ]
};

const AMBULATORY_WALL: Vec2[] = [
  [20.85, -16.35],
  [21.1, -16.42],
  [21.57, -16.72],
  [22.12, -17.77],
  [22.34, -18.55],
  [22.29, -20.63],
  [20.96, -22.45],
  [19.07, -23.05],
  [18.43, -23.21],
  [15.91, -22.9],
  [15.91, -23.7]
];

const AMBULATORY_WALL_LOW: Vec2[] = [
  [22.65, -15.55],
  [22.65, -14.12],
  [22.42, -13.91],
  [21.46, -13.91],
  [21.36, -15.27],
  [20.8, -15.86],
  [20.7, -16.1],
  [20.85, -16.35]
];

const WALL_SHAFTS = { x: [21.87, 22.4], half: 0.2, y: [6.85, 9.1, 11.65, 14.5, 17.3] };

const STAIR_POST = {
  line: [
    [20.81, -15.84],
    [20.5, -16.24],
    [20.74, -16.5]
  ],
  y: [5.4, 10.75]
} satisfies Literal;

const WALL_TOP = 18.3;

const WALL_CREST = 33.6;

const AMBULATORY = { floor: 0.15 };

const AMBULATORY_PANES = {
  nativity: [
    [
      ['021', '031', '030'],
      ['168', '151', '152'],
      ['159', '143', '145']
    ],
    [
      ['167', '166', '163'],
      ['154', '164', '167'],
      ['121', '142', '160']
    ],
    [
      ['163', '167', '166'],
      ['164', '154', '167'],
      ['140', '125', '159']
    ]
  ],
  passion: [
    [
      ['450', '465', '435'],
      ['436', '435', '434'],
      ['361', '362', '359']
    ],
    [
      ['435', '450', '434'],
      ['436', '450', '453'],
      ['420', '424', '427']
    ],
    [
      ['436', '434', '450'],
      ['453', '435', '438'],
      ['425', '427', '410']
    ]
  ]
};

const FUNNEL = {
  line: [
    [15.5, -14.97, 22.6, 21.3],
    [16.35, -14.5, 22.62, 21.2],
    [17.2, -14.36, 22.86, 21.45],
    [18.05, -14.5, 22.96, 21.7],
    [18.9, -14.97, 22.9, 21.85]
  ],
  back: -15.3,
  foot: 20.9
} satisfies Literal;

const FUNNEL_LEDGES = [
  [21.32, 20.05, 0],
  [19.98, 18.95, 0.06]
].map(([x, y, z]): { line: Vec4[]; back: number; foot: number } => ({
  line: [
    [21.42, -14.66, x + 0.08, y + 0.2],
    [21.12 - z, -14.2, x - 0.05, y + 0.05],
    [21.2 - z, -13.62, x + 0.02, y],
    [21.75, -13.16 + z, x - 0.03, y + 0.02],
    [22.62, -13.02 + z, x + 0.06, y + 0.1]
  ],
  back: 0,
  foot: y - 0.12
}));

const FUNNEL_RINGS = { x: 20.75, z: -14.95, r: 1.02, y: [21.95, 22.3, 22.85, 23.3, 23.86] };

const BALCONY = {
  front: [
    [13.6, 14.24],
    [16, 14.1],
    [18, 13.8],
    [19.1, 13.5]
  ],
  edge: [
    [13.6, 14.8],
    [16.1, 14.7],
    [18, 14.6],
    [20.6, 14.5]
  ],
  sideEdge: [
    [13.6, 14.28],
    [16.1, 14.12],
    [18, 13.83],
    [19.1, 13.53]
  ],
  ledge: [
    [13.5, 19.1],
    [13.36, 19.17],
    [13.36, 19.63],
    [13.5, 19.71],
    [14.3, 20.72],
    [14.94, 20.75]
  ],
  dip: 0.32,
  bay: { mid: -21.95, near: 0.85, far: 1.75 },
  chapel: [
    [2.15, 14.05],
    [2.06, 15.3],
    [1.85, 17.2],
    [1.45, 18.9],
    [0.85, 19.9],
    [0, 20.6]
  ],
  side: [
    [0.62, 13.6],
    [0.62, 15.6],
    [0.6, 17.2],
    [0.5, 18.3],
    [0.28, 18.9],
    [0, 19.1]
  ],
  slant: [
    [0.12, 13.6],
    [0.3, 15.6],
    [0.62, 17.2],
    [0.85, 18.3],
    [0.6, 18.9],
    [0, 19.1]
  ]
} satisfies Literal;

const OUTER_FLIGHT = {
  x: 20.47,
  z: -15.12,
  r: 0.94,
  from: 425,
  to: 140,
  low: 17.2,
  high: 21.65,
  steps: 23
};

const INNER_FLIGHT = { ...OUTER_FLIGHT, from: 15, to: 352, high: 20.2, steps: 17 };

const curveThrough = (points: Vec3[], steps: number): Vec3[] => {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  return points.slice(1).flatMap((_, index) =>
    Array.from({ length: steps + (index === points.length - 2 ? 1 : 0) }, (_, index2): Vec3 => {
      const vector = curve.getPoint((index + index2 / steps) / (points.length - 1));
      return [vector.x, vector.y, vector.z];
    })
  );
};

const skinRows = (mesh: Mesh, rows: Vec3[][], flip = false) => {
  const columns = rows[0].length - 1;
  const last = rows.length - 1;
  const lengths = [0];
  rows[0].forEach((point, index) => {
    index && lengths.push(lengths[index - 1] + hypot(...subtract(point, rows[0][index - 1])));
  });
  return mesh.sheet(columns, last, (across, up) => rows[Math.round(up * last)][Math.round(across * columns)], {
    flip,
    uv: (across: number, _: number, point: Vec3): Vec2 => [lengths[Math.round(across * columns)], point[1]]
  });
};

const lampHollow = (mesh: Mesh, point: Vec3, radius: number, points: Vec3[], open = false) => {
  const count = points.length;
  const points2 = points.map((point2): Vec3 => {
    const point3 = normalize([point2[0] - point[0], 0, point2[2] - point[2]]);
    return [point[0] + point3[0] * radius, point[1], point[2] + point3[2] * radius];
  });
  for (let i = 0; i < (open ? count - 1 : count); i++) {
    const next = (i + 1) % count;
    mesh.flat([points2[i], points2[next], points[next]], [0, -1, 0]);
    mesh.flat([points2[i], points[next], points[i]], [0, -1, 0]);
  }
};

const ceilingLamp = (meshes: Meshes, point: Vec3, radius: number, high: boolean) => {
  const sides = high ? 20 : 10;
  meshIn(meshes, 'lamp').flat(
    ring(point[0], point[2], radius * 0.82, radius * 0.82, sides).map(([x, z]): Vec3 => [x, point[1] + 0.02, z]),
    [0, -1, 0]
  );
  meshIn(meshes, 'steel').sheet(
    sides,
    1,
    (around, inner) => {
      const angle = around * TAU;
      const radius2 = radius * (inner ? 0.8 : 1.04);
      return [point[0] + cos(angle) * radius2, point[1] - (inner ? 0 : 0.004), point[2] + sin(angle) * radius2];
    },
    { uClosed: true, flip: false }
  );
};

const scaledRow = (rows: [number, Vec2, Vec2, Vec2][], scale: number, column: number): Vec3[] =>
  rows.map(([x, ...spots]): Vec3 => [x * scale, spots[column - 1][0], spots[column - 1][1]]);

const vaultFront = (meshes: Meshes, x: number, middle: boolean, high: boolean, lift = 0) => {
  const mesh = meshIn(meshes, 'concrete');
  const scale = x / 3.04;
  const steps = high ? 6 : 2;
  const rim: Vec3[] = [];
  for (const rows of [RING_VAULT.crest, RING_VAULT.trough]) {
    const [points, points2, points3] = [1, 2, 3].map((column) =>
      curveThrough(
        scaledRow(rows, scale, column).map(
          (point, index): Vec3 =>
            column === 1 && (rows === RING_VAULT.trough ? index < 3 : index)
              ? add(point, [0, 1, 0], lift * (rows === RING_VAULT.crest ? index / 2 : 1))
              : point
        ),
        rows === RING_VAULT.crest ? max(1, steps / 2) : steps
      )
    );
    const midRow = (points: Vec3[], points2: Vec3[], scale: number): Vec3[] =>
      points.map((point, index) => add(mix3(point, points2[index], 0.5), [0, 0, 1], scale));
    skinRows(mesh, high ? [points3, midRow(points3, points2, 0.05), points2] : [points3, points2]);
    skinRows(mesh, high ? [points2, midRow(points2, points, 0.04), points] : [points2, points]);
    const points4 = points.map((point): Vec3 => [point[0], point[1], point[2] - 0.17]);
    skinRows(mesh, [points, points4]);
    skinRows(
      mesh,
      [points, points4]
        .map((points, index): Vec3[] => (index ? points4 : points))
        .slice(1)
        .concat([points4.map((point): Vec3 => [point[0], RING_VAULT.floor, point[2]])])
    );
    rim.push(...(rim.length ? points3.slice(1) : points3));
    if (high) {
      const points2 = points.map((point): Vec3 => [point[0], point[1] + 0.34, point[2] - 0.08]);
      meshIn(meshes, 'steel').tube(points2, 0.022, 5);
      meshIn(meshes, 'steel').tube(
        points2.map((point) => add(point, [0, 1, 0], -0.17)),
        0.009,
        4
      );
      const point = points2[points2.length - 1];
      meshIn(meshes, 'steel').rod(add(point, [0, 1, 0], -0.36), point, 0.016, 0.016, 4);
    }
  }
  const { lamp } = RING_VAULT;
  const last = rim.length - 1;
  const lampStart = rim.findIndex((point) => point[0] >= 0.75 * scale - 1e-6);
  const lampEnd = rim.findIndex((point) => point[0] >= 2.35 * scale);
  const steps2 = high ? 4 : 2;
  const points = RING_VAULT.back.flatMap(([x2, y], index): Vec3[] => {
    const [nextX, nextY] = RING_VAULT.back[index + 1] ?? [x2, y];
    return Array.from({ length: index < 3 ? steps2 : 1 }, (_, index): Vec3 => {
      const share = index / steps2;
      return [
        lerp(x2, nextX, share) * scale,
        lerp(y, nextY, share) + RING_VAULT.arc * sin(share * PI),
        RING_VAULT.rear
      ];
    });
  });
  const points2: Vec3[] = [
    [0.76 * scale, 13.12, -14.5],
    [0.77 * scale, 13.02, -15.1]
  ];
  const points3: Vec3[] = [
    [2.45 * scale, 13.02, -14.5],
    [2.45 * scale, 13.05, -15.1]
  ];
  if (middle) {
    const points4: Vec3[] = [...rim.slice(0, lampStart + 1), ...points2, ...points.slice(0, steps2 + 1).reverse()];
    lampHollow(mesh, [0, lamp.y, lamp.z], lamp.r, points4, true);
    const mesh2 = meshIn(meshes, 'lamp');
    const sides = high ? 10 : 5;
    mesh2.flat(
      Array.from({ length: sides + 1 }, (_, index): Vec3 => {
        const angle = PI / 2 - (index / sides) * PI;
        return [cos(angle) * lamp.r * 0.95, lamp.y + 0.01, lamp.z + sin(angle) * lamp.r * 0.95];
      }),
      [0, -1, 0]
    );
    const points5: Vec3[] = [
      ...rim.slice(lampStart, lampEnd + 1),
      ...points3,
      ...points.slice(steps2).reverse(),
      ...points2.slice().reverse()
    ];
    lampHollow(mesh, [lamp.x * scale, lamp.y, lamp.z], lamp.r, points5);
    ceilingLamp(meshes, [lamp.x * scale, lamp.y, lamp.z], lamp.r, high);
  } else {
    const points2: Vec3[] = [
      ...rim.slice(0, lampEnd + 1),
      ...points3,
      ...points.slice().reverse(),
      [0, 13.05, -15.1],
      [0, 13.12, -14.5]
    ];
    lampHollow(mesh, [0.72, lamp.y + 0.03, lamp.z], lamp.r, points2);
    ceilingLamp(meshes, [0.72, lamp.y + 0.03, lamp.z], lamp.r, high);
  }
  const angle = PI / 14;
  const radial = (radius: number, y: number): Vec3 =>
    middle ? [sin(angle) * radius, y, -cos(angle) * radius] : [x, y, -radius];
  const points4: Vec3[] = [
    rim[last],
    radial(14.1, 12.72),
    radial(14.7, 12.78),
    radial(15.2, 12.8),
    radial(15.87, 12.86)
  ];
  const points5: Vec3[] = [rim[lampEnd], points3[0], mix3(points3[0], points3[1], 0.6), points3[1], points[3 * steps2]];
  for (let i = lampEnd; i < last; i++) {
    mesh.flat([rim[i], rim[i + 1], points5[1]], [0, -1, 0]);
  }
  mesh.flat([points4[0], points4[1], points5[1]], [0, -1, 0]);
  for (let i = 1; i < 4; i++) {
    mesh.flat([points5[i], points4[i], points4[i + 1]], [0, -1, 0]);
    mesh.flat([points5[i], points4[i + 1], points5[i + 1]], [0, -1, 0]);
  }
  const points6: Vec3[] = [...points, points4[4]];
  skinRows(mesh, [points6, points6.map((point): Vec3 => [point[0], RING_VAULT.floor, point[2]])], true);
};

const RING_JAMB: Vec2[] = [
  [RING_VAULT.floor - 0.4, 2.27],
  [15.2, 2.16],
  [16.9, 1.93],
  [17.7, 1.8],
  [WALL_TOP, 1.7]
];

const ringJamb = (meshes: Meshes) => {
  const mesh = meshIn(meshes, 'concrete');
  const angle = PI / 14;
  const radial = (radius: number, y: number): Vec3 => [sin(angle) * radius, y, -cos(angle) * radius];
  const z = -14.96;
  const z2 = -15.6;
  for (let i = 1; i < RING_JAMB.length; i++) {
    const [y, x] = RING_JAMB[i - 1];
    const [y2, x2] = RING_JAMB[i];
    mesh.flat(
      [
        [x, y, z],
        [x2, y2, z],
        [x2, y2, z2],
        [x, y, z2]
      ],
      [-1, -0.2, 0]
    );
    mesh.flat([[x, y, z2], radial(-z2 / cos(angle), y), radial(-z2 / cos(angle), y2), [x2, y2, z2]], [0, 0, -1]);
  }
};

const cornerVault = (meshes: Meshes, high: boolean) => {
  const mesh = meshIn(meshes, 'concrete');
  const steps = high ? 4 : 2;
  const points: Vec3[] = [
    [13.37, 15.05, -15.06],
    [13.68, 13.79, -15.06],
    [13.9, 12.63, -15.06]
  ];
  const points2: Vec3[] = [
    [13.88, 15.3, -14.12],
    [14.1, 13.85, -13.62],
    [14.2, 12.68, -14.1]
  ];
  const points3: Vec3[] = [
    [15.2, 15.5, -14.12],
    [15.3, 14.1, -13.86],
    [15.6, 12.6, -14.16]
  ];
  const point: Vec3 = [15.15, 12.97, -14.14];
  for (const [points4, points5, point2] of [
    [points, points2, mix3(points[2], points2[2], 0.5)],
    [points2, points3, point]
  ] satisfies Literal) {
    skinRows(mesh, [
      [points4[1], mix3(points4[1], points5[1], 0.5), points5[1]],
      [points4[0], mix3(points4[0], points5[0], 0.5), points5[0]]
    ]);
    skinRows(mesh, [
      [points4[2], point2, points5[2]],
      [points4[1], mix3(points4[1], points5[1], 0.5), points5[1]]
    ]);
  }
  const points4 = curveThrough([points3[0], ...CORNER_CREST.map(([x, z, y]): Vec3 => [x, y, z])], steps);
  const points5 = curveThrough([points3[2], ...CORNER_CREST.map(([x, z, , y]): Vec3 => [x, y, z])], steps);
  const points6 = points4.map((point, index): Vec3 => {
    const share = index / (points4.length - 1);
    const point2 = add(mix3(points5[index], point, 0.5), [0, 0, 1], 0.04);
    return mix3(
      point2,
      add(point2, subtract(points3[1], add(mix3(points3[2], points3[0], 0.5), [0, 0, 1], 0.04))),
      max(0, 1 - share * 5)
    );
  });
  skinRows(mesh, [points5, points6]);
  skinRows(mesh, [points6, points4]);
  const points7 = points4.map((point) => add(point, [0, 0, 1], -0.17));
  skinRows(mesh, [points4, points7]);
  skinRows(mesh, [points7, points7.map((point): Vec3 => [point[0], point[1] - 1, point[2]])]);
  const [point2, point3, point4] = [points4, points6, points5].map((points) => points[points.length - 1]);
  mesh.flat([point4, point3, point2, add(point2, [0, 0, 1], -0.5), add(point4, [0, 0, 1], -0.5)], [1, 0, 0]);
  const points8 = curveThrough(CORNER_BACK, steps);
  const indexPast = (points: Vec3[], x: number) => points.findIndex((point) => point[0] >= x);
  const splitCrest = indexPast(points5, 19.4);
  const splitBack = indexPast(points8, 19.49);
  const pointAlong = (points: Vec3[], index: number): Vec3 => {
    const last = points5.slice(0, splitCrest + 1).length - 1;
    const at = (index / last) * (points.length - 1);
    const corner = min(points.length - 2, Math.floor(at));
    return mix3(points[corner], points[corner + 1], at - corner);
  };
  const points9 = points5.slice(0, splitCrest + 1);
  const points10 = points9.map((_, index) => pointAlong(points8.slice(0, splitBack + 1), index));
  const points11 = points9.map((point, index) => add(mix3(point, points10[index], 0.45), [0, 1, 0], 0.13));
  skinRows(mesh, [points10, points11, points9]);
  const points12: Vec3[] = [
    ...points5.slice(splitCrest),
    ...points8.slice(splitBack).reverse(),
    points11[points11.length - 1]
  ];
  lampHollow(mesh, CORNER_LAMP, 0.17, points12);
  ceilingLamp(meshes, CORNER_LAMP, 0.17, high);
  skinRows(mesh, [points8, points8.map((point) => add(point, [0, 1, 0], 1.1))], true);
  const y = 12.72;
  const points13: Vec3[] = [points[2], points2[2], point, points3[2], points5[1], points8[0], [15.87, 12.86, -15.05]];
  for (let i = 0; i < points13.length - 1; i++) {
    mesh.flat([points13[i], points13[i + 1], [15, y, -15]], [0, -1, 0]);
  }
  mesh.flat(
    [
      [15.87, RING_VAULT.floor, -15.05],
      [15.87, RING_VAULT.floor, -15.4],
      [15.87, 12.86, -15.4],
      [15.87, 12.86, -15.05]
    ],
    [1, 0, 0]
  );
};

const stairPoint = (degrees: number, radius: number, y = 0): Vec3 => {
  const angle = (degrees * PI) / 180;
  return [SPIRAL_STAIR.x + sin(angle) * radius, y, SPIRAL_STAIR.z + cos(angle) * radius];
};

const climbAt = (degrees: number) => {
  const climb = SPIRAL_STAIR.climb;
  const next = max(
    1,
    min(
      climb.length - 1,
      climb.findIndex(([degrees2]) => degrees2 >= degrees)
    )
  );
  return lerp(
    climb[next - 1][1],
    climb[next][1],
    (degrees - climb[next - 1][0]) / (climb[next][0] - climb[next - 1][0])
  );
};

const stepsBetween = (from: number, from2: number, step: number) => {
  const count = Math.ceil((from2 - from) / step);
  return Array.from({ length: count + 1 }, (_, index) => lerp(from, from2, index / count));
};

const buildSpiralStair = (meshes: Meshes, high: boolean) => {
  const [inner, outer] = SPIRAL_STAIR.r;
  const mesh = meshIn(meshes, 'dressed');
  const degreesStep = high ? 6 : 12;
  const spot = SPIRAL_STAIR.climb[0];
  const spot2 = SPIRAL_STAIR.climb[1];
  const treads = 14;
  const wallPoint = (degrees: number): Vec2 => {
    const point = stairPoint(degrees, 1);
    const wayX = point[0] - SPIRAL_STAIR.x;
    const wayZ = point[2] - SPIRAL_STAIR.z;
    let reach = 4.3;
    for (let i = 1; i < outline.length; i++) {
      const spot = outline[i - 1];
      const spot2 = outline[i];
      const edgeX = spot2[0] - spot[0];
      const edgeZ = spot2[1] - spot[1];
      const cross = wayX * edgeZ - wayZ * edgeX;
      const distance = ((spot[0] - SPIRAL_STAIR.x) * edgeZ - (spot[1] - SPIRAL_STAIR.z) * edgeX) / cross;
      const along = ((spot[0] - SPIRAL_STAIR.x) * wayZ - (spot[1] - SPIRAL_STAIR.z) * wayX) / cross;
      if (distance > 0 && along >= -0.02 && along <= 1.02) {
        reach = min(reach, distance);
      }
    }
    return [SPIRAL_STAIR.x + wayX * reach, SPIRAL_STAIR.z + wayZ * reach];
  };
  const outline: Vec2[] = [
    [15.41, -17.62],
    [16.02, -16.74],
    [20.59, -15.94],
    [20.96, -16.12]
  ];
  const rise = (spot2[1] - AMBULATORY.floor) / treads;
  const mesh2 = meshIn(meshes, 'marble');
  for (let i = 0; i < treads; i++) {
    const from = lerp(spot[0], spot2[0], i / treads);
    const to = lerp(spot[0], i === treads - 1 ? 62 : spot2[0], (i + 1) / treads);
    const y = AMBULATORY.floor + (i + 1) * rise;
    const point = stairPoint(from, inner);
    const point2 = stairPoint(to, inner);
    const spot3 = wallPoint(from);
    const spot4 = wallPoint(to);
    mesh2.flat(
      [
        [point[0], y, point[2]],
        [point2[0], y, point2[2]],
        [spot4[0], y, spot4[1]],
        [spot3[0], y, spot3[1]]
      ],
      [0, 1, 0]
    );
    mesh2.flat(
      [
        [point[0], y - rise, point[2]],
        [point[0], y, point[2]],
        [spot3[0], y, spot3[1]],
        [spot3[0], y - rise, spot3[1]]
      ],
      subtract(stairPoint(from - 10, 3), stairPoint(from, 3))
    );
  }
  for (let i = 0; i < 10; i++) {
    const from = 62 + i * 6.75;
    const to = i === 9 ? 145 : 62 + (i + 1) * 6.75;
    const y = 2.4 + (i + 1) * 0.168;
    for (const [start, end] of i === 9
      ? [
          [from, 140],
          [140, to]
        ]
      : [[from, to]]) {
      mesh2.flat(
        [stairPoint(start, inner, y), stairPoint(end, inner, y), stairPoint(end, 4.4, y), stairPoint(start, 4.4, y)],
        [0, 1, 0]
      );
    }
    mesh2.flat(
      [
        stairPoint(from, inner, y - 0.168),
        stairPoint(from, inner, y),
        stairPoint(from, 4.4, y),
        stairPoint(from, 4.4, y - 0.168)
      ],
      subtract(stairPoint(from - 10, 3), stairPoint(from, 3))
    );
  }
  const underside = (degrees: number) => climbAt(degrees) - 0.3;
  const values = stepsBetween(125, 795, degreesStep);
  const outerRadius = (degrees: number) => {
    const turn = ((degrees % 360) + 360) % 360;
    if (turn > 50 && turn < 196) {
      return 4.45;
    }
    if (turn > 38 && turn <= 50) {
      return 4.1;
    }
    return degrees > 640 ? 4.3 : outer - 0.02;
  };
  skinRows(
    meshIn(meshes, 'concrete'),
    [
      values.map((degrees) => stairPoint(degrees, inner - 0.15, underside(degrees) - 0.02)),
      values.map((degrees) => stairPoint(degrees, 2.8, underside(degrees))),
      values.map((degrees) => stairPoint(degrees, outerRadius(degrees), underside(degrees)))
    ],
    false
  );
  const mesh3 = meshIn(meshes, 'concrete');
  const values2 = stepsBetween(200, 396, 18).map((degrees) => Math.round((degrees - 2) / 18) * 18 + 2);
  for (let i = 0; i < values2.length; i++) {
    const arc = stepsBetween(values2[i], values2[i] + 18, high ? 3 : 6).filter((degrees) => degrees < 396);
    const swell = (degrees: number) => sin(((degrees - values2[i]) / 18) * PI);
    const rowAt = (radius: number, liftAt: (degrees: number) => number): Vec3[] =>
      arc.map((degrees) => stairPoint(degrees, radius, climbAt(degrees) + liftAt(degrees)));
    if (arc.length < 2) continue;
    const rows: Vec3[][] = [
      rowAt(outer, (degrees) => -0.42 + 0.2 * swell(degrees)),
      rowAt(outer + 0.18, () => 0.38),
      rowAt(outer - 0.02, (degrees) => 1.18 - 0.17 * swell(degrees)),
      rowAt(outer - 0.17, (degrees) => 1.18 - 0.17 * swell(degrees))
    ];
    skinRows(mesh3, [rows[0], rows[1]]);
    skinRows(mesh3, [rows[1], rows[2]]);
    skinRows(mesh3, [rows[2], rows[3]]);
    skinRows(mesh3, [rows[3], rowAt(outer - 0.17, () => -0.2)]);
    skinRows(mesh3, [rowAt(outer - 0.17, (degrees) => -0.42 + 0.2 * swell(degrees)), rows[0]]);
    if (high) {
      const points = arc.map((degrees) => stairPoint(degrees, outer - 0.09, climbAt(degrees) + 1.42));
      meshIn(meshes, 'steel').tube(points, 0.016, 4);
      meshIn(meshes, 'steel').rod(
        stairPoint(values2[i], outer - 0.09, climbAt(values2[i]) + 1.1),
        points[0],
        0.014,
        0.014,
        4
      );
    }
  }
  for (const [material, from, to] of [
    ['veined', -52, 157],
    ['dressed', 157, 790]
  ] satisfies Literal) {
    const values = stepsBetween(from, to, degreesStep);
    const rowAt = (radius: number, lift: number): Vec3[] =>
      values.map((degrees) => stairPoint(degrees, radius, climbAt(degrees) + lift));
    const points =
      material === 'veined'
        ? values.map((degrees) => stairPoint(degrees, inner, AMBULATORY.floor))
        : rowAt(inner, -0.36);
    const mesh = meshIn(meshes, material);
    skinRows(mesh, [points, rowAt(inner, 0.92)]);
    skinRows(mesh, [rowAt(inner, 0.92), rowAt(inner - 0.15, 0.92)]);
    skinRows(mesh, [
      rowAt(inner - 0.15, 0.92),
      material === 'veined'
        ? values.map((degrees) => stairPoint(degrees, inner - 0.15, AMBULATORY.floor))
        : rowAt(inner - 0.15, -0.36)
    ]);
  }
  const panelWidth = 2 * SPIRAL_STAIR.post * sin(PI / 10);
  const sides = high ? 14 : 7;
  const mesh4 = createMesh();
  const border = 0.13;
  const half = panelWidth / 2;
  const steps = high ? 6 : 3;
  mesh4.board(
    [
      [-half, 0],
      [-half, -3.55],
      [-half + border, -3.4],
      [-half + border, -2.95],
      ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
        const angle = PI - (index / steps) * PI;
        return [cos(angle) * (half - border), -2.95 + sin(angle) * (half - border)];
      }),
      [half - border, -3.4],
      [half, -3.55],
      [half, 0]
    ],
    [
      [
        [-0.17, -0.5],
        [0.17, -0.5],
        [0, -0.12]
      ],
      ...[-0.86, -1.48, -2.1].map((y) => ring(0, y, 0.26, 0.26, sides))
    ],
    0.16,
    new Matrix4().makeTranslation(0, 0, 0.08),
    { back: true, smooth: true }
  );
  if (high) {
    for (const y3 of [-0.86, -1.48, -2.1]) {
      for (const side of [1, -1]) {
        mesh4.sheet(
          sides,
          2,
          (around, across) => {
            const angle = around * TAU * side;
            const [radius, depth] = [
              [0.26, 0.082],
              [0.295, 0.115],
              [0.33, 0.082]
            ][Math.round(across * 2)];
            return [cos(angle) * radius, y3 + sin(angle) * radius, depth * side];
          },
          { uClosed: true, flip: true }
        );
      }
    }
  }
  const panelRadius = SPIRAL_STAIR.post * cos(PI / 10);
  for (let i = 0; i < 40; i++) {
    const degrees = 108 + i * 36;
    const y = climbAt(degrees + 18) - 0.32;
    const angle = ((degrees + 18) * PI) / 180;
    if (y > 24) break;
    mesh.join(
      mesh4,
      basis(
        [SPIRAL_STAIR.x + sin(angle) * panelRadius, y, SPIRAL_STAIR.z + cos(angle) * panelRadius],
        [cos(angle), 0, -sin(angle)],
        [0, 1, 0],
        [sin(angle), 0, cos(angle)]
      )
    );
    const [x, , z] = stairPoint(degrees, SPIRAL_STAIR.post);
    const foot = max(AMBULATORY.floor, climbAt(max(-59, degrees - 360)) - 0.3);
    const top = y - 3.55;
    mesh.lathe(
      x,
      0,
      z,
      [
        [0.085, foot],
        [0.085, top - 0.35],
        [0.15, top + 0.05],
        [0.15, y + 0.1]
      ],
      high ? 8 : 5
    );
  }
  const parapet = [
    [15.41, -17.62, 0.88, AMBULATORY.floor],
    [15.66, -17.12, 0.92, AMBULATORY.floor],
    [16.02, -16.74, 1.02, AMBULATORY.floor],
    [16.6, -16.64, 1.14, 0.36],
    [17.4, -16.5, 1.36, 0.52],
    [18.2, -16.36, 1.61, 0.72],
    [19.06, -16.21, 1.89, 0.96],
    [19.95, -16.05, 2.24, 1.2],
    [20.42, -15.97, 2.5, 1.48],
    [20.86, -15.89, 2.86, 1.92]
  ].map(([x, z, top, doorTop]): [Vec2, number, number] => [[x, z], top, doorTop]);
  const normalAt = (index: number): Vec2 => {
    const spot = parapet[max(0, index - 1)][0];
    const spot2 = parapet[min(parapet.length - 1, index + 1)][0];
    const distance = hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
    return [(spot2[1] - spot[1]) / distance, -(spot2[0] - spot[0]) / distance];
  };
  const parapetPoint = (index: number, out: number, y: number): Vec3 => [
    parapet[index][0][0] + normalAt(index)[0] * out,
    y,
    parapet[index][0][1] + normalAt(index)[1] * out
  ];
  const values3 = parapet.map((_, index) => index);
  const mesh5 = meshIn(meshes, 'veined');
  const mesh6 = meshIn(meshes, 'dressed');
  const points = values3.map((index) => parapetPoint(index, 0, parapet[index][1]));
  for (let i = 0; i < parapet.length - 1; i++) {
    mesh5.flat(
      [parapetPoint(i, 0, parapet[i][2]), parapetPoint(i + 1, 0, parapet[i + 1][2]), points[i + 1], points[i]],
      [-0.3, 0, 1]
    );
    mesh5.flat(
      [
        parapetPoint(i, 0.16, 0.15),
        parapetPoint(i + 1, 0.16, parapet[i + 1][1] - 1),
        parapetPoint(i + 1, 0.16, parapet[i + 1][1]),
        parapetPoint(i, 0.16, parapet[i][1])
      ],
      [0.3, 0, -1]
    );
  }
  mesh5.flat(
    [
      parapetPoint(0, 0, 0.1),
      parapetPoint(0, 0, parapet[0][1] - 0.04),
      parapetPoint(0, 0.16, parapet[0][1] - 0.04),
      parapetPoint(0, 0.16, 0.1)
    ],
    [-0.4, 0, -1]
  );
  const outline2: Vec2[] = high
    ? [
        [0.02, -0.035],
        [-0.022, -0.02],
        [-0.022, 0.012],
        [0.02, 0.035],
        [0.14, 0.035],
        [0.185, 0.012],
        [0.185, -0.03]
      ]
    : [
        [-0.022, -0.03],
        [-0.022, 0.03],
        [0.185, 0.03],
        [0.185, -0.03]
      ];
  skinRows(
    mesh6,
    outline2.map(([out, lift]) => values3.map((index) => parapetPoint(index, out, parapet[index][1] + lift)))
  );
  mesh6.flat(
    outline2.map(([out, lift]) => parapetPoint(0, out, parapet[0][1] + lift)),
    [-0.6, 0, -1]
  );
  const mesh7 = meshIn(meshes, 'oak');
  const values4 = values3.slice(2);
  for (let i = 1; i < values4.length; i++) {
    const before = values4[i - 1];
    const after = values4[i];
    const doorPanel = (low: number, high: number, out: number) =>
      mesh7.flat(
        [
          parapetPoint(before, out, parapet[before][2] * low),
          parapetPoint(after, out, parapet[after][2] * low),
          parapetPoint(after, out, parapet[after][2] * high),
          parapetPoint(before, out, parapet[before][2] * high)
        ],
        [0, 0, 1]
      );
    doorPanel(0, 1, 0.045);
    if (!high || i < 3) continue;
    doorPanel(0, 0.09, 0.02);
    doorPanel(0.9, 1, 0.02);
    const frame = 0.055;
    const point = parapetPoint(after, 0.02, 0);
    const point2 = parapetPoint(before, 0.02, 0);
    const distance = hypot(point[0] - point2[0], point[2] - point2[2]);
    const doorPoint = (along: number, y: number): Vec3 => {
      const point3 = mix3(point, point2, along / distance);
      return [point3[0], y, point3[2]];
    };
    const doorTopAt = (along: number) => lerp(parapet[after][2], parapet[before][2], along / distance);
    for (const [from, to] of [
      [0, frame],
      [distance - frame, distance]
    ]) {
      mesh7.flat(
        [doorPoint(from, 0), doorPoint(to, 0), doorPoint(to, doorTopAt(to)), doorPoint(from, doorTopAt(from))],
        [0, 0, 1]
      );
    }
  }
  const mesh8 = meshIn(meshes, 'iron');
  const railPoint = (x: number, out: number, index: number): Vec3 => {
    const next = min(parapet.length - 1, max(3, parapet.filter((corner) => corner[0][0] < x).length));
    const share = (x - parapet[next - 1][0][0]) / (parapet[next][0][0] - parapet[next - 1][0][0]);
    return add(
      mix3(parapetPoint(next - 1, out, parapet[next - 1][1]), parapetPoint(next, out, parapet[next][1]), share),
      [0, 1, 0],
      index
    );
  };
  const railStart = 16.24;
  const outside = 0.07;
  const inside = -0.045;
  const points2 = [
    [16.29, 1.76],
    [16.4, 1.89],
    [16.6, 1.97],
    [17.4, 2.2],
    [17.7, 2.31],
    [18.65, 2.56],
    [19.4, 2.85],
    [20, 3.19],
    [20.4, 3.46],
    [20.66, 3.68],
    [20.78, 3.82]
  ].map(([x, y]): Vec3 => {
    const point = railPoint(x, outside, 0);
    return [point[0], y, point[2]];
  });
  const points3 = curveThrough(
    [
      railPoint(railStart, outside, 0.02),
      railPoint(railStart, outside, 0.3),
      railPoint(railStart + 0.005, outside, 0.54),
      ...points2
    ],
    high ? 5 : 2
  );
  mesh8.tube(points3, 0.021, high ? 8 : 4, { ends: true });
  for (const [lift, y] of [
    [0.52, 3.47],
    [0.235, 3.18]
  ]) {
    const point: Vec3 = [20.916, y, -15.738];
    mesh8.tube(
      curveThrough(
        [
          railPoint(railStart, outside, lift),
          railPoint(railStart + 0.35, inside, lift),
          ...[17.4, 18.2, 19.06, 19.95, 20.42].map((x) => railPoint(x, inside, lift)),
          point
        ],
        high ? 5 : 2
      ),
      0.0095,
      high ? 5 : 3
    );
    if (high) {
      mesh8.rod(add(point, [0.726, 0, -0.689], 0.02), add(point, [-0.726, 0, 0.689], 0.022), 0.034, 0.024, 8, true);
      mesh8.ball(point, 0.02, 0.07, 0.02, 8);
    }
  }
  for (const x of [17.7, 19.46, 20.6]) {
    const point = railPoint(x, inside, -0.38);
    const touch = points3.findIndex((point) => point[0] > x && point[1] > 1.9);
    const point2 = mix3(
      points3[touch - 1],
      points3[touch],
      (x - points3[touch - 1][0]) / (points3[touch][0] - points3[touch - 1][0])
    );
    const point3: Vec3 = [point[0], point2[1] - 0.07, point[2]];
    const bracketPoint = (share: number, scale: number): Vec3 =>
      add(mix3(point3, [point2[0], point3[1], point2[2]], share), [0, 1, 0], scale);
    if (!high) {
      mesh8.tube([point, point3, point2], 0.014, 3);
      continue;
    }
    const height = point3[1] - point[1];
    mesh8.sheet(
      4,
      44,
      (around, up) => {
        const twist = (from: number, to: number) => min(1, max(0, (up - from) / (to - from)));
        const angle = (twist(0.42, 0.62) + twist(0.7, 0.92)) * 3 * PI;
        const corner = Math.round(around * 4) % 4;
        const [u, v] = [
          [0.019, 0.007],
          [-0.019, 0.007],
          [-0.019, -0.007],
          [0.019, -0.007]
        ][corner];
        return [
          point[0] + u * cos(angle) - v * sin(angle),
          point[1] + height * up,
          point[2] + u * sin(angle) + v * cos(angle)
        ];
      },
      { flip: true }
    );
    mesh8.tube(
      curveThrough(
        [point3, bracketPoint(0.02, 0.06), bracketPoint(0.25, 0.105), bracketPoint(0.65, 0.115), bracketPoint(1, 0.08)],
        4
      ),
      0.0125,
      6,
      { ends: true }
    );
    const point4 = normalize(subtract(points3[touch], points3[touch - 1]));
    mesh8.rod(add(point2, point4, -0.03), add(point2, point4, 0.03), 0.029, 0.029, 8, true);
    for (const lift of [-0.355, -0.26]) {
      mesh8.rod(railPoint(x, inside - 0.012, lift), railPoint(x, 0.01, lift), 0.009, 0.009, 6, true);
    }
  }
};

const buildAmbulatoryWall = (meshes: Meshes, meshes2: Meshes, meshes3: Meshes, high: boolean) => {
  const mesh = meshIn(meshes, 'ashlar');
  const mesh2 = meshIn(meshes, 'dressed');
  const sides = high ? 14 : 7;
  const windowAt = (foot: number): Vec2[][] => [
    ...[-0.56, 0, 0.56].flatMap((x): Vec2[][] => [
      archOutline(x, foot, foot + 1.4, 0.42, high ? 6 : 3),
      archOutline(x, foot + 1.92, foot + 3.3, 0.42, high ? 6 : 3)
    ]),
    ring(-0.31, foot + 3.8, 0.25, 0.25, sides),
    ring(0.31, foot + 3.8, 0.25, 0.25, sides),
    ring(0, foot + 4.42, 0.34, 0.34, sides)
  ];
  const floors: Vec4 = [0, 7.55, 15.1, 22.65];
  const windowFeet: Record<number, number> = { 3: 3.6, 5: 4.2, 6: 4.75, 7: 5.3 };
  for (let i = 1; i < AMBULATORY_WALL.length; i++) {
    const spot = AMBULATORY_WALL[i - 1];
    const spot2 = AMBULATORY_WALL[i];
    const distance = hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
    const xAxis = normalize([spot[0] - spot2[0], 0, spot[1] - spot2[1]]);
    const matrix = basis(
      [(spot[0] + spot2[0]) / 2, 0, (spot[1] + spot2[1]) / 2],
      xAxis,
      [0, 1, 0],
      [-xAxis[2], 0, xAxis[0]]
    );
    const foot = windowFeet[i];
    const z = i === 5 ? 0.2 : 0;
    const matrix2 = matrix.clone().multiply(new Matrix4().makeTranslation(z, 0, 0));
    const outline: Vec2[] = [
      [-distance / 2, 0],
      [distance / 2, 0],
      [distance / 2, WALL_CREST],
      [-distance / 2, WALL_CREST]
    ];
    const squeeze = min(1, (distance - 0.25) / 1.75);
    const outlines: Vec2[][] = foot
      ? floors.flatMap((lift) =>
          windowAt(foot + lift).map((outline) => outline.map(([x, y]): Vec2 => [x * squeeze + z, y]))
        )
      : [];
    mesh.board(outline, outlines, 0.18, matrix, { edge: false, smooth: true });
    if (foot) {
      floors.forEach((lift, index) => {
        const foot2 = foot + lift;
        windowAt(foot2).forEach((outline, index2) => {
          const row = index2 < 6 ? index2 % 2 : 2;
          const outline2 = outline.map(([x, y]): Vec2 => [x * squeeze, y]);
          const panel = index2 < 6 ? index2 >> 1 : index2 - 6;
          addChapelPane(
            meshes2,
            matrix2,
            outline2,
            -0.14,
            AMBULATORY_PANES.nativity[min(index, 2)][row][(panel + i) % 3]
          );
          addChapelPane(
            meshes3,
            matrix2,
            outline2,
            -0.14,
            AMBULATORY_PANES.passion[min(index, 2)][row][(panel + i) % 3]
          );
        });
        const mesh = createMesh();
        mesh.box(-0.92 * squeeze, 0.92 * squeeze, foot2 + 1.52, foot2 + 1.7, 0, 0.07, 0, ['-z']);
        mesh.box(-0.95 * squeeze, 0.95 * squeeze, foot2 - 0.16, foot2 - 0.02, 0, 0.1, 0, ['-z']);
        if (high) {
          for (const [radius, z] of [
            [0.93, 0.05],
            [1.02, 0.09]
          ]) {
            mesh.tube(
              [
                [-radius * squeeze, foot2, z],
                ...lowArch(radius, foot2 + 3.3, 1.75 + (radius - 0.93) * 2, 8).map(
                  ([x, y]): Vec3 => [x * squeeze, y, z]
                ),
                [radius * squeeze, foot2, z]
              ],
              0.045,
              5
            );
          }
        }
        mesh2.join(mesh, matrix2);
      });
    }
  }
  const spot = AMBULATORY_WALL[0];
  const ceiling = 22.92;
  const near = -15.05;
  const far = -16.72;
  const outerX = 22.65;
  mesh
    .upright([[20.8, near], spot], ceiling, WALL_CREST, { flip: true })
    .upright([[outerX, AMBULATORY_WALL_LOW[1][1]], [outerX, far], [20.85, far], spot], WALL_TOP, ceiling, {
      flip: true
    })
    .upright([AMBULATORY_WALL[AMBULATORY_WALL.length - 1], [14.96, -23.7], [14.96, near]], ceiling, WALL_CREST, {
      flip: true
    });
  meshIn(meshes, 'concrete')
    .level(AMBULATORY_WALL_LOW.slice(0, -1).concat([spot]), WALL_TOP, 1)
    .level([[20.8, near], [outerX, near], [outerX, far], [20.85, far], spot], ceiling, -1)
    .level([[14.96, near], [20.8, near], ...AMBULATORY_WALL, [14.96, -23.7]], WALL_CREST - 0.1, -1);
};

const buildFlight = (meshes: Meshes, flight: FlightPlan, high: boolean) => {
  const mesh = meshIn(meshes, 'wax');
  const { x, z, r, from, to, low, high: high2, steps } = flight;
  const way = Math.sign(from - to);
  const at = (x2: number, radius: number, y: number): Vec3 => {
    const angle = (x2 * PI) / 180;
    return [x + sin(angle) * radius, y, z + cos(angle) * radius];
  };
  const rise = (high2 - low) / steps;
  const turnStep = (to - from) / steps;
  const heightAt = (degrees: number) => low + ((degrees - from) / (to - from)) * (high2 - low);
  for (let i = 0; i < steps; i++) {
    const start = from + i * turnStep;
    const end = from + (i + 1.15) * turnStep;
    const top = low + (i + 1) * rise;
    const point = subtract(at(start - way * 10, 1, 0), at(start, 1, 0));
    for (const [y, y2] of [
      [top, 1],
      [top - 0.03, -1]
    ]) {
      mesh.flat([at(start, 0.06, y), at(end, 0.06, y), at(end, r, y), at(start, r, y)], [0, y2, 0]);
    }
    for (const side of [1, -1]) {
      mesh.flat(
        [at(start, 0.06, top - rise), at(start, r, top - rise), at(start, r, top), at(start, 0.06, top)],
        [point[0] * side, 0, point[2] * side]
      );
    }
  }
  const values = way > 0 ? stepsBetween(to, from, high ? 7.5 : 24).reverse() : stepsBetween(from, to, high ? 7.5 : 24);
  const railRow = (radius: number, lift: number): Vec3[] =>
    values.map((degrees) => at(degrees, radius, heightAt(degrees) + lift));
  skinRows(mesh, [railRow(r + 0.012, -0.16), railRow(r + 0.012, 0.12)], way > 0);
  skinRows(mesh, [railRow(r - 0.012, -0.16), railRow(r - 0.012, 0.12)], way < 0);
  mesh.tube(railRow(r, 1.08), high ? 0.02 : 0.03, high ? 5 : 3);
  mesh.rod([x, low - 0.4, z], [x, high2 + 1, z], 0.06, 0.06, high ? 8 : 5);
  if (high) {
    for (let i = 0; i < 40; i++) {
      const degrees = from + ((i + 0.5) / 40) * (to - from);
      mesh.rod(at(degrees, r, heightAt(degrees) + 0.1), at(degrees, r, heightAt(degrees) + 1.08), 0.011, 0.011, 4);
    }
  }
  if (way < 0) return;
  const spot: Vec2 = [21.08, -15.86];
  const spot2: Vec2 = [22.3, -14.5];
  const outline: Vec2[] = [spot, spot2, [22.75, -14.5], [22.75, -16.7], [21.08, -16.7]];
  meshIn(meshes, 'dressed')
    .level(outline, high2, 1)
    .level(outline, high2 - 0.24, -1)
    .upright([spot, spot2, outline[2]], high2 - 0.24, high2)
    .upright([outline[4], spot], high2 - 0.24, high2);
  const landingAt = (share: number, lift: number): Vec3 => [
    lerp(spot[0], spot2[0], share),
    high2 + lift,
    lerp(spot[1], spot2[1], share)
  ];
  for (const lift of [0.08, 1.06]) {
    mesh.rod(landingAt(0, lift), landingAt(1, lift), 0.02, 0.02, high ? 5 : 3);
  }
  if (high) {
    for (let i = 0; i <= 14; i++) {
      mesh.rod(landingAt(i / 14, 0), landingAt(i / 14, 1.06), 0.011, 0.011, 4);
    }
  }
};

const heightAlong = (outline: Vec2[], x: number) => {
  const next = max(
    1,
    outline.findIndex(([x2]) => x2 >= x)
  );
  return x >= outline[outline.length - 1][0]
    ? outline[outline.length - 1][1]
    : lerp(
        outline[next - 1][1],
        outline[next][1],
        max(0, (x - outline[next - 1][0]) / (outline[next][0] - outline[next - 1][0]))
      );
};

const buildBalcony = (
  meshes: Meshes,
  outline: Vec2[],
  outline2: Vec2[],
  spotAt: (reach: number) => Vec2,
  high: boolean,
  { dip = 0, end = false }: { dip?: number; end?: boolean } = {}
) => {
  const mesh = meshIn(meshes, 'concrete');
  const columns = high ? 6 : 3;
  const foot = 13.6;
  const top = outline[outline.length - 1][1];
  const height = top;
  const squeeze = (19.1 - foot) / (height - foot);
  const values = [...new Set([foot, ...outline.map(([, x]) => x).filter((x_2) => x_2 > foot), height])].flatMap(
    (x_3, index, values) => (high && index ? [(values[index - 1] + x_3) / 2, x_3] : [x_3])
  );
  const outline3 = outline.map(([x, y]): Vec2 => [y, x]);
  const rowAt = (y2: number): Vec3[] => {
    const inner = y2 >= top ? 0 : heightAlong(outline3, y2);
    const y3 = foot + (y2 - foot) * squeeze;
    const depth = heightAlong(outline2, y2);
    const front = heightAlong(BALCONY.front, y3);
    return Array.from({ length: columns + 1 }, (_, index): Vec3 => {
      const share = index / columns;
      const reach = lerp(depth, front, sin((share * PI) / 2));
      const [x, z] = spotAt(reach);
      return [
        lerp(inner, x, share),
        lerp(y2, y3, sin((share * PI) / 2)),
        lerp(-depth, z, share * share * (3 - 2 * share))
      ];
    });
  };
  const rows = values.map(rowAt);
  const ledgeColumns = high && dip ? 8 : dip ? 4 : columns;
  const ledgeRow = (reach: number, y: number, steps: number): Vec3[] =>
    Array.from({ length: steps + 1 }, (_, index): Vec3 => {
      const share = index / steps;
      const [x, z] = spotAt(reach);
      return [x * share, y, lerp(-reach, z, share) - dip * (1 - share ** 3)];
    });
  rows.push(ledgeRow(BALCONY.ledge[0][0], BALCONY.ledge[0][1], columns));
  skinRows(mesh, rows);
  const points = rows
    .slice(0, -1)
    .filter((points) => points[0][1] <= top + 1e-6)
    .map((points) => points[0]);
  for (let i = 1; i < points.length; i++) {
    const point = points[i - 1];
    const point2 = points[i];
    mesh.flat([point, point2, [point2[0], point2[1], -15.02], [point[0], point[1], -15.02]], [-1, -0.4, 0]);
  }
  const last = BALCONY.ledge.length - 1;
  const rows2 = BALCONY.ledge.map(([reach, y], index) =>
    ledgeRow(reach, dip ? min(y, 19.71) : y, ledgeColumns).map(
      (point): Vec3 => (index === last ? [point[0], point[1], min(point[2], -14.94)] : point)
    )
  );
  for (let i = 1; i < rows2.length; i++) {
    skinRows(mesh, [rows2[i - 1], rows2[i]]);
  }
  if (!end) return;
  const points2 = [...rows.slice(0, -1), ...rows2].map((points) => points[points.length - 1]);
  mesh.flat([...points2, [points2[points2.length - 1][0], 13.6, -14.94]], [1, 0, 0]);
};

const buildFunnel = (mesh: Mesh, { line, back, foot }: { line: Vec4[]; back: number; foot: number }, high: boolean) => {
  const steps = high ? 5 : 2;
  const spot: Vec2 = [(line[0][0] + line[line.length - 1][0]) / 2, back || (line[0][1] + line[line.length - 1][1]) / 2];
  const profileAt = (x: number, z: number, y: number, y2: number, bulge: number): Vec3[] => {
    const towardsAxis = (share: number): Vec2 => [lerp(x, spot[0], share), lerp(z, spot[1], share)];
    const [spot2, spot3, spot4, spot5] = [0.12, 0.035 * bulge, 0.12, 0.62].map(towardsAxis);
    return [
      [spot2[0], y - 0.35, spot2[1]],
      [spot2[0], y, spot2[1]],
      [x, y, z],
      [spot3[0], lerp(y2, y, 0.45), spot3[1]],
      [spot4[0], y2, spot4[1]],
      [spot5[0], lerp(y2, foot, 0.7), spot5[1]],
      [spot[0], foot, spot[1]]
    ];
  };
  for (let i = 1; i < line.length; i++) {
    const before = line[i - 1];
    const after = line[i];
    const point: Vec3 = [(before[0] + after[0]) / 2 - spot[0], 0, (before[1] + after[1]) / 2 - spot[1]];
    const rows = Array.from({ length: steps + 1 }, (_, index): Vec3[] => {
      const share = index / steps;
      const bulge = 4 * share * (1 - share);
      const corner = [0, 1, 2, 3].map(($) => lerp(before[$], after[$], share));
      const x = spot[0] - corner[0];
      const y = spot[1] - corner[1];
      const size = hypot(x, y) || 1;
      return profileAt(
        corner[0] + (x / size) * 0.05 * bulge,
        corner[1] + (y / size) * 0.05 * bulge,
        corner[2] - 0.08 * bulge,
        corner[3] + 0.05 * bulge,
        bulge
      );
    });
    for (let j = 1; j <= steps; j++) {
      for (let k = 1; k < rows[0].length; k++) {
        const points: Vec3[] = [rows[j - 1][k - 1], rows[j][k - 1], rows[j][k], rows[j - 1][k]];
        const point2: Vec3 = k === 1 ? [-point[0], 0, -point[2]] : k === 2 ? [0, 1, 0] : k < 5 ? point : [0, -1, 0];
        mesh.flat([points[0], points[1], points[2]], point2);
        if (k < rows[0].length - 1) {
          mesh.flat([points[0], points[2], points[3]], point2);
        }
      }
    }
  }
};

const buildFunnelTop = (meshes: Meshes, high: boolean) => {
  const mesh = meshIn(meshes, 'concrete');
  for (const ledge of FUNNEL_LEDGES) {
    buildFunnel(mesh, ledge, high);
  }
  mesh.level([...FUNNEL_LEDGES[0].line.map(([x, z]): Vec2 => [x, z]), [22.62, -14.66]], INNER_FLIGHT.high - 0.02, 1);
  const points = FUNNEL_LEDGES[0].line.map(([x, z, top]): Vec3 => [x, top + 0.62, z]);
  const mesh2 = meshIn(meshes, 'wax');
  mesh2.tube(points, 0.02, high ? 5 : 3);
  if (high) {
    for (const [x, y, z] of points) {
      mesh2.rod([x, y - 0.7, z], [x, y, z], 0.013, 0.013, 4);
    }
  }
  const { x, z, r, y } = FUNNEL_RINGS;
  const ringAt = (radius: number, y2: number, dip: number): Vec3[] =>
    Array.from({ length: 17 }, (_, index): Vec3 => {
      const angle = (index / 16) * TAU;
      const pinch = index % 2 ? cos(PI / 8) * 0.97 : 1;
      return [x + sin(angle) * radius * pinch, y2 - (index % 2 ? dip : 0), z + cos(angle) * radius * pinch];
    });
  const rows: Vec3[][] = [
    ringAt(r * 0.16, y[0], 0),
    ringAt(r * 0.2, y[1], 0),
    ringAt(r * 0.72, y[2], 0),
    ringAt(r * 0.95, y[3], 0),
    ringAt(r, y[4], 0.16),
    ringAt(r * 0.88, y[4], 0.16),
    ringAt(r * 0.88, y[3], 0)
  ];
  for (let i = 1; i < rows.length; i++) {
    for (let j = 1; j < 17; j++) {
      const point = rows[i - 1][j - 1];
      const point2 = rows[i - 1][j];
      const point3 = rows[i][j];
      const point4 = rows[i][j - 1];
      const point5: Vec3 = [(point[0] + point2[0]) / 2 - x, 0, (point[2] + point2[2]) / 2 - z];
      const point6: Vec3 =
        i < 5 ? [point5[0], i < 4 ? -0.3 : 0, point5[2]] : i === 5 ? [0, 1, 0] : [-point5[0], 0, -point5[2]];
      mesh.flat([point, point2, point3], point6);
      mesh.flat([point, point3, point4], point6);
    }
  }
  mesh.level(
    rows[0].slice(1).map(([x, , z]): Vec2 => [x, z]),
    y[0],
    -1
  );
  mesh.level(
    rows[rows.length - 1].slice(1).map(([x, , z]): Vec2 => [x, z]),
    y[3],
    1
  );
};

const lowArch = (half: number, springing: number, rise: number, steps: number): Vec2[] => {
  const radius = (half * half + rise * rise) / (2 * half);
  const angle = atan(rise, radius - half);
  const outline = Array.from({ length: steps + 1 }, (_, index): Vec2 => {
    const angle2 = (index / steps) * angle;
    return [half - radius + radius * cos(angle2), springing + radius * sin(angle2)];
  });
  return [...outline.slice(0, -1).map(([x, y]): Vec2 => [-x, y]), ...outline.reverse()];
};

const buildWallShafts = (meshes: Meshes, high: boolean) => {
  const mesh = meshIn(meshes, 'ashlar');
  const wallZ = AMBULATORY_WALL_LOW[2][1];
  const half = WALL_SHAFTS.half;
  const steps = high ? 10 : 4;
  mesh.upright(AMBULATORY_WALL_LOW, 0, WALL_TOP, { flip: true });
  for (const x of WALL_SHAFTS.x) {
    WALL_SHAFTS.y.forEach((foot, index) => {
      const top = WALL_SHAFTS.y[index + 1] ?? WALL_TOP;
      const z2 = wallZ + 0.03 * (index + 1);
      const high = min(index < 2 ? 0.5 : 0.85, top - foot);
      const arcAt = (foot: number): Vec3[] =>
        Array.from({ length: steps + 1 }, (_, index): Vec3 => {
          const angle = PI - (index / steps) * PI;
          return [x + cos(angle) * half, foot, z2 + sin(angle) * half];
        });
      skinRows(mesh, [arcAt(foot), arcAt(foot + high)]);
      mesh.flat(arcAt(foot), [0, -1, 0]).flat(arcAt(foot + high), [0, 1, 0]);
      mesh.box(x - half, x + half, foot + 0.01, top, wallZ, z2 + 0.04, 0, ['-z', 'bottom', 'top']);
    });
  }
  const { line, y } = STAIR_POST;
  meshIn(meshes, 'dressed').upright(line, y[0], y[1], { flip: true }).level(line, y[0], -1).level(line, y[1], 1);
};

const buildAmbulatoryFloor = (meshes: Meshes) => {
  const outline: Vec2[] = [
    [0, -13.89],
    [13.7, -13.89],
    [14.42, -14.6],
    [15.58, -14.6],
    [16.61, -16.11],
    [16.02, -16.74],
    [15.41, -17.62],
    [18.4, -18.2],
    [22.3, -18.5],
    [22.3, -20.65],
    [20.96, -22.45],
    [18.43, -23.21],
    [15.91, -22.9],
    [15.91, -24.6]
  ];
  const outline2 = Array.from({ length: 7 }, (_, index): Vec2 => {
    const angle = PI / 2 - ((index + 1) / 7) * (PI / 2) * 0.999;
    return [sin(angle) * 16.2, CHAPELS.z - cos(angle) * 16.2];
  });
  const outline3: Vec2[] = [...outline, ...outline2];
  const outline4 = [...outline3, ...outline3.map(([x, z]): Vec2 => [-x, z]).reverse()].filter(
    ([x, z], index, outline) => !index || hypot(x - outline[index - 1][0], z - outline[index - 1][1]) > 0.02
  );
  meshIn(meshes, 'floor').level(outline4, AMBULATORY.floor);
  for (const side of [1, -1]) {
    meshIn(meshes, 'floor').upright(
      outline.slice(0, 5).map(([x, z]): Vec2 => [x * side, z]),
      0,
      AMBULATORY.floor,
      { flip: side < 0 }
    );
  }
};

export const buildAmbulatory = (model: Model) => {
  const { high } = model;
  const places = Array.from({ length: CHAPELS.count }, (_, index) => index - 3).flatMap((chapel) =>
    [1, -1].map((side) => placed(0, 0, CHAPELS.z, -chapel * CHAPELS.turn, [side, 1, 1]))
  );
  const meshes: Meshes = {};
  const meshes2: Meshes = {};
  vaultFront(meshes, 3.04, true, high);
  ringJamb(meshes2);
  buildBalcony(meshes2, BALCONY.chapel, BALCONY.edge, (reach) => [sin(PI / 14) * reach, -cos(PI / 14) * reach], high);
  addMeshes(model, meshes, places);
  addMeshes(model, meshes2, places);
  const [farBay, nearBay] = RING_BAYS.mids;
  const bayPlace = (z: number, z2: number, side: number) => basis([0, 0, z], [0, 0, z2], [0, 1, 0], [-side, 0, 0]);
  const spot: Vec2 = [1, -1];
  const meshes3: Meshes = {};
  const meshes4: Meshes = {};
  vaultFront(meshes3, RING_BAYS.short, false, high, RING_BAYS.lift);
  vaultFront(meshes4, RING_BAYS.long, false, high);
  const meshes5: Meshes = {};
  const meshes6: Meshes = {};
  buildBalcony(meshes5, BALCONY.side, BALCONY.sideEdge, (reach) => [BALCONY.bay.near, -reach], high, {
    dip: BALCONY.dip,
    end: true
  });
  buildBalcony(meshes6, BALCONY.slant, BALCONY.sideEdge, (reach) => [BALCONY.bay.far, -reach], high, {
    dip: BALCONY.dip
  });
  addMeshes(
    model,
    meshes5,
    spot.map((side) => bayPlace(BALCONY.bay.mid, 1, side))
  );
  addMeshes(
    model,
    meshes6,
    spot.map((side) => bayPlace(BALCONY.bay.mid, -1, side))
  );
  addMeshes(
    model,
    meshes3,
    spot.flatMap((side) => [bayPlace(farBay, 1, side), bayPlace(nearBay, -1, side)])
  );
  addMeshes(
    model,
    meshes4,
    spot.flatMap((side) => [bayPlace(farBay, -1, side), bayPlace(nearBay, 1, side)])
  );
  const meshes7: Meshes = {};
  cornerVault(meshes7, high);
  buildSpiralStair(meshes7, high);
  const meshes8: Meshes = {};
  const meshes9: Meshes = {};
  buildAmbulatoryWall(meshes7, meshes8, meshes9, high);
  buildFlight(meshes8, OUTER_FLIGHT, high);
  buildFlight(meshes9, INNER_FLIGHT, high);
  buildFunnel(meshIn(meshes7, 'concrete'), FUNNEL, high);
  buildFunnelTop(meshes9, high);
  buildWallShafts(meshes7, high);
  const [outerX, outerZ] = COLUMNS.outer.at[0];
  for (const [x, z] of [
    [outerX, outerZ],
    [CORNER_POINT[0], CORNER_POINT[2]]
  ]) {
    meshIn(meshes7, 'concrete').lathe(
      x,
      0,
      z,
      [
        [0.95, RING_VAULT.floor - 0.1],
        [0.78, 16],
        [0.74, WALL_TOP]
      ],
      8,
      true
    );
  }
  addMeshes(model, meshes7, [placed(0, 0, 0), placed(0, 0, 0, 0, [-1, 1, 1])]);
  addMeshes(model, meshes8);
  addMeshes(model, meshes9, [placed(0, 0, 0, 0, [-1, 1, 1])]);
  const meshes10: Meshes = {};
  buildAmbulatoryFloor(meshes10);
  addMeshes(model, meshes10);
};
