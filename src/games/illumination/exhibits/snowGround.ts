import {
  BoxGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Object3D,
  ShaderMaterial
} from 'three';
import { type Rgb, rgb } from '../boxes';
import { block, eachCell } from '../grid';
import { FOG_COLOR, FOG_DENSITY, fogChunk } from '../materials';
import { GOLD, ICE, SNOW } from '../palette';
import { PLAN } from '../plan';
import { createRandom } from '../random';
import { mix } from '../shapes';
import { bulb, type World } from '../world';
import type { Moving } from './exhibit';

/** 歩くと動く雪原の試作に共通の土台。広さと鹿・木の位置は本編の雪原に合わせ、その中心を原点に置く */
export const HALF_X = 44;
export const HALF_Z = 16;
const CENTER = { x: -52, z: -120 };
/** 雪のブロックの一辺 */
const UNIT = 0.5;
const WIDE = (HALF_X * 2) / UNIT;
const DEEP = (HALF_Z * 2) / UNIT;
export const COUNT = WIDE * DEEP;
/** ブロックは縦に長い柱にして、上下に動いても側面が途切れないようにする */
const PILLAR = 1.6;
/** 一番深く沈んだときの、雪の表面の高さ */
export const SUNK = -1;
/** ブロックの下にある穴の底 */
const PIT = -1.2;
/** 一歩の長さ */
const STRIDE = 0.7;

/** ブロックごとの位置と、0〜1 の乱数 */
export const XS = Float32Array.from({ length: COUNT }, (_, i) => ((i % WIDE) + 0.5) * UNIT - HALF_X);
export const ZS = Float32Array.from({ length: COUNT }, (_, i) => (Math.floor(i / WIDE) + 0.5) * UNIT - HALF_Z);
const shared = createRandom(PLAN.seed + 900);
export const SEEDS = Float32Array.from({ length: COUNT }, () => shared.next());

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
/** 角度の差を -π〜π に収める */
export const turnBetween = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** 深い雪に埋もれて歩くときの、足元の高さ */
export const BURIED = -0.4;
export const HOP_TIME = 0.6;
/** 跳び始めてからの秒数を、跳び上がった高さにする */
export const hopAt = (age: number, height: number) =>
  age >= 0 && age < HOP_TIME ? Math.sin((age / HOP_TIME) * Math.PI) * height : 0;

/** その地点のブロックの番号。雪原の外なら -1 */
export const blockAt = (x: number, z: number) => {
  const gx = Math.floor((x + HALF_X) / UNIT);
  const gz = Math.floor((z + HALF_Z) / UNIT);
  if (gx < 0 || gz < 0 || gx >= WIDE || gz >= DEEP) return -1;
  return gz * WIDE + gx;
};

/** 上下左右に隣り合うブロックを順に処理する */
export const eachNeighbor = (index: number, visit: (index: number) => void) => {
  const gx = index % WIDE;
  if (gx > 0) visit(index - 1);
  if (gx < WIDE - 1) visit(index + 1);
  if (index >= WIDE) visit(index - WIDE);
  if (index < COUNT - WIDE) visit(index + WIDE);
};

/** 雪原のいちばん外側のブロックかどうか */
export const isBorder = (index: number) => {
  const gx = index % WIDE;
  return gx === 0 || gx === WIDE - 1 || index < WIDE || index >= COUNT - WIDE;
};

/** 中心からの距離が inner〜outer のブロックを順に処理する */
export const eachRing = (
  x: number,
  z: number,
  inner: number,
  outer: number,
  visit: (index: number, distance: number) => void
) => {
  if (outer <= 0) return;
  const x0 = Math.max(0, Math.floor((x - outer + HALF_X) / UNIT));
  const x1 = Math.min(WIDE - 1, Math.floor((x + outer + HALF_X) / UNIT));
  const z0 = Math.max(0, Math.floor((z - outer + HALF_Z) / UNIT));
  const z1 = Math.min(DEEP - 1, Math.floor((z + outer + HALF_Z) / UNIT));
  const near = Math.max(0, inner) ** 2;
  const far = outer ** 2;
  for (let gz = z0; gz <= z1; gz++) {
    for (let gx = x0; gx <= x1; gx++) {
      const index = gz * WIDE + gx;
      const square = (XS[index] - x) ** 2 + (ZS[index] - z) ** 2;
      if (square >= near && square <= far) visit(index, Math.sqrt(square));
    }
  }
};

