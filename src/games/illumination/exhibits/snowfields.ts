import type { Material } from 'three';
import { PLAN } from '../plan';
import { createRandom } from '../random';
import { TAU } from '../shapes';
import type { Exhibit } from './exhibit';
import {
  addSnowScenery,
  BURIED,
  blockAt,
  COUNT,
  type Cells,
  calm,
  clamp,
  createRings,
  createSnowMoving,
  type Deer,
  eachNeighbor,
  eachRing,
  GOLD_HUE,
  HALF_X,
  HALF_Z,
  HOP_TIME,
  hopAt,
  isBorder,
  type Motion,
  pitAt,
  type Scenery,
  SEEDS,
  SNOW_HUE,
  SUNK,
  smooth,
  turnBetween,
  type Walker,
  XS,
  ZS
} from './snowGround';

/** 歩くと動く雪原の床を選ぶための、ブロックで組んだ試作。カメラは主人公の後ろにあるので、どの案も前や横で何かが起きるようにする */

/** 沈んだ雪のブロックが、行く先へ次々とせり上がって道になる */
const rise = ({ lift, heat, hue }: Cells, herd: Deer[]): Motion => {
  /** 0 で底に沈み、1 で床の高さ */
  const height = new Float32Array(COUNT);
  const speed = new Float32Array(COUNT);
  return {
    update: (delta, time, walker) => {
      // 走るほど遠くまで先回りして、足場が間に合うようにする
      const reach = 6.5 + walker.speed * 0.5;
      const centerX = walker.x + walker.dirX * reach * 0.35;
      const centerZ = walker.z + walker.dirZ * reach * 0.35;
      for (let i = 0; i < COUNT; i++) {
        const distance = Math.hypot(XS[i] - centerX, ZS[i] - centerZ) + SEEDS[i] * 2.2;
        const isNear = distance < reach;
        // せり上がるときは弾ませ、沈むときはゆっくり落とす
        const force = isNear ? (1 - height[i]) * 90 - speed[i] * 9 : -height[i] * 6 - speed[i] * 4.5;
        speed[i] += force * delta;
        height[i] += speed[i] * delta;
        lift[i] = SUNK * (1 - height[i]);
        // 底に沈んだ雪にも、星のような光を少しだけ残す
        const star = SEEDS[i] > 0.97 ? 0.3 + 0.2 * Math.sin(time * 2 + SEEDS[i] * 900) : 0;
        heat[i] = Math.abs(speed[i]) * 0.24 + clamp(height[i]) * 0.14 + star;
        hue[i] = 2 + (XS[i] + ZS[i]) / 60 + time * 0.02;
      }
      for (const deer of herd) {
        const under = blockAt(deer.x, deer.z);
        deer.grow = under < 0 ? 1 : clamp(height[under], 0, 1.2);
      }
    }
  };
};

/** 足をつくたびに光の波紋が広がり、届いた鹿が跳ねて金色の波紋を返す */
const ripples = (cells: Cells, herd: Deer[]): Motion => {
  const speed = 11;
  const rings = createRings(cells);
  const jumps = herd.map(() => Number.NEGATIVE_INFINITY);
  /** 鹿に届く前の波。届く時刻を先に決めておく */
  let arrivals: { deer: number; at: number }[] = [];
  return {
    onStep: ({ x, z, count, isHurrying }, time) => {
      // 毎歩だと前方の波がつながって見えるので、間を空ける
      if (count % 4 !== 1) return;
      const life = 2.6;
      rings.add({ x, z, born: time, power: isHurrying ? 1.4 : 1, hue: (count * 0.013) % 1, speed, life });
      herd.forEach((deer, index) => {
        const wait = Math.hypot(deer.x - x, deer.z - z) / speed;
        if (wait < life * 0.75) arrivals.push({ deer: index, at: time + wait });
      });
    },
    update: (_, time) => {
      for (const { deer, at } of arrivals) {
        // 跳ねたばかりの鹿は、次の波を見送る
        if (at > time || time - jumps[deer] < 2) continue;
        jumps[deer] = time;
        const { x, z } = herd[deer];
        rings.add({ x, z, born: time + HOP_TIME, power: 1.1, hue: GOLD_HUE, speed: 8, life: 1.7 });
      }
      arrivals = arrivals.filter(({ at }) => at > time);
      herd.forEach((deer, index) => {
        deer.hop = hopAt(time - jumps[index], 1.3);
      });
      calm(cells);
      rings.paint(time);
    }
  };
};

