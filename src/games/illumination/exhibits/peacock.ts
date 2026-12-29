import { CatmullRomCurve3, Vector3 } from 'three';
import { type Rgb, rgb } from '../boxes';
import { block } from '../grid';
import { GOLD, PALE_GOLD, SNOW } from '../palette';
import { floorBulb, mix, onSphere, TAU } from '../shapes';
import { bulb, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const EMERALD: Rgb = [0.02, 0.85, 0.36];
const TURQUOISE: Rgb = [0.02, 0.72, 0.85];
const COBALT: Rgb = [0.03, 0.12, 1];
const BRONZE = rgb(0xff8a24);
const ROOT = { x: 0, y: 6, z: -18 };

/** 目玉模様。中心からの離れ具合で色の輪を作る */
const eyeColor = (level: number): Rgb => {
  if (level < 0.3) return COBALT;
  if (level < 0.52) return TURQUOISE;
  if (level < 0.76) return BRONZE;
  return level < 0.9 ? PALE_GOLD : EMERALD;
};

/** 広げた尾羽の1枚。angle は真上を0とした傾き */
const addFeather = (world: World, angle: number, length: number, depth: number, eye: number) => {
  const { random } = world;
  const dx = Math.sin(angle);
  const dy = Math.cos(angle);
  const place = (along: number, across: number, size: number, color: Rgb, strength: number) => {
    // 先へ行くほど手前に反らせ、見上げる人を包み込む形にする
    const curl = (along / 36) ** 2 * 9;
    const x = ROOT.x + dx * along + dy * across;
    const y = ROOT.y + dy * along - dx * across;
    if (y > 0.3) bulb(world, x, y, ROOT.z + depth + curl, size, color, strength * 0.6, 0.002);
  };
  const neck = length - eye * 1.2;
  for (let along = 4; along < neck; along += 0.2) {
    place(along, 0, 0.13, GOLD, 1.5);
  }
  // 羽軸から斜め前へ伸びる羽枝
  for (let along = 7; along < neck; along += 0.62) {
    const wide = 0.35 + (along / length) * 1.15;
    for (const side of [-1, 1]) {
      for (let k = 1; k <= 5; k++) {
        const t = k / 5;
        const color = mix(EMERALD, TURQUOISE, random.next() * t);
        place(along + t * wide * 0.9, side * t * wide, 0.12, color, 1.35);
      }
    }
  }
  const count = Math.round(eye * eye * 95);
  for (let i = 0; i < count; i++) {
    const level = Math.sqrt((i + 0.5) / count);
    const turn = i * 2.39996;
    const across = Math.cos(turn) * level * eye * 0.82;
    place(length + Math.sin(turn) * level * eye, across, 0.16, eyeColor(level), level < 0.3 ? 2.1 : 1.55);
  }
};

const addBird = (world: World) => {
  const { glow, solid } = world;
  const z = ROOT.z + 3;
  block(world.grid, -4.5, z - 4.5, 4.5, z + 4.5);
  for (const [half, y] of [
    [4.5, 0.4],
    [3.6, 1.2],
    [2.8, 2]
  ]) {
    solid.add(0, y, z, half * 2, 0.8, half * 2, rgb(0x5c5a66));
    for (let t = -half; t <= half; t += 0.22) {
      for (const side of [-half, half]) {
        bulb(world, t, y + 0.42, z + side, 0.12, GOLD, 1.6, 0.02);
        bulb(world, side, y + 0.42, z + t, 0.12, GOLD, 1.6, 0.02);
      }
    }
  }
  const neck = new CatmullRomCurve3(
    [
      [0, 5, z - 0.5],
      [0, 8, z + 1.9],
      [0, 11, z + 1.2],
      [0, 13.4, z + 0.6],
      [0, 15, z + 1.4]
    ].map(([px, py, pz]) => new Vector3(px, py, pz))
  );
  const skin = (count: number, visit: (t: number, angle: number, radius: number) => void) => {
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      visit(t, i * 2.39996, 2.5 * (1 - t) ** 1.25 + 0.62);
    }
  };
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const radius = 2.5 * (1 - t) ** 1.25 + 0.62;
    glow.stick(neck.getPointAt(t), neck.getPointAt(t + 1 / 24), radius * 1.25, [0.004, 0.012, 0.09]);
  }
  skin(5200, (t, angle, radius) => {
    const center = neck.getPointAt(t);
    const scale = Math.sin(t * 90 + Math.cos(angle * 5) * 2);
    const color = scale > 0.7 ? TURQUOISE : mix(EMERALD, COBALT, Math.min(1, t * 2.4 + 0.15));
    bulb(
      world,
      center.x + Math.cos(angle) * radius,
      center.y,
      center.z + Math.sin(angle) * radius,
      0.15,
      color,
      1.8,
      0.002
    );
  });
  onSphere(700, (nx, ny, nz) => {
    const color = Math.abs(ny - 0.15) < 0.16 ? SNOW : COBALT;
    bulb(world, nx * 0.95, 15.4 + ny * 0.85, z + 1.7 + nz * 1.15, 0.13, color, 1.8, 0.001);
  });
  for (const side of [-1, 1]) glow.add(side * 0.72, 15.6, z + 2.35, 0.3, 0.3, 0.3, [0.02, 0.02, 0.03]);
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    bulb(world, 0, 15.2 - t * 0.35, z + 2.8 + t * 1.3, 0.34 * (1 - t) + 0.08, GOLD, 1.8, 0);
  }
  // 冠羽
  for (let i = 0; i < 7; i++) {
    const lean = (i - 3) * 0.2;
    for (let up = 0; up < 2; up += 0.13) {
      bulb(world, Math.sin(lean) * up, 16.2 + Math.cos(lean) * up, z + 1.4, 0.09, GOLD, 1.7, 0);
    }
    onSphere(26, (nx, ny, nz) => {
      const px = Math.sin(lean) * 2.2 + nx * 0.2;
      bulb(world, px, 16.2 + Math.cos(lean) * 2.2 + ny * 0.2, z + 1.4 + nz * 0.2, 0.12, TURQUOISE, 2, 0);
    });
  }
};

