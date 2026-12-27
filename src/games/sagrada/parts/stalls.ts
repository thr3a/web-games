// biome-ignore-all lint/suspicious/noApproximativeNumericConstant: 定数に近いだけの、ただの座標
// 内陣の聖職者席とパイプオルガン。
import { SplineCurve, Vector2 } from 'three';
import { MATERIALS } from '../materials';
import { add, lerp, normalize, subtract, UP } from '../math';
import { basis, createMesh, type Mesh, placed } from '../mesh';
import type { Model } from '../model';
import { PRESBYTERY } from '../plan';
import type { Meshes, Pipe } from '../shapes';
import type { Literal, Vec2, Vec3 } from '../types';
import { addBlock, addChair, CHOIR, CHOIR_LEVELS, mirroredLine2 } from './presbytery';

const STALLS = {
  low: 2.07,
  high: 2.22,
  rows: [
    {
      front: [
        [1.32, -26.4],
        [1.92, -26.02],
        [2.78, -25],
        [3.17, -23.62]
      ],
      back: [
        [1.55, -26.93],
        [2.3, -26.55],
        [3.3, -25.28],
        [3.63, -23.62]
      ]
    },
    {
      front: [
        [1.26, -27.61],
        [2.6, -26.96],
        [3.77, -25.51],
        [4.2, -23.62]
      ],
      back: [
        [1.5, -28.1],
        [2.96, -27.4],
        [4.26, -25.76],
        [4.63, -23.62]
      ]
    }
  ],
  outer: [
    [
      [1.29, -28.7],
      [3.1, -27.83],
      [3.31, -28.34],
      [1.56, -29.18]
    ],
    [
      [3.33, -27.64],
      [4.58, -26.07],
      [5, -26.44],
      [3.77, -27.95]
    ],
    [
      [4.71, -25.81],
      [5.2, -23.62],
      [5.66, -23.62],
      [5.2, -25.95]
    ]
  ],
  side: [
    [-22.98, -19.62, 5],
    [-19.17, -16.97, 3]
  ],
  sideFront: 5.06,
  sideBack: 5.53,
  behind: [
    [-26.2, -24],
    [-22.85, -19.95],
    [-18.8, -16.75]
  ],
  step: [
    [-2.18, -23.53],
    [-1.96, -24.46],
    [-1.44, -25.07],
    [-0.5, -25.65],
    [-0.43, -25.37],
    [0.43, -25.37],
    [0.5, -25.65],
    [1.44, -25.07],
    [1.96, -24.46],
    [2.18, -23.53]
  ],
  band: [
    [-2.5, -23.53],
    [-2.27, -24.6],
    [-1.62, -25.36],
    [-0.62, -25.98],
    [-0.43, -26],
    [0.43, -26],
    [0.62, -25.98],
    [1.62, -25.36],
    [2.27, -24.6],
    [2.5, -23.53]
  ]
} satisfies Literal;

const ORGAN = {
  back: [
    [2.2, -32.25],
    [2.9, -32.55],
    [3.9, -32.4],
    [4.7, -31.9],
    [5.2, -31.3]
  ],
  pipes: [
    [4.951, -29.817, 5.9, 4.31, 0.032],
    [4.852, -29.821, 6.07, 4.23, 0.036],
    [4.752, -29.822, 6.25, 4.17, 0.041],
    [4.631, -29.823, 6.43, 4.1, 0.047],
    [4.503, -29.825, 6.67, 4.05, 0.052],
    [4.365, -29.831, 6.91, 3.99, 0.056],
    [4.212, -29.843, 7.14, 3.93, 0.061],
    [4.052, -29.869, 7.38, 3.87, 0.066],
    [3.886, -29.908, 7.67, 3.83, 0.073],
    [3.713, -29.957, 8.01, 3.78, 0.08],
    [3.53, -30.021, 8.35, 3.75, 0.083],
    [3.345, -30.099, 8.7, 3.73, 0.087],
    [3.159, -30.191, 9.08, 3.71, 0.091],
    [2.971, -30.296, 8.72, 3.73, 0.085],
    [2.797, -30.406, 8.37, 3.75, 0.08],
    [2.635, -30.519, 8.04, 3.78, 0.073],
    [2.488, -30.63, 7.72, 3.83, 0.068],
    [2.342, -30.754, 7.43, 3.89, 0.062],
    [2.22, -30.866, 7.17, 3.94, 0.056],
    [2.112, -30.97, 6.93, 4.01, 0.051],
    [2.013, -31.068, 6.68, 4.06, 0.047],
    [1.927, -31.154, 6.44, 4.12, 0.043],
    [1.851, -31.23, 6.25, 4.18, 0.039],
    [1.781, -31.3, 6.06, 4.25, 0.036],
    [1.722, -31.357, 5.88, 4.3, 0.033]
  ],
  slot: 4.83
} satisfies Literal;

