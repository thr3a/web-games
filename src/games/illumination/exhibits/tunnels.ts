import { BoxGeometry, Group, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import type { Rgb } from '../boxes';
import { block } from '../grid';
import { createGlowMaterial } from '../materials';
import { BLUE, ICE, SNOW } from '../palette';
import { PLAN } from '../plan';
import { createRandom } from '../random';
import { mix, TAU } from '../shapes';
import type { World } from '../world';
import type { Exhibit, Moving } from './exhibit';

/** 青いトンネルの光の動きを選ぶための、ブロックで組んだ試作。寸法は本編のトンネルに合わせる */
const RADIUS = PLAN.tunnel.radius;
const HALF = Math.floor((PLAN.tunnel.x1 - PLAN.tunnel.x0) / 2);
const WALL = 2.4;
const UNIT = 0.5;
/** 天井の真ん中から床までの、断面に沿った長さ */
const DROP = (RADIUS * Math.PI) / 2 + WALL;
const VIOLET: Rgb = [0.3, 0.04, 1];

type Spot = {
  x: number;
  y: number;
  z: number;
  /** 断面に沿って、天井の真ん中から測った距離。南側がプラス */
  side: number;
  /** トンネルの軸を中心にした角度 */
  angle: number;
  /** 断面の何番目のブロックか */
  lane: number;
  /** 長さ方向に何番目のブロックか */
  column: number;
  /** ブロックごとに決まった 0〜1 の乱数 */
  seed: number;
};

type Walker = { x: number; z: number };

/** 光の動き1案。明るさは 0 が暗い紺、0.7 が水色、1 が白 */
type Motion = {
  update?: (time: number, walker: Walker) => void;
  heat: (spot: Spot, time: number) => number;
  /** 床の明るさ。省略時は、真上の光の平均で照らす */
  floor?: (spot: Spot, time: number) => number;
  /** ブロックを内側へせり出す距離 */
  push?: (spot: Spot, time: number) => number;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** 割られる数が負でも、0 以上の余りを返す */
const wrap = (value: number, length: number) => ((value % length) + length) % length;
const bell = (distance: number, width: number) =>
  Math.abs(distance) > width * 3 ? 0 : Math.exp(-((distance / width) ** 2));

/** 明るさごとの色。紺から青、水色、白へ */
const RAMP: readonly { at: number; color: Rgb }[] = [
  { at: 0, color: [0.002, 0.008, 0.07] },
  { at: 0.35, color: mix([0, 0, 0], BLUE, 0.6) },
  { at: 0.7, color: ICE },
  { at: 1, color: SNOW },
  { at: 1.5, color: [1.2, 1.4, 1.7] }
];

/** 出口へ近づくほど藤棚の紫を混ぜた色を、colors の index 番目へ書き込む */
const paint = (colors: Float32Array, index: number, heat: number, x: number, scale: number) => {
  let next = 1;
  while (next < RAMP.length - 1 && RAMP[next].at < heat) next++;
  const from = RAMP[next - 1];
  const to = RAMP[next];
  const t = clamp((heat - from.at) / (to.at - from.at));
  const violet = clamp((x - HALF + 16) / 16) * 0.75;
  const level = from.color[2] + (to.color[2] - from.color[2]) * t;
  for (let k = 0; k < 3; k++) {
    const color = from.color[k] + (to.color[k] - from.color[k]) * t;
    colors[index * 3 + k] = (color + (VIOLET[k] * level - color) * violet) * scale;
  }
};

/** アーチの断面を、マス目にそろえたブロックで近似する */
const section = (radius: number) => {
  const cells: { y: number; z: number; side: number }[] = [];
  for (let y = UNIT / 2; y < WALL + radius + 1; y += UNIT) {
    for (let z = -radius - 0.75; z < radius + 1; z += UNIT) {
      const isWall = y < WALL;
      const reach = isWall ? Math.abs(z) : Math.hypot(z, y - WALL);
      if (Math.abs(reach - radius) > 0.3) continue;
      const side = isWall ? Math.sign(z) * (DROP - y) : Math.atan2(z, y - WALL) * RADIUS;
      cells.push({ y, z, side });
    }
  }
  return cells;
};

const createSpots = () => {
  const random = createRandom(PLAN.seed + 151);
  const angleOf = (y: number, z: number) => Math.atan2(z, y - WALL);
  const columns = (HALF * 2) / UNIT;
  const walls: Spot[] = [];
  const cells = section(RADIUS);
  for (let column = 0; column < columns; column++) {
    const x = -HALF + (column + 0.5) * UNIT;
    cells.forEach(({ y, z, side }, lane) => {
      walls.push({ x, y, z, side, angle: angleOf(y, z), lane, column, seed: random.next() });
    });
  }
  const floors: Spot[] = [];
  for (let x = -HALF + 0.5; x < HALF; x++) {
    for (let z = -RADIUS + 1; z < RADIUS; z++) {
      const column = Math.floor((x + HALF) / UNIT);
      floors.push({ x, y: 0, z, side: 0, angle: angleOf(0, z), lane: 0, column, seed: random.next() });
    }
  }
  return { walls, floors, columns, lanes: cells.length };
};

const createMoving = (createMotion: () => Motion): Moving => {
  const { walls, floors, columns, lanes } = createSpots();
  const motion = createMotion();
  const material = createGlowMaterial();
  const cube = new BoxGeometry(1, 1, 1);
  const wall = new InstancedMesh(cube, material, walls.length);
  const floor = new InstancedMesh(cube, material, floors.length);
  const matrix = new Matrix4();
  const size = UNIT * 0.86;
  walls.forEach(({ x, y, z }, i) => {
    wall.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, z));
  });
  floors.forEach(({ x, z }, i) => {
    floor.setMatrixAt(i, matrix.makeScale(1, 0.04, 1).setPosition(x, 0.01, z));
  });
  const wallColors = new Float32Array(walls.length * 3);
  const floorColors = new Float32Array(floors.length * 3);
  wall.instanceColor = new InstancedBufferAttribute(wallColors, 3);
  floor.instanceColor = new InstancedBufferAttribute(floorColors, 3);
  // せり出す分も含めて、画面外の判定に使う範囲を先に決める
  wall.computeBoundingSphere();
  const sums = new Float32Array(columns);
  const group = new Group();
  group.add(wall, floor);

  let time = 0;
  const update: Moving['update'] = (delta, x, z) => {
    time += delta;
    motion.update?.(time, { x, z });
    sums.fill(0);
    const places = wall.instanceMatrix.array;
    walls.forEach((spot, i) => {
      const heat = motion.heat(spot, time);
      sums[spot.column] += heat / lanes;
      paint(wallColors, i, heat, spot.x, 0.78 + spot.seed * 0.4);
      if (!motion.push) return;
      const push = motion.push(spot, time);
      const isWall = spot.y < WALL;
      places[i * 16 + 13] = spot.y - (isWall ? 0 : Math.cos(spot.angle) * push);
      places[i * 16 + 14] = spot.z - (isWall ? Math.sign(spot.z) : Math.sin(spot.angle)) * push;
    });
    floors.forEach((spot, i) => {
      const heat = motion.floor?.(spot, time) ?? sums[spot.column] * 0.9;
      paint(floorColors, i, heat, spot.x, 0.3 + spot.seed * 0.12);
    });
    if (wall.instanceColor) wall.instanceColor.needsUpdate = true;
    if (floor.instanceColor) floor.instanceColor.needsUpdate = true;
    if (motion.push) wall.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    update,
    dispose: () => {
      wall.dispose();
      floor.dispose();
      cube.dispose();
      material.dispose();
    }
  };
};

