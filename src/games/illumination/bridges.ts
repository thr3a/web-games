import { rgb } from './boxes';
import { block, cellAt, eachCell, type Grid } from './grid';
import { type Finish, PATTERN } from './meshes';
import { GOLD, ICE, SNOW } from './palette';
import { DECK, PLAN } from './plan';
import { ACT } from './show';
import { bulb, type World } from './world';

const STEEL = rgb(0x59626c);
const STEEL_FINISH: Finish = { pattern: PATTERN.brushed, gloss: 0.4, metal: 0.7 };
const OAK = rgb(0x8a6a4c);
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
  const { mesh } = world;
  const ex = x + nx * 0.46;
  const ez = z + nz * 0.46;
  const sx = nx === 0 ? 1 : 0.09;
  const sz = nz === 0 ? 1 : 0.09;
  mesh.box(ex, height + 1.1, ez, sx, 0.07, sz, OAK, { pattern: PATTERN.bark, gloss: 0, metal: 0 });
  mesh.box(ex, height + 0.55, ez, 0.05, 1.1, 0.05, STEEL, STEEL_FINISH);
  // 眺めをさえぎらないよう、間には細い線だけを張る
  for (const y of [0.25, 0.5, 0.75]) {
    mesh.box(ex, height + y, ez, nx === 0 ? 1 : 0.018, 0.018, nz === 0 ? 1 : 0.018, STEEL, STEEL_FINISH);
  }
  for (const shift of [-0.375, -0.125, 0.125, 0.375]) {
    const px = ex + (nx === 0 ? shift : 0);
    const pz = ez + (nz === 0 ? shift : 0);
    bulb(world, px, height + 1.04, pz, 0.035, GOLD, 1.7, 0.025, undefined, ACT.square);
  }
};

/** 回廊の縁から垂らす、つららの明かり */
const addIcicles = (world: World, x: number, z: number, height: number, [nx, nz]: readonly [number, number]) => {
  const { random } = world;
  for (const shift of [-0.25, 0.25]) {
    const px = x + nx * 0.56 + (nx === 0 ? shift : 0);
    const pz = z + nz * 0.56 + (nz === 0 ? shift : 0);
    const length = random.range(0.6, 3.4);
    const phase = random.range(0, 9);
    for (let drop = 0.1; drop < length; drop += 0.17) {
      // 雪が落ちるように、光を上から下へ流す
      const blink = [phase - drop * 2.2, 2.2, 0.7] as const;
      const color = random.chance(0.3) ? ICE : SNOW;
      bulb(world, px, height - 0.55 - drop, pz, 0.06, color, 1.6, 0.0075, blink, ACT.square);
    }
  }
};

const addPillars = (world: World) => {
  const { grid, mesh } = world;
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
      mesh.lathe(
        [x, 0, z],
        [
          [0.72, 0],
          [0.72, 0.5],
          [0.5, 0.62],
          [0.42, 6],
          [0.46, DECK - 2],
          [1.1, DECK - 0.7]
        ],
        22,
        rgb(0x8d8a86),
        { pattern: PATTERN.plain, gloss: 0.3, metal: 0 }
      );
      block(grid, x - 0.5, z - 0.5, x + 0.5, z + 0.5);
      for (let y = 0.7; y < DECK - 1.6; y += 0.018) {
        const angle = y * 4.2;
        const r = 0.52;
        bulb(
          world,
          x + Math.cos(angle) * r,
          y,
          z + Math.sin(angle) * r,
          0.05,
          GOLD,
          1.9,
          0.0045,
          undefined,
          ACT.square
        );
      }
    }
  }
};

/** 広場を見下ろす空中回廊と、そこへ上る階段 */
export const addBridges = (world: World) => {
  const { grid, mesh } = world;
  for (const { x0, z0, x1, z1 } of PLAN.decks) {
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    const width = x1 - x0;
    const depth = z1 - z0;
    // 歩く面は木の板張り、縁と裏側は鋼の梁で支える
    const isAlongX = width > depth;
    mesh.box(x, DECK - 0.05, z, width, 0.1, depth, OAK, { pattern: PATTERN.plank, gloss: 0, metal: 0 });
    mesh.box(x, DECK - 0.3, z, width, 0.4, depth, STEEL, STEEL_FINISH);
    const long = isAlongX ? width : depth;
    for (let along = 2; along < long; along += 4) {
      const bx = isAlongX ? x0 + along : x;
      const bz = isAlongX ? z : z0 + along;
      mesh.box(bx, DECK - 0.66, bz, isAlongX ? 0.2 : width, 0.34, isAlongX ? depth : 0.2, STEEL, STEEL_FINISH);
    }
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
    if (isStairs) bulb(world, x, height + 0.03, z, 0.055, GOLD, 1.7, 0.04, undefined, ACT.square);
  });
  addPillars(world);
};