/** 色相に入れる特別な値。0以上はオーロラの色を1周期で巡る */
export const GOLD_HUE = -1;
export const SNOW_HUE = -2;
const GREEN: Rgb = [0.06, 1, 0.34];
const TEAL: Rgb = [0.04, 0.72, 0.8];
const AZURE: Rgb = [0.06, 0.3, 1];
const PURPLE: Rgb = [0.5, 0.08, 1];
const MAGENTA: Rgb = [1, 0.12, 0.6];
// 端まで行ったら戻る並びにして、濁った色を挟まずに一周させる
const STOPS: readonly Rgb[] = [GREEN, TEAL, AZURE, PURPLE, MAGENTA, PURPLE, AZURE, TEAL];
const SHADES = Array.from({ length: 256 }, (_, i) => {
  const at = (i / 256) * STOPS.length;
  const from = Math.floor(at);
  return mix(STOPS[from], STOPS[(from + 1) % STOPS.length], at - from);
});
const tintOf = (hue: number): Rgb => {
  if (hue === GOLD_HUE) return GOLD;
  if (hue < 0) return SNOW;
  return SHADES[Math.floor((hue % 1) * SHADES.length)];
};

/** 光っていない雪の色 */
const SNOW_BASE: Rgb = [0.1, 0.13, 0.21];

