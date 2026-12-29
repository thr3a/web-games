import { Vector3 } from 'three';
import { addAurora } from './aurora';
import type { Rgb } from './boxes';
import { addCathedral } from './cathedral';
import { addFlowerHill } from './flowerHill';
import { addFountains } from './fountains';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { BLUE, GOLD, ICE, PALE_GOLD, PARTY, PINK, SNOW, WARM } from './palette';
import { PLAN } from './plan';
import { curve, dim, floorBulb, mix, onSphere, TAU } from './shapes';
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

/** 広場の床いっぱいに描く雪の結晶。回廊から見下ろしたときに模様だと分かる */
const addSnowCrystal = (world: World) => {
  const { x, z } = PLAN.plaza;
  const inner = 15.5;
  const outer = 40;
  const line = (from: [number, number], to: [number, number], rows: number, color: Rgb) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    for (let row = 0; row < rows; row++) {
      const shift = (row - (rows - 1) / 2) * 0.32;
      for (let along = 0; along <= length; along += 0.32) {
        const px = from[0] + (dx * along - dz * shift) / length;
        const pz = from[1] + (dz * along + dx * shift) / length;
        floorBulb(world, x + px, z + pz, 0.13, color, 1.6, 0.02);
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
      const [px, pz] = polar(radius, angle);
      floorBulb(world, x + px, z + pz, 0.13, color, 1.5, 0.02);
    }
  }
  for (const radius of [inner, outer + 0.8, outer + 1.4]) {
    const count = Math.round((radius * TAU) / 0.34);
    for (let i = 0; i < count; i++) {
      const [px, pz] = polar(radius, (i / count) * TAU);
      floorBulb(world, x + px, z + pz, 0.13, GOLD, 1.5, 0.02);
    }
  }
  // 地の部分は、星くずのように青をまばらに散らす
  for (let i = 0; i < 4200; i++) {
    const radius = Math.sqrt(world.random.range(inner ** 2, outer ** 2));
    const [px, pz] = polar(radius, world.random.range(0, TAU));
    floorBulb(world, x + px, z + pz, 0.09, world.random.chance(0.3) ? ICE : BLUE, 1.5, 0.012);
  }
};

const WHALE_LENGTH = 46;
/** 頭から尾までの胴の太さ */
const WHALE_BODY = [
  [0, 0.2],
  [0.05, 2.9],
  [0.14, 4.4],
  [0.3, 5.4],
  [0.45, 5],
  [0.65, 3.2],
  [0.85, 1.3],
  [1, 0.7]
] as const;

