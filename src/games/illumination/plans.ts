import type { Kind } from './grid';

type Area = {
  kind: Kind;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** 省略時は高さ0。坂や階段は座標から高さを返す */
  height?: number | ((x: number, z: number) => number);
};

export type Node = {
  x: number;
  z: number /** 通る位置のばらつき */;
  r: number /** 上下に床が重なる所だけ指定 */;
  y?: number;
};

/** 壁の向き。外向きの法線 */
export type Facing = readonly [number, number];

export type PlanId = 'A' | 'B' | 'D';

export type Plan = {
  id: PlanId;
  name: string;
  summary: string;
  seed: number;
  areas: Area[];
  decks: { x0: number; z0: number; x1: number; z1: number; height: number }[];
  avenue: {
    z: number;
    x0: number;
    x1: number;
    treeXs: number[];
    treeHeight: number;
    gateX: number;
    gateFacing: Facing;
  };
  tunnel: { z: number; x0: number; x1: number };
  plaza: { x: number; z: number; treeHeight: number; poles: [number, number][] };
  stalls: { x: number; z: number; facing: Facing }[];
  station: { x0: number; z0: number; x1: number; z1: number; facing: Facing };
  smallTrees: [number, number][];
  lightBoxes: { x: number; z: number; size: number }[];
  /** 通りをまたぐ電球の列 */
  garlands: { from: [number, number]; to: [number, number] }[];
  /** 路地の電柱。並び順に電線でつなぐ */
  utilityPoles: [number, number][][];
  maxBuildingHeight: number;
  start: { x: number; z: number; yaw: number };
  nodes: Record<string, Node>;
  /** 人が行き来する道。ノード名を続けて書く */
  routes: string[][];
  /** 一周の距離を測る順路 */
  loop: string[];
  spots: { x: number; z: number; rx: number; rz: number; y?: number; count: number; look: [number, number] }[];
  labels: { text: string; x: number; z: number }[];
};

