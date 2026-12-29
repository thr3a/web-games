import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { cellAt, type Grid, type Kind } from './grid';
import { type Finish, PATTERN, type Room } from './meshes';
import { type Facing, PLAN } from './plan';
import type { Random } from './random';
import type { World } from './world';

export type Lot = { x0: number; z0: number; x1: number; z1: number; kind: Kind; roof: number };

/** 建物の一面。u は壁に沿った位置、out は壁から外への距離 */
export type Face = { facing: Facing; length: number; at: (u: number, out: number) => [number, number] };

/** 光そのものを主役にするため、面する建物に店を置かず、窓明かりも減らす場所 */
export const QUIET: ReadonlySet<Kind> = new Set<Kind>(['tunnel', 'court', 'garden', 'snow']);

/** 旗艦店が並ぶ通り */
const BOULEVARD: ReadonlySet<Kind> = new Set<Kind>(['avenue', 'station']);

export const facesOf = ({ x0, z0, x1, z1 }: Pick<Lot, 'x0' | 'z0' | 'x1' | 'z1'>): Face[] => [
  { facing: [1, 0], length: z1 - z0, at: (u, out) => [x1 + out, z0 + u] },
  { facing: [-1, 0], length: z1 - z0, at: (u, out) => [x0 - out, z0 + u] },
  { facing: [0, 1], length: x1 - x0, at: (u, out) => [x0 + u, z1 + out] },
  { facing: [0, -1], length: x1 - x0, at: (u, out) => [x0 + u, z0 - out] }
];

const STONE: Finish = { pattern: PATTERN.stone, gloss: 0.25, metal: 0 };
const PLASTER: Finish = { pattern: PATTERN.plain, gloss: 0, metal: 0 };
const METAL: Finish = { pattern: PATTERN.brushed, gloss: 0.6, metal: 1 };
const SCREEN: Finish = { pattern: PATTERN.mesh, gloss: 0.5, metal: 1 };

const STEEL = rgb(0x4b4f57);
const CHAMPAGNE = rgb(0xc9ab78);
const BRONZE = rgb(0x8a6644);
const CONCRETE = rgb(0xc9c6bf);
const TRAVERTINE = rgb(0xcdbda4);
const GRAPHITE = rgb(0x35373d);
const ROOFING = rgb(0x4d4f55);

/** 1階の店の高さ。通りの店らしく、天井を高くする */
const SHOP = 4.1;

/** 建物の一面のうち、これから仕上げる範囲 */
export type Front = { u0: number; u1: number; ground: number; roof: number; name: string };

export type Tools = {
  world: World;
  face: Face;
  put: (u: number, y: number, out: number, w: number, h: number, d: number, color: Rgb, finish: Finish) => void;
  bar: (u0: number, y0: number, u1: number, y1: number, out: number, w: number, d: number, color: Rgb) => void;
  glass: (u0: number, u1: number, y0: number, y1: number, room?: Partial<Room>) => void;
  sign: (u: number, y: number, out: number, size: number, text: string, color: string) => void;
  /** 壁から斜めに張り出す、布や瓦のひさし。y は付け根の高さ */
  awning: (u0: number, u1: number, y: number, depth: number, color: Rgb, finish?: Finish) => void;
  shopfront: (front: Front, frame: Rgb, signColor: string) => void;
  random: Random;
};