/** 動かない部分。出入り口の額縁と、人を照らす明かり、通れない壁 */
const build = ({ glow, light, grid }: World) => {
  for (const x of [-HALF - 0.5, HALF + 0.5]) {
    const color = x < 0 ? SNOW : mix(SNOW, VIOLET, 0.6);
    for (const { y, z } of section(RADIUS + UNIT)) glow.add(x, y, z, UNIT, UNIT * 0.9, UNIT * 0.9, color);
  }
  for (let x = -HALF; x <= HALF; x++) {
    for (const z of [-5, 0, 5]) light.add(x, 4, z, ICE, 0.7);
  }
  for (const side of [-1, 1]) block(grid, -HALF, side * RADIUS - 0.5, HALF, side * RADIUS + 0.5);
};

/** 光の尾を引く流れ星が、列ごとに違う速さで出口へ走り抜ける */
const meteors = (): Motion => {
  const random = createRandom(11);
  const runs = Array.from({ length: 120 }, () => ({
    isLit: random.chance(0.55),
    speed: random.range(13, 27),
    gap: random.range(38, 70),
    offset: random.range(0, 70),
    tail: random.range(4, 9),
    power: random.range(0.75, 1.35)
  }));
  return {
    heat: ({ x, lane, seed }, time) => {
      const { isLit, speed, gap, offset, tail, power } = runs[lane];
      const rest = 0.1 + seed * 0.16;
      if (!isLit) return rest;
      const behind = wrap(offset + speed * time - x, gap);
      return rest + power * Math.exp(-behind / tail);
    }
  };
};