/** 大きなツリーの周りを泳ぐ、光のクジラ */
const addWhale = (world: World) => {
  const { plaza, whale } = PLAN;
  const { random } = world;
  const sweep = WHALE_LENGTH / whale.radius;
  const headAngle = -Math.PI / 2 - sweep * 0.55;

  /** 頭を0、尾を1とした胴の中心と、その場所での向き */
  const frame = (t: number) => {
    const angle = headAngle + t * sweep;
    return {
      center: new Vector3(
        plaza.x + Math.cos(angle) * whale.radius,
        whale.y + Math.sin(t * Math.PI * 1.5) * 1.8 + t * t * 3,
        plaza.z + Math.sin(angle) * whale.radius
      ),
      /** 頭の方向 */
      forward: new Vector3(Math.sin(angle), 0, -Math.cos(angle)),
      side: new Vector3(Math.cos(angle), 0, Math.sin(angle))
    };
  };
  const place = (t: number, side: number, up: number, forward = 0) => {
    const at = frame(t);
    return at.center
      .addScaledVector(at.side, side)
      .addScaledVector(at.forward, forward)
      .add(new Vector3(0, up, 0));
  };

  // 胴の中身
  for (let along = 1.5; along < WHALE_LENGTH - 2; along += 0.9) {
    const t = along / WHALE_LENGTH;
    const radius = curve(WHALE_BODY, t) - 0.75;
    const isInside = (a: number, b: number) => Math.hypot(a, b / 0.9) <= radius;
    for (let a = -5; a <= 5; a++) {
      for (let b = -5; b <= 5; b++) {
        if (!isInside(a, b) || (isInside(a + Math.sign(a), b) && isInside(a, b + Math.sign(b)) && a * b !== 0))
          continue;
        const point = place(t, a, b);
        world.glow.add(point.x, point.y, point.z, 1, 1, 1, b < -1 ? [0.05, 0.11, 0.24] : [0.006, 0.022, 0.12]);
      }
    }
  }

  for (let i = 0; i < 15000; i++) {
    // 鼻先は胴が急に太くなるので、すき間が出ないよう多めに置く
    const isNose = i % 9 === 0;
    const t = random.next() * (isNose ? 0.07 : 1);
    const radius = curve(WHALE_BODY, t);
    if (random.next() * 5.4 > radius) continue;
    const isBelly = random.chance(0.4);
    // 腹は、のどから続く縦じまに沿って並べる
    const angle = isBelly
      ? Math.PI * (1.12 + (Math.floor(random.next() * 14) / 13) * 0.76)
      : random.range(-0.12, 1.12) * Math.PI;
    const point = place(t, Math.cos(angle) * radius, Math.sin(angle) * radius * 0.9);
    const back = random.chance(0.12) ? SNOW : random.chance(0.45) ? ICE : BLUE;
    bulb(world, point.x, point.y, point.z, 0.15, isBelly ? SNOW : back, isBelly ? 1 : 1.7, 0.004);
  }

  /** ひれ。root から外へ、先細りの板状に電球を敷く */
  const fin = (t: number, side: number, length: number, chord: number, droop: number, back: number, count: number) => {
    const root = curve(WHALE_BODY, t) * 0.8;
    for (let i = 0; i < count; i++) {
      const out = random.next();
      const width = chord * (1 - out ** 2) ** 0.5;
      const across = random.range(-0.5, 0.5) * width;
      const point = place(t, side * (root + out * length), -out * length * droop, across - out ** 1.4 * back);
      bulb(world, point.x, point.y, point.z, 0.15, Math.abs(across) > width * 0.42 ? SNOW : ICE, 1.4, 0.004);
    }
  };
  for (const side of [-1, 1]) {
    fin(0.27, side, 10, 3.4, 0.45, 6, 900);
    fin(0.985, side, 7.5, 4, -0.12, 3.4, 900);
    const eye = place(0.12, side * 4.05, -0.7);
    world.glow.add(eye.x, eye.y, eye.z, 0.6, 0.6, 0.6, [1.3, 1.1, 0.75]);
  }

  // 潮吹き
  for (let i = 0; i < 700; i++) {
    const t = random.next();
    const angle = random.range(0, TAU);
    const spread = t * random.range(0.3, 2.6);
    const point = place(0.16, Math.cos(angle) * spread, 4.2 + 7 * (t - t * t * 0.55), Math.sin(angle) * spread);
    bulb(world, point.x, point.y, point.z, 0.12, random.chance(0.5) ? SNOW : ICE, 1.5, 0);
  }

  // 尾の後ろに、ツリーを巻くように残る光の航跡
  for (let i = 0; i < 5200; i++) {
    const t = random.next() ** 1.3;
    const angle = headAngle + sweep * 1.06 + t * (TAU - sweep * 1.5);
    const spread = 0.6 + t * 3;
    const radius = whale.radius - t * 6 + random.range(-spread, spread);
    const y = whale.y + 3 + Math.sin(t * 9) * 2.2 - t * 5 + random.range(-spread, spread) * 0.5;
    const color = random.chance(0.2) ? PALE_GOLD : random.chance(0.4) ? SNOW : ICE;
    const x = plaza.x + Math.cos(angle) * radius;
    bulb(world, x, y, plaza.z + Math.sin(angle) * radius, 0.12, color, 1.6 * (1 - t * 0.6), 0);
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
  addSnowCrystal(world);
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