const THRONE = {
  half: 0.91,
  fronts: [-26.2, -26.52, -26.81],
  tops: [2.22, 2.37, 2.52],
  back: -28.12,
  block: { half: 0.4, front: -27.12, top: 2.75 }
} satisfies Literal;

const mixSpots = (spot: Vec2, spot2: Vec2, share: number): Vec2 => [
  lerp(spot[0], spot2[0], share),
  lerp(spot[1], spot2[1], share)
];

const buildStall = (
  { wood, dark, back = wood, kick = wood }: Meshes,
  [spot, spot2, spot3, spot4]: Vec2[],
  options: { y: number; ends?: boolean[]; shelf?: boolean; bays?: number; tall?: number },
  high: boolean
) => {
  const { y, tall = 0.84, ends = [false, false], shelf } = options;
  const width = Math.hypot(spot2[0] - spot[0], spot2[1] - spot[1]);
  const seats = options.bays ?? Math.max(1, Math.round(width / 0.58));
  const at = (y4: number, back2: number, y3: number): Vec3 => {
    const [x, z] = mixSpots(mixSpots(spot, spot2, y4), mixSpots(spot4, spot3, y4), back2);
    return [x, y + y3, z];
  };
  const extrude = (mesh: Mesh, outline: Vec2[], from = 0, to = 1, capped = false, skip: number[] = []) => {
    const spot = outline.reduce(
      ([sumX, sumY], [x3, y4]) => [sumX + x3 / outline.length, sumY + y4 / outline.length],
      [0, 0]
    );
    const point = at((from + to) / 2, ...spot);
    outline.forEach((spot, index) => {
      if (skip.includes(index)) return;
      const spot2 = outline[(index + 1) % outline.length];
      const point2 = at((from + to) / 2, (spot[0] + spot2[0]) / 2, (spot[1] + spot2[1]) / 2);
      mesh.flat([at(from, ...spot), at(to, ...spot), at(to, ...spot2), at(from, ...spot2)], subtract(point2, point));
    });
    if (capped) {
      for (const [end, other] of [
        [from, to],
        [to, from]
      ]) {
        mesh.flat(
          outline.map((spot) => at(end, ...spot)),
          subtract(at(end, ...spot), at(other, ...spot))
        );
      }
    }
  };
  extrude(
    wood,
    high
      ? [
          [0.012, 0.398],
          [0, 0.412],
          [0.012, 0.428],
          [0.05, 0.434],
          [0.4, 0.424],
          [0.88, 0.428],
          [0.88, 0.396]
        ]
      : [
          [0, 0.4],
          [0, 0.43],
          [0.88, 0.43],
          [0.88, 0.4]
        ],
    0,
    1,
    true
  );
  extrude(
    back,
    [
      [0.86, 0.36],
      [0.925, tall],
      [1, tall],
      [1, 0.36]
    ],
    0,
    1,
    true
  );
  wood.flat([at(0, 1, 0), at(1, 1, 0), at(1, 1, 0.36), at(0, 1, 0.36)], subtract(at(0.5, 1, 0), at(0.5, 0, 0)));
  extrude(
    wood,
    [
      [0.12, 0.345],
      [0.12, 0.398],
      [0.17, 0.398],
      [0.17, 0.345]
    ],
    0,
    1,
    false,
    [1]
  );
  const point = subtract(at(0.5, 0, 0), at(0.5, 1, 0));
  if (shelf) {
    dark.flat([at(0, 0.8, 0.17), at(1, 0.8, 0.17), at(1, 0.8, 0.397), at(0, 0.8, 0.397)], point);
    kick.flat([at(0, 0.7, 0), at(1, 0.7, 0), at(1, 0.7, 0.17), at(0, 0.7, 0.17)], point);
  } else {
    dark.flat([at(0, 0.78, 0), at(1, 0.78, 0), at(1, 0.78, 0.397), at(0, 0.78, 0.397)], point);
  }
  if (shelf) {
    extrude(
      wood,
      [
        [0.3, 0.165],
        [0.3, 0.186],
        [0.8, 0.186],
        [0.8, 0.165]
      ],
      0,
      1,
      false,
      [2]
    );
  }
  const y3 = 0.034 / width;
  for (let i = 1; i < seats; i++) {
    const share = i / seats;
    const slender = shelf && seats > 3 && i > 1 && i < seats - 1;
    const outline: Vec2[] = slender
      ? [
          [0.07, 0.396],
          [0.8, 0.396],
          [0.8, 0],
          [0.26, 0],
          [0.3, 0.17]
        ]
      : [
          [0.07, 0.396],
          [0.8, 0.396],
          [0.8, 0.165],
          [0.3, 0.165]
        ];
    for (const [shift, way] of [
      [-0.5, -1],
      [0.5, 1]
    ]) {
      wood.flat(
        outline.map((spot) => at(share + shift * y3, ...spot)),
        subtract(at(share + way * 0.01, 0, 0), at(share, 0, 0))
      );
    }
    const outline2: Vec2[] = slender ? [outline[0], outline[4], outline[3]] : [outline[0], outline[3]];
    outline2.slice(1).forEach((spot, index) => {
      const spot2 = outline2[index];
      wood.flat(
        [
          at(share - y3 / 2, ...spot2),
          at(share + y3 / 2, ...spot2),
          at(share + y3 / 2, ...spot),
          at(share - y3 / 2, ...spot)
        ],
        point
      );
    });
  }
  const outline: Vec2[] = high
    ? [
        [0.24, 0],
        [0.28, 0.17],
        [0.27, 0.25],
        [0.03, 0.392],
        [-0.03, 0.408],
        [-0.04, 0.424],
        [-0.02, 0.44],
        [0.16, 0.446],
        [0.25, 0.452],
        [0.27, 0.47],
        [0.27, 0.585],
        [0.29, 0.61],
        [0.33, 0.618],
        [0.78, 0.65],
        [0.8, tall + 0.012],
        [1.02, tall + 0.012],
        [1.02, 0]
      ]
    : [
        [0.24, 0],
        [0.27, 0.25],
        [-0.03, 0.4],
        [-0.03, 0.44],
        [0.27, 0.45],
        [0.27, 0.61],
        [0.8, 0.65],
        [0.8, tall + 0.012],
        [1.02, tall + 0.012],
        [1.02, 0]
      ];
  ends.forEach((end, index) => {
    if (!end) return;
    const point = at(index, 0, 0);
    const point2 = subtract(at(index, 1, 0), point);
    const depth = Math.hypot(...point2);
    const point3 = normalize(subtract(at(index, 0, 0), at(1 - index, 0, 0)));
    const zAxis = normalize(add(point3, normalize(point2), -(point3[0] * point2[0] + point3[2] * point2[2]) / depth));
    wood.board(
      outline.map(([along, y5]): Vec2 => [along * depth, y5]),
      [],
      0.042,
      basis(add(point, zAxis, 0.004), normalize(point2), UP, zAxis),
      { back: true }
    );
  });
};

