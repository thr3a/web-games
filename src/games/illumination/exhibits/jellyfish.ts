import { type Rgb, rgb } from '../boxes';
import { BLUE, ICE, SNOW } from '../palette';
import { floorBulb, GOLDEN_ANGLE, mix, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const CYAN = rgb(0x20e8ff);
const MAGENTA = rgb(0xff3cc8);
const PURPLE = rgb(0x8a3cff);
const PEACH = rgb(0xffa0c8);

type Jelly = { x: number; y: number; z: number; radius: number; main: Rgb; sub: Rgb };

/** y は傘の縁の高さ。大きいものほど高く浮かべる */
const JELLIES: readonly Jelly[] = [
  { x: 0, y: 25, z: -12, radius: 12, main: MAGENTA, sub: PEACH },
  { x: -27, y: 17, z: 4, radius: 7.5, main: CYAN, sub: SNOW },
  { x: 27, y: 19, z: 0, radius: 8, main: PURPLE, sub: MAGENTA },
  { x: -13, y: 11, z: 24, radius: 4.2, main: PURPLE, sub: CYAN },
  { x: 13, y: 10, z: 27, radius: 3.8, main: CYAN, sub: SNOW },
  { x: -40, y: 28, z: -28, radius: 8, main: PURPLE, sub: MAGENTA },
  { x: 38, y: 30, z: -34, radius: 8.5, main: CYAN, sub: SNOW },
  { x: -18, y: 13, z: -38, radius: 5, main: MAGENTA, sub: PEACH },
  { x: 20, y: 12, z: -36, radius: 4.6, main: MAGENTA, sub: PEACH },
  { x: -42, y: 11, z: 30, radius: 4.4, main: MAGENTA, sub: PEACH },
  { x: 43, y: 12, z: 26, radius: 5, main: MAGENTA, sub: PEACH },
  { x: 2, y: 8, z: 40, radius: 2.6, main: MAGENTA, sub: PEACH },
  { x: -4, y: 40, z: -52, radius: 10, main: CYAN, sub: SNOW }
];

const addJelly = (world: World, { x, y, z, radius, main, sub }: Jelly, index: number) => {
  const { random } = world;
  const ribs = 16;
  // 傘。上ほど密な筋と、縁の波形で丸みを見せる
  const count = Math.round(radius ** 2 * 62 + 500);
  for (let i = 0; i < count; i++) {
    const up = (i + 0.5) / count;
    const angle = i * GOLDEN_ANGLE;
    const flat = Math.sqrt(1 - up * up);
    const rib = Math.abs(Math.sin((angle * ribs) / 2));
    const isRib = rib > 0.93;
    if (!isRib && random.chance(0.45)) continue;
    const ruffle = up < 0.12 ? 1 + 0.05 * Math.sin(angle * ribs) : 1;
    const color = isRib ? sub : mix(main, sub, up ** 3 * 0.7);
    bulb(
      world,
      x + Math.cos(angle) * flat * radius * ruffle,
      y + up * radius * 0.78,
      z + Math.sin(angle) * flat * radius * ruffle,
      0.14,
      color,
      isRib ? 1.7 : 0.95,
      0.003
    );
  }
  const rim = Math.round((radius * TAU) / 0.14);
  for (let i = 0; i < rim; i++) {
    const angle = (i / rim) * TAU;
    const drop = Math.abs(Math.sin((angle * ribs) / 2)) * radius * 0.09;
    bulb(world, x + Math.cos(angle) * radius, y - drop, z + Math.sin(angle) * radius, 0.16, sub, 1.8, 0.006);
  }
  // 傘の中で光る四つ葉の模様
  for (let i = 0; i < 520; i++) {
    const angle = (i / 520) * TAU;
    const out = radius * (0.16 + 0.34 * Math.abs(Math.sin(angle * 2)));
    bulb(world, x + Math.cos(angle) * out, y + radius * 0.42, z + Math.sin(angle) * out, 0.16, sub, 1.8, 0.004);
  }

  // 縁から垂れる細い触手。人の頭のすぐ上まで届かせる
  const reach = Math.min(y - 2.5, radius * 3.1);
  const threads = Math.round(14 + radius * 2);
  for (let thread = 0; thread < threads; thread++) {
    const angle = (thread / threads) * TAU;
    const length = reach * random.range(0.6, 1);
    const phase = index + angle * 2;
    for (let down = 0; down < length; down += 0.19) {
      const t = down / length;
      const out = radius * (0.97 - t * 0.28) + Math.sin(down * 0.55 + phase) * 0.55 * t;
      const turn = angle + Math.sin(down * 0.32 + phase) * 0.1 * t;
      const color = mix(main, SNOW, t * 0.35);
      bulb(world, x + Math.cos(turn) * out, y - down, z + Math.sin(turn) * out, 0.1, color, 1.6 - t * 0.8, 0.006);
    }
  }
  // 中央の、フリルのような太い腕
  for (let arm = 0; arm < 6; arm++) {
    const angle = (arm / 6) * TAU;
    const length = reach * 0.78;
    for (let down = -radius * 0.3; down < length; down += 0.075) {
      const t = Math.max(0, down / length);
      const frill = Math.sin(down * 7) * radius * 0.13 * (1 - t);
      const out = radius * 0.25 * (1 - t * 0.5) + frill;
      const turn = angle + Math.sin(down * 0.4 + arm) * 0.35 + frill * 0.3;
      bulb(world, x + Math.cos(turn) * out, y - down, z + Math.sin(turn) * out, 0.12, sub, 1.5 - t * 0.7, 0.003);
    }
  }
  wash(world, x, z, radius + 3, main, 0.13);
};

export const jellyfish: Exhibit = {
  id: 'jellyfish',
  name: 'クラゲの海',
  summary: '夜空を海に見立て、光の触手の間を歩く。最大の傘は直径24m',
  floor: 'tunnel',
  start: { x: 0, z: 50, yaw: -Math.PI / 2 },
  overview: { y: 17, distance: 74, eye: 16 },
  build: (world) => {
    const { random } = world;
    JELLIES.forEach((jelly, index) => {
      addJelly(world, jelly, index);
    });
    // 海底に揺れる水面の網目模様
    for (let i = 0; i < 90000; i++) {
      const x = random.range(-72, 72);
      const z = random.range(-72, 72);
      const web = Math.abs(
        Math.sin(x * 0.42 + Math.sin(z * 0.31) * 1.7) + Math.sin(z * 0.47 + Math.sin(x * 0.27 + 1) * 1.9)
      );
      if (web > 0.13 || random.next() < Math.hypot(x, z) / 100) continue;
      floorBulb(world, x, z, 0.1, random.chance(0.4) ? ICE : BLUE, 1.4, 0.045);
    }
    // 漂う泡
    for (let i = 0; i < 2600; i++) {
      const color = random.chance(0.5) ? CYAN : SNOW;
      bulb(world, random.range(-60, 60), random.range(3, 48), random.range(-60, 50), 0.08, color, 0.9, 0);
    }
  }
};
