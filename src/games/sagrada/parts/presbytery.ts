// 内陣の階段・床・調度。
import { Matrix4, SplineCurve, TorusGeometry, Vector2 } from 'three';
import { MATERIALS } from '../materials';
import { lerp } from '../math';
import { createMesh, type Mesh, placed, ring } from '../mesh';
import type { Model } from '../model';
import { PRESBYTERY } from '../plan';
import type { Literal, Vec2, Vec3 } from '../types';

const STEPS = {
  steps: [
    [
      [3.58, -6.79],
      [3.83, -6.85],
      [5.79, -8.78],
      [5.92, -9.14],
      [5.92, -10.69],
      [5.79, -11.05],
      [5.54, -11.29]
    ],
    [
      [3.44, -7.18],
      [3.65, -7.23],
      [5.41, -8.96],
      [5.54, -9.28],
      [5.54, -10.59],
      [5.3, -11.05]
    ],
    [
      [3.3, -7.57],
      [3.5, -7.62],
      [5.04, -9.14],
      [5.14, -9.41],
      [5.14, -10.48],
      [4.97, -10.72]
    ],
    [
      [3.17, -7.96],
      [3.42, -8.06],
      [4.66, -9.31],
      [4.76, -9.56],
      [4.76, -10.45]
    ],
    [
      [3.02, -8.35],
      [3.23, -8.44],
      [4.28, -9.48],
      [4.37, -9.7],
      [4.37, -10.15]
    ],
    [
      [2.88, -8.73],
      [3.06, -8.81],
      [3.91, -9.66],
      [3.91, -10.15]
    ],
    [
      [2.73, -9.13],
      [2.88, -9.19],
      [3.52, -9.84],
      [3.56, -10.15]
    ],
    [
      [2.59, -9.52],
      [3.16, -10.01],
      [3.19, -10.15]
    ],
    [
      [2.5, -9.92],
      [2.96, -10.37]
    ],
    [
      [2.33, -10.3],
      [2.65, -10.66]
    ],
    [[2.17, -10.68]]
  ],
  platform: [
    [2.17, -10.68],
    [2.42, -10.92],
    [2.6, -10.72],
    [3.19, -10.1],
    [4.42, -10.1],
    [4.97, -10.72],
    [7.5, -13.25],
    [7.5, -14.24]
  ],
  twelfth: [
    [1.76, -13.03],
    [2.85, -14.09],
    [7.22, -14.09]
  ],
  top: [
    [1.6, -13.41],
    [2.73, -14.48],
    [7.22, -14.48]
  ],
  edge: [
    [7.6, -14.8],
    [8.05, -16.2],
    [8.52, -19.35],
    [8.77, -23.67],
    [7.88, -27.45],
    [5.47, -30.5],
    [1.97, -32.22]
  ],
  octagon: [
    [1.08, -17.2],
    [2.36, -16.2],
    [2.36, -14.86],
    [1.43, -13.81]
  ],
  wood: [
    [0.99, -16.92],
    [1.63, -16.41],
    [1.1, -15.75]
  ],
  stair: [
    [8.75, -13.35],
    [8.77, -15.1],
    [8.62, -15.8],
    [8.2, -16.5]
  ],
  posts: {
    right: [
      [2.34, -10.8, 0],
      [2.95, -10.38, 0],
      [4.43, -10.16, 0],
      [5.1, -10.9, 0],
      [5.88, -11.68, 0],
      [6.65, -12.45, 0],
      [7.42, -13.22, 0],
      [7.42, -14.05, 0]
    ],
    left: [
      [2.34, -10.8, 0],
      [3.12, -10.2, 0.21],
      [3.52, -10.17, 0.21],
      [3.94, -10.17, 0.21],
      [4.36, -10.17, 0.21],
      [5.1, -10.9, 0],
      [5.88, -11.68, 0],
      [6.65, -12.45, 0],
      [7.42, -13.22, 0],
      [7.42, -14.05, 0]
    ]
  },
  far: [
    [
      [8.12, -16.9],
      [8.47, -18.6]
    ],
    [
      [8.6, -20.1],
      [8.78, -22.95]
    ],
    [
      [8.65, -24.4],
      [7.97, -26.75]
    ],
    [
      [7.4, -28.1],
      [5.9, -30]
    ]
  ]
} satisfies Literal;

