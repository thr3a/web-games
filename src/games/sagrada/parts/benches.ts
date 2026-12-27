// 会衆席の長椅子。

import { MATERIALS } from '../materials';
import { basis, createMesh, placed } from '../mesh';
import type { Model } from '../model';
import type { Vec2, Vec3, Vec4 } from '../types';

const BENCHES = {
  inner: 1.2,
  unit: 1.0625,
  units: 4,
  rows: [
    -2.39, -1.17, 1.18, 2.56, 3.83, 5.345, 6.77, 8.12, 9.5, 13.62, 15.02, 16.6, 18.6, 19.8, 21.2, 22.6, 24, 25.2, 26.6,
    28.1, 29.8, 31.1, 32.5
  ],
  desks: [-2.39, 1.18],
  front: 0.5,
  back: 0.17
};

const BENCH_END = BENCHES.inner + BENCHES.units * BENCHES.unit;

export const BENCH_BLOCKS = BENCHES.rows.flatMap((row) =>
  [1, -1].map((side) => ({
    x0: side > 0 ? BENCHES.inner : -BENCH_END,
    x1: side > 0 ? BENCH_END : -1.2,
    z0: row - BENCHES.front,
    z1: row + BENCHES.back
  }))
);

const benchBoards = (edge: boolean, kneeler: boolean) => {
  const boards = createMesh();
  const half = BENCHES.unit / 2 - 0.004;
  const shoulder = 0.835;
  const peak = 0.872;
  const foot = 0.667;
  const outline: Vec2[] = edge
    ? [
        [half - 0.044, foot],
        [half - 0.04, 0.694],
        [half - 0.026, 0.716],
        [half - 0.01, 0.73],
        [half, 0.744],
        [half, shoulder]
      ]
    : [
        [half - 0.05, foot],
        [half, 0.73],
        [half, shoulder]
      ];
  boards.board(
    [...outline, [0, peak], ...outline.map(([x, y]): Vec2 => [-x, y]).reverse()],
    [],
    0.024,
    basis([0, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]),
    { back: true, edge }
  );
  const shelfFront = 0.125;
  const shelfTop = 0.812;
  const shelfThick = 0.018;
  for (const side of [1, -1]) {
    const slope: Vec3[] = [
      [side * half, shoulder, 0.001],
      [0, peak, 0.001],
      [0, shelfTop + 0.004, shelfFront - 0.006],
      [side * half, shelfTop + 0.004, shelfFront - 0.006]
    ];
    boards.flat(slope, [0, 1, 0.2]);
    boards.flat(
      [
        [side * half, shelfTop - shelfThick, shelfFront],
        [0, shelfTop - shelfThick, shelfFront],
        [0, peak - 0.03, 0.024],
        [side * half, shoulder - 0.03, 0.024]
      ],
      [0, -1, -0.2]
    );
    if (edge) {
      boards.flat(
        [
          slope[0],
          slope[3],
          [side * half, shelfTop, shelfFront],
          [side * half, shelfTop - shelfThick, shelfFront],
          [side * half, shoulder - 0.03, 0.024]
        ],
        [side, 0, 0]
      );
    }
  }
  boards.flat(
    [
      [-half, shelfTop - shelfThick, shelfFront],
      [half, shelfTop - shelfThick, shelfFront],
      [half, shelfTop, shelfFront],
      [-half, shelfTop, shelfFront]
    ],
    [0, 0, 1]
  );
  boards.flat(
    [
      [-half, shelfTop, shelfFront],
      [half, shelfTop, shelfFront],
      [half, shelfTop + 0.004, shelfFront - 0.006],
      [-half, shelfTop + 0.004, shelfFront - 0.006]
    ],
    [0, 1, 1]
  );
  if (kneeler) {
    const seat: Vec2[] = edge
      ? [
          [-0.11, 0.405],
          [-0.106, 0.452],
          [-0.2, 0.445],
          [-0.32, 0.442],
          [-0.42, 0.448],
          [-0.462, 0.446],
          [-0.484, 0.43],
          [-0.488, 0.405],
          [-0.474, 0.386],
          [-0.44, 0.384],
          [-0.41, 0.404]
        ]
      : [
          [-0.106, 0.405],
          [-0.106, 0.452],
          [-0.462, 0.446],
          [-0.488, 0.41],
          [-0.45, 0.385]
        ];
    const count = seat.length;
    let along = 0;
    seat.forEach(([z, y], index) => {
      const [nextZ, nextY] = seat[(index + 1) % count];
      const length = Math.hypot(nextZ - z, nextY - y);
      boards.flat(
        [
          [-half, y, z],
          [half, y, z],
          [half, nextY, nextZ],
          [-half, nextY, nextZ]
        ],
        [0, -(nextZ - z), nextY - y],
        [
          [-half, along],
          [half, along],
          [half, along + length],
          [-half, along + length]
        ]
      );
      along += length;
    });
    if (edge) {
      for (const side of [1, -1]) {
        boards.flat(
          seat.map(([z, y]): Vec3 => [side * half, y, z]),
          [side, 0, 0]
        );
      }
    }
  }
  const restTop: Vec2 = [-0.012, 0.385];
  const restFoot: Vec2 = [0.076, 0.252];
  const leanUp = 0.83;
  const leanOut = 0.56;
  const restHalf = half - 0.036;
  const restPoint = (x: number, [z, y]: Vec2, lift: number): Vec3 => [x, y + leanOut * lift, z + leanUp * lift];
  boards.flat(
    [
      restPoint(-restHalf, restFoot, 0.022),
      restPoint(restHalf, restFoot, 0.022),
      restPoint(restHalf, restTop, 0.022),
      restPoint(-restHalf, restTop, 0.022)
    ],
    [0, leanOut, leanUp]
  );
  boards.flat(
    [
      restPoint(-restHalf, restFoot, 0),
      restPoint(restHalf, restFoot, 0),
      restPoint(restHalf, restTop, 0),
      restPoint(-restHalf, restTop, 0)
    ],
    [0, -leanOut, -leanUp]
  );
  boards.flat(
    [
      restPoint(-restHalf, restTop, 0),
      restPoint(restHalf, restTop, 0),
      restPoint(restHalf, restTop, 0.022),
      restPoint(-restHalf, restTop, 0.022)
    ],
    [0, leanUp, -leanOut]
  );
  boards.flat(
    [
      restPoint(-restHalf, restFoot, 0),
      restPoint(restHalf, restFoot, 0),
      restPoint(restHalf, restFoot, 0.022),
      restPoint(-restHalf, restFoot, 0.022)
    ],
    [0, -leanUp, leanOut]
  );
  if (edge) {
    for (const side of [1, -1]) {
      boards.flat(
        [
          restPoint(side * restHalf, restTop, 0),
          restPoint(side * restHalf, restFoot, 0),
          restPoint(side * restHalf, restFoot, 0.022),
          restPoint(side * restHalf, restTop, 0.022)
        ],
        [side, 0, 0]
      );
    }
  }
  return boards;
};