const buildCurvedStalls = (model: Model) => {
  const parts = { wood: createMesh(), dark: createMesh(), kick: createMesh() };
  STALLS.rows.forEach((row, index) => {
    const last = row.front.length - 2;
    for (let i = 0; i <= last; i++) {
      buildStall(
        { ...parts, back: i === last ? parts.kick : parts.wood },
        [row.front[i], row.front[i + 1], row.back[i + 1], row.back[i]],
        { y: STALLS.low, ends: [i === 0, i === last], shelf: !index },
        model.high
      );
    }
  });
  STALLS.outer.forEach((outline, index) => {
    buildStall(
      { ...parts, back: index ? parts.kick : parts.wood },
      outline,
      { y: index < 2 ? STALLS.high : STALLS.low, ends: [true, true] },
      model.high
    );
  });
  const outline: Vec2[] = [
    [5.72, -25.95],
    [5.45, -26.2],
    [3.85, -28.35],
    [1.65, -29.4]
  ];
  const outline2: Vec2[] = [
    [CHOIR.edge + 0.12, -25.95],
    [4.48, -25.97],
    [3.18, -27.6],
    [0.95, -28.55]
  ];
  const parquetMesh = createMesh();
  const stepMesh = createMesh();
  parquetMesh.level([...outline2, [0.95, -29.4], ...[...outline].reverse()], STALLS.high);
  stepMesh.upright(outline2, STALLS.low, STALLS.high, { flip: true });
  stepMesh.upright([[0, -29.4], ...[...outline].reverse()], PRESBYTERY.floor, STALLS.high, { flip: true });
  stepMesh.upright(
    [
      [2.18, -23.53],
      [CHOIR.tread + 0.01, -23.53]
    ],
    PRESBYTERY.floor,
    STALLS.low
  );
  const stepMesh2 = createMesh().level(
    [
      [2.5, -23.53],
      [CHOIR.tread, -23.53],
      [CHOIR.tread, -23.58],
      [2.49, -23.58]
    ],
    STALLS.low + 0.006
  );
  for (const side of [1, -1]) {
    const matrix = placed(0, 0, 0, 0, [side, 1, 1]);
    model.add(MATERIALS.walnut, parts.wood, matrix);
    model.add(MATERIALS.walnut, parts.kick, matrix);
    model.add(MATERIALS.dark, parts.dark, matrix);
    model.add(MATERIALS.parquet, parquetMesh, matrix);
    model.add(MATERIALS.step, stepMesh, matrix);
    model.add(MATERIALS.step, stepMesh2, matrix);
  }
  const { step, band } = STALLS;
  const outline3: Vec2[] = [[CHOIR.edge + 0.02, -23.53], ...outline];
  model.add(
    MATERIALS.parquet,
    createMesh().level([...step, ...outline3, [0, -29.4], ...mirroredLine2(outline3).reverse()], STALLS.low)
  );
  const stepMesh3 = createMesh().upright(step, PRESBYTERY.floor, STALLS.low);
  for (let i = 0; i < step.length - 1; i++) {
    stepMesh3.level([step[i], step[i + 1], band[i + 1], band[i]], STALLS.low + 0.006);
  }
  model.add(MATERIALS.step, stepMesh3);
};

