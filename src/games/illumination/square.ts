import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { addFir, addPlanter, addStar } from './fir';
import { block, eachCell } from './grid';
import { type Finish, PATTERN } from './meshes';
import { BLUE, GOLD, ICE, PALE_GOLD, PARTY, PINK, SNOW, WARM } from './palette';
import { PLAN } from './plan';
import { createRandom, type Random } from './random';
import { floorBulb, TAU } from './shapes';
import { ACT } from './show';
import { bulb, groundAt, type World, wash } from './world';

const IRON = rgb(0x2b2e34);
const IRON_FINISH: Finish = { pattern: PATTERN.brushed, gloss: 0.5, metal: 0.9 };
const PAPER: Finish = { pattern: PATTERN.plain, gloss: 0.4, metal: 0 };
const GIFT_COLORS = [0x9c1f2c, 0x1f5c3a, 0x24407c, 0xb0842c, 0x7a2a5c, 0xd8cdb8].map((hex) => rgb(hex));

/** リボンを十字にかけた贈り物の箱 */
const addGift = ({ mesh }: World, random: Random, x: number, y: number, z: number, size: number) => {
  const turn = random.range(0, TAU);
  const along = new Vector3(Math.cos(turn), 0, Math.sin(turn));
  const front = new Vector3(-along.z, 0, along.x);
  const height = size * random.range(0.6, 1);
  const color = random.pick(GIFT_COLORS);
  const ribbon = color[0] > 0.5 ? rgb(0x9c1f2c) : rgb(0xe8cf94);
  const slab = (middle: number, long: number, tall: number, deep: number, tone: Rgb) => {
    const center = new Vector3(x, y + middle, z);
    const from = center.clone().addScaledVector(along, -long / 2);
    mesh.beam(from, center.clone().addScaledVector(along, long / 2), front, tall, deep, tone, PAPER);
  };
  slab(height / 2, size, height, size, color);
  slab(height * 0.92, size * 1.05, height * 0.2, size * 1.05, color);
  slab(height / 2 + 0.01, size * 0.14, height + 0.04, size * 1.07, ribbon);
  slab(height / 2 + 0.01, size * 1.07, height + 0.04, size * 0.14, ribbon);
  for (const side of [-1, 1]) {
    const knot = new Vector3(x, y + height, z);
    const loop = [0, 0.5, 1].map((t) =>
      knot
        .clone()
        .addScaledVector(along, side * size * 0.32 * Math.sin(t * Math.PI * 0.8))
        .add(new Vector3(0, size * 0.22 * Math.sin(t * Math.PI), 0))
    );
    mesh.tube(loop, [size * 0.05, size * 0.09, size * 0.04], 6, ribbon, PAPER);
  }
};

/** 広場の真ん中にそびえるモミの木 */
const addGreatFir = (world: World, random: Random) => {
  const { x, z, treeHeight, treeRadius } = PLAN.plaza;
  const { grid } = world;
  const foot = treeRadius + 1.6;
  eachCell(grid, x - foot, z - foot, x + foot, z + foot, (cell, cx, cz) => {
    if (Math.hypot(cx - x, cz - z) <= foot) grid.blocked[cell] = 1;
  });
  addPlanter(world, x, z, foot - 0.3, 0.75);
  addFir(world, random, x, z, {
    height: treeHeight,
    radius: treeRadius,
    bottom: 3.4,
    gaps: [1.2, 0.62],
    layers: 9,
    spray: 1.35,
    lamps: [7, 2],
    sizes: [0.07, 0.15],
    power: 60,
    act: ACT.tree
  });
  addStar(world, x, treeHeight + 1.9, z, 2.7, ACT.tree);
  const gifts = 64;
  for (let i = 0; i < gifts; i++) {
    const angle = (i / gifts) * TAU + random.range(-0.04, 0.04);
    const out = treeRadius + random.range(-2.6, 0.2);
    const size = random.range(0.7, 1.7);
    addGift(world, random, x + Math.cos(angle) * out, 0.6, z + Math.sin(angle) * out, size);
  }
  // 花壇の縁を、足元の明かりで縁取る
  for (let i = 0; i < 420; i++) {
    const angle = (i / 420) * TAU;
    const r = foot - 0.27;
    bulb(world, x + Math.cos(angle) * r, 0.7, z + Math.sin(angle) * r, 0.05, GOLD, 1.8, 0.02, undefined, ACT.floor);
  }
};

