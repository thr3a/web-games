import { Vector3 } from 'three';
import { type Rgb, rgb } from './boxes';
import { block } from './grid';
import { type Finish, PATTERN } from './meshes';
import { GOLD, PARTY, WARM } from './palette';
import { PLAN } from './plan';
import { createRandom, type Random } from './random';
import { dim, onSphere, TAU } from './shapes';
import { bulb, groundAt, type World } from './world';

/** まわりの景色が映り込む、つややかなガラス玉 */
const GLASS_BALL: Finish = { pattern: PATTERN.plain, gloss: 0.95, metal: 0.85 };
const BRASS: Finish = { pattern: PATTERN.brushed, gloss: 0.7, metal: 1 };
const ENAMEL: Finish = { pattern: PATTERN.plain, gloss: 0.7, metal: 0 };
const GOLD_LEAF = rgb(0xd0a050);
const FRAME = rgb(0x8a7a62);

/** 建物の2階を超える、巨大なオーナメント */
const addOrnaments = (world: World) => {
  const { mesh } = world;
  for (const { x, z, radius, colors } of PLAN.ornaments) {
    const [main, sub] = colors.map((index) => PARTY[index]);
    const y = groundAt(world, x, z) + radius;
    const foot = radius * 0.8;
    block(world.grid, x - foot, z - foot, x + foot, z + foot);
    mesh.ball([x, y, z], radius, 48, dim(main, 0.75), GLASS_BALL);
    onSphere(Math.round(radius ** 2 * 170), (nx, ny, nz) => {
      const around = Math.atan2(nz, nx);
      const zigzag = Math.abs((((around / TAU) * 12 + 12) % 1) - 0.5) * 0.3;
      const isBand = Math.abs(ny) < 0.36 && Math.abs(Math.abs(ny - zigzag + 0.075) - 0.14) < 0.05;
      const isEdge = Math.abs(Math.abs(ny) - 0.4) < 0.035;
      const color = isEdge ? WARM : isBand ? sub : main;
      const out = radius + 0.03;
      // 光が、玉のまわりをゆっくり回る
      const blink = [around, 0.8, 0.5] as const;
      bulb(world, x + nx * out, y + ny * out, z + nz * out, 0.062, color, 2.1, 0.002, blink);
    });
    // 吊り下げるための、金の口金と輪
    mesh.lathe(
      [x, y + radius - 0.12, z],
      [
        [0.85, 0],
        [0.85, 0.12],
        [0.72, 0.2],
        [0.72, 0.8],
        [0.8, 0.9],
        [0, 1]
      ],
      24,
      GOLD_LEAF,
      BRASS
    );
    const ring = Array.from({ length: 25 }, (_, i) => {
      const angle = (i / 24) * TAU;
      return new Vector3(x + Math.cos(angle) * 0.8, y + radius + 1.6 + Math.sin(angle) * 0.8, z);
    });
    mesh.tube(
      ring,
      ring.map(() => 0.09),
      8,
      GOLD_LEAF,
      BRASS
    );
    for (let i = 0; i < 70; i++) {
      const angle = (i / 70) * TAU;
      const px = x + Math.cos(angle) * 0.92;
      bulb(world, px, y + radius + 1.6 + Math.sin(angle) * 0.92, z, 0.06, GOLD, 2.2, 0.007);
    }
  }
};

