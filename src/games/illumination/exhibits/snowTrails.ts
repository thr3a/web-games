import type { Material } from 'three';
import { type Actor, createFigureMesh, passerbyParts } from '../figures';
import { PLAN } from '../plan';
import { createRandom, type Random } from '../random';
import type { Exhibit } from './exhibit';
import { propose } from './snowfields';
import {
  BURIED,
  blockAt,
  COUNT,
  type Cells,
  calm,
  clamp,
  createRings,
  type Deer,
  eachRing,
  GOLD_HUE,
  HOP_TIME,
  hopAt,
  type Motion,
  SEEDS,
  SNOW_HUE,
  smooth,
  turnBetween,
  type Walker
} from './snowGround';

/**
 * 主人公・人・鹿の全員が、数秒で消えていく光の軌跡を引いて歩く雪原の試作。
 * 主人公の軌跡はカメラの後ろへ流れるので、前を横切る人や鹿の軌跡が景色の主役になる
 */

const PEOPLE = 16;
/** 人の行き先を選ぶ範囲。縁に立つ木にぶつからない広さにする */
const ROAM_X = 38;
const ROAM_Z = 10.5;

/** 軌跡を残す者。先頭が主人公で、人、鹿と続く */
type Maker = {
  x: number;
  z: number;
  /** 上から見た向き（ラジアン） */
  turn: number;
  /** 歩いた道のりの合計 */
  walked: number;
  sinceStep: number;
  isLeft: boolean;
  hue: number;
  /** 軌跡の幅の半分 */
  radius: number;
  stepLength: number;
  /** 左右の足の、体の中心からの離れ */
  hip: number;
};

/** 自分で歩き回る人や鹿 */
type Roamer = Maker & {
  pace: number;
  speed: number;
  goalX: number;
  goalZ: number;
  waitUntil: number;
  /** 主人公との間に空ける距離 */
  space: number;
  hoppedAt: number;
  /** もともとの色と、主人公の色が移っている期限 */
  ownHue: number;
  dyedUntil: number;
};

/** 軌跡の見せ方1案 */
type Look = {
  /** 軌跡が消えるまでの秒数 */
  life: number;
  /** 道のようにつなげず、1歩ずつの足あとにする */
  isPrint: boolean;
  /** 主人公が軌跡を踏むと、光が持ち主まで走って色が移る */
  isLinked: boolean;
  level: number;
  /**
   * 軌跡の1ブロックを描く。remain は残りの寿命で 1 から 0 へ減り、inside は軌跡の縁で 0 になる。
   * along は、持ち主がそこを通ったときの道のり
   */
  draw: (cells: Cells, index: number, age: number, remain: number, inside: number, along: number, time: number) => void;
};

const createRoamer = (random: Random, size: Omit<Roamer, 'x' | 'z' | keyof typeof FRESH>, x: number, z: number): Roamer => ({
  ...FRESH,
  ...size,
  x,
  z,
  goalX: x,
  goalZ: z,
  turn: random.range(-Math.PI, Math.PI)
});

/** 歩き始める前の状態 */
const FRESH = {
  turn: 0,
  walked: 0,
  sinceStep: 0,
  isLeft: false,
  speed: 0,
  goalX: 0,
  goalZ: 0,
  waitUntil: 0,
  hoppedAt: -1000,
  dyedUntil: -1000
};

/** 進んだ分を足し、足をついたら true を返す */
const advanceStep = (maker: Maker, moved: number) => {
  maker.walked += moved;
  maker.sinceStep += moved;
  if (maker.sinceStep < maker.stepLength) return false;
  maker.sinceStep %= maker.stepLength;
  maker.isLeft = !maker.isLeft;
  return true;
};