const benchIron = (high: boolean, kneeler: boolean, side: number, last: boolean, sides: number[]) => {
  const iron = createMesh();
  const bar = (points: number[][], radius: number | number[], around = 5) =>
    iron.tube(
      points.map(([z, y, x = 0]): Vec3 => [x, y, z]),
      radius,
      high ? around : 3
    );
  bar(
    high
      ? [
          [0.03, 0.808],
          [0.012, 0.74],
          [-0.004, 0.67],
          [-0.032, 0.58],
          [-0.045, 0.46],
          [-0.036, 0.32],
          [-0.006, 0.2],
          [0.03, 0.1],
          [0.07, 0.04],
          [0.145, 0.014]
        ]
      : [
          [0.03, 0.808],
          [-0.004, 0.67],
          [-0.045, 0.46],
          [-0.006, 0.2],
          [0.145, 0.014]
        ],
    high ? [0.011, 0.014, 0.018, 0.016, 0.014, 0.014, 0.015, 0.017, 0.018, 0.009] : 0.016,
    6
  );
  if (kneeler) {
    bar(
      [
        [-0.006, 0.655],
        [-0.05, 0.56],
        [-0.095, 0.49],
        [-0.13, 0.457]
      ],
      [0.013, 0.011, 0.011, 0.012]
    );
    bar(
      [
        [-0.452, 0.39],
        [-0.468, 0.31],
        [-0.458, 0.19],
        [-0.44, 0.07],
        [-0.425, 0.014],
        [-0.36, 0.05],
        [-0.29, 0.16],
        [-0.215, 0.3],
        [-0.205, 0.4]
      ],
      [0.013, 0.017, 0.014, 0.012, 0.014, 0.014, 0.017, 0.02, 0.014]
    );
    bar(
      [
        [-0.215, 0.305],
        [-0.16, 0.2],
        [-0.1, 0.11],
        [-0.02, 0.045],
        [0.075, 0.012]
      ],
      [0.02, 0.018, 0.015, 0.014, 0.008]
    );
  } else if (last) {
    bar(
      [
        [-0.006, 0.655],
        [-0.05, 0.54],
        [-0.12, 0.35],
        [-0.215, 0.16],
        [-0.285, 0.06],
        [-0.3, 0.014],
        [-0.22, 0.05],
        [-0.12, 0.085],
        [0, 0.12]
      ],
      [0.012, 0.012, 0.013, 0.014, 0.016, 0.012, 0.014, 0.014, 0.012]
    );
  } else {
    bar(
      [
        [-0.006, 0.655],
        [-0.045, 0.52],
        [-0.075, 0.39],
        [-0.12, 0.335],
        [-0.19, 0.325],
        [-0.25, 0.27],
        [-0.31, 0.16],
        [-0.37, 0.05],
        [-0.4, 0.012]
      ],
      [0.012, 0.012, 0.012, 0.013, 0.014, 0.014, 0.013, 0.013, 0.009]
    );
    bar(
      [
        [-0.37, 0.02],
        [-0.25, 0.06],
        [-0.12, 0.105],
        [0.02, 0.1]
      ],
      [0.01, 0.014, 0.018, 0.012]
    );
    const curls: Vec4[] = [
      [-0.155, 0.3, 4.4, 0.13],
      [-0.2, 0.3, 4.95, 0.14],
      [-0.25, 0.25, 5.3, 0.11]
    ];
    for (const [z, y, turn, reach] of high ? curls : []) {
      bar(
        [0, 0.3, 0.7, 1].map(
          (share): Vec2 => [
            z - Math.cos(turn - 0.5 * share) * reach * share,
            y + Math.sin(turn - 0.5 * share) * reach * share
          ]
        ),
        [0.005, 0.016, 0.014, 0.003],
        4
      );
    }
  }
  if (high) {
    const leanUp = 0.83;
    const leanOut = 0.56;
    const slopePoint = (share: number, x: number, lift: number): Vec3 => [
      x,
      0.39 - 0.146 * share + leanOut * lift,
      -0.016 + 0.097 * share + leanUp * lift
    ];
    for (const [left, right, low, high, thick] of [
      [sides.includes(-1) ? -0.03 : -0.014, sides.includes(1) ? 0.03 : 0.014, 0.12, 0.92, 0.016],
      ...sides.map((side) => [Math.min(side * 0.032, side * 0.052), Math.max(side * 0.032, side * 0.052), 0, 1, 0.029])
    ]) {
      iron.flat(
        [
          slopePoint(high, left, thick),
          slopePoint(high, right, thick),
          slopePoint(low, right, thick),
          slopePoint(low, left, thick)
        ],
        [0, leanOut, leanUp]
      );
      for (const [x, way] of [
        [left, -1],
        [right, 1]
      ]) {
        iron.flat(
          [slopePoint(high, x, thick), slopePoint(low, x, thick), slopePoint(low, x, 0), slopePoint(high, x, 0)],
          [way, 0, 0]
        );
      }
      iron.flat(
        [
          slopePoint(low, left, 0),
          slopePoint(low, right, 0),
          slopePoint(low, right, thick),
          slopePoint(low, left, thick)
        ],
        [0, leanUp, -leanOut]
      );
    }
    bar(
      [
        [0.04, 0.335],
        [0.075, 0.345, side * 0.009],
        [0.092, 0.35, side * 0.024],
        [0.1, 0.353, side * 0.04],
        [0.108, 0.356, side * 0.056],
        [0.115, 0.359, side * 0.072],
        [0.121, 0.361, side * 0.088],
        [0.124, 0.362, side * 0.095]
      ],
      [0.011, 0.009, 0.013, 0.009, 0.013, 0.009, 0.017, 0.01]
    );
    for (const side of [1, -1]) {
      bar(
        [
          [0.078, 0.262, side * 0.012],
          [0.098, 0.215, side * 0.03],
          [0.112, 0.17, side * 0.034],
          [0.12, 0.14, side * 0.022]
        ],
        [0.006, 0.013, 0.012, 0.006],
        4
      );
    }
    iron.box(-0.045, 0.045, 0.128, 0.142, 0.108, 0.136);
    bar(
      [
        [0.105, 0.135],
        [0.06, 0.14],
        [0.012, 0.165]
      ],
      0.007,
      4
    );
    if (kneeler) {
      for (const side of sides) {
        bar(
          [
            [-0.21, 0.31, side * 0.01],
            [-0.215, 0.35, side * 0.1],
            [-0.22, 0.406, side * 0.23]
          ],
          0.008,
          4
        );
      }
    }
    for (const side of sides) {
      bar(
        [
          [0.09, 0.8, side * 0.085],
          [0.09, 0.768, side * 0.087],
          [0.09, 0.752, side * 0.1],
          [0.09, 0.762, side * 0.116],
          [0.09, 0.778, side * 0.118]
        ],
        [0.004, 0.006, 0.007, 0.006, 0.005],
        4
      );
    }
  }
  return iron;
};

