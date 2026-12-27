// サグラダ・ファミリアの堂内。視点と歩ける範囲もここで決める。

import type { Group } from 'three';
import { buildChurch } from './church';
import { prepare } from './painter';
import { BENCH_BLOCKS } from './parts/benches';
import { AISLE, VAULT_HEIGHTS } from './plan';
import type { Lighting, Vec2, Vec4 } from './types';
import { rise, walk } from './walk';

const OUTLINE: Vec2[] = [
  [AISLE.wall, 52.5],
  [-22.57, 52.5],
  [-22.57, 15],
  [-32, 15],
  [-32, -15],
  [-22, -30],
  [-10, -43],
  [10, -43],
  [22, -30],
  [32, -15],
  [32, 15],
  [AISLE.wall, 15]
];

export type View = [number, number, number, number, number, number];
export type ViewName = 'Nave' | 'Altar' | 'Vault' | 'Nativity' | 'Passion' | 'Windows' | 'Entrance';

export type Church = {
  prepare: () => Promise<void>;
  width: number;
  height: number;
  depth: number;
  daylight: { sun: number; sky: number };
  // 平面図に描く外形と長椅子 [x, z, 幅, 奥行き]
  outline: Vec2[];
  benches: Vec4[];
  views: Record<ViewName, View>;
  walk: (x: number, z: number) => boolean;
  rise: (x: number, z: number) => number;
  build: (lighting: Lighting, high: boolean) => Group;
};

export const sagrada: Church = {
  prepare,
  width: 64,
  height: VAULT_HEIGHTS.apse.y,
  depth: 98,
  // 光は材質の側で計算するので、three.js の太陽と空の明かりは使わない
  daylight: { sun: 0, sky: 0 },
  outline: OUTLINE,
  benches: BENCH_BLOCKS.map(
    (bench): Vec4 => [(bench.x0 + bench.x1) / 2, (bench.z0 + bench.z1) / 2, bench.x1 - bench.x0, bench.z1 - bench.z0]
  ),
  // [x, z, 見る点の x, y, z, 視野角]
  views: {
    Nave: [0.4, 40, 0, 11, -14, 78],
    Altar: [0.2, 2, 0, 7.5, -16, 78],
    Vault: [0.4, 14, 0.4, 40, 4, 84],
    Nativity: [-6, 2.9, 30, 13, 0, 78],
    Passion: [6, 2.9, -30, 13, 0, 78],
    Windows: [-4, 33, 22, 13, 33.75, 78],
    Entrance: [0, 6, 0, 14, 52, 74]
  },
  walk,
  rise,
  build: buildChurch
};