export const mirroredLine2 = (line: Vec2[]): Vec2[] => line.map(([x, z]): Vec2 => [-x, z]);

const fullLine = (outline: Vec2[]): Vec2[] => [...mirroredLine2(outline).reverse(), [0, outline[0][1]], ...outline];

export const CHOIR = {
  y: [2.07, 2.22],
  tread: 5.18,
  edge: 5.55,
  low: -14.86,
  end: -14.12,
  outer: [
    [7.3, -14.12],
    [7.5, -14.8],
    [7.95, -16.2],
    [8.42, -19.35],
    [8.67, -23.67],
    [8.25, -25.95]
  ]
} satisfies Literal;

export const CHOIR_LEVELS = [
  {
    y: CHOIR.y[0],
    line: [
      [CHOIR.tread, -23.53],
      [CHOIR.tread, CHOIR.low],
      [CHOIR.edge, CHOIR.low],
      [CHOIR.edge, -23.53]
    ]
  },
  { y: CHOIR.y[1], line: [[CHOIR.edge, -25.95], [CHOIR.edge, CHOIR.end], ...CHOIR.outer] }
] satisfies Literal;

export const FLOOR_LEVELS = [
  ...CHOIR_LEVELS.flatMap(({ y, line }): { y: number; line: Vec2[] }[] => [
    { y, line },
    { y, line: mirroredLine2(line) }
  ]),
  ...STEPS.steps.slice(0, -1).map((outline, index): { y: number; line: Vec2[] } => {
    const [halfWide] = outline[outline.length - 1];
    return { y: (index + 1) * PRESBYTERY.riser, line: [...fullLine(outline), [halfWide, -11.4], [-halfWide, -11.4]] };
  }),
  { y: PRESBYTERY.front + PRESBYTERY.riser, line: [...fullLine(STEPS.twelfth), [7.22, -14.6], [-7.22, -14.6]] },
  { y: PRESBYTERY.front, line: [...fullLine(STEPS.platform), [7.22, -14.6], [-7.22, -14.6]] },
  { y: PRESBYTERY.floor, line: [...fullLine(STEPS.top), ...STEPS.edge, ...mirroredLine2(STEPS.edge).reverse()] }
] satisfies Literal;

export const addBlock = (mesh: Mesh, outline: Vec2[], high: number, top: number, under = false) => {
  const area = outline.reduce((sum, [x, z], index) => {
    const [x2, z2] = outline[(index + 1) % outline.length];
    return sum + x * z2 - x2 * z;
  }, 0);
  mesh.upright(outline, high, top, { closed: true, flip: area > 0 });
  mesh.level(outline, top);
  if (under) {
    mesh.level(outline, high, -1);
  }
  return mesh;
};

