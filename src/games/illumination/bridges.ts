import { rgb } from './boxes';
import { block, cellAt, eachCell, type Grid } from './grid';
import { GOLD, ICE, SNOW } from './palette';
import { DECK, PLAN } from './plan';
import { bulb, type World } from './world';

const STEEL = rgb(0x6f7f8c);
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
] as const;

/** 隣のマスへ歩いて移れず、落ちる側になっているか */
const isEdge = (grid: Grid, x: number, z: number, height: number) => {
  const cell = cellAt(grid, x, z);
  if (cell < 0) return true;
  if (Math.abs(grid.deck[cell] - height) <= 0.6) return false;
  if (grid.kind[cell] !== null && Math.abs(grid.height[cell] - height) <= 0.6) return false;
  return grid.roof[cell] < height + 1;
};

/** 落ちる側の縁に手すりを付ける。階段と空中回廊の両方で使う */
const addRail = (world: World, x: number, z: number, height: number, [nx, nz]: readonly [number, number]) => {
  const { solid } = world;
  const ex = x + nx * 0.5;
  const ez = z + nz * 0.5;
  const sx = nx === 0 ? 1 : 0.05;
  const sz = nz === 0 ? 1 : 0.05;
  solid.add(ex, height + 1.05, ez, sx, 0.05, sz, STEEL);
  solid.add(ex, height + 0.52, ez, 0.04, 1.05, 0.04, STEEL);
  bulb(world, ex, height + 1.1, ez, 0.06, GOLD, 1.4, 0.1);
};

/** 回廊の縁から垂らす、つららの明かり */
const addIcicles = (world: World, x: number, z: number, height: number, [nx, nz]: readonly [number, number]) => {
  const { random } = world;
  for (const shift of [-0.25, 0.25]) {
    const px = x + nx * 0.56 + (nx === 0 ? shift : 0);
    const pz = z + nz * 0.56 + (nz === 0 ? shift : 0);
    const length = random.range(0.6, 3.4);
    for (let drop = 0.1; drop < length; drop += 0.28) {
      bulb(world, px, height - 0.4 - drop, pz, 0.09, random.chance(0.3) ? ICE : SNOW, 1.1, 0.012);
    }
  }
};

const addPillars = (world: World) => {
  const { grid, solid } = world;
  for (const { x0, z0, x1, z1 } of PLAN.decks) {
    const isAlongX = x1 - x0 > z1 - z0;
    const length = isAlongX ? x1 - x0 : z1 - z0;
    const count = Math.max(1, Math.round(length / 12.5));
    for (let i = 0; i < count; i++) {
      const along = ((i + 0.5) / count) * length;
      const x = Math.floor(isAlongX ? x0 + along : (x0 + x1) / 2) + 0.5;
      const z = Math.floor(isAlongX ? (z0 + z1) / 2 : z0 + along) + 0.5;
      const cell = cellAt(grid, x, z);
      if (cell < 0 || grid.kind[cell] === null || grid.kind[cell] === 'stairs') continue;
      solid.add(x, DECK / 2 - 0.5, z, 1, DECK, 1, rgb(0x7c828a));
      block(grid, x - 0.5, z - 0.5, x + 0.5, z + 0.5);
      for (let y = 0.4; y < DECK - 0.6; y += 0.05) {
        const angle = y * 2.6;
        bulb(world, x + Math.cos(angle) * 0.76, y, z + Math.sin(angle) * 0.76, 0.1, GOLD, 1.5, 0.012);
      }
    }
  }
};

/** 広場を見下ろす空中回廊と、そこへ上る階段 */
export const addBridges = (world: World) => {
  const { grid, solid } = world;
  for (const { x0, z0, x1, z1 } of PLAN.decks) {
    solid.add((x0 + x1) / 2, DECK - 0.25, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, rgb(0x8d9298));
  }
  eachCell(grid, grid.minX, grid.minZ, -grid.minX, -grid.minZ, (cell, x, z) => {
    const deck = grid.deck[cell];
    const isStairs = grid.kind[cell] === 'stairs';
    const height = Number.isNaN(deck) ? grid.height[cell] : deck;
    if (Number.isNaN(deck) && !isStairs) return;
    if (height < 1) return;
    for (const side of SIDES) {
      if (!isEdge(grid, x + side[0], z + side[1], height)) continue;
      addRail(world, x, z, height, side);
      if (!isStairs) addIcicles(world, x, z, height, side);
    }
    // 階段の段鼻を光らせて、上る道だと分かるようにする
    if (isStairs) bulb(world, x, height + 0.03, z, 0.09, GOLD, 1.2, 0.04);
  });
  addPillars(world);
};