export const toolsFor = (world: World, random: Random, face: Face): Tools => {
  const { facing, at } = face;
  const isAlongX = facing[0] === 0;
  const front = new Vector3(facing[0], 0, facing[1]);
  // 外から見て右へ進むと u が増える面かどうか
  const isRightward = facing[1] === 1 || facing[0] === -1;
  const tools: Tools = {
    world,
    face,
    random,
    put: (u, y, out, w, h, d, color, finish) => {
      const [x, z] = at(u, out);
      world.mesh.box(x, y, z, isAlongX ? w : d, h, isAlongX ? d : w, color, finish);
    },
    bar: (u0, y0, u1, y1, out, w, d, color) => {
      const [ax, az] = at(u0, out);
      const [bx, bz] = at(u1, out);
      world.mesh.beam(new Vector3(ax, y0, az), new Vector3(bx, y1, bz), front, w, d, color, {
        ...PLASTER,
        gloss: 0.2
      });
    },
    glass: (u0, u1, y0, y1, room) => {
      const [ax, az] = at(isRightward ? u0 : u1, 0.03);
      const [bx, bz] = at(isRightward ? u1 : u0, 0.03);
      world.mesh.pane([ax, y0, az], [bx, y0, bz], y1 - y0, {
        width: 3.4,
        height: 3.2,
        depth: 5,
        glow: 0.26,
        seed: random.int(1, 90),
        isShop: false,
        ...room
      });
    },
    sign: (u, y, out, size, text, color) => {
      const [x, z] = at(u, out);
      const look = { text, background: 'transparent', color, isBrand: true };
      world.signs.add(look, x, y, z, size * text.length * 0.95, size * 1.5, facing);
    },
    awning: (u0, u1, y, depth, color, finish = PLASTER) => {
      const drop = depth * 0.42;
      const [ax, az] = at(u0, depth / 2);
      const [bx, bz] = at(u1, depth / 2);
      const tilted = new Vector3(facing[0] * drop, depth, facing[1] * drop);
      const middle = y - drop / 2;
      const from = new Vector3(ax, middle, az);
      world.mesh.beam(from, new Vector3(bx, middle, bz), tilted, Math.hypot(depth, drop), 0.07, color, finish);
      tools.put((u0 + u1) / 2, y - drop - 0.1, depth - 0.02, u1 - u0, 0.2, 0.03, color, PLASTER);
    },
    shopfront: (front, frame, signColor) => addShopfront(tools, front, frame, signColor)
  };
  return tools;
};

/** 街路に面した、天井の高いガラス張りの店先 */
const addShopfront = ({ put, glass, sign }: Tools, { u0, u1, ground, name }: Front, frame: Rgb, signColor: string) => {
  const width = u1 - u0;
  const top = ground + SHOP;
  glass(u0 + 0.15, u1 - 0.15, ground + 0.12, top - 0.55, {
    width: 4.6,
    height: SHOP - 0.67,
    depth: 6,
    glow: 0.5,
    isShop: true
  });
  put((u0 + u1) / 2, ground + 0.06, 0.05, width, 0.12, 0.14, GRAPHITE, STONE);
  put((u0 + u1) / 2, top - 0.27, 0.07, width, 0.56, 0.16, frame, METAL);
  const bays = Math.max(1, Math.round(width / 2.4));
  for (let i = 0; i <= bays; i++) {
    const u = u0 + 0.04 + ((width - 0.08) * i) / bays;
    put(u, ground + SHOP / 2 - 0.2, 0.06, 0.06, SHOP - 0.4, 0.12, frame, METAL);
  }
  // 入り口の扉。両開きの枠と、縦長の取っ手
  const door = u0 + ((width - 0.08) * (Math.floor(bays / 2) + 0.5)) / bays;
  for (const side of [-0.95, 0, 0.95]) put(door + side, ground + 1.35, 0.07, 0.05, 2.5, 0.1, frame, METAL);
  put(door, ground + 2.62, 0.07, 1.95, 0.06, 0.1, frame, METAL);
  for (const side of [-0.12, 0.12]) put(door + side, ground + 1.25, 0.15, 0.03, 0.8, 0.03, CHAMPAGNE, METAL);
  sign((u0 + u1) / 2, top - 0.27, 0.165, 0.24, name, signColor);
};

export type Style = (tools: Tools, front: Front) => void;

/** 縦の金属ルーバーで覆った、ガラスの箱 */
const addFins: Style = (tools, front) => {
  const { put, glass } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, CHAMPAGNE, '#2a2118');
  glass(u0, u1, ground + SHOP, roof);
  const count = Math.round((u1 - u0) / 0.42);
  for (let i = 0; i <= count; i++) {
    const u = u0 + 0.03 + ((u1 - u0 - 0.06) * i) / count;
    put(u, (ground + SHOP + roof) / 2, 0.17, 0.05, roof - ground - SHOP, 0.32, CHAMPAGNE, METAL);
  }
  for (let y = ground + SHOP + 3; y < roof - 1; y += 3) {
    put((u0 + u1) / 2, y, 0.05, u1 - u0, 0.16, 0.1, GRAPHITE, METAL);
  }
};

