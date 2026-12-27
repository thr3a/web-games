// 側廊の壁の寸法と、窓の輪郭。

import { lerp, TAU } from '../math';
import { archOutline, type Mesh } from '../mesh';
import type { PictureName } from '../pictures';
import { BAY } from '../plan';
import type { Vec2, Vec3 } from '../types';

export const { sin, cos, PI, atan2, abs, hypot, round } = Math;

export const WALL_X = 22.57;

export const WALL_FACE = 22.44;

export const ROSE = { y: 16.46, hub: 0.4625, out: 1.62, r: 0.262, in: 0.64, foot: 0.075 };

export const PAIR_X = 1.33;

export const CLOVER = { r: 0.41, high: 14.08, low: 13.18, half: 0.52 };

export const LANCET_STEP = 0.69;

export const LANCET_WIDTH = 0.45;

export const CIRCLE_RADIUS = 0.235;

export const WINDOW_ROWS = [
  { foot: 9.61, top: 11.51, mid: 11.76, circle: 12.01, midCircle: 12.22, lip: 9.45 },
  { foot: 6.84, top: 8.51, mid: 8.51, circle: 8.98, midCircle: 8.98, lip: 6.7 },
  { foot: 4.3, top: 5.75, mid: 5.75, circle: 6.2, midCircle: 6.2, lip: 4.2 }
];

export const SIDE_LIGHTS = {
  lancets: [
    [12.79, 14.87],
    [9.77, 11.635],
    [6.99, 8.64]
  ],
  circles: [15.39, 12.13, 9.12, 6.365]
};

export const HIGH_WINDOWS = {
  foot: 21.76,
  top: 23.87,
  bar: 22.85,
  wide: 0.5,
  at: [0.835, 2.04],
  eye: { y: 26.74, high: 1.46, wide: 0.72, bars: [26.05, 27.27] },
  big: { s: 2.04, y: 25.8, r: 0.375 },
  small: { s: 1.44, y: 27.89, r: 0.215 }
};

export const LEDGE_UNDER = [
  [0, 13.71, 14.6, 14.35, 13.14],
  [0.81, 13.99, 14.66, 14.4, 12.96],
  [1.5, 14.2, 14.5, 14.79, 13.38],
  [3.08, 13.88, 15.24, 14.13, 12.57],
  [3.75, 13.64, 14.97, 13.97, 12.82]
];

export const LEDGE_OVER: Vec3[] = [
  [0, 13.97, 15.42],
  [0.77, 14.08, 15.33],
  [1.49, 14.19, 15.27],
  [2.3, 14.05, 15.4],
  [3.1, 13.88, 15.5],
  [3.75, 13.8, 15.57]
];

export const ROSE_HOOD: Vec2[] = [
  [0, 21.27],
  [0.885, 21.17],
  [1.57, 20.82],
  [2.14, 20.5],
  [2.62, 20.27],
  [3.04, 20.12],
  [3.75, 20.07]
];

export const GALLERY = {
  y: 3.14,
  low: 2.66,
  wall: 2.4,
  rail: 4.06,
  bars: [3.34, 3.65],
  seat: 3.56
};

export const LOW_DOOR = { from: 2.92, to: 4.25, x: 21.3, far: 21.3 };

export const DOOR_RECESS = { from: 3.08, to: 4.91, x: 21.29, far: 21.65, sill: 9 };

export const PICTURE_ROWS: Record<string, Vec2> = {
  rose: [0.74, 1],
  big: [0.6, 0.76],
  top: [0.54, 0.6],
  high: [0.42, 0.53],
  mid: [0.33, 0.39],
  long: [0.24, 0.31],
  low: [0.15, 0.2],
  foot: [0.05, 0.12]
};

type PaneChange = {
  // 絵のどちら半分を使うか
  half?: string;
  row?: string;
  from?: PictureName;
  // 左右を裏返す
  turned?: boolean;
  tint?: Vec3;
};
type BayPicture = { name: PictureName; changes?: Record<string, PaneChange> };

// 側廊の窓の絵。ベイ(柱の間)ごとに使う絵と、窓の一部だけ変えるところ。
// changes のキーは L/R(左右) + 段の名前。all は全部に効く
export const BAY_PICTURES: Record<number, BayPicture[]> = {
  1: [
    {
      name: 'cool0',
      changes: {
        all: { turned: true },
        Lbig: { half: 'R', tint: [0.7, 0.95, 1.5] },
        Rbig: { half: 'L' },
        Llong: { half: 'R' },
        Rlong: { half: 'R', row: 'foot' },
        Rmid: { half: 'R' },
        Lmid: { half: 'R', row: 'top' }
      }
    },
    {
      name: 'cool0',
      changes: {
        Lmid: { half: 'R', row: 'top', turned: true },
        Llong: { half: 'R', turned: true },
        Rlong: { half: 'R', row: 'high', turned: true }
      }
    },
    { name: 'cool' },
    { name: 'cool2', changes: { all: { tint: [0.2, 0.32, 1] } } },
    { name: 'cool2', changes: { all: { turned: true, tint: [0.14, 0.22, 0.95] } } }
  ],
  [-1]: [
    {
      name: 'cool0',
      changes: {
        Ltop: { from: 'warm', half: 'R', row: 'low', turned: true },
        Lhigh: { from: 'warm', half: 'L' },
        Rhigh: { half: 'L', turned: true },
        Rtop: { half: 'R' },
        Lmid: { half: 'R', row: 'top', turned: true },
        Rlong: { from: 'warm0' },
        Rmid: { half: 'R' },
        Llow: { from: 'warm0' },
        Lfoot: { from: 'warm0' }
      }
    },
    { name: 'warm0' },
    { name: 'warm' },
    { name: 'warm2' },
    { name: 'warm2', changes: { all: { turned: true } } }
  ]
};

