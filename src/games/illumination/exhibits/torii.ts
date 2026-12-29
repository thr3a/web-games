import { Vector3 } from 'three';
import { type Rgb, rgb } from '../boxes';
import { block } from '../grid';
import { GOLD, PALE_GOLD, WARM } from '../palette';
import { row } from '../shapes';
import { bulb, groundAt, type World, wash } from '../world';
import type { Exhibit } from './exhibit';

const VERMILION = rgb(0xff3c12);
const LACQUER = rgb(0xb8321a);
const BLACK = rgb(0x1c1818);
const LILY = rgb(0xff1830);

const SLOPE_TOP = -30;
const SLOPE_BOTTOM = 46;
const RISE = 0.25;
const SUMMIT = (SLOPE_BOTTOM - SLOPE_TOP) * RISE;

const climb = (_: number, z: number) => {
  if (z > SLOPE_BOTTOM) return 0;
  return Math.min(SUMMIT, RISE * (Math.floor(SLOPE_BOTTOM - z) + 1));
};

/** ゆるく蛇行する参道の中心 */
const pathX = (z: number) => (z < SLOPE_TOP ? 0 : Math.sin((z - SLOPE_TOP) / 12) * 5);

/** 鳥居1基。scale 1 で高さ約5.4m */
const addTorii = (world: World, x: number, z: number, scale: number, gap: number, power: number) => {
  const base = groundAt(world, x, z);
  const { solid } = world;
  const half = 2.5 * scale;
  const high = 4.9 * scale;
  const thick = 0.36 * scale;
  const size = 0.1 * Math.sqrt(scale);
  const front = thick * 0.62;
  // 大きな鳥居は、面を埋めるように何列も並べる
  const lanes = scale > 2 ? [-0.4, -0.2, 0, 0.2, 0.4] : [0];
  for (const side of [-1, 1]) {
    const px = x + side * half;
    solid.add(px, base + high / 2, z, thick, high, thick, LACQUER);
    solid.add(px, base + 0.25 * scale, z, thick * 1.3, 0.5 * scale, thick * 1.3, BLACK);
    block(world.grid, px - thick / 2, z - thick / 2, px + thick / 2, z + thick / 2);
    for (const face of [-1, 1]) {
      const at = z + face * front;
      for (const lane of lanes) {
        const lx = px + lane * thick;
        row(world, new Vector3(lx, base + 0.5, at), new Vector3(lx, base + high, at), gap, size, VERMILION, 1.9, power);
      }
    }
  }
  solid.add(x, base + high * 0.78, z, half * 2.3, 0.3 * scale, thick * 0.7, LACQUER);
  for (const face of [-1, 1]) {
    const at = z + face * front;
    for (const lane of lanes) {
      const y = base + high * 0.78 + lane * 0.3 * scale;
      const color = lane === 0 ? GOLD : VERMILION;
      row(
        world,
        new Vector3(x - half * 1.15, y, at),
        new Vector3(x + half * 1.15, y, at),
        gap,
        size,
        color,
        1.7,
        power
      );
    }
  }
  // 両端が反り上がる笠木
  const reach = half * 1.42;
  const steps = Math.max(9, Math.round((reach * 2) / (0.5 * scale)));
  for (let i = 0; i < steps; i++) {
    const t = ((i + 0.5) / steps) * 2 - 1;
    const y = base + high + 0.2 * scale + Math.abs(t) ** 3 * 0.5 * scale;
    solid.add(x + t * reach, y, z, (reach * 2) / steps + 0.02, 0.32 * scale, thick * 1.15, LACQUER);
    solid.add(x + t * reach, y + 0.23 * scale, z, (reach * 2) / steps + 0.02, 0.14 * scale, thick * 1.5, BLACK);
  }
  const count = Math.round((reach * 2) / gap);
  for (let i = 0; i <= count; i++) {
    const t = (i / count) * 2 - 1;
    const y = base + high + 0.2 * scale + Math.abs(t) ** 3 * 0.5 * scale;
    for (const face of [-1, 1]) {
      for (const [dy, color] of [
        [-0.1, VERMILION],
        ...(scale > 2
          ? ([
              [-0.02, VERMILION],
              [0.06, VERMILION]
            ] as const)
          : []),
        [0.18, PALE_GOLD]
      ] as const) {
        bulb(world, x + t * reach, y + dy * scale, z + face * thick * 0.8, size, color, 1.8, power);
      }
    }
  }
};

/** 斜面を埋める、彼岸花のような赤い光 */
const addLilies = (world: World) => {
  const { random } = world;
  for (let i = 0; i < 5200; i++) {
    const x = random.range(-46, 46);
    const z = random.range(SLOPE_TOP - 26, SLOPE_BOTTOM + 14);
    const away = Math.abs(x - pathX(z));
    if (away < 4.2 || (z < SLOPE_TOP && Math.abs(x) < 17)) continue;
    // 参道から離れるほどまばらにする
    if (random.next() < (away - 6) / 46) continue;
    const base = groundAt(world, x, z);
    const tall = random.range(0.35, 0.7);
    bulb(world, x, base + tall, z, 0.12, LILY, 2, 0.045);
    for (let petal = 0; petal < 7; petal++) {
      const angle = (petal / 7) * Math.PI * 2;
      const out = 0.24;
      const color: Rgb = petal % 3 === 0 ? VERMILION : LILY;
      bulb(world, x + Math.cos(angle) * out, base + tall + 0.12, z + Math.sin(angle) * out, 0.07, color, 1.7, 0);
    }
  }
};

export const torii: Exhibit = {
  id: 'torii',
  name: '千本鳥居の坂',
  summary: '朱色の鳥居が連なる坂を上りきると、高さ30mの大鳥居が現れる',
  floor: 'stairs',
  start: { x: pathX(56), z: 58, yaw: -Math.PI / 2 },
  overview: { y: 16, distance: 80, eye: 42 },
  heightAt: climb,
  build: (world) => {
    for (let z = SLOPE_BOTTOM + 2; z > SLOPE_TOP; z -= 1.7) addTorii(world, pathX(z), z, 1, 0.16, 0.005);
    addTorii(world, 0, SLOPE_TOP - 12, 5.4, 0.24, 0.02);
    addLilies(world);
    // 参道の両脇の足元灯
    for (let z = SLOPE_TOP - 10; z < SLOPE_BOTTOM + 8; z += 0.3) {
      for (const side of [-1, 1]) {
        const x = pathX(z) + side * 1.95;
        bulb(world, x, groundAt(world, x, z) + 0.06, z, 0.09, GOLD, 1.5, 0.03);
      }
    }
    wash(world, 0, SLOPE_TOP - 12, 20, WARM, 0.25);
  }
};