/** 枝分かれしながら上る、コンクリートの樹形の壁 */
const addBranching: Style = (tools, front) => {
  const { bar, glass, put, random } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, GRAPHITE, '#f2ead8');
  glass(u0, u1, ground + SHOP, roof);
  const bottom = ground + SHOP;
  const rise = roof - bottom;
  const inside = (u: number) => Math.min(u1 - 0.12, Math.max(u0 + 0.12, u));
  const climb = (u: number, y: number, lean: number, width: number, depth: number) => {
    const height = depth === 0 ? roof - y : Math.min(roof - y, rise * random.range(0.28, 0.42));
    if (height < 0.05) return;
    const end = inside(u + lean * height);
    bar(u, y, end, y + height, 0.14, width, 0.26, CONCRETE);
    if (depth === 0) return;
    climb(end, y + height - 0.04, lean + random.range(0.3, 0.6), width * 0.74, depth - 1);
    climb(end, y + height - 0.04, lean - random.range(0.3, 0.6), width * 0.74, depth - 1);
  };
  const trunks = Math.max(2, Math.round((u1 - u0) / 2.6));
  for (let i = 0; i < trunks; i++) {
    climb(u0 + ((u1 - u0) * (i + 0.5)) / trunks, bottom - 0.1, random.range(-0.25, 0.25), 0.42, 2);
  }
  put((u0 + u1) / 2, roof - 0.1, 0.14, u1 - u0, 0.24, 0.28, CONCRETE, PLASTER);
};

/** 石の大きな壁に、細長い窓を切り込んだ店 */
const addMonolith: Style = (tools, front) => {
  const { put, glass, random } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, BRONZE, '#241a10');
  const slits = Math.max(1, Math.round((u1 - u0) / 2.8));
  const bay = (u1 - u0) / slits;
  const bottom = ground + SHOP;
  for (let i = 0; i < slits; i++) {
    const width = random.pick([0.5, 0.8, 1.2]);
    const middle = u0 + bay * (i + 0.5);
    const solid = (bay - width) / 2;
    for (const side of [-1, 1]) {
      const u = middle + (side * (width + solid)) / 2;
      put(u, (bottom + roof) / 2, 0.15, solid, roof - bottom, 0.3, TRAVERTINE, STONE);
    }
    put(middle, bottom + 0.35, 0.15, width, 0.7, 0.3, TRAVERTINE, STONE);
    put(middle, roof - 0.35, 0.15, width, 0.7, 0.3, TRAVERTINE, STONE);
    glass(middle - width / 2, middle + width / 2, bottom + 0.7, roof - 0.7, { width, height: 3.6, glow: 0.34 });
    for (const side of [-1, 1]) {
      put(middle + side * (width / 2), (bottom + roof) / 2, 0.17, 0.04, roof - bottom - 1.4, 0.32, BRONZE, METAL);
    }
  }
};

/** 階ごとに少しずつずらして積んだ、ガラスの箱 */
const addStack: Style = (tools, front) => {
  const { put, glass, random } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, STEEL, '#f4f1ea');
  const bottom = ground + SHOP;
  const floors = Math.max(1, Math.round((roof - bottom) / 2.6));
  const story = (roof - bottom) / floors;
  for (let i = 0; i < floors; i++) {
    const y = bottom + story * i;
    const lip = random.range(0.16, 0.36);
    glass(u0, u1, y + 0.16, y + story, { height: story, width: 2.8 });
    put((u0 + u1) / 2, y + 0.08, lip / 2, u1 - u0, 0.16, lip, CONCRETE, STONE);
    const lines = 5;
    for (let line = 1; line <= lines; line++) {
      const ly = y + 0.16 + ((story - 0.16) * line) / (lines + 1);
      put((u0 + u1) / 2, ly, lip - 0.03, u1 - u0, 0.035, 0.05, CHAMPAGNE, METAL);
    }
    for (const u of [u0 + 0.05, u1 - 0.05]) put(u, y + story / 2, lip / 2, 0.08, story, lip, STEEL, METAL);
  }
};

/** ひし形の格子で包んだ、ガラスの塔 */
const addDiamond: Style = (tools, front) => {
  const { bar, glass, put } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, GRAPHITE, '#e9d9b4');
  const bottom = ground + SHOP;
  glass(u0, u1, bottom, roof);
  const columns = Math.max(2, Math.round((u1 - u0) / 1.7));
  const rows = Math.max(2, Math.round((roof - bottom) / 2.2));
  const w = (u1 - u0) / columns;
  const h = (roof - bottom) / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const isRising = (row + column) % 2 === 0;
      const [a, b] = isRising ? [column, column + 1] : [column + 1, column];
      bar(u0 + a * w, bottom + row * h, u0 + b * w, bottom + (row + 1) * h, 0.1, 0.11, 0.18, GRAPHITE);
    }
  }
  put((u0 + u1) / 2, roof - 0.06, 0.1, u1 - u0, 0.14, 0.2, GRAPHITE, METAL);
};

