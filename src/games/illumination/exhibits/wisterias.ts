import { BoxGeometry, Group, InstancedBufferAttribute, InstancedMesh, type Material } from 'three';
import { type Rgb, rgb } from '../boxes';
import { block } from '../grid';
import { createGlowMaterial } from '../materials';
import { PALE_PINK, SNOW } from '../palette';
import { PLAN } from '../plan';
import { createRandom } from '../random';
import { mix, TAU } from '../shapes';
import { BAMBOO, canopy, LILAC, ORCHID, TRUNK, VIOLET } from '../wisteria';
import type { World } from '../world';
import type { Exhibit, Moving } from './exhibit';

/** 大藤棚の光の動きを選ぶための、ブロックで組んだ試作。寸法は本編の藤棚に合わせ、幹を原点に置く */
const { rx: RX, rz: RZ } = PLAN.wisteria;
const UNIT = 0.5;
/** 花房を置く間隔 */
const GAP = 2;
/** 幹の光が枝へ移る高さ */
const FORK = 9.5;
const BRANCHES = 14;
const FIREFLY = rgb(0xffe98a);

type Spot = {
  x: number;
  y: number;
  z: number;
  size: number;
  /** 属する花房の中心。幹と枝では自分の位置 */
  cx: number;
  cz: number;
  /** 棚から垂れ下がった長さ。幹と枝では 0 */
  drop: number;
  /** 幹を中心にした角度 */
  angle: number;
  /** 幹から縁までの割合 */
  edge: number;
  /** 幹の根元から、枝を伝ってたどり着くまでの道のり */
  path: number;
  /** 花房ごとに決まった 0〜1 の乱数 */
  sway: number;
  /** ブロックごとに決まった 0〜1 の乱数 */
  seed: number;
  tint: Rgb;
};

/** ブロックを置く位置と大きさ。毎回新しく作らず、書き換えて使い回す */
type Place = { x: number; y: number; z: number; scale: number };

/** 花房から離れて飛ぶ光 */
type Flyers = {
  count: number;
  size: number;
  tint: Rgb;
  /** 位置を to へ書き込み、明るさを返す */
  fly: (index: number, time: number, to: Place) => number;
};

