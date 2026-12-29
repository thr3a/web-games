import { type Rgb, rgb } from './boxes';
import { type Face, toolsFor } from './facades';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { PALE_GOLD, PARTY } from './palette';
import { PLAN } from './plan';
import { createRandom } from './random';
import { TAU } from './shapes';
import { ACT } from './show';
import { bulb, groundAt, type World } from './world';

const NAMES = ['ホットワイン', '焼き栗', 'ココア', '焼き菓子'];
/** 店ごとの、棚に並べる品の色 */
const GOODS = [
  [0x7a1f2a, 0x96303a, 0xc9a25a],
  [0x6a3f22, 0x8a5a30, 0xc9b084],
  [0x4a2a1a, 0xe0d4c0, 0x9c1f2c],
  [0xb07a3c, 0xd8b070, 0x9c5a34]
] as const;

const WOOD = rgb(0x6a4730);
const DARK_WOOD = rgb(0x3f2a1d);
const ROOF = rgb(0x5a2024);
const PLANK: Finish = { pattern: PATTERN.plank, gloss: 0, metal: 0 };
const SIDING: Finish = { pattern: PATTERN.siding, gloss: 0, metal: 0 };
const PLAIN: Finish = { pattern: PATTERN.plain, gloss: 0.15, metal: 0 };
/** 内側から照らされて見える面 */
const LIT: Finish = { pattern: PATTERN.lantern, gloss: 0, metal: 0 };

const WIDE = 3.4;
const DEEP = 2.2;

/** クリスマスマーケットの、木組みの屋台 */
export const addMarket = (world: World) => {
  const random = createRandom(PLAN.seed + 140);
  PLAN.stalls.forEach(({ x, z, facing }, index) => {
    const base = groundAt(world, x, z);
    const [nx, nz] = facing;
    const isAlongX = nx === 0;
    const sx = isAlongX ? WIDE : DEEP;
    const sz = isAlongX ? DEEP : WIDE;
    block(world.grid, x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2);
    // 正面の壁を基準に、u は間口、out は手前への距離とする
    const face: Face = {
      facing,
      length: WIDE,
      at: (u, out) => {
        const along = u - WIDE / 2;
        const forward = DEEP / 2 + out;
        return isAlongX ? [x + along, z + nz * forward] : [x + nx * forward, z + along];
      }
    };
    const { put, awning, sign } = toolsFor(world, random, face);
    const middle = WIDE / 2;
    const lamp = (u: number, y: number, out: number, size: number, color: Rgb, strength: number, power: number) => {
      const [lx, lz] = face.at(u, out);
      bulb(world, lx, base + y, lz, size, color, strength, power, undefined, ACT.square);
    };

    put(middle, base + 0.5, -DEEP / 2, WIDE, 1, DEEP, WOOD, PLANK);
    put(middle, base + 1.04, -DEEP / 2 + 0.1, WIDE + 0.2, 0.08, DEEP + 0.2, DARK_WOOD, SIDING);
    put(middle, base + 1.75, -DEEP + 0.05, WIDE, 1.5, 0.1, [0.42, 0.24, 0.1], LIT);
    for (const u of [0.05, WIDE - 0.05]) {
      put(u, base + 1.75, -DEEP / 2, 0.08, 1.5, DEEP, WOOD, SIDING);
      put(u, base + 1.25, -0.06, 0.13, 2.5, 0.13, DARK_WOOD, PLAIN);
    }
    // 奥の棚に並ぶ瓶や缶と、手前の台に積んだ品
    const goods = GOODS[index % GOODS.length].map((hex) => rgb(hex));
    for (const y of [1.45, 1.95]) {
      put(middle, base + y, -DEEP + 0.25, WIDE - 0.2, 0.04, 0.3, DARK_WOOD, PLAIN);
      for (let u = 0.25; u < WIDE - 0.2; u += random.range(0.17, 0.26)) {
        const tall = random.range(0.18, 0.34);
        put(u, base + y + 0.02 + tall / 2, -DEEP + 0.25, 0.13, tall, 0.13, random.pick(goods), PLAIN);
      }
    }
    for (let u = 0.35; u < WIDE - 0.3; u += 0.42) {
      const [gx, gz] = face.at(u, -0.32);
      const pot = [
        [0.15, 0],
        [0.17, 0.12],
        [0.12, 0.2],
        [0, 0.24]
      ] as const;
      world.mesh.lathe([gx, base + 1.08, gz], pot, 10, random.pick(goods), PLAIN);
    }
    // 前後に流れる切妻屋根
    awning(-0.15, WIDE + 0.15, base + 3.35, 1.6, ROOF, SIDING);
    awning(-0.15, WIDE + 0.15, base + 3.33, 0.3, DARK_WOOD, SIDING);
    put(middle, base + 2.95, -DEEP / 2, WIDE + 0.3, 0.7, DEEP * 0.55, ROOF, SIDING);
    put(middle, base + 3.36, -DEEP / 2 + 0.3, WIDE + 0.34, 0.1, 1.1, DARK_WOOD, SIDING);
    // 軒先の電球と、常緑の葉の飾り
    for (let u = -0.1; u <= WIDE + 0.1; u += 0.13) {
      const sag = Math.sin((u / WIDE) * Math.PI * 4) ** 2 * 0.14;
      put(u, base + 2.52 - sag, 1.56, 0.17, 0.15, 0.14, random.chance(0.5) ? rgb(0x1d3f2a) : rgb(0x2a5236), PLAIN);
      const color = random.chance(0.25) ? random.pick(PARTY) : PALE_GOLD;
      lamp(u, 2.5 - sag, 1.66, 0.055, color, 2.1, 0.02);
    }
    // 台を照らす、吊り下げたランプ
    for (const u of [middle - 0.9, middle, middle + 0.9]) {
      lamp(u, 2.2, -0.5, 0.11, PALE_GOLD, 2, 0.3);
      put(u, base + 2.55, -0.5, 0.02, 0.6, 0.02, DARK_WOOD, PLAIN);
    }
    put(middle, base + 0.56, 0.05, 2.3, 0.56, 0.06, rgb(0x2a1a10), PLAIN);
    const look = NAMES[index % NAMES.length];
    const [px, pz] = face.at(middle, 0.09);
    world.signs.add({ text: look, background: 'transparent', color: '#ffe2b0' }, px, base + 0.56, pz, 2.1, 0.5, facing);
    if (index % 3 === 0) sign(middle, base + 2.95, -0.45, 0.2, 'MARKET', '#f0d9a8');
    // 店の脇に積んだ樽
    const [bx, bz] = face.at(WIDE + 0.45, -0.7);
    world.mesh.lathe(
      [bx, base, bz],
      Array.from({ length: 7 }, (_, i) => [0.26 + Math.sin((i / 6) * Math.PI) * 0.06, (i / 6) * 0.8] as const),
      14,
      WOOD,
      PLANK
    );
    for (let i = 0; i < 20; i++) {
      const [lx, lz] = face.at(WIDE + 0.45 + Math.cos((i / 20) * TAU) * 0.28, -0.7 + Math.sin((i / 20) * TAU) * 0.28);
      bulb(world, lx, base + 0.84, lz, 0.045, PALE_GOLD, 1.8, 0.01, undefined, ACT.square);
    }
  });
};