export const addChair = (
  model: Model,
  x: number,
  x2: number,
  z: number,
  { arms = false, carved = false, turn = 0 }: { turn?: number; arms?: boolean; carved?: boolean } = {}
) => {
  const walnutMesh = createMesh();
  const sideways = (x: number) => new Matrix4().set(0, 0, 1, x, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1);
  if (arms) {
    const halfWide = 0.28;
    const halfDeep = 0.21;
    walnutMesh.box(-halfWide + 0.045, halfWide - 0.045, 0.455, 0.482, -halfDeep + 0.03, halfDeep + 0.02);
    walnutMesh.box(-halfWide + 0.05, halfWide - 0.05, 0.395, 0.455, halfDeep - 0.045, halfDeep - 0.02, 0, ['top']);
    for (const side of [-1, 1]) {
      const [left, right] = side < 0 ? [-halfWide, -halfWide + 0.05] : [halfWide - 0.05, halfWide];
      walnutMesh.box(left, right, 0, 0.66, halfDeep - 0.055, halfDeep - 0.003, 0, ['top']);
      walnutMesh.box(left, right, 0, 0.74, -halfDeep, -halfDeep + 0.05);
      walnutMesh.box(left + 0.01, right - 0.01, 0.39, 0.455, -halfDeep + 0.05, halfDeep - 0.055);
      const outline: Vec2[] = model.high
        ? [
            [-halfDeep + 0.05, 0.605],
            [-0.02, 0.645],
            [0.06, 0.662],
            [0.16, 0.658],
            [halfDeep + 0.05, 0.64],
            [halfDeep + 0.055, 0.66],
            [halfDeep + 0.015, 0.69],
            [0.13, 0.712],
            [0.05, 0.708],
            [-0.05, 0.69],
            [-halfDeep + 0.05, 0.705]
          ]
        : [
            [-halfDeep + 0.05, 0.62],
            [halfDeep + 0.05, 0.64],
            [halfDeep, 0.7],
            [-halfDeep + 0.05, 0.705]
          ];
      walnutMesh.board(
        outline.map(([x2, y2]): Vec2 => [-x2, y2]),
        [],
        0.06,
        sideways(right + 0.005),
        { back: true }
      );
    }
    walnutMesh.box(-halfWide + 0.05, halfWide - 0.05, 0.69, 0.74, -halfDeep, -halfDeep + 0.04);
    const outline: Vec2[] = [
      [0.17, 0.955],
      [0.187, 0.947],
      [0.193, 0.928],
      [0.19, 0.67],
      [0, 0.485]
    ];
    const outline2: Vec2[] = [
      ...outline,
      ...outline
        .slice(0, 4)
        .map(([x2, y2]): Vec2 => [-x2, y2])
        .reverse()
    ];
    walnutMesh.board(outline2, [], 0.035, placed(0, 0, -halfDeep + 0.08), { back: true });
    if (carved) {
      const steps = model.high ? 26 : 8;
      walnutMesh.sheet(steps, steps, (share, share2) => {
        const y = lerp(0.545, 0.925, share2);
        const halfAt = 0.155 * Math.min(1, (y - 0.5) / 0.19);
        const x = lerp(-halfAt, halfAt, share);
        const y2 = Math.min(1, Math.min(share, 1 - share, share2, 1 - share2) * 9);
        const carving = Math.sin(x * 95 + Math.sin(y * 60) * 1.6) * Math.sin(y * 120 + Math.sin(x * 40) * 2) * 0.006;
        return [x, y, -halfDeep + 0.081 + y2 * (0.004 + carving)];
      });
    }
  } else {
    const halfWide = 0.195;
    const halfDeep = 0.19;
    walnutMesh.box(-halfWide - 0.005, halfWide + 0.005, 0.405, 0.43, -halfDeep + 0.02, halfDeep + 0.012);
    for (const side of [-1, 1]) {
      const [left, right] = side < 0 ? [-halfWide, -halfWide + 0.042] : [halfWide - 0.042, halfWide];
      walnutMesh.box(left, right, 0, 0.405, halfDeep - 0.042, halfDeep, 0, ['top']);
      walnutMesh.board(
        [
          [-halfDeep, 0],
          [-halfDeep + 0.045, 0],
          [-halfDeep + 0.045, 0.43],
          [-halfDeep + 0.012, 0.735],
          [-halfDeep + 0.002, 0.752],
          [-halfDeep - 0.018, 0.752],
          [-halfDeep - 0.028, 0.735],
          [-halfDeep, 0.4]
        ].map(([x2, y2]): Vec2 => [-x2, y2]),
        [],
        right - left,
        sideways(right),
        { back: true }
      );
      walnutMesh.box(left + 0.008, right - 0.008, 0.345, 0.405, -halfDeep + 0.045, halfDeep - 0.042, 0, ['top']);
    }
    walnutMesh.box(-halfWide + 0.042, halfWide - 0.042, 0.345, 0.405, halfDeep - 0.034, halfDeep - 0.008, 0, ['top']);
    for (const [low, tall, lean] of [
      [0.665, 0.075, 0.02],
      [0.545, 0.06, 0.008]
    ]) {
      walnutMesh.box(
        -halfWide + 0.04,
        halfWide - 0.04,
        low,
        low + tall,
        -halfDeep - lean + 0.012,
        -halfDeep - lean + 0.034
      );
    }
  }
  model.add(MATERIALS.walnut, walnutMesh, placed(x, x2, z, turn));
};

