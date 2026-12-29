import type { BoxBatch, Rgb } from './boxes';
import type { Blink, BulbBatch } from './bulbs';
import { cellAt, type Grid } from './grid';
import type { LightField } from './lightField';
import type { MeshBatch } from './meshes';
import type { Random } from './random';
import type { Act } from './show';
import type { SignBoard } from './signs';

/** 街を組み立てる間、各パーツが共有する道具一式 */
export type World = {
  grid: Grid;
  random: Random;
  /** 照らされる箱 */
  solid: BoxBatch;
  /** 自分で光る箱 */
  glow: BoxBatch;
  bulbs: BulbBatch;
  /** 石・金属・ガラスなど、質感のある形 */
  mesh: MeshBatch;
  light: LightField;
  signs: SignBoard;
};

/** 電球1個。strength は見た目の明るさ、power は周りを照らす強さ */
export const bulb = (
  world: World,
  x: number,
  y: number,
  z: number,
  size: number,
  color: Rgb,
  strength: number,
  power: number,
  blink?: Blink,
  /** 広場のショーでの役割 */
  act?: Act
) => {
  world.bulbs.add(x, y, z, size, color, strength, blink, act);
  world.light.add(x, y, z, color, power);
};

export const groundAt = (world: World, x: number, z: number) => {
  const cell = cellAt(world.grid, x, z);
  return cell < 0 ? 0 : world.grid.height[cell];
};

/** 高い所の大きな光が、足元の広い範囲を染める明かり。電球は置かない */
export const wash = (world: World, x: number, z: number, radius: number, color: Rgb, power: number) => {
  const gap = 3;
  for (let dx = -radius; dx <= radius; dx += gap) {
    for (let dz = -radius; dz <= radius; dz += gap) {
      const distance = Math.hypot(dx, dz);
      if (distance > radius) continue;
      world.light.add(x + dx, 3, z + dz, color, power * (1 - (distance / radius) * 0.7));
    }
  }
};