/** 深い雪に光の足あとが残り、ぐるりと囲むと内側が一気に咲き上がる */
const enclose = ({ lift, heat, hue }: Cells): Motion => {
  /** 足あとが残る秒数と、雪で埋まるまでの秒数 */
  const keep = 26;
  const refill = 5;
  const bloomTime = 9;
  /** これより小さい囲みは、足あとの重なりの隙間とみなす */
  const smallest = 24;
  const sparkCount = 320;
  const random = createRandom(PLAN.seed + 910);
  const pressedAt = new Float32Array(COUNT).fill(-1000);
  const walkedAt = new Float32Array(COUNT);
  const bloomAt = new Float32Array(COUNT).fill(-1000);
  const bloomHue = new Float32Array(COUNT);
  const outside = new Uint8Array(COUNT);
  const sparks = Array.from({ length: sparkCount }, () => ({ x: 0, z: 0, born: -1000, up: 0, hue: 0 }));

  /** 雪原の縁から足あとを越えずにたどり着けない、囲まれたブロックを集める */
  const findEnclosed = (time: number) => {
    const isTrail = (i: number) => time - pressedAt[i] < keep;
    const queue: number[] = [];
    outside.fill(0);
    const reach = (i: number) => {
      if (outside[i] || isTrail(i)) return;
      outside[i] = 1;
      queue.push(i);
    };
    for (let i = 0; i < COUNT; i++) if (isBorder(i)) reach(i);
    while (true) {
      const next = queue.pop();
      if (next === undefined) break;
      eachNeighbor(next, reach);
    }
    const inside: number[] = [];
    for (let i = 0; i < COUNT; i++) {
      if (!outside[i] && !isTrail(i) && time - bloomAt[i] > bloomTime) inside.push(i);
    }
    return inside;
  };

  return {
    onStep: ({ x, z }, time) => {
      const inside = findEnclosed(time);
      if (inside.length < smallest) return;
      const shift = random.next();
      for (const i of inside) {
        const distance = Math.hypot(XS[i] - x, ZS[i] - z);
        bloomAt[i] = time + distance / 10;
        bloomHue[i] = shift + distance / 24;
      }
      for (const spark of sparks) {
        const from = random.pick(inside);
        Object.assign(spark, { x: XS[from], z: ZS[from], born: bloomAt[from], up: random.range(6, 13) });
        spark.hue = random.chance(0.25) ? GOLD_HUE : bloomHue[from];
      }
      // 同じ囲みが何度も咲かないよう、使った足あとは早めに消す
      for (let i = 0; i < COUNT; i++) pressedAt[i] = Math.min(pressedAt[i], time - keep + bloomTime * 0.7);
    },
    update: (_, time, walker) => {
      eachRing(walker.x, walker.z, 0, 0.8, (i) => {
        // 足あとの上に戻っても、色の並びは最初に通ったときのまま残す
        if (time - pressedAt[i] > keep) walkedAt[i] = walker.walked;
        pressedAt[i] = time;
      });
      for (let i = 0; i < COUNT; i++) {
        const age = time - pressedAt[i];
        const depth = 1 - smooth((age - keep) / refill);
        const grown = time - bloomAt[i];
        const isBlooming = grown > 0 && grown < bloomTime;
        const open = isBlooming ? smooth(grown / 0.35) * smooth((bloomTime - grown) / 1.5) : 0;
        if (open * (1 - depth) > 0) {
          const wave = 0.5 + 0.5 * Math.sin(time * 2.6 - bloomHue[i] * 40);
          const flash = Math.exp(-grown * 3);
          lift[i] = (0.2 + wave * 0.4 + flash * 0.5) * open * (1 - depth);
          heat[i] = (0.5 + wave * 0.35 + flash * 0.8) * open;
          hue[i] = bloomHue[i] + time * 0.03;
          continue;
        }
        // 足あとに沿って、光の粒が主人公を追いかけて走る
        const run = Math.max(0, Math.cos(((walkedAt[i] - time * 9) / 11) * TAU)) ** 4;
        lift[i] = BURIED * depth;
        heat[i] = depth * (0.5 + run * 0.7);
        hue[i] = walkedAt[i] / 60;
      }
    },
    flyers: {
      count: sparkCount,
      draw: (put, time) => {
        sparks.forEach(({ x, z, born, up, hue: tint }, i) => {
          const age = time - born;
          const y = up * age - 5 * age * age;
          const isFlying = age > 0 && y > 0;
          put(i, x, y, z, isFlying ? 0.22 : 0, tint, 1.2);
        });
      }
    }
  };
};