/** 模様の穴をあけた、青銅色の金属板で包んだ店 */
const addScreen: Style = (tools, front) => {
  const { put } = tools;
  const { u0, u1, ground, roof } = front;
  addShopfront(tools, front, BRONZE, '#fff0d2');
  const bottom = ground + SHOP;
  const panels = Math.max(1, Math.round((u1 - u0) / 1.6));
  const width = (u1 - u0) / panels;
  for (let i = 0; i < panels; i++) {
    put(u0 + width * (i + 0.5), (bottom + roof) / 2, 0.12, width - 0.03, roof - bottom, 0.22, BRONZE, SCREEN);
  }
};

const STYLES: readonly Style[] = [addFins, addMonolith, addDiamond, addStack, addBranching, addScreen];
const NAMES = [
  'TSUKIMICHI',
  'HOSHIAKARI',
  'YOIGURE',
  'SHIROGANE',
  'MINAMO',
  'AKANEYA',
  'HIDAMARI',
  'KOHAKU',
  'YUKIAKARI'
];

export type Run = { u0: number; u1: number; kind: Kind | null; ground: number; neighbor: number };

/** 面する物が同じ範囲ごとに、壁を区切る */
export const splitFace = (grid: Grid, face: Face): Run[] => {
  const runs: Run[] = [];
  for (let u = 0; u < face.length; u++) {
    const [x, z] = face.at(u + 0.5, 0.5);
    const cell = cellAt(grid, x, z);
    const kind = cell < 0 ? null : grid.kind[cell];
    const ground = cell < 0 ? 0 : grid.height[cell];
    const neighbor = cell < 0 ? 0 : Math.max(0, grid.roof[cell]);
    const last = runs[runs.length - 1];
    if (last && last.kind === kind && last.neighbor === neighbor) last.u1 = u + 1;
    else runs.push({ u0: u, u1: u + 1, kind, ground, neighbor });
  }
  return runs;
};

/** 並木道か駅前に面した敷地か。並木道から回廊へ上る大階段の脇も含める */
export const isOnBoulevard = (grid: Grid, lot: Lot) =>
  facesOf(lot).some((face) =>
    splitFace(grid, face).some(
      ({ kind }) => kind !== null && (BOULEVARD.has(kind) || (kind === 'stairs' && lot.x1 <= PLAN.decks[0].x0))
    )
  );

const addRooftop = ({ mesh }: World, random: Random, { x0, z0, x1, z1, roof }: Lot) => {
  const width = x1 - x0;
  const depth = z1 - z0;
  const x = (x0 + x1) / 2;
  const z = (z0 + z1) / 2;
  for (const side of [-1, 1]) {
    mesh.box(x, roof + 0.25, z + side * (depth / 2 - 0.12), width, 0.5, 0.24, GRAPHITE, PLASTER);
    mesh.box(x + side * (width / 2 - 0.12), roof + 0.25, z, 0.24, 0.5, depth, GRAPHITE, PLASTER);
  }
  if (Math.min(width, depth) < 4) return;
  // 回廊から見下ろしたときに見える、室外機と配管
  const units = random.int(2, 4);
  const start = x - units * 0.65;
  const row = z + random.range(-0.2, 0.2) * depth;
  for (let i = 0; i < units; i++) {
    mesh.box(start + i * 1.3 + 0.65, roof + 0.55, row, 1.05, 0.9, 0.85, rgb(0x85888c), { ...METAL, metal: 0.4 });
    mesh.lathe(
      [start + i * 1.3 + 0.65, roof + 1, row],
      [
        [0.34, 0],
        [0.34, 0.06],
        [0, 0.03]
      ],
      14,
      GRAPHITE,
      PLASTER
    );
  }
  mesh.box(x, roof + 0.12, row + 0.75, width - 1.2, 0.1, 0.1, STEEL, METAL);
};

