import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { BLUE, ICE, SNOW } from './palette';
import { PLAN } from './plan';
import { createRandom } from './random';
import { mix } from './shapes';
import { ACT } from './show';
import { bulb, type World } from './world';

const VIOLET: Rgb = [0.3, 0.04, 1];
const STEEL = rgb(0x59626c);
const STEEL_FINISH: Finish = { pattern: PATTERN.brushed, gloss: 0.5, metal: 0.9 };
/** 電球の後ろに張る、ほのかに光る紺色の幕 */
const VEIL: Finish = { pattern: PATTERN.lantern, gloss: 0, metal: 0 };
const VEIL_COLOR: Rgb = [0.003, 0.022, 0.13];

const GAP = 0.18;

/** 青い電球で内側を埋め尽くしたトンネル。光の帯がらせんに回り、藤棚のある東へ進む */
export const addTunnel = (world: World) => {
  const { x0, x1, z, radius, wall } = PLAN.tunnel;
  const { mesh, grid } = world;
  const random = createRandom(PLAN.seed + 150);
  const arc = Math.PI * radius;
  const total = wall * 2 + arc;
  /** 断面に沿って along だけ進んだ所の高さと z。inset は内側へずらす距離 */
  const place = (along: number, inset: number): [number, number] => {
    if (along < wall) return [along, z - radius + inset];
    if (along > wall + arc) return [total - along, z + radius - inset];
    const angle = Math.PI - (along - wall) / radius;
    return [wall + Math.sin(angle) * (radius - inset), z + Math.cos(angle) * (radius - inset)];
  };
  /** 出口へ近づくほど、藤棚の紫を混ぜる */
  const tint = (x: number, color: Rgb) => mix(color, VIOLET, Math.max(0, (x - x1 + 16) / 16) * 0.75);
  /** 位相と速さは渦の側で決めるので、暗くなる深さだけを渡す */
  const swirl = (depth: number) => [0, 0, depth] as const;

  for (let x = x0; x <= x1; x += GAP) {
    for (let along = 0.12; along < total; along += GAP) {
      if (random.chance(0.05)) continue;
      const px = x + random.range(-0.08, 0.08);
      const [y, pz] = place(along + random.range(-0.08, 0.08), 0);
      const pick = random.next();
      const color = pick < 0.04 ? SNOW : pick < 0.24 ? ICE : BLUE;
      // 帯の外でも明るい電球を混ぜ、暗い所にも光を残す
      const depth = random.chance(0.12) ? 0.45 : 0.86;
      bulb(world, px, y, pz, random.range(0.056, 0.076), tint(px, color), 2.2, 0.0056, swirl(depth), ACT.swirl);
    }
  }

  // 外の建物が透けないよう、内側を向いた幕を張る。外からは幕が消え、電球だけが見える
  const panels = 26;
  // 長いと、出口の青から紫への変わり目が段になって見える
  const length = 1;
  for (let x = x0; x < x1; x += length) {
    const end = Math.min(x1, x + length);
    for (let i = 0; i < panels; i++) {
      const [ya, za] = place((total * i) / panels, -0.07);
      const [yb, zb] = place((total * (i + 1)) / panels, -0.07);
      mesh.quad(
        [new Vector3(x, ya, za), new Vector3(end, ya, za), new Vector3(end, yb, zb), new Vector3(x, yb, zb)],
        tint((x + end) / 2, VEIL_COLOR),
        VEIL
      );
    }
  }

  const hoop = (x: number, inset: number, gap: number, color: Rgb, strength: number, depth: number) => {
    const points = Array.from({ length: 41 }, (_, i) => {
      const [y, pz] = place((total * i) / 40, inset);
      return new Vector3(x, y, pz);
    });
    mesh.tube(
      points,
      points.map(() => 0.045),
      6,
      STEEL,
      STEEL_FINISH
    );
    for (let along = 0.05; along < total; along += gap) {
      const [y, pz] = place(along, inset + 0.05);
      bulb(world, x, y, pz, 0.068, tint(x, color), strength, 0.005, swirl(depth), ACT.swirl);
    }
  };
  for (let x = x0; x <= x1; x += 5) {
    hoop(x, 0.1, 0.11, ICE, 2.6, 0.7);
    for (const side of [-1, 1]) {
      const pz = z + side * (radius + 0.12);
      block(grid, x, pz - 0.5, x + 1, pz + 0.5);
    }
  }
  // 出入り口は、内へ入るほど小さくなる輪を重ねて額縁にする
  for (const [edge, out] of [
    [x0, -1],
    [x1, 1]
  ]) {
    for (let i = 0; i < 4; i++) hoop(edge + out * i * 0.45, -0.18 * i, 0.1, i % 2 === 0 ? SNOW : ICE, 2.4, 0.2);
  }
};