type Rabbit = {
  x: number;
  z: number;
  turn: number;
  /** 雪から跳び出した時刻 */
  leapAt: number;
  hasLanded: boolean;
  /** 0 で雪の下、1 で顔を出す */
  peek: number;
  hue: number;
};

/** 雪の下を走る光るうさぎ。歩くと逃げ、走って追いつくと跳び出し、止まると顔を出しに来る */
const rabbits = (cells: Cells): Motion => {
  const { lift, heat, hue } = cells;
  const leapTime = 1;
  const rings = createRings(cells);
  const wake = new Float32Array(COUNT);
  const wakeHue = new Float32Array(COUNT);
  const colony: Rabbit[] = Array.from({ length: 6 }, (_, i) => ({
    x: -32 + i * 3,
    z: 4 + Math.sin(i * 2.4) * 6,
    turn: 0,
    leapAt: -1000,
    hasLanded: true,
    peek: 0,
    hue: i / 6
  }));
  /** 体の1ブロック。前・上・横の位置、幅、高さ */
  const body: readonly (readonly [number, number, number, number, number])[] = [
    [0, 0.3, 0, 0.55, 0.5],
    [-0.32, 0.4, 0, 0.2, 0.2],
    [0.34, 0.68, 0, 0.4, 0.38],
    [0.28, 1.08, 0.12, 0.12, 0.48],
    [0.28, 1.08, -0.12, 0.12, 0.48]
  ];

  /** 行きたい向きと速さ */
  const steer = (rabbit: Rabbit, index: number, walker: Walker) => {
    const awayX = rabbit.x - walker.x;
    const awayZ = rabbit.z - walker.z;
    const distance = Math.max(0.01, Math.hypot(awayX, awayZ));
    if (walker.speed < 0.4) {
      // 止まっている主人公を、囲むように集まる
      const angle = Math.atan2(walker.dirZ, walker.dirX) + (index - 2.5) * 0.5;
      const goalX = walker.x + Math.cos(angle) * 3.2 - rabbit.x;
      const goalZ = walker.z + Math.sin(angle) * 3.2 - rabbit.z;
      return { x: goalX, z: goalZ, speed: Math.min(4, Math.hypot(goalX, goalZ) * 2) };
    }
    if (distance < 6.5) {
      // 主人公の前を逃げ続けるよう、進む向きも混ぜる
      const x = awayX / distance + walker.dirX * 0.6;
      const z = awayZ / distance + walker.dirZ * 0.6;
      return { x, z, speed: 5.6 };
    }
    const side = (index - 2.5) * 1.6;
    const x = walker.x + walker.dirX * 8 - walker.dirZ * side - rabbit.x;
    const z = walker.z + walker.dirZ * 8 + walker.dirX * side - rabbit.z;
    return { x, z, speed: Math.min(8, Math.hypot(x, z) * 1.5) };
  };

  const run = (rabbit: Rabbit, delta: number, speed: number) => {
    rabbit.x = clamp(rabbit.x + Math.cos(rabbit.turn) * speed * delta, 2 - HALF_X, HALF_X - 2);
    rabbit.z = clamp(rabbit.z + Math.sin(rabbit.turn) * speed * delta, 2 - HALF_Z, HALF_Z - 2);
  };

  return {
    update: (delta, time, walker) => {
      calm(cells);
      const fade = Math.exp(-delta * 0.9);
      for (let i = 0; i < COUNT; i++) {
        wake[i] *= fade;
        heat[i] = wake[i];
        hue[i] = wakeHue[i];
      }
      colony.forEach((rabbit, index) => {
        if (time - rabbit.leapAt < leapTime) {
          run(rabbit, delta, 8);
          return;
        }
        if (!rabbit.hasLanded) {
          rabbit.hasLanded = true;
          rings.add({ x: rabbit.x, z: rabbit.z, born: time, power: 0.9, hue: rabbit.hue, speed: 7, life: 1.4 });
        }
        const isIdle = walker.speed < 0.4;
        const distance = Math.hypot(rabbit.x - walker.x, rabbit.z - walker.z);
        if (!isIdle && distance < 2.2) {
          rabbit.leapAt = time;
          rabbit.hasLanded = false;
          rabbit.peek = 0;
          // 目の前で弧を描いて跳ぶよう、進む向きの少し横へ逃がす
          rabbit.turn = Math.atan2(walker.dirZ, walker.dirX) + (index % 2 === 0 ? 0.5 : -0.5);
          rings.add({ x: rabbit.x, z: rabbit.z, born: time, power: 1.3, hue: GOLD_HUE, speed: 10, life: 2 });
          return;
        }
        const goal = steer(rabbit, index, walker);
        rabbit.turn += turnBetween(rabbit.turn, Math.atan2(goal.z, goal.x)) * Math.min(1, delta * 7);
        run(rabbit, delta, goal.speed);
        const wantsPeek = isIdle && goal.speed < 0.8;
        rabbit.peek += ((wantsPeek ? 1 : 0) - rabbit.peek) * Math.min(1, delta * 6);
        // 雪を盛り上げながら進み、通った跡を光らせる
        eachRing(rabbit.x, rabbit.z, 0, 1.5, (i, away) => {
          const bump = Math.cos(((away / 1.5) * Math.PI) / 2) ** 2;
          lift[i] = Math.max(lift[i], bump * 0.7 * (1 - rabbit.peek * 0.7));
          if (bump < wake[i]) return;
          heat[i] = bump;
          hue[i] = rabbit.hue;
          wake[i] = bump * 0.8;
          wakeHue[i] = rabbit.hue;
        });
      });
      rings.paint(time);
    },
    flyers: {
      count: colony.length * body.length,
      draw: (put, time) => {
        colony.forEach(({ x, z, turn, leapAt, peek }, index) => {
          const t = (time - leapAt) / leapTime;
          // 雪の下にいる間は、耳の先まで隠れる深さに置く
          const base = t < 1 ? 4 * 2.8 * t * (1 - t) : -1.7 + peek * 1.35;
          const cos = Math.cos(turn);
          const sin = Math.sin(turn);
          body.forEach(([ahead, up, side, size, height], i) => {
            const px = x + cos * ahead - sin * side;
            const pz = z + sin * ahead + cos * side;
            put(index * body.length + i, px, base + up, pz, size, SNOW_HUE, 1.1, height);
          });
        });
      }
    }
  };
};

