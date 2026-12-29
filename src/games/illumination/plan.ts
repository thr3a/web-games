import type { Kind } from './grid';

type Area = {
  kind: Kind;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** 省略時は高さ0。階段は座標から高さを返す */
  height?: (x: number, z: number) => number;
};

type Node = {
  x: number;
  z: number;
  /** 通る位置のばらつき */
  r: number;
  /** 上下に床が重なる所だけ指定 */
  y?: number;
};

/** 壁の向き。外向きの法線 */
export type Facing = readonly [number, number];

const EAST: Facing = [1, 0];
const WEST: Facing = [-1, 0];
const SOUTH: Facing = [0, 1];
const NORTH: Facing = [0, -1];

/** 空中回廊の高さ。並木の梢と建物の屋根より高くして、街を見渡せるようにする */
export const DECK = 14;
const STEP = 0.5;

/** 花の丘の範囲と、大樹が立つ頂 */
const GARDEN = { x0: -110, z0: 18, x1: -36, z1: 72 };
const SUMMIT = { x: -73, z: 46 };

/** 花の丘の起伏。縁は周りの道と同じ高さにそろえる */
export const hill = (x: number, z: number) => {
  const inside = Math.min(x - GARDEN.x0, GARDEN.x1 - x, z - GARDEN.z0, GARDEN.z1 - z) / 10;
  const edge = Math.min(1, Math.max(0, inside));
  const summit = 6 * Math.exp(-(((x - SUMMIT.x) / 20) ** 2) - ((z - SUMMIT.z) / 17) ** 2);
  const west = 2.2 * Math.exp(-(((x + 99) / 9) ** 2) - ((z - 33) / 10) ** 2);
  const east = 2.4 * Math.exp(-(((x + 47) / 9) ** 2) - ((z - 59) / 9) ** 2);
  // 急な坂では、後ろのカメラが花に埋もれるため、なだらかにする
  return (summit + west + east) * edge * edge * (3 - 2 * edge);
};

/** 始点から離れるほど上る階段 */
const climb = (distance: number) => STEP * (Math.floor(distance) + 1);

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const areas: Area[] = [
  { kind: 'station', x0: -150, z0: -30, x1: -118, z1: 30 },
  { kind: 'street', x0: -142, z0: -104, x1: -118, z1: -30 },
  { kind: 'street', x0: -142, z0: 30, x1: -118, z1: 98 },
  { kind: 'avenue', x0: -118, z0: -12, x1: -30, z1: 12 },
  { kind: 'plaza', x0: -30, z0: -50, x1: 84, z1: 50 },
  // 川沿いの道と、光の川
  { kind: 'street', x0: -118, z0: -104, x1: 74, z1: -72 },
  { kind: 'river', x0: -110, z0: -94, x1: 64, z1: -82, height: () => -0.5 },
  { kind: 'river', x0: 64, z0: -104, x1: 74, z1: -72, height: () => -0.5 },
  { kind: 'street', x0: -58, z0: -94, x1: -52, z1: -82 },
  { kind: 'street', x0: 44, z0: -94, x1: 50, z1: -82 },
  { kind: 'street', x0: -6, z0: -72, x1: 14, z1: -50 },
  { kind: 'street', x0: 56, z0: 50, x1: 74, z1: 72 },
  { kind: 'court', x0: 0, z0: 72, x1: 74, z1: 124 },
  { kind: 'tunnel', x0: -118, z0: 78, x1: 0, z1: 98 },
  // 広場の西から、光の門をくぐって大聖堂へ。裏へ抜けると駅前の通りに出る
  { kind: 'court', x0: -88, z0: -49, x1: -30, z1: -27 },
  { kind: 'court', x0: -108, z0: -60, x1: -88, z1: -16 },
  { kind: 'court', x0: -118, z0: -45, x1: -108, z1: -31 },
  // 並木道・広場・駅前の通りの3方から上れる花の丘
  { kind: 'garden', ...GARDEN, height: hill },
  { kind: 'garden', x0: GARDEN.x1, z0: 34, x1: -30, z1: 42 },
  { kind: 'garden', x0: -118, z0: 46, x1: GARDEN.x0, z1: 52 },
  // 川の北岸に続く、オーロラの雪原
  { kind: 'snow', x0: -96, z0: -136, x1: -8, z1: -104 },
  // 並木道から空中回廊へ上る大階段
  { kind: 'street', x0: -64, z0: -18, x1: -58, z1: -12 },
  { kind: 'street', x0: -64, z0: 12, x1: -58, z1: 18 },
  { kind: 'stairs', x0: -58, z0: -18, x1: -30, z1: -12, height: (x) => climb(x + 58) },
  { kind: 'stairs', x0: -58, z0: 12, x1: -30, z1: 18, height: (x) => climb(x + 58) },
  // 回廊から川の北岸と、藤の広場へ下りる階段
  { kind: 'stairs', x0: 8, z0: -104, x1: 36, z1: -99, height: (x) => climb(36 - x) - STEP },
  { kind: 'stairs', x0: 62, z0: 72, x1: 68, z1: 100, height: (_, z) => climb(100 - z) - STEP }
];

