import { type Rgb, rgb } from './boxes';
import { addFlagship, addStationHall, type Face, facesOf, isOnBoulevard, type Lot, QUIET } from './facades';
import { cellAt, type Grid } from './grid';
import { PLAN } from './plan';
import { createRandom } from './random';
import type { World } from './world';

/** 道に面した列だけでなく、回廊から見下ろす街区の内側まで埋める */
const REACH = 34;
const FLOOR = 3.2;

const WALLS = [0x8f8a86, 0xa39a8c, 0x6f747c, 0x7d6f64, 0xb0aaa2, 0x59606b].map((hex) => rgb(hex));
const GLASS = rgb(0x1b2536);
const FRAME = rgb(0x23262d);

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

/** 壁の一面に箱を貼り付ける関数を作る */
const painter = (world: World, face: Face) => {
  const along = face.facing[0] === 0;
  return (
    u: number,
    y: number,
    out: number,
    width: number,
    height: number,
    depth: number,
    color: Rgb,
    isGlow = false
  ) => {
    const [x, z] = face.at(u, out);
    const batch = isGlow ? world.glow : world.solid;
    batch.add(x, y, z, along ? width : depth, height, along ? depth : width, color);
  };
};

const lightUp = (world: World, face: Face, u: number, y: number, color: Rgb, power: number) => {
  const [x, z] = face.at(u, 0.6);
  world.light.add(x, y, z, color, power);
};

/** 大通りの店。ガラス張りのショーウィンドウ */
const addBoutique = (world: World, face: Face, u: number, width: number, ground: number, isPlaza: boolean) => {
  const { random } = world;
  const put = painter(world, face);
  const tint = random.pick([rgb(0xffd6a0), rgb(0xffe6c4), rgb(0xf6ead8)]);
  put(u, ground + 1.75, 0.04, width - 0.2, 3.5, 0.08, FRAME);
  put(u, ground + 1.65, 0.09, width - 0.6, 2.7, 0.06, [tint[0] * 0.36, tint[1] * 0.29, tint[2] * 0.2], true);
  put(u, ground + 1.65, 0.14, 0.08, 2.7, 0.06, FRAME);
  // 商品棚やマネキンの影
  for (let i = 0; i < 2; i++) {
    const offset = random.range(-width * 0.35, width * 0.35);
    put(u + offset, ground + 0.95, 0.16, 0.36, 1.3, 0.05, rgb(random.pick([0x7a2f38, 0x2f4d6e, 0x3a3a3a, 0x8a6a3a])));
  }
  put(u, ground + 3.65, 0.35, width - 0.1, 0.18, 0.7, rgb(random.pick([0x6b2430, 0x24333f, 0x3b3128, 0x2d4034])));
  lightUp(world, face, u, ground + 1.6, tint, isPlaza ? 0.55 : 0.4);
};

const addWindows = (world: World, lot: Lot, face: Face) => {
  const { grid, random } = world;
  const put = painter(world, face);
  const isQuiet = QUIET.has(lot.kind);
  const pitch = 2.4;
  const columns = Math.max(1, Math.floor((face.length - 0.6) / pitch));
  const gap = face.length / columns;
  for (let y = FLOOR + 1.9; y < lot.roof - 1; y += FLOOR) {
    for (let column = 0; column < columns; column++) {
      const u = gap * (column + 0.5);
      const [x, z] = face.at(u, 0.5);
      const cell = cellAt(grid, x, z);
      if (cell >= 0 && grid.roof[cell] > y - 1) continue;
      const lit = random.chance(isQuiet ? 0.14 : 0.32);
      const tint = random.pick([rgb(0xffcf90), rgb(0xffe2b8), rgb(0xcfe0ff)]);
      const strength = random.range(0.16, 0.42);
      const color: Rgb = lit ? [tint[0] * strength, tint[1] * strength, tint[2] * strength] : GLASS;
      put(u, y, 0.03, gap * 0.78, 1.9, 0.06, color, lit);
    }
  }
};

const addGroundFloor = (world: World, face: Face) => {
  const { grid } = world;
  const segments = Math.max(1, Math.round(face.length / 3.2));
  const width = face.length / segments;
  for (let i = 0; i < segments; i++) {
    const u = width * (i + 0.5);
    const [x, z] = face.at(u, 0.5);
    const cell = cellAt(grid, x, z);
    const kind = cell < 0 ? null : grid.kind[cell];
    if (kind === null || kind === 'stairs' || kind === 'river' || width < 1.8) continue;
    const ground = grid.height[cell];
    if (QUIET.has(kind)) {
      // 青い光を主役にするため、店を置かず生け垣だけにする
      painter(world, face)(u, ground + 0.5, 0.2, width, 1, 0.4, rgb(0x2b4a3a));
      continue;
    }
    addBoutique(world, face, u, width, ground, kind === 'plaza');
  }
};

export const addBuildings = (world: World) => {
  const { grid, solid, random } = world;
  const { station } = PLAN;
  for (let z = station.z0; z < station.z1; z++) {
    for (let x = station.x0; x < station.x1; x++) {
      const cell = cellAt(grid, x + 0.5, z + 0.5);
      if (cell >= 0) grid.roof[cell] = 10;
    }
  }
  const lots = divideLots(world);
  const flagships = createRandom(PLAN.seed + 70);
  let index = 0;
  for (const lot of lots) {
    const wall = random.pick(WALLS);
    if (isOnBoulevard(grid, lot)) {
      addFlagship(world, flagships, lot, index++);
      continue;
    }
    const x = (lot.x0 + lot.x1) / 2;
    const z = (lot.z0 + lot.z1) / 2;
    const width = lot.x1 - lot.x0;
    const depth = lot.z1 - lot.z0;
    solid.add(x, (lot.roof - 1) / 2, z, width, lot.roof + 1, depth, wall);
    solid.add(x, lot.roof + 0.15, z, width - 0.8, 0.3, depth - 0.8, FRAME);
    if (width > 4 && depth > 4) {
      solid.add(x + random.range(-1, 1), lot.roof + 1, z + random.range(-1, 1), 2, 2, 1.8, rgb(0x5a5e66));
    }
    for (const face of facesOf(lot)) {
      addGroundFloor(world, face);
      addWindows(world, lot, face);
    }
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