/** 光る大波が、壁と天井のブロックを押し出しながら出口へ進む */
const surge = (): Motion => {
  const swell = ({ x, side }: Spot, time: number) => {
    const phase = ((x - time * 6.5) / 24) * TAU + Math.sin(side * 0.28 + time * 0.35) * 0.7;
    return (0.5 + 0.5 * Math.sin(phase)) ** 2;
  };
  return {
    heat: (spot, time) => {
      const height = swell(spot, time);
      // 波頭だけ、白い泡を散らす
      const foam = height > 0.72 && spot.seed > 0.45 ? (height - 0.72) * 2.2 : 0;
      return 0.08 + height * 0.66 + foam;
    },
    // 人にぶつからないよう、足元ではせり出さない
    push: (spot, time) => swell(spot, time) * 1.7 * clamp((spot.y - 1.5) / 3)
  };
};

/** 3本の光の帯がらせんを描いて回り、奥へ吸い込まれる */
const spiral = (): Motion => {
  const ribbon = ({ x, angle }: Spot, time: number) => {
    const turn = wrap((angle + (x / 34) * TAU - time * 0.95) / TAU, 1) * 3;
    const band = Math.floor(turn);
    const across = Math.abs(turn - band - 0.5) * 2;
    // 1本だけ白く太くして、回る向きを目で追えるようにする
    return band === 0 ? 1.15 * (1 - clamp(across / 0.75) ** 2) : 0.62 * (1 - clamp(across / 0.6) ** 2);
  };
  return {
    heat: (spot, time) => 0.07 + spot.seed * 0.08 + ribbon(spot, time),
    floor: (spot, time) => 0.1 + ribbon(spot, time) * 0.75
  };
};

