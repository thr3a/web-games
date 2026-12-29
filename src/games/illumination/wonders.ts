import { addAurora } from './aurora';
import type { Rgb } from './boxes';
import { addCathedral } from './cathedral';
import { addFlowerHill } from './flowerHill';
import { addFountains } from './fountains';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { BLUE, GOLD, ICE, PALE_GOLD, PARTY, SNOW, WARM } from './palette';
import { PLAN } from './plan';
import { dim, mix, onSphere, TAU } from './shapes';
import { addWhale } from './whale';
import { addWisteria } from './wisteria';
import { bulb, groundAt, type World, wash } from './world';

/** 裏側の電球が透けないよう、中に詰めるブロックの球 */
const blockBall = (world: World, x: number, y: number, z: number, radius: number, color: Rgb) => {
  const reach = Math.ceil(radius);
  // ブロックの角が、表面の電球より外へ出ない大きさにする
  const isInside = (dx: number, dy: number, dz: number) => Math.hypot(dx, dy, dz) < radius - 0.9;
  for (let dx = -reach; dx <= reach; dx++) {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dz = -reach; dz <= reach; dz++) {
        if (!isInside(dx, dy, dz)) continue;
        const isBuried =
          isInside(dx + Math.sign(dx), dy, dz) &&
          isInside(dx, dy + Math.sign(dy), dz) &&
          isInside(dx, dy, dz + Math.sign(dz));
        if (!isBuried) world.glow.add(x + dx, y + dy, z + dz, 1, 1, 1, color);
      }
    }
  }
};

/** 川幅いっぱいの光の流れ */
const addRiver = (world: World) => {
  const { x0, x1, z0, z1, crossings } = PLAN.river;
  const { random } = world;
  const lanes = 34;
  for (let lane = 0; lane < lanes; lane++) {
    const base = z0 + 0.4 + ((z1 - z0 - 0.8) * lane) / (lanes - 1);
    const color = lane % 7 === 3 ? SNOW : lane % 3 === 0 ? ICE : BLUE;
    for (let x = x0 + 0.3; x < x1 + 6; x += random.range(0.3, 0.5)) {
      if (crossings.some((gap) => Math.abs(x - gap) < 3.1)) continue;
      const z = base + Math.sin(x * 0.16 + lane * 0.35) * 0.5 + Math.sin(x * 0.05) * 0.4;
      if (z < z0 + 0.1 || z > z1 - 0.1) continue;
      const y = -0.38 + Math.sin(x * 0.5 + lane * 0.8) * 0.07;
      bulb(world, x, y, z, 0.12, random.chance(0.05) ? PALE_GOLD : color, 1.6, 0.016);
    }
  }
};

/** 夜空から川へ落ちる、高さ60mの光の滝 */
const addWaterfall = (world: World) => {
  const { x, z, width, height } = PLAN.waterfall;
  const { random } = world;
  // 奥ほど高い幕を重ねて、厚みを出す
  for (const [front, wide, tall] of [
    [3, 1, 1],
    [1.8, 0.96, 0.86],
    [0.5, 0.92, 0.66],
    [-1.6, 0.8, 0.34]
  ]) {
    const span = width * wide;
    for (let across = -span / 2; across <= span / 2; across += 0.3) {
      const top = height * tall * (1 - 0.22 * (across / (span / 2)) ** 2) * random.range(0.86, 1);
      const phase = random.range(0, 9);
      for (let y = 0; y < top; y += 0.36) {
        const level = y / top;
        // 上に行くほど粒を減らし、夜空に溶けるようにする
        if (random.next() < 0.06 + level ** 5 * 0.8) continue;
        const streak = 0.65 + 0.35 * Math.sin(y * 0.55 + phase);
        const color = mix(mix(SNOW, ICE, Math.min(1, level * 1.6)), BLUE, level * 0.45);
        const px = x + front + Math.sin(across * 0.5) * 0.7 - (1 - level) ** 4 * 1.6;
        bulb(world, px, y - 0.3, z + across, 0.19, color, 2.3 * streak, 0.01);
      }
    }
  }
  // 滝つぼのしぶき
  for (let i = 0; i < 2600; i++) {
    const out = random.next() ** 1.6;
    const y = random.next() ** 2 * 7 * (1 - out * 0.8);
    const across = random.range(-width / 2, width / 2);
    bulb(world, x - 2 - out * 9, y, z + across, 0.1, random.chance(0.6) ? SNOW : ICE, 1.4, 0.01);
  }
  wash(world, x - 6, z, 20, ICE, 0.5);
};

const PAPER: Finish = { pattern: PATTERN.lantern, gloss: 0, metal: 0 };
/** ランタンの輪郭。大きさ1のときの [半径, 高さ] を下から並べる */
const LANTERN = [
  [0, -0.6],
  [0.34, -0.62],
  [0.46, -0.1],
  [0.52, 0.3],
  [0.42, 0.58],
  [0.2, 0.7],
  [0, 0.72]
] as const;