const EAST: Facing = [1, 0];
const WEST: Facing = [-1, 0];
const SOUTH: Facing = [0, 1];
const NORTH: Facing = [0, -1];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const planA: Plan = {
  id: 'A',
  name: '一周ループ',
  summary: '駅前 → 並木道 → 広場 → トンネル → 駅前。輪になっていて迷わない',
  seed: 11,
  areas: [
    { kind: 'station', x0: -58, z0: -32, x1: -36, z1: 26 },
    { kind: 'avenue', x0: -36, z0: -30, x1: 20, z1: -14 },
    { kind: 'plaza', x0: 20, z0: -39, x1: 54, z1: -5 },
    { kind: 'street', x0: 32, z0: -5, x1: 42, z1: 15 },
    { kind: 'tunnel', x0: -36, z0: 15, x1: 42, z1: 25 },
    { kind: 'alley', x0: -11, z0: -14, x1: -6, z1: 3 },
    { kind: 'alley', x0: -36, z0: -2, x1: -6, z1: 3 }
  ],
  decks: [],
  avenue: {
    z: -22,
    x0: -36,
    x1: 20,
    treeXs: [-32, -25, -18, -11, -4, 3, 10, 17],
    treeHeight: 9,
    gateX: -35.5,
    gateFacing: WEST
  },
  tunnel: { z: 20, x0: -34, x1: 31 },
  plaza: {
    x: 37,
    z: -22,
    treeHeight: 22,
    poles: [
      [22, -36],
      [22, -8],
      [52, -36],
      [52, -8],
      [30, -37],
      [44, -37],
      [28, -7],
      [46, -7]
    ]
  },
  stalls: [
    { x: 52, z: -29, facing: WEST },
    { x: 52, z: -22, facing: WEST },
    { x: 52, z: -15, facing: WEST },
    { x: 37, z: -37, facing: SOUTH }
  ],
  station: { x0: -72, z0: -30, x1: -58, z1: 8, facing: EAST },
  smallTrees: [
    [-40, -9],
    [-40, 10],
    [-54, 14],
    [-54, 22]
  ],
  lightBoxes: [
    { x: -48, z: -4, size: 3 },
    { x: -51, z: 0, size: 2 },
    { x: 26, z: -34, size: 2.4 },
    { x: 48, z: -9, size: 2 }
  ],
  garlands: [
    { from: [32, -3], to: [42, -1] },
    { from: [32, 3], to: [42, 1] },
    { from: [32, 5], to: [42, 7] },
    { from: [32, 11], to: [42, 9] }
  ],
  utilityPoles: [
    [
      [-34.5, 2.5],
      [-23.5, 2.5],
      [-12.5, 2.5],
      [-6.5, -4.5]
    ]
  ],
  maxBuildingHeight: 22,
  start: { x: -47, z: -22, yaw: 0 },
  nodes: {
    s1: { x: -47, z: -22, r: 3 },
    a1: { x: -30, z: -22, r: 2.5 },
    a2: { x: -8.5, z: -22, r: 1.5 },
    a3: { x: 14, z: -22, r: 2.5 },
    pw: { x: 25, z: -22, r: 1.5 },
    pnw: { x: 27, z: -31, r: 1.5 },
    pne: { x: 47, z: -31, r: 1.5 },
    pse: { x: 47, z: -13, r: 1.5 },
    psw: { x: 27, z: -13, r: 1.5 },
    ps: { x: 37, z: -9, r: 2 },
    l1: { x: 37, z: 4, r: 2.5 },
    t1: { x: 36, z: 20, r: 2.5 },
    t2: { x: 0, z: 20, r: 2.5 },
    t3: { x: -34, z: 20, r: 2.5 },
    s2: { x: -46, z: 20, r: 3 },
    s3: { x: -42, z: 0.5, r: 1 },
    k1: { x: -24, z: 0.5, r: 0.8 },
    k2: { x: -8.5, z: 0.5, r: 0.8 }
  },
  routes: [
    ['s1', 'a1', 'a2', 'a3', 'pw', 'pnw', 'pne', 'pse', 'ps', 'l1', 't1', 't2', 't3', 's2', 's3', 's1'],
    ['pw', 'psw', 'ps'],
    ['s3', 'k1', 'k2', 'a2']
  ],
  loop: ['s1', 'pw', 'psw', 'ps', 't1', 's2', 's1'],
  spots: [
    { x: 27, z: -22, rx: 2, rz: 7, count: 14, look: [37, -22] },
    { x: 37, z: -12, rx: 7, rz: 2, count: 12, look: [37, -22] },
    { x: -47, z: -12, rx: 5, rz: 4, count: 7, look: [-48, -4] },
    { x: -8, z: -29, rx: 24, rz: 0.6, count: 8, look: [-8, -22] }
  ],
  labels: [
    { text: '駅前', x: -47, z: -16 },
    { text: '金の並木道', x: -8, z: -22 },
    { text: '広場', x: 37, z: -10 },
    { text: '青いトンネル', x: 0, z: 20 },
    { text: '路地', x: -24, z: 0 }
  ]
};