/** 光の動き1案。明るさは 0 がほぼ消灯、0.7 が花の色、1.2 が白 */
type Motion = {
  update?: (time: number) => void;
  heat: (spot: Spot, time: number) => number;
  floor: (spot: Spot, time: number) => number;
  /** 花と床の色。省略時は、場所ごとに決まった色のまま変えない */
  tint?: (spot: Spot, time: number) => Rgb;
  /** 花房のブロックを動かす。to には元の位置が入っている */
  move?: (spot: Spot, time: number, to: Place) => void;
  flyers?: Flyers;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
/** 割られる数が負でも、0 以上の余りを返す */
const wrap = (value: number, length: number) => ((value % length) + length) % length;
const bell = (distance: number, width: number) =>
  Math.abs(distance) > width * 3 ? 0 : Math.exp(-((distance / width) ** 2));
const snap = (value: number) => Math.round(value / UNIT) * UNIT;

/** 紫から桃色へ、棚の中を大きな帯で移り変わらせる */
const tintAt = (angle: number, edge: number, seed: number) => {
  const band = 0.5 + 0.5 * Math.sin(angle * 2 + edge * 3.4);
  return mix(seed < 0.25 ? LILAC : VIOLET, ORCHID, band ** 3 * 0.9);
};

const trunkRadius = (y: number) => 1.1 + Math.max(0, 1.5 - y) * 0.6 + Math.max(0, y - 7) * 0.35;

/** 枝の上の点。t は幹から縁までの割合 */
const branchAt = (branch: number, t: number) => {
  const angle = (branch / BRANCHES) * TAU + Math.sin(t * 5 + branch) * 0.13;
  const x = Math.cos(angle) * RX * t;
  const z = Math.sin(angle) * RZ * t;
  return { x, y: canopy(x, z) + 0.6, z, angle };
};

/** 花房の一段に並べるブロックの、中心からのずれ */
const CENTER: readonly (readonly [number, number])[] = [[0, 0]];
const CROSS: readonly (readonly [number, number])[] = [...CENTER, [1, 0], [-1, 0], [0, 1], [0, -1]];

const createSpots = () => {
  const random = createRandom(PLAN.seed + 161);
  const spots: Spot[] = [];
  // 幹に巻きつく光
  for (let strand = 0; strand < 5; strand++) {
    for (let y = 0.2; y < FORK; y += 0.24) {
      const angle = (strand / 5) * TAU + y * 0.55;
      const out = trunkRadius(y) + 0.45;
      const x = Math.cos(angle) * out;
      const z = Math.sin(angle) * out;
      const seed = random.next();
      spots.push({ x, y, z, size: 0.24, cx: x, cz: z, drop: 0, angle, edge: 0, path: y, sway: 0, seed, tint: LILAC });
    }
  }
  // 枝の下側に沿う光
  for (let branch = 0; branch < BRANCHES; branch++) {
    for (let t = 0.07; t < 0.97; t += 0.014) {
      const { x, y, z, angle } = branchAt(branch, t);
      const path = FORK + Math.hypot(x, z);
      const seed = random.next();
      const size = 0.24;
      spots.push({ x, y: y - 0.3, z, size, cx: x, cz: z, drop: 0, angle, edge: t, path, sway: 0, seed, tint: LILAC });
    }
  }
  // 先細りに垂れる花房。上半分は十字に5個、先は1個ずつ
  for (let gx = -RX; gx <= RX; gx += GAP) {
    for (let gz = -RZ; gz <= RZ; gz += GAP) {
      const cx = snap(gx) + random.int(0, 1) * UNIT;
      const cz = snap(gz) + random.int(0, 1) * UNIT;
      const edge = Math.hypot(cx / RX, cz / RZ);
      const out = Math.hypot(cx, cz);
      if (edge > 0.98 || out < 3) continue;
      const top = snap(canopy(cx, cz));
      const wave = 0.6 + 0.4 * Math.sin(cx * 0.35) * Math.cos(cz * 0.4);
      const length = Math.min(top - 2.7, random.range(1.6, 3.6) + wave * 2);
      const angle = Math.atan2(cz, cx);
      const sway = random.next();
      const tint = tintAt(angle, edge, random.next());
      const rows = Math.max(3, Math.round(length / UNIT));
      for (let row = 0; row < rows; row++) {
        const drop = row * UNIT;
        const tip = row / rows;
        const isWide = tip < 0.5;
        for (const [ox, oz] of isWide ? CROSS : CENTER) {
          spots.push({
            x: cx + ox * UNIT,
            y: top - drop,
            z: cz + oz * UNIT,
            size: UNIT * (isWide ? 0.9 : 0.8),
            cx,
            cz,
            drop,
            angle,
            edge,
            path: FORK + out + drop,
            sway,
            seed: random.next(),
            tint: mix(tint, SNOW, tip ** 2.5 * 0.4)
          });
        }
      }
    }
  }
  const floors: Spot[] = [];
  for (let x = -RX - 1.5; x < RX + 2; x++) {
    for (let z = -RZ - 1.5; z < RZ + 2; z++) {
      const edge = Math.hypot(x / RX, z / RZ);
      if (edge > 1.04 || Math.hypot(x, z) < 2) continue;
      const angle = Math.atan2(z, x);
      const path = FORK + Math.hypot(x, z);
      const seed = random.next();
      const tint = tintAt(angle, edge, seed);
      floors.push({ x, y: 0.01, z, size: 1, cx: x, cz: z, drop: 0, angle, edge, path, sway: 0, seed, tint });
    }
  }
  return { spots, floors };
};

/** 毎フレーム位置と色を書き換えられる、光るブロックの集まり */
const createBlocks = (cube: BoxGeometry, material: Material, count: number) => {
  const mesh = new InstancedMesh(cube, material, count);
  const colors = new Float32Array(count * 3);
  const tints = new InstancedBufferAttribute(colors, 3);
  const places = mesh.instanceMatrix.array;
  mesh.instanceColor = tints;
  // 頭上を覆う大きさでほぼ常に映り、位置も動くので、画面外の判定は省く
  mesh.frustumCulled = false;
  return {
    mesh,
    place: (index: number, x: number, y: number, z: number, size: number, height = size) => {
      const at = index * 16;
      places[at] = size;
      places[at + 5] = height;
      places[at + 10] = size;
      places[at + 12] = x;
      places[at + 13] = y;
      places[at + 14] = z;
    },
    /** 消灯から花の色、白へと、明るさに応じて塗る */
    paint: (index: number, heat: number, tint: Rgb, scale: number) => {
      const level = 0.03 + 0.97 * clamp(heat / 0.7) ** 1.6;
      const white = clamp((heat - 0.7) / 0.5) * 0.85;
      const glare = 1 + Math.max(0, heat - 0.9) * 0.8;
      for (let k = 0; k < 3; k++) {
        const color = tint[k] * level;
        colors[index * 3 + k] = (color + (SNOW[k] - color) * white) * glare * scale;
      }
    },
    flush: () => {
      tints.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
};

const createMoving = (createMotion: () => Motion): Moving => {
  const { spots, floors } = createSpots();
  const { update: advance, heat, floor, tint, move, flyers } = createMotion();
  const material = createGlowMaterial();
  const cube = new BoxGeometry(1, 1, 1);
  const flowerBlocks = createBlocks(cube, material, spots.length);
  const floorBlocks = createBlocks(cube, material, floors.length);
  const flyerBlocks = createBlocks(cube, material, flyers?.count ?? 0);
  spots.forEach(({ x, y, z, size }, i) => {
    flowerBlocks.place(i, x, y, z, size);
  });
  floors.forEach(({ x, y, z, size }, i) => {
    floorBlocks.place(i, x, y, z, size, 0.04);
  });
  const group = new Group();
  group.add(flowerBlocks.mesh, floorBlocks.mesh, flyerBlocks.mesh);

  const to: Place = { x: 0, y: 0, z: 0, scale: 1 };
  let time = 0;
  const update: Moving['update'] = (delta) => {
    time += delta;
    advance?.(time);
    spots.forEach((spot, i) => {
      flowerBlocks.paint(i, heat(spot, time), tint?.(spot, time) ?? spot.tint, 0.85 + spot.seed * 0.4);
      // 幹と枝は動かさない
      if (!move || spot.sway === 0) return;
      to.x = spot.x;
      to.y = spot.y;
      to.z = spot.z;
      to.scale = 1;
      move(spot, time, to);
      flowerBlocks.place(i, to.x, to.y, to.z, spot.size * to.scale);
    });
    floors.forEach((spot, i) => {
      floorBlocks.paint(i, floor(spot, time), tint?.(spot, time) ?? spot.tint, 0.4 + spot.seed * 0.15);
    });
    for (let i = 0; flyers && i < flyers.count; i++) {
      const brightness = flyers.fly(i, time, to);
      flyerBlocks.place(i, to.x, to.y, to.z, flyers.size);
      flyerBlocks.paint(i, brightness, flyers.tint, 1);
    }
    flowerBlocks.flush();
    floorBlocks.flush();
    flyerBlocks.flush();
  };

  return {
    group,
    update,
    dispose: () => {
      flowerBlocks.mesh.dispose();
      floorBlocks.mesh.dispose();
      flyerBlocks.mesh.dispose();
      cube.dispose();
      material.dispose();
    }
  };
};

/** 動かない部分。幹と枝、縁の支柱、人を照らす明かり */
const build = ({ solid, light, grid }: World) => {
  for (let y = UNIT / 2; y < FORK + 1; y += UNIT) {
    const radius = trunkRadius(y);
    for (let x = -3; x <= 3; x += UNIT) {
      for (let z = -3; z <= 3; z += UNIT) {
        const out = Math.hypot(x, z);
        // 中身の見えないブロックは置かない
        if (out <= radius && out > radius - 0.9) solid.add(x, y, z, UNIT, UNIT, UNIT, TRUNK);
      }
    }
  }
  block(grid, -2, -2, 2, 2);
  for (let branch = 0; branch < BRANCHES; branch++) {
    for (let t = 0.04; t < 0.98; t += 0.016) {
      const { x, y, z } = branchAt(branch, t);
      const thick = 0.6 - t * 0.35;
      solid.add(x, y, z, thick, thick, thick, TRUNK);
    }
  }
  for (let i = 0; i < 150; i++) {
    const angle = (i / 150) * TAU;
    const x = Math.cos(angle) * RX;
    const z = Math.sin(angle) * RZ;
    solid.add(x, 6.7, z, 1.2, 0.25, 1.2, BAMBOO);
  }
  for (let i = 0; i < 22; i++) {
    const angle = ((i + 0.5) / 22) * TAU;
    const x = Math.cos(angle) * RX;
    const z = Math.sin(angle) * RZ;
    // 東西は人の出入り口なので、支柱を立てない
    if (Math.abs(z) < 4) continue;
    solid.add(x, 3.3, z, 0.4, 6.6, 0.4, BAMBOO);
    block(grid, x - 0.2, z - 0.2, x + 0.2, z + 0.2);
  }
  for (let x = -RX; x <= RX; x += 3) {
    for (let z = -RZ; z <= RZ; z += 3) {
      if (Math.hypot(x / RX, z / RZ) < 1) light.add(x, 5, z, LILAC, 1.3);
    }
  }
};

/** 突風が棚を渡り、花房が順にたなびいて光る */
const wind = (): Motion => {
  // 大きな風に細かい風を重ね、吹く間隔を不ぞろいにする
  const gust = (x: number, z: number, time: number) => {
    const front = x + Math.sin(z * 0.13) * 5 - time * 9;
    const main = (0.5 + 0.5 * Math.sin((front / 40) * TAU)) ** 3;
    return main * (0.75 + 0.25 * Math.sin((front / 97) * TAU));
  };
  return {
    heat: ({ cx, cz, drop, seed }, time) => {
      const power = gust(cx - drop * 0.8, cz, time);
      const spark = power > 0.6 && seed > 0.7 ? (power - 0.6) * 1.6 : 0;
      return 0.24 + power * 0.62 + spark;
    },
    floor: ({ x, z }, time) => 0.18 + gust(x, z, time) * 0.5,
    move: ({ cx, cz, drop, sway }, time, to) => {
      // 先端ほど遅れてなびく
      const lean = gust(cx - drop * 0.8, cz, time) * 0.75 + Math.sin(time * 2.4 + sway * TAU - drop * 0.6) * 0.06;
      to.x += Math.sin(lean) * drop;
      to.y += (1 - Math.cos(lean)) * drop;
      to.z += Math.sin(time * 3.1 + sway * TAU - drop * 0.7) * 0.05 * drop;
    }
  };
};

/** 古木の根元から二拍の光が脈打ち、枝を走って花の先へ届く */
const heartbeat = (): Motion => {
  const speed = 11;
  const spacing = 40;
  const beat = (path: number, time: number) => {
    const behind = wrap(time * speed - path, spacing);
    const second = wrap(behind - 6, spacing);
    return 1.05 * Math.exp(-behind / 2.6) + 0.7 * Math.exp(-second / 3.4);
  };
  return {
    // 花房に入ったら、流れ落ちるのを目で追える速さに落とす
    heat: ({ path, drop, seed }, time) => 0.14 + seed * 0.12 + beat(path + drop * 1.4, time),
    floor: ({ path }, time) => 0.12 + beat(path + 9, time) * 0.5
  };
};

/** 花びらが幹のまわりを大きく回りながら降り、床に積もって消える */
const petals = (): Motion => {
  const random = createRandom(31);
  const rest = 2.5;
  const drifts = Array.from({ length: 2200 }, () => {
    const out = Math.sqrt(random.range(0.02, 0.96));
    const height = 11 - out ** 2 * 4.6 - random.range(0.5, 3);
    const speed = random.range(0.8, 1.5);
    const life = height / speed;
    return { out, height, speed, life, angle: random.range(0, TAU), offset: random.range(0, life + rest) };
  });
  const gust = (time: number) => 0.5 - 0.5 * Math.cos(time * 0.6);
  /** 風に運ばれて回った角度。強く吹く間だけ速く進む */
  const turned = (time: number) => time * 0.13 - Math.sin(time * 0.6) * 0.2;
  return {
    heat: ({ drop, sway, seed }, time) =>
      0.36 + gust(time) * 0.14 + 0.16 * Math.sin(time * 1.3 + sway * TAU - drop * 1.2) + seed * 0.1,
    floor: ({ seed }, time) => 0.2 + gust(time) * 0.12 + seed * 0.08,
    move: ({ angle, drop, sway }, time, to) => {
      const lean = (gust(time) * 0.24 + Math.sin(time * 2 + sway * TAU - drop * 0.6) * 0.05) * drop;
      to.x -= Math.sin(angle) * lean;
      to.z += Math.cos(angle) * lean;
    },
    flyers: {
      count: drifts.length,
      size: 0.15,
      tint: PALE_PINK,
      fly: (index, time, to) => {
        const { out, height, speed, life, angle, offset } = drifts[index];
        const age = wrap(time + offset, life + rest);
        const landed = Math.max(0, age - life);
        // 床に着いたら、その場に留める
        const moment = time - landed;
        const flutter = Math.sin(moment * 2.2 + offset * 5) * 0.4;
        const turn = angle + turned(moment);
        to.x = Math.cos(turn) * RX * out + flutter;
        to.y = Math.max(0.1, height - age * speed);
        to.z = Math.sin(turn) * RZ * out + Math.cos(moment * 1.7 + offset * 3) * 0.4;
        return 0.95 * (1 - landed / rest);
      }
    }
  };
};

/** つぼみから満開へ、花房の伸び縮みが幹のまわりをらせんに巡る */
const bloom = (): Motion => {
  const phase = ({ angle, edge }: Spot, time: number) => time * 0.62 - angle - edge * 2.6;
  // つぼみでいる時間より、咲いている時間を長くする
  const openness = (spot: Spot, time: number) => smooth(0.66 + 0.8 * Math.sin(phase(spot, time)));
  return {
    heat: (spot, time) => {
      // 開いていく瞬間だけ、白くはじける
      const burst = Math.max(0, Math.cos(phase(spot, time) + 0.3)) ** 4;
      return 0.16 + openness(spot, time) * 0.42 + burst * (0.2 + spot.seed * 0.45);
    },
    floor: (spot, time) => 0.12 + openness(spot, time) * 0.36,
    move: (spot, time, to) => {
      // 花房ごと付け根へ縮めるので、ブロックどうしは重ならない
      const grow = 0.18 + 0.82 * openness(spot, time);
      to.x = spot.cx + (spot.x - spot.cx) * grow;
      to.y = spot.y + spot.drop * (1 - grow);
      to.z = spot.cz + (spot.z - spot.cz) * grow;
      to.scale = grow;
    }
  };
};

/** 3つの蛍の群れが花房の間を縫って飛び、近づいた藤だけが目を覚ます */
const fireflies = (): Motion => {
  const random = createRandom(47);
  const swarms = 3;
  /** 群れの先頭から最後尾までの時間差 */
  const trail = 4;
  const marks = 5;
  const place = (swarm: number, time: number, to: Place) => {
    const angle = (swarm / swarms) * TAU + time * 0.3;
    const out = 0.58 + 0.32 * Math.sin(time * 0.41 + swarm * 2.1);
    to.x = Math.cos(angle) * RX * out;
    to.y = 4.3 + 1.7 * Math.sin(time * 0.7 + swarm * 1.7);
    to.z = Math.sin(angle) * RZ * out;
  };
  const flies = Array.from({ length: 540 }, (_, i) => ({
    swarm: i % swarms,
    // 先頭ほど密に集める
    lag: random.next() ** 1.6 * trail,
    spread: random.range(0.3, 2),
    phase: random.range(0, TAU),
    pace: random.range(1.2, 2.6)
  }));
  const lamps = Array.from({ length: swarms * marks }, (): Place => ({ x: 0, y: 0, z: 0, scale: 1 }));
  /** 群れの近さ。通り過ぎた所は、少しずつ眠りに戻る */
  const near = (x: number, z: number) => {
    let warmth = 0;
    lamps.forEach((lamp, i) => {
      const fade = 1 - (i % marks) / marks;
      warmth = Math.max(warmth, bell(Math.hypot(x - lamp.x, z - lamp.z), 3.6) * fade);
    });
    return warmth;
  };
  return {
    update: (time) => {
      lamps.forEach((lamp, i) => {
        place(Math.floor(i / marks), time - ((i % marks) / (marks - 1)) * trail, lamp);
      });
    },
    heat: ({ x, z, seed }, time) => {
      const twinkle = 0.05 * Math.sin(time * 1.1 + seed * TAU);
      return 0.2 + twinkle + near(x, z) * (0.7 + seed * 0.3);
    },
    floor: ({ x, z }) => 0.13 + near(x, z) * 0.55,
    flyers: {
      count: flies.length,
      size: 0.17,
      tint: FIREFLY,
      fly: (index, time, to) => {
        const { swarm, lag, spread, phase, pace } = flies[index];
        place(swarm, time - lag, to);
        to.x += Math.sin(time * pace + phase) * spread;
        to.y += Math.sin(time * pace * 0.8 + phase * 2) * spread * 0.6;
        to.z += Math.cos(time * pace * 0.9 + phase * 3) * spread;
        return 0.62 + 0.3 * Math.sin(time * 3 + phase);
      }
    }
  };
};

/** 藤棚全体が灯ったまま、色だけが幹から枝、花の先へとゆっくり流れる */
const colorFlow = (): Motion => {
  const speed = 3.6;
  /** 色が一巡する道のり。幹から花の先までに、いつも2〜3色が見える長さ */
  const spacing = 54;
  // 最後の色から最初の色へも、切れ目なくつなぐ
  const stops: readonly Rgb[] = [mix(VIOLET, LILAC, 0.4), LILAC, ORCHID, PALE_PINK, mix(LILAC, SNOW, 0.45)];
  // 毎フレーム色を混ぜずに済むよう、先に細かく刻んでおく
  const shades = Array.from({ length: 512 }, (_, i) => {
    const at = (i / 512) * stops.length;
    const from = Math.floor(at);
    return mix(stops[from], stops[(from + 1) % stops.length], smooth(at - from));
  });
  return {
    // 暗い所を作らず、明るさは息をする程度にしか変えない
    heat: ({ path, seed }, time) => 0.64 + 0.04 * Math.sin(time * 0.7 - path * 0.12) + seed * 0.04,
    floor: () => 0.58,
    tint: ({ path, drop, y }, time) => {
      // 花房の中では道のりを長く数え、付け根と先の色の違いを見せる。床は花の先の続きの色にする
      const along = path + drop * 2 + (y < 0.1 ? 11 : 0);
      const phase = wrap(along - time * speed, spacing) / spacing;
      return shades[Math.min(shades.length - 1, Math.floor(phase * shades.length))];
    }
  };
};

/** 古木の鼓動を穏やかにしたもの。灯ったままの藤棚を、やわらかな明るさの波が根元から花の先へ渡る */
const calmHeartbeat = (): Motion => {
  const speed = 5.5;
  /** 次の波までの道のり。speed で割ると、ひと呼吸の秒数になる */
  const spacing = 44;
  // 立ち上がりも引き際もなだらかにして、点滅に見せない
  const swell = (path: number, time: number) =>
    (0.5 + 0.5 * Math.cos(((path - time * speed) / spacing) * TAU)) ** 2;
  return {
    // 波の来ていない所も、花の色が分かる明るさを保つ
    heat: ({ path, drop, seed }, time) => 0.5 + seed * 0.05 + swell(path + drop * 1.4, time) * 0.38,
    floor: ({ path }, time) => 0.5 + swell(path + 9, time) * 0.18
  };
};

const propose = (id: string, name: string, summary: string, createMotion: () => Motion): Exhibit => ({
  id: `wisteria-${id}`,
  name,
  summary,
  floor: 'tunnel',
  start: { x: -RX + 4, z: 0, yaw: 0 },
  overview: { y: 5, distance: 56, eye: 9 },
  build,
  createMoving: () => createMoving(createMotion)
});

export const WISTERIAS: readonly Exhibit[] = [
  propose('wind', '風の波', '突風が棚を渡り、花房が大きくたなびきながら順に光る', wind),
  propose('heartbeat', '古木の鼓動', '根元からドクンと光が脈打ち、枝を走って花の先まで流れ落ちる', heartbeat),
  propose('petals', '花吹雪', '光る花びらが幹のまわりを回りながら舞い降り、床に積もって消える', petals),
  propose('bloom', '満開の輪', 'つぼみが伸びて咲き、また閉じる。満開の波が幹のまわりを巡る', bloom),
  propose('fireflies', '蛍の群れ', '金色の群れが花房の間を縫って飛び、近づいた藤だけが目を覚ます', fireflies),
  propose('flow', '色の流れ', '全体が灯ったまま、紫から桃色へ移る色が幹から花の先へゆっくり流れる', colorFlow),
  propose('calm', '穏やかな鼓動', '全体が灯ったまま、やわらかな光の波が根元から枝、花の先へと静かに渡る', calmHeartbeat)
];
