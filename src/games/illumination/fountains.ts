import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { PATTERN } from './meshes';
import { GOLD, ICE, PARTY, WARM } from './palette';
import { PLAN } from './plan';
import { mix, TAU } from './shapes';
import { ACT, type Act } from './show';
import { bulb, type World } from './world';

const COLORS: readonly Rgb[] = [GOLD, ICE, PARTY[4]];

/** 火花が吹き上がって枝垂れた形のまま留まる、木のような光。size 1 で高さ約7m */
export const addFountain = (world: World, x: number, z: number, size: number, color: Rgb, act: Act = ACT.none) => {
  const { random } = world;
  // 小さいものほど火花を減らし、光の密度をそろえる
  const sparks = Math.round(80 * size);
  for (let spark = 0; spark < sparks; spark++) {
    const angle = random.range(0, TAU);
    const speed = random.range(0.5, 1.9) * size;
    const rise = random.range(5.5, 9.5) * size;
    const beat = random.range(0, 2.5);
    for (let t = 0.04; t < 1.75; t += 0.06) {
      const y = rise * (2 * t - t * t) * 0.75 + 0.2;
      if (y < 0.1) break;
      const px = x + Math.cos(angle) * speed * t;
      const pz = z + Math.sin(angle) * speed * t;
      // 火花が根元から吹き上がって落ちるように、光を先へ流す
      const blink = [beat - t * 4.5, 2.6, 0.62] as const;
      bulb(world, px, y, pz, 0.058, mix(WARM, color, Math.min(1, t)), 2.2 - t * 0.7, 0.0034, blink, act);
    }
  }
  const profile = [
    [0.42, 0],
    [0.42, 0.1],
    [0.2, 0.32],
    [0, 0.34]
  ] as const;
  world.mesh.lathe([x, 0, z], profile, 20, rgb(0x6a5f56), { pattern: PATTERN.brushed, gloss: 0.5, metal: 0.8 });
};

export const addFountains = (world: World) => {
  for (const { x, z, size, color } of PLAN.fountains) {
    const { x0, z0, x1, z1 } = PLAN.square;
    const isInSquare = x > x0 && x < x1 && z > z0 && z < z1;
    addFountain(world, x, z, size, COLORS[color], isInSquare ? ACT.square : ACT.none);
    block(world.grid, x - 0.4, z - 0.4, x + 0.4, z + 0.4);
  }
};