const createTrails =
  ({ life, isPrint, isLinked, level, draw }: Look) =>
  (cells: Cells, herd: Deer[], actorMaterial: Material): Motion => {
    const random = createRandom(PLAN.seed + 930);
    const rings = createRings(cells);
    const hero: Maker = { ...FRESH, x: 0, z: 0, hue: GOLD_HUE, radius: 0.85, stepLength: 0.7, hip: 0.28 };

    const people = Array.from({ length: PEOPLE }, (_, i) => {
      const hue = i / PEOPLE;
      const size = { hue, ownHue: hue, radius: 0.6, stepLength: 0.65, hip: 0.26, space: 1 };
      const x = random.range(-ROAM_X, ROAM_X);
      const z = random.range(-ROAM_Z, ROAM_Z);
      return createRoamer(random, { ...size, pace: random.range(1.2, 1.9) }, x, z);
    });
    const actors: Actor[] = people.map(({ x, z }) => ({
      parts: passerbyParts(random),
      pose: { x, y: level, z, heading: 0, scale: random.range(0.88, 1.04), phase: random.range(0, 6), stride: 0 }
    }));
    const figures = createFigureMesh(actors, actorMaterial);

    const deerRoamers = herd.map((deer) => {
      deer.scale *= 0.8;
      const size = { hue: SNOW_HUE, ownHue: SNOW_HUE, radius: 0.8, stepLength: 0.9, hip: 0.34, space: 2.2 };
      return createRoamer(random, { ...size, pace: random.range(2.2, 3.2) }, deer.x, deer.z);
    });
    const roamers = [...people, ...deerRoamers];
    const makers: readonly Maker[] = [hero, ...roamers];

    /** ブロックごとの、最後に通った者・時刻・通り道の中心からの離れ・道のり・色 */
    const owner = new Int16Array(COUNT).fill(-1);
    const passedAt = new Float32Array(COUNT);
    const apart = new Float32Array(COUNT);
    const alongs = new Float32Array(COUNT);
    const hues = new Float32Array(COUNT);

    /** 軌跡をたどって持ち主へ走る光 */
    let runners: { id: number; from: number; front: number }[] = [];

    const stamp = (id: number, index: number, distance: number, time: number) => {
      const { walked, hue } = makers[id];
      const isSamePass = owner[index] === id && time - passedAt[index] < 0.3;
      if (!isSamePass || distance < apart[index]) {
        apart[index] = distance;
        alongs[index] = walked;
      }
      owner[index] = id;
      passedAt[index] = time;
      hues[index] = hue;
    };

    const leaveTrail = (id: number, hasStepped: boolean, time: number) => {
      const { x, z, turn, radius, isLeft, hip, hue } = makers[id];
      if (!isPrint) {
        eachRing(x, z, 0, radius, (index, distance) => stamp(id, index, distance, time));
        return;
      }
      if (!hasStepped) return;
      const side = isLeft ? hip : -hip;
      const footX = x - Math.sin(turn) * side;
      const footZ = z + Math.cos(turn) * side;
      const under = blockAt(footX, footZ);
      if (under < 0) return;
      stamp(id, under, 0, time);
      rings.add({ x: footX, z: footZ, born: time, power: id === 0 ? 0.5 : 0.3, hue, speed: 3.5, life: 0.6 });
    };

    /** 次の行き先。主人公の近くを選びやすくして、軌跡が目に入るようにする */
    const aim = (roamer: Roamer, walker: Walker) => {
      const isNear = random.chance(0.7);
      const x = isNear ? walker.x + walker.dirX * 8 + random.range(-16, 16) : random.range(-ROAM_X, ROAM_X);
      roamer.goalX = clamp(x, -ROAM_X, ROAM_X);
      roamer.goalZ = random.range(-ROAM_Z, ROAM_Z);
    };

    const roam = (roamer: Roamer, delta: number, time: number, walker: Walker) => {
      const dx = roamer.goalX - roamer.x;
      const dz = roamer.goalZ - roamer.z;
      const beforeX = roamer.x;
      const beforeZ = roamer.z;
      if (Math.hypot(dx, dz) < 1.5) {
        aim(roamer, walker);
        if (random.chance(0.3)) roamer.waitUntil = time + random.range(1, 3);
      }
      const isResting = time < roamer.waitUntil || time - roamer.hoppedAt < HOP_TIME;
      roamer.speed += ((isResting ? 0 : roamer.pace) - roamer.speed) * Math.min(1, delta * 4);
      // 向きを少しずつ変え、軌跡をなめらかな曲線にする
      if (!isResting) roamer.turn += turnBetween(roamer.turn, Math.atan2(dz, dx)) * Math.min(1, delta * 1.4);
      roamer.x += Math.cos(roamer.turn) * roamer.speed * delta;
      roamer.z += Math.sin(roamer.turn) * roamer.speed * delta;
      const awayX = roamer.x - walker.x;
      const awayZ = roamer.z - walker.z;
      const gap = Math.hypot(awayX, awayZ);
      if (gap < roamer.space && gap > 0.01) {
        roamer.x += (awayX / gap) * (roamer.space - gap);
        roamer.z += (awayZ / gap) * (roamer.space - gap);
      }
      // 曲がりきれずに、縁の木へ踏み込まないようにする
      roamer.x = clamp(roamer.x, -ROAM_X - 1, ROAM_X + 1);
      roamer.z = clamp(roamer.z, -ROAM_Z - 1, ROAM_Z + 1);
      return Math.hypot(roamer.x - beforeX, roamer.z - beforeZ);
    };

    /** 主人公が誰かの軌跡に足を踏み入れたら、そこから持ち主へ光を走らせる */
    const touch = (walker: Walker, time: number) => {
      // 足元はもう自分の軌跡で上書きされているので、これから塗る縁のブロックで確かめる
      eachRing(walker.x, walker.z, 0, hero.radius, (index) => {
        const id = owner[index];
        if (id < 1 || time - passedAt[index] > life * 0.85) return;
        if (roamers[id - 1].dyedUntil > time || runners.some((runner) => runner.id === id)) return;
        runners.push({ id, from: alongs[index], front: alongs[index] });
      });
    };

    const advanceRunners = (delta: number, time: number) => {
      runners = runners.filter((runner) => {
        const roamer = roamers[runner.id - 1];
        runner.front += delta * 13;
        if (runner.front < roamer.walked) return true;
        roamer.hoppedAt = time;
        roamer.dyedUntil = time + 15;
        roamer.hue = hero.hue;
        for (let i = 0; i < COUNT; i++) if (owner[i] === runner.id && alongs[i] >= runner.from) hues[i] = hero.hue;
        const { x, z } = roamer;
        rings.add({ x, z, born: time, power: 1.2, hue: hero.hue, speed: 7, life: 1.4 });
        return false;
      });
      for (const roamer of roamers) if (roamer.dyedUntil < time) roamer.hue = roamer.ownHue;
    };

    const drawTrails = (time: number) => {
      const { lift, heat, hue } = cells;
      calm(cells);
      for (let i = 0; i < COUNT; i++) {
        const id = owner[i];
        if (id < 0) continue;
        const age = time - passedAt[i];
        if (age >= life) {
          owner[i] = -1;
          continue;
        }
        const remain = 1 - age / life;
        // 古い所ほど細くして、彗星の尾のように消す
        const inside = isPrint ? 1 : clamp((makers[id].radius * remain ** 0.6 - apart[i]) / 0.22);
        if (inside <= 0) continue;
        hue[i] = hues[i];
        draw(cells, i, age, remain, inside, alongs[i], time);
      }
      if (runners.length === 0) return;
      for (let i = 0; i < COUNT; i++) {
        if (owner[i] < 1 || heat[i] <= 0) continue;
        for (const { id, from, front } of runners) {
          if (owner[i] !== id || alongs[i] < from || alongs[i] > front) continue;
          const flash = Math.exp((alongs[i] - front) * 0.7);
          hue[i] = hero.hue;
          heat[i] = Math.min(1.5, heat[i] + flash * 1.2);
          lift[i] += flash * 0.7;
        }
      }
    };

    const pose = (delta: number, time: number) => {
      people.forEach(({ x, z, turn, speed, pace, hoppedAt }, i) => {
        const { pose: body } = actors[i];
        body.x = x;
        body.z = z;
        body.y = level + hopAt(time - hoppedAt, 0.7);
        // 人は +Z を向いて作られているので、上から見た角度を直す
        body.heading = Math.PI / 2 - turn;
        body.stride = speed / pace;
        body.phase += (delta * speed * 4.6) / body.scale;
      });
      figures.update();
      deerRoamers.forEach(({ x, z, turn, speed, pace, hoppedAt, hue }, i) => {
        const deer = herd[i];
        deer.phase += delta * speed * 2.6;
        deer.stride = speed / pace;
        Object.assign(deer, { x, z, turn, hue, hop: hopAt(time - hoppedAt, 1.6) });
      });
    };

    return {
      update: (delta, time, walker) => {
        if (isLinked) {
          touch(walker, time);
          advanceRunners(delta, time);
        }
        hero.x = walker.x;
        hero.z = walker.z;
        hero.turn = Math.atan2(walker.dirZ, walker.dirX);
        const hasHeroStepped = advanceStep(hero, walker.walked - hero.walked);
        roamers.forEach((roamer, i) => {
          const hasStepped = advanceStep(roamer, roam(roamer, delta, time, walker));
          leaveTrail(i + 1, hasStepped, time);
        });
        // 重なった所では、主人公の軌跡を上に描く
        leaveTrail(0, hasHeroStepped, time);
        drawTrails(time);
        rings.paint(time);
        pose(delta, time);
      },
      extra: figures
    };
  };