/** 足をつくたびに光が空へ昇り、頭上にオーロラが育って、床もその下でうねる */
const callAurora = (cells: Cells): Motion => {
  const { lift, heat, hue } = cells;
  const columns = HALF_X * 2;
  const rows = 14;
  const flight = 1.5;
  const grainCount = 200;
  const random = createRandom(PLAN.seed + 920);
  const rings = createRings(cells);
  /** 道の左右の空に垂れる幕。列ごとに、集まった光の量を持つ */
  const curtains = [-1, 1].map((side) => ({ side, energy: new Float32Array(columns) }));
  const grains = Array.from({ length: grainCount }, () => ({
    x: 0,
    z: 0,
    born: -1000,
    curtain: 0,
    column: 0,
    hasArrived: true,
    seed: random.next()
  }));
  let nextGrain = 0;

  const hangAt = (side: number, column: number, time: number) => {
    const x = column + 0.5 - HALF_X;
    const sway = Math.sin(x * 0.13 + side) * 2.5 + Math.sin(x * 0.3 + time * 0.5) * 0.7;
    return { x, z: side * 8 + sway, bottom: 7 + Math.sin(x * 0.09 + side * 2) * 1.5 };
  };

  return {
    onStep: ({ x, z, dirX, count, isHurrying }, time) => {
      if (count % 2 === 0) {
        rings.add({ x, z, born: time, power: 0.7, hue: (count * 0.02) % 1, speed: 7, life: 0.9 });
      }
      for (let i = 0; i < (isHurrying ? 7 : 5); i++) {
        const grain = grains[nextGrain];
        nextGrain = (nextGrain + 1) % grainCount;
        Object.assign(grain, { x, z, born: time + i * 0.04, curtain: (count + i) % 2, hasArrived: false });
        // 育つところが目に入るよう、少し先の空へ飛ばす
        grain.column = clamp(Math.floor(x + dirX * 9 + random.range(-4, 4) + HALF_X), 0, columns - 1);
      }
    },
    update: (delta, time) => {
      for (const grain of grains) {
        if (grain.hasArrived || time - grain.born < flight) continue;
        grain.hasArrived = true;
        const { energy } = curtains[grain.curtain];
        for (let near = -5; near <= 5; near++) {
          const column = grain.column + near;
          if (column < 0 || column >= columns) continue;
          energy[column] = Math.min(1.3, energy[column] + 0.16 * Math.cos((near / 6) * (Math.PI / 2)) ** 2);
        }
      }
      const fade = Math.exp(-delta / 22);
      for (const { energy } of curtains) for (let i = 0; i < columns; i++) energy[i] *= fade;
      const [left, right] = curtains;
      for (let i = 0; i < COUNT; i++) {
        const column = Math.floor(XS[i] + HALF_X);
        // 幕の真下ほど、映り込みを濃くする
        const underLeft = left.energy[column] * smooth(1 - Math.abs(ZS[i] + 8) / 9);
        const underRight = right.energy[column] * smooth(1 - Math.abs(ZS[i] - 8) / 9);
        const glow = Math.min(1.2, underLeft + underRight);
        const swell = 0.5 + 0.5 * Math.sin(XS[i] * 0.55 + Math.sin(ZS[i] * 0.4) * 1.4 - time * 1.8);
        lift[i] = glow * swell * 0.4;
        heat[i] = glow * (0.2 + swell * 0.45);
        hue[i] = 2 + XS[i] / 90 + swell * 0.12;
      }
      rings.paint(time);
    },
    flyers: {
      count: columns * rows * curtains.length + grainCount,
      draw: (put, time) => {
        curtains.forEach(({ side, energy }, index) => {
          for (let column = 0; column < columns; column++) {
            const { x, z, bottom } = hangAt(side, column, time);
            const fold = 0.7 + 0.3 * Math.sin(x * 0.8 + time * 0.9 + side);
            for (let row = 0; row < rows; row++) {
              const level = row / rows;
              // 光が集まるほど、幕が上へ伸びる
              const open = smooth(energy[column] * 2.2 * fold - level * 1.3);
              const slot = (index * columns + column) * rows + row;
              const strength = (1.15 - level * 0.8) * (0.4 + energy[column] * 0.6) * fold;
              put(slot, x, bottom + row * 1.3, z - level * 3 * side, open * 0.8, level * 0.42, strength, open * 1.2);
            }
          }
        });
        const first = columns * rows * curtains.length;
        grains.forEach(({ x, z, born, curtain, column, seed }, i) => {
          const t = (time - born) / flight;
          const isFlying = t > 0 && t < 1;
          const goal = hangAt(curtains[curtain].side, column, time);
          const along = smooth(t);
          // らせんを描いて昇る
          const spin = seed * TAU + t * 7;
          const wide = Math.sin(clamp(t) * Math.PI) * 1.2;
          const px = x + (goal.x - x) * along + Math.cos(spin) * wide;
          const pz = z + (goal.z - z) * along + Math.sin(spin) * wide;
          put(first + i, px, goal.bottom * clamp(t) ** 1.4, pz, isFlying ? 0.24 : 0, seed * 0.3, 1.3);
        });
      }
    }
  };
};

