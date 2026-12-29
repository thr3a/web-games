import type { BoxBatch, Rgb } from './boxes';
import type { Grid } from './grid';
import type { LightField } from './lightField';
import type { Plan } from './plans';
import type { Random } from './random';
import type { SignBoard } from './signs';

/** 街を組み立てる間、各パーツが共有する道具一式 */
export type World = {
  plan: Plan;
  grid: Grid;
  random: Random;
  /** 照らされる箱 */
  solid: BoxBatch;
  /** 自分で光る箱 */
  glow: BoxBatch;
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
  power: number
) => {
  world.glow.add(x, y, z, size, size, size, [color[0] * strength, color[1] * strength, color[2] * strength]);
  world.light.add(x, y, z, color, power);
};
