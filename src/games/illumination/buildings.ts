import { rgb } from './boxes';
import { addFlagship, addStationHall, isOnBoulevard, type Lot } from './facades';
import { cellAt, type Grid } from './grid';
import { addHouse } from './houses';
import { PLAN } from './plan';
import { createRandom } from './random';
import type { World } from './world';

/** 道に面した列だけでなく、回廊から見下ろす街区の内側まで埋める */
const REACH = 34;
const FLOOR = 3.2;

/** 道から何マス離れているかと、一番近い道の種類・高さを調べる */
const surveyRoads = (grid: Grid) => {
  const size = grid.width * grid.depth;
  const distance = new Int16Array(size).fill(-1);
  const origin = new Int32Array(size).fill(-1);
  const queue: number[] = [];
  for (let cell = 0; cell < size; cell++) {
    if (grid.kind[cell] === null) continue;
    distance[cell] = 0;
    origin[cell] = cell;
    queue.push(cell);
  }
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    const cx = cell % grid.width;
    const neighbors = [
      cx > 0 ? cell - 1 : -1,
      cx < grid.width - 1 ? cell + 1 : -1,
      cell - grid.width,
      cell + grid.width
    ];
    for (const next of neighbors) {
      if (next < 0 || next >= size || distance[next] >= 0) continue;
      distance[next] = distance[cell] + 1;
      origin[next] = origin[cell];
      queue.push(next);
    }
  }
  return { distance, origin };
};

/** 道以外の土地を、すき間が出ないように敷地へ切り分ける */
const divideLots = (world: World): Lot[] => {
  const { grid, random } = world;
  const { distance, origin } = surveyRoads(grid);
  const used = new Uint8Array(distance.length);
  const isFree = (cx: number, cz: number) => {
    if (cx < 0 || cz < 0 || cx >= grid.width || cz >= grid.depth) return false;
    const cell = cz * grid.width + cx;
    return grid.kind[cell] === null && !used[cell] && distance[cell] <= REACH && grid.roof[cell] < 0;
  };
  // 残りが細切れになるなら、まとめて使い切る
  const cut = (run: number, target: number) => (run < target + 4 ? Math.min(run, target + 4) : target);

  const lots: Lot[] = [];
  for (let cz = 0; cz < grid.depth; cz++) {
    for (let cx = 0; cx < grid.width; cx++) {
      if (!isFree(cx, cz)) continue;
      const nearest = origin[cz * grid.width + cx];
      const kind = grid.kind[nearest] ?? 'street';
      let runX = 1;
      while (runX < 16 && isFree(cx + runX, cz)) runX++;
      const width = cut(runX, random.int(6, 10));
      const isRowFree = (row: number) => Array.from({ length: width }, (_, i) => i).every((i) => isFree(cx + i, row));
      let runZ = 1;
      while (runZ < 16 && isRowFree(cz + runZ)) runZ++;
      const depth = cut(runZ, random.int(6, 10));

      let near = REACH;
      for (let dz = 0; dz < depth; dz++) {
        for (let dx = 0; dx < width; dx++) {
          const cell = (cz + dz) * grid.width + cx + dx;
          used[cell] = 1;
          near = Math.min(near, distance[cell]);
        }
      }
      const limit = PLAN.maxBuildingHeight;
      const tall = near > 1 ? random.range(0.8, 1.2) : random.range(0.5, 1);
      const floors = Math.max(2, Math.round((limit * tall) / FLOOR));
      const roof = floors * FLOOR + 0.8;
      const lot = {
        x0: cx + grid.minX,
        z0: cz + grid.minZ,
        x1: cx + width + grid.minX,
        z1: cz + depth + grid.minZ,
        kind,
        roof
      };
      lots.push(lot);
      for (let dz = 0; dz < depth; dz++) {
        for (let dx = 0; dx < width; dx++) grid.roof[(cz + dz) * grid.width + cx + dx] = roof;
      }
    }
  }
  return lots;
};

export const addBuildings = (world: World) => {
  const { grid } = world;
  const { station } = PLAN;
  for (let z = station.z0; z < station.z1; z++) {
    for (let x = station.x0; x < station.x1; x++) {
      const cell = cellAt(grid, x + 0.5, z + 0.5);
      if (cell >= 0) grid.roof[cell] = 10;
    }
  }
  const lots = divideLots(world);
  const flagships = createRandom(PLAN.seed + 70);
  const houses = createRandom(PLAN.seed + 90);
  let index = 0;
  for (const [order, lot] of lots.entries()) {
    if (isOnBoulevard(grid, lot)) addFlagship(world, flagships, lot, index++);
    else addHouse(world, houses, lot, order);
  }
  addStationHall(world, flagships, station);
};

/** 街の外側に見える、遠くのビル群と赤い航空障害灯 */
export const addSkyline = (world: World) => {
  const { random, solid, glow } = world;
  for (let i = 0; i < 190; i++) {
    const angle = (i / 190) * Math.PI * 2 + random.range(-0.02, 0.02);
    const distance = random.range(1, 1.7);
    const x = Math.cos(angle) * 225 * distance;
    const z = Math.sin(angle) * 180 * distance;
    const width = random.range(9, 18);
    const depth = random.range(9, 18);
    const height = random.range(20, 70);
    solid.add(x, height / 2 - 1, z, width, height + 2, depth, rgb(0x39415a));
    // 街に向いた2面にだけ窓明かりを付ける
    for (let y = 5; y < height - 2; y += 3.4) {
      for (let k = 0; k < 4; k++) {
        if (!random.chance(0.4)) continue;
        const tint = rgb(random.pick([0xffcf90, 0xffe2b8, 0xcfe0ff]), random.range(0.25, 0.55));
        const slide = (k - 1.5) * 0.22;
        if (random.chance(0.5)) glow.add(x - Math.sign(x) * (width / 2), y, z + slide * depth, 0.2, 1.2, 1.4, tint);
        else glow.add(x + slide * width, y, z - Math.sign(z) * (depth / 2), 1.4, 1.2, 0.2, tint);
      }
    }
    if (height > 46) glow.add(x, height + 1.5, z, 0.7, 0.7, 0.7, [2.4, 0.12, 0.1]);
  }
};
