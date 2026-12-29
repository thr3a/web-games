import { addAurora } from './aurora';
import { addCathedral } from './cathedral';
import { addFlowerHill } from './flowerHill';
import { addFountains } from './fountains';
import { addGiants } from './giants';
import { PATTERN } from './meshes';
import { GOLD, WARM } from './palette';
import { PLAN } from './plan';
import { addRiverside } from './river';
import { dim, mix } from './shapes';
import { addWhale } from './whale';
import { addWisteria } from './wisteria';
import type { World } from './world';

/** ランタンの輪郭。大きさ1のときの [半径, 高さ] を下から並べる */
const LANTERN = [
  [0, -0.6],
  [0.34, -0.62],
  [0.46, -0.1],
  [0.52, 0.3],
  [0.42, 0.58],
  [0.2, 0.7],
  [0, 0.72]
] as const;

/** 駅前の空へ昇っていくランタンの群れ */
const addLanterns = (world: World) => {
  const { x0, x1, z0, z1, count, gap } = PLAN.lanterns;
  const { random, mesh } = world;
  for (let i = 0; i < count; i++) {
    const x = random.range(x0, x1);
    const z = random.range(z0, z1);
    // 並木道の正面の眺めをふさがないよう、通りの軸の近くは高い所だけにする
    const lowest = Math.abs(z) < 14 ? 16 : 5.5;
    const y = lowest + random.next() ** 1.5 * 52;
    if (z > gap.z0 && z < gap.z1 && y < gap.top) continue;
    const size = random.range(0.45, 0.85);
    const color = mix(WARM, GOLD, random.next());
    // 上がふくらんだ、紙の熱気球の形
    const profile = LANTERN.map(([r, h]) => [r * size, h * size] as const);
    mesh.lathe([x, y, z], profile, 12, dim(color, random.range(1.1, 1.7)), {
      pattern: PATTERN.drifting,
      gloss: random.next(),
      metal: 0
    });
    if (y < 18) world.light.add(x, y, z, GOLD, 0.45);
  }
};

/** 現実にはない規模や形のイルミネーション */
export const addWonders = (world: World) => {
  addWhale(world);
  addRiverside(world);
  addCathedral(world);
  addWisteria(world);
  addFlowerHill(world);
  addAurora(world);
  addFountains(world);
  addLanterns(world);
  addGiants(world);
};