const planB: Plan = {
  id: 'B',
  name: '広場中心の放射状',
  summary: 'どこからでもツリーが目印。三方向に道が伸び、外側は路地でつながる',
  seed: 23,
  areas: [
    { kind: 'plaza', x0: -18, z0: -26, x1: 18, z1: 10 },
    { kind: 'avenue', x0: -52, z0: -16, x1: -18, z1: 0 },
    { kind: 'street', x0: -62, z0: -16, x1: -52, z1: 0 },
    { kind: 'alley', x0: -59, z0: 0, x1: -54, z1: 38 },
    { kind: 'alley', x0: -59, z0: 33, x1: -16, z1: 38 },
    { kind: 'street', x0: -6, z0: 10, x1: 6, z1: 24 },
    { kind: 'station', x0: -16, z0: 24, x1: 16, z1: 41 },
    { kind: 'tunnel', x0: 18, z0: -13, x1: 52, z1: -3 },
    { kind: 'street', x0: 52, z0: -16, x1: 62, z1: 0 },
    { kind: 'alley', x0: 54, z0: 0, x1: 59, z1: 38 },
    { kind: 'alley', x0: 16, z0: 33, x1: 59, z1: 38 }
  ],
  decks: [],
  avenue: {
    z: -8,
    x0: -52,
    x1: -18,
    treeXs: [-49, -42, -35, -28, -21],
    treeHeight: 9,
    gateX: -51.5,
    gateFacing: WEST
  },
  tunnel: { z: -8, x0: 19, x1: 52 },
  plaza: {
    x: 0,
    z: -8,
    treeHeight: 28,
    poles: [
      [-16, -23],
      [16, -23],
      [-16, 7],
      [16, 7],
      [-7, -24],
      [7, -24],
      [-9, 8],
      [9, 8]
    ]
  },
  stalls: [
    { x: -11.5, z: -24, facing: SOUTH },
    { x: -3, z: -24, facing: SOUTH },
    { x: 3, z: -24, facing: SOUTH },
    { x: 11.5, z: -24, facing: SOUTH }
  ],
  station: { x0: -17, z0: 41, x1: 17, z1: 54, facing: NORTH },
  smallTrees: [
    [-12, 27],
    [12, 27],
    [-60, -13],
    [60, -13]
  ],
  lightBoxes: [
    { x: -8, z: 29, size: 2.4 },
    { x: 9, z: 30, size: 2 },
    { x: 14, z: 4, size: 2.4 },
    { x: -14, z: 4, size: 2 }
  ],
  garlands: [
    { from: [-6, 12], to: [6, 14] },
    { from: [-6, 18], to: [6, 16] },
    { from: [-6, 20], to: [6, 22] }
  ],
  utilityPoles: [
    [
      [-54.5, 3.5],
      [-54.5, 14.5],
      [-54.5, 25.5],
      [-46.5, 33.5],
      [-34.5, 33.5],
      [-22.5, 33.5]
    ],
    [
      [54.5, 3.5],
      [54.5, 14.5],
      [54.5, 25.5],
      [46.5, 33.5],
      [34.5, 33.5],
      [22.5, 33.5]
    ]
  ],
  maxBuildingHeight: 13,
  start: { x: 0, z: 35, yaw: -Math.PI / 2 },
  nodes: {
    s: { x: 0, z: 32, r: 2.5 },
    sw: { x: -11, z: 35.8, r: 1 },
    se: { x: 11, z: 35.8, r: 1 },
    w1: { x: -56.8, z: 35.8, r: 0.8 },
    w2: { x: -57, z: -5, r: 1.2 },
    a1: { x: -46, z: -8, r: 2.5 },
    a2: { x: -22, z: -8, r: 2.5 },
    pw: { x: -13, z: -8, r: 1.5 },
    pnw: { x: -10, z: -18, r: 1.5 },
    pne: { x: 10, z: -18, r: 1.5 },
    pse: { x: 10, z: 2, r: 1.5 },
    psw: { x: -10, z: 2, r: 1.5 },
    pe: { x: 13, z: -8, r: 1.5 },
    ps: { x: 0, z: 6, r: 2 },
    l1: { x: 0, z: 17, r: 2.5 },
    t1: { x: 22, z: -8, r: 2.5 },
    t2: { x: 49, z: -8, r: 2.5 },
    e2: { x: 57, z: -5, r: 1.2 },
    e1: { x: 56.8, z: 35.8, r: 0.8 }
  },
  routes: [
    ['s', 'l1', 'ps', 'psw', 'pw', 'pnw', 'pne', 'pe', 'pse', 'ps'],
    ['pw', 'a2', 'a1', 'w2', 'w1', 'sw', 's', 'se', 'e1', 'e2', 't2', 't1', 'pe']
  ],
  loop: ['s', 'sw', 'w1', 'w2', 'a1', 'pw', 'psw', 'pse', 'pe', 't2', 'e2', 'e1', 'se', 's'],
  spots: [
    { x: 0, z: 3.5, rx: 8, rz: 1.5, count: 14, look: [0, -8] },
    { x: -11, z: -8, rx: 1.5, rz: 7, count: 10, look: [0, -8] },
    { x: 0, z: 28, rx: 5, rz: 2, count: 7, look: [0, -8] },
    { x: -35, z: -15, rx: 14, rz: 0.6, count: 6, look: [-35, -8] }
  ],
  labels: [
    { text: '駅前', x: 0, z: 35 },
    { text: '金の並木道', x: -36, z: -8 },
    { text: '広場', x: 0, z: 4 },
    { text: '青いトンネル', x: 35, z: -8 },
    { text: '路地', x: -56, z: 22 },
    { text: '路地', x: 56, z: 22 }
  ]
};