/** 雪をかき分けた溝が、先へ行くほど細く淡く消える */
const drawFurrow: Look['draw'] = ({ lift, heat }, i, _, remain, inside, along, time) => {
  // 光の粒が、持ち主を追いかけて溝の中を走る
  const spark = Math.max(0, Math.cos(along * 1.1 - time * 7)) ** 6;
  lift[i] = BURIED * inside * smooth(remain * 2.5);
  heat[i] = inside * remain * (0.8 + spark * 0.6);
};

const drawPrint: Look['draw'] = ({ lift, heat }, i, age, remain) => {
  lift[i] = -0.35 * smooth(remain * 3);
  heat[i] = remain ** 0.8 * 0.95 + Math.exp(-age * 4) * 0.5;
};

/** 通り過ぎた所から、高さのまちまちな結晶が弾みながら伸びる */
const drawSprout: Look['draw'] = ({ lift, heat }, i, age, remain, inside) => {
  const grown = clamp((age - 0.25 - SEEDS[i] * 0.3) / 0.5);
  // いちど伸びすぎてから、元の高さに落ち着かせる
  const spring = smooth(grown) + Math.sin(grown * Math.PI) * 0.35;
  const tall = 0.12 + SEEDS[i] ** 2 * 0.75;
  lift[i] = tall * spring * inside * smooth(remain * 2);
  heat[i] = inside * remain * (0.45 + spring * 0.35 + SEEDS[i] * 0.25);
};