/** 近づいた鹿が目を覚まして仲間になり、横と前を駆けながら、ひづめの波紋を広げる */
const parade = (cells: Cells, herd: Deer[]): Motion => {
  /** 仲間になった順の並び。横・前の位置。主人公の視界に入るよう、横と前だけに置く */
  const slots: readonly (readonly [number, number])[] = [
    [3.2, 2.5],
    [-3.2, 2.5],
    [4.8, 6],
    [-4.8, 6],
    [6.4, 9.5],
    [-6.4, 9.5],
    [0, 12]
  ];
  const rings = createRings(cells);
  const friends: { deer: Deer; wokeAt: number; hue: number }[] = [];
  let dirX = 1;
  let dirZ = 0;
  for (const deer of herd) {
    deer.scale *= 0.8;
    deer.glow = 0.18;
  }

  const wake = (deer: Deer, time: number) => {
    friends.push({ deer, wokeAt: time, hue: friends.length / slots.length });
    rings.add({ x: deer.x, z: deer.z, born: time, power: 1.3, hue: GOLD_HUE, speed: 9, life: 2.2 });
  };

  return {
    update: (delta, time, walker) => {
      for (const deer of herd) {
        const isFriend = friends.some((friend) => friend.deer === deer);
        if (!isFriend && Math.hypot(deer.x - walker.x, deer.z - walker.z) < 6) wake(deer, time);
      }
      // 急に振り向いても列が暴れないよう、向きはなめらかに追う
      dirX += (walker.dirX - dirX) * Math.min(1, delta * 2.5);
      dirZ += (walker.dirZ - dirZ) * Math.min(1, delta * 2.5);
      friends.forEach(({ deer, wokeAt, hue }, index) => {
        const [side, ahead] = slots[index % slots.length];
        const goalX = clamp(walker.x + dirX * ahead - dirZ * side, 1 - HALF_X, HALF_X - 1) - deer.x;
        const goalZ = clamp(walker.z + dirZ * ahead + dirX * side, 1 - HALF_Z, HALF_Z - 1) - deer.z;
        const distance = Math.hypot(goalX, goalZ);
        deer.glow += (0.95 - deer.glow) * Math.min(1, delta * 3);
        const sinceWake = time - wokeAt;
        // 目を覚ました喜びでひと跳ねしてから、列に加わる
        if (sinceWake < HOP_TIME) {
          deer.hop = hopAt(sinceWake, 1.6);
          return;
        }
        const speed = distance < 0.3 ? 0 : Math.min(13, distance * 3.5);
        const pace = Math.min(1, speed / 5);
        const heading = speed > 0.8 ? Math.atan2(goalZ, goalX) : Math.atan2(dirZ, dirX);
        deer.turn += turnBetween(deer.turn, heading) * Math.min(1, delta * 6);
        if (distance > 0.01) {
          deer.x += (goalX / distance) * speed * delta;
          deer.z += (goalZ / distance) * speed * delta;
        }
        const before = Math.floor(deer.phase / Math.PI);
        deer.phase += (2 + speed * 0.9) * delta * pace;
        deer.stride = pace;
        deer.hop = Math.abs(Math.sin(deer.phase)) * 0.7 * pace;
        // 着地するたびに、足元から小さな波紋を出す
        if (Math.floor(deer.phase / Math.PI) === before) return;
        rings.add({ x: deer.x, z: deer.z, born: time, power: 0.75, hue, speed: 6, life: 0.9 });
      });
      calm(cells);
      rings.paint(time);
    }
  };
};