const buildSideStalls = (model: Model) => {
  const parts = { wood: createMesh(), dark: createMesh(), kick: createMesh() };
  const benches = { wood: createMesh(), dark: createMesh() };
  const parquetMesh = createMesh();
  const marbleMesh = createMesh();
  const stepMesh = createMesh();
  const { sideFront, sideBack, low, high } = STALLS;
  for (const [from, to, bays] of STALLS.side) {
    buildStall(
      parts,
      [
        [sideFront, from],
        [sideFront, to],
        [sideBack, to],
        [sideBack, from]
      ],
      { y: PRESBYTERY.floor, ends: [true, true], bays, shelf: true },
      model.high
    );
  }
  for (const [from, to] of STALLS.behind) {
    buildStall(
      benches,
      [
        [7.55, from],
        [7.55, to],
        [8.02, to],
        [8.02, from]
      ],
      { y: high, tall: 0.69 },
      model.high
    );
  }
  addBlock(
    benches.wood,
    [
      [5.24, -25.98],
      [5.03, -26.42],
      [5.08, -26.45],
      [5.29, -26]
    ],
    high,
    high + 0.84
  );
  parquetMesh.level(CHOIR_LEVELS[1].line, high);
  marbleMesh.level(
    [
      [CHOIR.edge + 0.004, -16.96],
      [CHOIR.edge + 0.004, -16.17],
      [7.9, -16.17],
      [8.05, -16.96]
    ],
    high + 0.006
  );
  stepMesh.level(CHOIR_LEVELS[0].line, low);
  stepMesh.upright(
    [
      [CHOIR.tread, -23.53],
      [CHOIR.tread, CHOIR.low],
      [CHOIR.edge, CHOIR.low]
    ],
    PRESBYTERY.floor,
    low
  );
  stepMesh.upright(
    [
      [CHOIR.edge, -23.53],
      [CHOIR.edge, CHOIR.end]
    ],
    low,
    high
  );
  stepMesh.upright(
    [[CHOIR.edge, CHOIR.low], [CHOIR.edge, CHOIR.end], ...CHOIR.outer, [CHOIR.edge, -25.95]],
    PRESBYTERY.front + PRESBYTERY.riser,
    high - 0.001
  );
  for (const side of [1, -1]) {
    const matrix = placed(0, 0, 0, 0, [side, 1, 1]);
    model.add(MATERIALS.walnut, parts.wood, matrix);
    model.add(MATERIALS.dark, parts.dark, matrix);
    model.add(MATERIALS.walnut, parts.kick, matrix);
    model.add(MATERIALS.oak, benches.wood, matrix);
    model.add(MATERIALS.dark, benches.dark, matrix);
    model.add(MATERIALS.parquet, parquetMesh, matrix);
    model.add(MATERIALS.marble, marbleMesh, matrix);
    model.add(MATERIALS.step, stepMesh, matrix);
  }
  const walnutMesh = createMesh();
  const points: Vec3[] = [
    [6.36, high, 0.93],
    [6.42, 3.08, 0.88],
    [6.24, 3.33, 0.92]
  ];
  const deskZ = -17.92;
  for (let i = 1; i < points.length; i++) {
    const [x, y, halfDepth] = points[i - 1];
    const [x2, y2, y3] = points[i];
    walnutMesh.flat(
      [
        [x, y, deskZ - halfDepth],
        [x, y, deskZ + halfDepth],
        [x2, y2, deskZ + y3],
        [x2, y2, deskZ - y3]
      ],
      [-1, 0, 0]
    );
  }
  for (const side of [-1, 1]) {
    walnutMesh.board(
      [...points.map(([x3, y4]): Vec2 => [x3 * side, y4]), [6.95 * side, 3.27], [7.1 * side, high]],
      [],
      0,
      placed(0, 0, deskZ + side * 0.905, side < 0 ? Math.PI : 0)
    );
  }
  walnutMesh.flat(
    [
      [6.24, 3.33, deskZ - 0.92],
      [6.24, 3.33, deskZ + 0.92],
      [6.95, 3.27, deskZ + 0.9],
      [6.95, 3.27, deskZ - 0.9]
    ],
    UP
  );
  walnutMesh.flat(
    [
      [6.95, 3.27, deskZ - 0.9],
      [6.95, 3.27, deskZ + 0.9],
      [7.1, high, deskZ + 0.95],
      [7.1, high, deskZ - 0.95]
    ],
    [1, 0, 0]
  );
  model.add(MATERIALS.walnut, walnutMesh);
};