export const buildBenches = (model: Model) => {
  const { inner, unit, units, rows, desks } = BENCHES;
  for (const kneeler of [true, false]) {
    const oakMesh = createMesh();
    const ironMesh = createMesh();
    const boards = benchBoards(model.high, kneeler);
    for (const side of [1, -1]) {
      for (let i = 0; i < units; i++) {
        oakMesh.join(boards, placed(side * (inner + (i + 0.5) * unit), 0, 0));
      }
      for (let i = 0; i <= units; i++) {
        ironMesh.join(
          benchIron(model.high, kneeler, side, !i, i ? (i < units ? [1, -1] : [-side]) : [side]),
          placed(side * (inner + i * unit + (i ? (i < units ? 0 : -0.018) : 0.018)), 0, 0)
        );
      }
    }
    const places = rows.filter((row) => desks.includes(row) !== kneeler).map((z) => placed(0, 0, z));
    if (kneeler) {
      const spares = places.splice(-2);
      model.many(MATERIALS.oak, oakMesh, places);
      model.many(MATERIALS.iron, ironMesh, places);
      places.splice(0, places.length, ...spares);
    }
    for (const place of places) {
      model.add(MATERIALS.oak, oakMesh, place);
      model.add(MATERIALS.iron, ironMesh, place);
    }
  }
};