/** ツリーから広場の街灯へ渡した、色とりどりの電球 */
const addGarlands = (world: World) => {
  const { x, z, poles, treeHeight, treeRadius } = PLAN.plaza;
  const { mesh, grid } = world;
  poles.forEach(([px, pz], index) => {
    const base = groundAt(world, px, pz);
    block(grid, px - 0.4, pz - 0.4, px + 0.4, pz + 0.4);
    mesh.lathe(
      [px, base, pz],
      [
        [0.3, 0],
        [0.3, 0.14],
        [0.17, 0.3],
        [0.13, 0.9],
        [0.07, 1.1],
        [0.055, 5],
        [0.12, 5.1],
        [0.03, 5.4]
      ],
      12,
      IRON,
      IRON_FINISH
    );
    const direction = new Vector3(px - x, 0, pz - z).normalize();
    const from = new Vector3(x, treeHeight * 0.42, z).addScaledVector(direction, treeRadius * 0.6);
    const to = new Vector3(px, base + 5.25, pz);
    const count = Math.round(from.distanceTo(to) / 0.42);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const spot = from.clone().lerp(to, t);
      const color = PARTY[(i + index) % PARTY.length];
      bulb(world, spot.x, spot.y - 9.6 * t * (1 - t), spot.z, 0.1, color, 1.8, 1.6 / count, undefined, ACT.square);
    }
  });
};

/** 広場の床いっぱいに描く雪の結晶。回廊から見下ろしたときに模様だと分かる */
const addSnowCrystal = (world: World, random: Random) => {
  const { x, z } = PLAN.plaza;
  const inner = 15.5;
  const outer = 40;
  const dot = (px: number, pz: number, size: number, color: Rgb, strength: number, power: number) =>
    floorBulb(world, x + px, z + pz, size, color, strength, power, ACT.floor);
  const line = (from: [number, number], to: [number, number], rows: number, color: Rgb) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    for (let row = 0; row < rows; row++) {
      const shift = (row - (rows - 1) / 2) * 0.3;
      for (let along = (row % 2) * 0.13; along <= length; along += 0.26) {
        dot(
          from[0] + (dx * along - dz * shift) / length,
          from[1] + (dz * along + dx * shift) / length,
          0.07,
          color,
          1.5,
          0.016
        );
      }
    }
  };
  const polar = (radius: number, angle: number): [number, number] => [
    Math.cos(angle) * radius,
    Math.sin(angle) * radius
  ];

  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * TAU;
    line(polar(inner, angle), polar(outer, angle), 4, SNOW);
    for (const [at, length] of [
      [19, 6],
      [25, 9],
      [31, 7],
      [36, 4]
    ]) {
      const [bx, bz] = polar(at, angle);
      for (const side of [-1, 1]) {
        const [ox, oz] = polar(length, angle + side * (Math.PI / 3));
        line([bx, bz], [bx + ox, bz + oz], 2, ICE);
      }
    }
  }
  // 腕と腕の間を埋める花びら
  for (const [offset, color] of [
    [0, GOLD],
    [1.3, PALE_GOLD],
    [2.6, PINK]
  ] as const) {
    for (let i = 0; i < 1500; i++) {
      const angle = (i / 1500) * TAU;
      const radius = 27 - offset * 1.6 - (9 - offset * 1.4) * Math.cos(angle * 6);
      dot(...polar(radius, angle), 0.07, color, 1.6, 0.02);
    }
  }
  for (const radius of [inner, outer + 0.8, outer + 1.4]) {
    const count = Math.round((radius * TAU) / 0.26);
    for (let i = 0; i < count; i++) dot(...polar(radius, (i / count) * TAU), 0.07, GOLD, 1.6, 0.016);
  }
  // 地の部分は、星くずのように青をまばらに散らす
  for (let i = 0; i < 6000; i++) {
    const radius = Math.sqrt(random.range(inner ** 2, outer ** 2));
    dot(...polar(radius, random.range(0, TAU)), 0.05, random.chance(0.3) ? ICE : BLUE, 1.6, 0.01);
  }
};

/** 巨大なモミの木と、床の雪の結晶がある広場 */
export const addSquare = (world: World) => {
  const random = createRandom(PLAN.seed + 120);
  addGreatFir(world, random);
  addGarlands(world);
  addSnowCrystal(world, random);
  wash(world, PLAN.plaza.x, PLAN.plaza.z, 42, WARM, 0.05);
};