const buildThrone = (model: Model) => {
  const marbleMesh = createMesh();
  const { half, back } = THRONE;
  THRONE.fronts.forEach((front, index) => {
    addBlock(
      marbleMesh,
      [
        [-half, back],
        [half, back],
        [half, front - 0.06],
        [half - 0.06, front],
        [-half + 0.06, front],
        [-half, front - 0.06]
      ],
      index ? THRONE.tops[index - 1] : STALLS.low,
      THRONE.tops[index]
    );
  });
  const block = THRONE.block;
  addBlock(
    marbleMesh,
    [
      [-0.4, back],
      [block.half, back],
      [block.half, block.front],
      [-0.4, block.front]
    ],
    THRONE.tops[2],
    block.top
  );
  model.add(MATERIALS.marble, marbleMesh);
  const altarMesh = createMesh();
  const walnutMesh = createMesh();
  const gabled = (halfWide: number, foot: number, eaves: number, peak: number): Vec2[] => [
    [-halfWide, foot],
    [halfWide, foot],
    [halfWide, eaves],
    [0, peak],
    [-halfWide, eaves]
  ];
  altarMesh.board(gabled(0.285, block.top, 3.74, 3.945), [], 0.09, placed(0, 0, -27.96), { back: true });
  walnutMesh.board(gabled(0.243, 3.24, 3.695, 3.868), [], 0.03, placed(0, 0, -27.93));
  walnutMesh.box(-0.245, 0.245, 3.212, 3.24, -27.96, -27.66);
  walnutMesh.box(-0.285, 0.285, 3.165, 3.212, -27.96, -27.6);
  walnutMesh.box(-0.25, 0.25, 3.09, 3.16, -27.7, -27.66);
  for (const side of [-1, 1]) {
    altarMesh.board(
      [
        [0.225, block.top],
        [0.315, block.top],
        [0.315, 2.83],
        [0.29, 2.9],
        [0.288, 3.1],
        [0.3, 3.2],
        [0.35, 3.27],
        [0.367, 3.32],
        [0.355, 3.365],
        [0.315, 3.375],
        [0.285, 3.35],
        [0.262, 3.29],
        [0.248, 3.165],
        [0.235, 3],
        [0.225, 2.85]
      ].map(([x, y]): Vec2 => [side * x, y]),
      [],
      0.33,
      placed(0, 0, -27.63),
      { smooth: true }
    );
  }
  altarMesh.box(-0.23, 0.23, block.top, 3.1, -27.95, -27.9);
  model.add(MATERIALS.altar, altarMesh);
  model.add(MATERIALS.walnut, walnutMesh);
  for (const x of [-0.885, 0.885]) {
    addChair(model, x, THRONE.tops[2], -27.86, { arms: true });
  }
  const walnutMesh2 = createMesh();
  const walnutMesh3 = createMesh();
  const darkMesh = createMesh();
  const screenZ = back - 0.02;
  for (const [left, right, top, cap] of [
    [0.8, 0.88, 4.54, 0],
    [0.315, 0.4, 5.045, 0],
    [0.4, 0.8, 4.54, 0.07]
  ]) {
    for (const side of [1, -1]) {
      const [from, to] = side > 0 ? [left, right] : [-right, -left];
      darkMesh.box(from, to, cap ? top - cap : STALLS.low, top, screenZ - 0.09, screenZ + 0.02);
      if (cap) {
        walnutMesh3.box(from, to, STALLS.low, top - cap, screenZ - 0.09, screenZ - 0.01, 0, ['bottom', 'top']);
      }
    }
  }
  darkMesh.box(-0.43, 0.43, 4.975, 5.055, screenZ - 0.09, screenZ + 0.025);
  walnutMesh2.box(-0.315, 0.315, STALLS.low, 4.975, screenZ - 0.09, screenZ - 0.01, 0, ['bottom', 'top']);
  model.add(MATERIALS.dark, darkMesh);
  model.add(MATERIALS.walnut, walnutMesh2);
  model.add(MATERIALS.walnut, walnutMesh3);
  const outline: Vec2[] = [
    [0, -0.135],
    [0.012, -0.1],
    [0.036, -0.06],
    [0.05, -0.03],
    [0.095, -0.045],
    [0.106, -0.01],
    [0.112, 0.05],
    [0.105, 0.1],
    [0.09, 0.075],
    [0.05, 0.045],
    [0.03, 0.06],
    [0.045, 0.115],
    [0.02, 0.126]
  ];
  const waxMesh = createMesh().board(
    [
      ...outline,
      ...outline
        .slice(1)
        .map(([x, y]): Vec2 => [-x, y])
        .reverse()
    ],
    [],
    0.02,
    placed(0, 4.61, screenZ + 0.025)
  );
  waxMesh.ball([0, 4.6, screenZ + 0.02], 0.032, 0.085, 0.03, model.high ? 10 : 6);
  model.add(MATERIALS.wax, waxMesh);
  const walnutMesh4 = createMesh();
  const walnutMesh5 = createMesh();
  const whiteMesh = createMesh();
  const ironMesh = createMesh();
  const outline2 = Array.from(
    { length: 9 },
    (_, index): Vec2 => [half + index * 0.055, -27 + Math.sin((index / 8) * Math.PI * 2) * 0.07]
  );
  walnutMesh4.level([...outline2, [1.35, -28.3], [half, -28.3]], THRONE.tops[2]);
  walnutMesh5.upright(outline2, STALLS.low, 2.44);
  whiteMesh.upright(
    outline2.map(([x, z]): Vec2 => [x, z + 0.006]),
    2.44,
    THRONE.tops[2]
  );
  ironMesh.tube(
    [
      [0.92, 2.55, -26.72],
      [0.92, 3.2, -26.72],
      [1, 3.25, -26.8],
      [1.35, 3.25, -27.05],
      [1.4, 3.18, -27.1],
      [1.4, 2.55, -27.1]
    ],
    0.018,
    5
  );
  for (const side of [1, -1]) {
    const matrix = placed(0, 0, 0, 0, [side, 1, 1]);
    model.add(MATERIALS.walnut, walnutMesh4, matrix);
    model.add(MATERIALS.walnut, walnutMesh5, matrix);
    model.add(MATERIALS.white, whiteMesh, matrix);
    model.add(MATERIALS.iron, ironMesh, matrix);
  }
};