const show = (id: string, name: string, summary: string, look: Look): Exhibit =>
  propose(`trail-${id}`, name, summary, createTrails(look), { level: look.level, isHerdFree: true });

export const SNOWTRAILS: readonly Exhibit[] = [
  show('comet', '彗星の尾', '人も鹿も、雪をかき分けた光の溝を引いて歩く。溝は細くなりながら数秒で消える', {
    life: 7,
    isPrint: false,
    isLinked: false,
    level: BURIED,
    draw: drawFurrow
  }),
  show('prints', '一歩ずつの足あと', '左右の足あとが1つずつ雪に沈んで灯り、古いものから静かに消える', {
    life: 8,
    isPrint: true,
    isLinked: false,
    level: 0,
    draw: drawPrint
  }),
  show('sprout', '芽吹く足あと', '通り過ぎた所から光の結晶が伸び、しばらくすると雪へ戻る', {
    life: 7,
    isPrint: false,
    isLinked: false,
    level: 0,
    draw: drawSprout
  }),
  show('link', 'つながる軌跡', '誰かの軌跡を踏むと光が持ち主まで走り、その人や鹿が跳ねて、しばらく自分と同じ金色になる', {
    life: 9,
    isPrint: false,
    isLinked: true,
    level: BURIED,
    draw: drawFurrow
  })
];
