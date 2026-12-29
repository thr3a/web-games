import type { Rgb } from './boxes';
import { block } from './grid';
import { GOLD, METAL, PARTY, WARM } from './palette';
import { PLAN } from './plan';
import { floorBulb, TAU } from './shapes';
import { bulb, type World, wash } from './world';

const [RED, GREEN, AZURE, AMBER, ROSE] = PARTY;

/** 門は、回廊から見下ろしたときに大聖堂を隠さない高さに抑える */
const GATE_SCALE = 0.75;
const CATHEDRAL_SCALE = 0.8;
/** 電球の間隔 */
const GAP = 0.19;

/** 1枚の光の壁に絵を描く筆。x は中央から横、y は床からの高さで、どちらも拡大前の寸法 */
type Brush = {
  arc: (x: number, y: number, radius: number, from: number, to: number, color: Rgb, gap?: number) => void;
  line: (x0: number, y0: number, x1: number, y1: number, color: Rgb) => void;
  /** 花びらが petals 枚の花模様 */
  flower: (x: number, y: number, radius: number, petals: number, color: Rgb) => void;
  /** 壁を支える柱 */
  post: (x: number, height: number, thickness: number) => void;
  /** 通り抜けられない範囲 */
  shut: (x0: number, x1: number) => void;
};

/** 光の壁は東西の道をまたぐので、壁の横方向を南北に取る */
const createBrush = (world: World, wallX: number, scale: number, power: number): Brush => {
  const axis = PLAN.cathedral.z;
  const dot = (x: number, y: number, color: Rgb) => {
    if (y > 0.1) bulb(world, wallX, y * scale, axis + x * scale, 0.12, color, color === WARM ? 0.62 : 0.95, power);
  };
  return {
    arc: (x, y, radius, from, to, color, gap = GAP) => {
      const count = Math.max(3, Math.round((radius * scale * Math.abs(to - from)) / gap));
      for (let i = 0; i <= count; i++) {
        const angle = from + ((to - from) * i) / count;
        dot(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, color);
      }
    },
    line: (x0, y0, x1, y1, color) => {
      const count = Math.max(1, Math.round((Math.hypot(x1 - x0, y1 - y0) * scale) / GAP));
      for (let i = 0; i <= count; i++) dot(x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count, color);
    },
    flower: (x, y, radius, petals, color) => {
      const count = Math.round(radius * petals * 9 * scale);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU;
        const out = radius * (0.35 + 0.65 * Math.abs(Math.cos((angle * petals) / 2)));
        dot(x + Math.cos(angle) * out, y + Math.sin(angle) * out, color);
      }
    },
    post: (x, height, thickness) => {
      const tall = height * scale;
      world.solid.add(wallX - 0.15, tall / 2, axis + x * scale, thickness, tall, thickness, METAL);
    },
    shut: (x0, x1) => block(world.grid, wallX - 0.5, axis + x0 * scale, wallX + 0.5, axis + x1 * scale)
  };
};

const INNER = 7.5;
const OUTER = 11.5;
const SPRING = 7;

/** くぐって進む、レース細工のようなアーチ */
const addGate = (world: World, wallX: number, index: number) => {
  const brush = createBrush(world, wallX, GATE_SCALE, 0.004);
  const accents = [RED, GREEN, AZURE, ROSE];
  const main = accents[index % accents.length];
  const sub = accents[(index + 1) % accents.length];
  for (const radius of [INNER, INNER + 0.4, OUTER - 0.4, OUTER]) {
    brush.arc(0, SPRING, radius, 0, Math.PI, WARM);
    for (const side of [-1, 1]) brush.line(side * radius, 0, side * radius, SPRING, WARM);
  }
  const middle = (INNER + OUTER) / 2;
  const medallion = (x: number, y: number, isMain: boolean) => {
    brush.arc(x, y, 1.45, 0, TAU, AMBER);
    brush.flower(x, y, 1.15, 6, isMain ? main : sub);
    brush.arc(x, y, 0.3, 0, TAU, WARM, 0.15);
  };
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI;
    medallion(Math.cos(angle) * middle, SPRING + Math.sin(angle) * middle, i % 2 === 0);
  }
  for (const side of [-1, 1]) {
    medallion(side * middle, 1.7, true);
    medallion(side * middle, 4.6, false);
    // 両脇の尖塔
    const tower = side * (OUTER + 1.6);
    for (const dx of [-1.2, 1.2]) brush.line(tower + dx, 0, tower + dx, 15, WARM);
    for (let y = 1.4; y < 15; y += 2.6) brush.flower(tower, y, 1, 4, y % 5.2 < 2.6 ? main : sub);
    brush.line(tower - 1.2, 15, tower, 20, GOLD);
    brush.line(tower + 1.2, 15, tower, 20, GOLD);
    brush.flower(tower, 20.8, 0.9, 8, WARM);
    brush.shut(Math.min(side * INNER, tower + side), Math.max(side * INNER, tower + side));
    for (const x of [side * INNER, side * OUTER, tower]) brush.post(x, 15, 0.12);
  }
  // 外側の縁を飾る波形
  for (let i = 0; i < 17; i++) {
    const angle = ((i + 0.5) / 17) * Math.PI;
    const x = Math.cos(angle) * (OUTER + 0.2);
    const y = SPRING + Math.sin(angle) * (OUTER + 0.2);
    brush.arc(x, y, 1.05, angle - Math.PI / 2, angle + Math.PI / 2, i % 2 === 0 ? main : AMBER);
  }
  brush.flower(0, SPRING + OUTER + 2.6, 1.6, 8, main);
};