const buildOrgan = (model: Model) => {
  const curveThrough = (outline: Vec2[]) => new SplineCurve(outline.map(([x, z]) => new Vector2(x, z)));
  const length = model.high ? 14 : 6;
  const { pipes, slot } = ORGAN;
  const count = pipes.length;
  const walnutMesh = createMesh();
  const tinMesh = createMesh();
  const skinMesh = createMesh();
  const darkMesh = createMesh();
  const curve = curveThrough(ORGAN.back);
  const ranks = [
    pipes.map(([x, z, tip, foot, radius]): Pipe => ({ x, z, tip, foot, r: radius })),
    pipes.map(([, , tip, foot, radius], index): Pipe => {
      const spot = curve.getPointAt(1 - (index + 0.5) / count);
      return { x: spot.x, z: spot.y, tip, foot, r: radius };
    })
  ];
  ranks.forEach((rank, index) => {
    const way = index ? -1 : 1;
    const points = rank.map((_, index): Vec3 => {
      const next = rank[Math.min(count - 1, index + 1)];
      const before = rank[Math.max(0, index - 1)];
      const point = normalize([before.x - next.x, 0, before.z - next.z]);
      return [-point[2] * way, 0, point[0] * way];
    });
    rank.forEach(({ x, z, tip, foot, r }, index2) => {
      const point = points[index2];
      const point2: Vec3 = [point[2], 0, -point[0]];
      const around = (angle: number, y: number, radius = r): Vec3 => [
        x + (point[0] * Math.cos(angle) + point2[0] * Math.sin(angle)) * radius,
        y,
        z + (point[2] * Math.cos(angle) + point2[2] * Math.sin(angle)) * radius
      ];
      const footSlant = 3.8 * r;
      const tipSlant = 3.4 * r;
      const edges = [
        (angle: number) => foot + (footSlant * (1 + Math.cos(angle))) / 2,
        () => slot,
        (angle: number) => tip + 0.5 * r - (tipSlant * (1 + Math.cos(angle))) / 2
      ];
      tinMesh.sheet(
        length,
        2,
        (around2, up) => {
          const angle = (around2 * 2 - 1) * Math.PI;
          return around(angle, edges[Math.round(up * 2)](angle));
        },
        { uClosed: true }
      );
      const addCap = (mesh: Mesh, edge: (angle: number) => number, lift: number, radius: number, point: Vec3) =>
        mesh.flat(
          Array.from({ length }, (_, index): Vec3 => {
            const angle = (index / length) * Math.PI * 2;
            return around(angle, edge(angle) + lift, radius);
          }),
          point
        );
      addCap(skinMesh, edges[0], -0.002, r * 1.04, [point[0], -0.6, point[2]]);
      addCap(darkMesh, edges[2], -0.012, r, [point[0], 0.6, point[2]]);
      if (index && !model.high) return;
      const mouthRim = (height: number, halfWide = r * 0.9): Vec3[] => {
        const steps = model.high ? 6 : 3;
        const out = r * 1.05;
        return Array.from({ length: steps * 2 + 1 }, (_, index): Vec3 => {
          const angle = (index / (steps * 2)) * Math.PI;
          const across = Math.cos(angle) * halfWide;
          return [
            x + point[0] * out + point2[0] * across,
            slot + Math.sign(height) * 0.012 + Math.sin(angle) ** 1.35 * height,
            z + point[2] * out + point2[2] * across
          ];
        });
      };
      for (const [high, innerHigh] of [
        [3, 3.2],
        [-2.2, -2.4]
      ]) {
        const points = mouthRim(high * r);
        tinMesh.flat(points, point);
        if (!model.high) continue;
        const points2 = mouthRim(innerHigh * r, r * 1.02);
        for (let i = 1; i < points.length; i++) {
          darkMesh.flat([points[i - 1], points[i], points2[i], points2[i - 1]], point);
        }
      }
    });
    for (let i = 1; i < count; i++) {
      const before = rank[i - 1];
      const after = rank[i];
      const frontOf = (pipe: Pipe, index3: number, y: number, out: number): Vec3 => [
        pipe.x + points[index3][0] * out,
        y,
        pipe.z + points[index3][2] * out
      ];
      const point = add(points[i - 1], points[i]);
      darkMesh.flat(
        [
          frontOf(before, i - 1, slot - 0.012, before.r * 1.01),
          frontOf(after, i, slot - 0.012, after.r * 1.01),
          frontOf(after, i, slot + 0.012, after.r * 1.01),
          frontOf(before, i - 1, slot + 0.012, before.r * 1.01)
        ],
        point
      );
      const screenTop = (pipe: Pipe) => Math.max(slot + 0.35, pipe.tip - 0.95);
      darkMesh.flat(
        [
          frontOf(before, i - 1, before.foot, -0.16),
          frontOf(after, i, after.foot, -0.16),
          frontOf(after, i, screenTop(after), -0.16),
          frontOf(before, i - 1, screenTop(before), -0.16)
        ],
        point
      );
      const screenFoot = (pipe: Pipe) => pipe.foot + 1.6 * pipe.r;
      walnutMesh.flat(
        [
          frontOf(before, i - 1, PRESBYTERY.floor, -0.11),
          frontOf(after, i, PRESBYTERY.floor, -0.11),
          frontOf(after, i, screenFoot(after), -0.11),
          frontOf(before, i - 1, screenFoot(before), -0.11)
        ],
        point
      );
    }
  });
  const shifted = (pipe: Pipe, lift: number): Vec2 => [pipe.x, pipe.z + lift];
  for (let i = 1; i < count; i++) {
    const frontBefore = ranks[0][i - 1];
    const frontAfter = ranks[0][i];
    const backAfter = ranks[1][i];
    const backBefore = ranks[1][i - 1];
    const footOf = (pipe: Pipe, lift: number): Vec3 => {
      const [x, z] = shifted(pipe, lift);
      return [x, pipe.foot + 1.6 * pipe.r, z];
    };
    darkMesh.flat(
      [footOf(frontBefore, -0.11), footOf(frontAfter, -0.11), footOf(backAfter, 0.11), footOf(backBefore, 0.11)],
      UP
    );
  }
  for (const [end, x] of [
    [0, 1],
    [count - 1, -1]
  ]) {
    const frontPipe = ranks[0][end];
    const backPipe = ranks[1][end];
    const spot = shifted(frontPipe, -0.1);
    const spot2 = shifted(backPipe, 0.1);
    for (const [mesh, y, y2, shift] of [
      [walnutMesh, PRESBYTERY.floor, frontPipe.foot + 1.6 * frontPipe.r, 0],
      [darkMesh, frontPipe.foot, slot + 0.35, -0.03 * x]
    ] satisfies Literal) {
      mesh.flat(
        [
          [spot[0] + shift, y, spot[1]],
          [spot2[0] + shift, y, spot2[1]],
          [spot2[0] + shift, y2, spot2[1]],
          [spot[0] + shift, y2, spot[1]]
        ],
        [x, 0, 0]
      );
    }
  }
  for (const side of [1, -1]) {
    const matrix = placed(0, 0, 0, 0, [side, 1, 1]);
    model.add(MATERIALS.walnut, walnutMesh, matrix);
    model.add(MATERIALS.tin, tinMesh, matrix);
    model.add(MATERIALS.skin, skinMesh, matrix);
    model.add(MATERIALS.dark, darkMesh, matrix);
  }
};

export const buildStalls = (model: Model) => {
  buildCurvedStalls(model);
  buildSideStalls(model);
  buildThrone(model);
  buildOrgan(model);
};
