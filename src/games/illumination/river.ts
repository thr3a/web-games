import { type Rgb, rgb } from './boxes';
import { cellAt, eachCell, type Grid } from './grid';
import { addKeyaki } from './keyaki';
import { type Finish, PATTERN } from './meshes';
import { BLUE, ICE, PALE_PINK, PINK } from './palette';
import { PLAN } from './plan';
import { createRandom, type Random } from './random';
import { floorBulb, mix } from './shapes';
import { bulb, type World } from './world';

const GRANITE = rgb(0x7f7b78);
const STONE: Finish = { pattern: PATTERN.stone, gloss: 0.25, metal: 0 };
/** 水面の高さ */
const SURFACE = -0.16;
/** 桜の並木と、枝を伸ばしてよい範囲。川の上へ張り出させる */
const BANKS = [
  { z: -80, minZ: -91, maxZ: -73 },
  { z: -96, minZ: -103, maxZ: -85 }
] as const;

const isRiver = (grid: Grid, x: number, z: number) => {
  const cell = cellAt(grid, x, z);
  return cell >= 0 && grid.kind[cell] === 'river';
};

/** 川と道の境目に据えた石の縁。水際に小さな明かりを並べる */
const addCurbs = (world: World) => {
  const { grid, mesh } = world;
  const runs = new Map<string, { x0: number; z0: number; x1: number; z1: number }>();
  const merge = (key: string, x0: number, z0: number, x1: number, z1: number) => {
    const found = runs.get(key);
    if (found) {
      found.x1 = Math.max(found.x1, x1);
      found.z1 = Math.max(found.z1, z1);
      return;
    }
    runs.set(key, { x0, z0, x1, z1 });
  };
  eachCell(grid, grid.minX, grid.minZ, -grid.minX, -grid.minZ, (cell, x, z) => {
    if (grid.kind[cell] !== 'river') return;
    for (const [nx, nz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      if (isRiver(grid, x + nx, z + nz)) continue;
      const ex = x + nx * 0.5;
      const ez = z + nz * 0.5;
      // 途中で切れた縁どうしをつながないよう、20m ごとの区画も名前に含める
      if (nx === 0) merge(`z${ez}|${nz}|${Math.floor(x / 20)}`, x - 0.5, ez - 0.17, x + 0.5, ez + 0.17);
      else merge(`x${ex}|${nx}|${Math.floor(z / 20)}`, ex - 0.17, z - 0.5, ex + 0.17, z + 0.5);
      for (const shift of [-0.33, 0, 0.33]) {
        const px = ex - nx * 0.2 + (nx === 0 ? shift : 0);
        const pz = ez - nz * 0.2 + (nz === 0 ? shift : 0);
        bulb(world, px, 0.02, pz, 0.036, PALE_PINK, 1.7, 0.02);
      }
    }
  });
  for (const { x0, z0, x1, z1 } of runs.values()) {
    mesh.box((x0 + x1) / 2, -0.2, (z0 + z1) / 2, x1 - x0, 0.76, z1 - z0, GRANITE, STONE);
  }
};

/** 底に青い電球を沈めた川。電球そのものは、水面の材質が描く */
const addWater = (world: World) => {
  const { x0, x1, z0, z1 } = PLAN.river;
  const { pool } = PLAN;
  world.mesh.water(x0, z0, x1, z1, SURFACE);
  world.mesh.water(pool.x0, pool.z0, pool.x1, pool.z1, SURFACE);
  // 水中の光が、岸や橋を下から青く照らす
  for (let x = x0 + 1; x < pool.x1; x += 2) {
    const side = x > x1 ? pool : PLAN.river;
    const half = (side.z1 - side.z0) / 2 - 0.5;
    const middle = (side.z0 + side.z1) / 2;
    for (let z = middle - half; z <= middle + half; z += 2) world.light.add(x, 0, z, mix(BLUE, ICE, 0.35), 0.3);
  }
};

/** 枝に桜色の電球を巻いた並木と、足元に散った光 */
const addBlossoms = (world: World, random: Random) => {
  const deep: Rgb = [1, 0.13, 0.42];
  for (const [x, z] of PLAN.blossoms) {
    const bank = BANKS.find((row) => row.z === z) ?? BANKS[0];
    addKeyaki(world, random, x, z, {
      height: random.range(7.6, 9),
      main: mix(PINK, deep, 0.45),
      accent: PALE_PINK,
      minZ: bank.minZ,
      maxZ: bank.maxZ,
      spread: 1.35,
      winding: 1.5
    });
    for (let i = 0; i < 90; i++) {
      const px = x + (random.next() + random.next() - 1) * 4.5;
      const pz = z + (random.next() + random.next() - 1) * 4;
      floorBulb(world, px, pz, 0.036, random.chance(0.5) ? PALE_PINK : PINK, 1.5, 0.004);
    }
  }
};

/** 桜並木の間を、青い光を沈めた川が流れる */
export const addRiverside = (world: World) => {
  const random = createRandom(PLAN.seed + 170);
  addWater(world);
  addCurbs(world);
  addBlossoms(world, random);
};