const HILL = 6;

const planD: Plan = {
  id: 'D',
  name: '高低差あり',
  summary: '丘の上の駅から大階段で並木道へ。歩道橋から光を見下ろし、坂のトンネルで戻る',
  seed: 37,
  areas: [
    { kind: 'station', x0: -64, z0: -32, x1: -44, z1: 27, height: HILL },
    {
      kind: 'street',
      x0: -44,
      z0: -30,
      x1: -32,
      z1: -14,
      height: (x) => HILL - 0.5 * (Math.floor(x + 44) + 1)
    },
    { kind: 'avenue', x0: -32, z0: -30, x1: 22, z1: -14 },
    // 並木道の北側から歩道橋へ上る階段
    { kind: 'street', x0: -16, z0: -30, x1: -6, z1: -27, height: (x) => 0.5 * (Math.floor(x + 16) + 1) },
    { kind: 'plaza', x0: 22, z0: -40, x1: 56, z1: -5 },
    { kind: 'plaza', x0: 22, z0: -40, x1: 56, z1: -34, height: 2.5 },
    { kind: 'street', x0: 47, z0: -34, x1: 52, z1: -29, height: (_, z) => 2.5 - 0.5 * (Math.floor(z + 34) + 1) },
    { kind: 'street', x0: 34, z0: -5, x1: 44, z1: 16 },
    { kind: 'tunnel', x0: -44, z0: 16, x1: 44, z1: 26, height: (x) => clamp((HILL * (36 - x)) / 80, 0, HILL) },
    { kind: 'alley', x0: -44, z0: -4, x1: -2, z1: 1, height: (x) => clamp(HILL - (x + 44) / 36, 5, HILL) },
    { kind: 'street', x0: -6, z0: -14, x1: -2, z1: 1, height: 5 }
  ],
  decks: [{ x0: -6, z0: -30, x1: -2, z1: -14, height: 5 }],
  avenue: {
    z: -22,
    x0: -32,
    x1: 22,
    treeXs: [-29, -22, -15, 3, 10, 17],
    treeHeight: 7.5,
    gateX: -44.5,
    gateFacing: WEST
  },
  tunnel: { z: 21, x0: -42, x1: 33 },
  plaza: {
    x: 39,
    z: -21,
    treeHeight: 22,
    poles: [
      [24, -32],
      [24, -7],
      [54, -31],
      [54, -7],
      [33, -33],
      [44, -33],
      [31, -6.5],
      [47, -6.5]
    ]
  },
  stalls: [
    { x: 54, z: -25, facing: WEST },
    { x: 54, z: -18, facing: WEST },
    { x: 54, z: -11, facing: WEST }
  ],
  station: { x0: -78, z0: -30, x1: -64, z1: 8, facing: EAST },
  smallTrees: [
    [-47, -9],
    [-47, 10],
    [-60, 14],
    [-60, 22]
  ],
  lightBoxes: [
    { x: -55, z: -4, size: 3 },
    { x: -58, z: 0, size: 2 },
    { x: 50, z: -8, size: 2 },
    { x: 26, z: -38, size: 2 }
  ],
  garlands: [
    { from: [34, -3], to: [44, -1] },
    { from: [34, 3], to: [44, 1] },
    { from: [34, 5], to: [44, 7] },
    { from: [34, 11], to: [44, 9] }
  ],
  utilityPoles: [
    [
      [-42.5, 0.5],
      [-31.5, 0.5],
      [-20.5, 0.5],
      [-9.5, 0.5]
    ]
  ],
  maxBuildingHeight: 20,
  start: { x: -47, z: -22, yaw: 0 },
  nodes: {
    s1: { x: -53, z: -22, r: 3 },
    g1: { x: -45, z: -22, r: 3 },
    g2: { x: -31, z: -22, r: 2.5 },
    a2: { x: -4, z: -22, r: 2 },
    a3: { x: 16, z: -22, r: 2.5 },
    pw: { x: 27, z: -21, r: 1.5 },
    psw: { x: 29, z: -12, r: 1.5 },
    pnw: { x: 29, z: -31, r: 1.2 },
    pne: { x: 49.5, z: -27, r: 1 },
    pse: { x: 49, z: -12, r: 1.5 },
    ps: { x: 39, z: -9, r: 2 },
    h1: { x: 49.5, z: -37, r: 1 },
    h2: { x: 29, z: -37, r: 1.5 },
    l1: { x: 39, z: 6, r: 2.5 },
    t1: { x: 38, z: 21, r: 2.5 },
    t2: { x: 0, z: 21, r: 2.5 },
    t3: { x: -42, z: 21, r: 2.5 },
    s2: { x: -53, z: 21, r: 3 },
    s3: { x: -48, z: -1.5, r: 1 },
    k1: { x: -20, z: -1.8, r: 0.8 },
    k2: { x: -4, z: -1.8, r: 0.8, y: 5 },
    b1: { x: -4, z: -15, r: 1, y: 5 },
    b2: { x: -4, z: -28.5, r: 0.7, y: 5 },
    n1: { x: -17.5, z: -28.5, r: 0.7 },
    n0: { x: -29, z: -28.5, r: 0.7 }
  },
  routes: [
    ['s1', 'g1', 'g2', 'a2', 'a3', 'pw', 'pnw', 'pne', 'pse', 'ps', 'l1', 't1', 't2', 't3', 's2', 's3', 's1'],
    ['pw', 'psw', 'ps'],
    ['pne', 'h1', 'h2'],
    ['s3', 'k1', 'k2', 'b1', 'b2', 'n1', 'n0', 'g2']
  ],
  loop: ['s1', 'g1', 'g2', 'pw', 'psw', 'ps', 't1', 't3', 's2', 's1'],
  spots: [
    { x: 28, z: -21, rx: 2, rz: 6, count: 12, look: [39, -21] },
    { x: 39, z: -11, rx: 7, rz: 2, count: 10, look: [39, -21] },
    { x: 38, z: -35, rx: 8, rz: 0.6, y: 2.5, count: 6, look: [39, -21] },
    { x: -46, z: -27.5, rx: 1, rz: 1.5, y: HILL, count: 5, look: [0, -22] },
    { x: -2.6, z: -22, rx: 0.2, rz: 4, y: 5, count: 4, look: [30, -22] }
  ],
  labels: [
    { text: '駅前（丘の上）', x: -54, z: -14 },
    { text: '大階段', x: -38, z: -26 },
    { text: '金の並木道', x: 11, z: -22 },
    { text: '歩道橋', x: -4, z: -18 },
    { text: '広場', x: 39, z: -9 },
    { text: '青いトンネル（坂）', x: -4, z: 21 },
    { text: '路地', x: -26, z: -1 }
  ]
};

export const PLANS: readonly Plan[] = [planA, planB, planD];