/** 雪原の案1つを、見比べるページに並べる形にする */
export const propose = (
  id: string,
  name: string,
  summary: string,
  createMotion: (cells: Cells, herd: Deer[], actorMaterial: Material) => Motion,
  { level = 0, isHerdFree = false, hasSky = true }: Partial<Scenery> = {}
): Exhibit => ({
  id: `snow-${id}`,
  name,
  summary,
  floor: 'snow',
  start: { x: -40, z: 10, yaw: -0.25 },
  overview: { y: 2, distance: 40, eye: 20 },
  heightAt: pitAt,
  onlookers: 0,
  build: (world) => addSnowScenery(world, { level, isHerdFree, hasSky }),
  createMoving: (actorMaterial) =>
    createSnowMoving((cells, herd) => createMotion(cells, herd, actorMaterial), level)
});

export const SNOWFIELDS: readonly Exhibit[] = [
  propose('rise', '生まれる雪原', '沈んだ雪のブロックが、行く先へ次々とせり上がって道になる。鹿も一緒に起き上がる', rise),
  propose('ripples', '光の波紋', '足元から波紋が広がり、届いた鹿が跳ねて金色の波紋を返す。走ると波が重なって大波になる', ripples),
  propose('enclose', '囲んで咲く足あと', '深い雪に光の足あとが残る。ぐるりと囲むと、内側が一気に咲き上がる', enclose, {
    level: BURIED
  }),
  propose('rabbits', '雪の下のうさぎ', '雪の下を光が逃げる。走って追いつくと跳び出し、立ち止まると顔を出しに来る', rabbits),
  propose('aurora', 'オーロラを呼ぶ', '一歩ごとに光が空へ昇ってオーロラが育ち、その下の床もうねる', callAurora, { hasSky: false }),
  propose('parade', '鹿の行進', '近づいた鹿が目を覚まして仲間になり、波紋を広げながら一緒に駆ける', parade, { isHerdFree: true })
];