const buildSteps = (model: Model) => {
  const stepMesh = createMesh();
  STEPS.steps.forEach((step, index) => {
    const outline = fullLine(step);
    const top = (index + 1) * PRESBYTERY.riser;
    const spot = step[step.length - 1];
    stepMesh.upright(outline, top - PRESBYTERY.riser, top);
    if (index < STEPS.steps.length - 1) {
      const backZ = Math.min(spot[1], -10.75) - 0.1;
      stepMesh.level([...outline, [spot[0], backZ], [-spot[0], backZ]], top);
    }
  });
  model.add(MATERIALS.step, stepMesh);
  const front = PRESBYTERY.front;
  const marbleMesh = createMesh();
  const dressedMesh = createMesh();
  const whiteMesh = createMesh();
  marbleMesh.level([...fullLine(STEPS.platform), [7.22, -14.6], [-7.22, -14.6]], front);
  for (const side of [1, -1]) {
    const outline = STEPS.platform.map(([x, z]): Vec2 => [x * side, z]);
    whiteMesh.upright(outline.slice(0, 6), 0, front, { flip: side < 0 });
    dressedMesh.upright(outline.slice(5), 0, front, { flip: side < 0 });
  }
  const outline: Vec2[] = [
    [2.17, -10.86],
    [2.42, -11.06],
    [2.65, -10.86],
    [3.24, -10.24],
    [4.36, -10.24],
    [4.87, -10.82],
    [7.36, -13.31],
    [7.36, -14.1]
  ];
  const stepMesh2 = createMesh();
  for (const side of [1, -1]) {
    for (let i = 1; i < outline.length; i++) {
      const onSide = ([x, z]: Vec2): Vec2 => [x * side, z];
      stepMesh2.level(
        [
          onSide(STEPS.platform[i - 1]),
          onSide(i === outline.length - 1 ? [7.5, -14.1] : STEPS.platform[i]),
          onSide(outline[i]),
          onSide(outline[i - 1])
        ],
        front + 0.006
      );
    }
  }
  model.add(MATERIALS.step, stepMesh2);
  model.add(MATERIALS.marble, marbleMesh);
  model.add(MATERIALS.dressed, dressedMesh);
  model.add(MATERIALS.white, whiteMesh);
  const stepMesh3 = createMesh();
  const outlines: Vec2[][] = [fullLine(STEPS.twelfth), fullLine(STEPS.top)];
  stepMesh3.upright(outlines[0], front, front + PRESBYTERY.riser);
  stepMesh3.upright(outlines[1], front + PRESBYTERY.riser, PRESBYTERY.floor);
  model.add(MATERIALS.step, stepMesh3);
  model.add(
    MATERIALS.marble,
    createMesh().level([...outlines[0], [7.22, -14.6], [-7.22, -14.6]], front + PRESBYTERY.riser)
  );
};

