import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block, cellAt, type Grid, type Kind } from './grid';
import type { Facing } from './plans';
import type { World } from './world';

type Lot = { x0: number; z0: number; x1: number; z1: number; kind: Kind; base: number; roof: number };

/** 建物の一面。u は壁に沿った位置、out は壁から外への距離 */
type Face = { facing: Facing; length: number; at: (u: number, out: number) => [number, number] };

const REACH = 13;
const FLOOR = 3.2;

const AVENUE_WALLS = [0x8f8a86, 0xa39a8c, 0x6f747c, 0x7d6f64, 0xb0aaa2, 0x59606b].map((hex) => rgb(hex));
const ALLEY_WALLS = [0x8a7462, 0x9a8d7c, 0x6e6a66, 0x7f5f4f, 0x88908c, 0xa08a6c].map((hex) => rgb(hex));
const GLASS = rgb(0x1b2536);
const FRAME = rgb(0x23262d);

const facesOf = ({ x0, z0, x1, z1 }: Pick<Lot, 'x0' | 'z0' | 'x1' | 'z1'>): Face[] => [
  { facing: [1, 0], length: z1 - z0, at: (u, out) => [x1 + out, z0 + u] },
  { facing: [-1, 0], length: z1 - z0, at: (u, out) => [x0 - out, z0 + u] },
  { facing: [0, 1], length: x1 - x0, at: (u, out) => [x0 + u, z1 + out] },
  { facing: [0, -1], length: x1 - x0, at: (u, out) => [x0 + u, z0 - out] }
];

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
  const { grid, random, plan } = world;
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
      const small = kind === 'alley';
      let runX = 1;
      while (runX < 16 && isFree(cx + runX, cz)) runX++;
      const width = cut(runX, small ? random.int(4, 7) : random.int(6, 10));
      const isRowFree = (row: number) => Array.from({ length: width }, (_, i) => i).every((i) => isFree(cx + i, row));
      let runZ = 1;
      while (runZ < 16 && isRowFree(cz + runZ)) runZ++;
      const depth = cut(runZ, small ? random.int(5, 7) : random.int(6, 10));

      let base = 0;
      let near = REACH;
      for (let dz = 0; dz < depth; dz++) {
        for (let dx = 0; dx < width; dx++) {
          const cell = (cz + dz) * grid.width + cx + dx;
          used[cell] = 1;
          near = Math.min(near, distance[cell]);
          base = Math.max(base, grid.height[origin[cell]]);
        }
      }
      const limit = plan.maxBuildingHeight;
      const tall = near > 1 ? random.range(0.8, 1.2) : small ? random.range(0.4, 0.65) : random.range(0.5, 1);
      const floors = Math.max(2, Math.round((limit * tall) / FLOOR));
      const roof = base + floors * FLOOR + 0.8;
      const lot = {
        x0: cx + grid.minX,
        z0: cz + grid.minZ,
        x1: cx + width + grid.minX,
        z1: cz + depth + grid.minZ,
        kind,
        base,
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

type ShopType = 'izakaya' | 'vending' | 'shutter' | 'store' | 'door';

const ALLEY_SHOPS = [
  { text: '居酒屋', background: '#b3221f', color: '#fff3d6' },
  { text: 'ラーメン', background: '#f2c230', color: '#8a1410' },
  { text: '焼鳥', background: '#2a1b14', color: '#ffb45a' },
  { text: '喫茶', background: '#3b2a1d', color: '#f5dfb8' },
  { text: 'カラオケ', background: '#5b2a9a', color: '#ffffff' },
  { text: 'くすり', background: '#1f8a4c', color: '#ffffff' },
  { text: '酒場', background: '#17325c', color: '#ffffff' },
  { text: '古書', background: '#e8dfc8', color: '#2a2a2a' }
];

/** 路地の店。赤ちょうちん、自販機、コンビニ、シャッター */
const addAlleyShop = (world: World, face: Face, u: number, width: number, ground: number) => {
  const { random, signs, grid } = world;
  const put = painter(world, face);
  const type = random.pick<ShopType>(['izakaya', 'izakaya', 'vending', 'shutter', 'store', 'door']);

  if (type === 'store' && width >= 3) {
    put(u, ground + 1.5, 0.05, width - 0.2, 2.6, 0.08, rgb(0xe9f3ff, 0.4), true);
    put(u, ground + 3.05, 0.12, width - 0.1, 0.55, 0.2, rgb(0xf4f4f0));
    put(u, ground + 3.05, 0.23, width - 0.1, 0.18, 0.04, rgb(0x1fa07a, 0.9), true);
    lightUp(world, face, u, ground + 1.6, rgb(0xe3efff), 0.9);
    return;
  }
  if (type === 'shutter') {
    for (let i = 0; i < 6; i++) put(u, ground + 0.3 + i * 0.42, 0.05, width - 0.5, 0.38, 0.1, rgb(0x747b80));
    return;
  }
  if (type === 'vending') {
    const color = random.pick([0xc4262b, 0xaab0b6, 0x2458a8]);
    for (const offset of [-0.55, 0.55]) {
      put(u + offset, ground + 0.95, 0.4, 1, 1.9, 0.75, rgb(color));
      put(u + offset, ground + 1.3, 0.79, 0.8, 0.85, 0.04, rgb(0xdff0ff, 0.38), true);
    }
    const [x, z] = face.at(u, 0.5);
    block(grid, x - 0.4, z - 0.4, x + 0.4, z + 0.4);
    lightUp(world, face, u, ground + 1.2, rgb(0xd5e8ff), 0.6);
    return;
  }
  if (type === 'door') {
    put(u, ground + 1.05, 0.05, 1, 2.1, 0.08, rgb(0x4a3a30));
    put(u, ground + 2.5, 0.15, 0.3, 0.2, 0.25, rgb(0xffd9a0, 1.3), true);
    lightUp(world, face, u, ground + 2.4, rgb(0xffd9a0), 0.3);
    return;
  }

  const shop = random.pick(ALLEY_SHOPS);
  put(u, ground + 1.15, 0.05, width - 0.4, 2.1, 0.08, rgb(0x4a2f1f));
  put(u, ground + 1.2, 0.1, width - 1, 1.5, 0.05, rgb(0xffb25c, 0.45), true);
  put(u, ground + 2.15, 0.3, width - 1, 0.6, 0.05, rgb(random.pick([0x1d2f55, 0x7a1f22, 0xe4dcc8])));
  for (let i = 0; i < 3; i++) {
    put(u + (i - 1) * (width * 0.3), ground + 2.55, 0.5, 0.34, 0.48, 0.34, rgb(0xff3a22, 0.9), true);
  }
  const [bx, bz] = face.at(u, 0.14);
  signs.add(shop, bx, ground + 3.15, bz, width - 0.5, 0.75, face.facing);
  lightUp(world, face, u, ground + 1.8, rgb(0xff9a50), 0.7);

  // 通りの奥からも読める縦の袖看板
  const top = ground + 5.4;
  const [px, pz] = face.at(u + width * 0.42, 0.6);
  const side: Facing = face.facing[0] === 0 ? [1, 0] : [0, 1];
  put(u + width * 0.42, top, 0.6, 0.16, 2.5, 0.86, FRAME);
  for (const sign of [1, -1]) {
    const facing: Facing = [side[0] * sign, side[1] * sign];
    signs.add({ ...shop, vertical: true }, px + facing[0] * 0.09, top, pz + facing[1] * 0.09, 0.78, 2.4, facing);
  }
};

const addWindows = (world: World, lot: Lot, face: Face) => {
  const { grid, random } = world;
  const put = painter(world, face);
  const isAlley = lot.kind === 'alley';
  const isQuiet = lot.kind === 'tunnel';
  const pitch = isAlley ? 1.9 : 2.4;
  const columns = Math.max(1, Math.floor((face.length - 0.6) / pitch));
  const gap = face.length / columns;
  for (let y = lot.base + FLOOR + 1.9; y < lot.roof - 1; y += FLOOR) {
    for (let column = 0; column < columns; column++) {
      const u = gap * (column + 0.5);
      const [x, z] = face.at(u, 0.5);
      const cell = cellAt(grid, x, z);
      if (cell >= 0 && grid.roof[cell] > y - 1) continue;
      const lit = random.chance(isQuiet ? 0.14 : 0.32);
      const tint = random.pick([rgb(0xffcf90), rgb(0xffe2b8), rgb(0xcfe0ff)]);
      const strength = random.range(0.16, 0.42);
      const color: Rgb = lit ? [tint[0] * strength, tint[1] * strength, tint[2] * strength] : GLASS;
      put(u, y, 0.03, gap * (isAlley ? 0.55 : 0.78), isAlley ? 1.3 : 1.9, 0.06, color, lit);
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
    if (kind === null || width < 1.8) continue;
    const ground = grid.height[cell];
    if (kind === 'tunnel') {
      // 青い光を主役にするため、店を置かず生け垣だけにする
      painter(world, face)(u, ground + 0.5, 0.2, width, 1, 0.4, rgb(0x2b4a3a));
      continue;
    }
    if (kind === 'alley') {
      addAlleyShop(world, face, u, width, ground);
      continue;
    }
    addBoutique(world, face, u, width, ground, kind === 'plaza');
  }
};

const addStation = (world: World) => {
  const { station } = world.plan;
  const { grid, solid } = world;
  const { x0, z0, x1, z1, facing } = station;
  const front = facesOf(station).find((face) => face.facing[0] === facing[0] && face.facing[1] === facing[1]);
  if (!front) return;
  const [fx, fz] = front.at(front.length / 2, 0.5);
  const cell = cellAt(grid, fx, fz);
  const ground = cell < 0 ? 0 : grid.height[cell];
  const height = 9;
  solid.add((x0 + x1) / 2, ground + height / 2 - 1, (z0 + z1) / 2, x1 - x0, height + 2, z1 - z0, rgb(0x8f5a48));
  solid.add((x0 + x1) / 2, ground + height + 0.3, (z0 + z1) / 2, x1 - x0 + 0.8, 0.6, z1 - z0 + 0.8, rgb(0x3b4048));

  const put = painter(world, front);
  const middle = front.length / 2;
  const bays = Math.floor(front.length / 4);
  for (let i = 0; i < bays; i++) {
    const u = (front.length / bays) * (i + 0.5);
    put(u, ground + 1.8, 0.05, 2.8, 3.2, 0.1, rgb(0xffe2b4, 0.36), true);
    put(u, ground + 1.8, 0.12, 0.1, 3.2, 0.06, FRAME);
    put(u, ground + 6.6, 0.05, 2.2, 2.2, 0.1, rgb(0xffd9a0, 0.35), true);
    lightUp(world, front, u, ground + 2, rgb(0xffdca8), 0.9);
  }
  put(middle, ground + 3.9, 1.2, front.length * 0.7, 0.3, 2.4, rgb(0x3b4048));
  const [sx, sz] = front.at(middle, 2.45);
  put(middle, ground + 4.7, 2.2, 9, 1.5, 0.4, rgb(0x20242c));
  world.signs.add(
    { text: '灯ヶ丘駅', background: '#f3f1ea', color: '#1c3557' },
    sx,
    ground + 4.7,
    sz,
    8.6,
    1.3,
    front.facing
  );
};

const addUtilityPoles = (world: World) => {
  const pole = rgb(0x8b8a86);
  const wire = rgb(0x15161a);
  for (const chain of world.plan.utilityPoles) {
    const tops = chain.map(([x, z]) => {
      const cell = cellAt(world.grid, x, z);
      const ground = cell < 0 ? 0 : world.grid.height[cell];
      block(world.grid, x - 0.2, z - 0.2, x + 0.2, z + 0.2);
      world.solid.add(x, ground + 4, z, 0.28, 8, 0.28, pole);
      world.solid.add(x, ground + 7.2, z, 1.2, 0.12, 1.2, pole);
      world.solid.add(x, ground + 6.1, z, 0.5, 0.8, 0.5, rgb(0x6d7074));
      world.glow.add(x, ground + 5, z, 0.5, 0.12, 0.5, rgb(0xeaf2ff, 1.4));
      world.light.add(x, ground + 4.5, z, rgb(0xdfe9ff), 1);
      return new Vector3(x, ground + 7.3, z);
    });
    for (let i = 1; i < tops.length; i++) {
      for (const [offset, drop] of [
        [-0.5, 0],
        [0.5, 0],
        [0, -0.6]
      ]) {
        const shift = new Vector3(offset, drop, offset);
        const from = tops[i - 1].clone().add(shift);
        const to = tops[i].clone().add(shift);
        const sag = from
          .clone()
          .lerp(to, 0.5)
          .add(new Vector3(0, -0.4, 0));
        world.solid.stick(from, sag, 0.04, wire);
        world.solid.stick(sag, to, 0.04, wire);
      }
    }
  }
};

export const addBuildings = (world: World) => {
  const { grid, solid, random, plan } = world;
  const { station } = plan;
  for (let z = station.z0; z < station.z1; z++) {
    for (let x = station.x0; x < station.x1; x++) {
      const cell = cellAt(grid, x + 0.5, z + 0.5);
      if (cell >= 0) grid.roof[cell] = 10 + (typeof plan.areas[0].height === 'number' ? plan.areas[0].height : 0);
    }
  }
  const lots = divideLots(world);
  for (const lot of lots) {
    const wall = random.pick(lot.kind === 'alley' ? ALLEY_WALLS : AVENUE_WALLS);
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
  addStation(world);
  addUtilityPoles(world);
};

/** 街の外側に見える、遠くのビル群と赤い航空障害灯 */
export const addSkyline = (world: World) => {
  const { random, solid, glow } = world;
  for (let i = 0; i < 110; i++) {
    const angle = (i / 110) * Math.PI * 2 + random.range(-0.02, 0.02);
    const distance = random.range(1, 1.7);
    const x = Math.cos(angle) * 118 * distance;
    const z = Math.sin(angle) * 95 * distance;
    const width = random.range(9, 18);
    const depth = random.range(9, 18);
    const height = random.range(16, 62);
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