export const peacock: Exhibit = {
  id: 'peacock',
  name: '孔雀の大扇',
  summary: '幅80mに広げた尾羽が壁のように立ち上がり、床の模様へとつながる',
  floor: 'plaza',
  start: { x: 0, z: 56, yaw: -Math.PI / 2 },
  overview: { y: 18, distance: 70, eye: 20 },
  build: (world) => {
    for (const [count, length, depth, eye] of [
      [25, 38, 0, 2.5],
      [22, 30.5, 0.9, 2.15],
      [19, 23.5, 1.8, 1.8],
      [14, 17, 2.7, 1.4]
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = ((i / (count - 1)) * 2 - 1) * 1.68;
        addFeather(world, angle, length, depth, eye);
      }
    }
    addBird(world);
    // 床に続く羽の模様。歩く人の足元を扇形に広げる
    for (const [count, out, eye] of [
      [9, 17, 2],
      [13, 26, 2.5],
      [17, 36, 3],
      [21, 47, 3.4]
    ]) {
      for (let i = 0; i < count; i++) {
        const angle = ((i + 0.5) / count) * Math.PI;
        const cx = Math.cos(angle) * out;
        const cz = ROOT.z + 3 + Math.sin(angle) * out;
        const dots = Math.round(eye * eye * 60);
        for (let k = 0; k < dots; k++) {
          const level = Math.sqrt((k + 0.5) / dots);
          const turn = k * 2.39996;
          const x = cx + Math.cos(turn) * level * eye;
          floorBulb(world, x, cz + Math.sin(turn) * level * eye, 0.1, eyeColor(level), 0.8, 0.006);
        }
      }
    }
    for (let i = 0; i < 1400; i++) {
      const angle = (i / 1400) * TAU;
      for (const out of [52, 52.6]) {
        const z = ROOT.z + 3 + Math.sin(angle) * out;
        if (z > ROOT.z + 3) floorBulb(world, Math.cos(angle) * out, z, 0.12, GOLD, 1.5, 0.02);
      }
    }
    wash(world, 0, 4, 30, TURQUOISE, 0.12);
  }
};