/** 街灯より高いキャンディケイン */
const addCanes = (world: World) => {
  const straight = 10;
  const bend = 2.4;
  const thick = 0.5;
  const total = straight + Math.PI * bend * 0.95;
  for (const { x, z, lean } of PLAN.canes) {
    block(world.grid, x - 0.5, z - 0.5, x + 0.5, z + 0.5);
    const at = (along: number) => {
      if (along <= straight) return { x, y: along, tilt: 0 };
      const tilt = (along - straight) / bend;
      return { x: x + lean * bend * (1 - Math.cos(tilt)), y: straight + Math.sin(tilt) * bend, tilt };
    };
    const spine = Array.from({ length: 41 }, (_, i) => {
      const spot = at((total * i) / 40);
      return new Vector3(spot.x, spot.y, z);
    });
    world.mesh.tube(
      spine,
      spine.map(() => thick),
      18,
      rgb(0xd8cfc4),
      ENAMEL
    );
    for (let along = 0.05; along < total; along += 0.115) {
      const { x: px, y, tilt } = at(along);
      for (let i = 0; i < 22; i++) {
        const angle = ((i + (Math.round(along / 0.115) % 2) * 0.5) / 22) * TAU;
        const out = Math.cos(angle) * (thick + 0.03);
        // 棒に巻き付く、紅白のらせん
        const turn = (((along * 0.55 + angle / TAU) % 1) + 1) % 1;
        const color = turn < 0.5 ? PARTY[0] : WARM;
        const blink = [-along * 1.1, 1.3, 0.4] as const;
        const depth = z + Math.sin(angle) * (thick + 0.03);
        const outX = px - lean * out * Math.cos(tilt);
        bulb(world, outX, y + out * Math.sin(tilt), depth, 0.058, color, turn < 0.5 ? 2.3 : 1.5, 0.0012, blink);
      }
    }
  }
};

/** 光の粒で編んだ、大きな贈り物の箱 */
const addLightBoxes = (world: World, random: Random) => {
  PLAN.lightBoxes.forEach(({ x, z, size }, index) => {
    const color = PARTY[index % PARTY.length];
    const half = size / 2;
    const middle = groundAt(world, x, z) + 0.1 + half;
    block(world.grid, x - half, z - half, x + half, z + half);
    const dot = (dx: number, dy: number, dz: number, tint: Rgb, strength = 2.1, lamp = 0.06) =>
      bulb(world, x + dx, middle + dy, z + dz, lamp, tint, strength, 0.005);
    const bar = (from: [number, number, number], to: [number, number, number]) => {
      const spots = [from, to].map(([dx, dy, dz]) => new Vector3(x + dx, middle + dy, z + dz));
      world.mesh.tube(spots, [0.035, 0.035], 6, FRAME, BRASS);
    };
    for (const a of [-half, half]) {
      for (const b of [-half, half]) {
        bar([-half, a, b], [half, a, b]);
        bar([a, -half, b], [a, half, b]);
        bar([a, b, -half], [a, b, half]);
      }
    }
    for (let t = -half; t <= half + 0.01; t += 0.1) {
      for (const a of [-half, half]) {
        for (const b of [-half, half]) {
          dot(t, a, b, color);
          dot(a, t, b, color);
          dot(a, b, t, color);
        }
        // 十字にかけた、幅のあるリボン
        for (const w of [-0.14, 0, 0.14]) {
          dot(a, t, w, WARM, 1.7);
          dot(w, t, a, WARM, 1.7);
        }
      }
      for (const w of [-0.14, 0, 0.14]) {
        dot(t, half, w, WARM, 1.7);
        dot(w, half, t, WARM, 1.7);
      }
    }
    // 面には、向こう側が透けるくらいの粒を散らす
    const scatter = Math.round(size * size * 13);
    for (let i = 0; i < scatter; i++) {
      const u = random.range(-half, half);
      const v = random.range(-half, half);
      dot(half, u, v, color, 1.3, 0.042);
      dot(-half, u, v, color, 1.3, 0.042);
      dot(u, v, half, color, 1.3, 0.042);
      dot(u, v, -half, color, 1.3, 0.042);
      dot(u, half, v, color, 1.3, 0.042);
    }
    // 上に結んだ蝶結び
    for (const turn of [0, Math.PI / 2]) {
      for (let i = 0; i < 150; i++) {
        const angle = (i / 150) * TAU;
        const out = Math.sin(angle * 2) * size * 0.26;
        const up = Math.abs(Math.sin(angle)) * size * 0.24;
        const side = Math.cos(angle) > 0 ? 1 : -1;
        const reach = Math.abs(out) * side;
        dot(Math.cos(turn) * reach, half + up, Math.sin(turn) * reach, WARM, 2);
      }
    }
  });
};

/** 駅前の通りに転がる、巨人の持ち物のようなクリスマス飾り */
export const addGiants = (world: World) => {
  const random = createRandom(PLAN.seed + 200);
  addOrnaments(world);
  addCanes(world);
  addLightBoxes(world, random);
};
