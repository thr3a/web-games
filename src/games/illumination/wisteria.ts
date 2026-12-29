import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { BARK, METAL, PALE_PINK, SNOW } from './palette';
import { PLAN } from './plan';
import { floorBulb, mix, TAU } from './shapes';
import { bulb, type World } from './world';

const VIOLET: Rgb = [0.3, 0.04, 1];
const LILAC: Rgb = [0.62, 0.3, 1];
const ORCHID = rgb(0xff62d8);
const { x: CX, z: CZ, rx: RX, rz: RZ, openings } = PLAN.wisteria;

/** 中央が高く、縁へ向かって垂れる棚の高さ。dx・dz は幹からの距離 */
const canopy = (dx: number, dz: number) => 11 - Math.min(1, Math.hypot(dx / RX, dz / RZ)) ** 2 * 4.6;

const addTrunk = (world: World) => {
  const { solid, random } = world;
  block(world.grid, CX - 1.6, CZ - 1.6, CX + 1.6, CZ + 1.6);
  // 何本もの幹がねじれ合う古木
  for (let strand = 0; strand < 7; strand++) {
    const phase = (strand / 7) * TAU;
    const at = (y: number) => {
      const out = 0.75 + Math.max(0, y - 4) ** 1.5 * 0.14 + Math.max(0, 1.4 - y) * 0.5;
      const angle = phase + y * 0.32;
      return new Vector3(CX + Math.cos(angle) * out, y, CZ + Math.sin(angle) * out);
    };
    for (let y = 0; y < 9.4; y += 0.6) {
      solid.stick(at(y), at(y + 0.65), 0.75 - y * 0.035, BARK);
      for (let i = 0; i < 9; i++) {
        const point = at(y + random.range(0, 0.6));
        const angle = random.range(0, TAU);
        const x = point.x + Math.cos(angle) * 0.42;
        bulb(world, x, point.y, point.z + Math.sin(angle) * 0.42, 0.09, LILAC, 1.5, 0.02);
      }
    }
  }
  // 棚の上に広がる枝
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * TAU;
    let from = new Vector3(CX + Math.cos(angle) * 1.6, 9.6, CZ + Math.sin(angle) * 1.6);
    for (let t = 0.15; t <= 1; t += 0.14) {
      const bend = angle + Math.sin(t * 5 + i) * 0.12;
      const dx = Math.cos(bend) * RX * t;
      const dz = Math.sin(bend) * RZ * t;
      const to = new Vector3(CX + dx, canopy(dx, dz) + 0.25, CZ + dz);
      solid.stick(from, to, 0.5 * (1.15 - t), BARK);
      from = to;
    }
  }
};

/** 先細りに垂れる花房。付け根が濃く、先へ行くほど白い */
const addCluster = (world: World, x: number, z: number, top: number, length: number, main: Rgb) => {
  const { random } = world;
  const count = Math.round(length * 17);
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const radius = 0.34 * (1 - t) ** 0.7 + 0.03;
    const angle = i * 2.4;
    const color = mix(main, SNOW, t ** 2.5 * 0.45);
    const px = x + Math.cos(angle) * radius;
    const pz = z + Math.sin(angle) * radius;
    bulb(world, px, top - t * length + random.range(-0.04, 0.04), pz, 0.1, color, 1.15 - t * 0.2, 0.006);
  }
};

/** 一本の古木から、天井いっぱいに花房が垂れる大藤棚 */
export const addWisteria = (world: World) => {
  const { random, solid } = world;
  addTrunk(world);
  for (let gx = -RX; gx <= RX; gx += 1.45) {
    for (let gz = -RZ; gz <= RZ; gz += 1.45) {
      const dx = gx + random.range(-0.45, 0.45);
      const dz = gz + random.range(-0.45, 0.45);
      const edge = Math.hypot(dx / RX, dz / RZ);
      if (edge > 1 || Math.hypot(dx, dz) < 2.6) continue;
      // 紫から桃色へ、棚の中を大きな帯で移り変わらせる
      const band = 0.5 + 0.5 * Math.sin(Math.atan2(dz, dx) * 2 + edge * 3.4);
      const main = mix(random.chance(0.25) ? LILAC : VIOLET, ORCHID, band ** 3 * 0.9);
      const top = canopy(dx, dz);
      const wave = 0.6 + 0.4 * Math.sin(dx * 0.35) * Math.cos(dz * 0.4);
      addCluster(world, CX + dx, CZ + dz, top, Math.min(top - 2.7, random.range(1.8, 3.4) + wave * 2), main);
    }
  }
  for (let i = 0; i < 22; i++) {
    const angle = ((i + 0.5) / 22) * TAU;
    const x = CX + Math.cos(angle) * RX * 0.97;
    const z = CZ + Math.sin(angle) * RZ * 0.97;
    if (openings.some(([ox, oz]) => Math.hypot(x - ox, z - oz) < 4)) continue;
    solid.add(x, 3.3, z, 0.22, 6.6, 0.22, METAL);
    block(world.grid, x - 0.2, z - 0.2, x + 0.2, z + 0.2);
  }
  // 散った花びら
  for (let i = 0; i < 5000; i++) {
    const out = Math.sqrt(random.next()) * 1.12;
    const angle = random.range(0, TAU);
    const color = random.chance(0.3) ? PALE_PINK : random.chance(0.5) ? LILAC : VIOLET;
    floorBulb(world, CX + Math.cos(angle) * RX * out, CZ + Math.sin(angle) * RZ * out, 0.08, color, 1.1, 0.006);
  }
};