const buildPresbyteryFloor = (model: Model) => {
  const floor = PRESBYTERY.floor;
  const outline: Vec2[] = [...fullLine(STEPS.top), ...STEPS.edge, ...mirroredLine2(STEPS.edge).reverse()];
  model.add(MATERIALS.marble, createMesh().level(outline, floor));
  const dressedMesh = createMesh();
  for (const side of [1, -1]) {
    dressedMesh.upright(
      [STEPS.top[2], ...STEPS.edge, [0, -32.2]].map(([x, z]): Vec2 => [x * side, z]),
      0,
      floor,
      { flip: side < 0 }
    );
  }
  model.add(MATERIALS.dressed, dressedMesh);
  const redMesh = createMesh();
  const parquetMesh = createMesh();
  const whiteMesh = createMesh();
  const strips = (mesh: Mesh, from: number, to: number, near: number, far: number, lift = 0.006) => {
    for (const side of [1, -1]) {
      mesh.level(
        [
          [from * side, near],
          [to * side, near],
          [to * side, far],
          [from * side, far]
        ],
        floor + lift
      );
    }
  };
  strips(redMesh, 2.15, 2.46, -23.53, -16.96);
  strips(redMesh, 2.46, 5.18, -17.25, -16.96);
  strips(redMesh, 2.33, 5.18, -16.17, -14.86);
  strips(parquetMesh, 2.46, 5.18, -23.53, -17.25);
  const fullOutline = (outline: Vec2[]): Vec2[] => [...outline, ...mirroredLine2(outline).reverse()];
  whiteMesh.level(fullOutline(STEPS.octagon), floor + 0.01, 1, [fullOutline(STEPS.wood)]);
  parquetMesh.level(fullOutline(STEPS.wood), floor + 0.006);
  const stepMesh = createMesh();
  for (const side of [1, -1]) {
    stepMesh.level(
      [
        [1.6, -13.41],
        [2.73, -14.48],
        [5.55, -14.48],
        [5.55, -14.86],
        [2.36, -14.86],
        [1.43, -13.81]
      ].map(([x, z]): Vec2 => [x * side, z]),
      floor + 0.006
    );
  }
  model.add(MATERIALS.step, stepMesh);
  const sides = model.high ? 56 : 24;
  const y = -23.5;
  const border: Vec2[] = [
    [0.49, -22.96],
    ...ring(0, y, 0.49, 0.49, sides).filter(([, z]) => z <= y + 0.001),
    [-0.49, -22.96]
  ];
  border.sort((a, b) => Math.atan2(a[1] - y, a[0]) - Math.atan2(b[1] - y, b[0]));
  redMesh.level(border, floor + 0.006);
  const outline2 = ring(0, y, 0.428, 0.428, sides);
  const jmjMesh = createMesh().flat(
    outline2.map(([x, z]): Vec3 => [x, floor + 0.012, z]),
    [0, 1, 0],
    outline2.map(([x, z]): Vec2 => [0.5 + x * 1.126, 0.5 - (z - y) * 1.126])
  );
  model.add(MATERIALS.red, redMesh);
  model.add(MATERIALS.parquet, parquetMesh);
  model.add(MATERIALS.white, whiteMesh);
  model.add(MATERIALS.jmj, jmjMesh);
};

const buildAltarStair = (model: Model) => {
  const curve = new SplineCurve(STEPS.stair.map(([x, z]) => new Vector2(x, z)));
  const count = 13;
  const halfWide = 0.45;
  const stairSpot = (along: number, across: number): Vec2 => {
    const spot = curve.getPointAt(along);
    const tangent = curve.getTangentAt(along);
    return [spot.x + tangent.y * across * halfWide, spot.y - tangent.x * across * halfWide];
  };
  const stepMesh = createMesh();
  const ironMesh = createMesh();
  for (let i = 0; i < count; i++) {
    const from = i / count;
    const to = (i + 1) / count;
    addBlock(
      stepMesh,
      [stairSpot(from, 1), stairSpot(to, 1), stairSpot(to, -1), stairSpot(from, -1)],
      0,
      (i + 1) * PRESBYTERY.riser
    );
  }
  for (const side of [1, -1]) {
    const points = Array.from({ length: count + 1 }, (_, index): Vec3 => {
      const [x, z] = stairSpot(index / count, side * 0.92);
      return [x, index * PRESBYTERY.riser + 0.95, z];
    });
    ironMesh.tube(points, 0.022, 5);
    for (let index = 0; index <= count; index += model.high ? 2 : 4) {
      const [x, y, z] = points[index];
      ironMesh.rod([x, y - 0.95, z], [x, y, z], 0.015, 0.015, 4);
    }
  }
  for (const side of [1, -1]) {
    const matrix = placed(0, 0, 0, 0, [side, 1, 1]);
    model.add(MATERIALS.step, stepMesh, matrix);
    model.add(MATERIALS.iron, ironMesh, matrix);
  }
};