/** 表参道のような、有名建築家が競い合う旗艦店 */
export const addFlagship = (world: World, random: Random, lot: Lot, index: number) => {
  const { mesh, grid, light } = world;
  const width = lot.x1 - lot.x0;
  const depth = lot.z1 - lot.z0;
  const x = (lot.x0 + lot.x1) / 2;
  const z = (lot.z0 + lot.z1) / 2;
  mesh.box(x, (lot.roof - 1) / 2, z, width, lot.roof + 1, depth, rgb(0x6d6b69), STONE);
  mesh.box(x, lot.roof + 0.02, z, width - 0.4, 0.05, depth - 0.4, ROOFING, PLASTER);
  addRooftop(world, random, lot);

  const style = STYLES[index % STYLES.length];
  const name = NAMES[(index * 4) % NAMES.length];
  for (const face of facesOf(lot)) {
    const tools = toolsFor(world, random, face);
    for (const { u0, u1, kind, ground, neighbor } of splitFace(grid, face)) {
      const isShop = kind !== null && !QUIET.has(kind) && kind !== 'stairs' && kind !== 'river' && u1 - u0 >= 2;
      if (isShop) {
        style(tools, { u0, u1, ground, roof: lot.roof, name });
        for (let u = u0 + 1.5; u < u1; u += 3) {
          const [lx, lz] = face.at(u, 0.6);
          light.add(lx, ground + 1.6, lz, rgb(0xffd9a8), 0.16);
        }
        continue;
      }
      // 裏側は、暗い窓だけの静かな壁にする
      if (kind !== null && QUIET.has(kind)) {
        tools.put((u0 + u1) / 2, ground + 0.5, 0.2, u1 - u0, 1, 0.4, rgb(0x22382c), PLASTER);
      }
      const sill = Math.max(ground + 2, neighbor + 0.6);
      if (lot.roof - sill < 1.6) continue;
      for (let u = u0 + 1.4; u < u1 - 0.8; u += 2.6) {
        tools.glass(u - 0.5, u + 0.5, sill, lot.roof - 0.8, { width: 1, glow: 0.12 });
      }
    }
  }
};

/** 駅舎。木の列柱と大きなひさしを持つ、ガラスの広間 */
export const addStationHall = (
  world: World,
  random: Random,
  station: Pick<Lot, 'x0' | 'z0' | 'x1' | 'z1'> & { facing: Facing }
) => {
  const { mesh, light, signs } = world;
  const { x0, z0, x1, z1, facing } = station;
  const front = facesOf(station).find((face) => face.facing[0] === facing[0] && face.facing[1] === facing[1]);
  if (!front) return;
  const x = (x0 + x1) / 2;
  const z = (z0 + z1) / 2;
  const height = 9;
  const { put, glass } = toolsFor(world, random, front);
  const middle = front.length / 2;
  mesh.box(x, height / 2 - 0.5, z, x1 - x0, height + 1, z1 - z0, rgb(0x77716a), STONE);
  glass(0.4, front.length - 0.4, 0.1, 7.6, { width: 6.4, height: 7.5, depth: 12, glow: 0.3, isShop: false });
  put(middle, 8.3, 0.08, front.length, 1.4, 0.2, TRAVERTINE, STONE);
  // 大きく張り出した屋根。見上げると木の軒裏が見える
  mesh.box(x + 1.4, height + 0.35, z, x1 - x0 + 2.8, 0.3, z1 - z0 + 1.6, GRAPHITE, METAL);
  mesh.box(x + 1.4, height + 0.14, z, x1 - x0 + 2.4, 0.14, z1 - z0 + 1.2, rgb(0x9a6a42), {
    ...PLASTER,
    pattern: PATTERN.bark
  });
  const bays = 13;
  for (let i = 0; i <= bays; i++) {
    const u = 0.3 + ((front.length - 0.6) * i) / bays;
    put(u, 4.5, 0.32, 0.3, 9, 0.5, rgb(0x9a6a42), { ...PLASTER, pattern: PATTERN.bark });
    const [lx, lz] = front.at(u, 1.2);
    light.add(lx, 3, lz, rgb(0xffd6a0), 0.42);
  }
  for (const y of [2.9, 5.3]) put(middle, y, 0.08, front.length - 0.6, 0.08, 0.12, STEEL, METAL);
  const [sx, sz] = front.at(middle, 0.76);
  put(middle, 6.6, 0.68, 8.4, 1.3, 0.12, GRAPHITE, METAL);
  signs.add({ text: '灯ヶ丘駅', background: 'transparent', color: '#fff4dc' }, sx, 6.6, sz, 7.4, 1.2, facing);
};