/** 天井から光のしずくが両側の壁を伝い落ち、床に着くと波紋になる */
const rain = (): Motion => {
  const random = createRandom(23);
  const drips = Array.from({ length: (HALF * 2) / UNIT }, () =>
    [0, 1].map(() => {
      const isBig = random.chance(0.16);
      return {
        isBig,
        speed: isBig ? random.range(6.5, 8) : random.range(3.5, 7),
        every: random.range(3.2, 6),
        offset: random.range(0, 6),
        tail: isBig ? 3.4 : random.range(1.2, 2.4),
        power: isBig ? 1.3 : random.range(0.45, 0.8)
      };
    })
  );
  const ripple = { speed: 4.2, life: 1.9 };
  return {
    heat: ({ side, column, seed }, time) => {
      const { speed, every, offset, tail, power } = drips[column][side < 0 ? 0 : 1];
      const fallen = wrap(time + offset, every) * speed;
      const above = fallen - Math.abs(side);
      const rest = 0.1 + seed * 0.12 + 0.12 * bell(side, 2.5);
      return above < 0 ? rest : rest + power * Math.exp(-above / tail);
    },
    floor: ({ x, z, column }, time) => {
      let heat = 0.2;
      const near = Math.ceil((ripple.speed * ripple.life) / UNIT);
      for (let at = Math.max(0, column - near); at < Math.min(drips.length, column + near); at++) {
        for (let bank = 0; bank < 2; bank++) {
          const { isBig, speed, every, offset } = drips[at][bank];
          if (!isBig) continue;
          const since = wrap(time + offset - DROP / speed, every);
          if (since > ripple.life) continue;
          const reach = Math.hypot(x + HALF - (at + 0.5) * UNIT, z - (bank === 0 ? -RADIUS : RADIUS));
          heat += bell(reach - since * ripple.speed, 0.8) * (1 - since / ripple.life);
        }
      }
      return heat;
    }
  };
};

/** 歩くと足元から光の輪が生まれ、床から壁、天井へと広がる */
const footsteps = (): Motion => {
  const ring = { speed: 13, life: 3.4, stride: 3.2, idle: 2.8 };
  let ripples: { x: number; z: number; born: number; power: number }[] = [];
  let last = { x: 0, z: 0, born: Number.NEGATIVE_INFINITY };
  let here: Walker = { x: 0, z: 0 };
  /** 床を通って壁を上る道のりで測ると、輪が足元から天井へ駆け上がって見える */
  const travel = (x: number, across: number, time: number) => {
    let heat = 0;
    for (const { x: fromX, z: fromZ, born, power } of ripples) {
      const age = time - born;
      const reach = Math.hypot(x - fromX, across - fromZ);
      heat += bell(reach - age * ring.speed, 1.5) * power * (1 - age / ring.life);
    }
    return heat;
  };
  return {
    update: (time, walker) => {
      here = walker;
      ripples = ripples.filter(({ born }) => time - born < ring.life);
      const isStep = Math.hypot(walker.x - last.x, walker.z - last.z) > ring.stride;
      if (!isStep && time - last.born < ring.idle) return;
      last = { ...walker, born: time };
      ripples.push({ ...last, power: isStep ? 1.15 : 0.7 });
    },
    heat: ({ x, side, seed }, time) => {
      const across = Math.sign(side) * (RADIUS + DROP - Math.abs(side));
      return 0.1 + seed * 0.12 + 0.28 * bell(x - here.x, 7) + travel(x, across, time);
    },
    floor: ({ x, z }, time) => 0.14 + 0.45 * bell(Math.hypot(x - here.x, z - here.z), 3) + travel(x, z, time)
  };
};

const propose = (id: string, name: string, summary: string, createMotion: () => Motion): Exhibit => ({
  id: `tunnel-${id}`,
  name,
  summary,
  floor: 'tunnel',
  start: { x: -HALF + 6, z: 0, yaw: 0 },
  overview: { y: 4, distance: 66, eye: 20 },
  build,
  createMoving: () => createMoving(createMotion)
});

export const TUNNELS: readonly Exhibit[] = [
  propose('meteor', '流星群', '尾を引く光が、後ろから頭上を追い越して出口へ走り抜ける', meteors),
  propose('surge', '大波', '光る波が壁と天井をふくらませながら、藤棚の側へゆっくり進む', surge),
  propose('spiral', '光の渦', '光の帯がらせんに回り、奥へ吸い込まれる。床にもつながる', spiral),
  propose('rain', '光の雨', '天井からしずくが壁を伝い落ち、床で波紋になって広がる', rain),
  propose('footsteps', '足音の波紋', '歩くたびに足元から光の輪が広がり、壁を駆け上がる', footsteps)
];