/** 突き当たりにそびえる、薔薇窓の大聖堂 */
const addFacade = (world: World, wallX: number) => {
  const brush = createBrush(world, wallX, CATHEDRAL_SCALE, 0.007);
  const cy = 21;
  for (const radius of [15, 14.6, 10.4, 10, 5.2, 4.8, 1.4]) brush.arc(0, cy, radius, 0, TAU, WARM);
  brush.flower(0, cy, 4.6, 12, RED);
  brush.flower(0, cy, 3.4, 8, AMBER);
  const ring = (count: number, at: number, radius: number, petals: number, colors: readonly Rgb[]) => {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU + Math.PI / 2;
      const x = Math.cos(angle) * at;
      const y = cy + Math.sin(angle) * at;
      brush.arc(x, y, radius, 0, TAU, AMBER);
      brush.flower(x, y, radius * 0.82, petals, colors[i % colors.length]);
      brush.arc(x, y, radius * 0.4, 0, TAU, colors[(i + 1) % colors.length]);
    }
  };
  ring(12, 7.6, 1.9, 6, [AZURE, ROSE]);
  ring(20, 12.5, 1.85, 8, [GREEN, RED, AZURE, AMBER]);
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * TAU;
    const x = Math.cos(angle) * 15.2;
    brush.arc(x, cy + Math.sin(angle) * 15.2, 1.15, angle - Math.PI / 2, angle + Math.PI / 2, i % 2 ? ROSE : AMBER);
  }
  for (const side of [-1, 1]) {
    // 高さの違う尖塔を外へ向かって並べる
    [
      [18.6, 34, 2.8],
      [24.4, 26, 2.5]
    ].forEach(([at, height, half], index) => {
      const x = side * at;
      const color = [RED, AZURE][index];
      for (const dx of [-half, -half + 0.4, half - 0.4, half]) brush.line(x + dx, 0, x + dx, height, WARM);
      for (let y = 2.8; y < height - 1; y += half * 1.75) {
        brush.arc(x, y, half * 0.78, 0, TAU, AMBER);
        brush.flower(x, y, half * 0.68, 8, color);
      }
      for (const dx of [-half, half]) brush.line(x + dx, height, x, height + half * 3, GOLD);
      brush.line(x - half, height, x + half, height, WARM);
      brush.flower(x, height + half * 1.1, half * 0.45, 6, ROSE);
      brush.flower(x, height + half * 3 + 0.9, 1, 8, WARM);
      brush.shut(x - half, x + half);
      brush.post(x, height, 0.25);
    });
  }
  // 薔薇窓を支える、正面の3連アーチ
  for (const x of [-10, 0, 10]) {
    for (const radius of [3.6, 4, 4.6]) {
      brush.arc(x, 1.6, radius, 0, Math.PI, radius === 4 ? RED : WARM);
      for (const side of [-1, 1]) brush.line(x + side * radius, 0, x + side * radius, 1.6, WARM);
    }
  }
  wash(world, wallX + 6, PLAN.cathedral.z, 21, WARM, 0.15);
};

/** 門をくぐるたびに近づいてくる、光の大聖堂 */
export const addCathedral = (world: World) => {
  const { x, z, gateXs } = PLAN.cathedral;
  gateXs.forEach((gateX, index) => {
    addGate(world, gateX, index);
  });
  addFacade(world, x);
  // 門の間の床に、石畳の目地のような金の格子を敷く
  for (let along = x + 3; along < gateXs[gateXs.length - 1] + 6; along += 0.4) {
    for (const side of [-4.8, -4.5, 4.5, 4.8]) floorBulb(world, along, z + side, 0.1, GOLD, 1.3, 0.02);
    const wave = Math.sin((along - x) * 0.739) * 3.8;
    for (const side of [wave, -wave]) floorBulb(world, along, z + side, 0.1, AMBER, 1.3, 0.02);
  }
};