const nodes: Record<string, Node> = {
  station: { x: -134, z: 0, r: 4 },
  a1: { x: -112, z: 0, r: 2.5 },
  a2: { x: -61, z: 0, r: 1.5 },
  a3: { x: -32, z: 0, r: 2.5 },
  pw: { x: -12, z: 0, r: 2.5 },
  pnw: { x: 4, z: -26, r: 3 },
  pn: { x: 30, z: -31, r: 3 },
  pne: { x: 56, z: -26, r: 3 },
  pe: { x: 62, z: 0, r: 3 },
  pse: { x: 56, z: 26, r: 3 },
  ps: { x: 30, z: 31, r: 3 },
  psw: { x: 4, z: 26, r: 3 },
  // 光の川
  n1: { x: 0, z: -48, r: 2 },
  n2: { x: -1, z: -75.5, r: 1.5 },
  r1: { x: 47, z: -75.5, r: 1.5 },
  r2: { x: 47, z: -98, r: 1 },
  r3: { x: -55, z: -75.5, r: 1.5 },
  r4: { x: -55, z: -100.5, r: 1.5 },
  r5: { x: -114, z: -75.5, r: 1.5 },
  r6: { x: -114, z: -100.5, r: 1.5 },
  nw: { x: -130, z: -88, r: 4 },
  // 藤の広場から青いトンネルを通って駅へ
  m1: { x: 61, z: 60, r: 1 },
  m2: { x: 56, z: 78, r: 2 },
  m3: { x: 32, z: 80, r: 4 },
  m4: { x: 32, z: 117, r: 4 },
  m5: { x: 56, z: 108, r: 3 },
  t1: { x: 4, z: 88, r: 3 },
  t2: { x: -60, z: 88, r: 4 },
  t3: { x: -114, z: 88, r: 4 },
  sw: { x: -130, z: 93, r: 1.5 },
  sw2: { x: -130, z: 34, r: 2 },
  // 光の大聖堂
  c1: { x: -33, z: -38, r: 2.5 },
  c2: { x: -92, z: -38, r: 3 },
  c3: { x: -112, z: -38, r: 2 },
  c4: { x: -128, z: -38, r: 2 },
  // 花の丘
  g1: { x: -62, z: 26, r: 1 },
  g2: { x: -68, z: 41, r: 1 },
  g3: { x: -46, z: 41, r: 1 },
  g4: { x: -32, z: 38, r: 2 },
  g5: { x: -92, z: 47, r: 1 },
  g6: { x: -114, z: 49, r: 1.5 },
  g7: { x: -128, z: 49, r: 1.5 },
  // オーロラの雪原
  s1: { x: -30, z: -111, r: 3 },
  s2: { x: -72, z: -111, r: 3 },
  s3: { x: -50, z: -126, r: 2 },
  // 空中回廊
  un: { x: -61, z: -15, r: 1.5 },
  us: { x: -61, z: 15, r: 1.5 },
  dn: { x: -27, z: -15, r: 1.5, y: DECK },
  ds: { x: -27, z: 15, r: 1.5, y: DECK },
  dnw: { x: -26, z: -47.5, r: 1.5, y: DECK },
  dnn: { x: 5, z: -47.5, r: 1.5, y: DECK },
  dne: { x: 81, z: -47.5, r: 1.5, y: DECK },
  dse: { x: 81, z: 47.5, r: 1.5, y: DECK },
  dss: { x: 65, z: 47.5, r: 1.5, y: DECK },
  dsw: { x: -26, z: 47.5, r: 1.5, y: DECK },
  b1: { x: 5, z: -101.5, r: 1.5, y: DECK },
  b2: { x: 39, z: -101.5, r: 1.5 },
  b3: { x: 65, z: 103, r: 1.5 }
};