export const HIGH_WINDOW_COLORS: Record<number, string[]> = {
  1: [
    '9cdc4c 90d450 90d854 7cd060 8cd864 60c880 70d080 4cc0a0|e4dc58 90d460 58c878|94dc60 58c890|94e060 60c8a0|3a86cc 3aa8b8',
    '98e050 8cd454 88d470 58c89c 5cc88c 4a9ed0 2f66dc 3468d8|f0c848 8cd070 4cc090|94dc70 2f78d8|90e068 3aa0c4|3a90c8 2f6cd4',
    '90dc58 90d05c 74d484 58c89c 2c62e0 3072dc 4cc4b0 48b4c0|489ce8 2850dc 3a7ce4|60c8b8 2a60e0|8cdc68 2a66e0|2a5ce0 2c70e0',
    '3a90e4 3a9ce4 3078e0 3a8ce0 3a94e4 3480e0 2e70dc 3a90e0|3c8ce4 2a54dc 3070e0|2c58dc 2c5ce0|2a50d8 3068e0|2c58d8 2c50d0',
    '2c50d4 2c58d8 2a48cc 2c58d8 2a4cd0 2a48cc 2a44c8 2c50d4|3064dc 2844cc 2c58d8|2a48cc 2c50d4|2a48cc 2a48cc|2a44c8 2a44c8'
  ],
  [-1]: [
    'f0a030 b8c83c f0d440 a4d04c 58c87c 90d050 4cc49c d4d850|f0dc4c f0b038 58c870|f0bc3c 3cb89c|e06034 48bcc0|f0d44c f0c040',
    'f0b03c d86c30 f0a03c e07c34 f0b83c e88c34 e87434 f0a03c|f4dc58 ec8c34 d46c38|e4683c d8a048|ec9048 d0dc70|f0d448 d8dc60',
    'f0d848 e8b040 f0a83c e88c40 f0b83c ec9c40 f0d040 ec9840|f4dc50 f0b83c e87840|ec8844 f0a040|e87044 f0e090|f0d44c f0a838',
    'f0b838 e05428 f0c03c e46028 f0c840 e0702c f0b438 e05028|f0c03c e8682c dc3828|e87c30 f0c44c|e8602c f0c04c|f0a834 e05c2c',
    'e8702c dc4428 f08c30 dc4c28 e8642c d83c28 f09430 e05028|f0a838 e45c2c d83828|e45c2c e8782c|e4582c e87830|e0582c d84028'
  ]
};

const HEIGHT_FIXES: Vec2[] = [
  [3.97, 3.97],
  [4.3, 4.48],
  [6.84, 7.01],
  [9.61, 9.73],
  [12.55, 12.62],
  [13.1, 13.1]
];

export const fixHeight = (y: number) => {
  const next = HEIGHT_FIXES.findIndex(([was]) => y < was);
  if (next < 1) return y;
  const [fromWas, fromIs] = HEIGHT_FIXES[next - 1];
  const [toWas, toIs] = HEIGHT_FIXES[next];
  return lerp(fromIs, toIs, (y - fromWas) / (toWas - fromWas));
};

export const fixHeights = (mesh: Mesh) => {
  const { data, size } = mesh.at;
  for (let i = 1; i < size; i += 3) {
    data[i] = fixHeight(data[i]);
  }
  return mesh;
};

export const bayMiddle = (bay: number) => (bay + 0.5) * BAY;

export const atDepth = (outline: Vec2[], depth: number): Vec3[] => outline.map(([s, y]): Vec3 => [s, y, depth]);

export const lancet = (x: number, foot: number, top: number, width: number, inset: number, steps: number): Vec2[] =>
  archOutline(x, foot + inset, top - inset, width - 2 * inset, steps);

export const petal = (angle: number, inset: number, steps: number): Vec2[] => {
  const cosine = cos(angle);
  const sine = sin(angle);
  return [
    [ROSE.in + inset, -0.075 + inset * 0.6],
    ...Array.from({ length: steps + 1 }, (_, index): Vec2 => {
      const around = (index / steps - 0.5) * PI;
      return [ROSE.out + cos(around) * (ROSE.r - inset), sin(around) * (ROSE.r - inset)];
    }),
    [ROSE.in + inset, ROSE.foot - inset * 0.6]
  ].map(([out, across]): Vec2 => [out * cosine - across * sine, ROSE.y + out * sine + across * cosine]);
};

export const eyeOutline = (inset: number, length: number): Vec2[] =>
  Array.from({ length }, (_, index): Vec2 => {
    const angle = (index / length) * TAU;
    const flatten = sin(angle) < 0 ? abs(cos(angle)) ** 0.18 : 1;
    return [
      cos(angle) * flatten * (HIGH_WINDOWS.eye.wide - inset),
      HIGH_WINDOWS.eye.y + sin(angle) * (HIGH_WINDOWS.eye.high - inset)
    ];
  });