/** 上面・側面の明るさを変え、継ぎ目を付けたブロックの材質。shadow は陰の濃さ */
const createBlockMaterial = (shadow: number) =>
  new ShaderMaterial({
    uniforms: {
      shadow: { value: shadow },
      fogTint: { value: FOG_COLOR },
      fogDensity: { value: FOG_DENSITY }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vFace;
      varying vec3 vColor;
      varying vec2 vTop;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vFace = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vColor = instanceColor;
        vTop = position.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float shadow;
      varying vec3 vWorld;
      varying vec3 vFace;
      varying vec3 vColor;
      varying vec2 vTop;
      ${fogChunk}
      void main() {
        float eye = distance(cameraPosition, vWorld);
        float shade = vFace.y > 0.5 ? 1.0 : (abs(vFace.x) > abs(vFace.z) ? 0.58 : 0.42);
        if (vFace.y > 0.5) {
          float rim = max(abs(vTop.x), abs(vTop.y));
          shade -= 0.35 * smoothstep(0.44, 0.48, rim) * (1.0 - smoothstep(8.0, 32.0, eye));
        }
        vec3 color = vColor * mix(1.0, shade, shadow);
        gl_FragColor = vec4(applyFog(color, eye), 1.0);
      }
    `
  });

/** 毎フレーム位置と色を書き換えられるブロックの集まり */
const createBlocks = (cube: BoxGeometry, material: ShaderMaterial, count: number) => {
  const mesh = new InstancedMesh(cube, material, count);
  const colors = new Float32Array(count * 3);
  const tints = new InstancedBufferAttribute(colors, 3);
  const places = mesh.instanceMatrix.array;
  mesh.instanceColor = tints;
  // 位置が動き、ほぼ常に映るので、画面外の判定は省く
  mesh.frustumCulled = false;
  return {
    mesh,
    /** cos・sin は、X軸を向いたブロックを上から見て回す角度 */
    place: (
      index: number,
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      cos = 1,
      sin = 0
    ) => {
      const at = index * 16;
      places[at] = cos * sx;
      places[at + 2] = sin * sx;
      places[at + 5] = sy;
      places[at + 8] = -sin * sz;
      places[at + 10] = cos * sz;
      places[at + 12] = x;
      places[at + 13] = y;
      places[at + 14] = z;
    },
    /** base は、光っていないときに見える雪の色の強さ */
    paint: (index: number, hue: number, heat: number, base: number) => {
      const tint = tintOf(hue);
      const level = clamp(heat, 0, 1.5);
      const white = clamp((level - 0.8) / 0.7) * 0.6;
      const rest = base * (1 - Math.min(1, level) * 0.6);
      for (let k = 0; k < 3; k++) {
        colors[index * 3 + k] = SNOW_BASE[k] * rest + (tint[k] + (SNOW[k] - tint[k]) * white) * level;
      }
    },
    flush: () => {
      tints.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
};

/** 雪のブロックの状態。毎フレーム、案ごとの動きが全部を書き直す */
export type Cells = {
  /** 雪の表面の高さ */
  lift: Float32Array;
  /** 光の強さ。0 がただの雪、1 がはっきりした色、1.5 が白 */
  heat: Float32Array;
  hue: Float32Array;
};

/** 平らで光っていない雪に戻す */
export const calm = ({ lift, heat, hue }: Cells) => {
  lift.fill(0);
  heat.fill(0);
  hue.fill(0);
};

export type Deer = {
  x: number;
  z: number;
  /** 上から見た向き（ラジアン） */
  turn: number;
  scale: number;
  /** 0 で見えず、1 で元の大きさ */
  grow: number;
  /** 雪の表面から跳び上がった高さ */
  hop: number;
  glow: number;
  hue: number;
  /** 足を運ぶ位相と、足を上げる大きさ */
  phase: number;
  stride: number;
};

export type Walker = {
  x: number;
  z: number;
  /** 最後に進んだ向き */
  dirX: number;
  dirZ: number;
  speed: number;
  /** 歩いた道のりの合計 */
  walked: number;
};

/** 足を1回ついた瞬間 */
export type Step = {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  /** 何歩目か */
  count: number;
  isHurrying: boolean;
};

/** 床から離れて動くブロックを置く。height を省くと立方体 */
export type Put = (
  index: number,
  x: number,
  y: number,
  z: number,
  size: number,
  hue: number,
  heat: number,
  height?: number
) => void;

/** 床の動き1案 */
export type Motion = {
  onStep?: (step: Step, time: number) => void;
  update: (delta: number, time: number, walker: Walker) => void;
  flyers?: { count: number; draw: (put: Put, time: number) => void };
  /** 雪と鹿のほかに出す物 */
  extra?: { mesh: Object3D; dispose: () => void };
};

type Ring = {
  x: number;
  z: number;
  born: number;
  power: number;
  hue: number;
  /** 広がる速さ（m 毎秒）と、消えるまでの秒数 */
  speed: number;
  life: number;
};

const RING_WIDTH = 1.1;

/** 雪を持ち上げながら広がる光の輪 */
export const createRings = ({ lift, heat, hue }: Cells) => {
  let rings: Ring[] = [];
  return {
    add: (ring: Ring) => {
      rings.push(ring);
    },
    paint: (time: number) => {
      rings = rings.filter(({ born, life }) => time - born < life);
      for (const ring of rings) {
        const age = time - ring.born;
        const radius = age * ring.speed;
        const power = ring.power * (1 - age / ring.life);
        eachRing(ring.x, ring.z, radius - RING_WIDTH, radius + RING_WIDTH, (i, distance) => {
          const rise = power * Math.cos((((distance - radius) / RING_WIDTH) * Math.PI) / 2) ** 2;
          // 重なった所は、強いほうの色にする
          if (rise > heat[i]) hue[i] = ring.hue;
          lift[i] = Math.min(0.95, lift[i] + rise * 0.55);
          heat[i] = Math.min(1.5, heat[i] + rise);
        });
      }
    }
  };
};

/** 鹿の体の1ブロック。前・上・横の位置と大きさ。gait は足を上げる順番 */
type DeerPart = {
  at: readonly [number, number, number];
  size: readonly [number, number, number];
  isAntler?: boolean;
  gait?: number;
};

const antler = (side: number): DeerPart[] => [
  { at: [1.02, 3, side * 0.25], size: [0.11, 0.6, 0.11], isAntler: true },
  { at: [0.98, 3.3, side * 0.4], size: [0.7, 0.11, 0.3], isAntler: true },
  { at: [0.68, 3.6, side * 0.52], size: [0.11, 0.6, 0.11], isAntler: true },
  { at: [1.28, 3.55, side * 0.52], size: [0.11, 0.5, 0.11], isAntler: true }
];

const DEER_PARTS: readonly DeerPart[] = [
  { at: [0, 1.45, 0], size: [1.6, 0.75, 0.7] },
  { at: [0.88, 2.05, 0], size: [0.36, 0.95, 0.36] },
  { at: [1.22, 2.55, 0], size: [0.72, 0.4, 0.36] },
  { at: [-0.88, 1.72, 0], size: [0.2, 0.3, 0.2] },
  { at: [0.6, 0.55, 0.22], size: [0.18, 1.1, 0.18], gait: 1 },
  { at: [0.6, 0.55, -0.22], size: [0.18, 1.1, 0.18], gait: -1 },
  { at: [-0.6, 0.55, 0.22], size: [0.18, 1.1, 0.18], gait: -1 },
  { at: [-0.6, 0.55, -0.22], size: [0.18, 1.1, 0.18], gait: 1 },
  ...antler(1),
  ...antler(-1)
];

const createHerd = (): Deer[] =>
  PLAN.aurora.deer.map(({ x, z, scale, turn }) => ({
    x: x - CENTER.x,
    z: z - CENTER.z,
    turn,
    scale,
    grow: 1,
    hop: 0,
    glow: 0.7,
    hue: SNOW_HUE,
    phase: 0,
    stride: 0
  }));

/** 歩いた位置から、進む向きと足をついた瞬間を割り出す */
const createTracker = () => {
  const walker: Walker = { x: 0, z: 0, dirX: 1, dirZ: 0, speed: 0, walked: 0 };
  let isPlaced = false;
  let sinceStep = 0;
  let count = 0;
  const track = (delta: number, x: number, z: number): Step | null => {
    if (!isPlaced) {
      isPlaced = true;
      walker.x = x;
      walker.z = z;
      return null;
    }
    const dx = x - walker.x;
    const dz = z - walker.z;
    const moved = Math.hypot(dx, dz);
    walker.x = x;
    walker.z = z;
    if (delta > 0) walker.speed += (moved / delta - walker.speed) * Math.min(1, delta * 10);
    if (moved < 0.0001) return null;
    walker.dirX = dx / moved;
    walker.dirZ = dz / moved;
    walker.walked += moved;
    sinceStep += moved;
    if (sinceStep < STRIDE) return null;
    sinceStep %= STRIDE;
    count++;
    const side = count % 2 === 0 ? 0.14 : -0.14;
    return {
      x: x - walker.dirZ * side,
      z: z + walker.dirX * side,
      dirX: walker.dirX,
      dirZ: walker.dirZ,
      count,
      isHurrying: walker.speed > 6.5
    };
  };
  return { walker, track };
};

/** 案ごとの動きを、雪・鹿・飛ぶブロックとして描く。level は主人公が立つ高さ */
export const createSnowMoving = (
  createMotion: (cells: Cells, herd: Deer[]) => Motion,
  level: number
): Moving => {
  const cells: Cells = {
    lift: new Float32Array(COUNT),
    heat: new Float32Array(COUNT),
    hue: new Float32Array(COUNT)
  };
  const { lift, heat, hue } = cells;
  const herd = createHerd();
  const { onStep, update: advance, flyers, extra } = createMotion(cells, herd);
  const { walker, track } = createTracker();
  const cube = new BoxGeometry(1, 1, 1);
  const groundMaterial = createBlockMaterial(1);
  const glowMaterial = createBlockMaterial(0.45);
  const ground = createBlocks(cube, groundMaterial, COUNT);
  const deerBlocks = createBlocks(cube, glowMaterial, herd.length * DEER_PARTS.length);
  const flyerBlocks = createBlocks(cube, glowMaterial, flyers?.count ?? 0);
  const group = new Group();
  group.add(ground.mesh, deerBlocks.mesh, flyerBlocks.mesh);
  if (extra) group.add(extra.mesh);

  const put: Put = (index, x, y, z, size, tint, strength, height = size) => {
    flyerBlocks.place(index, x, y, z, size, height, size);
    flyerBlocks.paint(index, tint, strength, 0);
  };

  /** 足元の雪が体を突き抜けたり、足が浮いたりしないよう、立つ高さにそろえる */
  const settle = () => {
    eachRing(walker.x, walker.z, 0, 1.5, (i, distance) => {
      lift[i] = level + (lift[i] - level) * smooth((distance - 0.6) / 0.9);
    });
  };

  const drawGround = () => {
    for (let i = 0; i < COUNT; i++) {
      ground.place(i, XS[i], lift[i] - PILLAR / 2, ZS[i], UNIT, PILLAR, UNIT);
      ground.paint(i, hue[i], heat[i], 0.85 + SEEDS[i] * 0.3);
    }
    ground.flush();
  };

  const drawHerd = () => {
    herd.forEach((deer, index) => {
      const under = blockAt(deer.x, deer.z);
      const floor = (under < 0 ? 0 : lift[under]) + deer.hop;
      const shine = deer.glow + (under < 0 ? 0 : heat[under] * 0.35);
      const size = deer.scale * deer.grow;
      const cos = Math.cos(deer.turn);
      const sin = Math.sin(deer.turn);
      DEER_PARTS.forEach(({ at: [ahead, up, side], size: [sx, sy, sz], isAntler, gait = 0 }, i) => {
        const slot = index * DEER_PARTS.length + i;
        const raise = Math.max(0, Math.sin(deer.phase) * gait) * deer.stride * 0.35;
        const x = deer.x + (cos * ahead - sin * side) * size;
        const z = deer.z + (sin * ahead + cos * side) * size;
        deerBlocks.place(slot, x, floor + (up + raise) * size, z, sx * size, sy * size, sz * size, cos, sin);
        deerBlocks.paint(slot, isAntler ? GOLD_HUE : deer.hue, shine, 0);
      });
    });
    deerBlocks.flush();
  };

  let time = 0;
  return {
    group,
    update: (delta, playerX, playerZ) => {
      time += delta;
      const step = track(delta, playerX, playerZ);
      if (step) onStep?.(step, time);
      advance(delta, time, walker);
      settle();
      drawGround();
      drawHerd();
      flyers?.draw(put, time);
      flyerBlocks.flush();
    },
    dispose: () => {
      extra?.dispose();
      ground.mesh.dispose();
      deerBlocks.mesh.dispose();
      flyerBlocks.mesh.dispose();
      cube.dispose();
      groundMaterial.dispose();
      glowMaterial.dispose();
    }
  };
};

const isInside = (x: number, z: number) => Math.abs(x) < HALF_X && Math.abs(z) < HALF_Z;

/** 雪原の部分だけ床を掘り下げ、動くブロックを入れる穴にする */
export const pitAt = (x: number, z: number) => (isInside(x, z) ? PIT : 0);

/** 雪原を囲むモミの木 */
const addFirs = (world: World) => {
  const { solid, random, grid } = world;
  const needles = rgb(0x24483a);
  for (const [firX, firZ, height] of PLAN.aurora.firs) {
    const x = firX - CENTER.x;
    const z = firZ - CENTER.z;
    solid.add(x, 0, z, 0.5, 3, 0.5, rgb(0x5a4636));
    for (let y = 1; y < height; y += 0.5) {
      // 段ごとに裾を広げて、モミの木らしいぎざぎざにする
      const flare = 0.75 + 0.35 * (1 - (((y - 1) / 1.5) % 1));
      const wide = Math.max(0.5, Math.round((height - y) * 0.6 * flare * 2) / 2);
      solid.add(x, y + 0.25, z, wide, 0.5, wide, needles);
      for (let i = 0; i < wide * 5; i++) {
        const along = random.range(-0.5, 0.5) * wide;
        const out = (wide / 2 + 0.04) * (random.chance(0.5) ? 1 : -1);
        const [dx, dz] = random.chance(0.5) ? [along, out] : [out, along];
        bulb(world, x + dx, y + random.range(0.05, 0.45), z + dz, 0.07, random.chance(0.3) ? GOLD : SNOW, 1.5, 0.02);
      }
    }
    bulb(world, x, height + 0.4, z, 0.22, GOLD, 2, 0.1);
    block(grid, x - 1, z - 1, x + 1, z + 1);
  }
};

/** 空にうねるオーロラの、粗い代用品 */
const addSky = (world: World) => {
  PLAN.aurora.curtains.forEach(({ z, bottom, tall, phase, strength }, index) => {
    for (let x = -60; x <= 60; x += 1.1) {
      const fade = clamp((60 - Math.abs(x)) / 20);
      const px = x + Math.sin(x * 0.13 + phase) * 4;
      const pz = z - CENTER.z + Math.sin(x * 0.055 + phase) * 6;
      const top = tall * 0.7 * (0.6 + 0.4 * Math.sin(x * 0.5 + phase));
      for (let up = 0; up < top; up += 1.2) {
        const level = up / top;
        const color = level < 0.45 ? mix(GREEN, TEAL, level * 2) : mix(TEAL, PURPLE, (level - 0.45) * 1.8);
        const glow = strength * (1.1 - level) * fade * 0.8;
        bulb(world, px, bottom + up, pz, 0.32, color, glow, 0.002, [x * 0.3 + index, 0.7, 0.55]);
      }
    }
  });
};

export type Scenery = {
  /** 主人公が立つ高さ。雪に埋もれて歩く案では 0 より低くする */
  level: number;
  /** 鹿が動き回るときは、その場をふさがない */
  isHerdFree: boolean;
  hasSky: boolean;
};

/** 動かない部分。人を照らす明かり、木、空 */
export const addSnowScenery = (world: World, { level, isHerdFree, hasSky }: Scenery) => {
  const { grid, light } = world;
  eachCell(grid, -HALF_X, -HALF_Z, HALF_X, HALF_Z, (cell) => {
    grid.height[cell] = level;
  });
  for (let x = -HALF_X; x <= HALF_X; x += 3) {
    for (let z = -HALF_Z; z <= HALF_Z; z += 3) light.add(x, 4, z, mix(ICE, SNOW, 0.6), 0.8);
  }
  addFirs(world);
  if (hasSky) addSky(world);
  if (isHerdFree) return;
  for (const { x, z, scale } of createHerd()) {
    block(grid, x - scale * 0.6, z - scale * 0.6, x + scale * 0.6, z + scale * 0.6);
  }
};