const buildRailings = (model: Model) => {
  const x = 0.455;
  const x2 = 0.79;
  const thin = 0.0075;
  const ironMesh = createMesh();
  const ironMesh2 = createMesh().shape(new TorusGeometry(0.171, thin, 3, model.high ? 24 : 10));
  const circles: Matrix4[] = [];
  const addOval = (point: Vec3, spot: Vec2, slope: number) => {
    const steps = model.high ? 28 : 12;
    const halfHigh = (x2 + slope - x) / 2 + 0.171;
    const middle = (x2 + slope + x) / 2;
    ironMesh.tube(
      Array.from({ length: steps + 1 }, (_, index): Vec3 => {
        const angle = (index / steps) * Math.PI * 2;
        const cosine = Math.cos(angle);
        const swing = Math.sin(angle) * Math.abs(cosine) ** 0.65 * 0.171 * 1.35 * Math.sign(cosine);
        return [point[0] + spot[0] * swing, point[1] + middle + cosine * halfHigh, point[2] + spot[1] * swing];
      }),
      thin,
      3
    );
  };
  const addFence = (side: number, y: number, points: Vec3[], gate: number = -1) => {
    points.forEach(([x3, y2, z], index) => {
      const x4 = x3 * side;
      if (index !== gate && index !== gate + 1) {
        ironMesh.rod([x4, y, y2], [x4, y + 0.95 + z, y2], 0.017, 0.017, model.high ? 6 : 4);
        ironMesh.ball([x4, y + 0.95 + z, y2], 0.022, 0.022, 0.022, model.high ? 6 : 4);
      }
      if (!index) return;
      const [beforeX, z2, y3] = points[index - 1];
      const x5 = beforeX * side;
      const x6 = Math.hypot(x4 - x5, y2 - z2);
      const spot: Vec2 = [(x4 - x5) / x6, (y2 - z2) / x6];
      const turn = Math.atan2(-spot[1], spot[0]);
      if (gate >= 0 && index === gate + 1) return;
      const panels = Math.max(1, Math.round(x6 / 0.36));
      for (let i = 0; i < panels; i++) {
        const share = (i + 0.5) / panels;
        const point: Vec3 = [lerp(x5, x4, share), y, lerp(z2, y2, share)];
        const slant = lerp(y3, z, share);
        if (slant > 0.03) {
          addOval(point, spot, slant);
          continue;
        }
        circles.push(placed(point[0], y + x, point[2], turn), placed(point[0], y + x2, point[2], turn));
        if (!model.high) continue;
        for (const shift of i ? [-0.5] : [-0.46, panels - 0.54]) {
          for (const height of [x, x2]) {
            const share = (i + 0.5 + shift) / panels;
            ironMesh.rod(
              [lerp(x5, x4, share), y + height - 0.032, lerp(z2, y2, share)],
              [lerp(x5, x4, share), y + height + 0.032, lerp(z2, y2, share)],
              0.016,
              0.016,
              4
            );
          }
        }
      }
      for (const [height, before, after] of [
        [x, 0, 0],
        [x2, y3, z]
      ]) {
        ironMesh.rod([x5, y + height + before, z2], [x4, y + height + after, y2], 0.011, 0.011, 4);
      }
    });
    if (gate >= 0) {
      for (const post of [gate, gate + 1]) {
        const [postX, z, postLift] = points[post];
        const inward = post === gate ? 1 : -1;
        const bracket = (out: number, up: number): Vec3 => [(postX + inward * out) * side, y + up, z];
        ironMesh.tube(
          [
            bracket(0, x),
            bracket(0.05, x + 0.02),
            bracket(0.075, x + 0.09),
            bracket(0.075, x2 + postLift - 0.09),
            bracket(0.05, x2 + postLift - 0.02),
            bracket(0, x2 + postLift)
          ],
          0.011,
          4
        );
      }
    }
  };
  addFence(1, PRESBYTERY.front, STEPS.posts.right);
  addFence(-1, PRESBYTERY.front, STEPS.posts.left, 2);
  for (const side of [1, -1]) {
    for (const [[fromX, fromZ], [toX, toZ]] of STEPS.far) {
      const posts = Math.max(1, Math.round(Math.hypot(toX - fromX, toZ - fromZ) / 1.09));
      addFence(
        side,
        PRESBYTERY.floor - 0.12,
        Array.from(
          { length: posts + 1 },
          (_, index): Vec3 => [lerp(fromX, toX, index / posts), lerp(fromZ, toZ, index / posts), 0]
        )
      );
    }
  }
  model.many(MATERIALS.iron, ironMesh2, circles);
  model.add(MATERIALS.iron, ironMesh);
};