/** 駅前の空へ昇っていくランタンの群れ */
const addLanterns = (world: World) => {
  const { x0, x1, z0, z1, count, gap } = PLAN.lanterns;
  const { random, mesh } = world;
  for (let i = 0; i < count; i++) {
    const x = random.range(x0, x1);
    const z = random.range(z0, z1);
    // 並木道の正面の眺めをふさがないよう、通りの軸の近くは高い所だけにする
    const lowest = Math.abs(z) < 14 ? 16 : 5.5;
    const y = lowest + random.next() ** 1.5 * 52;
    if (z > gap.z0 && z < gap.z1 && y < gap.top) continue;
    const size = random.range(0.45, 0.85);
    const color = mix(WARM, GOLD, random.next());
    // 上がふくらんだ、紙の熱気球の形
    const profile = LANTERN.map(([r, h]) => [r * size, h * size] as const);
    mesh.lathe([x, y, z], profile, 12, dim(color, random.range(1.1, 1.7)), PAPER);
    if (y < 18) world.light.add(x, y, z, GOLD, 0.45);
  }
};

/** 建物の2階を超える、巨大なオーナメント */
const addOrnaments = (world: World) => {
  for (const { x, z, radius, colors } of PLAN.ornaments) {
    const [main, sub] = colors.map((index) => PARTY[index]);
    const y = groundAt(world, x, z) + radius;
    const foot = radius * 0.8;
    block(world.grid, x - foot, z - foot, x + foot, z + foot);
    blockBall(world, x, y, z, radius, dim(main, 0.13));
    onSphere(Math.round(radius ** 2 * 95), (nx, ny, nz) => {
      const zigzag = Math.abs((((Math.atan2(nz, nx) / TAU) * 12 + 12) % 1) - 0.5) * 0.3;
      const isBand = Math.abs(ny) < 0.36 && Math.abs(Math.abs(ny - zigzag + 0.075) - 0.14) < 0.05;
      const isEdge = Math.abs(Math.abs(ny) - 0.4) < 0.035;
      const color = isEdge ? WARM : isBand ? sub : main;
      const out = radius + 0.04;
      bulb(world, x + nx * out, y + ny * out, z + nz * out, 0.13, color, 1.4, 0.0035);
    });
    world.solid.add(x, y + radius + 0.35, z, 1.5, 0.9, 1.5, [0.8, 0.55, 0.2]);
    for (let i = 0; i < 50; i++) {
      const angle = (i / 50) * TAU;
      bulb(world, x + Math.cos(angle) * 0.8, y + radius + 1.5 + Math.sin(angle) * 0.8, z, 0.14, GOLD, 1.8, 0.01);
    }
  }
};

/** 街灯より高いキャンディケイン */
const addCanes = (world: World) => {
  const straight = 10;
  const bend = 2.4;
  const thick = 0.55;
  const total = straight + Math.PI * bend * 0.95;
  const red = PARTY[0];
  for (const { x, z, lean } of PLAN.canes) {
    block(world.grid, x - 0.5, z - 0.5, x + 0.5, z + 0.5);
    const at = (along: number) => {
      if (along <= straight) return { x, y: along, tilt: 0 };
      const tilt = (along - straight) / bend;
      return { x: x + lean * bend * (1 - Math.cos(tilt)), y: straight + Math.sin(tilt) * bend, tilt };
    };
    for (let along = 0; along < total; along += 0.35) {
      const { x: px, y } = at(along);
      world.solid.add(
        px,
        y,
        z,
        0.7,
        0.7,
        0.7,
        Math.floor(along / 0.7) % 2 === 0 ? [0.6, 0.05, 0.06] : [0.7, 0.66, 0.6]
      );
    }
    for (let along = 0; along < total; along += 0.17) {
      const { x: px, y, tilt } = at(along);
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * TAU;
        const out = Math.cos(angle) * thick;
        // 棒に巻き付く、紅白のらせん
        const isRed = (((along * 0.55 + i / 16) % 1) + 1) % 1 < 0.5;
        bulb(
          world,
          px + lean * out * Math.cos(tilt) * -1,
          y + out * Math.sin(tilt),
          z + Math.sin(angle) * thick,
          0.12,
          isRed ? red : WARM,
          1.4,
          0.0025
        );
      }
    }
  }
};

/** 現実にはない規模や形のイルミネーション */
export const addWonders = (world: World) => {
  addWhale(world);
  addRiver(world);
  addWaterfall(world);
  addCathedral(world);
  addWisteria(world);
  addFlowerHill(world);
  addAurora(world);
  addFountains(world);
  addLanterns(world);
  addOrnaments(world);
  addCanes(world);
};
