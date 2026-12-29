import { Vector3 } from 'three';
import type { Rgb } from './boxes';
import { block } from './grid';
import { ICE, PALE_GOLD, SNOW, WARM } from './palette';
import { PLAN } from './plan';
import { floorBulb, mix, row } from './shapes';
import { bulb, type World, wash } from './world';

const GREEN: Rgb = [0.06, 1, 0.34];
const TEAL: Rgb = [0.04, 0.7, 0.75];
const PURPLE: Rgb = [0.5, 0.08, 1];
const MAGENTA: Rgb = [1, 0.12, 0.6];

type Curtain = (typeof PLAN.aurora.curtains)[number];

/** 空にうねる光の幕の、上から見た道筋 */
const trail = ({ z, phase }: Curtain, x: number): [number, number] => [
  x + Math.sin(x * 0.13 + phase) * 5,
  z + Math.sin(x * 0.055 + phase) * 6 + Math.sin(x * 0.19 + phase * 2) * 2.5
];

const addCurtain = (world: World, curtain: Curtain) => {
  const { x0, x1 } = PLAN.aurora;
  const { random } = world;
  for (let x = x0; x <= x1; x += 0.3) {
    const [px, pz] = trail(curtain, x);
    // 縦の筋ごとに長さと明るさを変え、幕のひだに見せる
    const fold = 0.5 + 0.5 * Math.sin(x * 0.7 + Math.sin(x * 0.23) * 3);
    // 両端は短く淡くして、夜空に溶かす
    const end = Math.min(1, (x - x0) / 22, (x1 - x) / 22);
    const tall = curtain.tall * (0.55 + 0.45 * fold) * (0.35 + 0.65 * end) * random.range(0.85, 1);
    const bottom = curtain.bottom + Math.sin(x * 0.08 + curtain.phase) * 3 + (1 - end) * 7;
    for (let up = 0; up < tall; up += 0.5) {
      const level = up / tall;
      if (random.next() < level ** 1.6 * 0.9) continue;
      const hem = level < 0.05 ? MAGENTA : GREEN;
      const color = level < 0.4 ? mix(hem, TEAL, level * 1.4) : mix(TEAL, PURPLE, Math.min(1, (level - 0.4) * 2.4));
      const glow = curtain.strength * (0.55 + 0.45 * fold) * (1.25 - level * 0.75) * (0.3 + 0.7 * end);
      const lean = level * 4;
      bulb(world, px + lean, bottom + up, pz - lean, 0.2, color, glow, 0.004);
    }
  }
};

/** 光を編んだ鹿 */
const addDeer = (world: World, x: number, z: number, turn: number, scale: number) => {
  const { random } = world;
  const at = (forward: number, y: number, side: number) =>
    new Vector3(
      x + (Math.cos(turn) * forward - Math.sin(turn) * side) * scale,
      y * scale,
      z + (Math.sin(turn) * forward + Math.cos(turn) * side) * scale
    );
  const oval = (center: [number, number, number], size: [number, number, number], count: number) => {
    for (let i = 0; i < count; i++) {
      const ny = 1 - ((i + 0.5) / count) * 2;
      const flat = Math.sqrt(1 - ny * ny);
      const angle = i * 2.4;
      const point = at(
        center[0] + Math.cos(angle) * flat * size[0],
        center[1] + ny * size[1],
        center[2] + Math.sin(angle) * flat * size[2]
      );
      bulb(world, point.x, point.y, point.z, 0.08, random.chance(0.2) ? PALE_GOLD : SNOW, 1.6, 0.006);
    }
  };
  const limb = (from: Vector3, to: Vector3, color: Rgb) => row(world, from, to, 0.09, 0.09, color, 1.6, 0.004);
  oval([0, 1.45, 0], [0.85, 0.42, 0.36], 420);
  oval([1.28, 2.55, 0], [0.34, 0.2, 0.17], 120);
  for (const side of [-0.1, 0, 0.1]) limb(at(0.65, 1.65, side), at(1.15, 2.5, side * 0.6), SNOW);
  for (const [forward, side] of [
    [0.6, 0.22],
    [0.6, -0.22],
    [-0.6, 0.22],
    [-0.6, -0.22]
  ]) {
    limb(at(forward, 1.2, side), at(forward + 0.08, 0.6, side), SNOW);
    limb(at(forward + 0.08, 0.6, side), at(forward, 0.05, side), SNOW);
  }
  for (const side of [-1, 1]) {
    const antler = [at(1.12, 2.7, side * 0.08), at(0.95, 3.2, side * 0.45), at(1.1, 3.8, side * 0.62)];
    limb(antler[0], antler[1], WARM);
    limb(antler[1], antler[2], WARM);
    limb(antler[1], at(1.35, 3.5, side * 0.5), WARM);
    limb(antler[1], at(0.65, 3.6, side * 0.66), WARM);
  }
  block(world.grid, x - scale * 0.6, z - scale * 0.6, x + scale * 0.6, z + scale * 0.6);
};

/** 川の北岸の雪原と、その空にうねるオーロラ */
export const addAurora = (world: World) => {
  const { x0, x1, curtains, deer } = PLAN.aurora;
  const { random } = world;
  for (const curtain of curtains) {
    addCurtain(world, curtain);
    // 床への映り込み。幕の真下ほど濃い
    for (let i = 0; i < 4500; i++) {
      const [x, z] = trail(curtain, random.range(x0, x1));
      const spread = (random.next() + random.next() - 1) * 10;
      const color = Math.abs(spread) > 5 ? PURPLE : random.chance(0.4) ? TEAL : GREEN;
      floorBulb(world, x, z + spread, 0.09, color, 1.2, 0.03);
    }
    for (let x = x0 + 10; x <= x1 - 10; x += 6) {
      const [px, pz] = trail(curtain, x);
      wash(world, px, pz, 7, mix(GREEN, TEAL, 0.4), 0.07);
    }
  }
  for (const { x, z, scale, turn } of deer) addDeer(world, x, z, turn, scale);
  for (let i = 0; i < 2200; i++) {
    const color = random.chance(0.5) ? SNOW : ICE;
    floorBulb(world, random.range(-96, -8), random.range(-136, -104), 0.07, color, 1.2, 0.01);
  }
};