const buildFurnishings = (model: Model) => {
  const ironMesh = createMesh();
  const waxMesh = createMesh();
  const altarMesh = createMesh();
  const sides = model.high ? 12 : 6;
  for (const side of [-1, 1]) {
    const x = side * 1.48;
    ironMesh.box(x - 0.09, x + 0.09, PRESBYTERY.floor + 0.01, PRESBYTERY.floor + 0.03, -15.72, -15.1);
    for (const z of [-15.6, -15.4, -15.2]) {
      ironMesh.rod([x, PRESBYTERY.floor + 0.02, z], [x, 2.835, z], 0.019, 0.019, model.high ? 8 : 5);
      ironMesh.lathe(
        x,
        2.83,
        z,
        [
          [0.02, -0.02],
          [0.055, 0.004],
          [0.057, 0.02],
          [0.03, 0.022]
        ],
        sides
      );
      waxMesh.lathe(
        x,
        2.85,
        z,
        [
          [0.029, 0],
          [0.029, 0.166],
          [0.024, 0.172],
          [0, 0.166]
        ],
        sides
      );
      ironMesh.rod([x, 3.012, z], [x + 0.002, 3.032, z], 0.0025, 0.0015, 3);
    }
  }
  const candleX = -4.85;
  const candleZ = -12.35;
  const front = PRESBYTERY.front;
  altarMesh.lathe(
    candleX,
    front,
    candleZ,
    [
      [0.168, 0.14],
      [0.165, 0.2],
      [0.143, 0.6],
      [0.118, 1.1],
      [0.1, 1.45],
      [0.098, 1.6]
    ],
    model.high ? 20 : 8
  );
  ironMesh.lathe(
    candleX,
    front,
    candleZ,
    [
      [0.1, 0.1],
      [0.195, 0.11],
      [0.195, 0.16],
      [0.18, 0.165]
    ],
    model.high ? 20 : 8
  );
  ironMesh.lathe(
    candleX,
    front,
    candleZ,
    [
      [0.1, 1.595],
      [0.13, 1.6],
      [0.13, 1.63],
      [0.06, 1.66],
      [0.2, 1.69],
      [0.27, 1.7],
      [0.2, 1.706],
      [0.05, 1.7]
    ],
    model.high ? 20 : 8
  );
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.35;
    const legPoint = (radius: number, lift: number): Vec3 => [
      candleX + Math.cos(angle) * radius,
      front + lift,
      candleZ + Math.sin(angle) * radius
    ];
    ironMesh.tube(
      model.high
        ? [
            legPoint(0.2, 0.36),
            legPoint(0.232, 0.38),
            legPoint(0.243, 0.32),
            legPoint(0.205, 0.24),
            legPoint(0.205, 0.17),
            legPoint(0.215, 0.1),
            legPoint(0.25, 0.04),
            legPoint(0.28, 0.012)
          ]
        : [legPoint(0.24, 0.36), legPoint(0.205, 0.17), legPoint(0.28, 0.012)],
      model.high ? [0.008, 0.01, 0.012, 0.015, 0.018, 0.018, 0.018, 0.02] : 0.017,
      model.high ? 6 : 4
    );
    ironMesh.tube(
      [legPoint(0.12, 1.62), legPoint(0.145, 1.6), legPoint(0.15, 1.5), legPoint(0.175, 1.2), legPoint(0.205, 1.02)],
      [0.012, 0.014, 0.012, 0.012, 0.016],
      model.high ? 5 : 3
    );
  }
  ironMesh.lathe(
    candleX,
    front + 1.78,
    candleZ,
    [
      [0.074, 0],
      [0.082, 0.004],
      [0.082, 0.03],
      [0.074, 0.034]
    ],
    sides
  );
  waxMesh.lathe(
    candleX,
    front,
    candleZ,
    [
      [0.071, 1.7],
      [0.069, 2.44],
      [0.06, 2.452],
      [0, 2.44]
    ],
    sides
  );
  model.add(MATERIALS.altar, altarMesh);
  model.add(MATERIALS.iron, ironMesh);
  model.add(MATERIALS.wax, waxMesh);
  for (const side of [-1, 1]) {
    addChair(model, side * 1.54, PRESBYTERY.floor, -24.585, { turn: -side * 0.93 });
  }
  addChair(model, -6.1, CHOIR_LEVELS[1].y, -15.35, { arms: true, carved: true, turn: Math.PI / 2 });
};

export const buildPresbytery = (model: Model) => {
  buildSteps(model);
  buildPresbyteryFloor(model);
  buildAltarStair(model);
  buildRailings(model);
  buildFurnishings(model);
};