/** 灯ヶ丘の街。x は東、z は南がプラス */
export const PLAN = {
  seed: 11,
  areas,
  /** 広場を一周する空中回廊と、川・藤の広場へ伸びる枝 */
  decks: [
    { x0: -30, z0: -50, x1: -22, z1: 50 },
    { x0: -22, z0: -50, x1: 84, z1: -45 },
    { x0: -22, z0: 45, x1: 84, z1: 50 },
    { x0: 78, z0: -45, x1: 84, z1: 45 },
    { x0: 2, z0: -104, x1: 8, z1: -50 },
    { x0: 62, z0: 50, x1: 68, z1: 72 }
  ],
  /** 空中回廊に囲まれた広場。光のショーの間、明るさを変える範囲 */
  square: { x0: -30, z0: -50, x1: 84, z1: 50 },
  avenue: {
    z: 0,
    treeXs: range(-113, -36, 7),
    /** 中心線からの距離 */
    rows: [5, 9.6],
    treeHeight: 10.5,
    gateX: -117
  },
  /** wall は垂直な壁の高さ。その上に半円の天井を載せる */
  tunnel: { z: 88, x0: -114, x1: -3, radius: 8, wall: 2.4 },
  plaza: {
    x: 30,
    z: 0,
    treeHeight: 46,
    treeRadius: 12,
    poles: range(0, 11, 1).map((i): [number, number] => {
      const angle = ((i + 0.5) / 12) * Math.PI * 2;
      return [Math.round(30 + Math.cos(angle) * 42), Math.round(Math.sin(angle) * 42)];
    })
  },
  river: { x0: -110, x1: 64, z0: -94, z1: -82, crossings: [-55, 47] },
  /** 川の東の端に広がる水辺 */
  pool: { x0: 64, z0: -104, x1: 74, z1: -72 },
  /** 広場から西へ、門を順にくぐって大聖堂へ向かう */
  cathedral: { x: -104, z: -38, gateXs: range(-89, -38, 8.5) },
  wisteria: {
    x: 30,
    z: 98,
    rx: 29,
    rz: 24,
    /** 人が出入りするので、支柱を立てない所 */
    openings: [
      [4, 88],
      [48, 79],
      [50, 111]
    ]
  },
  garden: {
    ...GARDEN,
    summit: SUMMIT,
    /** 花畑を縫って頂の大樹へ上る小道 */
    trails: [
      [
        [-61, 17],
        [-58, 26],
        [-66, 34],
        [SUMMIT.x, SUMMIT.z]
      ],
      [
        [-30, 38],
        [-42, 39],
        [-54, 47],
        [-64, 43],
        [SUMMIT.x, SUMMIT.z]
      ],
      [
        [-118, 49],
        [-106, 50],
        [-94, 43],
        [-84, 49],
        [SUMMIT.x, SUMMIT.z]
      ]
    ]
  },
  /** 雪原の上空にうねる光の幕。奥ほど低く垂らして、重なりを見せる */
  aurora: {
    x0: -118,
    x1: 14,
    curtains: [
      { z: -110, bottom: 19, tall: 24, phase: 0, strength: 1.1 },
      { z: -123, bottom: 15, tall: 30, phase: 2.1, strength: 1.25 },
      { z: -137, bottom: 11, tall: 37, phase: 4.4, strength: 1.15 }
    ],
    /** 雪原の縁に立つモミの木の [x, z, 高さ] */
    firs: [
      [-93, -133, 6.4],
      [-70, -134, 5],
      [-45, -133.5, 7],
      [-29, -134, 5.4],
      [-11, -133, 6.6],
      [-94, -123, 4.6],
      [-10, -119, 4.8]
    ],
    deer: [
      { x: -88, z: -117, scale: 1.3, turn: 0.4 },
      { x: -80, z: -128, scale: 1.9, turn: 5.6 },
      { x: -63, z: -131, scale: 1.2, turn: 0.9 },
      { x: -51, z: -116, scale: 1.9, turn: 2.7 },
      { x: -37, z: -130, scale: 1.3, turn: 3.6 },
      { x: -22, z: -124, scale: 1.8, turn: 2.4 },
      { x: -15, z: -112, scale: 1.2, turn: 3.9 }
    ]
  },
  /** 木のように吹き上がる光。通りの入り口や節目に、対で立てる */
  fountains: [
    // 駅を出て最初に目に入る、並木道への出迎え
    ...[-126, -121].flatMap((x) => [-9.5, 9.5].map((z) => ({ x, z, size: 0.7, color: x < -125 ? 0 : 2 }))),
    // 並木道から広場へ
    ...[-8, 8].map((z) => ({ x: -19, z, size: 1, color: 1 })),
    // 大聖堂の前庭
    ...[-55, -21].map((z) => ({ x: -95, z, size: 0.9, color: 0 })),
    // 広場と川、広場と藤をつなぐ通り
    ...[-68, -62, -56].flatMap((z, i) => [-4, 12].map((x) => ({ x, z, size: 0.62, color: i }))),
    ...[52, 58, 64].flatMap((z, i) => [57.5, 72].map((x) => ({ x, z, size: 0.62, color: 2 - i })))
  ],
  /** ランタンが浮かぶ空の範囲。gap は、大聖堂の模様に重ならないよう空けておく所 */
  lanterns: { x0: -152, x1: -114, z0: -104, z1: 26, count: 900, gap: { z0: -66, z1: -12, top: 48 } },
  /** 光の桜。川の両岸に並べる */
  blossoms: [
    ...range(-106, 59, 9).map((x): [number, number] => [x, -80]),
    ...range(-106, 59, 9).map((x): [number, number] => [x, -96])
  ].filter(([x, z]) => ![-55, 47].some((gap) => Math.abs(x - gap) < 4) && (Math.abs(x - 5) > 5 || z > -90)),
  /** 巨人が落としたようなクリスマス飾り */
  ornaments: [
    { x: -136.5, z: 41, radius: 4.6, colors: [0, 3] },
    { x: -123, z: 55, radius: 3.8, colors: [4, 5] },
    { x: -137, z: 70, radius: 4.2, colors: [1, 3] },
    { x: -123.5, z: 86, radius: 3.4, colors: [2, 5] }
  ],
  canes: [
    { x: -121, z: 34, lean: -1 },
    { x: -140, z: 54, lean: 1 },
    { x: -120, z: 64, lean: -1 },
    { x: -140, z: 82, lean: 1 }
  ],
  lightBoxes: [
    { x: -122.5, z: 43.5, size: 6 },
    { x: -123, z: 73, size: 7 },
    { x: -138, z: 91, size: 5 },
    { x: -141, z: -20, size: 3 },
    { x: -145, z: -15, size: 2 },
    { x: 68, z: 116, size: 5 },
    { x: 6, z: 116, size: 4 }
  ],
  stalls: [
    ...[-14, -7, 60, 67].map((x) => ({ x, z: -42, facing: SOUTH })),
    ...[-14, -7, 53, 46].map((x) => ({ x, z: 42, facing: NORTH })),
    ...[-9, 0, 9].map((z) => ({ x: 75, z, facing: WEST }))
  ],
  station: { x0: -166, z0: -26, x1: -150, z1: 26, facing: EAST },
  smallTrees: [
    [-122, -20],
    [-122, 20],
    [-146, 22],
    [-122, -28],
    [-138, -46],
    [-122, -56],
    [-138, -66],
    [-122, -70]
  ],
  /** 通りをまたぐ電球の列 */
  garlands: [
    ...range(-70, -53, 4).map((z) => ({ from: [-6, z], to: [14, z + 2] })),
    ...range(52, 70, 4).map((z) => ({ from: [56, z], to: [74, z + 2] })),
    // ランタンの下の、駅の北へ続く通り
    ...range(-98, -36, 7).map((z) => ({ from: [-142, z], to: [-118, z + 3] }))
  ],
  maxBuildingHeight: 11,
  start: { x: -134, z: 0, yaw: 0 },
  nodes,
  /** 人が行き来する道。ノード名を続けて書く */
  routes: [
    ['station', 'a1', 'a2', 'a3', 'pw', 'pnw', 'pn', 'pne', 'pe', 'pse', 'ps', 'psw', 'pw'],
    ['pnw', 'n1', 'n2', 'r3', 'r5', 'nw', 'station'],
    ['n2', 'r1', 'r2', 'b2'],
    ['r3', 'r4', 'r6', 'r5'],
    ['pse', 'm1', 'm2', 'm3', 't1', 't2', 't3', 'sw', 'sw2', 'station'],
    ['m2', 'm5', 'm4', 't1'],
    ['m5', 'b3'],
    ['a2', 'un', 'dn', 'dnw', 'dnn', 'dne', 'dse', 'dss', 'dsw', 'ds', 'us', 'a2'],
    ['dn', 'ds'],
    ['pnw', 'c1', 'c2', 'c3', 'c4', 'nw'],
    ['c4', 'station'],
    ['us', 'g1', 'g2', 'g3', 'g4', 'psw'],
    ['g2', 'g5', 'g6', 'g7', 'sw2'],
    ['g7', 'sw'],
    ['r4', 's1', 's3', 's2', 'r4'],
    ['dnn', 'b1', 'b2'],
    ['dss', 'b3']
  ],
  /** 立ち止まって光を眺める人 */
  spots: [
    { x: -8, z: 0, rx: 5, rz: 16, count: 22, look: [30, 0] },
    { x: 30, z: 33, rx: 18, rz: 4, count: 18, look: [30, 0] },
    { x: 66, z: 0, rx: 4, rz: 14, count: 12, look: [30, 0] },
    { x: -22.8, z: 0, rx: 0.2, rz: 38, y: DECK, count: 13, look: [30, 0] },
    { x: -29.2, z: 0, rx: 0.2, rz: 9, y: DECK, count: 5, look: [-120, 0] },
    { x: 30, z: -45.7, rx: 40, rz: 0.2, y: DECK, count: 8, look: [30, 0] },
    { x: 7.4, z: -86, rx: 0.2, rz: 10, y: DECK, count: 5, look: [68, -88] },
    { x: 54, z: -76, rx: 5, rz: 3, count: 10, look: [5, -88] },
    { x: 30, z: 84, rx: 16, rz: 5, count: 14, look: [30, 98] },
    { x: 30, z: 111, rx: 14, rz: 5, count: 8, look: [30, 98] },
    { x: -92, z: -38, rx: 3, rz: 14, count: 14, look: [-104, -38] },
    { x: -29.2, z: -38, rx: 0.2, rz: 8, y: DECK, count: 6, look: [-104, -38] },
    { x: -29.2, z: 38, rx: 0.2, rz: 7, y: DECK, count: 5, look: [-73, 46] },
    { x: -70, z: 41, rx: 6, rz: 2.5, count: 6, look: [-73, 46] },
    { x: -52, z: -108, rx: 34, rz: 3, count: 14, look: [-52, -132] },
    { x: -134, z: -14, rx: 9, rz: 6, count: 10, look: [-130, -70] },
    { x: -130, z: 60, rx: 2, rz: 25, count: 8, look: [-137, 60] }
  ]
} satisfies {
  areas: Area[];
  stalls: { x: number; z: number; facing: Facing }[];
  routes: string[][];
  garlands: { from: number[]; to: number[] }[];
  spots: { x: number; z: number; rx: number; rz: number; y?: number; count: number; look: number[] }[];
  [key: string]: unknown;
};
